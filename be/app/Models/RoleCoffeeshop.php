<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RoleCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'role_coffeeshop';
    protected $primaryKey = 'ID_ROLE_COFFEESHOP';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NAMA_ROLE_COFFEESHOP',
        'IS_DELETE',
    ];

    protected $casts = [
        'IS_DELETE' => 'boolean',
    ];

    public function jadwalCoffeeshop()
    {
        return $this->hasMany(JadwalCoffeeshop::class, 'ID_ROLE_COFFEESHOP', 'ID_ROLE_COFFEESHOP');
    }

    public function scopeNotDeleted(Builder $query): Builder
    {
        return $query->where(function (Builder $builder): void {
            $builder->whereNull('IS_DELETE')
                ->orWhere('IS_DELETE', false);
        });
    }
}
