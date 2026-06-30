<?php

namespace App\Http\Controllers;

use App\Http\Requests\AssignMenuRequest;
use App\Models\JabatanStr;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccessController extends Controller
{
    public function assignMenu(AssignMenuRequest $request): JsonResponse
    {
        $data = $request->validated();

        $jabatan = JabatanStr::where('ID_JABATAN', $data['id_jabatan'])->where('IS_VALID_JABATAN', 1)->firstOrFail();

        $menuIds = collect($data['data_menu'])->pluck('id_si_role_menu')->toArray();

        $jabatan->si_menu()->sync($menuIds);

        return ApiResponse::success(null, 'Menu berhasil ditugaskan ke jabatan ini');
    }

    public function unassignMenu(AssignMenuRequest $request): JsonResponse
    {
        $data = $request->validated();

        $jabatan = JabatanStr::where('ID_JABATAN', $data['id_jabatan'])->where('IS_VALID_JABATAN', 1)->firstOrFail();

        $menuIds = collect($data['data_menu'])->pluck('id_si_role_menu')->toArray();

        $jabatan->si_menu()->detach($menuIds);

        return ApiResponse::success(null, 'Akses menu berhasil dicabut dari jabatan ini');
    }
}
