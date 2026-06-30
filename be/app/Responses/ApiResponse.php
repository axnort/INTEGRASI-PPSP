<?php

namespace App\Responses;

use Illuminate\Http\Response;

class ApiResponse
{
    /**
     * Return a standardized successful JSON response.
     *
     * @param mixed  $data    The payload data (array or object)
     * @param string $message Optional success message
     * @param int    $code    HTTP status code (default 200)
     * @return \Illuminate\Http\JsonResponse
     */
    public static function success($data = null, string $message = 'Success', int $code = 200)
    {
        $payload = [
            'status'  => true,
            'message' => $message,
            'data'    => $data,
        ];
        return response()->json($payload, $code);
    }

    /**
     * Return a standardized error JSON response.
     *
     * @param string $message Error message
     * @param int    $code    HTTP status code (default 400)
     * @param mixed  $errors  Optional detailed errors (array)
     * @return \Illuminate\Http\JsonResponse
     */
    public static function error(string $message = 'Error', int $code = 400, $errors = null)
    {
        $payload = [
            'status'  => false,
            'message' => $message,
            'errors'  => $errors,
        ];
        return response()->json($payload, $code);
    }

    /**
     * Shortcut for 404 Not Found.
     */
    public static function notFound(string $message = 'Resource not found')
    {
        return self::error($message, 404);
    }

    /**
     * Shortcut for 401 Unauthorized.
     */
    public static function unauthorized(string $message = 'Unauthorized')
    {
        return self::error($message, 401);
    }

    /**
     * Shortcut for 403 Forbidden.
     */
    public static function forbidden(string $message = 'Forbidden')
    {
        return self::error($message, 403);
    }
}
