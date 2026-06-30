<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\ChangePasswordCalonSiswaRequest;
use App\Http\Requests\Kesiswaan\ForgotPasswordCalonSiswaRequest;
use App\Http\Requests\Kesiswaan\LoginCalonSiswaRequest;
use App\Http\Requests\Kesiswaan\RegisterCalonSiswaRequest;
use App\Http\Resources\Kesiswaan\CalonSiswaAuthResource;
use App\Mail\TemporaryPasswordKesiswaanMail;
use App\Models\AccessLog;
use App\Models\CalonSiswa;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class CalonSiswaAuthController extends Controller
{
    public function register(RegisterCalonSiswaRequest $request): JsonResponse
    {
        $throttleKey = 'register-calon-siswa:'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 3)) {
            return ApiResponse::error(
                'Terlalu banyak percobaan registrasi. Silakan coba lagi nanti',
                429,
                ['retry_after_seconds' => RateLimiter::availableIn($throttleKey)]
            );
        }

        RateLimiter::hit($throttleKey, 300);
        $data = $request->validated();

        $calonSiswa = DB::transaction(fn () => CalonSiswa::create([
            'NAMA_CALON' => $data['nama'],
            'EMAIL_CALON_SISWA' => $data['email'],
            'PASSWORD_CALON_SISWA' => Hash::make($data['password']),
            'IS_DELETE' => 0,
        ]));

        return ApiResponse::success(
            ['user' => new CalonSiswaAuthResource($calonSiswa)],
            'Registrasi akun calon siswa berhasil. Silakan login untuk melanjutkan pendaftaran',
            201
        );
    }

    public function login(LoginCalonSiswaRequest $request): JsonResponse
    {
        $email = strtolower(trim($request->validated('email')));
        $throttleKey = 'login-calon-siswa:'.$email.'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            return ApiResponse::error(
                'Terlalu banyak percobaan login. Silakan coba lagi nanti',
                429,
                ['retry_after_seconds' => RateLimiter::availableIn($throttleKey)]
            );
        }

        $matches = CalonSiswa::query()
            ->whereRaw('LOWER(EMAIL_CALON_SISWA) = ?', [$email])
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->limit(2)
            ->get();

        $calonSiswa = $matches->count() === 1 ? $matches->first() : null;

        if (! $calonSiswa || ! Hash::check($request->validated('password'), $calonSiswa->PASSWORD_CALON_SISWA)) {
            RateLimiter::hit($throttleKey, 300);

            return ApiResponse::error('Email atau password salah', 401);
        }

        RateLimiter::clear($throttleKey);

        $accessLog = AccessLog::create([
            'START_LOGIN' => now(),
            'USERNAME' => $calonSiswa->EMAIL_CALON_SISWA,
            'ROLE' => 'Calon',
        ]);

        $token = $calonSiswa->createToken(
            'calon_siswa_auth_token',
            [
                'access_log:'.$accessLog->ID_ACCESS_LOG,
                'role:calon-siswa',
                'role_name:Calon Siswa',
            ]
        )->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'access_log_id' => $accessLog->ID_ACCESS_LOG,
            'user' => new CalonSiswaAuthResource($calonSiswa),
        ], 'Login calon siswa berhasil');
    }

    public function me(Request $request): JsonResponse
    {
        $calonSiswa = $this->authenticatedCalonSiswa($request);

        if (! $calonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        return ApiResponse::success([
            'user' => new CalonSiswaAuthResource($calonSiswa),
        ]);
    }

    public function forgotPassword(ForgotPasswordCalonSiswaRequest $request): JsonResponse
    {
        $email = strtolower(trim($request->validated('email')));

        $calonSiswa = CalonSiswa::query()
            ->whereRaw('LOWER(EMAIL_CALON_SISWA) = ?', [$email])
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->first();

        if (! $calonSiswa) {
            return ApiResponse::error('Email calon siswa tidak ditemukan di sistem kami', 404);
        }

        try {
            $tempPassword = Str::random(10).'A1!';

            $calonSiswa->PASSWORD_CALON_SISWA = Hash::make($tempPassword);
            $calonSiswa->save();

            Mail::to($calonSiswa->EMAIL_CALON_SISWA)->send(
                new TemporaryPasswordKesiswaanMail(
                    $calonSiswa->NAMA_CALON,
                    'Calon Siswa',
                    $tempPassword
                )
            );

            $maskedEmail = preg_replace('/(?<=.).(?=.*@)/', '*', $calonSiswa->EMAIL_CALON_SISWA);

            return ApiResponse::success(
                null,
                'Password sementara telah dikirim ke email calon siswa ('.$maskedEmail.').'
            );
        } catch (\Exception $e) {
            return ApiResponse::error('Gagal mengirim email. Silakan coba beberapa saat lagi.', 500);
        }
    }

    public function changePassword(ChangePasswordCalonSiswaRequest $request): JsonResponse
    {
        $calonSiswa = $this->authenticatedCalonSiswa($request);

        if (! $calonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $data = $request->validated();

        if (! Hash::check($data['password_lama'], $calonSiswa->PASSWORD_CALON_SISWA)) {
            return ApiResponse::error('Password lama tidak sesuai', 422, [
                'password_lama' => ['Password lama tidak sesuai.'],
            ]);
        }

        $calonSiswa->PASSWORD_CALON_SISWA = Hash::make($data['password_baru']);
        $calonSiswa->save();

        $currentTokenId = $calonSiswa->currentAccessToken()?->id;

        $calonSiswa->tokens()
            ->when($currentTokenId, fn ($query) => $query->where('id', '!=', $currentTokenId))
            ->delete();

        return ApiResponse::success(null, 'Password calon siswa berhasil diubah');
    }

    public function logout(Request $request): JsonResponse
    {
        $calonSiswa = $this->authenticatedCalonSiswa($request);
        $token = $calonSiswa?->currentAccessToken();

        if (! $calonSiswa || ! $token) {
            return ApiResponse::unauthorized('Akses calon siswa tidak valid');
        }

        $accessLogAbility = collect($token->abilities ?? [])
            ->first(fn ($ability) => str_starts_with($ability, 'access_log:'));

        if ($accessLogAbility) {
            AccessLog::where(
                'ID_ACCESS_LOG',
                str_replace('access_log:', '', $accessLogAbility)
            )->update(['END_LOGIN' => now()]);
        }

        $token->delete();

        return ApiResponse::success(null, 'Logout calon siswa berhasil');
    }

    private function authenticatedCalonSiswa(Request $request): ?CalonSiswa
    {
        $calonSiswa = $request->user();

        return $calonSiswa instanceof CalonSiswa && ! $calonSiswa->IS_DELETE
            ? $calonSiswa
            : null;
    }
}
