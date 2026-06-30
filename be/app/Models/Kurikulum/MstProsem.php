<?php

namespace App\Models\Kurikulum;
use Illuminate\Database\Eloquent\Model;
use App\Models\Kurikulum\MstProta;

class MstProsem extends Model
{
    protected $table = 'mst_prosem';
    protected $primaryKey = 'ID_PROSEM';
    public $incrementing = true;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_PROSEM',
        'ID_PROTA',
        'SEMESTER_PROSEM',
        'ALOKASI_SEMESTER',
        'ALOKASI_BULAN',
        'ALOKASI_MINGGU',
        'NIP_VALIDATOR_PROSEM',
        'STATUS_PROSEM',
    ];

    protected $appends = ['jadwal_prosem'];

    public function prota()
    {
        return $this->belongsTo(MstProta::class, 'ID_PROTA');
    }

    // buat export
    public function getAtpAttribute()
    {
        return $this->prota?->atp;
    }

    public function getMapelAttribute()
    {
        return $this->prota?->mapel;
    }

    public function getJadwalProsemAttribute()
    {
        $raw = $this->attributes['ALOKASI_BULAN'] ?? null;

        if (! $raw && ! ($this->attributes['ALOKASI_MINGGU'] ?? null)) {
            return [];
        }

        if ($raw && str_starts_with(trim($raw), '[')) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                return array_map(fn ($item) => [
                    'ALOKASI_BULAN' => $item['bulan'] ?? $item['ALOKASI_BULAN'] ?? '',
                    'ALOKASI_MINGGU' => (int) ($item['minggu'] ?? $item['ALOKASI_MINGGU'] ?? 0),
                ], $decoded);
            }
        }

        if ($raw && str_contains($raw, ':')) {
            $reverseMap = [
                1 => 'Januari',
                2 => 'Februari',
                3 => 'Maret',
                4 => 'April',
                5 => 'Mei',
                6 => 'Juni',
                7 => 'Juli',
                8 => 'Agustus',
                9 => 'September',
                10 => 'Oktober',
                11 => 'November',
                12 => 'Desember',
            ];
            $result = [];

            foreach (explode(';', $raw) as $monthData) {
                if ($monthData === '') {
                    continue;
                }

                $parts = explode(':', $monthData);
                if (count($parts) !== 2) {
                    continue;
                }

                $bulanKey = $parts[0];
                $bulanName = is_numeric($bulanKey) && isset($reverseMap[(int) $bulanKey])
                    ? $reverseMap[(int) $bulanKey]
                    : $bulanKey;

                foreach (explode(',', $parts[1]) as $minggu) {
                    if (is_numeric($minggu)) {
                        $result[] = [
                            'ALOKASI_BULAN' => $bulanName,
                            'ALOKASI_MINGGU' => (int) $minggu,
                        ];
                    }
                }
            }

            return $result;
        }

        return [[
            'ALOKASI_BULAN' => $raw,
            'ALOKASI_MINGGU' => (int) ($this->attributes['ALOKASI_MINGGU'] ?? 0),
        ]];
    }

    public function setJadwalProsemAttribute($value)
    {
        if (! is_array($value) || count($value) === 0) {
            $this->attributes['ALOKASI_BULAN'] = NULL;
            $this->attributes['ALOKASI_MINGGU'] = NULL;
            return;
        }

        $monthMap = [
            'Januari' => 1,
            'Februari' => 2,
            'Maret' => 3,
            'April' => 4,
            'Mei' => 5,
            'Juni' => 6,
            'Juli' => 7,
            'Agustus' => 8,
            'September' => 9,
            'Oktober' => 10,
            'November' => 11,
            'Desember' => 12,
        ];

        $grouped = [];
        foreach ($value as $item) {
            $bulan = $item['ALOKASI_BULAN'] ?? $item['bulan'] ?? '';
            $minggu = (int) ($item['ALOKASI_MINGGU'] ?? $item['minggu'] ?? 0);

            if (! $bulan || $minggu < 1) {
                continue;
            }

            $bulanKey = $monthMap[$bulan] ?? $bulan;
            $grouped[$bulanKey] ??= [];

            if (! in_array($minggu, $grouped[$bulanKey], true)) {
                $grouped[$bulanKey][] = $minggu;
            }
        }

        $parts = [];
        foreach ($grouped as $bulanKey => $minggus) {
            sort($minggus);
            $parts[] = $bulanKey . ':' . implode(',', $minggus);
        }

        $this->attributes['ALOKASI_BULAN'] = substr(implode(';', $parts), 0, 100);
        $this->attributes['ALOKASI_MINGGU'] = null;
    }
}
