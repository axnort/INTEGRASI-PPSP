<?php

namespace App\Http\Middleware\Coffeeshop;

use App\Models\AccessLog;
use App\Models\MstKaryawan;
use App\Models\Siswa;
use App\Services\Coffeeshop\ActorTokenService;
use App\Services\Coffeeshop\CoffeeshopAccessService;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthenticateActor
{
    // Inject service token dan service access
    public function __construct(
        private readonly ActorTokenService $tokenService,
        private readonly CoffeeshopAccessService $accessService,
    ) {
    }

    // Middleware ini memastikan request punya token login yang valid
    public function handle(Request $request, Closure $next): mixed
    {
        $bearerToken = $request->bearerToken();

        // Ambil token dari header Authorization
        $tokenPayload = $this->tokenService->decode($bearerToken);

        // Kalau token tidak valid, return 401
        if ($tokenPayload === null) {
            $this->handleUnauthorizedAccess($bearerToken);

            return $this->unauthorized();
        }

        // Cari actor asli dari payload token
        $actorType = $tokenPayload['actor_type'];
        $actor = $this->accessService->findActor($actorType, $tokenPayload['actor_id']);

        // Kalau actor sudah tidak ada di database, return 401
        if ($actor === null) {
            return $this->unauthorized();
        }

        // Hitung ulang access supaya role selalu sesuai data terbaru
        $access = $this->accessService->determineAccess($actorType, $actor);

        // Simpan hasil auth ke request attributes untuk dipakai route berikutnya
        $request->attributes->set('auth.actor_type', $actorType);
        $request->attributes->set('auth.actor', $actor);
        $request->attributes->set('auth.access', $access);
        $request->attributes->set('auth.token_payload', $tokenPayload);
        $request->attributes->set('auth.access_log_id', $tokenPayload['access_log_id'] ?? null);
        $request->attributes->set('auth.username', $this->resolveUsername($actorType, $actor, $tokenPayload));
        $request->attributes->set('auth.role', $access['role'] ?? $tokenPayload['role'] ?? null);

        // Lanjutkan request ke middleware/controller berikutnya
        return $next($request);
    }

    // Response standar kalau token tidak valid atau tidak ada
    protected function unauthorized(): JsonResponse
    {
        return response()->json([
            'message' => 'Unauthenticated.',
        ], 401);
    }

    protected function handleUnauthorizedAccess(?string $bearerToken): void
    {
        $tokenPayload = $this->tokenService->inspect($bearerToken);

        if (is_array($tokenPayload)) {
            $expiresAt = $tokenPayload['expires_at'] ?? null;

            if (is_string($expiresAt)) {
                try {
                    if (CarbonImmutable::parse($expiresAt)->isPast()) {
                        $accessLogId = $tokenPayload['access_log_id'] ?? null;

                        if (is_numeric($accessLogId)) {
                            AccessLog::where('ID_ACCESS_LOG', (int) $accessLogId)
                                ->update(['END_LOGIN' => now()]);
                        }

                        return;
                    }
                } catch (\Throwable) {
                    // Abaikan token yang memang tidak bisa diparse.
                }
            }
        }

        return;
    }

    protected function resolveUsername(string $actorType, Siswa|MstKaryawan $actor, array $tokenPayload): ?string
    {
        if (is_string($tokenPayload['username'] ?? null) && trim($tokenPayload['username']) !== '') {
            return trim($tokenPayload['username']);
        }

        if ($actorType === 'karyawan') {
            return $actor->NIP_KARYAWAN ?: $actor->EMAIL_KARYAWAN ?: (string) $actor->getKey();
        }

        return $actor->NISN_SISWA ?: $actor->KODE_CALON_SISWA ?: (string) $actor->getKey();
    }
}
