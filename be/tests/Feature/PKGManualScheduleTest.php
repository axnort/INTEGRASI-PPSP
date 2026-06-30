<?php

use App\Models\Karyawan;
use App\Models\TrPkg;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->user = Karyawan::factory()->create();
    $this->actingAs($this->user);
});

test('createManualSchedule: berhasil membuat 2 record PKG dengan status Dijadwalkan', function () {
    $guru = Karyawan::factory()->create();
    $penilai1 = Karyawan::factory()->create();
    $penilai2 = Karyawan::factory()->create();

    $payload = [
        'nip_guru_dinilai' => $guru->nip_karyawan,
        'nip_penilai_1' => $penilai1->nip_karyawan,
        'nip_penilai_2' => $penilai2->nip_karyawan,
        'tgl_tr_pkg' => '2026-06-03',
    ];

    $response = $this->postJson('/api/pkg/create-manual-schedule', $payload);

    $response->assertStatus(201)
        ->assertJsonPath('status', true)
        ->assertJsonPath('data.nip_guru_dinilai', $guru->nip_karyawan);

    $this->assertDatabaseHas('tr_pkg', [
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilai1->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-03',
    ]);

    $this->assertDatabaseHas('tr_pkg', [
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilai2->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-03',
    ]);
});

test('createManualSchedule: gagal validasi jika penilai sama dengan guru yang dinilai', function () {
    $guru = Karyawan::factory()->create();
    $penilai2 = Karyawan::factory()->create();

    $payload = [
        'nip_guru_dinilai' => $guru->nip_karyawan,
        'nip_penilai_1' => $guru->nip_karyawan, // sama dengan guru dinilai
        'nip_penilai_2' => $penilai2->nip_karyawan,
    ];

    $response = $this->postJson('/api/pkg/create-manual-schedule', $payload);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['nip_penilai_1']);
});

test('createManualSchedule: gagal validasi jika penilai 1 sama dengan penilai 2', function () {
    $guru = Karyawan::factory()->create();
    $penilai1 = Karyawan::factory()->create();

    $payload = [
        'nip_guru_dinilai' => $guru->nip_karyawan,
        'nip_penilai_1' => $penilai1->nip_karyawan,
        'nip_penilai_2' => $penilai1->nip_karyawan, // sama dengan penilai 1
    ];

    $response = $this->postJson('/api/pkg/create-manual-schedule', $payload);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['nip_penilai_2']);
});

test('updateSingleSchedule: berhasil memperbarui penilai pada status Dijadwalkan', function () {
    $guru = Karyawan::factory()->create();
    $penilaiOld = Karyawan::factory()->create();
    $penilaiNew = Karyawan::factory()->create();

    $pkg = TrPkg::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilaiOld->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-03',
    ]);

    $payload = [
        'nip_penilai' => $penilaiNew->nip_karyawan,
    ];

    $response = $this->putJson("/api/pkg/update-single-schedule/{$pkg->id_tr_pkg}", $payload);

    $response->assertStatus(200)
        ->assertJsonPath('status', true);

    $this->assertDatabaseHas('tr_pkg', [
        'id_tr_pkg' => $pkg->id_tr_pkg,
        'nip_evaluator_pkg' => $penilaiNew->nip_karyawan,
    ]);
});

test('updateSingleSchedule: gagal jika status bukan Dijadwalkan', function () {
    $guru = Karyawan::factory()->create();
    $penilaiOld = Karyawan::factory()->create();
    $penilaiNew = Karyawan::factory()->create();

    $pkg = TrPkg::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilaiOld->nip_karyawan,
        'status_tr_pkg' => 'submitted', // bukan Dijadwalkan
        'tgl_tr_pkg' => '2026-06-03',
    ]);

    $payload = [
        'nip_penilai' => $penilaiNew->nip_karyawan,
    ];

    $response = $this->putJson("/api/pkg/update-single-schedule/{$pkg->id_tr_pkg}", $payload);

    $response->assertStatus(400)
        ->assertJsonPath('status', false)
        ->assertJsonPath('message', 'Hanya jadwal dengan status Dijadwalkan yang boleh diupdate');
});

