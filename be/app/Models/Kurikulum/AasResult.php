<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AasResult extends Model
{
    protected $table = 'aasresult';
    protected $primaryKey = 'aasResult_id';
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'label',
        'distance',
        'confidence',
        'bbox_x1',
        'bbox_y1',
        'bbox_x2',
        'bbox_y2',
        'status',
        'aasSession_id',
        'face_index',
    ];

    public function session(): BelongsTo
    {
        return $this->belongsTo(AasSession::class, 'aasSession_id', 'aasSession_id');
    }
}
