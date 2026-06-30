<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\TrPeminjamanInventaris;
use App\Models\Sarpras\MstInventaris;
use App\Models\Sarpras\TrLaporanKerusakan;
use App\Models\Sarpras\TrPenempatanInventaris;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use App\Models\Sarpras\TrPenghapusanInventaris;
use App\Models\ActivityLog;
use App\Models\Sarpras\MstCoa;
use App\Models\Sarpras\TrPembelianInventaris;
use App\Services\Sarpras\InventarisSyncService;
use App\Models\Karyawan as MstKaryawan;

class DashboardController extends Controller
{
    public function __construct(private InventarisSyncService $inventarisSync)
    {
    }

    private function inventarisAktif()
    {
        return $this->inventarisSync->baseQuery();
    }

    public function statistikPeminjaman(Request $request)
    {
        $request->validate([
            'tgl_mulai' => 'nullable|date',
            'tgl_akhir' => 'nullable|date|after_or_equal:tgl_mulai',
        ]);

        $query = TrPeminjamanInventaris::query();
        if ($request->filled('tgl_mulai')) {
            $query->whereDate('TGL_MULAI_PINJAM', '>=', $request->tgl_mulai);
        }
        if ($request->filled('tgl_akhir')) {
            $query->whereDate('TGL_MULAI_PINJAM', '<=', $request->tgl_akhir);
        }

        $allPeminjaman = $query->get();
        $perStatus = $allPeminjaman->groupBy(fn($item) => strtoupper($item->STATUS_PEMINJAMAN_INV))
            ->map(fn($group) => $group->count());
        $aktif = $allPeminjaman->filter(fn($item) => in_array(strtoupper($item->STATUS_PEMINJAMAN_INV), ['DISETUJUI', 'DIPINJAM']));

        $topPeminjam = TrPeminjamanInventaris::select('NIP_KARYAWAN', DB::raw('COUNT(*) as total'))
            ->groupBy('NIP_KARYAWAN')
            ->orderByDesc('total')
            ->limit(5)
            ->with('karyawan')
            ->get()
            ->map(fn($item) => [
                'nip' => $item->NIP_KARYAWAN,
                'nama' => $item->karyawan->NAMA_KARYAWAN ?? '-',
                'total' => $item->total,
            ]);

        $trenBulanan = TrPeminjamanInventaris::select(
            DB::raw('YEAR(TGL_MULAI_PINJAM) as tahun'),
            DB::raw('MONTH(TGL_MULAI_PINJAM) as bulan'),
            DB::raw('COUNT(*) as total')
        )
            ->where('TGL_MULAI_PINJAM', '>=', now()->subMonths(12))
            ->groupBy('tahun', 'bulan')
            ->orderBy('tahun')
            ->orderBy('bulan')
            ->get();

        return response()->json([
            'message' => 'Statistik peminjaman berhasil ditampilkan',
            'periode' => [
                'tgl_mulai' => $request->tgl_mulai ?? 'Semua',
                'tgl_akhir' => $request->tgl_akhir ?? 'Semua',
            ],
            'statistik' => [
                'total_peminjaman' => $allPeminjaman->count(),
                'sedang_aktif' => $aktif->count(),
                'per_status' => $perStatus,
            ],
            'top_peminjam' => $topPeminjam,
            'tren_bulanan' => $trenBulanan,
        ]);
    }

