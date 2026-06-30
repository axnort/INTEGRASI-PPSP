<?php

use App\Http\Resources\TrIjinCutiResource;
use App\Models\TrIjinCuti;
use Illuminate\Http\Request;

it('membaca status penolakan beserta catatan dari kolom status', function () {
    $ijin = new TrIjinCuti([
        'KETERANGAN_IJIN_CUTI' => 'Menunggu Review##Guru#Sakit',
        'STATUS_IJIN_CUTI' => 'Ditolak#Bukti izin belum lengkap',
    ]);

    expect($ijin->status_ijin)->toBe('Ditolak#Bukti izin belum lengkap')
        ->and($ijin->jenis_ijin)->toBe('Guru')
        ->and($ijin->keterangan_ijin_cuti)->toBe('Sakit');

    $response = (new TrIjinCutiResource($ijin))->toArray(Request::create('/'));

    expect($response['status_ijin'])->toBe('Ditolak')
        ->and($response['pesan_penolakan'])->toBe('Bukti izin belum lengkap');
});

it('tetap membaca status dari format data lama', function () {
    $ijin = new TrIjinCuti([
        'KETERANGAN_IJIN_CUTI' => 'Ditolak#Bukti izin belum lengkap#Karyawan#Keperluan keluarga',
        'STATUS_IJIN_CUTI' => null,
    ]);

    expect($ijin->status_ijin)->toBe('Ditolak#Bukti izin belum lengkap')
        ->and($ijin->jenis_ijin)->toBe('Karyawan')
        ->and($ijin->keterangan_ijin_cuti)->toBe('Keperluan keluarga');
});
