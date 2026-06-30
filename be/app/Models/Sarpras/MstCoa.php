<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class MstCoa extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'mst_coa';
    protected $primaryKey = 'ID_MASTER_COA';

    protected $fillable = [
        'MST_ID_MASTER_COA',
        'KODE_COA',
        'DESKRIPSI_COA',
        'IS_DELETE',
    ];

    public function parentCoa()
    {
        return $this->belongsTo(MstCoa::class, 'MST_ID_MASTER_COA', 'ID_MASTER_COA');
    }

    public function childCoa()
    {
        return $this->hasMany(MstCoa::class, 'MST_ID_MASTER_COA', 'ID_MASTER_COA');
    }

    public function refPembelians()
    {
        return $this->hasMany(RefPembelian::class, 'KODE_COA', 'KODE_COA');
    }
}
