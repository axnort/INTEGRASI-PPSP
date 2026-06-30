<?php

use App\Models\Karyawan;
use App\Models\JabatanStr;
use App\Models\SiMenu;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;

uses(RefreshDatabase::class);

beforeEach(function () {
    Route::get('/test-access/{menuName}', function ($menuName) {
        return response()->json(['message' => 'Access Granted']);
    })->middleware(\App\Http\Middleware\AccessControlMiddleware::class.':Dashboard');
});

test('unauthorized jika user belum login', function () {
    $response = $this->getJson('/test-access/Dashboard');

    $response->assertStatus(401)
        ->assertJsonPath('message', 'Unauthorized');
});

test('forbidden jika user tidak punya jabatan apapun', function () {
    $user = Karyawan::factory()->create();

    $response = $this->actingAs($user)
        ->getJson('/test-access/Dashboard');

    // Karena jabatan kosong, $user->jabatanStr->pluck('id_jabatan') akan kosong
    $response->assertStatus(403);
});

test('berhasil akses jika salah satu dari banyak jabatan memiliki menu tersebut', function () {
    $user = Karyawan::factory()->create();

    $jabatanTanpaAkses = JabatanStr::factory()->create();
    $jabatanPunyaAkses = JabatanStr::factory()->create();

    $menuDashboard = SiMenu::factory()->create([
        'nama_menu' => 'Dashboard',
        'is_delete' => false
    ]);

    $jabatanPunyaAkses->si_menu()->attach($menuDashboard->id_si_role_menu);

    // Tambahkan tgl_selesai_jabatan agar tidak melanggar NOT NULL constraint
    $pivotData = [
        'tgl_mulai_jabatan'   => now()->format('Y-m-d'),
        'tgl_selesai_jabatan' => now()->addYear()->format('Y-m-d'),
        'no_sk_jabatan'       => 'SK/TEST/001'
    ];

    // Sinkronisasi User dengan Jabatan menggunakan data pivot yang lengkap
    $user->jabatanStr()->attach([
        $jabatanTanpaAkses->id_jabatan => $pivotData,
        $jabatanPunyaAkses->id_jabatan => $pivotData,
    ]);

    $response = $this->actingAs($user)
        ->getJson('/test-access/Dashboard');

    $response->assertStatus(200)
        ->assertJsonPath('message', 'Access Granted');
});

test('gagal akses jika menu sudah di-soft-delete (is_delete = true)', function () {
    $user = Karyawan::factory()->create();
    $jabatan = JabatanStr::factory()->create();
    $menu = SiMenu::factory()->create([
        'nama_menu' => 'Dashboard',
        'is_delete' => true
    ]);

    $jabatan->si_menu()->attach($menu->id_si_role_menu);

    // Pasang jabatan ke user dengan data pivot wajib
    $user->jabatanStr()->attach($jabatan->id_jabatan, [
        'tgl_mulai_jabatan' => now()->format('Y-m-d'),
        'tgl_selesai_jabatan' => now()->addYear()->format('Y-m-d'),
        'no_sk_jabatan' => 'SK/DELETE/001'
    ]);

    $response = $this->actingAs($user)
        ->getJson('/test-access/Dashboard');

    $response->assertStatus(403);
});
