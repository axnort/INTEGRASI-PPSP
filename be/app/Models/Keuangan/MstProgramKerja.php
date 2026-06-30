<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;
use App\Models\Karyawan;
use App\Models\Unit;

class MstProgramKerja extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'mst_program_kerja';
    protected $primaryKey = 'ID_PROGRAM_KERJA';
    public $timestamps = false;

    protected $casts = [
        'WAKTU_AWAL' => 'datetime',
        'WAKTU_AKHIR' => 'datetime',
    ];

    protected $fillable = [
        'ID_PROGRAM_KERJA',
        'ID_TA_ANGGARAN',
        'ID_UNIT',
        'ID_TAN',
        'ID_MASTER_COA',
        'ID_KEGIATAN',
        'TOTAL_PROGKER',
        'INDIKATOR',
        'SASARAN',
        'WAKTU_AWAL',
        'WAKTU_AKHIR',
        'KELUARAN_PROGKER',
        'PROGRAM_KERJA',
        'NIP_PENANGGUNG_JAWAB',
        'IS_DELETE',
        'NIP_VALIDATOR_PROGKER',
    ];

    public function scopeActive($query)
    {
        return $query->where(function ($q) {
            $q->whereNull('mst_program_kerja.IS_DELETE')->orWhere('mst_program_kerja.IS_DELETE', 0);
        });
    }

    /**
     * Relasi ke RefTahunAnggaran.
     */
    public function tahunAnggaran()
    {
        return $this->belongsTo(RefTahunAnggaran::class, 'ID_TA_ANGGARAN', 'ID_TA_ANGGARAN');
    }

    /**
     * Relasi ke Unit.
     */
    public function unit()
    {
        return $this->belongsTo(Unit::class, 'ID_UNIT', 'ID_UNIT');
    }

    /**
     * Relasi ke RefTan.
     */
    public function tahunAjaran()
    {
        return $this->belongsTo(RefTan::class, 'ID_TAN', 'ID_TAN');
    }

    /**
     * Relasi ke MstCoa.
     */
    public function coa()
    {
        return $this->belongsTo(MstCoa::class, 'ID_MASTER_COA', 'ID_MASTER_COA');
    }

    /**
     * Relasi ke MstKegiatan.
     */
    public function kegiatan()
    {
        return $this->belongsTo(MstKegiatan::class, 'ID_KEGIATAN', 'ID_KEGIATAN');
    }

    /**
     * Relasi ke Karyawan (penanggung jawab).
     */
    public function penanggungJawab()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_PENANGGUNG_JAWAB', 'NIP_KARYAWAN');
    }

    /**
     * Relasi ke Karyawan (validator RKT).
     */
    public function validatorProgramKerja()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_PROGKER', 'NIP_KARYAWAN');
    }

    /**
     * Relasi ke DtlProgramKerja.
     */
    public function detailProgramKerjas()
    {
        return $this->hasMany(DtlProgramKerja::class, 'ID_PROGRAM_KERJA', 'ID_PROGRAM_KERJA');
    }

    /**
     * Relasi ke FpdAnggaran.
     */
    public function fpdAnggarans()
    {
        return $this->hasMany(FpdAnggaran::class, 'ID_PROGRAM_KERJA', 'ID_PROGRAM_KERJA');
    }

    /**
     * Relasi ke TrPm.
     */
    public function trPms()
    {
        return $this->hasMany(TrPm::class, 'ID_PROGRAM_KERJA', 'ID_PROGRAM_KERJA');
    }

    public function hasUsage(): bool
    {
        return $this->detailProgramKerjas()->exists()
            || $this->fpdAnggarans()->exists()
            || $this->trPms()->exists();
    }

    public function getStatusAttribute(): string
    {
        $fast = array_key_exists('tr_pms_count', $this->attributes);

        if ($fast ? $this->attributes['tr_pms_count'] > 0 : $this->trPms()->exists()) {
            return 'Terkunci';
        }

        if (!empty($this->NIP_VALIDATOR_PROGKER)) {
            return 'Disetujui';
        }

        $validatedFpd = $this->relationLoaded('fpdAnggarans')
            ? $this->fpdAnggarans->first(fn ($f) => $f->NIP_VALIDATOR_FPD !== null)
            : $this->fpdAnggarans()->whereNotNull('NIP_VALIDATOR_FPD')->first();

        if ($validatedFpd?->NIP_VALIDATOR_FPD) {
            $validator = $this->relationLoaded('fpdAnggarans') && $validatedFpd->relationLoaded('validator')
                ? $validatedFpd->validator
                : $validatedFpd->validator;

            $jabatan = strtolower(
                $validator?->currentJabatan?->jabatan?->DESKRIPSI_JABATAN ?? ''
            );

            if (str_contains($jabatan, 'kepala sekolah') || str_contains($jabatan, 'kepsek')) {
                return 'Disetujui';
            }
            if (str_contains($jabatan, 'waka') || str_contains($jabatan, 'wakil kepala')) {
                return 'Di Acc Waka';
            }
            if (str_contains($jabatan, 'bendahara')) {
                return 'Di Acc Bendahara';
            }
        }

        if ($fast ? $this->attributes['detail_program_kerjas_count'] > 0 : $this->detailProgramKerjas()->exists()) {
            return 'Diajukan';
        }

        return 'Draft';
    }
}
