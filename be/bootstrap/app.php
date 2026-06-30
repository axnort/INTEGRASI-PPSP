<?php

use App\Http\Middleware\AccessControlMiddleware;
use App\Http\Middleware\CheckKesiswaanRole;
use App\Http\Middleware\EnsureRoleSelected;
use App\Http\Middleware\Coffeeshop\AuthenticateActor;   
use App\Http\Middleware\Coffeeshop\RequireRoleAccess;
use App\Http\Middleware\LogMiddleware;
use App\Responses\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: [
            __DIR__.'/../routes/api-keuangan.php',
            __DIR__.'/../routes/coffeeshop.php',
            __DIR__.'/../routes/perpustakaan.php',
            __DIR__.'/../routes/kesiswaan.php',
            __DIR__.'/../routes/sarpras-api.php',
            __DIR__.'/../routes/kurikulum.php',
            __DIR__.'/../routes/api.php',
        ],
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(LogMiddleware::class);
        $middleware->alias([
            'auth.actor' => AuthenticateActor::class, //untuk login coffeeshop
            'role.access' => RequireRoleAccess::class, //untuk login coffeeshop
            'access' => AccessControlMiddleware::class,
            'access.menu' => AccessControlMiddleware::class,
            'role.selected' => EnsureRoleSelected::class,
            'check.kesiswaan' => CheckKesiswaanRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (Throwable $throwable) {
            if ($throwable instanceof AuthenticationException) {
                return ApiResponse::error('Anda belum login. Tolong login terlebih dahulu', 401);
            }

            if ($throwable instanceof ValidationException) {
                return ApiResponse::error('Data tidak valid! Silakan cek ulang data Anda!', 422, $throwable->errors());
            }

            if ($throwable instanceof NotFoundHttpException) {
                return ApiResponse::error('Not Found', 404, $throwable->getMessage());
            }

            return ApiResponse::error('Internal Server Error', 500, $throwable->getMessage());
        });
    })->create();

