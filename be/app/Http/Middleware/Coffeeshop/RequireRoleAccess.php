<?php

namespace App\Http\Middleware\Coffeeshop;

use App\Services\Coffeeshop\CoffeeshopAccessService;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RequireRoleAccess
{
    // Inject access service untuk normalisasi role.
    public function __construct(
        private readonly CoffeeshopAccessService $accessService,
    ) {
    }

    // Middleware ini mengecek apakah role user sesuai dengan role route.
    public function handle(Request $request, Closure $next, string ...$roles): mixed
    {
        // Access diambil dari middleware auth.actor yang jalan sebelumnya.
        $access = $request->attributes->get('auth.access');

        // Kalau access tidak ada, berarti user belum terautentikasi.
        if (! is_array($access)) {
            return $this->unauthorized();
        }

        // Rapikan semua role dari route agar formatnya konsisten.
        $requiredRoles = array_values(array_filter(array_map(
            fn (string $role): ?string => $this->accessService->normalizeRoleKey($role),
            $roles,
        )));

        // Kalau route tidak minta role apa pun, langsung lanjut.
        if ($requiredRoles === []) {
            return $next($request);
        }

        // Ambil role user yang sedang login.
        $role = $access['role'] ?? null;

        // Kalau role user tidak cocok dengan role route, user tidak boleh masuk.
        if (! is_string($role) || ! in_array($role, $requiredRoles, true)) {
            return $this->forbidden();
        }

        // Kalau ada role yang cocok, lanjutkan request.
        return $next($request);
    }

    // Response standar kalau request belum login.
    protected function unauthorized(): JsonResponse
    {
        return response()->json([
            'message' => 'Unauthenticated.',
        ], 401);
    }

    // Response standar kalau user login tapi tidak punya role yang sesuai.
    protected function forbidden(): JsonResponse
    {
        return response()->json([
            'message' => 'Akses ditolak.',
        ], 403);
    }
}
