<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ProgramKeahlian extends Model
{
    use HasFactory;

    protected $table = 'ref_program_keahlian';
    protected $primaryKey = 'ID_PROG_KEAHLIAN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_KURIKULUM',
        'NAMA_PROG_KEAHLIAN',
    ];

    public function siswas()
    {
        return $this->hasMany(Siswa::class, 'ID_PROG_KEAHLIAN', 'ID_PROG_KEAHLIAN');
    }
}
