<?php

namespace Database\Seeders\coffeeshop;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class LaporanCoffeeshopSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Clean existing transactional data to prevent duplicates
        DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        DB::table('dt_nilai_kinerja_coffeeshop')->truncate();
        DB::table('nilai_kinerja_coffeeshop')->truncate();
        DB::table('dt_penjualan')->truncate();
        DB::table('tr_penjualan_coffeeshop')->truncate();
        DB::table('dt_pembelian_bahan_baku')->truncate();
        DB::table('tr_pembelian_bahan_baku')->truncate();
        DB::table('dt_pengeluaran_coffeeshop')->truncate();
        DB::table('tr_pengeluaran_coffeeshop')->truncate();
        DB::table('jadwal_coffeeshop')->truncate();
        DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        // 2. Fetch master data
        $siswaIds = DB::table('mst_siswa')
            ->where(function ($query) {
                $query->where('IS_DELETE', false)->orWhereNull('IS_DELETE');
            })
            ->pluck('ID_SISWA_TETAP')
            ->toArray();

        if (empty($siswaIds)) {
            $siswaIds = [2]; // Fallback to Arga Pramudya's ID
        }

        $roleIds = DB::table('role_coffeeshop')
            ->whereIn('ID_ROLE_COFFEESHOP', [1, 2, 3, 4])
            ->pluck('ID_ROLE_COFFEESHOP')
            ->toArray();

        if (empty($roleIds)) {
            $roleIds = [1, 2, 3, 4];
        }

        $menus = DB::table('menu_coffeeshop')
            ->where(function ($query) {
                $query->where('IS_DELETE', false)->orWhereNull('IS_DELETE');
            })
            ->get()
            ->toArray();

        $bahanBakus = DB::table('mst_bahan_baku')
            ->where(function ($query) {
                $query->where('IS_DELETE', false)->orWhereNull('IS_DELETE');
            })
            ->get()
            ->toArray();

        $competencies = DB::table('ref_elemen_kompetensi_coffeesh')
            ->get()
            ->toArray();

        if (empty($competencies)) {
            $competencies = [
                (object) ['KET_ELEMEN_KOMPETENSI' => 'Datang tepat waktu di meja kasir 25 menit sebelum buka.'],
                (object) ['KET_ELEMEN_KOMPETENSI' => 'Memastikan kebersihan diri and penampilan profesional.'],
                (object) ['KET_ELEMEN_KOMPETENSI' => 'Menyiapkan kertas pesanan, bill tamu, pembayaran, dan pencatatan.'],
            ];
        }

        // 3. Generate data for the last 60 days
        $startDate = Carbon::now()->subDays(60);
        $endDate = Carbon::now();

        $jadwalIdCounter = 1;
        $nilaiIdCounter = 1;
        $penjualanIdCounter = 1;
        $pembelianIdCounter = 1;
        $pengeluaranIdCounter = 1;

        $statuses = ['HADIR', 'HADIR', 'HADIR', 'HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'TIDAK HADIR'];

        for ($date = clone $startDate; $date->lte($endDate); $date->addDay()) {
            // Skip weekends for school schedules
            if ($date->isWeekend()) {
                continue;
            }

            $dateString = $date->toDateString();

            // A. Create 3 student schedules for this day
            $scheduledSiswa = array_intersect_key($siswaIds, array_flip((array) array_rand($siswaIds, min(3, count($siswaIds)))));
            $rolesForDay = [1, 2, 3]; // Kitchen, Kasir, Barista

            $dayJadwalIds = [];

            foreach ($scheduledSiswa as $index => $siswaId) {
                $roleId = $rolesForDay[$index % count($rolesForDay)];
                $status = $statuses[array_rand($statuses)];
                $isRated = in_array($status, ['HADIR', 'TERLAMBAT']);

                $validator = ($status !== 'BELUM HADIR') ? '0015' : null;
                $baseScore = $isRated ? ($status === 'HADIR' ? rand(80, 98) : rand(70, 85)) : null;

                // 1. Create the matching Nilai Kinerja row with ID_JADWAL_COFFEESHOP = null to avoid circular FK violation
                DB::table('nilai_kinerja_coffeeshop')->insert([
                    'ID_NILAI_KINERJA' => $nilaiIdCounter,
                    'ID_SISWA_TETAP' => $siswaId,
                    'ID_JADWAL_COFFEESHOP' => null, // insert null first
                    'KET_KINERJA' => $isRated
                        ? 'Bertugas dengan sangat baik di posisi ' . ($roleId === 1 ? 'Kitchen' : ($roleId === 2 ? 'Kasir' : 'Barista'))
                        : 'Placeholder otomatis untuk jadwal ' . $jadwalIdCounter,
                    'NILAI_KINERJA' => $baseScore,
                    'NIP_VALIDATOR_KOORDINATOR' => $isRated ? '0015' : null,
                ]);

                // 2. Create the Jadwal Coffeeshop row referencing the created Nilai Kinerja row
                DB::table('jadwal_coffeeshop')->insert([
                    'ID_JADWAL_COFFEESHOP' => $jadwalIdCounter,
                    'ID_ROLE_COFFEESHOP' => $roleId,
                    'ID_SISWA_TETAP' => $siswaId,
                    'NIP_KARYAWAN' => null,
                    'ID_NILAI_KINERJA' => $nilaiIdCounter,
                    'TANGGAL_JADWAL_COFFEESHOP' => $dateString,
                    'STATUS_PRESENSI' => $status,
                    'NIP_VALIDATOR_PRESENSI' => $validator,
                ]);

                // 3. Sync/Update Nilai Kinerja row to point back to the Jadwal Coffeeshop row
                DB::table('nilai_kinerja_coffeeshop')
                    ->where('ID_NILAI_KINERJA', $nilaiIdCounter)
                    ->update(['ID_JADWAL_COFFEESHOP' => $jadwalIdCounter]);

                $dayJadwalIds[] = $jadwalIdCounter;

                // 4. If present/late, add detail competencies
                if ($isRated) {
                    $selectedCompetencies = array_rand($competencies, min(3, count($competencies)));
                    if (!is_array($selectedCompetencies)) {
                        $selectedCompetencies = [$selectedCompetencies];
                    }
                    foreach ($selectedCompetencies as $cIndex) {
                        $comp = $competencies[$cIndex];
                        $compScore = max(60, min(100, $baseScore + rand(-5, 5)));
                        $compCapaian = 'Kompeten';
                        if ($compScore >= 91) {
                            $compCapaian = 'Sangat Kompeten';
                        } elseif ($compScore >= 75) {
                            $compCapaian = 'Kompeten';
                        } elseif ($compScore >= 61) {
                            $compCapaian = 'Cukup Kompeten';
                        } else {
                            $compCapaian = 'Belum Kompeten';
                        }

                        DB::table('dt_nilai_kinerja_coffeeshop')->insert([
                            'ID_NILAI_KINERJA' => $nilaiIdCounter,
                            'KATEGORI_DT_KINERJA' => 'Sikap & Keterampilan',
                            'ELEMEN_KOMPETENSI' => $comp->KET_ELEMEN_KOMPETENSI,
                            'NILAI_DT_KINERJA' => $compScore,
                            'CAPAIAN_DT_KINERJA' => $compCapaian,
                            'KET_DT_KINERJA' => 'Menguasai elemen ini.',
                        ]);
                    }
                }

                $nilaiIdCounter++;
                $jadwalIdCounter++;
            }

            // B. Create 5-15 sales transactions for this day
            if (!empty($menus)) {
                $salesCount = rand(5, 15);
                for ($s = 0; $s < $salesCount; $s++) {
                    $buyerName = 'Pelanggan ' . rand(1, 100);
                    $paymentMethod = rand(0, 1) ? 'Tunai' : 'QRIS';
                    $transactionDate = $date->copy()->setTime(rand(9, 17), rand(0, 59), rand(0, 59))->toDateTimeString();

                    $totalPenjualan = 0;
                    $detailsToInsert = [];

                    // 1-3 menu items per order
                    $itemCount = rand(1, 3);
                    $selectedMenus = (array) array_rand($menus, min($itemCount, count($menus)));

                    foreach ($selectedMenus as $mIndex) {
                        $menu = $menus[$mIndex];
                        $qty = rand(1, 2);
                        $subtotal = $menu->HARGA_JUAL_MENU * $qty;
                        $totalPenjualan += $subtotal;

                        $detailsToInsert[] = [
                            'ID_TR_PENJUALAN' => $penjualanIdCounter,
                            'ID_MENU_COFFEESHOP' => $menu->ID_MENU_COFFEESHOP,
                            'JML_ITEM_PENJUALAN' => $qty,
                            'SUBTOTAL_PENJUALAN' => $subtotal,
                            'DETAIL_STATUS' => 'done',
                        ];
                    }

                    $linkedJadwal = !empty($dayJadwalIds) ? $dayJadwalIds[array_rand($dayJadwalIds)] : null;

                    DB::table('tr_penjualan_coffeeshop')->insert([
                        'ID_TR_PENJUALAN' => $penjualanIdCounter,
                        'ID_JADWAL_COFFEESHOP' => $linkedJadwal,
                        'TGL_TR_PENJUALAN' => $transactionDate,
                        'NAMA_PEMBELI' => $buyerName,
                        'TGL_PEMESANAN' => $dateString,
                        'JENIS_PENJUALAN' => 'dine-in',
                        'DP_PENJUALAN' => 0,
                        'METODE_BAYAR' => $paymentMethod,
                        'TOTAL_PENJUALAN' => $totalPenjualan,
                        'POTONGAN_DISKON' => 0,
                        'STATUS_TR_PENJUALAN' => 'done',
                    ]);

                    foreach ($detailsToInsert as $detail) {
                        DB::table('dt_penjualan')->insert($detail);
                    }

                    $penjualanIdCounter++;
                }
            }

            // C. Every 3 days: Raw material purchase
            if ($jadwalIdCounter % 3 === 0 && !empty($bahanBakus)) {
                $totalPembelian = 0;
                $pembelianDetails = [];

                $purchaseCount = rand(2, 4);
                $selectedBahan = (array) array_rand($bahanBakus, min($purchaseCount, count($bahanBakus)));

                foreach ($selectedBahan as $bIndex) {
                    $bahan = $bahanBakus[$bIndex];
                    $qty = rand(2, 10);
                    $subtotal = $bahan->HARGA_BELI * $qty;
                    $totalPembelian += $subtotal;

                    $pembelianDetails[] = [
                        'ID_BAHAN_BAKU' => $bahan->ID_BAHAN_BAKU,
                        'ID_TR_PEMBELIAN_BAHAN' => $pembelianIdCounter,
                        'JUMLAH_PEMBELIAN' => $qty,
                        'SATUAN_PEMBELIAN_BAHAN_BAKU' => $bahan->SATUAN_BAHAN_BAKU,
                        'HARGA_PEMBELIAN_BAHAN' => $bahan->HARGA_BELI,
                    ];
                }

                $linkedJadwal = !empty($dayJadwalIds) ? $dayJadwalIds[array_rand($dayJadwalIds)] : null;

                DB::table('tr_pembelian_bahan_baku')->insert([
                    'ID_TR_PEMBELIAN_BAHAN' => $pembelianIdCounter,
                    'ID_JADWAL_COFFEESHOP' => $linkedJadwal,
                    'TGL_PEMBELIAN_BAHAN' => $dateString,
                    'TOTAL_PEMBELIAN' => $totalPembelian,
                    'LINK_NOTA_PEMBELIAN' => 'nota/pembelian_' . $pembelianIdCounter . '.jpg',
                ]);

                foreach ($pembelianDetails as $detail) {
                    DB::table('dt_pembelian_bahan_baku')->insert($detail);
                }

                $pembelianIdCounter++;
            }

            // D. Every 5 days: General operational expense
            if ($jadwalIdCounter % 5 === 0) {
                $expenses = [
                    ['desc' => 'Token Listrik Kafe', 'amount' => 100000],
                    ['desc' => 'Gas LPG 3Kg (2 tabung)', 'amount' => 44000],
                    ['desc' => 'Tisue Meja & Sedotan Tambahan', 'amount' => 35000],
                    ['desc' => 'Sabun Cuci Piring & Spons', 'amount' => 25000],
                    ['desc' => 'Air Galon isi ulang (5 galon)', 'amount' => 30000],
                ];

                $expense = $expenses[array_rand($expenses)];

                DB::table('tr_pengeluaran_coffeeshop')->insert([
                    'ID_TR_PENGELUARAN' => $pengeluaranIdCounter,
                    'TGL_TR_PENGELUARAN' => $dateString,
                    'TOTAL_PENGELUARAN' => $expense['amount'],
                    'KET_PENGELUARAN' => $expense['desc'],
                ]);

                DB::table('dt_pengeluaran_coffeeshop')->insert([
                    'ID_TR_PENGELUARAN' => $pengeluaranIdCounter,
                    'LINK_NOTA_PENGELUARAN' => 'nota/pengeluaran_' . $pengeluaranIdCounter . '.jpg',
                    'SUBTOTAL_PENGELUARAN' => $expense['amount'],
                    'DESKRIPSI_PENGELUARAN' => $expense['desc'],
                ]);

                $pengeluaranIdCounter++;
            }
        }
    }
}