    // =============================================
    // CINDY - #77 Notifikasi peminjaman disetujui
    // =============================================
    public function notifikasiPeminjamanDisetujui(Request $request)
    {
        $request->validate([
            'NIP_KARYAWAN' => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
        ]);

        $peminjaman = TrPeminjamanInventaris::with(['validator', 'detailPeminjaman.inventaris'])
            ->where('NIP_KARYAWAN', $request->NIP_KARYAWAN)
            ->where('STATUS_PEMINJAMAN_INV', 'Disetujui')
            ->orderBy('TGL_MULAI_PINJAM', 'desc')
            ->get();

        if ($peminjaman->isEmpty()) {
            return response()->json([
                'message' => 'Tidak ada notifikasi peminjaman yang disetujui',
                'notifikasi' => [],
            ]);
        }

        $notifikasi = $peminjaman->map(function ($item) {
            return [
                'id_peminjaman' => $item->ID_TR_PEMINJAMAN_INV,
                'judul' => 'Peminjaman Barang Disetujui',
                'pesan' => 'Pengajuan peminjaman Anda telah disetujui oleh '
                    . ($item->validator->NAMA_KARYAWAN ?? 'Koordinator Sarpras'),
                'tgl_mulai_pinjam' => $item->TGL_MULAI_PINJAM,
                'tgl_selesai_pinjam' => $item->TGL_SELESAI_PINJAM,
                'disetujui_oleh' => $item->validator->NAMA_KARYAWAN ?? '-',
                'barang_dipinjam' => $item->detailPeminjaman->map(fn($dt) => [
                    'nama' => $dt->inventaris->NAMA_INVENTARIS ?? '-',
                    'kode' => $dt->inventaris->KODE_INVENTARIS ?? '-',
                ]),
            ];
        });

        return response()->json([
            'message' => 'Notifikasi peminjaman yang disetujui berhasil ditampilkan',
            'total' => $notifikasi->count(),
            'notifikasi' => $notifikasi,
        ]);
    }

    // =============================================
    // CINDY - #80 Monitoring performa sistem
    // =============================================
    public function monitoringPerforma()
    {
        $totalInventaris = $this->inventarisAktif()->count();
        $inventarisTersedia = $this->inventarisAktif()->where('STATUS_INV', 'Tersedia')->count();
        $inventarisPerbaikan = $this->inventarisAktif()->where('STATUS_INV', 'Dalam Perbaikan')->count();

        $totalPeminjaman = TrPeminjamanInventaris::count();
        $peminjamanPending = TrPeminjamanInventaris::where('STATUS_PEMINJAMAN_INV', 'Pending')->count();
        $peminjamanAktif = TrPeminjamanInventaris::whereIn('STATUS_PEMINJAMAN_INV', ['Disetujui', 'Pending'])->count();
        $peminjamanSelesai = TrPeminjamanInventaris::where('STATUS_PEMINJAMAN_INV', 'Selesai')->count();
        $totalKerusakan = TrLaporanKerusakan::count();

        return response()->json([
            'message' => 'Monitoring performa sistem berhasil ditampilkan',
            'status_sistem' => [
                'status' => 'AKTIF',
                'waktu_server' => now()->toDateTimeString(),
                'database' => 'ONLINE',
            ],
            'statistik_inventaris' => [
                'total' => $totalInventaris,
                'tersedia' => $inventarisTersedia,
                'dalam_perbaikan' => $inventarisPerbaikan,
            ],
            'statistik_peminjaman' => [
                'total' => $totalPeminjaman,
                'pending' => $peminjamanPending,
                'aktif' => $peminjamanAktif,
                'selesai' => $peminjamanSelesai,
            ],
            'statistik_kerusakan' => [
                'total_laporan' => $totalKerusakan,
            ],
        ]);
    }

