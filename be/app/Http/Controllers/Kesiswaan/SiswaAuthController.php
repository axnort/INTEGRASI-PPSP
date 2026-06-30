<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\ChangePasswordSiswaRequest;
use App\Http\Requests\Kesiswaan\ForgotPasswordSiswaRequest;
use App\Http\Requests\Kesiswaan\LoginSiswaRequest;
use App\Http\Resources\Kesiswaan\AlumniAuthResource;
use App\Http\Resources\Kesiswaan\SiswaAuthResource;
use App\Mail\TemporaryPasswordKesiswaanMail;
use App\Models\AccessLog;
use App\Models\Siswa;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class SiswaAuthController extends Controller
{
    public function login(LoginSiswaRequest $request): JsonResponse
    {
        // normalisasi email agar pencarian tidak terpengaruh huruf besar, kecil, atau spasi
        $email = strtolower(trim($request->validated('email')));

        // percobaan login dibatasi per kombinasi email dan alamat IP
        $throttleKey = 'login-siswa-alumni:'.$email.'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            return ApiResponse::error('Terlalu banyak percobaan login. Silakan coba lagi nanti', 429);
        }

        // Siswa dan alumni berasal dari mst_siswa. TAHUN_LULUS menentukan tipe akun.
        // Global scope model Siswa otomatis mengecualikan data dengan IS_DELETE != 0.
        $matches = Siswa::query()
            ->whereRaw('LOWER(EMAIL_SISWA) = ?', [$email])
            ->limit(2)
            ->get();

        // Login ditolak jika email tidak ditemukan atau digunakan oleh lebih dari satu akun.
        $akun = $matches->count() === 1 ? $matches->first() : null;

        if (! $akun || ! Hash::check($request->validated('password'), $akun->PASSWORD_SISWA)) {
            // catat kegagalan selama lima menit sebelum counter kedaluwarsa
            RateLimiter::hit($throttleKey, 300);

            return ApiResponse::error('Email atau password salah', 401);
        }

        // hapus seluruh hit gagal untuk email dan IP ini setelah login berhasil
        RateLimiter::clear($throttleKey);

        $actorType = $akun->TAHUN_LULUS === null ? 'siswa' : 'alumni';
        $roleName = $actorType === 'siswa' ? 'Siswa' : 'Alumni';

        // NISN digunakan sebagai username log
        $accessLog = AccessLog::create([
            'START_LOGIN' => now(),
            'USERNAME' => $akun->NISN_SISWA,
            'ROLE' => $roleName,
        ]);

        // Ability token membatasi akses sesuai tipe akun hasil autentikasi.
        $token = $akun->createToken(
            $actorType.'_auth_token',
            [
                'access_log:'.$accessLog->ID_ACCESS_LOG,
                'role:'.$actorType,
                'role_name:'.$roleName,
            ]
        )->plainTextToken;

        $akun->load('programKeahlian');

        return ApiResponse::success([
            'token' => $token,
            'access_log_id' => $accessLog->ID_ACCESS_LOG,
            'actor_type' => $actorType,
            'user' => new SiswaAuthResource($akun),
        ], 'Login '.$roleName.' berhasil');
    }

    public function me(Request $request): JsonResponse
    {
        $akun = $this->authenticatedAccount($request);

        if (! $akun) {
            return ApiResponse::forbidden('Akses siswa atau alumni tidak valid');
        }

        $akun->load('programKeahlian');
        $isAlumni = $akun->TAHUN_LULUS !== null;

        return ApiResponse::success([
            'actor_type' => $isAlumni ? 'alumni' : 'siswa',
            'user' => $isAlumni
                ? new AlumniAuthResource($akun)
                : new SiswaAuthResource($akun),
        ]);
    }

    public function changePassword(ChangePasswordSiswaRequest $request): JsonResponse
    {
        $akun = $this->authenticatedAccount($request);

        if (! $akun) {
            return ApiResponse::forbidden('Akses siswa atau alumni tidak valid');
        }

        $data = $request->validated();

        if (! Hash::check($data['password_lama'], $akun->PASSWORD_SISWA)) {
            return ApiResponse::error('Password lama tidak sesuai', 422, [
                'password_lama' => ['Password lama tidak sesuai.'],
            ]);
        }

        $akun->PASSWORD_SISWA = Hash::make($data['password_baru']);
        $akun->save();

        $currentTokenId = $akun->currentAccessToken()?->id;

        $akun->tokens()
            ->when($currentTokenId, fn ($query) => $query->where('id', '!=', $currentTokenId))
            ->delete();

        return ApiResponse::success(
            null,
            'Password '.$this->roleName($akun).' berhasil diubah'
        );
    }

    public function forgotPassword(ForgotPasswordSiswaRequest $request): JsonResponse
    {
        $email = strtolower(trim($request->validated('email')));

        $matches = Siswa::query()
            ->whereRaw('LOWER(EMAIL_SISWA) = ?', [$email])
            ->limit(2)
            ->get();

        $akun = $matches->count() === 1 ? $matches->first() : null;

        if (! $akun) {
            return ApiResponse::error('Email siswa atau alumni tidak ditemukan di sistem kami', 404);
        }

        try {
            $tempPassword = Str::random(10).'A1!';
            $roleName = $akun->TAHUN_LULUS === null ? 'Siswa' : 'Alumni';

            $akun->PASSWORD_SISWA = Hash::make($tempPassword);
            $akun->save();

            Mail::to($akun->EMAIL_SISWA)->send(
                new TemporaryPasswordKesiswaanMail(
                    $akun->NAMA_SISWA_TETAP,
                    $roleName,
                    $tempPassword
                )
            );

            $maskedEmail = preg_replace('/(?<=.).(?=.*@)/', '*', $akun->EMAIL_SISWA);

            return ApiResponse::success(
                null,
                'Password sementara telah dikirim ke email '.$roleName.' ('.$maskedEmail.').'
            );
        } catch (\Exception $e) {
            return ApiResponse::error('Gagal mengirim email. Silakan coba beberapa saat lagi.', 500);
        }
    }

    public function logout(Request $request): JsonResponse
    {
        $akun = $this->authenticatedAccount($request);
        $token = $akun?->currentAccessToken();

        if (! $akun || ! $token) {
            return ApiResponse::unauthorized('Akses siswa atau alumni tidak valid');
        }

        $accessLogAbility = collect($token->abilities ?? [])
            ->first(fn ($ability) => str_starts_with($ability, 'access_log:'));

        if ($accessLogAbility) {
            AccessLog::where('ID_ACCESS_LOG', str_replace('access_log:', '', $accessLogAbility))
                ->update(['END_LOGIN' => now()]);
        }

        $token->delete();

        return ApiResponse::success(null, 'Logout '.$this->roleName($akun).' berhasil');
    }

    private function authenticatedAccount(Request $request): ?Siswa
    {
        $akun = $request->user();

        return $akun instanceof Siswa ? $akun : null;
    }

    private function roleName(Siswa $akun): string
    {
        return $akun->TAHUN_LULUS === null ? 'siswa' : 'alumni';
    }
}
