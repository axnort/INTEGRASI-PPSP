<?php

namespace App\Services\Coffeeshop;

use App\Models\MstKaryawan;
use App\Models\MstSiswa;
use App\Models\Siswa;
use Carbon\CarbonImmutable;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;

class ActorTokenService
{
    // Token aktif selama 12 jam.
    private const TOKEN_TTL_MINUTES = 720;

    // Buat token baru setelah login berhasil.
    public function issue(string $actorType, Siswa|MstKaryawan $actor, array $extraPayload = []): array
    {
        $expiresAt = CarbonImmutable::now()->addMinutes(self::TOKEN_TTL_MINUTES);
        $newToken = $actor->createToken(
            $this->buildTokenName($actorType, $actor),
            $this->buildAbilities($extraPayload),
            $expiresAt,
        );

        return [
            'access_token' => $newToken->plainTextToken,
            'token_type' => 'Bearer',
            'expires_at' => $expiresAt->toIso8601String(),
        ];
    }

    // Baca token dari request dan ubah lagi menjadi payload.
    public function decode(?string $token): ?array
    {
        return $this->parsePayload($token);
    }

    public function inspect(?string $token): ?array
    {
        return $this->parsePayload($token, true);
    }

    public function revoke(?string $token): bool
    {
        $accessToken = $this->findAccessToken($token);

        return $accessToken?->delete() === true;
    }

    public function exists(?string $token): bool
    {
        return $this->findAccessToken($token) !== null;
    }

    protected function parsePayload(?string $token, bool $allowExpired = false): ?array
    {
        $accessToken = $this->findAccessToken($token);

        if (! $accessToken instanceof PersonalAccessToken || $accessToken->expires_at === null) {
            return null;
        }

        $resolvedExpiry = CarbonImmutable::parse($accessToken->expires_at);

        if (! $allowExpired && $resolvedExpiry->isPast()) {
            return null;
        }

        if (! $allowExpired) {
            $accessToken->forceFill([
                'last_used_at' => now(),
            ])->save();
        }

        $actorType = $this->resolveActorType($accessToken->tokenable_type);
        $actorId = $accessToken->tokenable_id;

        if (! is_string($actorType) || ! is_scalar($actorId) || trim((string) $actorId) === '') {
            return null;
        }

        return [
            'actor_type' => $actorType,
            'actor_id' => (string) $actorId,
            'issued_at' => $accessToken->created_at?->toIso8601String(),
            'expires_at' => $resolvedExpiry->toIso8601String(),
            'access_log_id' => $this->extractAbilityValue($accessToken, 'access_log:', 'int'),
            'username' => $this->extractAbilityValue($accessToken, 'username:'),
            'role' => $this->extractAbilityValue($accessToken, 'role_name:'),
        ];
    }

    protected function findAccessToken(?string $token): ?PersonalAccessToken
    {
        if (! is_string($token) || trim($token) === '') {
            return null;
        }

        $model = Sanctum::$personalAccessTokenModel;
        $accessToken = $model::findToken($token);

        return $accessToken instanceof PersonalAccessToken
            ? $accessToken
            : null;
    }

    protected function resolveActorType(?string $tokenableType): ?string
    {
        return match ($tokenableType) {
            MstKaryawan::class => 'karyawan',
            Siswa::class, MstSiswa::class => 'siswa',
            default => null,
        };
    }

    protected function buildTokenName(string $actorType, Siswa|MstKaryawan $actor): string
    {
        return sprintf('login:%s:%s', $actorType, (string) $actor->getKey());
    }

    protected function buildAbilities(array $extraPayload): array
    {
        $abilities = ['*'];

        $accessLogId = $this->normalizeNumeric($extraPayload['access_log_id'] ?? null);
        if ($accessLogId !== null) {
            $abilities[] = 'access_log:'.$accessLogId;
        }

        $username = $this->normalizeString($extraPayload['username'] ?? null);
        if ($username !== null) {
            $abilities[] = 'username:'.$username;
        }

        $role = $this->normalizeString($extraPayload['role'] ?? null);
        if ($role !== null) {
            $abilities[] = 'role_name:'.$role;
        }

        return $abilities;
    }

    protected function extractAbilityValue(PersonalAccessToken $accessToken, string $prefix, string $type = 'string'): string|int|null
    {
        $abilities = is_array($accessToken->abilities) ? $accessToken->abilities : [];
        $ability = collect($abilities)->first(
            fn ($value): bool => is_string($value) && str_starts_with($value, $prefix)
        );

        if (! is_string($ability)) {
            return null;
        }

        $value = substr($ability, strlen($prefix));

        return $type === 'int'
            ? $this->normalizeNumeric($value)
            : $this->normalizeString($value);
    }

    protected function normalizeString(mixed $value): ?string
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        return trim($value);
    }

    protected function normalizeNumeric(mixed $value): ?int
    {
        return is_numeric($value) ? (int) $value : null;
    }
}
