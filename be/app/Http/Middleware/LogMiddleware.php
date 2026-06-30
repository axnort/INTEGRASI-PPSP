<?php

namespace App\Http\Middleware;

use App\Models\ActivityLog;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class LogMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }

    public function terminate(Request $request, Response $response): void
    {
        try {
            if ($request->is(
                'api/auth/login',
                'api/siswa/login',
                'api/alumni/login',
                'api/calon-siswa/login',
                'api/calon-siswa/register',
                'api/login'
            )) {
                return;
            }

            $user = Auth::user();

            if (!$user) {
                $this->logCoffeeshopActivity($request, $response);

                return;
            }

            $abilities = $user->currentAccessToken()?->abilities ?? [];

            $accessLogAbility = collect($abilities)
                ->first(fn ($a) => str_starts_with($a, 'access_log:'));

            if ($accessLogAbility) {
                $accessLogId = str_replace('access_log:', '', $accessLogAbility);

                \App\Models\AccessLog::where('ID_ACCESS_LOG', $accessLogId)
                    ->update(['END_LOGIN' => now()]);

                $roleAbility = collect($abilities)
                    ->first(fn ($a) => str_starts_with($a, 'role_name:'));
                $actorRole = $roleAbility
                    ? str_replace('role_name:', '', $roleAbility)
                    : ($user->JABATAN_FUNGSIONAL ?? 'guest');

                ActivityLog::create([
                    'ID_ACCESS_LOG' => $accessLogId,
                    'EVENT_TIME' => now(),
                    'ACTOR_USERNAME' => $user->NIP_KARYAWAN ?? $user->NAMA_KARYAWAN ?? $user->NISN_SISWA ?? $user->NAMA_SISWA_TETAP ?? $user->EMAIL_CALON_SISWA ?? $user->NAMA_CALON,
                    'ACTOR_ROLE' => $actorRole,
                    'ACTIVITY_NAME' => Str::limit($this->resolveActivityName($request), 100, ''),
                    'RELATED_DATA' => Str::limit($request->path(), 100, ''),
                    'ACTIVITY_DESCRIPTION' => Str::limit(
                        $this->buildDescription($request, $response),
                        255,
                        ''
                    ),
                ]);
            }

        } catch (\Exception $e) {
            \Log::error($e);
        }
    }

    private function logCoffeeshopActivity(Request $request, Response $response): void
    {
        if (!$request->attributes->has('auth.actor')) {
            return;
        }

        if ($request->is('api/logout', 'api/change-password')) {
            return;
        }

        $accessLogId = $this->resolveCoffeeshopAccessLogId($request);

        if (!$accessLogId) {
            return;
        }

        \App\Models\AccessLog::where('ID_ACCESS_LOG', $accessLogId)
            ->update(['END_LOGIN' => now()]);

        ActivityLog::create([
            'ID_ACCESS_LOG' => $accessLogId,
            'EVENT_TIME' => now(),
            'ACTOR_USERNAME' => $this->resolveCoffeeshopUsername($request),
            'ACTOR_ROLE' => $this->resolveCoffeeshopRole($request),
            'ACTIVITY_NAME' => Str::limit($this->resolveActivityName($request), 100, ''),
            'RELATED_DATA' => Str::limit($request->path(), 100, ''),
            'ACTIVITY_DESCRIPTION' => Str::limit(
                $this->buildDescription($request, $response),
                255,
                ''
            ),
        ]);
    }

    private function resolveCoffeeshopAccessLogId(Request $request): ?int
    {
        $accessLogId = $request->attributes->get('auth.access_log_id');

        if (is_numeric($accessLogId)) {
            return (int) $accessLogId;
        }

        $tokenPayload = $request->attributes->get('auth.token_payload');
        $payloadAccessLogId = is_array($tokenPayload) ? ($tokenPayload['access_log_id'] ?? null) : null;

        return is_numeric($payloadAccessLogId) ? (int) $payloadAccessLogId : null;
    }

    private function resolveCoffeeshopUsername(Request $request): ?string
    {
        $username = $request->attributes->get('auth.username');

        if (is_string($username) && trim($username) !== '') {
            return trim($username);
        }

        $actor = $request->attributes->get('auth.actor');

        if (!is_object($actor)) {
            return null;
        }

        return $actor->NIP_KARYAWAN
            ?? $actor->NAMA_KARYAWAN
            ?? $actor->NISN_SISWA
            ?? $actor->NAMA_SISWA_TETAP
            ?? null;
    }

    private function resolveCoffeeshopRole(Request $request): ?string
    {
        $role = $request->attributes->get('auth.role');

        if (is_string($role) && trim($role) !== '') {
            return trim($role);
        }

        $access = $request->attributes->get('auth.access');

        return is_array($access) && is_string($access['role'] ?? null)
            ? trim($access['role'])
            : null;
    }

    /**
     * Tentukan nama aktivitas berdasarkan method
     */
    private function resolveActivityName(Request $request): string
    {
        $accessName = $request->attributes->get('menu_name');

        if ($accessName) {
            $menu = \App\Menu::tryFrom($accessName);

            if (!$menu) {
                $menu = \App\MenuKesiswaan::tryFrom($accessName);
            }

            if (!$menu) {
                $menu = \App\MenuPerpustakaan::tryFrom($accessName);
            }

            if (!$menu) {
                $menu = \App\MenuCoffeeshop::tryFrom($accessName);
            }

            if ($menu) {
                return strtoupper($menu->description()); 
            }
            
            return strtoupper($accessName);
        }

        return match ($request->method()) {
            'POST'         => 'CREATE',
            'PUT', 'PATCH' => 'UPDATE',
            'DELETE'       => 'DELETE',
            default        => 'VIEW',
        };
    }

    /**
     * Deskripsi aktivitas
     */
    private function buildDescription(Request $request, Response $response): string
    {
        return sprintf(
            '[%s] %s %s - Status: %s',
            $request->ip(),
            $request->method(),
            $request->path(),
            $response->getStatusCode()
        );
    }
}
