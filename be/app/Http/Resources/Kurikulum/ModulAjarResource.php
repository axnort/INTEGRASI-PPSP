<?php

namespace App\Http\Resources\Kurikulum;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ModulAjarResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'ID_MODUL_AJAR' => $this->ID_MODUL_AJAR,
            'ID_KKTP' => $this->ID_KKTP,
            'JUDUL_MODUL' => $this->JUDUL_MODUL,
            'KEGIATAN_AWAL' => $this->KEGIATAN_AWAL,
            'KEGIATAN_INTI' => $this->KEGIATAN_INTI,
            'KEGIATAN_PENUTUP' => $this->KEGIATAN_PENUTUP,
            'LAMPIRAN_MODUL' => $this->LAMPIRAN_MODUL,
            'kktp' => $this->whenLoaded('kktps', fn () => $this->kktp),
            'kktps' => $this->whenLoaded('kktps'),
        ];
    }
}
