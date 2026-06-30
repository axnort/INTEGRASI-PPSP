<?php

namespace App\Http\Requests;

use App\Responses\ApiResponse;
use App\Rules\StrongPassword;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreKaryawanRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'id_unit' => ['required', 'integer'],
            'nip_karyawan' => ['required', 'string', 'max:20', 'unique:mst_karyawan,NIP_KARYAWAN'],
            'nama_karyawan' => ['required', 'string', 'max:50'],
            'nama_lengkap_gelar' => ['nullable', 'string', 'max:50'],
            'golongan_karyawan' => ['nullable', 'string', 'max:25'],
            'jabatan_fungsional' => ['nullable', 'string', 'max:25'],
            'tgl_masuk' => ['required', 'date'],
            'status_kepegawaian' => ['required', 'string', 'max:100'],
            'nik_karyawan' => ['required', 'string', 'size:16', 'unique:mst_karyawan,NIK_KARYAWAN'],
            'tempat_lahir_karyawan' => ['required', 'string', 'max:100'],
            'gender_karyawan' => ['required', 'in:L,P'],
            'tgl_lahir_karyawan' => ['required', 'date'],
            'alamat_karyawan' => ['required', 'string', 'max:255'],
            'no_hp_karyawan' => ['required', 'string', 'max:15'],
            'email_karyawan' => ['required', 'email', 'max:100', 'unique:mst_karyawan,EMAIL_KARYAWAN'],
            'password_karyawan' => ['required', 'string', 'confirmed', new StrongPassword()],
            'password_karyawan_confirmation' => ['required', 'string'],
            'pendidikan_terakhir_karyawan' => ['nullable', 'string', 'max:100'],
            'prodi_karyawan' => ['nullable', 'string', 'max:100'],
            'sertifikat_pendidik' => ['nullable', 'in:Ya,Tidak'],
            'foto_karyawan' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'id_unit.required' => 'Unit wajib dipilih.',

            'nip_karyawan.required' => 'NIP wajib diisi.',
            'nip_karyawan.max' => 'NIP maksimal 20 karakter.',
            'nip_karyawan.unique' => 'NIP sudah terdaftar.',

            'nama_karyawan.required' => 'Nama karyawan wajib diisi.',
            'nama_karyawan.max' => 'Nama karyawan maksimal 50 karakter.',

            'nama_lengkap_gelar.max' => 'Nama lengkap + gelar maksimal 50 karakter.',

            'golongan_karyawan.max' => 'Golongan maksimal 25 karakter.',
            'jabatan_fungsional.max' => 'Jabatan maksimal 25 karakter.',

            'tgl_masuk.required' => 'Tanggal masuk wajib diisi.',
            'tgl_masuk.date' => 'Tanggal masuk harus berupa tanggal yang valid.',

            'status_kepegawaian.required' => 'Status kepegawaian wajib diisi.',
            'status_kepegawaian.max' => 'Status kepegawaian maksimal 100 karakter.',

            'nik_karyawan.required' => 'NIK wajib diisi.',
            'nik_karyawan.size' => 'NIK harus 16 digit.',
            'nik_karyawan.unique' => 'NIK sudah terdaftar.',

            'tempat_lahir_karyawan.required' => 'Tempat lahir wajib diisi.',
            'tempat_lahir_karyawan.max' => 'Tempat lahir maksimal 100 karakter.',

            'gender_karyawan.required' => 'Gender wajib dipilih.',
            'gender_karyawan.in' => 'Gender harus L atau P.',

            'tgl_lahir_karyawan.required' => 'Tanggal lahir wajib diisi.',
            'tgl_lahir_karyawan.date' => 'Tanggal lahir harus berupa tanggal yang valid.',

            'alamat_karyawan.required' => 'Alamat wajib diisi.',
            'alamat_karyawan.max' => 'Alamat maksimal 255 karakter.',

            'no_hp_karyawan.required' => 'Nomor HP wajib diisi.',
            'no_hp_karyawan.max' => 'Nomor HP maksimal 15 karakter.',

            'email_karyawan.required' => 'Email wajib diisi.',
            'email_karyawan.email' => 'Format email tidak valid.',
            'email_karyawan.max' => 'Email maksimal 100 karakter.',
            'email_karyawan.unique' => 'Email sudah digunakan.',

            'password_karyawan.required' => 'Password wajib diisi.',
            'password_karyawan.string' => 'Password harus berupa teks.',
            'password_karyawan.confirmed' => 'Konfirmasi password tidak sesuai.',
            'password_karyawan_confirmation.required' => 'Konfirmasi password wajib diisi.',
            'password_karyawan_confirmation.string' => 'Konfirmasi password harus berupa teks.',

            'pendidikan_terakhir_karyawan.max' => 'Pendidikan maksimal 100 karakter.',
            'prodi_karyawan.max' => 'Program studi maksimal 100 karakter.',

            'sertifikat_pendidik.in' => 'Nilai sertifikat pendidik harus Ya atau Tidak.',

            'foto_karyawan.image' => 'File harus berupa gambar.',
            'foto_karyawan.mimes' => 'Gambar harus berformat jpg, jpeg, atau png.',
            'foto_karyawan.max' => 'Ukuran gambar maksimal 2MB.',
        ];
    }

    // public function failedValidation(Validator $validator)
    // {
    //     throw new HttpResponseException(ApiResponse::error("Error Validasi", 422, $validator->errors()));
    // }
}
