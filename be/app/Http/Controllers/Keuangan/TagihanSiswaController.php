<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Requests\Keuangan\StorePembayaranTagihanSiswaRequest;
use App\Http\Requests\Keuangan\StorePengelolaanTagihanSiswaRequest;
use App\Http\Requests\Keuangan\UpdatePengelolaanTagihanSiswaRequest;
use App\Http\Resources\Keuangan\TagihanSiswaResource;
use App\Http\Resources\Keuangan\TrPembayaranResource;
use App\Models\Siswa;
use App\Models\Keuangan\TagihanSiswa;
use App\Models\Keuangan\TrPembayaran;
use App\Models\Keuangan\TrCicilan;
use App\Services\FileUploadService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Exports\Keuangan\TagihanSiswaExport;
use Maatwebsite\Excel\Facades\Excel;
use App\Http\Requests\Keuangan\VerifikasiPembayaranSiswaRequest;

class TagihanSiswaController extends Controller
{
    public function getSiswaAktif(Request $request)
    {
        $search = $request->search;

        $query = \App\Models\Siswa::whereNull('TAHUN_LULUS')
            ->select('ID_SISWA_TETAP', 'NISN_SISWA', 'NAMA_SISWA_TETAP');
            
        if ($search) {
            $query->where(function($q) use ($search) {
                $q->where('NISN_SISWA', 'like', "%{$search}%")
                  ->orWhere('NAMA_SISWA_TETAP', 'like', "%{$search}%");
            });
        }

        $siswa = $query->limit(50)->get();
            
        return $this->success($siswa, 'Daftar siswa aktif berhasil diambil');
    }