test('updateSingleSchedule: gagal jika penilai baru sama dengan guru yang dinilai', function () {
    $guru = Karyawan::factory()->create();
    $penilaiOld = Karyawan::factory()->create();

    $pkg = TrPkg::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilaiOld->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-03',
    ]);

    $payload = [
        'nip_penilai' => $guru->nip_karyawan, // sama dengan guru dinilai
    ];

    $response = $this->putJson("/api/pkg/update-single-schedule/{$pkg->id_tr_pkg}", $payload);

    $response->assertStatus(400)
        ->assertJsonPath('status', false)
        ->assertJsonPath('message', 'Guru tidak boleh menilai dirinya sendiri');
});

test('updateSingleSchedule: gagal jika penilai baru sama dengan evaluator lain dari guru tsb pada tgl yang sama', function () {
    $guru = Karyawan::factory()->create();
    $penilai1 = Karyawan::factory()->create();
    $penilai2 = Karyawan::factory()->create();

    $pkg1 = TrPkg::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilai1->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-03',
    ]);

    $pkg2 = TrPkg::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilai2->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-03',
    ]);

    $payload = [
        'nip_penilai' => $penilai1->nip_karyawan, // mencoba mengupdate pkg2 menjadi penilai1 juga
    ];

    $response = $this->putJson("/api/pkg/update-single-schedule/{$pkg2->id_tr_pkg}", $payload);

    $response->assertStatus(400)
        ->assertJsonPath('status', false)
        ->assertJsonPath('message', 'Evaluator 1 dan Evaluator 2 harus berbeda');
});

test('updateSingleSchedule: berhasil memperbarui penilai dan tanggal sekaligus', function () {
    $guru = Karyawan::factory()->create();
    $penilaiOld = Karyawan::factory()->create();
    $penilaiNew = Karyawan::factory()->create();

    $pkg = TrPkg::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilaiOld->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-03',
    ]);

    $payload = [
        'nip_penilai' => $penilaiNew->nip_karyawan,
        'tanggal' => '2026-06-10',
    ];

    $response = $this->putJson("/api/pkg/update-single-schedule/{$pkg->id_tr_pkg}", $payload);

    $response->assertStatus(200)
        ->assertJsonPath('status', true);

    $this->assertDatabaseHas('tr_pkg', [
        'id_tr_pkg' => $pkg->id_tr_pkg,
        'nip_evaluator_pkg' => $penilaiNew->nip_karyawan,
        'tgl_tr_pkg' => '2026-06-10',
    ]);
});

test('updateSingleSchedule: gagal jika format tanggal tidak valid', function () {
    $guru = Karyawan::factory()->create();
    $penilaiOld = Karyawan::factory()->create();
    $penilaiNew = Karyawan::factory()->create();

    $pkg = TrPkg::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $penilaiOld->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-03',
    ]);

    $payload = [
        'nip_penilai' => $penilaiNew->nip_karyawan,
        'tanggal' => '10-06-2026', // wrong format
    ];

    $response = $this->putJson("/api/pkg/update-single-schedule/{$pkg->id_tr_pkg}", $payload);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['tanggal']);
});

