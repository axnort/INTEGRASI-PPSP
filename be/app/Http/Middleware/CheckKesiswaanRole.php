<?php

namespace App\Http\Middleware;

use App\Models\CalonSiswa;
use App\Models\Siswa;
use App\Responses\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckKesiswaanRole
{
    public function handle(Request $request, Closure $next, string $role): Response
    {
        $user = $request->user();

        if (!$user) {
            return ApiResponse::unauthorized('Akses ditolak. Anda belum login');
        }

        $token = $user->currentAccessToken();

        if (!$token) {
            return ApiResponse::unauthorized('Akses ditolak. Token tidak valid');
        }

        if (!$token->can('role:'.$role)) {
            return ApiResponse::forbidden($this->forbiddenMessage($role));
        }

        if (!$this->hasValidRole($user, $role)) {
            return ApiResponse::forbidden($this->invalidAccountMessage($role));
        }

        return $next($request);
    }

    private function hasValidRole(object $user, string $role): bool
    {
        return match ($role) {
            'siswa' => $user instanceof Siswa && $user->TAHUN_LULUS === null,
            'alumni' => $user instanceof Siswa && $user->TAHUN_LULUS !== null,
            'calon-siswa' => $user instanceof CalonSiswa && ! $user->IS_DELETE,
            default => false,
        };
    }

    private function forbiddenMessage(string $role): string
    {
        return match ($role) {
            'siswa' => 'Akses ditolak. Hanya siswa yang dapat mengakses halaman ini',
            'alumni' => 'Akses ditolak. Hanya alumni yang dapat mengakses halaman ini',
            'calon-siswa' => 'Akses ditolak. Hanya calon siswa yang dapat mengakses halaman ini',
            default => 'Akses ditolak. Role kesiswaan tidak valid',
        };
    }

    private function invalidAccountMessage(string $role): string
    {
        return match ($role) {
            'siswa' => 'Akses ditolak. Akun siswa tidak aktif',
            'alumni' => 'Akses ditolak. Akun alumni tidak valid',
            'calon-siswa' => 'Akses ditolak. Akun calon siswa tidak aktif',
            default => 'Akses ditolak. Role kesiswaan tidak valid',
        };
    }
}