    public function index(Request $request)
    {
        /** @var Siswa $user */
        $user = $request->user();

        $query = TagihanSiswa::select('tagihan_siswa.*')
            ->leftJoin('mst_siswa', 'tagihan_siswa.ID_SISWA_TETAP', '=', 'mst_siswa.ID_SISWA_TETAP')
            ->leftJoin('ref_jenis_tagihan', 'tagihan_siswa.ID_JENIS_TAGIHAN', '=', 'ref_jenis_tagihan.ID_JENIS_TAGIHAN')
            ->with(['siswa', 'jenisTagihan'])
            ->withSum('trPembayarans as total_dibayar', 'JUMLAH_BAYAR');

        // Jika siswa, batasi hanya tagihannya
        if (isset($user->ID_SISWA_TETAP)) {
            $query->where('tagihan_siswa.ID_SISWA_TETAP', $user->ID_SISWA_TETAP);
        }

        // Jangan tampilkan siswa yang sudah lulus
        $query->whereNull('mst_siswa.TAHUN_LULUS');

        if ($request->filled('status')) {
            $query->where('STATUS_TAGIHAN_SISWA', $request->status);
        }

        if ($request->filled('tahun')) {
            $query->where('TAHUN_TAGIHAN_SISWA', $request->tahun);
        }

        if ($request->filled('bulan')) {
            $query->where('BULAN_TAGIHAN_SISWA', $request->bulan);
        }

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('ref_jenis_tagihan.DESKRIPSI_JENIS_TAGIHAN', 'like', '%' . $search . '%')
                  ->orWhere('mst_siswa.NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                  ->orWhere('mst_siswa.NISN_SISWA', 'like', '%' . $search . '%')
                  ->orWhere('tagihan_siswa.TAHUN_TAGIHAN_SISWA', 'like', '%' . $search . '%')
                  ->orWhere('tagihan_siswa.BULAN_TAGIHAN_SISWA', 'like', '%' . $search . '%')
                  ->orWhere('tagihan_siswa.JUMLAH_TAGIHAN_SISWA', 'like', '%' . $search . '%');
            });
        }

        $perPage = $this->getPerPage($request);

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'tagihan_siswa.ID_TAGIHAN_SISWA',
                'nama_siswa' => 'mst_siswa.NAMA_SISWA_TETAP',
                'nisn' => 'mst_siswa.NISN_SISWA',
                'jenis_tagihan' => 'ref_jenis_tagihan.DESKRIPSI_JENIS_TAGIHAN',
                'jumlah_tagihan' => 'tagihan_siswa.JUMLAH_TAGIHAN_SISWA',
                'tahun' => 'tagihan_siswa.TAHUN_TAGIHAN_SISWA',
                'bulan' => 'tagihan_siswa.BULAN_TAGIHAN_SISWA',
                'status' => 'tagihan_siswa.STATUS_TAGIHAN_SISWA',
            ];

            if ($sortBy === 'periode') {
                $query->orderBy('tagihan_siswa.TAHUN_TAGIHAN_SISWA', $sortDir)
                    ->orderBy('tagihan_siswa.BULAN_TAGIHAN_SISWA', $sortDir)
                    ->orderBy('tagihan_siswa.ID_TAGIHAN_SISWA', 'desc');
            } elseif (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('TAHUN_TAGIHAN_SISWA', 'desc')
                ->orderBy('BULAN_TAGIHAN_SISWA', 'desc')
                ->orderBy('ID_TAGIHAN_SISWA', 'desc');
        }

        $data = $query->paginate($perPage);

        return $this->paginated(
            TagihanSiswaResource::collection($data)->resolve(),
            $data,
            'Daftar tagihan siswa berhasil diambil.'
        );
    }

    public function store(StorePengelolaanTagihanSiswaRequest $request)
    {
        $validated = $request->validated();

        $data = TagihanSiswa::create($validated);

        return $this->created(new TagihanSiswaResource($data), 'Data tagihan siswa berhasil ditambahkan');
    }

    public function show(Request $request, $id)
    {
        /** @var Siswa $user */
        $user = $request->user();

        $query = TagihanSiswa::with(['siswa', 'jenisTagihan'])
            ->withSum('trPembayarans as total_dibayar', 'JUMLAH_BAYAR')
            ->where('ID_TAGIHAN_SISWA', $id);

        if (isset($user->ID_SISWA_TETAP)) {
            $query->where('ID_SISWA_TETAP', $user->ID_SISWA_TETAP);
        }

        $tagihan = $query->first();

        if (!$tagihan) {
            return $this->error('Tagihan siswa tidak ditemukan.', 404);
        }

        return $this->success(
            (new TagihanSiswaResource($tagihan))->resolve(),
            'Detail tagihan siswa berhasil diambil.'
        );
    }

    public function update(UpdatePengelolaanTagihanSiswaRequest $request, $id)
    {
        $tagihan = TagihanSiswa::find($id);

        if (!$tagihan) {
            return $this->error('Data tagihan tidak ditemukan.', 404);
        }

        $validated = $request->validated();

        if (strtoupper((string) $tagihan->STATUS_TAGIHAN_SISWA) === 'LUNAS') {
            return $this->error('Tagihan sudah lunas dan tidak dapat diubah.', 422);
        }

        $sudahAdaPembayaran = TrPembayaran::where('ID_TAGIHAN_SISWA', $id)->exists();

        if ($sudahAdaPembayaran) {
            $validated = array_intersect_key($validated, array_flip([
                'STATUS_TAGIHAN_SISWA',
                'DUEDATETIME_TAGIHAN_SISWA',
            ]));

            if (empty($validated)) {
                return $this->error('Tagihan sudah memiliki pembayaran. Hanya status dan duedate yang dapat diubah.', 422);
            }
        }

        $tagihan->update($validated);

        return $this->success(new TagihanSiswaResource($tagihan->fresh()), 'Data tagihan siswa berhasil diperbarui.');
    }

    public function destroy($id)
    {
        $tagihan = TagihanSiswa::find($id);
        
        if (!$tagihan) {
            return $this->error('Data tagihan tidak ditemukan.', 404);
        }
                
        $sudahAdaPembayaran = TrPembayaran::where('ID_TAGIHAN_SISWA', $id)->exists();
        
        if ($sudahAdaPembayaran) {
            return $this->error('Gagal hapus: tagihan sudah memiliki riwayat pembayaran.', 403);
        }
            
        $sudahAdaCicilan = TrCicilan::whereHas('pembayaran', function ($q) use ($id) {
            $q->where('ID_TAGIHAN_SISWA', $id);
        })->exists();
        
        if ($sudahAdaCicilan) {
            return $this->error('Gagal hapus: tagihan sudah memiliki riwayat cicilan.', 403);
        }

        $tagihan->delete();

        return $this->success(null, 'Data tagihan siswa berhasil dihapus.');
    }

    public function bayar(
        StorePembayaranTagihanSiswaRequest $request,
        $id,
        FileUploadService $fileUploadService
    ) {
        /** @var Siswa $user */
        $user = $request->user();

        $query = TagihanSiswa::with('siswa')
            ->where('ID_TAGIHAN_SISWA', $id);

        if (isset($user->ID_SISWA_TETAP)) {
            $query->where('ID_SISWA_TETAP', $user->ID_SISWA_TETAP);
        }

        $tagihan = $query->first();

        if (!$tagihan) {
            return $this->error('Tagihan siswa tidak ditemukan.', 404);
        }

        if (!$tagihan->siswa) {
            return $this->error('Data siswa pada tagihan tidak ditemukan.', 422);
        }

        $jumlahBayar = (float) $request->JUMLAH_BAYAR;

        if ($jumlahBayar <= 0) {
            return $this->error('Jumlah bayar harus lebih dari 0.', 422);
        }

        $pathBuktiBayar = $fileUploadService->save(
            $request->file('LINK_BUKTI_BAYAR'),
            'pembayaran-tagihan'
        );

        $kodeTa = $this->resolveKodeTa($tagihan->siswa);

        if (!$kodeTa) {
            return $this->error('Tahun akademik tidak ditemukan.', 422);
        }

        $pembayaran = DB::transaction(function () use (
            $request,
            $id,
            $user,
            $jumlahBayar,
            $pathBuktiBayar,
            $kodeTa
        ) {
            $queryLocked = TagihanSiswa::where('ID_TAGIHAN_SISWA', $id);
            if (isset($user->ID_SISWA_TETAP)) {
                $queryLocked->where('ID_SISWA_TETAP', $user->ID_SISWA_TETAP);
            }

            $tagihanLocked = $queryLocked->lockForUpdate()->firstOrFail();

            $totalDibayar = (float) TrPembayaran::where('ID_TAGIHAN_SISWA', $tagihanLocked->ID_TAGIHAN_SISWA)
                ->sum('JUMLAH_BAYAR');

            $jumlahTagihan = (float) $tagihanLocked->JUMLAH_TAGIHAN_SISWA;
            $sisaTagihan = $jumlahTagihan - $totalDibayar;

            if ($sisaTagihan <= 0 || strtoupper((string) $tagihanLocked->STATUS_TAGIHAN_SISWA) === 'LUNAS') {
                throw ValidationException::withMessages([
                    'tagihan' => ['Tagihan ini sudah lunas.'],
                ]);
            }

            if ($jumlahBayar > $sisaTagihan) {
                throw ValidationException::withMessages([
                    'JUMLAH_BAYAR' => ['Jumlah bayar melebihi sisa tagihan.'],
                ]);
            }

            $pembayaran = TrPembayaran::create([
                'ID_SISWA_TETAP' => $tagihanLocked->ID_SISWA_TETAP,
                'KODE_TA' => $kodeTa,
                'ID_METODE_PEMBAYARAN' => $request->input('ID_METODE_PEMBAYARAN'),
                'ID_TAGIHAN_SISWA' => $tagihanLocked->ID_TAGIHAN_SISWA,
                'TGL_BAYAR' => $request->input('TGL_BAYAR'),
                'JUMLAH_BAYAR' => $jumlahBayar,
                'LINK_BUKTI_BAYAR' => $pathBuktiBayar,
                'NIP_VALIDATOR_PEMBAYARAN' => null,
            ]);

            $sisaSetelahBayar = $sisaTagihan - $jumlahBayar;

            if ($sisaSetelahBayar > 0) {
                $cicilanKe = TrCicilan::whereHas('pembayaran', function ($q) use ($tagihanLocked) {
                    $q->where('ID_TAGIHAN_SISWA', $tagihanLocked->ID_TAGIHAN_SISWA);
                })->count() + 1;

                TrCicilan::create([
                    'ID_PEMBAYARAN' => $pembayaran->ID_PEMBAYARAN,
                    'TGL_CICILAN' => $request->input('TGL_BAYAR'),
                    'JUMLAH_CICILAN' => $jumlahBayar,
                    'CICILAN_KE' => $cicilanKe,
                ]);
            }

            if ($sisaSetelahBayar <= 0) {
                $tagihanLocked->STATUS_TAGIHAN_SISWA = 'LUNAS';
            } else {
                $tagihanLocked->STATUS_TAGIHAN_SISWA = 'DICICIL';
            }
            $tagihanLocked->save();

            return $pembayaran;
        });

        $pembayaran->load([
            'siswa',
            'tagihanSiswa',
            'metodePembayaran',
            'validator',
        ]);

        return $this->created(
            (new TrPembayaranResource($pembayaran))->resolve(),
            'Data pembayaran tagihan siswa berhasil disimpan.'
        );
    }

    public function verifikasiPembayaran(VerifikasiPembayaranSiswaRequest $request, int|string $idPembayaran)
    {
        $user = $request->user();

        if (!$user || !isset($user->NIP_KARYAWAN)) {
            return $this->error('Hanya karyawan (Bendahara) yang dapat memverifikasi pembayaran.', 403);
        }

        $statusBaru = $request->validated()['STATUS_TAGIHAN_SISWA'];

        try {
            $pembayaran = DB::transaction(function () use ($idPembayaran, $user, $statusBaru) {

                $pembayaran = TrPembayaran::where('ID_PEMBAYARAN', $idPembayaran)
                    ->lockForUpdate()
                    ->first();

                if (!$pembayaran) {
                    throw ValidationException::withMessages([
                        'pembayaran' => ['Data pembayaran tidak ditemukan.'],
                    ]);
                }

                if (!is_null($pembayaran->NIP_VALIDATOR_PEMBAYARAN)) {
                    throw ValidationException::withMessages([
                        'pembayaran' => ['Pembayaran ini sudah diverifikasi sebelumnya.'],
                    ]);
                }

                $kolomWajib = [
                    'ID_SISWA_TETAP' => 'ID Siswa',
                    'KODE_TA' => 'Kode Tahun Akademik',
                    'ID_METODE_PEMBAYARAN' => 'Metode Pembayaran',
                    'ID_TAGIHAN_SISWA' => 'ID Tagihan',
                    'TGL_BAYAR' => 'Tanggal Bayar',
                    'JUMLAH_BAYAR' => 'Jumlah Bayar',
                ];

                $pembayaran->loadMissing('metodePembayaran');
                $deskripsiMetode = strtolower((string) ($pembayaran->metodePembayaran?->DESKRIPSI_METODE_PEMBAYARAN ?? ''));
                $isTunai = str_contains($deskripsiMetode, 'tunai') || str_contains($deskripsiMetode, 'cash');

                if (!$isTunai) {
                    $kolomWajib['LINK_BUKTI_BAYAR'] = 'Bukti Bayar';
                }

                $kolomKosong = [];
                foreach ($kolomWajib as $field => $label) {
                    if (is_null($pembayaran->{$field}) || $pembayaran->{$field} === '') {
                        $kolomKosong[] = $label;
                    }
                }

                if (!empty($kolomKosong)) {
                    throw ValidationException::withMessages([
                        'pembayaran' => [
                            'Pembayaran belum lengkap. Kolom berikut wajib diisi: ' . implode(', ', $kolomKosong) . '.',
                        ],
                    ]);
                }

                $tagihan = TagihanSiswa::where('ID_TAGIHAN_SISWA', $pembayaran->ID_TAGIHAN_SISWA)
                    ->lockForUpdate()
                    ->first();

                if (!$tagihan) {
                    throw ValidationException::withMessages([
                        'tagihan' => ['Tagihan terkait pembayaran tidak ditemukan.'],
                    ]);
                }

                $pembayaran->NIP_VALIDATOR_PEMBAYARAN = $user->NIP_KARYAWAN;
                $pembayaran->save();

                $totalDibayar = (float) \App\Models\Keuangan\TrPembayaran::where('ID_TAGIHAN_SISWA', $tagihan->ID_TAGIHAN_SISWA)
                    ->sum('JUMLAH_BAYAR');
                $jumlahTagihan = (float) $tagihan->JUMLAH_TAGIHAN_SISWA;
                $sisaTagihan = $jumlahTagihan - $totalDibayar;

                if ($sisaTagihan <= 0) {
                    $tagihan->STATUS_TAGIHAN_SISWA = 'LUNAS';
                } else {
                    $tagihan->STATUS_TAGIHAN_SISWA = 'DICICIL';
                }
                $tagihan->save();

                return $pembayaran;
            });
        } catch (ValidationException $e) {
            $messages = $e->errors();
            $firstKey = array_key_first($messages);
            $firstMessage = $messages[$firstKey][0] ?? 'Verifikasi gagal.';

            $status = match (true) {
                str_contains($firstMessage, 'tidak ditemukan') => 404,
                str_contains($firstMessage, 'sudah diverifikasi') => 409,
                default => 422,
            };

            return $this->error($firstMessage, $status, $messages);
        }

        $pembayaran->load([
            'siswa',
            'tagihanSiswa',
            'metodePembayaran',
            'validator',
        ]);

        return $this->success(
            (new TrPembayaranResource($pembayaran))->resolve(),
            'Pembayaran siswa berhasil diverifikasi dan status tagihan diperbarui menjadi LUNAS.'
        );
    }
    
    public function riwayatPembayaran(Request $request)
    {
        /** @var Siswa $user */
        $user = $request->user();

        $query = TrPembayaran::select('tr_pembayaran.*')
            ->leftJoin('mst_siswa', 'tr_pembayaran.ID_SISWA_TETAP', '=', 'mst_siswa.ID_SISWA_TETAP')
            ->leftJoin('tagihan_siswa', 'tr_pembayaran.ID_TAGIHAN_SISWA', '=', 'tagihan_siswa.ID_TAGIHAN_SISWA')
            ->leftJoin('ref_metode_pembayaran', 'tr_pembayaran.ID_METODE_PEMBAYARAN', '=', 'ref_metode_pembayaran.ID_METODE_PEMBAYARAN')
            ->with(['siswa', 'tagihanSiswa', 'metodePembayaran', 'validator']);

        if (isset($user->ID_SISWA_TETAP)) {
            $query->where('tr_pembayaran.ID_SISWA_TETAP', $user->ID_SISWA_TETAP);
        }

        if ($request->filled('id_tagihan_siswa')) {
            $query->where('tr_pembayaran.ID_TAGIHAN_SISWA', $request->id_tagihan_siswa);
        }

        if ($request->filled('nisn_siswa')) {
            $query->where('mst_siswa.NISN_SISWA', $request->nisn_siswa);
        }

        if ($request->filled('tanggal_awal')) {
            $query->whereDate('tr_pembayaran.TGL_BAYAR', '>=', $request->tanggal_awal);
        }

        if ($request->filled('tanggal_akhir')) {
            $query->whereDate('tr_pembayaran.TGL_BAYAR', '<=', $request->tanggal_akhir);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ref_metode_pembayaran.DESKRIPSI_METODE_PEMBAYARAN', 'like', '%' . $search . '%')
                  ->orWhere('mst_siswa.NAMA_SISWA_TETAP', 'like', '%' . $search . '%')
                  ->orWhere('mst_siswa.NISN_SISWA', 'like', '%' . $search . '%')
                  ->orWhere('tagihan_siswa.TAHUN_TAGIHAN_SISWA', 'like', '%' . $search . '%')
                  ->orWhere('tagihan_siswa.BULAN_TAGIHAN_SISWA', 'like', '%' . $search . '%')
                  ->orWhere('tr_pembayaran.JUMLAH_BAYAR', 'like', '%' . $search . '%');
            });
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'tr_pembayaran.ID_PEMBAYARAN',
                'nama_siswa' => 'mst_siswa.NAMA_SISWA_TETAP',
                'nisn' => 'mst_siswa.NISN_SISWA',
                'tanggal_bayar' => 'tr_pembayaran.TGL_BAYAR',
                'metode_pembayaran' => 'ref_metode_pembayaran.DESKRIPSI_METODE_PEMBAYARAN',
                'jumlah_bayar' => 'tr_pembayaran.JUMLAH_BAYAR',
                'status_validasi' => 'tr_pembayaran.NIP_VALIDATOR_PEMBAYARAN',
            ];

            if ($sortBy === 'periode') {
                $query->orderBy('tagihan_siswa.TAHUN_TAGIHAN_SISWA', $sortDir)
                    ->orderBy('tagihan_siswa.BULAN_TAGIHAN_SISWA', $sortDir)
                    ->orderBy('tr_pembayaran.ID_PEMBAYARAN', 'desc');
            } elseif (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('tr_pembayaran.TGL_BAYAR', 'desc')
                ->orderBy('tr_pembayaran.ID_PEMBAYARAN', 'desc');
        }

        $perPage = $this->getPerPage($request);
        $data = $query->paginate($perPage);

        return $this->paginated(
            TrPembayaranResource::collection($data)->resolve(),
            $data,
            'Histori pembayaran tagihan berhasil diambil.'
        );
    }

    public function riwayatPembayaranByNis(Request $request, $nisSiswa)
    {
        $request->merge(['nisn_siswa' => $nisSiswa]);

        return $this->riwayatPembayaran($request);
    }

    private function resolveKodeTa(Siswa $siswa): mixed
    {
        if (!empty($siswa->KODE_TA)) {
            $kodeTaSiswa = DB::table('ref_ta')
                ->where('KODE_TA', $siswa->KODE_TA)
                ->value('KODE_TA');

            if ($kodeTaSiswa) {
                return $kodeTaSiswa;
            }
        }

        $kodeTaAktif = DB::table('ref_ta')
            ->where('IS_CURRENT', 1)
            ->value('KODE_TA');

        if ($kodeTaAktif) {
            return $kodeTaAktif;
        }

        return DB::table('ref_ta')
            ->orderByDesc('KODE_TA')
            ->value('KODE_TA');
    }

    public function exportExcel(Request $request)
    {
        $data = TagihanSiswa::with(['siswa', 'jenisTagihan'])->get();

        return Excel::download(new TagihanSiswaExport($data), 'tagihan_siswa.xlsx');
    }
}
