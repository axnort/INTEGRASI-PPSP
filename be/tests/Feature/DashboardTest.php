<?php

use App\Models\Karyawan;
use App\Models\JabatanStr;
use App\Models\SiMenu;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    // Setup basic lookup tables if needed or factories
});

test('dashboard summary: returns 401 when unauthorized', function () {
    $response = $this->getJson('/api/dashboard/summary');
    $response->assertStatus(401);
});

test('dashboard summary: returns global counts for users with validator permission', function () {
    // 1. Arrange: Create user, validator role, and validator menu
    $user = Karyawan::factory()->create(['nip_karyawan' => 'VAL-001']);
    
    $jabatan = JabatanStr::factory()->create();
    // we need to assign a menu like 'jurnal_guru_validate' to grant global access
    $menu = SiMenu::factory()->create([
        'nama_menu' => 'jurnal_guru_validate',
        'is_delete' => false
    ]);
    $jabatan->si_menu()->attach($menu->id_si_role_menu);

    $user->jabatanStr()->attach($jabatan->id_jabatan, [
        'tgl_mulai_jabatan' => now()->subDays(5)->format('Y-m-d'),
        'tgl_selesai_jabatan' => now()->addYear()->format('Y-m-d'),
        'no_sk_jabatan' => 'SK/VAL/001'
    ]);

    // Create another employee
    Karyawan::factory()->create(['nip_karyawan' => 'EMP-001']);
    Karyawan::factory()->create(['nip_karyawan' => 'EMP-002']);

    // Create journal entries for validation and for regular
    DB::table('TR_JURNAL_MENGAJAR')->insert([
        [
            'ID_JURNAL_MENGAJAR' => 1,
            'NIP_KARYAWAN' => 'EMP-001',
            'STATUS_JURNAL_MENGAJAR' => 'Menunggu',
            'TGL_PENYERAHAN' => '2026-05-20',
        ],
        [
            'ID_JURNAL_MENGAJAR' => 2,
            'NIP_KARYAWAN' => 'EMP-002',
            'STATUS_JURNAL_MENGAJAR' => 'Menunggu',
            'TGL_PENYERAHAN' => '2026-05-21',
        ],
    ]);

    // 2. Act
    $response = $this->actingAs($user)
        ->getJson('/api/dashboard/summary');

    // 3. Assert
    $response->assertStatus(200)
        ->assertJson([
            'status' => true,
            'data' => [
                'total_karyawan' => 3, // User + EMP-001 + EMP-002
                'pending_jurnal' => 2, // Both journals are global
            ]
        ]);
});

test('dashboard summary: returns personalized counts for regular teachers', function () {
    // 1. Arrange: Create teacher user
    $user = Karyawan::factory()->create(['nip_karyawan' => 'TEACH-001']);
    
    // No validator permission, but has a simple teacher role
    $jabatan = JabatanStr::factory()->create();
    $user->jabatanStr()->attach($jabatan->id_jabatan, [
        'tgl_mulai_jabatan' => now()->subDays(5)->format('Y-m-d'),
        'tgl_selesai_jabatan' => now()->addYear()->format('Y-m-d'),
        'no_sk_jabatan' => 'SK/TEACH/001'
    ]);

    // Create another employee
    Karyawan::factory()->create(['nip_karyawan' => 'TEACH-002']);

    // Create journals
    DB::table('TR_JURNAL_MENGAJAR')->insert([
        [
            'ID_JURNAL_MENGAJAR' => 10,
            'NIP_KARYAWAN' => 'TEACH-001', // belongs to user
            'STATUS_JURNAL_MENGAJAR' => 'Menunggu',
            'TGL_PENYERAHAN' => '2026-05-20',
        ],
        [
            'ID_JURNAL_MENGAJAR' => 11,
            'NIP_KARYAWAN' => 'TEACH-002', // belongs to someone else
            'STATUS_JURNAL_MENGAJAR' => 'Menunggu',
            'TGL_PENYERAHAN' => '2026-05-21',
        ],
    ]);

    // 2. Act
    $response = $this->actingAs($user)
        ->getJson('/api/dashboard/summary');

    // 3. Assert
    $response->assertStatus(200)
        ->assertJson([
            'status' => true,
            'data' => [
                'total_karyawan' => 2, // Total count is global
                'pending_jurnal' => 1, // Only TEACH-001's journal
            ]
        ]);
});
