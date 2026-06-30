<?php 

namespace App\Models\Kurikulum; 

use Illuminate\Database\Eloquent\Model; 
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\MstKaryawan; 
use App\Models\Kurikulum\RefJabatanStr; 
use Illuminate\Support\Facades\DB; 
use App\Services\AutoIncrementManual; 

class TrJabatan extends Model{
    use HasFactory; 

    protected $table = 'tr_jabatan';

    protected $primaryKey = 'ID_TR_JABATAN';

    public $incrementing = false;

    protected $keyType = 'int';

    public $timestamps = false;

    protected $fillable = [
        'ID_JABATAN',
        'NIP_KARYAWAN', 
        'TGL_MULAI_JABATAN',
        'TGL_SELESAI_JABATAN',
        'NO_SK_JABATAN'
    ];

    public function jabatanStr(){
        return $this->belongsTo(RefJabatanStr::class, 'ID_JABATAN', 'ID_JABATAN'); 
    }

    public function karyawan(){
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN'); 
    }

    protected static function booted()
    {
        static::creating(function ($model) {
            DB::transaction(function () use ($model) {
                $model->ID_TR_JABATAN = AutoIncrementManual::generateId('tr_jabatan', 'ID_TR_JABATAN');
            });
        });
    }

}