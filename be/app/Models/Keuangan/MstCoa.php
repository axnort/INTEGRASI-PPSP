<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;
use RuntimeException;

class MstCoa extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'mst_coa';
    protected $primaryKey = 'ID_MASTER_COA';
    public $timestamps = false;

    protected $fillable = [
        'ID_MASTER_COA',
        'MST_ID_MASTER_COA',
        'KODE_COA',
        'DESKRIPSI_COA',
        'IS_DELETE',
    ];

    public function scopeActive($query)
    {
        return $query->where(function ($q) {
            $q->whereNull('mst_coa.IS_DELETE')->orWhere('mst_coa.IS_DELETE', 0);
        });
    }

    /**
     * Relasi self-referential untuk struktur hierarkis COA.
     */
    public function parent()
    {
        return $this->belongsTo(MstCoa::class, 'MST_ID_MASTER_COA', 'ID_MASTER_COA');
    }

    /**
     * Relasi self-referential untuk child COA.
     */
    public function children()
    {
        return $this->hasMany(MstCoa::class, 'MST_ID_MASTER_COA', 'ID_MASTER_COA');
    }

    public function activeChildrenForTree()
    {
        return $this->children()
            ->active()
            ->orderBy('KODE_COA')
            ->get();
    }

    public function loadTreeChildren(array &$visited = []): self
    {
        $currentId = (int) $this->ID_MASTER_COA;

        if (in_array($currentId, $visited, true)) {
            $this->setRelation('treeChildren', collect());

            return $this;
        }

        $visited[] = $currentId;

        $children = $this->activeChildrenForTree()
            ->filter(fn (self $child) => ! in_array((int) $child->ID_MASTER_COA, $visited, true))
            ->map(function (self $child) use (&$visited) {
                $child->setRelation('parent', $this);

                return $child->loadTreeChildren($visited);
            });

        $this->setRelation('treeChildren', $children->values());

        return $this;
    }

    /**
     * Relasi ke MstProgramKerja.
     */
    public function programKerjas()
    {
        return $this->hasMany(MstProgramKerja::class, 'ID_MASTER_COA', 'ID_MASTER_COA');
    }

    public static function generateNextCode(?self $parent = null): string
    {
        return $parent
            ? static::generateNextChildCode($parent)
            : static::generateNextRootCode();
    }

    public static function generateNextRootCode(): string
    {
        $maxValue = 0;

        static::active()
            ->whereNull('MST_ID_MASTER_COA')
            ->pluck('KODE_COA')
            ->each(function ($code) use (&$maxValue) {
                $code = strtoupper((string) $code);

                if (!preg_match('/^[IVXLCDM]+$/', $code)) {
                    return;
                }

                $numeric = static::romanToInt($code);
                $maxValue = max($maxValue, $numeric);
            });

        return static::ensureCodeLength(static::toRoman($maxValue + 1));
    }

    public static function generateNextChildCode(self $parent): string
    {
        $nextOrder = static::active()
            ->where('MST_ID_MASTER_COA', $parent->ID_MASTER_COA)
            ->pluck('KODE_COA')
            ->map(fn ($code) => static::extractLastSegmentOrder($code, $parent->KODE_COA))
            ->filter(fn ($value) => $value !== null)
            ->max();

        $nextOrder = ($nextOrder ?? 0) + 1;

        return static::ensureCodeLength($parent->KODE_COA . '.' . $nextOrder);
    }

    public function regenerateOwnCode(?self $parent = null): string
    {
        $this->KODE_COA = static::generateNextCode($parent);

        return $this->KODE_COA;
    }

    public function regenerateSubtreeCodes(): void
    {
        $children = $this->children()
            ->active()
            ->orderBy('ID_MASTER_COA')
            ->get();

        foreach ($children as $index => $child) {
            $child->KODE_COA = static::ensureCodeLength($this->KODE_COA . '.' . ($index + 1));
            $child->save();
            $child->regenerateSubtreeCodes();
        }
    }

    public function createsCircularReference(?int $parentId): bool
    {
        if ($parentId === null) {
            return false;
        }

        $visited = [];
        $cursor = static::find($parentId);

        while ($cursor) {
            if ((int) $cursor->ID_MASTER_COA === (int) $this->ID_MASTER_COA) {
                return true;
            }

            if (in_array((int) $cursor->ID_MASTER_COA, $visited, true)) {
                return true;
            }

            $visited[] = (int) $cursor->ID_MASTER_COA;
            $cursor = $cursor->parent;
        }

        return false;
    }

    public function hasUsage(): bool
    {
        $programKerjaIds = $this->programKerjas()->pluck('ID_PROGRAM_KERJA');

        if ($programKerjaIds->isNotEmpty()) {
            return true;
        }

        $detailProgramKerjaIds = DtlProgramKerja::whereIn('ID_PROGRAM_KERJA', $programKerjaIds)->pluck('ID_DT_PROGKER');

        if ($detailProgramKerjaIds->isNotEmpty()) {
            return true;
        }

        if (FpdAnggaran::whereIn('ID_PROGRAM_KERJA', $programKerjaIds)->exists()) {
            return true;
        }

        if (TrPm::whereIn('ID_PROGRAM_KERJA', $programKerjaIds)->exists()) {
            return true;
        }

        return DtlFpd::whereIn('ID_DT_PROGKER', $detailProgramKerjaIds)->exists();
    }

    protected static function ensureCodeLength(string $code): string
    {
        if (strlen($code) > 10) {
            throw new RuntimeException('Kode COA hasil generate melebihi batas 10 karakter.');
        }

        return $code;
    }

    protected static function extractLastSegmentOrder(?string $code, string $parentCode): ?int
    {
        $code = (string) $code;
        $prefix = $parentCode . '.';

        if (!str_starts_with($code, $prefix)) {
            return null;
        }

        $segments = explode('.', $code);
        $lastSegment = end($segments);

        return ctype_digit((string) $lastSegment) ? (int) $lastSegment : null;
    }

    protected static function romanToInt(string $roman): int
    {
        $map = ['I' => 1, 'V' => 5, 'X' => 10, 'L' => 50, 'C' => 100, 'D' => 500, 'M' => 1000];
        $result = 0;
        $previous = 0;

        foreach (array_reverse(str_split($roman)) as $char) {
            $value = $map[$char] ?? 0;

            if ($value < $previous) {
                $result -= $value;
            } else {
                $result += $value;
                $previous = $value;
            }
        }

        return $result;
    }

    protected static function toRoman(int $number): string
    {
        $map = [
            1000 => 'M',
            900 => 'CM',
            500 => 'D',
            400 => 'CD',
            100 => 'C',
            90 => 'XC',
            50 => 'L',
            40 => 'XL',
            10 => 'X',
            9 => 'IX',
            5 => 'V',
            4 => 'IV',
            1 => 'I',
        ];

        $result = '';

        foreach ($map as $value => $roman) {
            while ($number >= $value) {
                $result .= $roman;
                $number -= $value;
            }
        }

        return $result;
    }
}
