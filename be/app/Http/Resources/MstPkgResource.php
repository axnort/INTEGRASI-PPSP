<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MstPkgResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id_mst_pkg' => $this->ID_MST_PKG,
            'nama_kompetensi_pkg' => $this->NAMA_KOMPETENSI_PKG,
            'jenis_kompetensi_pkg' => $this->JENIS_KOMPETENSI_PKG,
            'bobot_kompetensi_pkg' => $this->BOBOT_KOMPETENSI_PKG,
            'is_delete' => $this->IS_DELETE,
        ];
    }
}
