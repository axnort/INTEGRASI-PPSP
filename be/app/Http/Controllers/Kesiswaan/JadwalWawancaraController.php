<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;

use App\Http\Requests\Kesiswaan\InputHasilWawancaraRequest;
use App\Http\Requests\Kesiswaan\StoreJadwalWawancaraRequest;
use App\Http\Requests\Kesiswaan\UpdateJadwalWawancaraRequest;
use App\Http\Resources\Kesiswaan\CalonSiswaWawancaraResource;
use App\Http\Resources\Kesiswaan\JadwalWawancaraResource;
use App\Models\Karyawan;
use App\Models\Pendaftaran;
use App\Models\Wawancara;
use App\Responses\ApiResponse;
use Illuminate\Http\Request;

class JadwalWawancaraController extends Controller
{
    public function pewawancara()
    {
        $today = now()->toDateString();

        $data = Karyawan::query()
            ->where('IS_DELETE', 0)
            ->whereHas('jabatanStr', function ($query) use ($today) {
                $query->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'Tim Pewawancara')
                    ->where('ref_jabatan_str.IS_VALID_JABATAN', 1)
                    ->where('tr_jabatan.TGL_MULAI_JABATAN', '<=', $today)
                    ->where(function ($dateQuery) use ($today) {
                        $dateQuery->whereNull('tr_jabatan.TGL_SELESAI_JABATAN')
                            ->orWhere('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $today);
                    });
            })
            ->orderBy('NAMA_KARYAWAN')
            ->get(['NIP_KARYAWAN', 'NAMA_KARYAWAN'])
            ->map(fn (Karyawan $karyawan) => [
                'nip_karyawan' => $karyawan->NIP_KARYAWAN,
                'nama_karyawan' => $karyawan->NAMA_KARYAWAN,
            ])
            ->values();

        return ApiResponse::success($data, 'Daftar tim pewawancara');
    }

    private function hasJadwalBentrok(string $nipKaryawan, string $tanggal, string $waktu, ?int $exceptId = null): bool {
        $query = Wawancara::where('NIP_KARYAWAN', $nipKaryawan)
            ->whereDate('TGL_WAWANCARA', $tanggal)
            ->where('WAKTU_WAWANCARA', $waktu);

        // Pada update, keluarkan jadwal yang sedang diedit dari pemeriksaan bentrok.
        if ($exceptId !== null) {
            $query->where('ID_WAWANCARA', '!=', $exceptId);
        }

        // exists() cukup memeriksa keberadaan data tanpa mengambil seluruh isi jadwal.
        return $query->exists();
    }

    /**
     * Membatasi query agar hanya mengambil wawancara yang belum memiliki hasil.
     * Hasil dianggap belum diisi jika nilainya NULL atau string kosong.
     */
    private function onlyBelumSelesai($query)
    {
        // Kondisi dibungkus dalam satu grup agar OR hanya berlaku pada kolom hasil wawancara.
        return $query->where(function ($builder) {
            $builder->whereNull('HASIL_WAWANCARA')->orWhere('HASIL_WAWANCARA', '');
        });
    }

    /**
     * Mengurutkan jadwal dari tanggal dan waktu terdekat.
     * ID digunakan sebagai urutan terakhir jika tanggal dan waktunya sama.
     */
    private function orderJadwalTerdekat($query)
    {
        return $query->orderBy('TGL_WAWANCARA', 'asc')->orderBy('WAKTU_WAWANCARA', 'asc')->orderBy('ID_WAWANCARA', 'asc');
    }

