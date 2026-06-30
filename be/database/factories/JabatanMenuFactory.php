<?php

namespace Database\Factories;

use App\Models\JabatanMenu;
use App\Models\JabatanStr;
use App\Models\SiMenu;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<JabatanMenu>
 */
class JabatanMenuFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'id_jabatan'      => JabatanStr::factory(),
            'id_si_role_menu' => SiMenu::factory(),
        ];
    }
}
