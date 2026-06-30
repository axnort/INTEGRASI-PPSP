<?php

namespace App\Services\Coffeeshop;

use App\Models\MstKaryawan;
use App\Models\Siswa;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthService
{
    public function __construct(
        private readonly CoffeeshopAccessService $accessService,
    ) {
    }

    public function attempt(array $credentials): ?array
    {
        $loginIdentifier = $credentials['email'] ?? $credentials['username'] ?? null;

        if (! is_string($loginIdentifier) || ! isset($credentials['password']) || ! is_string($credentials['password'])) {
            return null;
        }

        $account = $this->findAccount($loginIdentifier);

        if ($account === null || ! $this->passwordMatches($credentials['password'], $account['password'])) {
            return null;
        }

        $this->upgradeLegacyPasswordHash($account, $credentials['password']);

        $access = $this->accessService->determineAccess($account['actor_type'], $account['actor']);

        return [
            'message' => 'Login berhasil.',
            'notice' => $this->resolveAccessNotice($access),
            'user' => $this->buildUserPayload($account['actor_type'], $account['actor']),
            'access' => $access,
        ];
    }

    public function lookupAccount(string $loginIdentifier): ?array
    {
        return $this->findAccount($loginIdentifier);
    }

    public function buildAuthenticatedResponse(string $actorType, Siswa|MstKaryawan $actor, array $access): array
    {
        return [
            'notice' => $this->resolveAccessNotice($access),
            'user' => $this->buildUserPayload($actorType, $actor),
            'access' => $access,
        ];
    }

    public function resolveAccountForIdentifier(string $loginIdentifier): ?array
    {
        return $this->findAccount($loginIdentifier);
    }

    // Hash password menggunakan algoritma bcrypt.
    public function hashPassword(string $plainPassword): string
    {
        return Hash::make($plainPassword, [
            'rounds' => 12,
        ]);
    }

    //Ubah password
    public function changePassword(Siswa|MstKaryawan $actor, string $currentPassword, string $newPassword): bool
    {
        $passwordColumn = $this->resolvePasswordColumn($actor);
        $storedPassword = (string) $actor->{$passwordColumn};

        if (! $this->passwordMatches($currentPassword, $storedPassword)) {
            return false;
        }

        $actor->{$passwordColumn} = $this->hashPassword($newPassword);
        $actor->save();

        return true;
    }

    public function resetPasswordFromAccount(array $account, string $newPassword): bool
    {
        $actor = $account['actor'] ?? null;
        $passwordColumn = $account['password_column'] ?? null;

        if (! ($actor instanceof Siswa || $actor instanceof MstKaryawan) || ! is_string($passwordColumn) || $passwordColumn === '') {
            return false;
        }

        $actor->{$passwordColumn} = $this->hashPassword($newPassword);
        $actor->save();

        return true;
    }

    protected function buildUserPayload(string $actorType, Siswa|MstKaryawan $actor): array
    {
        $payload = [
            'actor_type' => $actorType,
            'id' => (string) $actor->getKey(),
            'name' => $this->accessService->resolveActorName($actorType, $actor),
            'username' => $this->resolveActorUsername($actorType, $actor),
        ];

        if ($actorType === 'siswa') {
            /** @var Siswa $actor */
            $siswaKelas = $actor->siswaKelas()->latest('ID_SISWA_KELAS')->first();
            $payload['nisn'] = $actor->NISN_SISWA;
            $payload['email'] = $actor->EMAIL_SISWA;
            $payload['tanggal_lahir'] = $actor->TGL_LAHIR_SISWA ? $actor->TGL_LAHIR_SISWA->toDateString() : null;
            $payload['tempat_lahir'] = $actor->TEMPAT_LAHIR_SISWA;
            $payload['gender'] = $actor->GENDER_SISWA;
            $payload['golongan_darah'] = $actor->GOLDAR_SISWA;
            $payload['no_hp'] = $actor->NO_HP_SISWA;
            $payload['nik'] = $actor->NIK_SISWA;
            $payload['alamat'] = [
                'jalan' => $actor->ALAMAT_JALAN_SISWA,
                'rt' => $actor->RT_SISWA,
                'rw' => $actor->RW_SISWA,
                'kelurahan' => $actor->KELURAHAN_SISWA,
                'kecamatan' => $actor->KECAMATAN_SISWA,
                'kota_kabupaten' => $actor->KOTA_KAB_SISWA,
                'provinsi' => $actor->PROVINSI_SISWA,
                'kode_pos' => $actor->KODE_POS_SISWA,
            ];
            $payload['program_keahlian'] = $actor->programKeahlian?->NAMA_PROG_KEAHLIAN;
            $payload['kelas_aktif'] = $siswaKelas ? [
                'kode_kelas' => $siswaKelas->kelas?->KODE_KELAS,
            ] : null;
        } elseif ($actorType === 'karyawan') {
            /** @var MstKaryawan $actor */
            $payload['nip'] = $actor->NIP_KARYAWAN;
            $payload['email'] = $actor->EMAIL_KARYAWAN;
            $payload['no_hp'] = $actor->NO_HP_KARYAWAN;
            $payload['gender'] = $actor->GENDER_KARYAWAN;
            $payload['tempat_lahir'] = $actor->TEMPAT_LAHIR_KARYAWAN;
            $payload['tanggal_lahir'] = $actor->TGL_LAHIR_KARYAWAN ? $actor->TGL_LAHIR_KARYAWAN->toDateString() : null;
            $payload['alamat'] = [
                'jalan' => $actor->ALAMAT_KARYAWAN,
            ];
            $payload['status_kepegawaian'] = $actor->STATUS_KEPEGAWAIAN;
            $payload['jabatan_fungsional'] = $actor->JABATAN_FUNGSIONAL;
        }

        return $payload;
    }

    protected function resolveActorUsername(string $actorType, Siswa|MstKaryawan $actor): string
    {
        if ($actorType === 'karyawan') {
            return (string) ($actor->NIP_KARYAWAN ?: $actor->EMAIL_KARYAWAN ?: $actor->getKey());
        }

        return (string) ($actor->NISN_SISWA ?: $actor->KODE_CALON_SISWA ?: $actor->getKey());
    }

    protected function findAccount(string $loginIdentifier): ?array
    {
        $karyawan = MstKaryawan::query()
            ->where(function ($query) use ($loginIdentifier): void {
                $query->where('EMAIL_KARYAWAN', $loginIdentifier)
                    ->orWhere('NIP_KARYAWAN', $loginIdentifier);
            })
            ->first();

        if ($karyawan !== null) {
            return [
                'actor_type' => 'karyawan',
                'actor' => $karyawan,
                'password' => (string) $karyawan->PASSWORD_KARYAWAN,
                'password_column' => 'PASSWORD_KARYAWAN',
            ];
        }

        $siswa = Siswa::query()
            ->where(function ($query) use ($loginIdentifier): void {
                $query->where('NISN_SISWA', $loginIdentifier)
                    ->orWhere('KODE_CALON_SISWA', $loginIdentifier)
                    ->orWhere('ID_SISWA_TETAP', $loginIdentifier);
            })
            ->first();

        if ($siswa !== null) {
            return [
                'actor_type' => 'siswa',
                'actor' => $siswa,
                'password' => (string) $siswa->PASSWORD_SISWA,
                'password_column' => 'PASSWORD_SISWA',
            ];
        }

        return null;
    }

    protected function passwordMatches(string $plainPassword, string $storedPassword): bool
    {
        if ($storedPassword === '') {
            return false;
        }

        if (Str::startsWith($storedPassword, ['$2y$', '$2a$', '$argon2i$', '$argon2id$'])) {
            return Hash::check($plainPassword, $storedPassword);
        }

        return hash_equals($storedPassword, $plainPassword);
    }

    protected function upgradeLegacyPasswordHash(array $account, string $plainPassword): void
    {
        $storedPassword = $account['password'] ?? null;
        $passwordColumn = $account['password_column'] ?? null;
        $actor = $account['actor'] ?? null;

        if (! is_string($storedPassword) || ! is_string($passwordColumn) || ! ($actor instanceof Siswa || $actor instanceof MstKaryawan)) {
            return;
        }

        if (Str::startsWith($storedPassword, ['$2y$', '$2a$', '$argon2i$', '$argon2id$'])) {
            return;
        }

        $actor->{$passwordColumn} = $this->hashPassword($plainPassword);
        $actor->save();
    }

    protected function resolveAccessNotice(array $access): ?string
    {
        if (($access['role'] ?? null) !== null) {
            return null;
        }

        return 'Login berhasil, tetapi Anda belum memiliki role atau jadwal aktif hari ini.';
    }

    protected function resolvePasswordColumn(Siswa|MstKaryawan $actor): string
    {
        return $actor instanceof MstKaryawan
            ? 'PASSWORD_KARYAWAN'
            : 'PASSWORD_SISWA';
    }
}
