<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefPm extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_pm';
    protected $primaryKey = 'ID_REF_PM';
    public $timestamps = false;

    protected $fillable = [
        'ID_REF_PM',
        'REF_ID_REF_PM',
        'NAMA_PM',
        'DESKRIPSI_PM',
    ];

    /**
     * Relasi self-referential untuk struktur hierarkis pengeluaran mutu.
     */
    public function parent()
    {
        return $this->belongsTo(RefPm::class, 'REF_ID_REF_PM', 'ID_REF_PM');
    }

    /**
     * Relasi self-referential untuk child pengeluaran mutu.
     */
    public function children()
    {
        return $this->hasMany(RefPm::class, 'REF_ID_REF_PM', 'ID_REF_PM');
    }

    /**
     * Relasi ke TrPm.
     */
    public function trPms()
    {
        return $this->hasMany(TrPm::class, 'ID_REF_PM', 'ID_REF_PM');
    }

    /**
     * Cek apakah referensi PM sudah dipakai di transaksi (RKT/evaluasi).
     */
    public function hasUsage(): bool
    {
        return $this->trPms()->exists();
    }
}
