<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;

use App\Models\Pendaftaran;
use App\Models\Wawancara;
use App\Responses\ApiResponse;
use Illuminate\Http\Request;

class WawancaraController extends Controller
{
    protected function transformPendaftaran(Pendaftaran $pendaftaran, ?string $nipKaryawan = null): array
    {
        $calon = $pendaftaran->calonSiswa;
        $jalur = $pendaftaran->jalurPendaftaran;
        $tahunAjaran = $pendaftaran->tahunAjaran;
        $wawancaras = $pendaftaran->wawancaras;

        if ($nipKaryawan) {
            $wawancaras = $wawancaras->where('NIP_KARYAWAN', $nipKaryawan);
        }

        $wawancara = $wawancaras->sortByDesc('ID_WAWANCARA')->first();

        return [
            'ID_WAWANCARA' => $wawancara?->ID_WAWANCARA,
            'ID_PENDAFTARAN' => $pendaftaran->ID_PENDAFTARAN,
            'NIP_KARYAWAN' => $wawancara?->NIP_KARYAWAN,
            'NAMA_KARYAWAN' => $wawancara?->karyawan?->NAMA_KARYAWAN,
            'TGL_WAWANCARA' => $this->dateOnly($wawancara?->TGL_WAWANCARA),
            'WAKTU_WAWANCARA' => $wawancara?->WAKTU_WAWANCARA,
            'TEMPAT_WAWANCARA' => $wawancara?->TEMPAT_WAWANCARA,
            'HASIL_WAWANCARA' => $wawancara?->HASIL_WAWANCARA,
            'NAMA_CALON' => $calon?->NAMA_CALON,
            'NO_HP' => $calon?->NO_HP_CALON,
            'NAMA_GELOMBANG' => $jalur?->NAMA_JALUR,
            'NO_PENDAFTARAN' => $pendaftaran->NO_PENDAFTARAN,
            'TGL_DAFTAR' => $this->dateOnly($pendaftaran->TGL_DAFTAR),
            'STATUS_PENDAF' => $pendaftaran->STATUS_PENDAF,
            'KODE_TA' => $calon?->KODE_TA,
            'TAHUN_AJARAN' => collect([
                $tahunAjaran?->TA,
                $tahunAjaran?->SEMESTER,
            ])->filter()->implode(' - '),
            'JALUR_PENDAFTARAN' => $jalur?->NAMA_JALUR,
            'EMAIL_CALON_SISWA' => $calon?->EMAIL_CALON_SISWA,
            'NO_HP_CALON' => $calon?->NO_HP_CALON,
            'NAMA_AYAH' => $calon?->NAMA_AYAH,
            'PEKERJAAN_AYAH' => $calon?->PEKERJAAN_AYAH,
            'PENGHASILAN_AYAH' => $calon?->PENGHASILAN_AYAH,
            'NAMA_IBU' => $calon?->NAMA_IBU,
            'PEKERJAAN_IBU' => $calon?->PEKERJAAN_IBU,
            'PENGHASILAN_IBU' => $calon?->PENGHASILAN_IBU,
            'NAMA_WALI' => $calon?->NAMA_WALI,
            'PEKERJAAN_WALI' => $calon?->PEKERJAAN_WALI,
            'JUMLAH_PENGHASILAN_ORTU' => $calon?->JUMLAH_PENGHASILAN_ORTU,
            'ASAL_SEKOLAH' => $calon?->ASAL_SEKOLAH,
            'NILAI_BHS_INDO' => $pendaftaran->NILAI_BHS_INDO,
            'NILAI_BHS_ING' => $pendaftaran->NILAI_BHS_ING,
            'NILAI_MTK' => $pendaftaran->NILAI_MTK,
            'NILAI_IPA' => $pendaftaran->NILAI_IPA,
            'PILIHAN_PRODI' => $pendaftaran->PILIHAN_PRODI,
            'UKURAN_BAJU' => $pendaftaran->UKURAN_BAJU,
            'ALASAN_PRODI' => $pendaftaran->ALASAN_PRODI,
            'HOBI' => $pendaftaran->HOBI,
            'CITA_CITA' => $pendaftaran->CITA_CITA,
            'ORGANISASI_DIIKUTI' => $pendaftaran->ORGANISASI_DIIKUTI,
            'SUMBER_INFO' => $pendaftaran->SUMBER_INFO,
            'ALASAN_DAFTAR' => $pendaftaran->ALASAN_DAFTAR,
            'ORANG_DIHORMATI' => $pendaftaran->ORANG_DIHORMATI,
            'PRESTASI' => ($calon?->prestasis ?? collect())
                ->map(fn ($prestasi) => [
                    'ID_PRESTASI_CALON' => $prestasi->ID_PRESTASI_CALON,
                    'JENIS_PRESTASI' => $prestasi->JENIS_PRESTASI,
                    'NAMA_PRESTASI' => $prestasi->NAMA_PRESTASI,
                ])
                ->values()
                ->all(),
        ];
    }