    /**
     * Alur tambah jadwal:
     * 1. Validasi data melalui StoreJadwalWawancaraRequest.
     * 2. Tolak penyimpanan jika jadwal pewawancara bentrok.
     * 3. Simpan jadwal baru dan kembalikan data yang berhasil dibuat.
     */
    public function store(StoreJadwalWawancaraRequest $request) // input jadwal wawancara dan pewawancara
    {
        // Request khusus memastikan format dan nilai input sudah valid sebelum dipakai.
        $validated = $request->validated();

        // Pastikan satu pewawancara tidak menangani dua wawancara pada waktu yang sama.
        if (
            $this->hasJadwalBentrok(
                $validated['NIP_KARYAWAN'],
                $validated['TGL_WAWANCARA'],
                $validated['WAKTU_WAWANCARA']
            )
        ) {
            return ApiResponse::error(
                'Jadwal bentrok. Pewawancara sudah memiliki jadwal lain pada tanggal dan waktu tersebut.',
                422,
                [
                    'WAKTU_WAWANCARA' => [
                        'Pewawancara sudah memiliki jadwal lain pada tanggal dan waktu tersebut.'
                    ],
                ]
            );
        }

        // Data disimpan setelah seluruh validasi dan pengecekan bentrok berhasil.
        $data = Wawancara::create([
            'ID_PENDAFTARAN' => $validated['ID_PENDAFTARAN'],
            'NIP_KARYAWAN' => $validated['NIP_KARYAWAN'],
            'TGL_WAWANCARA' => $validated['TGL_WAWANCARA'],
            'WAKTU_WAWANCARA' => $validated['WAKTU_WAWANCARA'],
            'TEMPAT_WAWANCARA' => $validated['TEMPAT_WAWANCARA'],
            'HASIL_WAWANCARA' => $request->HASIL_WAWANCARA,
        ]);

        $data->load(['pendaftaran.calonSiswa', 'karyawan']);

        return ApiResponse::success(new JadwalWawancaraResource($data), 'Jadwal wawancara berhasil ditambahkan', 201);
    }

    /**
     * Alur ubah jadwal:
     * 1. Cari jadwal berdasarkan ID.
     * 2. Validasi data perubahan dan periksa bentrok dengan jadwal lain.
     * 3. Perbarui jadwal jika seluruh pemeriksaan berhasil.
     */
    public function update(UpdateJadwalWawancaraRequest $request, $id) // ubah jadwal wawancara dan pewawancara
    {
        // Cari data yang akan diubah berdasarkan primary key jadwal wawancara.
        $data = Wawancara::find($id);

        // Hentikan proses jika ID tidak memiliki data pasangan di database.
        if (!$data) {
            return ApiResponse::notFound('Data wawancara tidak ditemukan');
        }

        // Ambil data yang telah lolos aturan pada UpdateJadwalWawancaraRequest.
        $validated = $request->validated();

        // Abaikan ID jadwal ini agar data lama tidak terdeteksi bentrok dengan dirinya sendiri.
        if (
            $this->hasJadwalBentrok(
                $validated['NIP_KARYAWAN'],
                $validated['TGL_WAWANCARA'],
                $validated['WAKTU_WAWANCARA'],
                (int) $id
            )
        ) {
            return ApiResponse::error(
                'Jadwal bentrok. Pewawancara sudah memiliki jadwal lain pada tanggal dan waktu tersebut.',
                422,
                [
                    'WAKTU_WAWANCARA' => [
                        'Pewawancara sudah memiliki jadwal lain pada tanggal dan waktu tersebut.'
                    ],
                ]
            );
        }

        // Hanya data penjadwalan yang diperbarui; hasil wawancara tidak disentuh oleh method ini.
        $data->update([
            'ID_PENDAFTARAN' => $validated['ID_PENDAFTARAN'],
            'NIP_KARYAWAN' => $validated['NIP_KARYAWAN'],
            'TGL_WAWANCARA' => $validated['TGL_WAWANCARA'],
            'WAKTU_WAWANCARA' => $validated['WAKTU_WAWANCARA'],
            'TEMPAT_WAWANCARA' => $validated['TEMPAT_WAWANCARA'],
        ]);

        $data->load(['pendaftaran.calonSiswa', 'karyawan']);

        return ApiResponse::success(new JadwalWawancaraResource($data), 'Jadwal wawancara berhasil diupdate');
    }

