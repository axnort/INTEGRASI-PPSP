<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\ChangePasswordRequest;
use App\Http\Requests\Coffeeshop\LoginRequest;
use App\Models\AccessLog;
use App\Models\ActivityLog;
use App\Models\MstKaryawan;
use App\Models\Siswa;
use App\Services\Coffeeshop\ActorTokenService;
use App\Services\Coffeeshop\AuthService;
use App\Services\Coffeeshop\CoffeeshopAccessService;
use App\Services\Coffeeshop\RecaptchaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    private const MAX_LOGIN_ATTEMPTS = 5;
    private const LOGIN_DECAY_SECONDS = 300;

    // Inject service access dan service token ke controller.
    public function __construct(
        private readonly AuthService $authService,
        private readonly ActorTokenService $tokenService,
        private readonly RecaptchaService $recaptchaService,
        private readonly CoffeeshopAccessService $accessService,
    ) {
    }

    /**
     * Token exchange endpoint: SDM-authenticated karyawan mendapatkan token Coffeeshop.
     * Route ini dilindungi auth:sanctum (token SDM utama), bukan auth.actor.
     */
    public function exchangeToken(Request $request): JsonResponse
    {
        // Ambil karyawan yang sedang login melalui SDM Sanctum
        $karyawan = $request->user();

        if (! $karyawan instanceof \App\Models\Karyawan && ! $karyawan instanceof MstKaryawan) {
            return $this->unauthorized('Hanya karyawan yang dapat melakukan token exchange.');
        }

        // Pastikan karyawan bertipe MstKaryawan agar kompatibel dengan service coffeeshop
        /** @var MstKaryawan $mstKaryawan */
        $mstKaryawan = MstKaryawan::query()->find($karyawan->getKey());

        if ($mstKaryawan === null) {
            return $this->unauthorized('Karyawan tidak ditemukan.');
        }

        // Tentukan akses coffeeshop (role)
        $access = $this->accessService->determineAccess('karyawan', $mstKaryawan);

        if (($access['role'] ?? null) === null) {
            return $this->error(
                'Akun Anda tidak memiliki role aktif di modul Coffee Shop.',
                403,
            );
        }

        $username = (string) ($mstKaryawan->NIP_KARYAWAN ?: $mstKaryawan->EMAIL_KARYAWAN ?: $mstKaryawan->getKey());
        $role = $access['role'];

        // Buat access log khusus sesi coffeeshop
        $accessLog = $this->createAccessLog($username, $role);

        // Issue token coffeeshop dengan ability yang dibutuhkan middleware auth.actor
        $tokenData = $this->tokenService->issue(
            'karyawan',
            $mstKaryawan,
            [
                'access_log_id' => $accessLog?->ID_ACCESS_LOG,
                'username'      => $username,
                'role'          => $role,
            ],
        );

        $this->logActivity(
            $username,
            $role,
            'LOGIN',
            'AUTH',
            'Guru Koordinator login ke Coffeeshop via token exchange dari SDM.',
            $accessLog?->ID_ACCESS_LOG,
        );

        $responseData = $this->authService->buildAuthenticatedResponse('karyawan', $mstKaryawan, $access);
        $responseData['token'] = $tokenData;

        return $this->success($responseData, 'Token exchange berhasil. Selamat datang di Coffee Shop.');
    }

    // Endpoint login utama untuk React/frontend.
    public function login(LoginRequest $request): JsonResponse
    {
        $throttleKey = $this->resolveLoginThrottleKey($request);

        if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_LOGIN_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return $this->error(
                'Terlalu banyak percobaan login gagal. Silakan coba lagi beberapa saat lagi.',
                429,
                ['retry_after_seconds' => $seconds],
            );
        }

        // Ambil input yang sudah divalidasi oleh FormRequest.
        $loginData = $this->authService->attempt($request->validated());

        if ($loginData === null) {
            RateLimiter::hit($throttleKey, self::LOGIN_DECAY_SECONDS);

            return $this->unauthorized('NISN/NIP atau password salah.');
        }

        if (isset($loginData['access']['role']) && $loginData['access']['role'] === 'guru_koordinator') {
            return $this->error(
                'Guru Koordinator tidak diizinkan masuk melalui login Coffee Shop. Silakan masuk melalui sistem utama SDM.',
                403,
            );
        }

        if (empty($loginData['access']['role'])) {
            return $this->error(
                'Login gagal. Akun Anda tidak memiliki role atau jadwal aktif pada hari ini.',
                403,
            );
        }

        RateLimiter::clear($throttleKey);

        $identifier = $request->input('email') ?? $request->input('username');
        $account = is_string($identifier) && $identifier !== ''
            ? $this->authService->lookupAccount($identifier)
            : null;

        if (is_array($account) && isset($account['actor_type'], $account['actor']) && is_array($loginData['access'] ?? null)) {
            $resolvedUsername = $this->resolveUsernameFromActor(
                (string) $account['actor_type'],
                $account['actor'],
            );
            $resolvedRole = is_string($loginData['access']['role'] ?? null)
                ? trim((string) $loginData['access']['role'])
                : null;
            $accessLog = $this->createAccessLog($resolvedUsername, $resolvedRole);

            $loginData['token'] = $this->tokenService->issue(
                (string) $account['actor_type'],
                $account['actor'],
                [
                    'access_log_id' => $accessLog?->ID_ACCESS_LOG,
                    'username' => $resolvedUsername,
                    'role' => $resolvedRole,
                ],
            );

            $this->logActivity(
                $resolvedUsername,
                $resolvedRole,
                'LOGIN',
                'AUTH',
                'Pengguna berhasil login ke aplikasi.',
                $accessLog?->ID_ACCESS_LOG,
            );
        }

        return $this->success($loginData, (string) ($loginData['message'] ?? 'Login berhasil.'));
    }

    // Endpoint untuk ambil ulang data user dari token yang masih aktif.
    public function me(Request $request): JsonResponse
    {
        // Data ini diisi oleh middleware auth.actor.
        $actorType = $request->attributes->get('auth.actor_type');
        $actor = $request->attributes->get('auth.actor');
        $access = $request->attributes->get('auth.access');

        // Kalau middleware gagal isi actor, anggap belum login.
        if (! is_string($actorType) || (! $actor instanceof Siswa && ! $actor instanceof MstKaryawan) || ! is_array($access)) {
            return $this->unauthorized('Unauthenticated.');
        }

        return $this->success(
            $this->authService->buildAuthenticatedResponse($actorType, $actor, $access),
            'Data sesi coffeeshop berhasil diambil.',
        );
    }

    // Logout dengan menghapus personal access token Sanctum yang sedang dipakai.
    public function logout(Request $request): JsonResponse
    {
        $accessLogId = $this->resolveAccessLogIdFromRequest($request);
        $this->closeSession($accessLogId);

        $this->logActivity(
            $this->resolveUsernameFromRequest($request),
            $this->resolveRoleFromRequest($request),
            'LOGOUT',
            'AUTH',
            'Pengguna logout dari aplikasi.',
            $accessLogId,
        );

        $this->tokenService->revoke($request->bearerToken());

        return $this->success(null, 'Logout berhasil.');
    }

    //Ubah password
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $actor = $request->attributes->get('auth.actor');

        if (! $actor instanceof Siswa && ! $actor instanceof MstKaryawan) {
            return $this->unauthorized('Unauthenticated.');
        }

        $changed = $this->authService->changePassword(
            $actor,
            (string) $request->input('current_password'),
            (string) $request->input('new_password'),
        );

        if (! $changed) {
            return $this->error('Password saat ini tidak sesuai.', 422);
        }

        $this->logActivity(
            $this->resolveUsernameFromRequest($request),
            $this->resolveRoleFromRequest($request),
            'CHANGE_PASSWORD',
            'AUTH',
            'Pengguna berhasil mengubah password.',
            $this->resolveAccessLogIdFromRequest($request),
        );

        return $this->success(null, 'Password berhasil diubah.');
    }

    protected function resolveLoginThrottleKey(Request $request): string
    {
        $identifier = $request->input('email') ?? $request->input('username') ?? 'guest';

        if (! is_string($identifier) || $identifier === '') {
            $identifier = 'guest';
        }

        return strtolower($identifier).'|'.$request->ip();
    }

    protected function createAccessLog(?string $username, ?string $role): AccessLog
    {
        return AccessLog::create([
            'START_LOGIN' => now(),
            'USERNAME' => $username === null ? null : Str::limit($username, 25, ''),
            'ROLE' => $role,
        ]);
    }

    protected function logActivity(
        ?string $username,
        ?string $role,
        string $activityName,
        string $relatedData,
        string $description,
        int|string|null $accessLogId,
    ): void {
        ActivityLog::create([
            'ID_ACCESS_LOG' => is_numeric($accessLogId) ? (int) $accessLogId : null,
            'EVENT_TIME' => now(),
            'ACTOR_USERNAME' => $username === null ? null : Str::limit($username, 25, ''),
            'ACTOR_ROLE' => $role,
            'ACTIVITY_NAME' => Str::limit($activityName, 100, ''),
            'RELATED_DATA' => Str::limit($relatedData, 100, ''),
            'ACTIVITY_DESCRIPTION' => Str::limit($description, 255, ''),
        ]);
    }

    protected function closeSession(int|string|null $accessLogId): void
    {
        if (! is_numeric($accessLogId)) {
            return;
        }

        AccessLog::where('ID_ACCESS_LOG', (int) $accessLogId)
            ->update(['END_LOGIN' => now()]);
    }

    protected function resolveAccessLogIdFromRequest(Request $request): ?int
    {
        $accessLogId = $request->attributes->get('auth.access_log_id');

        if (is_numeric($accessLogId)) {
            return (int) $accessLogId;
        }

        $tokenPayload = $request->attributes->get('auth.token_payload');
        $payloadAccessLogId = is_array($tokenPayload) ? ($tokenPayload['access_log_id'] ?? null) : null;

        return is_numeric($payloadAccessLogId) ? (int) $payloadAccessLogId : null;
    }

    protected function resolveUsernameFromRequest(Request $request): ?string
    {
        $username = $request->attributes->get('auth.username');

        if (is_string($username) && trim($username) !== '') {
            return trim($username);
        }

        $actorType = $request->attributes->get('auth.actor_type');
        $actor = $request->attributes->get('auth.actor');

        if (! is_string($actorType) || ! ($actor instanceof Siswa || $actor instanceof MstKaryawan)) {
            return null;
        }

        return $this->resolveUsernameFromActor($actorType, $actor);
    }

    protected function resolveRoleFromRequest(Request $request): ?string
    {
        $role = $request->attributes->get('auth.role');

        if (is_string($role) && trim($role) !== '') {
            return trim($role);
        }

        $access = $request->attributes->get('auth.access');

        return is_array($access) && is_string($access['role'] ?? null)
            ? trim($access['role'])
            : null;
    }

    protected function resolveUsernameFromActor(string $actorType, Siswa|MstKaryawan $actor): string
    {
        if ($actorType === 'karyawan') {
            return (string) ($actor->NIP_KARYAWAN ?: $actor->EMAIL_KARYAWAN ?: $actor->getKey());
        }

        return (string) ($actor->NISN_SISWA ?: $actor->KODE_CALON_SISWA ?: $actor->getKey());
    }
}
