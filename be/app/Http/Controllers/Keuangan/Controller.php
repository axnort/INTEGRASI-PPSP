<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Controller as BaseController;
use App\Responses\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

class Controller extends BaseController
{
    protected function success($data = null, string $message = 'Success', int $code = 200)
    {
        return ApiResponse::success($data, $message, $code);
    }

    protected function created($data = null, string $message = 'Created')
    {
        return ApiResponse::success($data, $message, 201);
    }

    protected function error(string $message = 'Error', int $code = 400, $errors = null)
    {
        return ApiResponse::error($message, $code, $errors);
    }

    protected function paginated($data, LengthAwarePaginator $paginator, string $message = 'Success')
    {
        return ApiResponse::success([
            'items' => $data,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ], $message);
    }

    protected function getPerPage(Request $request, int $default = 10): int
    {
        $perPage = (int) $request->input('per_page', $default);

        return max(1, min($perPage, 100));
    }
}
