<?php

namespace Database\Seeders\coffeeshop;

use App\Models\MenuCoffeeshop;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class MenuCoffeeshopSeeder extends Seeder
{
    public const DEFAULT_MENU = [
        // MAKANAN
        [
            'ID_MENU_COFFEESHOP' => 1,
            'NAMA_MENU_COFFEESHOP' => "Nasi Goreng BOP'S",
            'HARGA_JUAL_MENU' => 25000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/a2/a1/aa/a2a1aa02d183d6151427a97a99a15511.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 2,
            'NAMA_MENU_COFFEESHOP' => 'Nasi Goreng',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/ac/3f/89/ac3f896fa3d9b696abf05f8b435140ed.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 3,
            'NAMA_MENU_COFFEESHOP' => "Kwetiau BOP'S",
            'HARGA_JUAL_MENU' => 23000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/16/6d/be/166dbecec33a1cab4e1b5db464add495.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 4,
            'NAMA_MENU_COFFEESHOP' => 'Kwetiau',
            'HARGA_JUAL_MENU' => 17000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/f6/1d/78/f61d78bc8df44c2ae0dab29e686240bb.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 5,
            'NAMA_MENU_COFFEESHOP' => "Mie Goreng Jawa BOP'S",
            'HARGA_JUAL_MENU' => 22000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/d0/6b/f4/d06bf4a6fc628d3b22a35f538d41a099.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 6,
            'NAMA_MENU_COFFEESHOP' => 'Mie Goreng Jawa',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/66/54/bd/6654bd8f16f571423e3dbdd105bae872.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 7,
            'NAMA_MENU_COFFEESHOP' => 'Nasi Ayam Geprek',
            'HARGA_JUAL_MENU' => 16000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/ca/22/19/ca221930d8bd45c7e7b5e815552f7033.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 8,
            'NAMA_MENU_COFFEESHOP' => 'Nasi Putih',
            'HARGA_JUAL_MENU' => 5000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/6e/ff/db/6effdb4016deb806f3644f22510cad1d.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 9,
            'NAMA_MENU_COFFEESHOP' => 'Croffle (Isi 2)',
            'HARGA_JUAL_MENU' => 13000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/8f/11/93/8f1193f0e5bd525084ab1e4de1b0c5e0.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 10,
            'NAMA_MENU_COFFEESHOP' => 'Risol Mayo (Isi 3)',
            'HARGA_JUAL_MENU' => 0,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/9f/2a/8c/9f2a8c5c3d1dba3d8ae624d1c4ce0103.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 11,
            'NAMA_MENU_COFFEESHOP' => 'Dimsum (Isi 3)',
            'HARGA_JUAL_MENU' => 14000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/cc/93/79/cc9379e2e128a90a47f9754bae786fcf.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 12,
            'NAMA_MENU_COFFEESHOP' => 'Mix Platter',
            'HARGA_JUAL_MENU' => 18000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/54/d8/d3/54d8d3373c734e7b16ededf14f2f6f80.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 13,
            'NAMA_MENU_COFFEESHOP' => 'Onion Ring',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/64/1f/e3/641fe39f462c4cc035a3fd9a908ff3f2.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 14,
            'NAMA_MENU_COFFEESHOP' => 'French Fries Bolognaise',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Makanan',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/63/ca/c4/63cac4a1c2ba62a7db43c4cfc85ecbbb.jpg',
            'IS_DELETE' => false
        ],

        // MINUMAN (COFFEE)
        [
            'ID_MENU_COFFEESHOP' => 15,
            'NAMA_MENU_COFFEESHOP' => 'Espresso',
            'HARGA_JUAL_MENU' => 12000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/d6/f2/e9/d6f2e9113aa8f9aef8b59a8e28bd7255.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 16,
            'NAMA_MENU_COFFEESHOP' => 'Americano',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/4a/d7/b7/4ad7b70efacd8390944568f16d1a3096.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 17,
            'NAMA_MENU_COFFEESHOP' => 'Cappuccino',
            'HARGA_JUAL_MENU' => 20000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/33/44/2e/33442e58a74503c7cef4fc437a4ebc8e.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 18,
            'NAMA_MENU_COFFEESHOP' => 'Flavor (Hazelnut/Caramel)',
            'HARGA_JUAL_MENU' => 5000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/11/64/c6/1164c634637104bacd00dca9cb8be163.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 19,
            'NAMA_MENU_COFFEESHOP' => 'Kopi Cocopandan',
            'HARGA_JUAL_MENU' => 25000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/0a/34/4c/0a344cfabbe54777fb3b1ff22405507c.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 20,
            'NAMA_MENU_COFFEESHOP' => 'Hot/Ice Tea',
            'HARGA_JUAL_MENU' => 8000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/52/9f/0b/529f0b06ca76001813bf75b0df0f2048.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 21,
            'NAMA_MENU_COFFEESHOP' => 'Air Mineral',
            'HARGA_JUAL_MENU' => 5000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/5b/86/c9/5b86c9d0fa2d303b6a107308e32c02d8.jpg',
            'IS_DELETE' => false
        ],

        // MINUMAN (MILK BASED)
        [
            'ID_MENU_COFFEESHOP' => 22,
            'NAMA_MENU_COFFEESHOP' => 'Taro Milk',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/31/b3/f5/31b3f573976933ea6a78a16fd007c380.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 23,
            'NAMA_MENU_COFFEESHOP' => 'Matcha Green Tea Milk',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/45/9a/fb/459afbc3f9000c8001ab06e67549b924.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 24,
            'NAMA_MENU_COFFEESHOP' => 'Cocoa Signature Milk',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/0a/34/4c/0a344cfabbe54777fb3b1ff22405507c.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 25,
            'NAMA_MENU_COFFEESHOP' => 'Red Velvet Milk',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/d8/2c/32/d82c328fa1b11a5501e83600d8830194.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 26,
            'NAMA_MENU_COFFEESHOP' => 'Choco Banana Milk',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/1200x/4f/cc/d7/4fccd7c2caa47c39c9d4e7a02bbb9a50.jpg',
            'IS_DELETE' => false
        ],
        [
            'ID_MENU_COFFEESHOP' => 27,
            'NAMA_MENU_COFFEESHOP' => 'Klepon',
            'HARGA_JUAL_MENU' => 15000,
            'HARGA_POKOK_MENU' => 0,
            'KATEGORI_MENU' => 'Minuman',
            'LINK_FOTO_MENU' => 'https://i.pinimg.com/736x/e0/97/a1/e097a1ef0fb4886a1894eb9fe73416d8.jpg',
            'IS_DELETE' => false
        ],
    ];

    public function run(): void
    {
        if (! Schema::hasTable('MENU_COFFEESHOP') && ! Schema::hasTable('menu_coffeeshop')) {
            $this->command?->warn('Tabel menu_coffeeshop tidak ditemukan. Seeder dilewati.');
            return;
        }

        foreach (self::DEFAULT_MENU as $data) {
            MenuCoffeeshop::query()->updateOrCreate(
                ['ID_MENU_COFFEESHOP' => $data['ID_MENU_COFFEESHOP']],
                [
                    'NAMA_MENU_COFFEESHOP' => $data['NAMA_MENU_COFFEESHOP'],
                    'HARGA_JUAL_MENU' => $data['HARGA_JUAL_MENU'],
                    'HARGA_POKOK_MENU' => $data['HARGA_POKOK_MENU'],
                    'KATEGORI_MENU' => $data['KATEGORI_MENU'],
                    'LINK_FOTO_MENU' => $data['LINK_FOTO_MENU'],
                    'IS_DELETE' => $data['IS_DELETE'],
                ]
            );
        }

    }
}
