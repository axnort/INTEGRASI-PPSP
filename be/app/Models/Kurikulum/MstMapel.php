<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstKurikulum;
use App\Models\Kurikulum\MstTingkat;
use App\Models\Kurikulum\RefProgramKeahlian;
use App\Models\Kurikulum\RefKonsentrasiKeahlian;
use App\Models\Kurikulum\TrJadwal;
use App\Models\Kurikulum\DtNilai;
use App\Models\Kurikulum\TrRapor;
use App\Models\Kurikulum\RefTa;
use Illuminate\Support\Facades\DB;

class MstMapel extends Model
{
    use HasFactory;

    protected $table = 'mst_mapel';
    protected $primaryKey = 'KODE_MAPEL';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'ID_TINGKAT',
        'ID_KURIKULUM',
        'ID_PROG_KEAHLIAN',
        'ID_KONSENTRASI_KEAHLIAN',
        'KODE_TA',
        'KATEGORI_KEJURUAN',
        'NAMA_MAPEL',
        'JP',
        'TOTAL_JP',
        'FASE',
        'IS_DELETE'
    ];

    public function kurikulum()
    {
        return $this->belongsTo(MstKurikulum::class, 'ID_KURIKULUM');
    }

    public function tingkat()
    {
        return $this->belongsTo(MstTingkat::class, 'ID_TINGKAT');
    }

    public function programKeahlian()
    {
        return $this->belongsTo(RefProgramKeahlian::class, 'ID_PROG_KEAHLIAN');
    }

    public function konsentrasiKeahlian()
    {
        return $this->belongsTo(RefKonsentrasiKeahlian::class, 'ID_KONSENTRASI_KEAHLIAN');
    }

    public function guruMapel(){
        return $this->hasMany(GuruMapel::class, 'KODE_MAPEL');
    }

    public function jadwal()
    {
        return $this->hasMany(TrJadwal::class, 'KODE_MAPEL');
    }

    public function nilai()
    {
        return $this->hasMany(DtNilai::class, 'KODE_MAPEL');
    }

    public function rapor()
    {
        return $this->hasMany(TrRapor::class, 'KODE_MAPEL');
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(RefTa::class, 'KODE_TA');
    }

    // auto generate id
    protected static function booted()
    {
        static::creating(function ($model) {
            DB::transaction(function () use ($model) {
                $maxNumber = DB::table('mst_mapel')
                    ->lockForUpdate()
                    ->selectRaw("MAX(CAST(SUBSTRING(KODE_MAPEL, 3) AS UNSIGNED)) as max_number")
                    ->value('max_number');

                $next = ((int) $maxNumber) + 1;

                $model->KODE_MAPEL = 'MP' . str_pad($next, 3, '0', STR_PAD_LEFT);
            });
        });
    }
}
