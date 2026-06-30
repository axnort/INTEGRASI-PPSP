<?php

namespace App;

enum MenuCoffeeshop: string
{
    // Dashboard & Roles
    case DASHBOARD_COFFEESHOP_READ = 'dashboard_coffeeshop_read';
    case ROLE_COFFEESHOP_MANAGE = 'role_coffeeshop_manage';

    // Jadwal & Presensi
    case JADWAL_COFFEESHOP_MANAGE = 'jadwal_coffeeshop_manage';
    case JADWAL_COFFEESHOP_READ = 'jadwal_coffeeshop_read';
    case PRESENSI_COFFEESHOP_MANAGE = 'presensi_coffeeshop_manage';
    case PRESENSI_COFFEESHOP_LIST = 'presensi_coffeeshop_list';

    // Produk & Inventaris
    case INVENTARIS_COFFEESHOP_MANAGE = 'inventaris_coffeeshop_manage';
    case BAHAN_BAKU_COFFEESHOP_MANAGE = 'bahan_baku_coffeeshop_manage';
    case MENU_COFFEESHOP_MANAGE = 'menu_coffeeshop_manage';
    case RESEP_COFFEESHOP_MANAGE = 'resep_coffeeshop_manage';
    case STOK_MENU_COFFEESHOP_MANAGE = 'stok_menu_coffeeshop_manage';
    case PROMO_COFFEESHOP_MANAGE = 'promo_coffeeshop_manage';

    // Transaksi & Laporan
    case PEMBELIAN_BAHAN_BAKU_READ = 'pembelian_bahan_baku_read';
    case PENGELUARAN_COFFEESHOP_READ = 'pengeluaran_coffeeshop_read';
    case NILAI_KINERJA_COFFEESHOP_MANAGE = 'nilai_kinerja_coffeeshop_manage';
    case NILAI_KINERJA_COFFEESHOP_READ = 'nilai_kinerja_coffeeshop_read';
    case LAPORAN_COFFEESHOP_READ = 'laporan_coffeeshop_read';

    public function description(): string
    {
        return match($this) {
            default => ucwords(str_replace('_', ' ', $this->value)),
        };
    }
}
