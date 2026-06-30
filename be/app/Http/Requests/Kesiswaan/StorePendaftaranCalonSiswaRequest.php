<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StorePendaftaranCalonSiswaRequest extends FormRequest
{
    private const GENDER_OPTIONS = ['Laki-laki', 'Perempuan'];
    private const AGAMA_OPTIONS = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'];
    private const GOLDAR_OPTIONS = ['A', 'B', 'AB', 'O'];
    private const STATUS_ASAL_SEKOLAH_OPTIONS = ['A', 'B', 'C', 'Belum Terakreditasi'];
    private const UKURAN_BAJU_OPTIONS = ['S', 'M', 'L', 'XL', 'XXL'];
    private const JENIS_DOKUMEN_OPTIONS = ['Ijazah SMP', 'Rapot (2 semester akhir)', 'Kartu Keluarga', 'Akta Kelahiran', 'Pas Foto'];
    private const JENIS_DOKUMEN_LIMITS = [
        'Ijazah SMP' => 1,
        'Rapot (2 semester akhir)' => 2,
        'Kartu Keluarga' => 1,
        'Akta Kelahiran' => 1,
        'Pas Foto' => 1,
    ];
    private const DIGIT_ONLY_FIELDS = [
        'NISN_CALON' => 'NISN calon',
        'NIK_CALON' => 'NIK calon',
        'NO_HP_CALON' => 'nomor HP calon',
        'RT_CALON' => 'RT calon',
        'RW_CALON' => 'RW calon',
        'KODE_POS_CALON' => 'kode pos calon',
    ];

    private array $digitOnlyFieldErrors = [];

    protected function prepareForValidation(): void
    {
        foreach (self::DIGIT_ONLY_FIELDS as $field => $label) {
            $value = (string) $this->input($field, '');
            if ($value !== '' && preg_match('/\D/', $value) === 1) {
                $this->digitOnlyFieldErrors[$field] = "$label hanya boleh berisi angka";
            }
        }

        $this->merge([
            'NAMA_CALON' => strip_tags(trim($this->NAMA_CALON)),
            'TEMPAT_LAHIR_CALON' => strip_tags(trim($this->TEMPAT_LAHIR_CALON)),
            'EMAIL_CALON_SISWA' => strtolower(trim($this->EMAIL_CALON_SISWA)),
            'ASAL_SEKOLAH' => strip_tags(trim($this->ASAL_SEKOLAH)),

            'NISN_CALON' => preg_replace('/[^0-9]/', '', $this->NISN_CALON),
            'NIK_CALON' => preg_replace('/[^0-9]/', '', $this->NIK_CALON),
            'NO_HP_CALON' => preg_replace('/[^0-9]/', '', $this->NO_HP_CALON),
            'KODE_POS_CALON' => preg_replace('/[^0-9]/', '', $this->KODE_POS_CALON),

            'RT_CALON' => $this->RT_CALON ? str_pad(preg_replace('/[^0-9]/', '', $this->RT_CALON), 3, '0', STR_PAD_LEFT) : null,
            'RW_CALON' => $this->RW_CALON ? str_pad(preg_replace('/[^0-9]/', '', $this->RW_CALON), 3, '0', STR_PAD_LEFT) : null,
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'NAMA_CALON' => 'required|string|max:255',
            'EMAIL_CALON_SISWA' => [
                'required',
                'string',
                'email',
                'max:100',
                Rule::unique('mst_calon_siswa', 'EMAIL_CALON_SISWA')
                    ->ignore($this->user()?->KODE_CALON, 'KODE_CALON'),
            ],
            'NISN_CALON' => [
                'required',
                'digits:10',
                Rule::unique('mst_calon_siswa', 'NISN_CALON')
                    ->ignore($this->user()?->KODE_CALON, 'KODE_CALON'),
            ],
            'TGL_LAHIR_CALON' => 'required|date',
            'GENDER_CALON' => ['required', 'string', Rule::in(self::GENDER_OPTIONS)],
            'TEMPAT_LAHIR_CALON' => 'required|string|max:100',
            'NO_HP_CALON' => 'required|string|min:10|max:15',
            'GOLDAR_CALON' => ['nullable', 'string', Rule::in(self::GOLDAR_OPTIONS)],
            'ALAMAT_JALAN_CALON' => 'required|string|max:100',
            'RT_CALON' => 'required|string|size:3',
            'RW_CALON' => 'required|string|size:3',
            'KELURAHAN_CALON' => 'required|string|max:100',
            'KECAMATAN_CALON' => 'required|string|max:100',
            'KOTA_KAB_CALON' => 'required|string|max:100',
            'PROVINSI_CALON' => 'required|string|max:50',
            'KODE_POS_CALON' => 'required|digits:5',
            'STATUS_TINGGAL' => 'required|string|max:100',
            'NIK_CALON' => [
                'required',
                'digits:16',
                Rule::unique('mst_calon_siswa', 'NIK_CALON')
                    ->ignore($this->user()?->KODE_CALON, 'KODE_CALON'),
            ],
            'AGAMA_CALON' => ['required', 'string', Rule::in(self::AGAMA_OPTIONS)],
            'ASAL_SEKOLAH' => 'required|string|max:255',
            'ALAMAT_ASAL_SEKOLAH' => 'required|string|max:255',
            'STATUS_ASAL_SEKOLAH' => ['required', 'string', Rule::in(self::STATUS_ASAL_SEKOLAH_OPTIONS)],
            'NAMA_AYAH' => 'required|string|max:255',
            'NAMA_IBU' => 'required|string|max:255',
            'NAMA_WALI' => 'nullable|string|max:255',
            'PEKERJAAN_AYAH' => 'required|string|max:255',
            'PEKERJAAN_IBU' => 'required|string|max:255',
            'PENGHASILAN_AYAH' => 'bail|required|numeric|min:0',
            'PENGHASILAN_IBU' => 'bail|required|numeric|min:0',
            'JUMLAH_PENGHASILAN_ORTU' => 'bail|required|numeric|min:0',
            'JARAK_RUMAH' => 'required|string|max:100',
            'JENIS_TRANSPORTASI' => 'nullable|string|max:100',
            'ALAMAT_WALI' => 'nullable|string|max:255',
            'PEKERJAAN_WALI' => 'nullable|string|max:255',

            'JALUR_PENDAF' => 'bail|required|integer|exists:ref_jalur_pendaftaran,ID_JALUR_PENDAFTARAN',
            'BAYAR_SPS' => 'bail|required|numeric|min:0',
            'NILAI_BHS_INDO' => 'bail|required|numeric|between:0,100',
            'NILAI_BHS_ING' => 'bail|required|numeric|between:0,100',
            'NILAI_MTK' => 'bail|required|numeric|between:0,100',
            'NILAI_IPA' => 'bail|required|numeric|between:0,100',
            'UKURAN_BAJU' => ['required', 'string', Rule::in(self::UKURAN_BAJU_OPTIONS)],
            'PILIHAN_PRODI' => ['required', 'string', Rule::exists('ref_program_keahlian', 'NAMA_PROG_KEAHLIAN')],
            'SUMBER_INFO' => 'required|string|max:100',
            'ALASAN_DAFTAR' => 'required|string|max:255',
            'ALASAN_PRODI' => 'required|string|max:255',
            'HOBI' => 'required|string|max:255',
            'CITA_CITA' => 'required|string|max:255',
            'ORANG_DIHORMATI' => 'nullable|string|max:100',
            'ORGANISASI_DIIKUTI' => 'nullable|string|max:255',

            'dokumen' => 'required|array|min:1',
            'dokumen.*.NAMA_DOKUMEN' => 'required|string|max:100',
            'dokumen.*.JENIS_DOKUMEN' => ['required', 'string', Rule::in(self::JENIS_DOKUMEN_OPTIONS)],
            'dokumen.*.FILE_DOKUMEN' => 'required_without:dokumen.*.LINK_DOKUMEN_CALON_EXISTING|nullable|file|max:2048',
            'dokumen.*.LINK_DOKUMEN_CALON_EXISTING' => 'nullable|string',

            'prestasi' => 'nullable|array',
            'prestasi.*.JENIS_PRESTASI' => 'required_with:prestasi|string|max:100',
            'prestasi.*.NAMA_PRESTASI' => 'required_with:prestasi|string|max:255',
        ];
    }

    public function messages(): array
    {
        return [
            'required' => ':attribute wajib diisi',
            'required_with' => ':attribute wajib diisi',
            'string' => ':attribute tidak valid',
            'integer' => ':attribute harus berupa angka bulat',
            'numeric' => ':attribute harus berupa angka',
            'email' => ':attribute harus berupa email yang valid',
            'date' => ':attribute tidak valid',
            'array' => ':attribute tidak valid',
            'exists' => ':attribute tidak ditemukan',
            'unique' => ':attribute sudah digunakan oleh pendaftar lain',
            'digits' => ':attribute harus :digits digit',
            'NISN_CALON.unique' => 'NISN sudah digunakan oleh calon siswa lain',
            'NIK_CALON.unique' => 'NIK sudah digunakan oleh calon siswa lain',
            'KODE_POS_CALON.digits' => 'kode pos calon harus :digits digit',
            'NO_HP_CALON.min' => 'nomor HP calon minimal :min digit',
            'min.numeric' => ':attribute minimal :min',
            'min.string' => ':attribute minimal :min karakter',
            'between.numeric' => ':attribute harus di antara :min sampai :max',
            'size.string' => ':attribute harus :size karakter',
            'max.string' => ':attribute maksimal :max karakter',
            'max.file' => ':attribute maksimal 2 MB',
            'file' => ':attribute harus berupa file',
            'mimes' => ':attribute harus berupa file PDF',
            'dokumen.*.FILE_DOKUMEN.max' => 'file dokumen maksimal 2 MB',
            'dokumen.*.FILE_DOKUMEN.mimes' => 'file dokumen harus berupa file PDF',
            'dokumen.*.FILE_DOKUMEN.file' => 'file dokumen harus berupa file',
            'in' => ':attribute tidak valid',
        ];
    }

    public function attributes(): array
    {
        return [
            'JALUR_PENDAF' => 'jalur pendaftaran',
            'UKURAN_BAJU' => 'ukuran baju',
            'dokumen' => 'dokumen pendaftaran',
            'dokumen.*.NAMA_DOKUMEN' => 'nama dokumen',
            'dokumen.*.JENIS_DOKUMEN' => 'jenis dokumen',
            'dokumen.*.FILE_DOKUMEN' => 'file dokumen',
            'prestasi' => 'prestasi calon siswa',
            'prestasi.*.JENIS_PRESTASI' => 'jenis prestasi',
            'prestasi.*.NAMA_PRESTASI' => 'nama prestasi',
            'NAMA_CALON' => 'nama calon',
            'EMAIL_CALON_SISWA' => 'email calon',
            'NISN_CALON' => 'NISN calon',
            'TGL_LAHIR_CALON' => 'tanggal lahir calon',
            'GENDER_CALON' => 'jenis kelamin',
            'TEMPAT_LAHIR_CALON' => 'tempat lahir calon',
            'NO_HP_CALON' => 'nomor HP calon',
            'RT_CALON' => 'RT calon',
            'RW_CALON' => 'RW calon',
            'KODE_POS_CALON' => 'kode pos calon',
            'STATUS_TINGGAL' => 'status tinggal',
            'JARAK_RUMAH' => 'jarak rumah',
            'NIK_CALON' => 'NIK calon',
            'PENGHASILAN_AYAH' => 'penghasilan ayah',
            'PENGHASILAN_IBU' => 'penghasilan ibu',
            'JUMLAH_PENGHASILAN_ORTU' => 'jumlah penghasilan orang tua',
            'BAYAR_SPS' => 'bayar SPS',
            'NILAI_BHS_INDO' => 'nilai Bahasa Indonesia',
            'NILAI_BHS_ING' => 'nilai Bahasa Inggris',
            'NILAI_MTK' => 'nilai Matematika',
            'NILAI_IPA' => 'nilai IPA',
            'ALAMAT_ASAL_SEKOLAH' => 'alamat asal sekolah',
            'ALASAN_PRODI' => 'alasan memilih prodi',
            'HOBI' => 'hobi',
            'CITA_CITA' => 'cita-cita',
            'SUMBER_INFO' => 'sumber info',
            'ALASAN_DAFTAR' => 'alasan daftar',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            foreach ($this->digitOnlyFieldErrors as $field => $message) {
                $validator->errors()->add($field, $message);
            }

            $dokumens = $this->input('dokumen', []);

            if (!is_array($dokumens)) {
                return;
            }

            foreach ($dokumens as $index => $dokumen) {
                if (!is_array($dokumen)) {
                    continue;
                }

                $file = $this->file("dokumen.$index.FILE_DOKUMEN");
                $hasAnyValue = filled($dokumen['NAMA_DOKUMEN'] ?? null)
                    || filled($dokumen['JENIS_DOKUMEN'] ?? null)
                    || filled($dokumen['LINK_DOKUMEN_CALON_EXISTING'] ?? null)
                    || $file !== null;

                if (!$hasAnyValue) {
                    continue;
                }

                if (!filled($dokumen['NAMA_DOKUMEN'] ?? null)) {
                    $validator->errors()->add("dokumen.$index.NAMA_DOKUMEN", 'nama dokumen wajib diisi');
                }

                if (!filled($dokumen['JENIS_DOKUMEN'] ?? null)) {
                    $validator->errors()->add("dokumen.$index.JENIS_DOKUMEN", 'jenis dokumen wajib diisi');
                }

                if ($file === null && !filled($dokumen['LINK_DOKUMEN_CALON_EXISTING'] ?? null)) {
                    $validator->errors()->add("dokumen.$index.FILE_DOKUMEN", 'file dokumen wajib diisi');
                }

                if ($file !== null && filled($dokumen['JENIS_DOKUMEN'] ?? null)) {
                    $this->validateDokumenFileType($validator, $index, $dokumen['JENIS_DOKUMEN'], $file);
                }
            }

            $uploadedDocumentTypes = collect($dokumens)
                ->filter(function ($dokumen, $index) {
                    if (!is_array($dokumen)) {
                        return false;
                    }

                    return $this->file("dokumen.$index.FILE_DOKUMEN") !== null
                        || filled($dokumen['LINK_DOKUMEN_CALON_EXISTING'] ?? null);
                })
                ->pluck('JENIS_DOKUMEN')
                ->filter()
                ->unique()
                ->all();
            $missingDocumentTypes = array_values(array_diff(
                self::JENIS_DOKUMEN_OPTIONS,
                $uploadedDocumentTypes,
            ));

            if ($missingDocumentTypes !== []) {
                $validator->errors()->add(
                    'dokumen',
                    'Jenis dokumen yang belum diunggah: '.implode(', ', $missingDocumentTypes),
                );
            }

            $this->validateDokumenTypeLimits($validator, $dokumens);
        });
    }

    private function validateDokumenTypeLimits(Validator $validator, array $dokumens): void
    {
        $indexesByType = [];

        foreach ($dokumens as $index => $dokumen) {
            $type = is_array($dokumen) ? ($dokumen['JENIS_DOKUMEN'] ?? null) : null;

            if (filled($type)) {
                $indexesByType[$type][] = $index;
            }
        }

        foreach (self::JENIS_DOKUMEN_LIMITS as $type => $limit) {
            foreach (array_slice($indexesByType[$type] ?? [], $limit) as $index) {
                $validator->errors()->add(
                    "dokumen.$index.JENIS_DOKUMEN",
                    "$type maksimal dapat dipilih $limit kali",
                );
            }
        }
    }

    private function validateDokumenFileType(Validator $validator, int $index, string $jenisDokumen, $file): void
    {
        $extension = strtolower($file->getClientOriginalExtension());
        $mimeType = strtolower((string) $file->getMimeType());

        if ($jenisDokumen === 'Pas Foto') {
            if (!in_array($extension, ['jpg', 'jpeg', 'png'], true) || !in_array($mimeType, ['image/jpeg', 'image/png'], true)) {
                $validator->errors()->add("dokumen.$index.FILE_DOKUMEN", 'pas foto harus berupa file JPG, JPEG, atau PNG');
            }

            return;
        }

        if ($extension !== 'pdf' || $mimeType !== 'application/pdf') {
            $validator->errors()->add("dokumen.$index.FILE_DOKUMEN", 'file dokumen harus berupa file PDF');
        }
    }
}