test('getGuru: mengembalikan daftar guru yang memiliki akses pkg_create', function () {
    $menu = \App\Models\SiMenu::factory()->create([
        'nama_menu' => 'pkg_create',
        'is_delete' => 0
    ]);
    
    $jabatan = \App\Models\JabatanStr::factory()->create([
        'is_valid_jabatan' => true
    ]);
    
    $jabatan->si_menu()->attach($menu->id_si_role_menu);
    
    $guru = Karyawan::factory()->create();
    $guru->jabatanStr()->attach($jabatan->id_jabatan, [
        'tgl_mulai_jabatan' => now()->subDay()->toDateString(),
        'tgl_selesai_jabatan' => now()->addDay()->toDateString(),
        'no_sk_jabatan' => 'SK/TEST/123'
    ]);
    
    // Siapkan access token / role kemampuan agar pass middleware access:get_guru
    $getGuruMenu = \App\Models\SiMenu::factory()->create([
        'nama_menu' => 'get_guru',
        'is_delete' => 0
    ]);
    
    $jabatanUser = \App\Models\JabatanStr::factory()->create([
        'is_valid_jabatan' => true
    ]);
    $jabatanUser->si_menu()->attach($getGuruMenu->id_si_role_menu);
    
    $this->user->jabatanStr()->attach($jabatanUser->id_jabatan, [
        'tgl_mulai_jabatan' => now()->subDay()->toDateString(),
        'tgl_selesai_jabatan' => now()->addDay()->toDateString(),
        'no_sk_jabatan' => 'SK/USER/123'
    ]);
    
    $token = $this->user->createToken('test-token', ["role_id:{$jabatanUser->id_jabatan}"])->plainTextToken;
    
    $response = $this->withHeaders(['Authorization' => "Bearer $token"])
        ->getJson('/api/pkg/get-guru');
        
    $response->assertStatus(200)
        ->assertJsonPath('status', true)
        ->assertJsonFragment(['nip_karyawan' => $guru->nip_karyawan]);
});

test('getJadwal: mengembalikan jadwal mengajar dan mengecualikan jadwal yang sudah ada PKG kecuali jika didaftarkan via except_date', function () {
    $guru = Karyawan::factory()->create();
    
    // Buat 2 jadwal mengajar
    $jadwal1 = \App\Models\TrJadwal::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'hari_jadwal' => 'Senin',
        'tgl_jadwal' => '2026-06-08',
        'jam_mulai_mapel' => '07:00:00',
        'jam_selesai_mapel' => '08:30:00',
    ]);
    
    $jadwal2 = \App\Models\TrJadwal::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'hari_jadwal' => 'Rabu',
        'tgl_jadwal' => '2026-06-10',
        'jam_mulai_mapel' => '07:00:00',
        'jam_selesai_mapel' => '08:30:00',
    ]);

    // Buat PKG record untuk jadwal1
    TrPkg::create([
        'nip_karyawan' => $guru->nip_karyawan,
        'nip_evaluator_pkg' => $this->user->nip_karyawan,
        'status_tr_pkg' => 'Dijadwalkan',
        'tgl_tr_pkg' => '2026-06-08',
    ]);

    // Siapkan hak akses untuk get_jadwal_guru
    $getJadwalMenu = \App\Models\SiMenu::factory()->create([
        'nama_menu' => 'get_jadwal_guru',
        'is_delete' => 0
    ]);
    
    $jabatanUser = \App\Models\JabatanStr::factory()->create([
        'is_valid_jabatan' => true
    ]);
    $jabatanUser->si_menu()->attach($getJadwalMenu->id_si_role_menu);
    
    $this->user->jabatanStr()->attach($jabatanUser->id_jabatan, [
        'tgl_mulai_jabatan' => now()->subDay()->toDateString(),
        'tgl_selesai_jabatan' => now()->addDay()->toDateString(),
        'no_sk_jabatan' => 'SK/USER/123'
    ]);
    
    $token = $this->user->createToken('test-token', ["role_id:{$jabatanUser->id_jabatan}"])->plainTextToken;

    // 1. Panggil tanpa except_date -> jadwal1 (2026-06-08) tidak dikembalikan karena sudah ada data PKG nya
    $response = $this->withHeaders(['Authorization' => "Bearer $token"])
        ->getJson("/api/pkg/get-jadwal-guru/{$guru->nip_karyawan}");

    $response->assertStatus(200)
        ->assertJsonMissing(['tgl_jadwal' => '2026-06-08'])
        ->assertJsonFragment(['tgl_jadwal' => '2026-06-10']);

    // 2. Panggil dengan except_date = '2026-06-08' -> jadwal1 dikembalikan!
    $responseWithExcept = $this->withHeaders(['Authorization' => "Bearer $token"])
        ->getJson("/api/pkg/get-jadwal-guru/{$guru->nip_karyawan}?except_date=2026-06-08");

    $responseWithExcept->assertStatus(200)
        ->assertJsonFragment(['tgl_jadwal' => '2026-06-08'])
        ->assertJsonFragment(['tgl_jadwal' => '2026-06-10']);
});



