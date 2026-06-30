<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class DtPembelianBahanBaku extends Model
{
    use HasFactory;

    protected $table = 'dt_pembelian_bahan_baku';

    protected $primaryKey = 'ID_DT_PEMBELIAN_BAHAN';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_BAHAN_BAKU',
        'ID_TR_PEMBELIAN_BAHAN',
        'JUMLAH_PEMBELIAN',
        'SATUAN_PEMBELIAN_BAHAN_BAKU',
        'HARGA_PEMBELIAN_BAHAN',
    ];

    protected $casts = [
        'JUMLAH_PEMBELIAN' => 'float',
        'HARGA_PEMBELIAN_BAHAN' => 'float',
    ];

    
    public function transaksi()
    {
        return $this->belongsTo(TrPembelianBahanBaku::class, 'ID_TR_PEMBELIAN_BAHAN', 'ID_TR_PEMBELIAN_BAHAN');
    }

    
    public function bahanBaku()
    {
        return $this->belongsTo(MstBahanBaku::class, 'ID_BAHAN_BAKU', 'ID_BAHAN_BAKU');
    }
}
