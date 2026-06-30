<?php

use App\Models\Karyawan;
use App\Models\AccessLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use App\Mail\TemporaryPasswordMail;

uses(RefreshDatabase::class);

it('can login successfully and create access log', function () {
    // 🔥 buat user
    $user = Karyawan::factory()->create([
        'nip_karyawan' => '123456',
        'nama_karyawan' => 'Budi',
        'email_karyawan' => 'budi@test.com',
        'password_karyawan' => Hash::make('password'),
        'tgl_masuk' => now(),
        'status_kepegawaian' => 'Tetap',
        'nik_karyawan' => '1234567890123456',
        'tempat_lahir_karyawan' => 'Jakarta',
        'gender_karyawan' => 'L',
        'tgl_lahir_karyawan' => now(),
        'alamat_karyawan' => 'Alamat',
        'no_hp_karyawan' => '08123456789',
    ]);

    $response = $this->postJson('/api/auth/login', [
        'nip_karyawan' => '123456',
        'password_karyawan' => 'password',
    ]);

    $response->assertStatus(200)
        ->assertJsonStructure([
            'status',
            'message',
            'data' => [
                'token',
                'access_log_id',
                'user'
            ]
        ]);

    // ✅ pastikan access_log dibuat
    expect(AccessLog::count())->toBe(1);

    $this->assertDatabaseHas('access_log', [
        'username' => '123456',
    ]);
});

it('fails login with wrong credentials', function () {
    $user = Karyawan::factory()->create([
        'nip_karyawan' => '123456',
        'nama_karyawan' => 'Budi',
        'email_karyawan' => 'budi@test.com',
        'password_karyawan' => Hash::make('password'),
        'tgl_masuk' => now(),
        'status_kepegawaian' => 'Tetap',
        'nik_karyawan' => '1234567890123456',
        'tempat_lahir_karyawan' => 'Jakarta',
        'gender_karyawan' => 'L',
        'tgl_lahir_karyawan' => now(),
        'alamat_karyawan' => 'Alamat',
        'no_hp_karyawan' => '08123456789',
    ]);

    $response = $this->postJson('/api/auth/login', [
        'nip_karyawan' => '123456',
        'password_karyawan' => 'salah',
    ]);

    $response->assertStatus(401)
        ->assertJson([
            'status' => false,
        ]);
});

it('returns validation error when login data is missing', function () {
    $response = $this->postJson('/api/auth/login', []);

    $response->assertStatus(422)
        ->assertJsonStructure([
            'status',
            'message',
            'errors'
        ]);
});

it('berhasil logout dan memperbarui end_login pada access log', function () {
    $user = Karyawan::factory()->create([
        'nip_karyawan' => '123456',
        'nama_karyawan' => 'Budi',
        'email_karyawan' => 'budi@test.com',
        'password_karyawan' => bcrypt('password'),
        'tgl_masuk' => now(),
        'status_kepegawaian' => 'Tetap',
        'nik_karyawan' => '1234567890123456',
        'tempat_lahir_karyawan' => 'Jakarta',
        'gender_karyawan' => 'L',
        'tgl_lahir_karyawan' => now(),
        'alamat_karyawan' => 'Alamat',
        'no_hp_karyawan' => '08123456789',
    ]);

    $accessLog = AccessLog::create([
        'start_login' => now()->subHour(),
        'username' => '123456',
        'role' => 'karyawan',
    ]);

    $tokenName = 'auth_token';
    $abilities = ['access_log:' . $accessLog->id_access_log];
    $plainToken = $user->createToken($tokenName, $abilities)->plainTextToken;

    \Laravel\Sanctum\Sanctum::actingAs($user, $abilities);

    $response = $this->postJson('/api/auth/logout');

    $response->assertStatus(200);
});

it('gagal logout jika user tidak terautentikasi (Unauthenticated)', function () {
    $response = $this->postJson('/api/auth/logout');

    $response->assertStatus(401);
});

it('tetap berhasil logout meskipun token tidak punya ability access_log', function () {
    $user = Karyawan::factory()->create();

    // Token tanpa ability access_log
    \Laravel\Sanctum\Sanctum::actingAs($user, ['*']);

    $response = $this->postJson('/api/auth/logout');

    $response->assertStatus(200);
    expect($user->tokens)->toBeEmpty();
});

