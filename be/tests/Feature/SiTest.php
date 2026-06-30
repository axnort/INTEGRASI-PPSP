<?php

use App\Models\Karyawan;
use App\Models\Si;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    // Membuat user untuk autentikasi Sanctum
    $this->user = Karyawan::factory()->create();
});

test('index: dapat menampilkan daftar SI dengan pagination', function () {
    Si::factory()->count(15)->create(['is_delete' => 0]);

    $response = $this->actingAs($this->user)
        ->getJson('/api/si?perPage=5');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'status',
            'message',
            'data'
        ])
        ->assertJsonCount(5, 'data');
});

test('index: dapat memfilter data SI berdasarkan nama', function () {
    Si::factory()->create(['nama_si' => 'Sistem Akademik', 'is_delete' => 0]);
    Si::factory()->create(['nama_si' => 'Sistem Keuangan', 'is_delete' => 0]);

    $response = $this->actingAs($this->user)
        ->getJson('/api/si?filter=Akademik');

    $response->assertStatus(200)
        ->assertJsonFragment(['nama_si' => 'Sistem Akademik'])
        ->assertJsonMissing(['nama_si' => 'Sistem Keuangan']);
});

test('show: dapat menampilkan detail SI', function () {
    $si = Si::factory()->create(['is_delete' => 0]);

    $response = $this->actingAs($this->user)
        ->getJson("/api/si/{$si->id_si}");

    $response->assertStatus(200)
        ->assertJsonPath('data.nama_si', $si->nama_si);
});

test('show: return 404 jika data SI sudah di-soft-delete', function () {
    $si = Si::factory()->create(['is_delete' => 1]);

    $response = $this->actingAs($this->user)
        ->getJson("/api/si/{$si->id_si}");

    $response->assertStatus(404);
});

test('store: berhasil menyimpan data SI baru', function () {
    $payload = [
        'nama_si' => 'SI Baru Testing',
        'deskripsi_si' => 'Deskripsi SI Testing'
    ];

    $response = $this->actingAs($this->user)
        ->postJson('/api/si/create', $payload);

    $response->assertStatus(201)
        ->assertJsonPath('data.nama_si', 'SI Baru Testing');

    $this->assertDatabaseHas('mst_si', [
        'nama_si' => 'SI Baru Testing',
        'is_delete' => 0
    ]);
});

test('store: gagal validasi jika nama_si melebihi 25 karakter', function () {
    $payload = [
        'nama_si' => 'Ini Adalah Nama Sistem Informasi Yang Sangat Panjang Sekali',
        'deskripsi_si' => 'Deskripsi'
    ];

    $response = $this->actingAs($this->user)
        ->postJson('/api/si/create', $payload);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['nama_si']);
});

test('update: berhasil memperbarui data SI', function () {
    $si = Si::factory()->create(['nama_si' => 'Lama', 'is_delete' => 0]);

    $payload = [
        'nama_si' => 'Baru',
        'deskripsi_si' => 'Deskripsi Baru'
    ];

    $response = $this->actingAs($this->user)
        ->putJson("/api/si/{$si->id_si}", $payload);

    $response->assertStatus(200);

    $this->assertDatabaseHas('mst_si', [
        'id_si' => $si->id_si,
        'nama_si' => 'Baru'
    ]);
});

test('destroy: berhasil melakukan soft delete (is_delete ke 1)', function () {
    $si = Si::factory()->create(['is_delete' => 0]);

    $response = $this->actingAs($this->user)
        ->deleteJson("/api/si/{$si->id_si}");

    $response->assertStatus(200);

    $this->assertDatabaseHas('mst_si', [
        'id_si' => $si->id_si,
        'is_delete' => 1
    ]);
});

test('destroy: return 404 jika data SI sudah di-soft-delete (double-delete)', function () {
    $si = Si::factory()->create(['is_delete' => 1]);

    $response = $this->actingAs($this->user)
        ->deleteJson("/api/si/{$si->id_si}");

    $response->assertStatus(404);
});

test('destroy: cascade soft-delete menu turunan saat hapus SI', function () {
    $si = Si::factory()->create(['is_delete' => 0]);

    // Buat 2 menu turunan yang masih aktif
    \App\Models\SiMenu::factory()->count(2)->create([
        'id_si' => $si->id_si,
        'is_delete' => 0
    ]);

    $response = $this->actingAs($this->user)
        ->deleteJson("/api/si/{$si->id_si}");

    $response->assertStatus(200);

    // Pastikan semua menu turunan ikut ter-soft-delete
    $this->assertDatabaseMissing('mst_si_menu', [
        'id_si' => $si->id_si,
        'is_delete' => 0
    ]);
});
