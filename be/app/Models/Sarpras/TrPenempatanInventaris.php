<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Sarpras\MstInventaris;
use App\Models\Sarpras\MstRuang;

class TrPenempatanInventaris extends Model
{
    use HasFactory;

    public $timestamps = false;
    public $incrementing = false;

    protected $table = 'tr_penempatan_inventaris';
    protected $primaryKey = 'ID_PENEMPATAN';

    protected $fillable = [
        'ID_PENEMPATAN',
        'ID_INVENTARIS',
        'ID_RUANG',
        'TGL_PENEMPATAN',
    ];

    public function inventaris()
    {
        return $this->belongsTo(MstInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    public function ruang()
    {
        return $this->belongsTo(MstRuang::class, 'ID_RUANG', 'ID_RUANG');
    }
}