    /**
     * Mencari calon siswa yang sudah memenuhi syarat untuk dijadwalkan wawancara.
     * Hanya pendaftaran terkirim, pembayaran dan dokumen terverifikasi, serta belum
     * memiliki jadwal wawancara yang akan ditampilkan.
     */
    public function searchCalonSiswa(Request $request) // mencari data calon siswa untuk wawancara
    {
        // Filter bersifat opsional: keyword untuk pencarian umum dan kode_ta untuk tahun ajaran.
        $keyword = trim((string) $request->query('keyword', ''));
        $kodeTA = trim((string) $request->query('kode_ta', ''));
        $exceptWawancaraId = $request->integer('except_wawancara_id');

        $query = Pendaftaran::with(['calonSiswa.prestasis', 'dokumenCalonSiswas', 'jalurPendaftaran'])
            ->whereHas('calonSiswa', function ($query) {
                $query->where('IS_DELETE', 0);
            })
            ->where('STATUS_PENDAF', 'TERKIRIM')
            ->where('STATUS_VERIF_BAYAR', 'TERVERIFIKASI')
            ->whereHas('dokumenCalonSiswas')
            ->whereDoesntHave('dokumenCalonSiswas', function ($query) {
                $query->where(function ($dokumenQuery) {
                    $dokumenQuery->whereNull('STATUS_VERIF_DOKUMEN')
                        ->orWhere('STATUS_VERIF_DOKUMEN', '!=', 'TERVERIFIKASI');
                });
            })
            ->whereDoesntHave('wawancaras', function ($query) use ($exceptWawancaraId) {
                if ($exceptWawancaraId > 0) {
                    $query->where('ID_WAWANCARA', '!=', $exceptWawancaraId);
                }
            });

        // Terapkan filter tahun ajaran hanya jika dikirim oleh pengguna.
        // Tanpa kode_ta, data dari seluruh tahun ajaran tetap dapat ditemukan.
        if ($kodeTA !== '') {
            $query->where('KODE_TA', $kodeTA);
        }

        // Cari keyword pada nomor pendaftaran, program keahlian, atau nama calon siswa.
        // Seluruh OR dibungkus dalam satu grup agar tidak melewati syarat query dasar di atas.
        if ($keyword !== '') {
            $query->where(function ($builder) use ($keyword) {
                $builder->where('NO_PENDAFTARAN', 'like', '%' . $keyword . '%')
                    ->orWhere('PILIHAN_PRODI', 'like', '%' . $keyword . '%')
                    ->orWhereHas('calonSiswa', function ($query) use ($keyword) {
                        $query->where('NAMA_CALON', 'like', '%' . $keyword . '%');
                    });
                });
        }

        $data = $query->orderBy('ID_PENDAFTARAN', 'desc')->get();

        return ApiResponse::success(CalonSiswaWawancaraResource::collection($data),'Data calon siswa untuk wawancara');
    }

    /**
     * Menampilkan ringkasan seluruh jadwal wawancara yang belum selesai.
     * Daftar dapat dibatasi berdasarkan tahun ajaran dan selalu diurutkan dari jadwal terdekat.
     */
    public function daftarJadwalWawancara() // melihat daftar jadwal wawancara
    {
        // Parameter kode_ta opsional digunakan untuk membatasi jadwal pada satu tahun ajaran.
        $kodeTA = trim((string) request()->query('kode_ta', ''));

        // Muat data calon dan pewawancara, lalu keluarkan jadwal yang sudah memiliki hasil.
        $query = $this->onlyBelumSelesai(
            Wawancara::with(['pendaftaran.calonSiswa', 'karyawan'])
        );

        // Filter dilakukan melalui relasi pendaftaran karena KODE_TA berada pada tabel pendaftaran.
        if ($kodeTA !== '') {
            $query->whereHas('pendaftaran', function ($pendaftaranQuery) use ($kodeTA) {
                $pendaftaranQuery->where('KODE_TA', $kodeTA);
            });
        }

        $data = $this->orderJadwalTerdekat($query)->get();

        return ApiResponse::success(JadwalWawancaraResource::collection($data), 'Daftar jadwal wawancara');
    }