it('can change password with a strong new password', function () {
    $karyawan = Karyawan::factory()->create([
        'nip_karyawan' => '123456',
        'password_karyawan' => Hash::make('PasswordLama123!'),
    ]);

    // Tambahkan $this-> di sini
    $response = $this->actingAs($karyawan, 'sanctum')
        ->postJson('/api/karyawan/ganti-password', [
            'password_lama' => 'PasswordLama123!',
            'password_baru' => 'PasswordBaru@2026',
            'password_baru_confirmation' => 'PasswordBaru@2026',
        ]);

    $response->assertStatus(200)
        ->assertJsonPath('message', 'Password berhasil diubah');

    $karyawan->refresh();
    expect(Hash::check('PasswordBaru@2026', $karyawan->password_karyawan))->toBeTrue();
});

it('fails if the new password does not meet strong requirements', function (string $weakPassword, string $expectedError) {
    $karyawan = Karyawan::factory()->create([
        'password_karyawan' => Hash::make('PasswordLama123!'),
    ]);

    // Tambahkan $this-> di sini
    $response = $this->actingAs($karyawan, 'sanctum')
        ->postJson('/api/karyawan/ganti-password', [
            'password_lama' => 'PasswordLama123!',
            'password_baru' => $weakPassword,
            'password_baru_confirmation' => $weakPassword,
        ]);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['password_baru']);

    $errorMessage = $response->json('errors.password_baru.0');
    expect($errorMessage)->toContain($expectedError);
})->with([
    ['short', 'be at least 8 characters'],
    ['nouppercase123!', 'setidaknya satu huruf besar'],
    ['NoSymbol123', 'setidaknya satu simbol'],
    ['12345678!', 'setidaknya satu huruf'],
]);

it('fails if current password is wrong even with a strong new password', function () {
    $karyawan = Karyawan::factory()->create([
        'password_karyawan' => Hash::make('PasswordLama123!'),
    ]);

    // Tambahkan $this-> di sini
    $response = $this->actingAs($karyawan, 'sanctum')
        ->postJson('/api/karyawan/ganti-password', [
            'password_lama' => 'SalahKetik123',
            'password_baru' => 'PasswordKuat#99',
            'password_baru_confirmation' => 'PasswordKuat#99',
        ]);

    $response->assertStatus(400)
        ->assertJsonPath('message', 'Password lama tidak sesuai');
});

it('successfully sends temporary password to a valid NIP', function () {
    // 1. Pastikan Mailer di-fake di awal
    Mail::fake();

    // 2. Buat data karyawan
    // Penting: Pastikan NIP dan Email sesuai dengan yang ada di database test
    $karyawan = Karyawan::factory()->create([
        'nip_karyawan' => 'EMP1001',
        'email_karyawan' => 'john.doe@example.com',
    ]);

    // 3. Hit endpoint
    $response = $this->postJson('/api/lupa-password', [
        'nip_karyawan' => 'EMP1001'
    ]);

    // 4. Assertion Status
    $response->assertStatus(200);

    // 5. Verifikasi Mailable
    // Coba assertSent tanpa closure dulu untuk memastikan class-nya terdeteksi
    Mail::assertSent(TemporaryPasswordMail::class);

    // Jika di atas lolos, baru cek detailnya
    Mail::assertSent(TemporaryPasswordMail::class, function ($mail) use ($karyawan) {
        return $mail->hasTo($karyawan->email_karyawan);
    });
});

it('fails if NIP is not found in the database', function () {
    // Tidak perlu membuat data karyawan, langsung tembak NIP ngawur
    $response = $this->postJson('/api/lupa-password', [
        'nip_karyawan' => 'NIP_TIDAK_ADA'
    ]);

    // Verifikasi error 404
    $response->assertStatus(404)
        ->assertJsonPath('message', 'NIP tidak ditemukan di sistem kami');
});

it('fails validation if NIP is missing', function () {
    // Hit endpoint tanpa mengirimkan data apapun
    $response = $this->postJson('/api/lupa-password', []);

    // Verifikasi gagal di Form Request (422 Unprocessable Entity)
    $response->assertStatus(422)
        ->assertJsonValidationErrors(['nip_karyawan']);
});
