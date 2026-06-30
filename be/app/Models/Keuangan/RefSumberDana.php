<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefSumberDana extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_sumber_dana';
    protected $primaryKey = 'ID_REF_DANA';
    public $timestamps = false;

    protected $fillable = [
        'REF_ID_REF_DANA',
        'DESKRIPSI_SUMBER_DANA',
    ];

    public function parent()
    {
        return $this->belongsTo(RefSumberDana::class, 'REF_ID_REF_DANA', 'ID_REF_DANA');
    }

    public function children()
    {
        return $this->hasMany(RefSumberDana::class, 'REF_ID_REF_DANA', 'ID_REF_DANA');
    }

    public function detailProgramKerjas()
    {
        return $this->hasMany(DtlProgramKerja::class, 'ID_REF_DANA', 'ID_REF_DANA');
    }

    public function trPenerimaans()
    {
        return $this->hasMany(TrPenerimaan::class, 'ID_REF_DANA', 'ID_REF_DANA');
    }

    public function hasBookkeepingUsage(): bool
    {
        return TrPm::whereIn(
            'ID_PROGRAM_KERJA',
            $this->detailProgramKerjas()->select('ID_PROGRAM_KERJA')
        )->exists();
    }

    public function hasUsage(): bool
    {
        return $this->detailProgramKerjas()->exists()
            || $this->trPenerimaans()->exists()
            || $this->hasBookkeepingUsage();
    }
}
