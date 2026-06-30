<?php

namespace App\Http\Controllers;

use App\Http\Requests\ChangePasswordRequest;
use App\Http\Requests\ForgotPasswordRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\KaryawanResource;
use App\Mail\TemporaryPasswordMail;
use App\Models\AccessLog;
use App\Models\Karyawan;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $throttleKey = 'login:' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            return ApiResponse::error('Terlalu banyak percobaan login. Silakan coba lagi nanti.', 429);
        }

        $credentials = $request->validated();

        $credentials = [
            'NIP_KARYAWAN' => $credentials['nip_karyawan'],
            'password' => $credentials['password_karyawan'],
            'IS_DELETE' => 0,
        ];

        if (!Auth::attempt($credentials)) {
            RateLimiter::hit($throttleKey, 300);

            return ApiResponse::error('Login gagal, pastikan NIP dan password benar', 401);
        }

        RateLimiter::clear($throttleKey);

        $user = Auth::user();

        $accessLog = AccessLog::create([
            'START_LOGIN' => now(),
            'USERNAME' => $user->NIP_KARYAWAN,
            'ROLE' => Str::limit($user->JABATAN_FUNGSIONAL ?? 'Unknown', 10, ''),
        ]);

        $token = $user->createToken(
            'auth_token',
            ['access_log:' . $accessLog->ID_ACCESS_LOG]
        )->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'access_log_id' => $accessLog->ID_ACCESS_LOG,
            'user' => new KaryawanResource($user),
            'jabatan_roles' => $user->getActiveJabatan()
        ], 'Login berhasil. Silakan pilih jabatan.');
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user) {
            return ApiResponse::error('Unauthorized', 401);
        }

        $token = $user->currentAccessToken();

        $abilities = $token?->abilities ?? [];

        $accessLogAbility = collect($abilities)
            ->first(fn ($a) => str_starts_with($a, 'access_log:'));

        $accessLogId = $accessLogAbility
            ? str_replace('access_log:', '', $accessLogAbility)
            : null;

        if ($accessLogId) {
            \App\Models\AccessLog::where('ID_ACCESS_LOG', $accessLogId)
                ->update([
                    'END_LOGIN' => now(),
                ]);
        }

        $token?->delete();

        return ApiResponse::success(null, 'Logout berhasil');
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $data = $request->validated();
        $karyawan = $request->user();
        $currentTokenId = $karyawan?->currentAccessToken()?->id;

        if (!Hash::check($data['password_lama'], $karyawan->PASSWORD_KARYAWAN)) {
            return ApiResponse::error('Password lama tidak sesuai', 400);
        }

        $karyawan->PASSWORD_KARYAWAN = Hash::make($data['password_baru']);
        $karyawan->save();
        $karyawan->tokens()
            ->when($currentTokenId, fn ($query) => $query->where('id', '!=', $currentTokenId))
            ->delete();

        return ApiResponse::success(null, 'Password berhasil diubah');
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $data = $request->validated();

        $karyawan = Karyawan::where('NIP_KARYAWAN', $data['nip_karyawan'])
            ->where('IS_DELETE', 0)
            ->first();

        if (!$karyawan) {
            return ApiResponse::error('NIP tidak ditemukan di sistem kami', 404);
        }

        if (empty($karyawan->EMAIL_KARYAWAN)) {
            return ApiResponse::error('Tidak ada email yang terdaftar untuk NIP ini.', 400);
        }

        try {
            $tempPassword = Str::random(10) . 'A1!';

            $karyawan->PASSWORD_KARYAWAN = Hash::make($tempPassword);
            $karyawan->save();

            Mail::to($karyawan->EMAIL_KARYAWAN)->send(new TemporaryPasswordMail($karyawan, $tempPassword));

            $maskedEmail = preg_replace('/(?<=.).(?=.*@)/', '*', $karyawan->EMAIL_KARYAWAN);

            return ApiResponse::success(null, 'Password sementara telah dikirim ke email terdaftar (' . $maskedEmail . ').');
        } catch (\Exception $e) {
            return ApiResponse::error('Gagal mengirim email. Silakan coba beberapa saat lagi.', 500);
        }
    }

    private function updateTokenRole($user, $jabatanId): ?string
    {
        // Verify the requested jabatan is an active role for this user
        $menus = $user->getMenusForJabatan($jabatanId);

        if ($menus === null) {
            return null;
        }

        $jabatan = $user->jabatanStr()->where('ref_jabatan_str.ID_JABATAN', $jabatanId)->first();
        $deskripsiJabatan = $jabatan ? $jabatan->DESKRIPSI_JABATAN : 'Unknown';

        $token = $user->currentAccessToken();
        if (!$token) {
            return null;
        }

        $abilities = $token->abilities ?? [];
        $accessLogAbility = collect($abilities)
            ->first(fn ($a) => str_starts_with($a, 'access_log:'));

        $newAbilities = [];
        if ($accessLogAbility) {
            $newAbilities[] = $accessLogAbility;
        }

        $newAbilities[] = 'role_id:' . $jabatanId;
        $newAbilities[] = 'role_name:' . $deskripsiJabatan;

        $token->abilities = $newAbilities;
        $token->save();

        // Update AccessLog role
        if ($accessLogAbility) {
            $accessLogId = str_replace('access_log:', '', $accessLogAbility);
            \App\Models\AccessLog::where('ID_ACCESS_LOG', $accessLogId)
                ->update([
                    'ROLE' => Str::limit($deskripsiJabatan, 10, ''),
                ]);
        }

        return $deskripsiJabatan;
    }

    public function selectRole(Request $request): JsonResponse
    {
        $request->validate([
            'id_jabatan' => 'required|integer',
        ]);

        $user = $request->user();
        $jabatanId = (int) $request->id_jabatan;

        $roleName = $this->updateTokenRole($user, $jabatanId);

        if ($roleName === null) {
            return ApiResponse::error('Jabatan yang dipilih tidak aktif atau tidak ditemukan.', 403);
        }

        return ApiResponse::success([
            'user' => new KaryawanResource($user)
        ], 'Peran berhasil dipilih');
    }

    public function changeRole(Request $request): JsonResponse
    {
        $request->validate([
            'id_jabatan' => 'required|integer',
        ]);

        $user = $request->user();
        $jabatanId = (int) $request->id_jabatan;

        $roleName = $this->updateTokenRole($user, $jabatanId);

        if ($roleName === null) {
            return ApiResponse::error('Jabatan yang dipilih tidak aktif atau tidak ditemukan.', 403);
        }

        return ApiResponse::success([
            'user' => new KaryawanResource($user)
        ], 'Peran berhasil diganti');
    }
}
