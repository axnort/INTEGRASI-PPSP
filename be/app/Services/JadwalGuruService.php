<?php

namespace App\Services;

interface JadwalGuruService
{
    public function getJadwalGuru($nip_karyawan, $tanggal);
    public function getNearestTeachingSchedule($nipKaryawan, $tanggalMulai);
    public function generateRandomSchedule($tanggal);
    public function getAvailableJadwal($nipKaryawan, $exceptDate = null);
    public function getAvailableEvaluator($idTrJadwal);
    public function getJadwalById($idTrJadwal);
}