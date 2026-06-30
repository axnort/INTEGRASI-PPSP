<?php

namespace App\Models;

use App\Models\Kurikulum\GuruMapel;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Table(name: 'mst_karyawan', key: 'NIP_KARYAWAN', keyType: 'string', incrementing: false, timestamps: false)]
class Karyawan extends Authenticatable
{
    use HasFactory, Notifiable, HasApiTokens;

    protected $perPage = 10;

    protected $attributes = [
        'IS_DELETE' => false,
    ];

    protected $fillable = [
        'NIP_KARYAWAN',
        'NAMA_KARYAWAN',
        'NAMA_LENGKAP_GELAR',
        'GOLONGAN_KARYAWAN',
        'JABATAN_FUNGSIONAL',
        'TANGGAL_MASUK',
        'STATUS_KEPEGAWAIAN',
        'NIK_KARYAWAN',
        'TEMPAT_LAHIR_KARYAWAN',
        'GENDER_KARYAWAN',
        'TGL_LAHIR_KARYAWAN',
        'ALAMAT_KARYAWAN',
        'NO_HP_KARYAWAN',
        'EMAIL_KARYAWAN',
        'PASSWORD_KARYAWAN',
        'PEND_TERAKHIR_KARYAWAN',
        'PRODI_KARYAWAN',
        'SERTIFIKAT_PENDIDIK',
        'LINK_FOTO_KARYAWAN',
        'ID_UNIT',
    ];

    protected $hidden = [
        'PASSWORD_KARYAWAN',
    ];

    protected function casts(): array
    {
        return [
            'TANGGAL_MASUK' => 'date',
            'TGL_LAHIR_KARYAWAN' => 'date',
            'PASSWORD_KARYAWAN' => 'hashed',
        ];
    }

    public function getAuthIdentifierName()
    {
        return 'NIP_KARYAWAN';
    }

    public function getAuthIdentifier()
    {
        return $this->NIP_KARYAWAN;
    }

    public function getAuthPasswordName()
    {
        return 'PASSWORD_KARYAWAN';
    }

    public function getAuthPassword()
    {
        return $this->PASSWORD_KARYAWAN;
    }

    public function jabatanStr(): BelongsToMany
    {
        return $this->belongsToMany(
            JabatanStr::class,
            'tr_jabatan',
            'NIP_KARYAWAN',
            'ID_JABATAN',
            'NIP_KARYAWAN',
            'ID_JABATAN'
        )->withPivot('TGL_MULAI_JABATAN', 'TGL_SELESAI_JABATAN', 'NO_SK_JABATAN');
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class, 'ID_UNIT', 'ID_UNIT');
    }

    public function dokumenKaryawan(): HasMany
    {
        return $this->hasMany(DokumenKaryawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    public function getAccessibleMenus()
    {
        $today = now()->toDateString();

        return $this->jabatanStr()
            ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
            ->wherePivot('TGL_MULAI_JABATAN', '<=', $today)
            ->wherePivot('TGL_SELESAI_JABATAN', '>=', $today)
            ->with(['si_menu' => function ($query) {
                $query->where('mst_si_menu.IS_DELETE', false);
            }])
            ->get()
            ->pluck('si_menu')
            ->flatten()
            ->unique('ID_SI_ROLE_MENU')
            ->values();
    }

    /**
     * Get all active jabatan with their nested menus.
     * Each jabatan entry includes a 'menus' key containing only that role's menus.
     */
    public function getActiveJabatanWithMenus(): array
    {
        $today = now()->toDateString();

        $activeJabatan = $this->jabatanStr()
            ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
            ->wherePivot('TGL_MULAI_JABATAN', '<=', $today)
            ->wherePivot('TGL_SELESAI_JABATAN', '>=', $today)
            ->with(['si_menu' => function ($query) {
                $query->where('mst_si_menu.IS_DELETE', false);
            }])
            ->get();

        return $activeJabatan->map(function ($jabatan) {
            return [
                'id_jabatan' => $jabatan->ID_JABATAN,
                'deskripsi_jabatan' => $jabatan->DESKRIPSI_JABATAN,
                'pivot' => $jabatan->pivot ? [
                    'tgl_mulai_jabatan' => $jabatan->pivot->TGL_MULAI_JABATAN,
                    'tgl_selesai_jabatan' => $jabatan->pivot->TGL_SELESAI_JABATAN,
                    'no_sk_jabatan' => $jabatan->pivot->NO_SK_JABATAN,
                ] : null,
                'menus' => $jabatan->si_menu->map(function ($menu) {
                    return [
                        'id_si_role_menu' => $menu->ID_SI_ROLE_MENU,
                        'nama_menu' => $menu->NAMA_MENU,
                    ];
                })->values()->toArray(),
            ];
        })->values()->toArray();
    }

    public function getActiveJabatan(): array
    {
        $today = now()->toDateString();

        $activeJabatan = $this->jabatanStr()
            ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
            ->wherePivot('TGL_MULAI_JABATAN', '<=', $today)
            ->wherePivot('TGL_SELESAI_JABATAN', '>=', $today)
            ->with(['si_menu' => function ($query) {
                $query->where('mst_si_menu.IS_DELETE', false);
            }])
            ->get();

        return $activeJabatan->map(function ($jabatan) {
            return [
                'id_jabatan' => $jabatan->ID_JABATAN,
                'deskripsi_jabatan' => $jabatan->DESKRIPSI_JABATAN,
                'pivot' => $jabatan->pivot ? [
                    'tgl_mulai_jabatan' => $jabatan->pivot->TGL_MULAI_JABATAN,
                    'tgl_selesai_jabatan' => $jabatan->pivot->TGL_SELESAI_JABATAN,
                    'no_sk_jabatan' => $jabatan->pivot->NO_SK_JABATAN,
                ] : null,
            ];
        })->values()->toArray();
    }

    /**
     * Get accessible menus filtered to a specific jabatan ID.
     * Returns null if the jabatan is not active for this user.
     */
    public function getMenusForJabatan(int $jabatanId)
    {
        $today = now()->toDateString();

        $jabatan = $this->jabatanStr()
            ->where('ref_jabatan_str.ID_JABATAN', $jabatanId)
            ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
            ->wherePivot('TGL_MULAI_JABATAN', '<=', $today)
            ->wherePivot('TGL_SELESAI_JABATAN', '>=', $today)
            ->with(['si_menu' => function ($query) {
                $query->where('mst_si_menu.IS_DELETE', false);
            }])
            ->first();

        if (!$jabatan) {
            return null;
        }

        return $jabatan->si_menu
            ->unique('ID_SI_ROLE_MENU')
            ->values();
    }

    public function currentJabatan(): HasOne
    {
        $today = now()->toDateString();
        return $this->hasOne(Keuangan\TrJabatan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN')
            ->where('TGL_MULAI_JABATAN', '<=', $today)
            ->where(function ($q) use ($today) {
                $q->whereNull('TGL_SELESAI_JABATAN')
                    ->orWhere('TGL_SELESAI_JABATAN', '>=', $today);
            })
            ->latest('TGL_MULAI_JABATAN');
    }

    public function generateSignatureQrCode(): string
    {
        $signatureQrService = app(\App\Services\SignatureQrService::class);
        return $signatureQrService->generateQrCode('id_card', $this->NIP_KARYAWAN, $this->NIP_KARYAWAN, 'subject');
    }

    // Untuk ambil lesson plan
    public function guruMapel(): HasMany
    {
        return $this->hasMany(GuruMapel::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }
}
