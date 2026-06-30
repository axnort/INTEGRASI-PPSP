<?php

namespace App\Http\Middleware;

use App\Responses\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRoleSelected
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     * @return \Symfony\Component\HttpFoundation\Response
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = auth()->user();

        if (!$user) {
            return ApiResponse::error("Anda belum login. Tolong login terlebih dahulu", 401);
        }

        $token = $user->currentAccessToken();

        if (!$token) {
            return ApiResponse::error("Anda belum login. Tolong login terlebih dahulu", 401);
        }

        $roleAbility = collect($token->abilities ?? [])
            ->first(fn ($ability) => str_starts_with($ability, 'role_id:'));

        $roleValue = $roleAbility ? str_replace('role_id:', '', $roleAbility) : null;
        $roleId = $roleValue && ctype_digit($roleValue) ? (int) $roleValue : null;
        $hasRole = $roleId && $user->getMenusForJabatan($roleId) !== null;

        if (!$hasRole) {
            return ApiResponse::error("Anda belum memilih role. Silakan login dan memilih role", 403);
        }

        return $next($request);
    }
}
