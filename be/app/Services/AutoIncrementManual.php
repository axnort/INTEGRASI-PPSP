<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class AutoIncrementManual
{
    public static function generateId($table, $column)
    {
        $max = DB::table($table)->max($column);
        return $max ? $max + 1 : 1;
    }
}