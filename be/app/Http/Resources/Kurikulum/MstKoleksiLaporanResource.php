<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstKoleksiLaporanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_MST_LAPORAN' => $this->ID_MST_LAPORAN,
            'ID_PKL_SISWA' => $this->ID_PKL_SISWA,
            'IS_DELETE' => $this->IS_DELETE,
            'pkl_siswa' => $this->whenLoaded('pklSiswa', function () {
                return new PklSiswaResource($this->pklSiswa);
            }),
        ];
    }
}
