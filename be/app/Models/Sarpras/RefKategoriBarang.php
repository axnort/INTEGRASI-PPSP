<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class RefKategoriBarang extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'ref_kategori_barang';
    protected $primaryKey = 'ID_KAT_BARANG';

    protected $fillable = [
        'ID_KAT_BARANG',
        'NAMA_KAT_BARANG',
        'IS_DELETE',
    ];

    public function inventaris()
    {
        return $this->hasMany(MstInventaris::class, 'ID_KAT_BARANG', 'ID_KAT_BARANG');
    }
}