    private function dateOnly($value): ?string
    {
        return $value ? substr((string) $value, 0, 10) : null;
    }

    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));
        $kodeTa = trim((string) $request->query('kode_ta', ''));
        $nipKaryawan = trim((string) $request->query('nip_karyawan', ''));
        $perPage = $request->integer('per_page', 10);
        $allowedPerPageOptions = [10, 25, 50, 100];

        if (!in_array($perPage, $allowedPerPageOptions, true)) {
            $perPage = 10;
        }

        $query = Pendaftaran::query()
            ->with([
                'calonSiswa.prestasis',
                'jalurPendaftaran',
                'tahunAjaran',
                'wawancaras.karyawan',
            ])
            ->where('STATUS_PENDAF', 'TERKIRIM')
            ->where('STATUS_VERIF_BAYAR', 'TERVERIFIKASI')
            ->whereHas('dokumenCalonSiswas')
            ->whereDoesntHave('dokumenCalonSiswas', function ($builder) {
                $builder->where(function ($dokumenQuery) {
                    $dokumenQuery->whereNull('STATUS_VERIF_DOKUMEN')
                        ->orWhere('STATUS_VERIF_DOKUMEN', '!=', 'TERVERIFIKASI');
                });
            })
            ->whereHas('wawancaras')
            ->orderByDesc('ID_PENDAFTARAN');

        if ($search !== '') {
            $query->where(function ($builder) use ($search) {
                $builder->where('NO_PENDAFTARAN', 'like', '%' . $search . '%')
                    ->orWhereHas('calonSiswa', function ($calonQuery) use ($search) {
                        $calonQuery->where('NAMA_CALON', 'like', '%' . $search . '%');
                    });
            });
        }

        if ($request->filled('kode_gelombang')) {
            $query->where('JALUR_PENDAF', $request->input('kode_gelombang'));
        }

        if ($kodeTa !== '') {
            $query->where('KODE_TA', $kodeTa);
        }

        if ($nipKaryawan !== '') {
            $query->whereHas('wawancaras', function ($builder) use ($nipKaryawan) {
                $builder->where('NIP_KARYAWAN', $nipKaryawan);
            });
        }

        if ($status === 'sudah_ada_hasil') {
            $query->whereHas('wawancaras', function ($builder) use ($nipKaryawan) {
                if ($nipKaryawan !== '') {
                    $builder->where('NIP_KARYAWAN', $nipKaryawan);
                }

                $builder->whereNotNull('HASIL_WAWANCARA')
                    ->where('HASIL_WAWANCARA', '!=', '');
            });
        }

        if ($status === 'belum_ada_hasil') {
            $query->whereDoesntHave('wawancaras', function ($builder) use ($nipKaryawan) {
                if ($nipKaryawan !== '') {
                    $builder->where('NIP_KARYAWAN', $nipKaryawan);
                }

                $builder->whereNotNull('HASIL_WAWANCARA')
                    ->where('HASIL_WAWANCARA', '!=', '');
            });
        }

        $data = $query->paginate($perPage);

        return ApiResponse::success([
            'data' => collect($data->items())
                ->map(fn (Pendaftaran $pendaftaran) => $this->transformPendaftaran(
                    $pendaftaran,
                    $nipKaryawan !== '' ? $nipKaryawan : null,
                ))
                ->values(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
        ], 'Data wawancara berhasil dimuat');
    }

    public function saveHasilWawancara(Request $request, int $idPendaftaran)
    {
        $validated = $request->validate([
            'HASIL_WAWANCARA' => 'required|string',
        ]);

        $pendaftaran = Pendaftaran::query()
            ->with([
                'calonSiswa.prestasis',
                'jalurPendaftaran',
                'wawancaras.karyawan',
            ])
            ->findOrFail($idPendaftaran);

        if ($pendaftaran->STATUS_PENDAF !== 'TERKIRIM') {
            return ApiResponse::error('Hasil wawancara tidak dapat diubah karena status penerimaan sudah diproses.', 422);
        }

        $wawancara = $pendaftaran->wawancaras
            ->sortByDesc('ID_WAWANCARA')
            ->first();

        if ($wawancara) {
            $wawancara->update([
                'HASIL_WAWANCARA' => $validated['HASIL_WAWANCARA'],
            ]);
        } else {
            $user = $request->user();

            $wawancara = Wawancara::create([
                'ID_PENDAFTARAN' => $pendaftaran->ID_PENDAFTARAN,
                'NIP_KARYAWAN' => $user->NIP_KARYAWAN,
                'TGL_WAWANCARA' => now()->toDateString(),
                'WAKTU_WAWANCARA' => now()->format('H:i:s'),
                'TEMPAT_WAWANCARA' => 'Belum ditentukan',
                'HASIL_WAWANCARA' => $validated['HASIL_WAWANCARA'],
            ]);

            $pendaftaran->load('wawancaras.karyawan');
        }

        $pendaftaran = $pendaftaran->fresh([
            'calonSiswa.prestasis',
            'jalurPendaftaran',
            'tahunAjaran',
            'wawancaras.karyawan',
        ]);

        return ApiResponse::success($this->transformPendaftaran($pendaftaran), 'Hasil wawancara berhasil disimpan.');
    }

    protected function transformWawancara(Wawancara $wawancara): array
    {
        return $this->transformPendaftaran(
            $wawancara->pendaftaran()->with([
                'calonSiswa.prestasis',
                'jalurPendaftaran',
                'tahunAjaran',
                'wawancaras.karyawan',
            ])->firstOrFail()
        );
    }

    public function show($id)
    {
        $wawancara = Wawancara::query()
            ->with([
                'karyawan',
                'pendaftaran.calonSiswa.prestasis',
                'pendaftaran.jalurPendaftaran',
                'pendaftaran.tahunAjaran',
            ])
            ->find($id);

        if (!$wawancara) {
            return ApiResponse::error('Data tidak ditemukan', 404);
        }

        return ApiResponse::success($this->transformWawancara($wawancara), 'Detail wawancara berhasil dimuat');
    }
    
    public function store(Request $request)  //input hasil wawancara
    {
        $request->validate([
            'ID_PENDAFTARAN' => 'required|exists:tr_pendaftaran,ID_PENDAFTARAN',
            'NIP_KARYAWAN' => 'required|exists:mst_karyawan,NIP_KARYAWAN',
            'TGL_WAWANCARA' => 'required|date',
            'WAKTU_WAWANCARA' => 'required',
            'TEMPAT_WAWANCARA' => 'required|string',
            'HASIL_WAWANCARA' => 'required|string',
        ]);

        $wawancara = Wawancara::create([
            'ID_PENDAFTARAN' => $request->ID_PENDAFTARAN,
            'NIP_KARYAWAN' => $request->NIP_KARYAWAN,
            'TGL_WAWANCARA' => $request->TGL_WAWANCARA,
            'WAKTU_WAWANCARA' => $request->WAKTU_WAWANCARA,
            'TEMPAT_WAWANCARA' => $request->TEMPAT_WAWANCARA,
            'HASIL_WAWANCARA' => $request->HASIL_WAWANCARA,
        ]);

        return ApiResponse::success(
            $this->transformWawancara(
                $wawancara->load([
                    'karyawan',
                    'pendaftaran.calonSiswa.prestasis',
                    'pendaftaran.jalurPendaftaran',
                    'pendaftaran.tahunAjaran',
                ])
            ),
            'Hasil wawancara berhasil ditambahkan',
            201
        );
    }

    public function update(Request $request, $id) //ubah hasil wawancara
    {
        $request->validate([
            'ID_PENDAFTARAN' => 'required|exists:tr_pendaftaran,ID_PENDAFTARAN',
            'NIP_KARYAWAN' => 'required|exists:mst_karyawan,NIP_KARYAWAN',
            'TGL_WAWANCARA' => 'required|date',
            'WAKTU_WAWANCARA' => 'required',
            'TEMPAT_WAWANCARA' => 'required|string',
            'HASIL_WAWANCARA' => 'required|string',
        ]);

        $wawancara = Wawancara::findOrFail($id);

        if (!$wawancara) {
            return ApiResponse::error('Data wawancara tidak ditemukan', 404);
        }

        $wawancara->update([
            'ID_PENDAFTARAN' => $request->ID_PENDAFTARAN,
            'NIP_KARYAWAN' => $request->NIP_KARYAWAN,
            'TGL_WAWANCARA' => $request->TGL_WAWANCARA,
            'WAKTU_WAWANCARA' => $request->WAKTU_WAWANCARA,
            'TEMPAT_WAWANCARA' => $request->TEMPAT_WAWANCARA,
            'HASIL_WAWANCARA' => $request->HASIL_WAWANCARA,
        ]);

        return ApiResponse::success(
            $this->transformWawancara(
                $wawancara->load([
                    'karyawan',
                    'pendaftaran.calonSiswa.prestasis',
                    'pendaftaran.jalurPendaftaran',
                    'pendaftaran.tahunAjaran',
                ])
            ),
            'Hasil wawancara berhasil diperbarui'
        );
    }


    public function destroy($id)  //hapus hasil wawancara
    {
        $wawancara = Wawancara::with('pendaftaran')->findOrFail($id);

        if ($wawancara->pendaftaran?->STATUS_PENDAF !== 'TERKIRIM') {
            return ApiResponse::error('Hasil wawancara tidak dapat dihapus karena status penerimaan sudah diproses.', 422);
        }

        $wawancara->update([
            'HASIL_WAWANCARA' => null,
        ]);

        return ApiResponse::success(
            $wawancara->fresh([
                'pendaftaran.calonSiswa',
                'pendaftaran.jalurPendaftaran',
            ]),
            'Hasil wawancara berhasil dihapus'
        );
    }
}
