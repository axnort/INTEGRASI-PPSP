<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;
use App\Models\Karyawan;

class FpdAnggaran extends Model
{
    use HasManualAutoIncrement;

    protected $table = "fpd_anggaran";
    protected $primaryKey = "ID_FPD";
    protected $keyType = "int";
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = [
        "ID_PROGRAM_KERJA",
        "TGL_FPD",
        "NOMINAL_ANGGARAN",
        "NOMINAL_FPD",
        "NOMINAL_SISA",
        "NIP_VALIDATOR_FPD",
    ];

    protected $casts = [
        "TGL_FPD" => "date",
        "NOMINAL_ANGGARAN" => "float",
        "NOMINAL_FPD" => "float",
        "NOMINAL_SISA" => "float",
    ];

    public function programKerja()
    {
        return $this->belongsTo(
            MstProgramKerja::class,
            "ID_PROGRAM_KERJA",
            "ID_PROGRAM_KERJA",
        );
    }

    public function validator()
    {
        return $this->belongsTo(
            Karyawan::class,
            "NIP_VALIDATOR_FPD",
            "NIP_KARYAWAN",
        );
    }

    public function detailFpds()
    {
        return $this->hasMany(DtlFpd::class, "ID_FPD", "ID_FPD");
    }

    public function getStatusAttribute(): string
    {
        $hasTrPm = null;

        if (
            $this->relationLoaded("programKerja") &&
            $this->programKerja &&
            $this->programKerja->relationLoaded("trPms")
        ) {
            $hasTrPm = $this->programKerja->trPms->isNotEmpty();
        }

        if (
            is_null($hasTrPm) &&
            array_key_exists("tr_pms_count", $this->attributes)
        ) {
            $hasTrPm = (int) $this->attributes["tr_pms_count"] > 0;
        }

        if (is_null($hasTrPm)) {
            $hasTrPm =
                $this->programKerja && $this->programKerja->trPms()->exists();
        }

        if ($hasTrPm) {
            return "Dicairkan";
        }

        if (!empty($this->NIP_VALIDATOR_FPD)) {
            $validator = $this->relationLoaded("validator")
                ? $this->validator
                : $this->validator()->with("currentJabatan.jabatan")->first();

            $jabatanId = (int) ($validator?->currentJabatan?->ID_JABATAN ?? 0);
            if ($jabatanId === 2) {
                return "Di Acc Waka";
            }

            if ($jabatanId === 3) {
                return "Di Acc Bendahara";
            }

            if ($jabatanId === 1) {
                return "Disetujui";
            }

            $jabatan = strtolower(
                $validator?->currentJabatan?->jabatan?->DESKRIPSI_JABATAN ?? "",
            );

            if (
                str_contains($jabatan, "waka") ||
                str_contains($jabatan, "wakil kepala")
            ) {
                return "Di Acc Waka";
            }

            if (str_contains($jabatan, "bendahara")) {
                return "Di Acc Bendahara";
            }

            if (
                str_contains($jabatan, "kepala sekolah") ||
                str_contains($jabatan, "kepsek")
            ) {
                return "Disetujui";
            }

            return "Di Acc Waka";
        }

        if (array_key_exists("detail_fpds_count", $this->attributes)) {
            return (int) $this->attributes["detail_fpds_count"] > 0
                ? "Diajukan"
                : "Draft";
        }

        if ($this->detailFpds()->exists()) {
            return "Diajukan";
        }

        return "Draft";
    }

    public function scopeByPeriode($query, ?string $from, ?string $to)
    {
        if ($from) {
            $query->whereDate("TGL_FPD", ">=", $from);
        }
        if ($to) {
            $query->whereDate("TGL_FPD", "<=", $to);
        }
        return $query;
    }

    public function scopeByProgker($query, int $idProgker)
    {
        return $query->where("ID_PROGRAM_KERJA", $idProgker);
    }

    public function scopeByPemohon($query, string $nip)
    {
        return $query->whereHas("programKerja", function ($q) use ($nip) {
            $q->where("NIP_PENANGGUNG_JAWAB", $nip);
        });
    }

    public function isEditable(): bool
    {
        return in_array($this->status, ["Draft", "Diajukan"]);
    }

    public function isDeletable(): bool
    {
        return in_array($this->status, ["Draft", "Diajukan"]);
    }

    public function isValidatable(): bool
    {
        return in_array(
            $this->status,
            ["Diajukan", "Di Acc Waka", "Di Acc Bendahara"],
            true,
        );
    }
}
