<?php

namespace App\Http\Controllers;

use App\Http\Requests\ValidateSignatureQrRequest;
use App\Responses\ApiResponse;
use App\Services\SignatureQrService;
use Illuminate\Http\JsonResponse;

class SignatureQrController extends Controller
{
    public function validate(ValidateSignatureQrRequest $request, SignatureQrService $signatureQr): JsonResponse
    {
        $result = $signatureQr->validateToken($request->validated('token'));

        return ApiResponse::success($result, $result['message']);
    }
}
