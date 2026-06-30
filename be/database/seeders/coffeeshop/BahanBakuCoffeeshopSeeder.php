<?php

namespace Database\Seeders\coffeeshop;

use App\Models\MstBahanBaku;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class BahanBakuCoffeeshopSeeder extends Seeder
{
    public const DEFAULT_BAHAN_BAKU = [
        [
            'ID_BAHAN_BAKU' => 1,
            'NAMA_BAHAN' => 'Biji Kopi Espresso (Arabica Blend)',
            'KUANTITI_STOK_BAHAN' => 15.5,
            'HARGA_BELI' => 120000,
            'SATUAN_BAHAN_BAKU' => 'gram',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 2,
            'NAMA_BAHAN' => 'Biji Kopi Robusta Premium',
            'KUANTITI_STOK_BAHAN' => 10.0,
            'HARGA_BELI' => 85000,
            'SATUAN_BAHAN_BAKU' => 'gram',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 3,
            'NAMA_BAHAN' => 'Susu Segar (Fresh Milk)',
            'KUANTITI_STOK_BAHAN' => 45.0,
            'HARGA_BELI' => 18000,
            'SATUAN_BAHAN_BAKU' => 'ml',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 4,
            'NAMA_BAHAN' => 'Susu Oat (Oat Milk)',
            'KUANTITI_STOK_BAHAN' => 20.0,
            'HARGA_BELI' => 38000,
            'SATUAN_BAHAN_BAKU' => 'ml',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 5,
            'NAMA_BAHAN' => 'Sirup Karamel',
            'KUANTITI_STOK_BAHAN' => 12.0,
            'HARGA_BELI' => 75000,
            'SATUAN_BAHAN_BAKU' => 'botol',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 6,
            'NAMA_BAHAN' => 'Sirup Vanilla',
            'KUANTITI_STOK_BAHAN' => 10.0,
            'HARGA_BELI' => 75000,
            'SATUAN_BAHAN_BAKU' => 'botol',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 7,
            'NAMA_BAHAN' => 'Bubuk Cokelat Premium',
            'KUANTITI_STOK_BAHAN' => 8.0,
            'HARGA_BELI' => 95000,
            'SATUAN_BAHAN_BAKU' => 'gram',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 8,
            'NAMA_BAHAN' => 'Bubuk Matcha Premium',
            'KUANTITI_STOK_BAHAN' => 5.0,
            'HARGA_BELI' => 150000,
            'SATUAN_BAHAN_BAKU' => 'gram',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 9,
            'NAMA_BAHAN' => 'Gula Aren Cair',
            'KUANTITI_STOK_BAHAN' => 25.0,
            'HARGA_BELI' => 22000,
            'SATUAN_BAHAN_BAKU' => 'ml',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 10,
            'NAMA_BAHAN' => 'Cup Plastik + Lid (16oz)',
            'KUANTITI_STOK_BAHAN' => 500,
            'HARGA_BELI' => 800,
            'SATUAN_BAHAN_BAKU' => 'pcs',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 11,
            'NAMA_BAHAN' => 'Sedotan Kertas Kopi',
            'KUANTITI_STOK_BAHAN' => 600,
            'HARGA_BELI' => 150,
            'SATUAN_BAHAN_BAKU' => 'pcs',
            'IS_DELETE' => false
        ],
        [
            'ID_BAHAN_BAKU' => 12,
            'NAMA_BAHAN' => 'Teh Melati (Jasmine Tea)',
            'KUANTITI_STOK_BAHAN' => 3.0,
            'HARGA_BELI' => 45000,
            'SATUAN_BAHAN_BAKU' => 'gram',
            'IS_DELETE' => false
        ],
    ];

    public function run(): void
    {
        if (! Schema::hasTable('MST_BAHAN_BAKU') && ! Schema::hasTable('mst_bahan_baku')) {
            $this->command?->warn('Tabel mst_bahan_baku tidak ditemukan. Seeder dilewati.');
            return;
        }

        foreach (self::DEFAULT_BAHAN_BAKU as $data) {
            MstBahanBaku::query()->updateOrCreate(
                ['ID_BAHAN_BAKU' => $data['ID_BAHAN_BAKU']],
                [
                    'NAMA_BAHAN' => $data['NAMA_BAHAN'],
                    'KUANTITI_STOK_BAHAN' => $data['KUANTITI_STOK_BAHAN'],
                    'HARGA_BELI' => $data['HARGA_BELI'],
                    'SATUAN_BAHAN_BAKU' => $data['SATUAN_BAHAN_BAKU'],
                    'IS_DELETE' => $data['IS_DELETE'],
                ]
            );
        }
    }
}
