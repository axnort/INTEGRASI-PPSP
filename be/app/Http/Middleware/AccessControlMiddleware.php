<?php

namespace App\Http\Middleware;

use App\Responses\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AccessControlMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, ...$menuNames): Response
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
        $menus = $roleId ? $user->getMenusForJabatan($roleId) : null;

        $hasAccess = $menus
            ? $menus->pluck('nama_menu')->intersect($menuNames)->isNotEmpty()
            : false;

        if (!$hasAccess) {
            $listMenus = implode(', ', $menuNames);
            return ApiResponse::error("Anda tidak memiliki akses ke menu: $listMenus", 403);
        }

        // Optional: Simpan menu pertama yang cocok ke atribut request jika dibutuhkan
        $request->attributes->set('menu_name', $menuNames[0]);

        return $next($request);
    }
}
