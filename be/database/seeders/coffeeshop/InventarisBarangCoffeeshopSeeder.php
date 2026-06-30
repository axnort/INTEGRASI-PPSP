<?php

namespace Database\Seeders\coffeeshop;

use App\Models\InventarisBarangCoffeeshop;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class InventarisBarangCoffeeshopSeeder extends Seeder
{
    public const DEFAULT_INVENTARIS = [
        [
            'ID_INVENTARIS_COFFEESHOP' => 1,
            'NAMA_BARANG_COFFEESHOP' => 'Mesin Espresso La Marzocco Linea Classic 2-Group',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-15',
            'HARGA_BARANG_COFFEESHOP' => 125000000,
            'JML_BARANG_COFFEESHOP' => 1,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 2,
            'NAMA_BARANG_COFFEESHOP' => 'Grinder Kopi Mazzer Super Jolly',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-15',
            'HARGA_BARANG_COFFEESHOP' => 15000000,
            'JML_BARANG_COFFEESHOP' => 2,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 3,
            'NAMA_BARANG_COFFEESHOP' => 'Kulkas Showcase Polytron',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-20',
            'HARGA_BARANG_COFFEESHOP' => 4500000,
            'JML_BARANG_COFFEESHOP' => 1,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 4,
            'NAMA_BARANG_COFFEESHOP' => 'Mesin Ice Maker Fomac',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-02-10',
            'HARGA_BARANG_COFFEESHOP' => 12000000,
            'JML_BARANG_COFFEESHOP' => 1,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 5,
            'NAMA_BARANG_COFFEESHOP' => 'Blender Blendtec Connoisseur 825',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-02-15',
            'HARGA_BARANG_COFFEESHOP' => 18500000,
            'JML_BARANG_COFFEESHOP' => 1,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 6,
            'NAMA_BARANG_COFFEESHOP' => 'Timbangan Kopi Digital Acaia Pearl',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-15',
            'HARGA_BARANG_COFFEESHOP' => 3200000,
            'JML_BARANG_COFFEESHOP' => 2,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 7,
            'NAMA_BARANG_COFFEESHOP' => 'Milk Pitcher Stainless Steel 600ml',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-15',
            'HARGA_BARANG_COFFEESHOP' => 250000,
            'JML_BARANG_COFFEESHOP' => 4,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 8,
            'NAMA_BARANG_COFFEESHOP' => 'Coffee Tamper 58mm',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-15',
            'HARGA_BARANG_COFFEESHOP' => 450000,
            'JML_BARANG_COFFEESHOP' => 2,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 9,
            'NAMA_BARANG_COFFEESHOP' => 'Cangkir Cappuccino + Saucer (Ceramic)',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-20',
            'HARGA_BARANG_COFFEESHOP' => 45000,
            'JML_BARANG_COFFEESHOP' => 24,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 10,
            'NAMA_BARANG_COFFEESHOP' => 'Gelas Kaca Highball 350ml',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-20',
            'HARGA_BARANG_COFFEESHOP' => 25000,
            'JML_BARANG_COFFEESHOP' => 36,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 11,
            'NAMA_BARANG_COFFEESHOP' => 'Meja Kayu Cafe (Minimalis)',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-10',
            'HARGA_BARANG_COFFEESHOP' => 850000,
            'JML_BARANG_COFFEESHOP' => 10,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
        [
            'ID_INVENTARIS_COFFEESHOP' => 12,
            'NAMA_BARANG_COFFEESHOP' => 'Kursi Kayu Cafe',
            'TGL_BELI_BARANG_COFFEESHOP' => '2025-01-10',
            'HARGA_BARANG_COFFEESHOP' => 350000,
            'JML_BARANG_COFFEESHOP' => 30,
            'STATUS_BARANG_COFFEESHOP' => 'Bagus',
        ],
    ];

    public function run(): void
    {
        if (! Schema::hasTable('INVENTARIS_BARANG_COFFEESHOP') && ! Schema::hasTable('inventaris_barang_coffeeshop')) {
            $this->command?->warn('Tabel inventaris_barang_coffeeshop tidak ditemukan. Seeder dilewati.');
            return;
        }

        foreach (self::DEFAULT_INVENTARIS as $data) {
            InventarisBarangCoffeeshop::query()->updateOrCreate(
                ['ID_INVENTARIS_COFFEESHOP' => $data['ID_INVENTARIS_COFFEESHOP']],
                [
                    'NAMA_BARANG_COFFEESHOP' => $data['NAMA_BARANG_COFFEESHOP'],
                    'TGL_BELI_BARANG_COFFEESHOP' => $data['TGL_BELI_BARANG_COFFEESHOP'],
                    'HARGA_BARANG_COFFEESHOP' => $data['HARGA_BARANG_COFFEESHOP'],
                    'JML_BARANG_COFFEESHOP' => $data['JML_BARANG_COFFEESHOP'],
                    'STATUS_BARANG_COFFEESHOP' => $data['STATUS_BARANG_COFFEESHOP'],
                ]
            );
        }
    }
}
