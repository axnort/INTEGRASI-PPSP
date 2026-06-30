<?php

namespace App\Http\Resources\Coffeeshop;

use App\Models\DtPenilaianKinerjaCoffeeshop;
use App\Models\RefCapaianCoffeeshop;
use App\Models\RefElemenKompetensiCoffeeshop;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NilaiKinerjaCoffeeshopResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $siswaKelas = $this->siswaTetap?->siswaKelas;
        $kelas = $siswaKelas?->kelas;

        return [
            'id_nilai_kinerja' => $this->ID_NILAI_KINERJA,
            'nilai_kinerja' => $this->NILAI_KINERJA === null ? null : (float) $this->NILAI_KINERJA,
            'ket_kinerja' => $this->KET_KINERJA,
            'is_verified' => $this->NIP_VALIDATOR_KOORDINATOR !== null,
            'siswa' => $this->siswaTetap === null ? null : [
                'id_siswa_tetap' => $this->siswaTetap->ID_SISWA_TETAP,
                'nama_siswa_tetap' => $this->siswaTetap->NAMA_SISWA_TETAP,
                'nisn_siswa' => $this->siswaTetap->NISN_SISWA,
                'id_siswa_kelas' => $siswaKelas?->ID_SISWA_KELAS,
                'id_kelas' => $kelas?->ID_KELAS,
                'kode_kelas' => $kelas?->KODE_KELAS,
                'nama_tingkatan' => $kelas?->tingkat?->NAMA_TINGKATAN,
                'jurusan_siswa_tetap' => $kelas?->jurusan_label,
                'nama_kelas_lengkap' => $siswaKelas?->nama_kelas_lengkap,
                'kelas' => $kelas === null ? null : [
                    'id_kelas' => $kelas->ID_KELAS,
                    'kode_kelas' => $kelas->KODE_KELAS,
                    'nama_tingkatan' => $kelas->tingkat?->NAMA_TINGKATAN,
                    'jurusan_label' => $kelas->jurusan_label,
                    'nama_kelas_lengkap' => $siswaKelas?->nama_kelas_lengkap,
                ],
            ],
            'jadwal' => $this->jadwalCoffeeshop === null ? null : [
                'id_jadwal_coffeeshop' => $this->jadwalCoffeeshop->ID_JADWAL_COFFEESHOP,
                'tanggal_jadwal_coffeeshop' => optional($this->jadwalCoffeeshop->TANGGAL_JADWAL_COFFEESHOP)->format('Y-m-d'),
                'status_presensi' => $this->jadwalCoffeeshop->STATUS_PRESENSI,
                'role_coffeeshop' => $this->jadwalCoffeeshop->roleCoffeeshop === null ? null : [
                    'id_role_coffeeshop' => $this->jadwalCoffeeshop->roleCoffeeshop->ID_ROLE_COFFEESHOP,
                    'nama_role_coffeeshop' => $this->jadwalCoffeeshop->roleCoffeeshop->NAMA_ROLE_COFFEESHOP,
                ],
            ],
            'detail_penilaian' => $this->formatDetailPenilaian($this->detailPenilaian ?? []),
            'validator_koordinator' => $this->validatorKoordinator === null ? null : [
                'nip_karyawan' => $this->validatorKoordinator->NIP_KARYAWAN,
                'nama_karyawan' => $this->validatorKoordinator->NAMA_KARYAWAN ?? null,
            ],
        ];
    }

    protected function formatDetailPenilaian(iterable $detailPenilaian): array
    {
        $formatted = [];

        foreach ($detailPenilaian as $detail) {
            if (! $detail instanceof DtPenilaianKinerjaCoffeeshop) {
                continue;
            }

            $formatted[] = [
                'id_dt_penilaian_kinerja' => $detail->ID_DT_NILAI_KINERJA,
                'id_nilai_kinerja' => $detail->ID_NILAI_KINERJA,
                'kategori' => $detail->KATEGORI_DT_KINERJA,
                'id_elemen_kompetensi' => $this->resolveElemenReferenceId($detail->ELEMEN_KOMPETENSI),
                'elemen_kompetensi' => $detail->ELEMEN_KOMPETENSI,
                'nilai' => $detail->NILAI_DT_KINERJA === null ? null : (float) $detail->NILAI_DT_KINERJA,
                'id_capaian_kinerja' => $this->resolveCapaianReferenceId($detail->CAPAIAN_DT_KINERJA),
                'capaian' => $detail->CAPAIAN_DT_KINERJA,
                'keterangan' => $detail->KET_DT_KINERJA,
            ];
        }

        return $formatted;
    }

    protected function resolveElemenReferenceId(?string $label): ?int
    {
        $normalizedLabel = trim((string) $label);

        if ($normalizedLabel === '') {
            return null;
        }

        return RefElemenKompetensiCoffeeshop::query()
            ->where('KET_ELEMEN_KOMPETENSI', $normalizedLabel)
            ->value('ID_ELEMEN_KOMPETENSI');
    }

    protected function resolveCapaianReferenceId(?string $label): ?int
    {
        $normalizedLabel = trim((string) $label);

        if ($normalizedLabel === '') {
            return null;
        }

        return RefCapaianCoffeeshop::query()
            ->where('KET_CAPAIAN_KINERJA', $normalizedLabel)
            ->value('ID_CAPAIAN_KINERJA');
    }
}
