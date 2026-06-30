<?php 

namespace App\Models\Kurikulum; 

use Illuminate\Database\Eloquent\Model; 
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\JabatanMenu; 
use App\Models\Kurikulum\TrJabatan; 
use Illuminate\Support\Facades\DB; 
use App\Services\AutoIncrementManual; 

class RefJabatanStr extends Model{
    use HasFactory; 

    protected $table = 'ref_jabatan_str';

    protected $primaryKey = 'ID_JABATAN';

    public $incrementing = false;

    protected $keyType = 'int';

    public $timestamps = false;

    protected $fillable = [
        'DESKRIPSI_JABATAN',
        'IS_VALID_JABATAN'
    ];

    public function jabatanMenu(){
        return $this->hasMany(JabatanMenu::class, 'ID_HAK_AKSES'); 
    }

    public function jabatan(){
        return $this->hasMany(TrJabatan::class, 'ID_JABATAN', "ID_JABATAN"); 
    }

    public function si_menu()
    {
        return $this->belongsToMany(
            \App\Models\SiMenu::class,
            'jabatan_menu',
            'ID_JABATAN',
            'ID_SI_ROLE_MENU',
            'ID_JABATAN',
            'ID_SI_ROLE_MENU'
        );
    }

    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_JABATAN = AutoIncrementManual::generateId('ref_jabatan_str', 'ID_JABATAN');
    //         });
    //     });
    // }

}