    // =============================================
    // ENDPOINT UTAMA: Data lengkap untuk halaman Dashboard
    // Dipanggil 1x oleh React saat mount
    // =============================================
    public function index()
    {
        // ── Stat Cards - jojo
        $totalAset = $this->inventarisAktif()->count();

        $asetBulanIni = $this->inventarisAktif()
            ->whereMonth('TGL_BELI_INV', now()->month)
            ->whereYear('TGL_BELI_INV', now()->year)
            ->count();

        $peminjamanAktif = TrPeminjamanInventaris::whereIn('STATUS_PEMINJAMAN_INV', ['Disetujui', 'Pending'])->count();
        $peminjamanPending = TrPeminjamanInventaris::where('STATUS_PEMINJAMAN_INV', 'Pending')->count();
        $peminjamanTerlambat = TrPeminjamanInventaris::where('STATUS_PEMINJAMAN_INV', 'Disetujui')
            ->where('TGL_SELESAI_PINJAM', '<', now())
            ->count();

        $mutasiProses = MstInventaris::whereDoesntHave('penempatanInventaris')->count();

        $laporanKerusakan = TrLaporanKerusakan::whereHas('inventaris', fn($q) => $q->where('KONDISI_TERAKHIR_INV', 'Rusak'))->count();
        $kerusakanBelumDitangani = TrLaporanKerusakan::where('STATUS_LAPORAN_KERUSAKAN', 'Menunggu')->count();

        // ── Alert Banner - jojo
        $alertKerusakan = $kerusakanBelumDitangani;
        $alertMutasi = 0;
        $alertTerlambat = $peminjamanTerlambat;

        // ── Chart: Aset Masuk & Keluar - jojo
        $bulanList = collect(range(6, 0))->map(fn($i) => now()->subMonths($i));

        $asetMasuk = $this->inventarisAktif()->select(
            DB::raw('YEAR(TGL_BELI_INV) as tahun'),
            DB::raw('MONTH(TGL_BELI_INV) as bulan'),
            DB::raw('COUNT(*) as total')
        )
            ->whereNotNull('TGL_BELI_INV')
            ->where('TGL_BELI_INV', '>=', now()->subMonths(6)->startOfMonth())
            ->groupBy('tahun', 'bulan')
            ->get()
            ->keyBy(fn($r) => $r->tahun . '-' . $r->bulan);

        $asetKeluar = TrPenghapusanInventaris::select(
            DB::raw('YEAR(TGL_PENGHAPUSAN_INV) as tahun'),
            DB::raw('MONTH(TGL_PENGHAPUSAN_INV) as bulan'),
            DB::raw('COUNT(*) as total')
        )
            ->whereNotNull('TGL_PENGHAPUSAN_INV')
            ->where('TGL_PENGHAPUSAN_INV', '>=', now()->subMonths(6)->startOfMonth())
            ->groupBy('tahun', 'bulan')
            ->get()
            ->keyBy(fn($r) => $r->tahun . '-' . $r->bulan);

        $chartAsetMasukKeluar = $bulanList->map(function ($tgl) use ($asetMasuk, $asetKeluar) {
            $key = $tgl->year . '-' . $tgl->month;

            return [
                'label' => $tgl->locale('id')->isoFormat('MMM'),
                'masuk' => $asetMasuk->get($key)->total ?? 0,
                'keluar' => $asetKeluar->get($key)->total ?? 0,
            ];
        })->values();

        // ── Chart: Kondisi Aset (donut)- jojo
        $kondisiAset = $this->inventarisAktif()
            ->select('KONDISI_TERAKHIR_INV', DB::raw('COUNT(*) as total'))
            ->groupBy('KONDISI_TERAKHIR_INV')
            ->get()
            ->map(fn($r) => [
                'kondisi' => $r->KONDISI_TERAKHIR_INV ?? 'Tidak Diketahui',
                'total' => $r->total,
            ]);

        // ── Chart: Distribusi Kategori - jojo
        $chartDistribusiKategori = DB::table('mst_inventaris')
            ->join('ref_kategori_barang', 'mst_inventaris.ID_KAT_BARANG', '=', 'ref_kategori_barang.ID_KAT_BARANG')
            ->where('mst_inventaris.IS_DELETE', 0)
            ->where('ref_kategori_barang.IS_DELETE', 0)
            ->select(
                'ref_kategori_barang.NAMA_KAT_BARANG as label',
                DB::raw('COUNT(*) as total')
            )
            ->groupBy('ref_kategori_barang.NAMA_KAT_BARANG')
            ->orderByDesc('total')
            ->get();

        // ── Aktivitas Terbaru - jojo
        $aktivitasTerbaru = ActivityLog::query()
            ->whereNotNull('EVENT_TIME')
            ->whereIn('ACTOR_ROLE', ['s', 'ks', 'sys', 'a'])
            ->whereIn('ACTIVITY_NAME', [
                'Tambah Inventaris',
                'Edit Inventaris',
                'Hapus Inventaris',
                'Ajukan Peminjaman',
                'Validasi Peminjaman',
                'Approve Penghapusan',
                'Lapor Kerusakan',
                'Ubah Laporan Kerusakan',
                'Hapus Laporan Kerusakan',
                'Stock Opname',
            ])
            ->orderByDesc('EVENT_TIME')
            ->limit(10)
            ->get()
            ->map(function ($item) {
                $nama = $item->ACTIVITY_NAME ?? '';

                $type = 'default';
                if (in_array($nama, ['Tambah Inventaris', 'Edit Inventaris', 'Hapus Inventaris', 'Approve Penghapusan'])) {
                    $type = 'aset';
                } elseif (in_array($nama, ['Ajukan Peminjaman', 'Validasi Peminjaman'])) {
                    $type = 'pinjam';
                } elseif (in_array($nama, ['Lapor Kerusakan', 'Ubah Laporan Kerusakan', 'Hapus Laporan Kerusakan'])) {
                    $type = 'kerusakan';
                } elseif ($nama === 'Stock Opname') {
                    $type = 'mutasi';
                }

                return [
                    'title' => trim($item->ACTIVITY_DESCRIPTION ?: $nama),
                    'time' => \Carbon\Carbon::parse($item->EVENT_TIME)->diffForHumans(),
                    'type' => $type,
                ];
            });

        return response()->json([
            'stat_cards' => [
                'total_aset' => $totalAset,
                'aset_bulan_ini' => $asetBulanIni,
                'peminjaman_aktif' => $peminjamanAktif,
                'peminjaman_menunggu' => $peminjamanPending,
                'mutasi_proses' => $mutasiProses,
                'mutasi_perlu_approval' => 0,
                'laporan_kerusakan' => $laporanKerusakan,
                'kerusakan_belum_ditangani' => $kerusakanBelumDitangani,
            ],
            'alert' => [
                'kerusakan_belum_ditangani' => $alertKerusakan,
                'mutasi_pending' => $alertMutasi,
                'peminjaman_terlambat' => $alertTerlambat,
            ],
            'chart_aset_masuk_keluar' => $chartAsetMasukKeluar,
            'chart_kondisi_aset' => $kondisiAset,
            'chart_distribusi_kategori' => $chartDistribusiKategori,
            'aktivitas_terbaru' => $aktivitasTerbaru,
            'status_sistem' => 'AKTIF',
        ]);
    }

