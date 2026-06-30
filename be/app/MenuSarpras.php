<?php

namespace App;

enum MenuSarpras: string
{
    // Dashboard Sarpras
    case DASHBOARD_SARPRAS_READ = 'sarpras_dashboard_read';

    // Profil dan Fasilitas
    case SARPRAS_PROFILE_READ = 'sarpras_profile_read';
    case SARPRAS_FASILITAS_READ = 'sarpras_fasilitas_read';

    // Kategori Barang
    case SARPRAS_KATEGORI_READ = 'sarpras_kategori_read';
    case SARPRAS_KATEGORI_CREATE = 'sarpras_kategori_create';
    case SARPRAS_KATEGORI_UPDATE = 'sarpras_kategori_update';
    case SARPRAS_KATEGORI_DELETE = 'sarpras_kategori_delete';

    // COA
    case SARPRAS_COA_READ = 'sarpras_coa_read';
    case SARPRAS_COA_CREATE = 'sarpras_coa_create';
    case SARPRAS_COA_UPDATE = 'sarpras_coa_update';
    case SARPRAS_COA_DELETE = 'sarpras_coa_delete';

    // Ruangan
    case SARPRAS_RUANGAN_READ = 'sarpras_ruangan_read';
    case SARPRAS_RUANGAN_CREATE = 'sarpras_ruangan_create';
    case SARPRAS_RUANGAN_UPDATE = 'sarpras_ruangan_update';
    case SARPRAS_RUANGAN_DELETE = 'sarpras_ruangan_delete';

    // Inventaris
    case SARPRAS_INVENTARIS_READ = 'sarpras_inventaris_read';
    case SARPRAS_INVENTARIS_CREATE = 'sarpras_inventaris_create';
    case SARPRAS_INVENTARIS_UPDATE = 'sarpras_inventaris_update';
    case SARPRAS_INVENTARIS_DELETE = 'sarpras_inventaris_delete';

    // Pembelian Inventaris
    case SARPRAS_PEMBELIAN_READ = 'sarpras_pembelian_read';
    case SARPRAS_PEMBELIAN_CREATE = 'sarpras_pembelian_create';
    case SARPRAS_PEMBELIAN_UPDATE = 'sarpras_pembelian_update';
    case SARPRAS_PEMBELIAN_DELETE = 'sarpras_pembelian_delete';

    // Peminjaman Inventaris
    case SARPRAS_PEMINJAMAN_READ = 'sarpras_peminjaman_read';
    case SARPRAS_PEMINJAMAN_CREATE = 'sarpras_peminjaman_create';
    case SARPRAS_PEMINJAMAN_UPDATE = 'sarpras_peminjaman_update';
    case SARPRAS_PEMINJAMAN_DELETE = 'sarpras_peminjaman_delete';
    case SARPRAS_PEMINJAMAN_REVIEW = 'sarpras_peminjaman_review';
    case SARPRAS_PEMINJAMAN_KONFIRMASI = 'sarpras_peminjaman_konfirmasi';

    // Mutasi / Penempatan Inventaris
    case SARPRAS_MUTASI_READ = 'sarpras_mutasi_read';
    case SARPRAS_MUTASI_CREATE = 'sarpras_mutasi_create';
    case SARPRAS_MUTASI_UPDATE = 'sarpras_mutasi_update';
    case SARPRAS_MUTASI_DELETE = 'sarpras_mutasi_delete';

    // Laporan Kerusakan
    case SARPRAS_KERUSAKAN_READ = 'sarpras_kerusakan_read';
    case SARPRAS_KERUSAKAN_CREATE = 'sarpras_kerusakan_create';
    case SARPRAS_KERUSAKAN_UPDATE = 'sarpras_kerusakan_update';
    case SARPRAS_KERUSAKAN_DELETE = 'sarpras_kerusakan_delete';
    case SARPRAS_KERUSAKAN_KONFIRMASI = 'sarpras_kerusakan_konfirmasi';

    // Stock Opname
    case SARPRAS_STOCK_OPNAME_READ = 'sarpras_stock_opname_read';
    case SARPRAS_STOCK_OPNAME_CREATE = 'sarpras_stock_opname_create';
    case SARPRAS_STOCK_OPNAME_UPDATE = 'sarpras_stock_opname_update';
    case SARPRAS_STOCK_OPNAME_DELETE = 'sarpras_stock_opname_delete';

    // Penghapusan Aset
    case SARPRAS_PENGHAPUSAN_READ = 'sarpras_penghapusan_read';
    case SARPRAS_PENGHAPUSAN_CREATE = 'sarpras_penghapusan_create';
    case SARPRAS_PENGHAPUSAN_UPDATE = 'sarpras_penghapusan_update';
    case SARPRAS_PENGHAPUSAN_DELETE = 'sarpras_penghapusan_delete';

    // Penjualan Aset
    case SARPRAS_PENJUALAN_READ = 'sarpras_penjualan_read';
    case SARPRAS_PENJUALAN_CREATE = 'sarpras_penjualan_create';
    case SARPRAS_PENJUALAN_UPDATE = 'sarpras_penjualan_update';
    case SARPRAS_PENJUALAN_DELETE = 'sarpras_penjualan_delete';
    case SARPRAS_PENJUALAN_KONFIRMASI = 'sarpras_penjualan_konfirmasi';

    // Laporan
    case SARPRAS_LAPORAN_READ = 'sarpras_laporan_read';

    // Pengaturan Sarpras
    case SARPRAS_SETTING_READ = 'sarpras_setting_read';

    // User Sarpras
    case SARPRAS_USER_READ = 'sarpras_user_read';

    public function description(): string
    {
        return match ($this) {
            default => ucwords(str_replace('_', ' ', $this->value)),
        };
    }
}