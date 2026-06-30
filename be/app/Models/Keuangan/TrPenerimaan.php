<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;
use App\Models\Karyawan;

class TrPenerimaan extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tr_penerimaan';
    protected $primaryKey = 'ID_TR_PENERIMAAN';
    public $timestamps = false;

    protected $casts = [
        'TANGGAL_TR_PENERIMAAN' => 'datetime',
    ];

    protected $fillable = [
        'ID_TR_PENERIMAAN',
        'ID_REF_PENERIMAAN',
        'ID_REF_DANA',
        'DESKRIPSI_TR_PENERIMAAN',
        'TANGGAL_TR_PENERIMAAN',
        'JUMLAH_TR_PENERIMAAN',
        'NIP_PENERIMA',
    ];

    public function refPenerimaan()
    {
        return $this->belongsTo(RefPenerimaan::class, 'ID_REF_PENERIMAAN', 'ID_REF_PENERIMAAN');
    }

    //Ini sumber dana sama penerima lom ku cek met relasinya
    
    public function sumberDana()
    {
        return $this->belongsTo(RefSumberDana::class, 'ID_REF_DANA', 'ID_REF_DANA');
    }

    public function penerima()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_PENERIMA', 'NIP_KARYAWAN');
    }
}
