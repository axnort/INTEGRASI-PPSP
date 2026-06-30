<?php

namespace App\Services\Coffeeshop;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;

class LaporanCoffeeshopService
{
    private array $columnExistsCache = [];

    private const REALIZED_SALE_STATUSES = [
        'paid',
        'paid_dp',
        'processing',
        'awaiting_full_payment',
        'pending_full_confirmation',
        'full_payment_confirmed',
        'ready',
        'done',
    ];

    private const CASH_IN_FULL_STATUSES = [
        'paid',
        'processing',
        'full_payment_confirmed',
        'ready',
        'done',
    ];

    private const CASH_IN_DP_STATUSES = [
        'paid_dp',
        'awaiting_full_payment',
    ];

    private const ATTENDANCE_STATUSES = [
        'HADIR',
        'TERLAMBAT',
        'IZIN',
        'SAKIT',
        'TIDAK HADIR',
        'BELUM HADIR',
        'LAINNYA',
    ];

    public function cashFlow(array $filters): array
    {
        $period = $this->resolvePeriod($filters);
        $cashIn = $this->calculateCashIn($period);
        $ingredientPurchases = $this->aggregateAmount(
            'tr_pembelian_bahan_baku',
            'TGL_PEMBELIAN_BAHAN',
            'TOTAL_PEMBELIAN',
            $period,
        );
        $operationalExpenses = $this->aggregateAmount(
            'tr_pengeluaran_coffeeshop',
            'TGL_TR_PENGELUARAN',
            'TOTAL_PENGELUARAN',
            $period,
        );

        $cashOut = round($ingredientPurchases['amount'] + $operationalExpenses['amount'], 2);

        return [
            'period' => $period,
            'summary' => [
                'kas_masuk' => $cashIn['amount'],
                'kas_keluar' => $cashOut,
                'kas_bersih' => round($cashIn['amount'] - $cashOut, 2),
                'jumlah_transaksi_kas_masuk' => $cashIn['transaction_count'],
                'jumlah_transaksi_kas_keluar' => $ingredientPurchases['transaction_count'] + $operationalExpenses['transaction_count'],
            ],
            'transactions' => $this->getTransactionDetails($period),
        ];
    }

    private function getTransactionDetails(array $period): array
    {
        $transactions = [];

        // 1. Penjualan
        $cashInStatuses = array_values(array_unique(array_merge(self::CASH_IN_FULL_STATUSES, self::CASH_IN_DP_STATUSES)));
        $statusColumnExists = $this->hasColumn('tr_penjualan_coffeeshop', 'STATUS_TR_PENJUALAN');
        
        $queryPenjualan = DB::table('tr_penjualan_coffeeshop')->select('TGL_TR_PENJUALAN as tanggal', 'NAMA_PEMBELI as keterangan', 'TOTAL_PENJUALAN as jumlah');
        if ($statusColumnExists) {
            $queryPenjualan->whereIn('STATUS_TR_PENJUALAN', $cashInStatuses);
        }
        $penjualan = $this->applyDateRange($queryPenjualan, 'TGL_TR_PENJUALAN', $period)->get();
        foreach ($penjualan as $p) {
            $transactions[] = [
                'tanggal' => date('d M Y', strtotime($p->tanggal)),
                'timestamp' => strtotime($p->tanggal),
                'keterangan' => 'Penjualan - ' . ($p->keterangan ?: 'Customer'),
                'pemasukan' => (float) $p->jumlah,
                'pengeluaran' => null,
            ];
        }

        // 2. Pembelian Bahan
        $queryBahan = DB::table('tr_pembelian_bahan_baku')->select('TGL_PEMBELIAN_BAHAN as tanggal', 'TOTAL_PEMBELIAN as jumlah');
        $bahan = $this->applyDateRange($queryBahan, 'TGL_PEMBELIAN_BAHAN', $period)->get();
        foreach ($bahan as $b) {
            $transactions[] = [
                'tanggal' => date('d M Y', strtotime($b->tanggal)),
                'timestamp' => strtotime($b->tanggal),
                'keterangan' => 'Pembelian Bahan Baku',
                'pemasukan' => null,
                'pengeluaran' => (float) $b->jumlah,
            ];
        }

        // 3. Pengeluaran Ops
        $queryOps = DB::table('tr_pengeluaran_coffeeshop')->select('TGL_TR_PENGELUARAN as tanggal', 'KET_PENGELUARAN as keterangan', 'TOTAL_PENGELUARAN as jumlah');
        $ops = $this->applyDateRange($queryOps, 'TGL_TR_PENGELUARAN', $period)->get();
        foreach ($ops as $o) {
            $transactions[] = [
                'tanggal' => date('d M Y', strtotime($o->tanggal)),
                'timestamp' => strtotime($o->tanggal),
                'keterangan' => 'Pengeluaran - ' . $o->keterangan,
                'pemasukan' => null,
                'pengeluaran' => (float) $o->jumlah,
            ];
        }

        usort($transactions, function($a, $b) {
            return $a['timestamp'] <=> $b['timestamp'];
        });

        return $transactions;
    }

