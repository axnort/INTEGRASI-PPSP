<?php

namespace App\Http\Resources;

use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KaryawanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $isCurrentUser = $request->user() && (string) $this->NIP_KARYAWAN === (string) $request->user()->NIP_KARYAWAN;

        $jabatanRoles = [];
        $jabatanAktif = null;
        $menus = [];
        $hasGuruMapel = false;

        if ($isCurrentUser) {
            $jabatanRoles = $this->getActiveJabatanWithMenus();
            $token = $request->user()->currentAccessToken();
            if ($token) {
                $roleAbility = collect($token->abilities ?? [])
                    ->first(fn($ability) => str_starts_with($ability, 'role_id:'));

                $roleValue = $roleAbility ? str_replace('role_id:', '', $roleAbility) : null;
                $roleId = $roleValue && ctype_digit($roleValue) ? (int) $roleValue : null;
                $menus = $roleId ? $this->getMenusForJabatan($roleId) ?? [] : [];
                if ($roleId) {
                    $jabatanAktif = collect($jabatanRoles)->first(
                        fn ($jabatan) => (int) ($jabatan['id_jabatan'] ?? 0) === $roleId
                    );
                }
            }

            $hasGuruMapel = DB::table('guru_mapel')
                ->where('NIP_KARYAWAN', $this->NIP_KARYAWAN)
                ->exists();
        } else {
            if ($this->relationLoaded('jabatanStr')) {
                $jabatanRoles = $this->jabatanStr->map(function ($jab) {
                    return [
                        'id_jabatan'        => $jab->ID_JABATAN,
                        'deskripsi_jabatan' => $jab->DESKRIPSI_JABATAN,
                        'is_valid_jabatan'  => $jab->IS_VALID_JABATAN,
                        'pivot'             => $jab->pivot ? [
                            'no_sk_jabatan'       => $jab->pivot->NO_SK_JABATAN,
                            'tgl_mulai_jabatan'   => $jab->pivot->TGL_MULAI_JABATAN,
                            'tgl_selesai_jabatan' => $jab->pivot->TGL_SELESAI_JABATAN,
                        ] : null,
                    ];
                })->all();
            }
        }

        return [
            'nip_karyawan' => $this->NIP_KARYAWAN,
            'nama_karyawan' => $this->NAMA_KARYAWAN,
            'nama_lengkap_gelar' => $this->NAMA_LENGKAP_GELAR,
            'golongan_karyawan' => $this->GOLONGAN_KARYAWAN,
            'jabatan_fungsional' => $this->JABATAN_FUNGSIONAL,
            'tgl_masuk' => $this->TANGGAL_MASUK,
            'status_kepegawaian' => $this->STATUS_KEPEGAWAIAN,
            'nik_karyawan' => $this->NIK_KARYAWAN,
            'tempat_lahir_karyawan' => $this->TEMPAT_LAHIR_KARYAWAN,
            'gender_karyawan' => $this->GENDER_KARYAWAN,
            'tgl_lahir_karyawan' => $this->TGL_LAHIR_KARYAWAN,
            'alamat_karyawan' => $this->ALAMAT_KARYAWAN,
            'no_hp_karyawan' => $this->NO_HP_KARYAWAN,
            'email_karyawan' => $this->EMAIL_KARYAWAN,
            'pendidikan_terakhir_karyawan' => $this->PEND_TERAKHIR_KARYAWAN,
            'prodi_karyawan' => $this->PRODI_KARYAWAN,
            'sertifikat_pendidik' => $this->SERTIFIKAT_PENDIDIK,
            'link_foto_karyawan' => $this->LINK_FOTO_KARYAWAN,
            'jabatan' => \App\Http\Resources\JabatanResource::collection($this->whenLoaded('jabatanStr')),
            'jabatan_roles' => $jabatanRoles,
            'jabatan_aktif' => $jabatanAktif,
            'menus' => $menus,
            'has_guru_mapel' => $hasGuruMapel,
            'unit' => $this->unit,
        ];
    }
}
