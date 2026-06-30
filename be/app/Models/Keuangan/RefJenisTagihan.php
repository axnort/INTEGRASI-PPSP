<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefJenisTagihan extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_jenis_tagihan';
    protected $primaryKey = 'ID_JENIS_TAGIHAN';
    public $timestamps = false;

    protected $fillable = [
        'ID_JENIS_TAGIHAN',
        'DESKRIPSI_JENIS_TAGIHAN',
    ];

    public function tagihanSiswas()
    {
        return $this->hasMany(TagihanSiswa::class, 'ID_JENIS_TAGIHAN', 'ID_JENIS_TAGIHAN');
    }
}