    public function profitLoss(array $filters): array
    {
        $period = $this->resolvePeriod($filters);
        $salesBase = $this->applyRealizedSalesFilter(
            $this->applyDateRange(
                DB::table('tr_penjualan_coffeeshop'),
                'TGL_TR_PENJUALAN',
                $period,
            ),
        );

        $transactionCount = (int) (clone $salesBase)->count();
        $revenue = round((float) (clone $salesBase)->sum('TOTAL_PENJUALAN'), 2);
        $discount = $this->hasColumn('tr_penjualan_coffeeshop', 'POTONGAN_DISKON')
            ? round((float) (clone $salesBase)->sum('POTONGAN_DISKON'), 2)
            : 0.0;
        $costOfGoodsSold = $this->calculateCostOfGoodsSold($period);
        $operationalExpenses = $this->aggregateAmount(
            'tr_pengeluaran_coffeeshop',
            'TGL_TR_PENGELUARAN',
            'TOTAL_PENGELUARAN',
            $period,
        );
        $ingredientPurchases = $this->aggregateAmount(
            'tr_pembelian_bahan_baku',
            'TGL_PEMBELIAN_BAHAN',
            'TOTAL_PEMBELIAN',
            $period,
        );

        $grossProfit = round($revenue - $costOfGoodsSold, 2);
        $totalExpense = round($costOfGoodsSold + $operationalExpenses['amount'], 2);
        $netProfit = round($revenue - $totalExpense, 2);

        return [
            'period' => $period,
            'summary' => [
                'jumlah_transaksi_penjualan' => $transactionCount,
                'pendapatan_penjualan' => $revenue,
                'potongan_diskon' => $discount,
                'hpp_penjualan' => $costOfGoodsSold,
                'laba_kotor' => $grossProfit,
                'pengeluaran_operasional' => $operationalExpenses['amount'],
                'total_beban_laba_rugi' => $totalExpense,
                'laba_bersih' => $netProfit,
                'pembelian_bahan_baku_arus_kas' => $ingredientPurchases['amount'],
            ],
            'notes' => [
                'Laba rugi memakai HPP menu sebagai biaya penjualan.',
                'Pembelian bahan baku ditampilkan sebagai informasi arus kas agar biaya bahan tidak dihitung dua kali.',
            ],
        ];
    }

    public function bestSellingMenus(array $filters): array
    {
        return $this->menuSales($filters, 'desc');
    }

    public function leastSellingMenus(array $filters): array
    {
        return $this->menuSales($filters, 'asc');
    }

