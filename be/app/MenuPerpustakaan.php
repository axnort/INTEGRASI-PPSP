<?php

namespace App;

enum MenuPerpustakaan: string
{
    // Perpustakaan
    case DASHBOARD_PERPUSTAKAAN_READ = 'dashboard_perpustakaan_read';
    case PRESENSI_PEMUSTAKA_MANAGE = 'presensi_pemustaka_manage';
    case PEMINJAMAN_MANAGE = 'peminjaman_manage';
    case PENGEMBALIAN_MANAGE = 'pengembalian_manage';
    case BUKU_MANAGE = 'buku_manage';
    case REPOSITORY_PKL_MANAGE = 'repository_pkl_manage';
    case KATEGORI_BUKU_MANAGE = 'kategori_buku_manage';
    case PEMUSNAHAN_BUKU_MANAGE = 'pemusnahan_buku_manage';
    case BOOKING_BUKU_MANAGE = 'booking_buku_manage';

    public function description(): string
    {
        return match ($this) {
            default => ucwords(str_replace('_', ' ', $this->value)),
        };
    }
}