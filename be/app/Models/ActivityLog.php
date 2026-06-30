<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table('activity_log', key: 'ID_ACTIVITY_LOG', keyType: 'integer', timestamps: false)]
class ActivityLog extends Model
{
    /** @use HasFactory<\Database\Factories\ActivityLogFactory> */
    use HasFactory;

    protected $perPage = 10;

    protected $fillable = [
        'ID_ACCESS_LOG',
        'EVENT_TIME',
        'ACTOR_USERNAME',
        'ACTOR_ROLE',
        'ACTIVITY_NAME',
        'RELATED_DATA',
        'ACTIVITY_DESCRIPTION'
    ];

    protected function casts(): array
    {
        return [
            'EVENT_TIME' => 'datetime',
        ];
    }

    public function accessLog(): BelongsTo
    {
        return $this->belongsTo(AccessLog::class, 'ID_ACCESS_LOG', 'ID_ACCESS_LOG');
    }
}