    public function studentAttendance(array $filters): array
    {
        $period = $this->resolvePeriod($filters);
        $query = $this->applyDateRange(
            DB::table('jadwal_coffeeshop as j')
                ->leftJoin('mst_siswa as s', 'j.ID_SISWA_TETAP', '=', 's.ID_SISWA_TETAP')
                ->leftJoin('role_coffeeshop as r', 'j.ID_ROLE_COFFEESHOP', '=', 'r.ID_ROLE_COFFEESHOP')
                ->leftJoinSub(
                    DB::table('siswa_kelas')
                        ->select('ID_SISWA_TETAP', DB::raw('MAX(ID_SISWA_KELAS) as latest_sk_id'))
                        ->groupBy('ID_SISWA_TETAP'),
                    'latest_sk',
                    'latest_sk.ID_SISWA_TETAP',
                    '=',
                    's.ID_SISWA_TETAP',
                )
                ->leftJoin('siswa_kelas as sk', 'sk.ID_SISWA_KELAS', '=', 'latest_sk.latest_sk_id')
                ->leftJoin('mst_kelas as k', 'sk.ID_KELAS', '=', 'k.ID_KELAS')
                ->leftJoin('mst_tingkat as t', 'k.ID_TINGKAT', '=', 't.ID_TINGKAT')
                ->whereNotNull('j.ID_SISWA_TETAP'),
            'j.TANGGAL_JADWAL_COFFEESHOP',
            $period,
        );

        if (! empty($filters['id_siswa_tetap'])) {
            $query->where('j.ID_SISWA_TETAP', (int) $filters['id_siswa_tetap']);
        }

        if (! empty($filters['status_presensi'])) {
            $query->where('j.STATUS_PRESENSI', $this->normalizeAttendanceStatus($filters['status_presensi']));
        }

        $rows = $query
            ->select([
                'j.ID_JADWAL_COFFEESHOP as id_jadwal_coffeeshop',
                'j.TANGGAL_JADWAL_COFFEESHOP as tanggal',
                'j.ID_SISWA_TETAP as id_siswa_tetap',
                's.NAMA_SISWA_TETAP as nama_siswa',
                's.NISN_SISWA as nisn_siswa',
                'r.NAMA_ROLE_COFFEESHOP as role_coffeeshop',
                'j.STATUS_PRESENSI as status_presensi',
                'j.NIP_VALIDATOR_PRESENSI as nip_validator_presensi',
                'k.KODE_KELAS as kode_kelas',
                't.NAMA_TINGKATAN as nama_tingkatan',
            ])
            ->orderBy('t.NAMA_TINGKATAN')
            ->orderBy('k.KODE_KELAS')
            ->orderBy('s.NAMA_SISWA_TETAP')
            ->orderBy('j.TANGGAL_JADWAL_COFFEESHOP')
            ->get();

        $summaryByStatus = array_fill_keys(self::ATTENDANCE_STATUSES, 0);
        $students = [];
        $records = [];

        foreach ($rows as $row) {
            $status = $this->normalizeAttendanceStatus($row->status_presensi);

            if (! array_key_exists($status, $summaryByStatus)) {
                $status = 'LAINNYA';
            }

            $summaryByStatus[$status]++;

            $studentId = (int) $row->id_siswa_tetap;

            if (! isset($students[$studentId])) {
                // Build class label
                $kelasLabel = trim(implode(' ', array_filter([
                    $row->nama_tingkatan ?? null,
                    $this->kelasJurusanLabel($row->kode_kelas ?? null),
                    $this->kelasNomor($row->kode_kelas ?? null),
                ], static fn ($v) => $v !== null && $v !== '')));

                $students[$studentId] = [
                    'id_siswa_tetap' => $studentId,
                    'nama_siswa' => $row->nama_siswa,
                    'nisn_siswa' => $row->nisn_siswa,
                    'kelas' => $kelasLabel !== '' ? $kelasLabel : null,
                    'total_jadwal' => 0,
                    'total_hadir' => 0,
                    'persentase_kehadiran' => 0.0,
                    'status_summary' => array_fill_keys(self::ATTENDANCE_STATUSES, 0),
                ];
            }

            $students[$studentId]['total_jadwal']++;
            $students[$studentId]['status_summary'][$status]++;

            if (in_array($status, ['HADIR', 'TERLAMBAT'], true)) {
                $students[$studentId]['total_hadir']++;
            }

            $records[] = [
                'id_jadwal_coffeeshop' => (int) $row->id_jadwal_coffeeshop,
                'tanggal' => $this->formatDate($row->tanggal),
                'id_siswa_tetap' => $studentId,
                'nama_siswa' => $row->nama_siswa,
                'nisn_siswa' => $row->nisn_siswa,
                'role_coffeeshop' => $row->role_coffeeshop,
                'status_presensi' => $status,
                'nip_validator_presensi' => $row->nip_validator_presensi,
            ];
        }

        foreach ($students as &$student) {
            $student['persentase_kehadiran'] = $student['total_jadwal'] > 0
                ? round(($student['total_hadir'] / $student['total_jadwal']) * 100, 2)
                : 0.0;
        }
        unset($student);

        return [
            'period' => $period,
            'summary' => [
                'total_jadwal' => $rows->count(),
                'total_siswa' => count($students),
                'status_summary' => $summaryByStatus,
            ],
            'data' => array_values($students),
            'records' => $records,
        ];
    }