    public function userDashboard(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            $npp = $request->attributes->get('auth.npp');
            if ($npp) {
                $user = MstKaryawan::where('NIP_KARYAWAN', $npp)->first();
            }
        }

        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $nip = $user->NIP_KARYAWAN;

        // Cari role_name dari token abilities dulu (paling akurat)
        $roleField = '';
        if ($user->currentAccessToken()) {
            $abilities = $user->currentAccessToken()->abilities ?? [];
            foreach ($abilities as $ability) {
                if (str_starts_with($ability, 'role_name:')) {
                    $roleField = str_replace('role_name:', '', $ability);
                    break;
                }
            }
        }
        if (!$roleField) {
            $roleField = $user->ROLE_KARYAWAN ?? $user->JABATAN_FUNGSIONAL ?? $user->STATUS_KEPEGAWAIAN ?? '';
        }
        $roleField = mb_strtolower(trim($roleField));

        $isBendahara = in_array($roleField, ['b', 'bendahara']);

        $statCards = [
            'card1' => 0,
            'card2' => 0,
            'card3' => 0,
            'card4' => 0,
            'label1' => '',
            'label2' => '',
            'label3' => '',
            'label4' => ''
        ];
        $chart1 = [];
        $chart1_title = '';
        $chart2 = [];
        $chart2_title = '';
        $aktivitas = [];
        $alerts = []; // DITAMBAHKAN KHUSUS UNTUK MENAMPUNG ALERT

        $bulanList = collect(range(5, 0))->map(fn($i) => now()->subMonths($i));

