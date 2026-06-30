<?php

namespace App\Services\Coffeeshop;

use Illuminate\Support\Facades\Http;
use Throwable;

class RecaptchaService
{
    public function verify(string $token, ?string $ipAddress = null): array
    {
        $isEnabled = (bool) config('services.recaptcha.enabled', true);

        if (! $isEnabled) {
            return [
                'success' => true,
                'message' => null,
            ];
        }

        $secretKey = (string) config('services.recaptcha.secret_key', '');
        $verifyUrl = (string) config('services.recaptcha.verify_url', 'https://www.google.com/recaptcha/api/siteverify');
        $timeoutSeconds = max(1, (int) config('services.recaptcha.timeout_seconds', 5));

        if ($secretKey === '') {
            return [
                'success' => false,
                'message' => 'Konfigurasi reCAPTCHA secret key belum diatur.',
            ];
        }

        try {
            $response = Http::asForm()
                ->timeout($timeoutSeconds)
                ->post($verifyUrl, [
                    'secret' => $secretKey,
                    'response' => $token,
                    'remoteip' => $ipAddress,
                ]);
        } catch (Throwable) {
            return [
                'success' => false,
                'message' => 'Layanan verifikasi reCAPTCHA tidak dapat diakses.',
            ];
        }

        if (! $response->ok()) {
            return [
                'success' => false,
                'message' => 'Gagal melakukan verifikasi reCAPTCHA.',
            ];
        }

        $payload = $response->json();
        $isSuccess = (bool) ($payload['success'] ?? false);

        if ($isSuccess) {
            return [
                'success' => true,
                'message' => null,
            ];
        }

        $errorCodes = $payload['error-codes'] ?? [];
        $errorCode = is_array($errorCodes) && isset($errorCodes[0]) ? (string) $errorCodes[0] : '';

        return [
            'success' => false,
            'message' => $this->resolveFailureMessage($errorCode),
        ];
    }

    protected function resolveFailureMessage(string $errorCode): string
    {
        return match ($errorCode) {
            'missing-input-secret' => 'Secret key reCAPTCHA tidak ditemukan.',
            'invalid-input-secret' => 'Secret key reCAPTCHA tidak valid.',
            'missing-input-response' => 'Token reCAPTCHA wajib diisi.',
            'invalid-input-response' => 'Token reCAPTCHA tidak valid.',
            'bad-request' => 'Permintaan verifikasi reCAPTCHA tidak valid.',
            'timeout-or-duplicate' => 'Token reCAPTCHA sudah kadaluarsa atau sudah pernah dipakai.',
            default => 'Verifikasi reCAPTCHA gagal.',
        };
    }
}
