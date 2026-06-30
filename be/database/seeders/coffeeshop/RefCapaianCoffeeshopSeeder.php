<?php

namespace Database\Seeders\coffeeshop;

use App\Models\RefCapaianCoffeeshop;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class RefCapaianCoffeeshopSeeder extends Seeder
{
    public const DEFAULT_REFERENCES = [
        1 => 'Belum Kompeten',
        2 => 'Cukup Kompeten',
        3 => 'Kompeten',
        4 => 'Sangat Kompeten',
    ];

    public function run(): void
    {
        if (! Schema::hasTable('REF_CAPAIAN_COFFEESHOP')
            && ! Schema::hasTable('ref_capaian_coffeeshop')) {
            $this->command?->warn('Tabel referensi capaian coffeeshop tidak ditemukan. Seeder dilewati.');
            return;
        }

        foreach (self::DEFAULT_REFERENCES as $referenceId => $label) {
            RefCapaianCoffeeshop::query()->updateOrCreate(
                ['ID_CAPAIAN_KINERJA' => $referenceId],
                ['KET_CAPAIAN_KINERJA' => $label],
            );
        }

        RefCapaianCoffeeshop::query()
            ->whereNotIn('ID_CAPAIAN_KINERJA', array_keys(self::DEFAULT_REFERENCES))
            ->delete();
    }
}