        if ($isBendahara) {
            $statCards['label1'] = 'Total Penjualan Aset';
            $statCards['card1'] = TrPenghapusanInventaris::whereNotNull('TGL_PENJUALAN_INV')->count();

            $statCards['label2'] = 'Total Pembelian Bulan Ini';
            $statCards['card2'] = TrPembelianInventaris::whereMonth('TGL_PESAN_INV', now()->month)
                ->whereYear('TGL_PESAN_INV', now()->year)->count();

            $statCards['label3'] = 'Total Transaksi Pembelian';
            $statCards['card3'] = TrPembelianInventaris::count();

            $statCards['label4'] = 'Total Aset Tersedia';
            $statCards['card4'] = $this->inventarisAktif()->count();

            // Chart E: Line Chart Tren Biaya Pengeluaran
            $pengeluaran = $this->inventarisAktif()->select(
                DB::raw('YEAR(TGL_BELI_INV) as tahun'),
                DB::raw('MONTH(TGL_BELI_INV) as bulan'),
                DB::raw('SUM(NILAI_INVENTARIS) as total')
            )
                ->whereNotNull('TGL_BELI_INV')
                ->where('TGL_BELI_INV', '>=', now()->subMonths(5)->startOfMonth())
                ->groupBy('tahun', 'bulan')
                ->get()
                ->keyBy(fn($r) => $r->tahun . '-' . $r->bulan);

            $chart1_title = 'Tren Biaya Pengeluaran (Rp)';
            $chart1 = $bulanList->map(function ($tgl) use ($pengeluaran) {
                $key = $tgl->year . '-' . $tgl->month;
                return [
                    'label' => $tgl->locale('id')->isoFormat('MMM'),
                    'value' => $pengeluaran->get($key)->total ?? 0,
                ];
            })->values();

            // Chart G: Donut Chart Status Transaksi Pembelian
            $chart2_title = 'Status Transaksi Pembelian';
            $chart2 = TrPembelianInventaris::select('STATUS_PEMBELIAN', DB::raw('COUNT(*) as total'))
                ->groupBy('STATUS_PEMBELIAN')
                ->get()
                ->map(fn($r) => [
                    'label' => $r->STATUS_PEMBELIAN ?? 'Tidak Diketahui',
                    'value' => $r->total,
                ]);

            $aktivitas = ActivityLog::where('ACTOR_USERNAME', $nip)
                ->where(function ($q) {
                    $q->where('ACTIVITY_NAME', 'like', '%COA%')
                        ->orWhere('ACTIVITY_NAME', 'like', '%Pembelian%');
                })
                ->orderByDesc('EVENT_TIME')
                ->limit(10)
                ->get()
                ->map(function ($item) {
                    return [
                        'title' => trim($item->ACTIVITY_DESCRIPTION ?: $item->ACTIVITY_NAME),
                        'time' => \Carbon\Carbon::parse($item->EVENT_TIME)->diffForHumans(),
                        'type' => str_contains(strtolower($item->ACTIVITY_NAME), 'coa') ? 'dokumen' : 'aset',
                    ];
                });

            // PENAMBAHAN ALERT KHUSUS BENDAHARA TANPA MENYENTUH YANG LAIN
            $pembelianPending = TrPembelianInventaris::where('STATUS_PEMBELIAN', '!=', 'Diterima')->count();
            if ($pembelianPending > 0) {
                $alerts[] = "Terdapat {$pembelianPending} transaksi pembelian yang menunggu diterima dari keuangan.";
            }
            $alerts[] = "Peringatan sistem: Jangan lupa mencadangkan (backup) nota pengadaan bulan ini.";

        } else {
            // Guru (g)
            $statCards['label1'] = 'Total Peminjaman Saya';
            $statCards['card1'] = TrPeminjamanInventaris::where('NIP_KARYAWAN', $nip)->count();

            $statCards['label2'] = 'Peminjaman Aktif';
            $statCards['card2'] = TrPeminjamanInventaris::where('NIP_KARYAWAN', $nip)
                ->whereIn('STATUS_PEMINJAMAN_INV', ['Disetujui', 'Dipinjam'])->count();

            $statCards['label3'] = 'Menunggu Validasi';
            $statCards['card3'] = TrPeminjamanInventaris::where('NIP_KARYAWAN', $nip)
                ->where('STATUS_PEMINJAMAN_INV', 'Pending')->count();

            $statCards['label4'] = 'Laporan Kerusakan Saya';
            $statCards['card4'] = TrLaporanKerusakan::where('NIP_KARYAWAN', $nip)->count();

            // Chart A: Donut Chart Status Peminjaman
            $chart1_title = 'Status Peminjaman Anda';
            $chart1 = TrPeminjamanInventaris::where('NIP_KARYAWAN', $nip)
                ->select(DB::raw('UPPER(STATUS_PEMINJAMAN_INV) as STATUS_PEMINJAMAN_INV'), DB::raw('COUNT(*) as total'))
                ->groupBy(DB::raw('UPPER(STATUS_PEMINJAMAN_INV)'))
                ->get()
                ->map(fn($r) => [
                    'label' => $r->STATUS_PEMINJAMAN_INV ? ucfirst(strtolower($r->STATUS_PEMINJAMAN_INV)) : 'Tidak Diketahui',
                    'value' => $r->total,
                ]);

            // Chart B: Line Chart Tren Peminjaman per Bulan
            $peminjamanBerjalan = TrPeminjamanInventaris::where('NIP_KARYAWAN', $nip)
                ->select(
                    DB::raw('YEAR(TGL_MULAI_PINJAM) as tahun'),
                    DB::raw('MONTH(TGL_MULAI_PINJAM) as bulan'),
                    DB::raw('COUNT(*) as total')
                )
                ->where('TGL_MULAI_PINJAM', '>=', now()->subMonths(5)->startOfMonth())
                ->groupBy('tahun', 'bulan')
                ->get()
                ->keyBy(fn($r) => $r->tahun . '-' . $r->bulan);

            $chart2_title = 'Tren Peminjaman (6 Bulan)';
            $chart2 = $bulanList->map(function ($tgl) use ($peminjamanBerjalan) {
                $key = $tgl->year . '-' . $tgl->month;
                return [
                    'label' => $tgl->locale('id')->isoFormat('MMM'),
                    'value' => $peminjamanBerjalan->get($key)->total ?? 0,
                ];
            })->values();

            $peminjamanIds = TrPeminjamanInventaris::where('NIP_KARYAWAN', $nip)->pluck('ID_TR_PEMINJAMAN_INV')->toArray();
            $laporanIds = TrLaporanKerusakan::where('NIP_KARYAWAN', $nip)->pluck('ID_TR_LAPORAN')->toArray();

            $aktivitas = ActivityLog::where(function ($q) use ($nip, $peminjamanIds, $laporanIds) {
                $q->where('ACTOR_USERNAME', $nip)
                    ->orWhere(function ($sub) use ($peminjamanIds) {
                        $sub->where('ACTIVITY_NAME', 'Validasi Peminjaman')
                            ->whereIn('RELATED_DATA', $peminjamanIds);
                    })
                    ->orWhere(function ($sub) use ($laporanIds) {
                        $sub->whereIn('ACTIVITY_NAME', ['Ubah Laporan Kerusakan', 'Hapus Laporan Kerusakan'])
                            ->whereIn('RELATED_DATA', $laporanIds);
                    });
            })
                ->whereIn('ACTIVITY_NAME', [
                    'Ajukan Peminjaman',
                    'Lapor Kerusakan',
                    'Validasi Peminjaman',
                    'Ubah Peminjaman',
                    'Batalkan Peminjaman',
                    'Ubah Laporan Kerusakan',
                    'Hapus Laporan Kerusakan'
                ])
                ->orderByDesc('EVENT_TIME')
                ->limit(10)
                ->get()
                ->map(function ($item) {
                    $type = 'default';
                    if (in_array($item->ACTIVITY_NAME, ['Ajukan Peminjaman', 'Ubah Peminjaman', 'Batalkan Peminjaman', 'Validasi Peminjaman'])) {
                        $type = 'pinjam';
                    }
                    if (in_array($item->ACTIVITY_NAME, ['Lapor Kerusakan', 'Ubah Laporan Kerusakan', 'Hapus Laporan Kerusakan'])) {
                        $type = 'kerusakan';
                    }

                    return [
                        'title' => trim($item->ACTIVITY_DESCRIPTION ?: $item->ACTIVITY_NAME),
                        'time' => \Carbon\Carbon::parse($item->EVENT_TIME)->diffForHumans(),
                        'type' => $type,
                    ];
                });
        }

        return response()->json([
            'role' => $isBendahara ? 'bendahara' : 'guru',
            'stat_cards' => $statCards,
            'chart1' => [
                'title' => $chart1_title,
                'data' => $chart1
            ],
            'chart2' => [
                'title' => $chart2_title,
                'data' => $chart2
            ],
            'aktivitas_terbaru' => $aktivitas,
            'alerts' => $alerts // MENGIRIM ALERTS HANYA JIKA ADA (ATAU KOSONG UNTUK SELAIN BENDAHARA)
        ]);
    }
}

