<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\Kurikulum\TrJadwal;
use App\Models\Kurikulum\AasResult;

class AasSession extends Model
{
    protected $table = 'aassession';
    protected $primaryKey = 'aasSession_id';
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'outputPath',
        'ID_TR_JADWAL',
        'elapsedTime',
        'errorMessage',
    ];

    public function jadwal(): BelongsTo
    {
        return $this->belongsTo(TrJadwal::class, 'ID_TR_JADWAL', 'ID_TR_JADWAL');
    }

    public function results(): HasMany
    {
        return $this->hasMany(AasResult::class, 'aasSession_id', 'aasSession_id');
    }
}
