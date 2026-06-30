<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

class MstPkgCollection extends ResourceCollection
{
    public function toArray(Request $request): array
    {
        return [
            'data' => $this->collection->map(function ($item) {
                return [
                    'id_mst_pkg' => $item->ID_MST_PKG,
                    'nama_kompetensi_pkg' => $item->NAMA_KOMPETENSI_PKG,
                    'jenis_kompetensi_pkg' => $item->JENIS_KOMPETENSI_PKG,
                    'bobot_kompetensi_pkg' => $item->BOBOT_KOMPETENSI_PKG,
                ];
            }),
        ];
    }
}