    public function studentPerformance(array $filters): array
    {
        $period = $this->resolvePeriod($filters);
        $query = $this->applyDateRange(
            DB::table('nilai_kinerja_coffeeshop as n')
                ->join('jadwal_coffeeshop as j', 'j.ID_JADWAL_COFFEESHOP', '=', 'n.ID_JADWAL_COFFEESHOP')
                ->leftJoin('mst_siswa as s', 'n.ID_SISWA_TETAP', '=', 's.ID_SISWA_TETAP')
                ->whereNotNull('n.ID_SISWA_TETAP')
                ->whereNotNull('n.NILAI_KINERJA'),
            'j.TANGGAL_JADWAL_COFFEESHOP',
            $period,
        );

        if (! empty($filters['id_siswa_tetap'])) {
            $query->where('n.ID_SISWA_TETAP', (int) $filters['id_siswa_tetap']);
        }

        $rows = $query
            ->groupBy('n.ID_SISWA_TETAP', 's.NAMA_SISWA_TETAP', 's.NISN_SISWA')
            ->selectRaw('
                n.ID_SISWA_TETAP as id_siswa_tetap,
                s.NAMA_SISWA_TETAP as nama_siswa,
                s.NISN_SISWA as nisn_siswa,
                COUNT(*) as total_penilaian,
                AVG(n.NILAI_KINERJA) as rata_rata_nilai,
                MIN(n.NILAI_KINERJA) as nilai_terendah,
                MAX(n.NILAI_KINERJA) as nilai_tertinggi,
                SUM(CASE WHEN n.NIP_VALIDATOR_KOORDINATOR IS NOT NULL THEN 1 ELSE 0 END) as total_terverifikasi
            ')
            ->orderByDesc('rata_rata_nilai')
            ->orderBy('s.NAMA_SISWA_TETAP')
            ->get()
            ->map(fn ($row): array => [
                'id_siswa_tetap' => (int) $row->id_siswa_tetap,
                'nama_siswa' => $row->nama_siswa,
                'nisn_siswa' => $row->nisn_siswa,
                'total_penilaian' => (int) $row->total_penilaian,
                'rata_rata_nilai' => round((float) $row->rata_rata_nilai, 2),
                'nilai_terendah' => round((float) $row->nilai_terendah, 2),
                'nilai_tertinggi' => round((float) $row->nilai_tertinggi, 2),
                'total_terverifikasi' => (int) $row->total_terverifikasi,
            ])
            ->values();

        $totalPenilaian = $rows->sum('total_penilaian');
        $weightedScore = $rows->sum(fn (array $row): float => $row['rata_rata_nilai'] * $row['total_penilaian']);

        return [
            'period' => $period,
            'summary' => [
                'total_siswa' => $rows->count(),
                'total_penilaian' => $totalPenilaian,
                'rata_rata_keseluruhan' => $totalPenilaian > 0
                    ? round($weightedScore / $totalPenilaian, 2)
                    : 0.0,
            ],
            'data' => $rows->all(),
        ];
    }

    public function resolvePeriod(array $filters): array
    {
        $explicitStartDate = $filters['start_date'] ?? null;
        $explicitEndDate = $filters['end_date'] ?? null;

        if ($explicitStartDate !== null || $explicitEndDate !== null) {
            if ($explicitStartDate === null || $explicitEndDate === null) {
                throw new InvalidArgumentException('start_date dan end_date harus diisi bersamaan.');
            }

            $startDate = CarbonImmutable::parse($explicitStartDate)->startOfDay();
            $endDate = CarbonImmutable::parse($explicitEndDate)->startOfDay();

            if ($endDate->lt($startDate)) {
                throw new InvalidArgumentException('end_date tidak boleh lebih kecil dari start_date.');
            }

            return $this->formatPeriod('custom', 'Custom '.$startDate->toDateString().' s/d '.$endDate->toDateString(), $startDate, $endDate);
        }

        $periodType = $this->normalizePeriodType($filters['period'] ?? $filters['period_type'] ?? 'monthly');
        $baseDate = CarbonImmutable::parse($filters['date'] ?? now()->toDateString())->startOfDay();

        if ($periodType === 'weekly') {
            return $this->formatPeriod(
                $periodType,
                'Minggu '.$baseDate->startOfWeek(CarbonInterface::MONDAY)->toDateString().' s/d '.$baseDate->endOfWeek(CarbonInterface::SUNDAY)->toDateString(),
                $baseDate->startOfWeek(CarbonInterface::MONDAY),
                $baseDate->endOfWeek(CarbonInterface::SUNDAY),
            );
        }

        if ($periodType === 'monthly') {
            return $this->formatPeriod(
                $periodType,
                $baseDate->format('Y-m'),
                $baseDate->startOfMonth(),
                $baseDate->endOfMonth(),
            );
        }

        $year = (int) ($filters['year'] ?? $baseDate->year);
        $semester = (int) ($filters['semester'] ?? ($baseDate->month <= 6 ? 1 : 2));
        $startMonth = $semester === 1 ? 1 : 7;
        $endMonth = $semester === 1 ? 6 : 12;

        return $this->formatPeriod(
            $periodType,
            'Semester '.$semester.' '.$year,
            CarbonImmutable::create($year, $startMonth, 1, 0, 0, 0),
            CarbonImmutable::create($year, $endMonth, 1, 0, 0, 0)->endOfMonth(),
        );
    }

    private function menuSales(array $filters, string $direction): array
    {
        $period = $this->resolvePeriod($filters);
        $limit = $this->resolveLimit($filters['limit'] ?? null);
        $direction = strtolower($direction) === 'asc' ? 'asc' : 'desc';

        $salesSubquery = $this->applyRealizedSalesFilter(
            $this->applyDateRange(
                DB::table('dt_penjualan as d')
                    ->join('tr_penjualan_coffeeshop as t', 't.ID_TR_PENJUALAN', '=', 'd.ID_TR_PENJUALAN')
                    ->groupBy('d.ID_MENU_COFFEESHOP')
                    ->selectRaw('
                        d.ID_MENU_COFFEESHOP as menu_id,
                        COALESCE(SUM(d.JML_ITEM_PENJUALAN), 0) as qty_sold,
                        COALESCE(SUM(d.SUBTOTAL_PENJUALAN), 0) as total_revenue
                    '),
                't.TGL_TR_PENJUALAN',
                $period,
            ),
            't',
        );

        $rows = DB::table('menu_coffeeshop as m')
            ->leftJoinSub($salesSubquery, 'sales', 'sales.menu_id', '=', 'm.ID_MENU_COFFEESHOP')
            ->select([
                'm.ID_MENU_COFFEESHOP as menu_id',
                'm.NAMA_MENU_COFFEESHOP as nama_menu',
                'm.KATEGORI_MENU as kategori_menu',
            ])
            ->selectRaw('
                COALESCE(sales.qty_sold, 0) as qty_sold,
                COALESCE(sales.total_revenue, 0) as total_revenue,
                COALESCE(sales.qty_sold, 0) * COALESCE(m.HARGA_POKOK_MENU, 0) as total_cost
            ')
            ->orderBy('qty_sold', $direction)
            ->orderBy('m.KATEGORI_MENU')
            ->orderBy('total_revenue', $direction)
            ->orderBy('m.NAMA_MENU_COFFEESHOP')
            ->limit($limit)
            ->get()
            ->map(function ($row): array {
                $revenue = round((float) $row->total_revenue, 2);
                $cost = round((float) $row->total_cost, 2);

                return [
                    'menu_id' => (int) $row->menu_id,
                    'nama_menu' => $row->nama_menu,
                    'kategori_menu' => $row->kategori_menu,
                    'qty_terjual' => (int) $row->qty_sold,
                    'total_penjualan' => $revenue,
                    'total_hpp' => $cost,
                    'total_laba_kotor' => round($revenue - $cost, 2),
                ];
            })
            ->values()
            ->all();

        return [
            'period' => $period,
            'summary' => [
                'limit' => $limit,
                'sort' => $direction === 'desc' ? 'paling_laris' : 'kurang_laku',
            ],
            'data' => $rows,
        ];
    }

    private function calculateCashIn(array $period): array
    {
        $cashInStatuses = array_values(array_unique(array_merge(self::CASH_IN_FULL_STATUSES, self::CASH_IN_DP_STATUSES)));
        $statusColumnExists = $this->hasColumn('tr_penjualan_coffeeshop', 'STATUS_TR_PENJUALAN');
        $dpColumnExists = $this->hasColumn('tr_penjualan_coffeeshop', 'DP_PENJUALAN');
        $selectColumns = [
            'ID_TR_PENJUALAN',
            'TOTAL_PENJUALAN',
        ];

        if ($statusColumnExists) {
            $selectColumns[] = 'STATUS_TR_PENJUALAN';
        }

        if ($dpColumnExists) {
            $selectColumns[] = 'DP_PENJUALAN';
        }

        $query = DB::table('tr_penjualan_coffeeshop')->select($selectColumns);

        if ($statusColumnExists) {
            $query->whereIn('STATUS_TR_PENJUALAN', $cashInStatuses);
        }

        $rows = $this->applyDateRange(
            $query,
            'TGL_TR_PENJUALAN',
            $period,
        )->get();

        $amount = 0.0;
        $fullPayment = 0.0;
        $dpPayment = 0.0;
        $statusBreakdown = [];

        foreach ($rows as $row) {
            $status = $statusColumnExists
                ? strtolower(trim((string) $row->STATUS_TR_PENJUALAN))
                : 'semua_transaksi';
            $transactionAmount = 0.0;

            if (! $statusColumnExists) {
                $transactionAmount = (float) $row->TOTAL_PENJUALAN;
                $fullPayment += $transactionAmount;
            } elseif (in_array($status, self::CASH_IN_FULL_STATUSES, true)) {
                $transactionAmount = (float) $row->TOTAL_PENJUALAN;
                $fullPayment += $transactionAmount;
            } elseif (in_array($status, self::CASH_IN_DP_STATUSES, true)) {
                $transactionAmount = $dpColumnExists
                    ? (float) $row->DP_PENJUALAN
                    : (float) $row->TOTAL_PENJUALAN;
                $dpPayment += $transactionAmount;
            }

            $amount += $transactionAmount;

            if (! isset($statusBreakdown[$status])) {
                $statusBreakdown[$status] = [
                    'transaction_count' => 0,
                    'amount' => 0.0,
                ];
            }

            $statusBreakdown[$status]['transaction_count']++;
            $statusBreakdown[$status]['amount'] = round($statusBreakdown[$status]['amount'] + $transactionAmount, 2);
        }

        return [
            'transaction_count' => $rows->count(),
            'amount' => round($amount, 2),
            'full_payment_amount' => round($fullPayment, 2),
            'down_payment_amount' => round($dpPayment, 2),
            'status_breakdown' => $statusBreakdown,
        ];
    }

    private function calculateCostOfGoodsSold(array $period): float
    {
        $row = $this->applyRealizedSalesFilter(
            $this->applyDateRange(
                DB::table('dt_penjualan as d')
                    ->join('tr_penjualan_coffeeshop as t', 't.ID_TR_PENJUALAN', '=', 'd.ID_TR_PENJUALAN')
                    ->join('menu_coffeeshop as m', 'm.ID_MENU_COFFEESHOP', '=', 'd.ID_MENU_COFFEESHOP'),
                't.TGL_TR_PENJUALAN',
                $period,
            ),
            't',
        )
            ->selectRaw('COALESCE(SUM(d.JML_ITEM_PENJUALAN * COALESCE(m.HARGA_POKOK_MENU, 0)), 0) as total_cost')
            ->first();

        return round((float) ($row->total_cost ?? 0), 2);
    }

    private function aggregateAmount(string $table, string $dateColumn, string $amountColumn, array $period): array
    {
        $query = $this->applyDateRange(DB::table($table), $dateColumn, $period);

        return [
            'transaction_count' => (int) (clone $query)->count(),
            'amount' => round((float) (clone $query)->sum($amountColumn), 2),
        ];
    }

    private function applyRealizedSalesFilter($query, ?string $tableAlias = null)
    {
        if (! $this->hasColumn('tr_penjualan_coffeeshop', 'STATUS_TR_PENJUALAN')) {
            return $query;
        }

        $column = $tableAlias === null
            ? 'STATUS_TR_PENJUALAN'
            : $tableAlias.'.STATUS_TR_PENJUALAN';

        return $query->whereIn($column, self::REALIZED_SALE_STATUSES);
    }

    private function applyDateRange($query, string $dateColumn, array $period)
    {
        return $query
            ->whereDate($dateColumn, '>=', $period['start_date'])
            ->whereDate($dateColumn, '<=', $period['end_date']);
    }

    private function hasColumn(string $table, string $column): bool
    {
        $cacheKey = $table.'.'.$column;

        if (! array_key_exists($cacheKey, $this->columnExistsCache)) {
            $this->columnExistsCache[$cacheKey] = Schema::hasColumn($table, $column);
        }

        return $this->columnExistsCache[$cacheKey];
    }

    private function formatPeriod(string $type, string $label, CarbonImmutable $startDate, CarbonImmutable $endDate): array
    {
        return [
            'type' => $type,
            'label' => $label,
            'start_date' => $startDate->toDateString(),
            'end_date' => $endDate->toDateString(),
        ];
    }

    private function normalizePeriodType(mixed $periodType): string
    {
        $periodType = strtolower(trim((string) $periodType));

        return match ($periodType) {
            '', 'monthly', 'month', 'bulan' => 'monthly',
            'weekly', 'week', 'minggu' => 'weekly',
            'semester', 'semiannual', 'semesterly' => 'semester',
            default => throw new InvalidArgumentException('period harus salah satu dari weekly, monthly, atau semester.'),
        };
    }

    private function resolveLimit(mixed $limit): int
    {
        if ($limit === null || $limit === '') {
            return 10;
        }

        return max(1, min((int) $limit, 100));
    }

    private function normalizeAttendanceStatus(mixed $status): string
    {
        $normalized = strtoupper(trim((string) $status));

        return $normalized !== '' ? $normalized : 'BELUM HADIR';
    }

    private function formatDate(mixed $date): ?string
    {
        if ($date === null || $date === '') {
            return null;
        }

        return CarbonImmutable::parse((string) $date)->toDateString();
    }

    private function kelasJurusanLabel(?string $kodeKelas): ?string
    {
        $kodeKelas = strtoupper(trim((string) $kodeKelas));

        if ($kodeKelas === '') {
            return null;
        }

        if (str_starts_with($kodeKelas, 'K')) {
            return 'Kuliner';
        }

        if (str_starts_with($kodeKelas, 'P')) {
            return 'Perhotelan';
        }

        return null;
    }

    private function kelasNomor(?string $kodeKelas): ?string
    {
        $digits = preg_replace('/\D+/', '', (string) $kodeKelas);

        if (! is_string($digits) || $digits === '') {
            return null;
        }

        $nomorKelas = (int) $digits;

        return $nomorKelas > 0 ? (string) $nomorKelas : null;
    }
}
