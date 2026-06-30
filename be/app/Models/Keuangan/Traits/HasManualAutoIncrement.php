<?php

namespace App\Models\Keuangan\Traits;

trait HasManualAutoIncrement
{
    /**
     * Initialize the trait — called automatically on model instantiation.
     * Disables Eloquent auto-increment so manually-set IDs are preserved.
     */
    public function initializeHasManualAutoIncrement()
    {
        $this->incrementing = false;
    }

    /**
     * Boot the trait to handle the creating event.
     */
    protected static function bootHasManualAutoIncrement()
    {
        static::creating(function ($model) {
            $keyName = $model->getKeyName();
            
            // Jika ID kosong, kita auto increment secara manual
            if (empty($model->{$keyName})) {
                $maxId = static::max($keyName) ?? 0;
                $model->{$keyName} = $maxId + 1;
            }
        });
    }
}
