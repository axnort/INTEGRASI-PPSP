<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\NilaiKinerjaCoffeeshopCollection;
use App\Http\Resources\Coffeeshop\NilaiKinerjaCoffeeshopResource;
use App\Http\Requests\Coffeeshop\ListNilaiKinerjaCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\StoreNilaiKinerjaCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\UpdateNilaiKinerjaCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\VerifyNilaiKinerjaCoffeeshopRequest;
use App\Models\DtPenilaianKinerjaCoffeeshop;
use App\Models\JadwalCoffeeshop;
use App\Models\MstKaryawan;
use App\Models\MstSiswa;
use App\Models\NilaiKinerjaCoffeeshop;
use App\Models\RefCapaianCoffeeshop;
use App\Models\RefElemenKompetensiCoffeeshop;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class NilaiKinerjaCoffeeshopController extends Controller
{
    private const MAX_ELEMEN_KOMPETENSI_LENGTH = 255;

    public function references(): JsonResponse
    {
        return $this->success([
            'capaian' => RefCapaianCoffeeshop::query()
                ->orderBy('ID_CAPAIAN_KINERJA')
                ->get()
                ->map(fn (RefCapaianCoffeeshop $item): array => [
                    'id_capaian_kinerja' => $item->ID_CAPAIAN_KINERJA,
                    'capaian' => $item->KET_CAPAIAN_KINERJA,
                ])
                ->values()
                ->all(),
            'elemen_kompetensi' => RefElemenKompetensiCoffeeshop::query()
                ->orderBy('ID_ELEMEN_KOMPETENSI')
                ->get()
                ->map(fn (RefElemenKompetensiCoffeeshop $item): array => [
                    'id_elemen_kompetensi' => $item->ID_ELEMEN_KOMPETENSI,
                    'elemen_kompetensi' => $item->KET_ELEMEN_KOMPETENSI,
                ])
                ->values()
                ->all(),
        ], 'Referensi penilaian coffeeshop berhasil diambil.');
    }

    public function index(ListNilaiKinerjaCoffeeshopRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $query = NilaiKinerjaCoffeeshop::query()
            ->with(['siswaTetap.siswaKelas.kelas.tingkat', 'jadwalCoffeeshop.roleCoffeeshop', 'validatorKoordinator', 'detailPenilaian'])
            ->whereNotNull('ID_SISWA_TETAP')
            ->whereNotNull('ID_JADWAL_COFFEESHOP')
            ->when(! empty($filters['id_siswa_tetap']), function (Builder $builder) use ($filters): void {
                $builder->where('ID_SISWA_TETAP', $filters['id_siswa_tetap']);
            })
            ->when(! empty($filters['tanggal_mulai']), function (Builder $builder) use ($filters): void {
                $builder->whereHas('jadwalCoffeeshop', function (Builder $jadwalQuery) use ($filters): void {
                    $jadwalQuery->whereDate('TANGGAL_JADWAL_COFFEESHOP', '>=', $filters['tanggal_mulai']);
                });
            })
            ->when(! empty($filters['tanggal_selesai']), function (Builder $builder) use ($filters): void {
                $builder->whereHas('jadwalCoffeeshop', function (Builder $jadwalQuery) use ($filters): void {
                    $jadwalQuery->whereDate('TANGGAL_JADWAL_COFFEESHOP', '<=', $filters['tanggal_selesai']);
                });
            })
            ->when(empty($filters['tanggal_mulai']) && empty($filters['tanggal_selesai']) && ! empty($filters['tanggal']), function (Builder $builder) use ($filters): void {
                $builder->whereHas('jadwalCoffeeshop', function (Builder $jadwalQuery) use ($filters): void {
                    $jadwalQuery->whereDate('TANGGAL_JADWAL_COFFEESHOP', $filters['tanggal']);
                });
            })
            ->orderByDesc(
                JadwalCoffeeshop::query()
                    ->select('TANGGAL_JADWAL_COFFEESHOP')
                    ->whereColumn('jadwal_coffeeshop.ID_JADWAL_COFFEESHOP', 'nilai_kinerja_coffeeshop.ID_JADWAL_COFFEESHOP')
                    ->limit(1)
            )
            ->orderByDesc('ID_NILAI_KINERJA');

        return $this->success([
            'filters' => $filters,
            'items' => new NilaiKinerjaCoffeeshopCollection($query->get()),
        ], 'Data nilai kinerja berhasil diambil.');
    }

    public function store(StoreNilaiKinerjaCoffeeshopRequest $request): JsonResponse
    {
        $payload = $request->validated();
        [$jadwal, $siswaId, $relationErrors] = $this->resolveNilaiRelations($payload);

        if ($relationErrors !== []) {
            return $this->validationErrorResponse($relationErrors);
        }

            $existingNilai = NilaiKinerjaCoffeeshop::query()
                ->where('ID_JADWAL_COFFEESHOP', $jadwal->ID_JADWAL_COFFEESHOP)
                ->first();

            if ($existingNilai instanceof NilaiKinerjaCoffeeshop) {
                // If an existing record is only a placeholder (created by schedule service),
                // accept the submission and update that record instead of returning conflict.
                $isPlaceholder = (
                    $existingNilai->NILAI_KINERJA === null ||
                    (is_string($existingNilai->KET_KINERJA) && str_contains(strtolower($existingNilai->KET_KINERJA), 'placeholder'))
                );

                if (! $isPlaceholder) {
                    return $this->error(
                        'Penilaian untuk jadwal siswa ini sudah ada.',
                        409,
                        new NilaiKinerjaCoffeeshopResource(
                            $existingNilai->load(['siswaTetap.siswaKelas.kelas.tingkat', 'jadwalCoffeeshop.roleCoffeeshop', 'validatorKoordinator', 'detailPenilaian'])
                        ),
                    );
                }

                // Update placeholder with submitted values
                $nilai = DB::transaction(function () use ($existingNilai, $payload, $jadwal, $siswaId): NilaiKinerjaCoffeeshop {
                    $existingNilai->update([
                        'ID_SISWA_TETAP' => $siswaId,
                        'ID_JADWAL_COFFEESHOP' => $jadwal->ID_JADWAL_COFFEESHOP,
                        'KET_KINERJA' => $payload['ket_kinerja'] ?? null,
                        'NILAI_KINERJA' => $payload['nilai_kinerja'],
                        'NIP_VALIDATOR_KOORDINATOR' => $payload['nip_validator_koordinator'] ?? null,
                    ]);

                    $this->syncDetailPenilaian($existingNilai, $payload['detail_penilaian']);

                    $jadwal->update([
                        'ID_NILAI_KINERJA' => $existingNilai->ID_NILAI_KINERJA,
                    ]);

                    return $existingNilai->fresh(['siswaTetap.siswaKelas.kelas.tingkat', 'jadwalCoffeeshop.roleCoffeeshop', 'validatorKoordinator', 'detailPenilaian']);
                });

                return $this->success(
                    new NilaiKinerjaCoffeeshopResource($nilai),
                    'Penilaian siswa berhasil disimpan (mengganti placeholder).',
                    200,
                );
            }

        $nilai = DB::transaction(function () use ($payload, $jadwal, $siswaId): NilaiKinerjaCoffeeshop {
            $nilai = NilaiKinerjaCoffeeshop::create([
                'ID_SISWA_TETAP' => $siswaId,
                'ID_JADWAL_COFFEESHOP' => $jadwal->ID_JADWAL_COFFEESHOP,
                'KET_KINERJA' => $payload['ket_kinerja'] ?? null,
                'NILAI_KINERJA' => $payload['nilai_kinerja'],
                'NIP_VALIDATOR_KOORDINATOR' => $payload['nip_validator_koordinator'] ?? null,
            ]);

            $this->syncDetailPenilaian($nilai, $payload['detail_penilaian']);

            $jadwal->update([
                'ID_NILAI_KINERJA' => $nilai->ID_NILAI_KINERJA,
            ]);

            return $nilai->fresh(['siswaTetap.siswaKelas.kelas.tingkat', 'jadwalCoffeeshop.roleCoffeeshop', 'validatorKoordinator', 'detailPenilaian']);
        });

        return $this->success(
            new NilaiKinerjaCoffeeshopResource($nilai),
            'Penilaian siswa berhasil ditambahkan.',
            201,
        );
    }

    public function show(NilaiKinerjaCoffeeshop $nilaiKinerjaCoffeeshop): JsonResponse
    {
        return $this->success(
            new NilaiKinerjaCoffeeshopResource(
                $nilaiKinerjaCoffeeshop->load(['siswaTetap.siswaKelas.kelas.tingkat', 'jadwalCoffeeshop.roleCoffeeshop', 'validatorKoordinator', 'detailPenilaian'])
            ),
            'Detail nilai kinerja berhasil diambil.',
        );
    }

    public function update(UpdateNilaiKinerjaCoffeeshopRequest $request, NilaiKinerjaCoffeeshop $nilaiKinerjaCoffeeshop): JsonResponse
    {
        $payload = $request->validated();
        $detailPenilaian = array_key_exists('detail_penilaian', $payload)
            ? $payload['detail_penilaian']
            : null;
        $resolvedPayload = [
            'id_jadwal_coffeeshop' => $payload['id_jadwal_coffeeshop'] ?? $nilaiKinerjaCoffeeshop->ID_JADWAL_COFFEESHOP,
            'id_siswa_tetap' => array_key_exists('id_siswa_tetap', $payload)
                ? $payload['id_siswa_tetap']
                : $nilaiKinerjaCoffeeshop->ID_SISWA_TETAP,
            'nilai_kinerja' => $payload['nilai_kinerja'] ?? $nilaiKinerjaCoffeeshop->NILAI_KINERJA,
            'ket_kinerja' => array_key_exists('ket_kinerja', $payload)
                ? $payload['ket_kinerja']
                : $nilaiKinerjaCoffeeshop->KET_KINERJA,
            'nip_validator_koordinator' => array_key_exists('nip_validator_koordinator', $payload)
                ? $payload['nip_validator_koordinator']
                : $nilaiKinerjaCoffeeshop->NIP_VALIDATOR_KOORDINATOR,
        ];

        [$jadwal, $siswaId, $relationErrors] = $this->resolveNilaiRelations($resolvedPayload);

        if ($relationErrors !== []) {
            return $this->validationErrorResponse($relationErrors);
        }

        $conflictNilai = NilaiKinerjaCoffeeshop::query()
            ->where('ID_JADWAL_COFFEESHOP', $jadwal->ID_JADWAL_COFFEESHOP)
            ->where('ID_NILAI_KINERJA', '!=', $nilaiKinerjaCoffeeshop->ID_NILAI_KINERJA)
            ->first();

        if ($conflictNilai instanceof NilaiKinerjaCoffeeshop) {
            return $this->error(
                'Jadwal yang dipilih sudah memiliki penilaian siswa lain.',
                409,
                new NilaiKinerjaCoffeeshopResource(
                    $conflictNilai->load(['siswaTetap.siswaKelas.kelas.tingkat', 'jadwalCoffeeshop.roleCoffeeshop', 'validatorKoordinator', 'detailPenilaian'])
                ),
            );
        }

        $nilai = DB::transaction(function () use ($nilaiKinerjaCoffeeshop, $resolvedPayload, $jadwal, $detailPenilaian): NilaiKinerjaCoffeeshop {
            $jadwalSebelumnya = JadwalCoffeeshop::query()->find($nilaiKinerjaCoffeeshop->ID_JADWAL_COFFEESHOP);

            $nilaiKinerjaCoffeeshop->update([
                'ID_SISWA_TETAP' => $jadwal->ID_SISWA_TETAP,
                'ID_JADWAL_COFFEESHOP' => $jadwal->ID_JADWAL_COFFEESHOP,
                'KET_KINERJA' => $resolvedPayload['ket_kinerja'],
                'NILAI_KINERJA' => $resolvedPayload['nilai_kinerja'],
                'NIP_VALIDATOR_KOORDINATOR' => $resolvedPayload['nip_validator_koordinator'],
            ]);

            if ($jadwalSebelumnya instanceof JadwalCoffeeshop
                && (int) $jadwalSebelumnya->ID_JADWAL_COFFEESHOP !== (int) $jadwal->ID_JADWAL_COFFEESHOP
                && (int) $jadwalSebelumnya->ID_NILAI_KINERJA === (int) $nilaiKinerjaCoffeeshop->ID_NILAI_KINERJA) {
                $jadwalSebelumnya->update([
                    'ID_NILAI_KINERJA' => null,
                ]);
            }

            $jadwal->update([
                'ID_NILAI_KINERJA' => $nilaiKinerjaCoffeeshop->ID_NILAI_KINERJA,
            ]);

            if (is_array($detailPenilaian)) {
                $this->syncDetailPenilaian($nilaiKinerjaCoffeeshop, $detailPenilaian);
            }

            return $nilaiKinerjaCoffeeshop->fresh(['siswaTetap.siswaKelas.kelas.tingkat', 'jadwalCoffeeshop.roleCoffeeshop', 'validatorKoordinator', 'detailPenilaian']);
        });

        return $this->success(
            new NilaiKinerjaCoffeeshopResource($nilai),
            'Penilaian siswa berhasil diubah.',
        );
    }

    public function destroy(NilaiKinerjaCoffeeshop $nilaiKinerjaCoffeeshop): JsonResponse
    {
        DB::transaction(function () use ($nilaiKinerjaCoffeeshop): void {
            $jadwal = JadwalCoffeeshop::query()->find($nilaiKinerjaCoffeeshop->ID_JADWAL_COFFEESHOP);

            $nilaiKinerjaCoffeeshop->detailPenilaian()->delete();
            $nilaiKinerjaCoffeeshop->delete();

            if ($jadwal instanceof JadwalCoffeeshop
                && (int) $jadwal->ID_NILAI_KINERJA === (int) $nilaiKinerjaCoffeeshop->ID_NILAI_KINERJA) {
                $jadwal->update([
                    'ID_NILAI_KINERJA' => null,
                ]);
            }
        });

        return $this->success(null, 'Penilaian siswa berhasil dihapus.');
    }

    public function verify(VerifyNilaiKinerjaCoffeeshopRequest $request, NilaiKinerjaCoffeeshop $nilaiKinerjaCoffeeshop): JsonResponse
    {
        $payload = $request->validated();
        $actor = $request->attributes->get('auth.actor');

        $validatorNip = $payload['nip_validator_koordinator'] ?? null;

        if ($validatorNip === null && $actor instanceof MstKaryawan) {
            $validatorNip = $actor->getKey();
        }

        if ($validatorNip === null) {
            return $this->validationErrorResponse([
                'nip_validator_koordinator' => ['NIP validator koordinator wajib diisi.'],
            ]);
        }

        $nilai = DB::transaction(function () use ($nilaiKinerjaCoffeeshop, $payload, $validatorNip): NilaiKinerjaCoffeeshop {
            $nilaiKinerjaCoffeeshop->update([
                'NILAI_KINERJA' => $payload['nilai_kinerja'] ?? $nilaiKinerjaCoffeeshop->NILAI_KINERJA,
                'KET_KINERJA' => array_key_exists('ket_kinerja', $payload)
                    ? $payload['ket_kinerja']
                    : $nilaiKinerjaCoffeeshop->KET_KINERJA,
                'NIP_VALIDATOR_KOORDINATOR' => $validatorNip,
            ]);

            $this->syncDetailPenilaian($nilaiKinerjaCoffeeshop, $payload['detail_penilaian']);

            return $nilaiKinerjaCoffeeshop->fresh(['siswaTetap.siswaKelas.kelas.tingkat', 'jadwalCoffeeshop.roleCoffeeshop', 'validatorKoordinator', 'detailPenilaian']);
        });

        return $this->success(
            new NilaiKinerjaCoffeeshopResource($nilai),
            'Verifikasi nilai siswa berhasil disimpan.',
        );
    }

    protected function resolveNilaiRelations(array $payload): array
    {
        $errors = [];
        $jadwal = JadwalCoffeeshop::query()->find($payload['id_jadwal_coffeeshop']);

        if (! $jadwal instanceof JadwalCoffeeshop) {
            return [null, null, [
                'id_jadwal_coffeeshop' => ['Jadwal coffeeshop tidak ditemukan.'],
            ]];
        }

        if ($jadwal->ID_SISWA_TETAP === null) {
            $errors['id_jadwal_coffeeshop'] = ['Jadwal yang dipilih bukan jadwal siswa.'];
        }

        $siswaId = $payload['id_siswa_tetap'] ?? $jadwal->ID_SISWA_TETAP;

        if ($siswaId === null) {
            $errors['id_siswa_tetap'] = ['Siswa untuk penilaian tidak ditemukan.'];
        }

        if ($siswaId !== null && (int) $jadwal->ID_SISWA_TETAP !== (int) $siswaId) {
            $errors['id_siswa_tetap'] = ['Siswa tidak sesuai dengan jadwal coffeeshop yang dipilih.'];
        }

        if ($siswaId !== null && ! MstSiswa::query()->whereKey($siswaId)->exists()) {
            $errors['id_siswa_tetap'] = ['Siswa tidak ditemukan.'];
        }

        return [$jadwal, $siswaId, $errors];
    }

    protected function validationErrorResponse(array $errors): JsonResponse
    {
        $firstError = collect($errors)
            ->flatten()
            ->filter(fn ($message): bool => is_string($message) && $message !== '')
            ->first();

        return $this->error($firstError ?: 'Data penilaian belum valid.', 422, $errors);
    }

    protected function syncDetailPenilaian(NilaiKinerjaCoffeeshop $nilai, array $detailPenilaian): void
    {
        $nilai->detailPenilaian()->delete();

        foreach ($detailPenilaian as $detail) {
            $elemenKompetensi = $this->resolveElemenKompetensiLabel($detail);
            $capaianKinerja = $this->resolveCapaianKinerjaLabel($detail);

            DtPenilaianKinerjaCoffeeshop::create([
                'ID_NILAI_KINERJA' => $nilai->ID_NILAI_KINERJA,
                'KATEGORI_DT_KINERJA' => $detail['kategori'],
                'ELEMEN_KOMPETENSI' => $elemenKompetensi,
                'NILAI_DT_KINERJA' => $detail['nilai'],
                'CAPAIAN_DT_KINERJA' => $capaianKinerja,
                'KET_DT_KINERJA' => $detail['keterangan'] ?? null,
            ]);
        }
    }

    protected function resolveElemenKompetensiLabel(array $detail): string
    {
        if (! empty($detail['id_elemen_kompetensi'])) {
            $elemen = RefElemenKompetensiCoffeeshop::query()
                ->find($detail['id_elemen_kompetensi']);

            if (! $elemen instanceof RefElemenKompetensiCoffeeshop) {
                throw ValidationException::withMessages([
                    'detail_penilaian' => ['Referensi elemen kompetensi tidak ditemukan.'],
                ]);
            }

            return (string) $elemen->KET_ELEMEN_KOMPETENSI;
        }

        $elemenKompetensi = trim((string) ($detail['elemen_kompetensi'] ?? ''));

        if ($elemenKompetensi === '') {
            throw ValidationException::withMessages([
                'detail_penilaian' => ['Elemen kompetensi wajib diisi.'],
            ]);
        }

        return $elemenKompetensi;
    }

    protected function resolveCapaianKinerjaLabel(array $detail): ?string
    {
        if (! empty($detail['id_capaian_kinerja'])) {
            $capaian = RefCapaianCoffeeshop::query()
                ->find($detail['id_capaian_kinerja']);

            if (! $capaian instanceof RefCapaianCoffeeshop) {
                throw ValidationException::withMessages([
                    'detail_penilaian' => ['Referensi capaian penilaian tidak ditemukan.'],
                ]);
            }

            return (string) $capaian->KET_CAPAIAN_KINERJA;
        }

        $capaianKinerja = trim((string) ($detail['capaian'] ?? ''));

        return $capaianKinerja === '' ? null : $capaianKinerja;
    }

    protected function formatDetailPenilaian(iterable $detailPenilaian): array
    {
        $formatted = [];

        foreach ($detailPenilaian as $detail) {
            if (! $detail instanceof DtPenilaianKinerjaCoffeeshop) {
                continue;
            }

            $formatted[] = [
                'id_dt_penilaian_kinerja' => $detail->ID_DT_NILAI_KINERJA,
                'id_nilai_kinerja' => $detail->ID_NILAI_KINERJA,
                'kategori' => $detail->KATEGORI_DT_KINERJA,
                'elemen_kompetensi' => $detail->ELEMEN_KOMPETENSI,
                'nilai' => $detail->NILAI_DT_KINERJA === null ? null : (float) $detail->NILAI_DT_KINERJA,
                'capaian' => $detail->CAPAIAN_DT_KINERJA,
                'keterangan' => $detail->KET_DT_KINERJA,
            ];
        }

        return $formatted;
    }

    protected function formatNilai(NilaiKinerjaCoffeeshop $nilai): array
    {
        $siswaKelas = $nilai->siswaTetap?->siswaKelas;
        $kelas = $siswaKelas?->kelas;

        return [
            'id_nilai_kinerja' => $nilai->ID_NILAI_KINERJA,
            'nilai_kinerja' => $nilai->NILAI_KINERJA === null ? null : (float) $nilai->NILAI_KINERJA,
            'ket_kinerja' => $nilai->KET_KINERJA,
            'is_verified' => $nilai->NIP_VALIDATOR_KOORDINATOR !== null,
            'siswa' => $nilai->siswaTetap === null ? null : [
                'id_siswa_tetap' => $nilai->siswaTetap->ID_SISWA_TETAP,
                'nama_siswa_tetap' => $nilai->siswaTetap->NAMA_SISWA_TETAP,
                'nisn_siswa' => $nilai->siswaTetap->NISN_SISWA,
                'id_siswa_kelas' => $siswaKelas?->ID_SISWA_KELAS,
                'id_kelas' => $kelas?->ID_KELAS,
                'kode_kelas' => $kelas?->KODE_KELAS,
                'nama_tingkatan' => $kelas?->tingkat?->NAMA_TINGKATAN,
                'jurusan_siswa_tetap' => $kelas?->jurusan_label,
                'nama_kelas_lengkap' => $siswaKelas?->nama_kelas_lengkap,
                'kelas' => $kelas === null ? null : [
                    'id_kelas' => $kelas->ID_KELAS,
                    'kode_kelas' => $kelas->KODE_KELAS,
                    'nama_tingkatan' => $kelas->tingkat?->NAMA_TINGKATAN,
                    'jurusan_label' => $kelas->jurusan_label,
                    'nama_kelas_lengkap' => $siswaKelas?->nama_kelas_lengkap,
                ],
            ],
            'jadwal' => $nilai->jadwalCoffeeshop === null ? null : [
                'id_jadwal_coffeeshop' => $nilai->jadwalCoffeeshop->ID_JADWAL_COFFEESHOP,
                'tanggal_jadwal_coffeeshop' => optional($nilai->jadwalCoffeeshop->TANGGAL_JADWAL_COFFEESHOP)->format('Y-m-d'),
                'status_presensi' => $nilai->jadwalCoffeeshop->STATUS_PRESENSI,
                'role_coffeeshop' => $nilai->jadwalCoffeeshop->roleCoffeeshop === null ? null : [
                    'id_role_coffeeshop' => $nilai->jadwalCoffeeshop->roleCoffeeshop->ID_ROLE_COFFEESHOP,
                    'nama_role_coffeeshop' => $nilai->jadwalCoffeeshop->roleCoffeeshop->NAMA_ROLE_COFFEESHOP,
                ],
            ],
            'detail_penilaian' => $this->formatDetailPenilaian($nilai->detailPenilaian ?? []),
            'validator_koordinator' => $nilai->validatorKoordinator === null ? null : [
                'nip_karyawan' => $nilai->validatorKoordinator->NIP_KARYAWAN,
                'nama_karyawan' => $nilai->validatorKoordinator->NAMA_KARYAWAN ?? null,
            ],
        ];
    }
}
