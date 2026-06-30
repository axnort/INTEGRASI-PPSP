<?php

namespace App\Services;

use App\Models\MstPkg;

class PkgService
{
    /**
     * Mengkonversi nilai PKG (huruf atau angka) ke skala 0-100 universal.
     */
    public function convertScore($nilai): float
    {
        $nilaiStr = strtoupper(trim((string)$nilai));

        $map = [
            'A' => 90,
            'B' => 80,
            'C' => 70,
            'D' => 60,
            'E' => 50,
        ];

        if (array_key_exists($nilaiStr, $map)) {
            return $map[$nilaiStr];
        }

        if (is_numeric($nilaiStr)) {
            return (float) $nilaiStr;
        }

        return 0; // Default 0 jika invalid
    }

    /**
     * Menghitung nilai akhir menggunakan Weighted Average.
     */
    public function calculateWeightedAverage(array $detailArr): ?float
    {
        if (empty($detailArr)) {
            return null;
        }

        $sumWeightedScore = 0;
        $sumWeights = 0;

        foreach ($detailArr as $d) {
            $mst = MstPkg::find($d['id_mst_pkg']);
            if (!$mst) continue;

            $bobot = (float) $mst->bobot_kompetensi_pkg;
            $skor  = $this->convertScore($d['nilai_kompetensi_pkg']);

            $sumWeightedScore += ($skor * $bobot);
            $sumWeights += $bobot;
        }

        if ($sumWeights == 0) {
            // Fallback ke simple average jika bobot semua 0 atau tidak ditemukan
            $sumSimple = 0;
            $count = count($detailArr);
            foreach ($detailArr as $d) {
                $sumSimple += $this->convertScore($d['nilai_kompetensi_pkg']);
            }
            return $count > 0 ? $sumSimple / $count : null;
        }

        return $sumWeightedScore / $sumWeights;
    }
}
