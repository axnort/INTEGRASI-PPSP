<?php

use App\Models\JabatanStr;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\Karyawan;

uses(RefreshDatabase::class);

beforeEach(function () {
    // Jika API diproteksi Auth, buat user & actingAs di sini
     $this->user = \App\Models\Karyawan::factory()->create();
     $this->actingAs($this->user);
});

/**
 * INDEX TEST
 */
it('dapat menampilkan semua daftar jabatan', function () {
    JabatanStr::factory()->count(3)->create();

    $response = $this->getJson('/api/jabatan');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'status',
            'message',
            'data' => [
                'jabatan' => [
                    '*' => ['id_jabatan', 'deskripsi_jabatan']
                ]
            ]
        ]);
});

/**
 * SHOW TEST
 */
it('dapat menampilkan detail jabatan tertentu', function () {
    $jabatan = JabatanStr::factory()->create([
        'id_jabatan' => 101,
        'deskripsi_jabatan' => 'Software Engineer'
    ]);

    $response = $this->getJson("/api/jabatan/{$jabatan->id_jabatan}");

    $response->assertStatus(200)
        ->assertJsonPath('data.id_jabatan', 101)
        ->assertJsonPath('data.deskripsi_jabatan', 'Software Engineer');
});

it('mengembalikan error 404 jika jabatan tidak ditemukan', function () {
    $response = $this->getJson('/api/jabatan/9999');

    $response->assertStatus(404)
        ->assertJson(['message' => 'Data jabatan tidak ditemukan']);
});

/**
 * STORE TEST
 */
it('dapat menyimpan data jabatan baru', function () {
    $payload = [
        'deskripsi_jabatan' => 'Project Manager',
        'is_valid_jabatan' => '1'
    ];

    $response = $this->postJson('/api/jabatan/create', $payload);

    $response->assertStatus(201);
    $this->assertDatabaseHas('ref_jabatan_str', [
        'deskripsi_jabatan' => 'Project Manager'
    ]);
});

/**
 * UPDATE TEST
 */
it('dapat memperbarui data jabatan', function () {
    $jabatan = JabatanStr::factory()->create(['deskripsi_jabatan' => 'Judul Lama']);

    $payload = [
        'id_jabatan' => $jabatan->id_jabatan,
        'deskripsi_jabatan' => 'Judul Baru',
        'is_valid_jabatan' => '1'
    ];

    $response = $this->putJson("/api/jabatan/{$jabatan->id_jabatan}", $payload);

    $response->assertStatus(200);
    $this->assertDatabaseHas('ref_jabatan_str', [
        'id_jabatan' => $jabatan->id_jabatan,
        'deskripsi_jabatan' => 'Judul Baru'
    ]);
});

/**
 * DESTROY TEST
 */
it('dapat menghapus data jabatan', function () {
    $jabatan = JabatanStr::factory()->create();

    $response = $this->deleteJson("/api/jabatan/{$jabatan->id_jabatan}");

    $response->assertStatus(200);
});

it('dapat melakukan assign banyak jabatan ke satu karyawan sekaligus', function () {
    // 1. Persiapkan data Master
    $karyawan = Karyawan::factory()->create(['nip_karyawan' => '19920101']);
    $jabatanA = JabatanStr::factory()->create(['id_jabatan' => 10]);
    $jabatanB = JabatanStr::factory()->create(['id_jabatan' => 12]);

    // 2. Data Payload sesuai struktur AssignJabatan Request
    $payload = [
        'nip_karyawan' => '19920101',
        'data_jabatan' => [
            [
                'id_jabatan' => 10,
                'tgl_mulai_jabatan' => '2024-01-01',
                'no_sk_jabatan' => 'SK/001/2024'
            ],
            [
                'id_jabatan' => 12,
                'tgl_mulai_jabatan' => '2024-03-20',
                'no_sk_jabatan' => 'SK/045/2024'
            ]
        ]
    ];

    // 3. Eksekusi Request
    $response = $this->postJson('/api/karyawan/assign-jabatan', $payload);

    // 4. Assertions
    $response->assertStatus(200);

    // Cek apakah data masuk ke tabel pivot tr_jabatan
    $this->assertDatabaseHas('tr_jabatan', [
        'nip_karyawan' => '19920101',
        'id_jabatan' => 10,
        'no_sk_jabatan' => 'SK/001/2024'
    ]);

    $this->assertDatabaseHas('tr_jabatan', [
        'nip_karyawan' => '19920101',
        'id_jabatan' => 12,
        'no_sk_jabatan' => 'SK/045/2024'
    ]);
});

/**
 * VALIDATION ERROR TEST
 */
it('gagal jika nip_karyawan tidak terdaftar di database', function () {
    $payload = [
        'nip_karyawan' => 'NIP_PALSU',
        'data_jabatan' => [
            ['id_jabatan' => 1, 'tgl_mulai_jabatan' => '2024-01-01', 'no_sk_jabatan' => 'SK/001']
        ]
    ];

    $response = $this->postJson('/api/karyawan/assign-jabatan', $payload);

    $response->assertStatus(422) // Unprocessable Entity (Validation Error)
    ->assertJsonValidationErrors(['nip_karyawan']);
});

it('gagal jika salah satu id_jabatan di dalam array tidak ada', function () {
    $karyawan = Karyawan::factory()->create(['nip_karyawan' => '12345']);

    $payload = [
        'nip_karyawan' => '12345',
        'data_jabatan' => [
            ['id_jabatan' => 9999, 'tgl_mulai_jabatan' => '2024-01-01', 'no_sk_jabatan' => 'SK/999']
        ]
    ];

    $response = $this->postJson('/api/karyawan/assign-jabatan', $payload);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['data_jabatan.0.id_jabatan']);
});

it('gagal jika data_jabatan bukan merupakan array', function () {
    $karyawan = Karyawan::factory()->create();

    $payload = [
        'nip_karyawan' => $karyawan->nip_karyawan,
        'data_jabatan' => 'ini string bukan array'
    ];

    $response = $this->postJson('/api/karyawan/assign-jabatan', $payload);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['data_jabatan']);
});
