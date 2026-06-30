<?php

namespace App\Http\Requests\Kesiswaan;

use App\Models\PrestasiPelanggaranSiswa;
use App\Models\Siswa;
use App\Models\SuratPeringatanSiswa;
use App\Models\TahunAjaran;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreSuratPeringatanSiswaRequest extends FormRequest
{
    private ?string $nomorSuratGenerationError = null;

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $siswaId = $this->input('ID_SISWA_TETAP', $this->input('id_siswa_tetap'));
        $nisnSiswa = $this->input('NISN_SISWA', $this->input('nisn_siswa'));

        if (!$siswaId && trim((string) $nisnSiswa) !== '') {
            $siswaId = Siswa::query()
                ->where('NISN_SISWA', $nisnSiswa)
                ->whereNull('TAHUN_LULUS')
                ->value('ID_SISWA_TETAP');

            if (!$siswaId) {
                $siswaId = 0;
            }
        }

        $kodeTa = $this->input('KODE_TA', $this->input('kode_ta'))
            ?: TahunAjaran::query()
                ->where('IS_CURRENT', 1)
                ->value('KODE_TA');
        $nomorSurat = trim((string) $this->input('NOMOR_SURAT', $this->input('nomor_surat')));

        if ($nomorSurat === '') {
            try {
                $nomorSurat = SuratPeringatanSiswa::generateNextNomorSurat();
            } catch (\RuntimeException $exception) {
                $this->nomorSuratGenerationError = $exception->getMessage();
            }
        }

        $this->merge([
            'KODE_TA' => $kodeTa,
            'ID_SISWA_TETAP' => $siswaId,
            'NOMOR_SURAT' => $nomorSurat,
            'TINGKAT_SURAT' => $this->input('TINGKAT_SURAT', $this->input('tingkat_surat')),
            'STATUS_SURAT' => $this->input('STATUS_SURAT', $this->input('status_surat', 'DRAFT')),
            'TGL_SURAT_TERBIT' => Carbon::now(),
        ]);
    }

    public function rules(): array
    {
        return [
            'KODE_TA' => ['required', 'integer', 'exists:ref_ta,KODE_TA'],
            'ID_SISWA_TETAP' => [
                'required',
                'integer',
                Rule::exists('mst_siswa', 'ID_SISWA_TETAP')
                    ->where(fn ($query) => $query->where('IS_DELETE', 0)->whereNull('TAHUN_LULUS')),
            ],
            'NOMOR_SURAT' => [
                'required',
                'string',
                'max:100',
                Rule::unique('tr_surat_peringatan', 'NOMOR_SURAT'),
            ],
            'TINGKAT_SURAT' => ['required', 'string', 'max:10'],
            'STATUS_SURAT' => [
                'nullable',
                'string',
                'max:100',
                Rule::in(['DRAFT', 'BELUM CETAK', 'BERHASIL CETAK']),
            ],
            'TGL_SURAT_TERBIT' => ['nullable', 'date'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($this->nomorSuratGenerationError !== null) {
                $validator->errors()->add('NOMOR_SURAT', $this->nomorSuratGenerationError);

                return;
            }

            if ($validator->errors()->has('ID_SISWA_TETAP') || $validator->errors()->has('TINGKAT_SURAT')) {
                return;
            }

            $siswaId = (int) $this->input('ID_SISWA_TETAP');
            $tingkatSurat = (string) $this->input('TINGKAT_SURAT');
            $totalPoinPelanggaran = $this->totalPoinPelanggaran($siswaId);
            $totalPoinPrestasi = $this->totalPoinPrestasi($siswaId);
            $poinSp = max($totalPoinPelanggaran - $totalPoinPrestasi, 0);
            $rekomendasiTingkatSurat = $this->rekomendasiTingkatSurat($poinSp);

            if (!$rekomendasiTingkatSurat) {
                $validator->errors()->add(
                    'ID_SISWA_TETAP',
                    'Siswa belum masuk ambang Surat Peringatan'
                );

                return;
            }

            if ($tingkatSurat !== $rekomendasiTingkatSurat) {
                $validator->errors()->add(
                    'TINGKAT_SURAT',
                    "Tingkat surat harus SP {$rekomendasiTingkatSurat} berdasarkan akumulasi poin pelanggaran siswa"
                );
            }
        });
    }

    public function messages(): array
    {
        return [
            'KODE_TA.required' => 'Tahun ajaran aktif tidak ditemukan',
            'KODE_TA.integer' => 'Tahun ajaran tidak valid',
            'KODE_TA.exists' => 'Tahun ajaran tidak ditemukan',
            'ID_SISWA_TETAP.required' => 'NISN siswa wajib diisi',
            'ID_SISWA_TETAP.integer' => 'NISN siswa tidak valid',
            'ID_SISWA_TETAP.exists' => 'Siswa dengan NISN tersebut tidak ditemukan',
            'NOMOR_SURAT.required' => 'Nomor surat wajib diisi',
            'NOMOR_SURAT.string' => 'Nomor surat harus berupa teks',
            'NOMOR_SURAT.max' => 'Nomor surat maksimal 100 karakter',
            'NOMOR_SURAT.unique' => 'Nomor surat sudah digunakan',
            'TINGKAT_SURAT.required' => 'Tingkat surat wajib diisi',
            'TINGKAT_SURAT.string' => 'Tingkat surat harus berupa teks',
            'TINGKAT_SURAT.max' => 'Tingkat surat maksimal 10 karakter',
            'STATUS_SURAT.string' => 'Status surat harus berupa teks',
            'STATUS_SURAT.max' => 'Status surat maksimal 100 karakter',
            'STATUS_SURAT.in' => 'Status surat harus bernilai DRAFT, BELUM CETAK, atau BERHASIL CETAK',
            'TGL_SURAT_TERBIT.date' => 'Tanggal surat tidak valid',
        ];
    }

    private function totalPoinPelanggaran(int $siswaId): int
    {
        return (int) PrestasiPelanggaranSiswa::query()
            ->where('ID_SISWA_TERCATAT', $siswaId)
            ->whereNotNull('NAMA_PELANGGARAN_SISWA')
            ->where('NAMA_PELANGGARAN_SISWA', '!=', '')
            ->sum('POIN_PELANGGARAN');
    }

    private function totalPoinPrestasi(int $siswaId): int
    {
        return (int) PrestasiPelanggaranSiswa::query()
            ->where('ID_SISWA_TERCATAT', $siswaId)
            ->whereNotNull('NAMA_PRESTASI_SISWA')
            ->where('NAMA_PRESTASI_SISWA', '!=', '')
            ->sum('POIN_PRESTASI_SISWA');
    }

    private function rekomendasiTingkatSurat(int $totalPoinPelanggaran): ?string
    {
        if ($totalPoinPelanggaran >= 76) {
            return 'III';
        }

        if ($totalPoinPelanggaran >= 51) {
            return 'II';
        }

        if ($totalPoinPelanggaran >= 31) {
            return 'I';
        }

        return null;
    }

    public function attributes(): array
    {
        return [
            'KODE_TA' => 'tahun ajaran',
            'ID_SISWA_TETAP' => 'siswa',
            'NOMOR_SURAT' => 'nomor surat',
            'TINGKAT_SURAT' => 'tingkat surat',
            'STATUS_SURAT' => 'status surat',
            'TGL_SURAT_TERBIT' => 'tanggal surat',
        ];
    }
}
