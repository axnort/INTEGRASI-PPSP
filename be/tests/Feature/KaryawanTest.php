<?php

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use App\Models\Karyawan;
use App\Models\JabatanStr;

uses(RefreshDatabase::class);

it('can create karyawan with photo', function () {
    Storage::fake('public');

    // 🔥 user login
    $user = Karyawan::factory()->create();
    Sanctum::actingAs($user);

    $payload = [
        'id_unit' => 'U001',
        'nip_karyawan' => '12345678901234567890',
        'nama_karyawan' => 'Budi',
        'nama_lengkap_gelar' => 'Budi, S.Kom',
        'golongan_karyawan' => 'IIIA',
        'jabatan_fungsional' => 'Staff',
        'tgl_masuk' => '2020-01-01',
        'status_kepegawaian' => 'Tetap',
        'nik_karyawan' => '1234567890123456',
        'tempat_lahir_karyawan' => 'Jakarta',
        'gender_karyawan' => 'L',
        'tgl_lahir_karyawan' => '1990-01-01',
        'alamat_karyawan' => 'Jl. Testing',
        'no_hp_karyawan' => '081234567890',
        'email_karyawan' => 'budi@example.com',
        'password_karyawan' => 'Password123!',
        'pendidikan_terakhir_karyawan' => 'S1',
        'prodi_karyawan' => 'Informatika',
        'sertifikat_pendidik' => 'Ya',
        'foto_karyawan' => UploadedFile::fake()->image('foto.jpg'),
    ];

    $response = $this->postJson('/api/karyawan/create', $payload);

    $response->assertStatus(201)
        ->assertJson([
            'status' => true,
            'message' => 'Data karyawan berhasil disimpan',
        ]);

    $this->assertDatabaseHas('mst_karyawan', [
        'nip_karyawan' => '12345678901234567890',
        'email_karyawan' => 'budi@example.com',
    ]);

    Storage::disk('public')->assertExists(
        $response->json('data.link_foto_karyawan')
    );
});

it('can create karyawan without photo', function () {
    $user = Karyawan::factory()->create();
    Sanctum::actingAs($user);

    $payload = [
        'id_unit' => 'U001',
        'nip_karyawan' => '12345678901234567891',
        'nama_karyawan' => 'Siti',
        'tgl_masuk' => '2020-01-01',
        'status_kepegawaian' => 'Tetap',
        'nik_karyawan' => '1234567890123457',
        'tempat_lahir_karyawan' => 'Bandung',
        'gender_karyawan' => 'P',
        'tgl_lahir_karyawan' => '1992-01-01',
        'alamat_karyawan' => 'Jl. Testing',
        'no_hp_karyawan' => '081234567891',
        'email_karyawan' => 'siti@example.com',
        'password_karyawan' => 'Password123!',
    ];

    $response = $this->postJson('/api/karyawan/create', $payload);

    $response->assertStatus(201);

    $this->assertDatabaseHas('mst_karyawan', [
        'nip_karyawan' => '12345678901234567891',
    ]);
});

it('returns validation error when required field missing', function () {
    $user = Karyawan::factory()->create();
    Sanctum::actingAs($user);

    $response = $this->postJson('/api/karyawan/create', []);

    $response->assertStatus(422)
        ->assertJsonStructure([
            'status',
            'message',
            'errors',
        ]);
});

it('fails when not authenticated', function () {
    $response = $this->postJson('/api/karyawan/create', []);

    $response->assertStatus(401);
});

it('berhasil menghapus (unassign) jabatan dari karyawan melalui API', function () {
    // 0. Autentikasi: Buat user dan beri jabatan dengan akses 'assign_jabatan'
    $user = Karyawan::factory()->create();
    $jabatanUser = JabatanStr::factory()->create();
    $menu = \App\Models\SiMenu::factory()->create([
        'nama_menu' => 'assign_jabatan',
        'is_delete' => false
    ]);
    $jabatanUser->si_menu()->attach($menu->id_si_role_menu);
    $user->jabatanStr()->attach($jabatanUser->id_jabatan, [
        'tgl_mulai_jabatan' => now()->format('Y-m-d'),
        'tgl_selesai_jabatan' => now()->addYear()->format('Y-m-d'),
        'no_sk_jabatan' => 'SK/AUTH/001'
    ]);
    $this->actingAs($user);

    // 1. ARRANGE
    $karyawan = Karyawan::factory()->create(['nip_karyawan' => '19950101']);
    $jabatan = JabatanStr::factory()->create(['id_jabatan' => 101]);

    // Hubungkan dengan mengisi SEMUA kolom yang NOT NULL di pivot
    $karyawan->jabatanStr()->attach($jabatan->id_jabatan, [
        'no_sk_jabatan' => 'SK-HAPUS-001',
        'tgl_mulai_jabatan' => '2024-01-01',
        'tgl_selesai_jabatan' => '9999-12-31' // Tambahkan ini agar tidak melanggar NOT NULL constraint
    ]);

    $this->assertDatabaseHas('tr_jabatan', [
        'nip_karyawan' => '19950101',
        'id_jabatan' => 101
    ]);

    // 2. ACT
    $payload = [
        'nip_karyawan' => '19950101',
        'id_jabatan' => [101]
    ];

    $response = $this->deleteJson('/api/karyawan/unassign-jabatan', $payload);

    // 3. ASSERT
    $response->assertStatus(200)
        ->assertJson([
            'status' => true,
            'message' => 'Jabatan berhasil di-unassign'
        ]);

    $this->assertDatabaseMissing('tr_jabatan', [
        'nip_karyawan' => '19950101',
        'id_jabatan' => 101
    ]);
});

it('gagal unassign jika id_jabatan tidak valid atau tidak dikirim', function () {
    // Tetap butuh login dan permission agar tidak kena 401/403
    $user = Karyawan::factory()->create();
    $jabatanUser = JabatanStr::factory()->create();
    $menu = \App\Models\SiMenu::factory()->create([
        'nama_menu' => 'assign_jabatan',
        'is_delete' => false
    ]);
    $jabatanUser->si_menu()->attach($menu->id_si_role_menu);
    $user->jabatanStr()->attach($jabatanUser->id_jabatan, [
        'tgl_mulai_jabatan' => now()->format('Y-m-d'),
        'tgl_selesai_jabatan' => now()->addYear()->format('Y-m-d'),
        'no_sk_jabatan' => 'SK/AUTH/001'
    ]);
    $this->actingAs($user);

    $karyawan = Karyawan::factory()->create(['nip_karyawan' => '19950101']);

    $response = $this->deleteJson('/api/karyawan/unassign-jabatan', [
        'nip_karyawan' => '19950101'
    ]);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['id_jabatan']);
});
