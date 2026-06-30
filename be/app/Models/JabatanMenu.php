<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Table(name: 'jabatan_menu', key: 'ID_HAK_AKSES', keyType: 'integer', timestamps: false)]
class JabatanMenu extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_JABATAN',
        'ID_SI_ROLE_MENU',
    ];
}
