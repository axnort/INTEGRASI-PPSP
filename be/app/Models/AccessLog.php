<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table('access_log', key: 'ID_ACCESS_LOG', keyType: 'integer', timestamps: false)]
class AccessLog extends Model
{
    use HasFactory;

    protected $perPage = 10;
    protected $fillable = [
        'START_LOGIN',
        'END_LOGIN',
        'USERNAME',
        'ROLE',
    ];

    protected function casts(): array
    {
        return [
            'START_LOGIN' => 'datetime',
            'END_LOGIN' => 'datetime',
        ];
    }

    public function activities(): HasMany
    {
        return $this->hasMany(ActivityLog::class, 'ID_ACCESS_LOG');
    }

    public function karyawan(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'USERNAME', 'NIP_KARYAWAN');
    }
}