    /**
     * Menampilkan daftar tugas wawancara yang belum selesai.
     * Mendukung filter pewawancara, tanggal, tahun ajaran, pencarian umum, dan pagination.
     */
    public function index(Request $request) // melihat daftar tugas wawancara
    {
        // Ambil parameter filter dan hilangkan spasi yang tidak diperlukan.
        $search = trim((string) $request->query('search', ''));
        $date = trim((string) $request->query('date', ''));
        $kodeTA = trim((string) $request->query('kode_ta', ''));

        // Query dasar hanya mengambil tugas yang belum memiliki hasil wawancara.
        $query = $this->onlyBelumSelesai(
            Wawancara::with(['pendaftaran.calonSiswa', 'karyawan'])
        );

        // Jika NIP dikirim, tampilkan tugas yang diberikan kepada pewawancara tersebut saja.
        if ($request->NIP_KARYAWAN) {
            $query->where('NIP_KARYAWAN', $request->NIP_KARYAWAN);
        }

        // whereDate membandingkan bagian tanggal tanpa memperhitungkan komponen waktu.
        if ($date !== '') {
            $query->whereDate('TGL_WAWANCARA', $date);
        }

        // KODE_TA berasal dari relasi pendaftaran, sehingga filter menggunakan whereHas().
        if ($kodeTA !== '') {
            $query->whereHas('pendaftaran', function ($pendaftaranQuery) use ($kodeTA) {
                $pendaftaranQuery->where('KODE_TA', $kodeTA);
            });
        }

        // Pencarian umum mencakup nomor pendaftaran, nama calon, tanggal, waktu,
        // nama pewawancara, dan lokasi wawancara.
        // Grup kondisi OR menjaga agar hasil pencarian tetap mengikuti filter tugas belum selesai.
        if ($search !== '') {
            $query->where(function ($query) use ($search) {
                $query->where('TGL_WAWANCARA', 'like', '%' . $search . '%')
                    ->orWhere('WAKTU_WAWANCARA', 'like', '%' . $search . '%')
                    ->orWhere('TEMPAT_WAWANCARA', 'like', '%' . $search . '%')
                    ->orWhereHas('pendaftaran', function ($query) use ($search) {
                        $query->where('NO_PENDAFTARAN', 'like', '%' . $search . '%');
                    })
                    ->orWhereHas('pendaftaran.calonSiswa', function ($query) use ($search) {
                        $query->where('NAMA_CALON', 'like', '%' . $search . '%');
                    })
                    ->orWhereHas('karyawan', function ($query) use ($search) {
                        $query->where('NAMA_KARYAWAN', 'like', '%' . $search . '%');
                    });
            });
        }

        if ($request->has('page') || $request->has('per_page')) {
            $perPage = $request->integer('per_page', 10);

            // Urutkan data sebelum paginate agar urutan antarhalaman konsisten.
            $paginator = $this->orderJadwalTerdekat($query)->paginate($perPage);
            $paginationData = [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'next_page_url' => $paginator->nextPageUrl(),
                'prev_page_url' => $paginator->previousPageUrl(),
            ];

            if ($paginator->isEmpty()) {
                return ApiResponse::success([[], null], 'Data tidak ditemukan');
            }

            return ApiResponse::success([
                JadwalWawancaraResource::collection($paginator->getCollection()),
                $paginationData,
            ], 'Daftar tugas wawancara');
        }

        $data = $this->orderJadwalTerdekat($query)->get();

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([JadwalWawancaraResource::collection($data), null], 'Daftar tugas wawancara');
    }

    public function inputHasil(InputHasilWawancaraRequest $request, $id) // input catatan hasil wawancara
    {
        // Pastikan hasil wawancara disimpan pada jadwal yang benar-benar tersedia.
        $data = Wawancara::find($id);

        if (!$data) {
            return ApiResponse::notFound('Data wawancara tidak ditemukan');
        }

        $data->update(['HASIL_WAWANCARA' => $request->validated('HASIL_WAWANCARA')]);

        $data->load(['pendaftaran.calonSiswa', 'karyawan']);

        return ApiResponse::success(new JadwalWawancaraResource($data), 'Catatan hasil wawancara berhasil disimpan');
    }

    /**
     * Menampilkan detail satu jadwal beserta data calon siswa dan pewawancara.
     * Relasi dimuat bersama jadwal agar frontend menerima detail lengkap dalam satu request.
     */
    public function show($id)
    {
        // with() melakukan eager loading relasi pendaftaran, calon siswa, dan karyawan.
        $data = Wawancara::with(['pendaftaran.calonSiswa', 'karyawan'])->find($id);

        // Kembalikan 404 jika jadwal dengan ID tersebut tidak ditemukan.
        if (!$data) {
            return ApiResponse::notFound('Data wawancara tidak ditemukan');
        }

        return ApiResponse::success(new JadwalWawancaraResource($data), 'Detail jadwal wawancara');
    }

    /**
     * Menghapus jadwal wawancara berdasarkan ID setelah memastikan datanya tersedia.
     */
    public function destroy($id)
    {
        // Cari jadwal terlebih dahulu agar API dapat membedakan data terhapus dan data tidak ditemukan.
        $data = Wawancara::find($id);

        if (!$data) {
            return ApiResponse::notFound('Data wawancara tidak ditemukan');
        }

        // Hapus jadwal setelah keberadaan datanya dipastikan.
        $data->delete();

        return ApiResponse::success(null, 'Jadwal wawancara berhasil dihapus');
    }
}
