<?php

namespace App\Services;

use App\Models\EvaluasiMandiri;
use App\Models\JurnalKaryawan;
use App\Models\JurnalManajemen;
use App\Models\JurnalMengajar;
use App\Models\JurnalWali;
use App\Models\Karyawan;
use App\Models\TrPkg;
use Endroid\QrCode\Builder\Builder;
use Endroid\QrCode\ErrorCorrectionLevel;
use Endroid\QrCode\RoundBlockSizeMode;
use Endroid\QrCode\Writer\PngWriter;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;

class SignatureQrService
{
    private const VERSION = 1;

    private const DOCUMENT_CODES = [
        'jg' => 'jurnal_guru',
        'jm' => 'jurnal_manajemen',
        'jw' => 'jurnal_wali',
        'jk' => 'jurnal_karyawan',
        'em' => 'evaluasi_mandiri',
        'pkg' => 'pkg',
        'ic' => 'id_card',
    ];

    private const ROLE_CODES = [
        's' => 'subject',
        'e' => 'evaluator',
        'v' => 'validator',
        'h' => 'headmaster',
    ];

    private const DOCUMENTS = [
        'jurnal_guru' => [
            'model' => JurnalMengajar::class,
            'key' => 'ID_JURNAL_MENGAJAR',
            'status' => 'STATUS_JURNAL_MENGAJAR',
            'date' => 'TGL_PENYERAHAN',
            'subject' => 'NIP_KARYAWAN',
            'validator' => 'NIP_VALIDATOR_PENGAJARAN',
        ],
        'jurnal_manajemen' => [
            'model' => JurnalManajemen::class,
            'key' => 'ID_JURNAL_MANAJEMEN',
            'status' => 'STATUS_JURNAL_MANAJEMEN',
            'date' => 'TGL_PENYERAHAN_MANAJEMEN',
            'subject' => 'NIP_KARYAWAN',
            'validator' => 'NIP_VALIDATOR_MANAJEMEN',
        ],
        'jurnal_wali' => [
            'model' => JurnalWali::class,
            'key' => 'ID_JURNAL_WALI',
            'status' => 'STATUS_JURNAL_WALI',
            'date' => 'TGL_PENYERAHAN_WALI',
            'subject' => 'NIP_KARYAWAN',
            'validator' => 'NIP_VALIDATOR_WALI',
        ],
        'jurnal_karyawan' => [
            'model' => JurnalKaryawan::class,
            'key' => 'ID_TR_JURNAL_KARYAWAN',
            'status' => 'STATUS_J_KARYAWAN',
            'date' => 'TGL_PENYERAHAN_KARYAWAN',
            'subject' => 'NIP_KARYAWAN',
            'validator' => 'NIP_VALIDATOR_KARYAWAN',
        ],
        'evaluasi_mandiri' => [
            'model' => EvaluasiMandiri::class,
            'key' => 'ID_TR_EVALUASI_MANDIRI',
            'status' => 'STATUS_EVAL_MANDIRI',
            'date' => 'TGL_EVALUASI_MANDIRI',
            'subject' => 'NIP_KARYAWAN',
            'validator' => 'NIP_VALIDATOR_EVALUASI_MANDIRI',
        ],
        'pkg' => [
            'model' => TrPkg::class,
            'key' => 'ID_TR_PKG',
            'status' => 'STATUS_TR_PKG',
            'date' => 'TGL_TR_PKG',
            'subject' => 'NIP_KARYAWAN',
            'evaluator' => 'NIP_EVALUATOR_PKG',
            'validator' => 'NIP_VALIDATOR_PKG',
        ],
        'id_card' => [
            'model' => Karyawan::class,
            'key' => 'NIP_KARYAWAN',
            'status' => 'STATUS_KEPEGAWAIAN',
            'subject' => 'NIP_KARYAWAN',
        ],
    ];

    public function generateQrCode(string $documentType, int|string $entryId, ?string $nipKaryawan, string $role): ?string
    {
        if (empty($nipKaryawan)) {
            return null;
        }

        $token = $this->makeToken($documentType, $entryId, $nipKaryawan, $role);

        $result = (new Builder(
            writer: new PngWriter(),
            data: $token,
            errorCorrectionLevel: ErrorCorrectionLevel::Medium,
            size: 240,
            margin: 8,
            roundBlockSizeMode: RoundBlockSizeMode::Margin
        ))->build();

        return $result->getDataUri();
    }

    public function makeToken(string $documentType, int|string $entryId, string $nipKaryawan, string $role): string
    {
        $payload = [
            'v' => self::VERSION,
            't' => $this->documentCode($documentType),
            'e' => (string) $entryId,
            'n' => (string) $nipKaryawan,
            'r' => $this->roleCode($role),
            'i' => now()->timestamp,
        ];

        $encodedPayload = $this->base64UrlEncode(json_encode($payload, JSON_UNESCAPED_SLASHES));

        return $encodedPayload . '.' . $this->sign($encodedPayload);
    }

    public function validateToken(string $token): array
    {
        $token = trim($token);
        if ($token === '' || !str_contains($token, '.')) {
            return $this->invalid('Format token QR tidak valid.');
        }

        [$encodedPayload, $signature] = explode('.', $token, 2);
        if (!$this->signatureMatches($encodedPayload, $signature)) {
            return $this->invalid('Tanda tangan digital QR tidak valid atau token sudah dimodifikasi.');
        }

        $rawPayload = json_decode($this->base64UrlDecode($encodedPayload), true);
        if (!is_array($rawPayload)) {
            return $this->invalid('Payload token QR tidak dapat dibaca.');
        }

        $payload = $this->normalizePayload($rawPayload);
        if (!$payload) {
            return $this->invalid('Payload token QR tidak lengkap atau tidak dikenali.');
        }

        if ((int) $payload['v'] !== self::VERSION) {
            return $this->invalid('Versi token QR tidak didukung.', $payload);
        }

        $config = self::DOCUMENTS[$payload['document_type']] ?? null;
        if (!$config) {
            return $this->invalid('Jenis dokumen pada token QR tidak dikenali.', $payload);
        }

        /** @var Model|null $entry */
        $entry = $config['model']::query()->find($payload['entry_id']);
        if (!$entry) {
            return $this->invalid('Entri dokumen tidak ditemukan.', $payload);
        }

        $status = (string) ($entry->{$config['status']} ?? '');
        $role = (string) $payload['role'];
        $nip = (string) $payload['nip_karyawan'];
        $roleIsValid = $this->validateRole($entry, $config, $role, $nip, $status);

        if (!$roleIsValid) {
            return $this->invalid('QR tidak sesuai dengan penandatangan, peran, status, atau entri dokumen saat ini.', $payload, $entry, $config);
        }

        return [
            'valid' => true,
            'message' => 'Tanda tangan valid untuk pengguna dan entri tersebut.',
            'signature' => $this->signatureData($payload, $entry, $config),
        ];
    }

    private function validateRole(Model $entry, array $config, string $role, string $nip, string $status): bool
    {
        if ($this->isRejectedOrDeleted($status)) {
            return false;
        }

        return match ($role) {
            'subject' => (string) $entry->{$config['subject']} === $nip,
            'evaluator' => isset($config['evaluator'])
                && (string) $entry->{$config['evaluator']} === $nip
                && in_array($status, ['submitted', 'validated'], true),
            'validator' => (string) ($entry->{$config['validator']} ?? '') === $nip
                && ($this->isValidated($status) || $this->isSigned($status)),
            'headmaster' => $this->isSigned($status) && $this->headmasterMatches($entry, $config, $nip),
            default => false,
        };
    }

    private function headmasterMatches(Model $entry, array $config, string $nip): bool
    {
        $headmaster = $this->resolveKepalaSekolahByDate($entry->{$config['date']} ?? null);

        return $headmaster && (string) $headmaster->NIP_KARYAWAN === $nip;
    }

    private function resolveKepalaSekolahByDate($effectiveDate): ?Karyawan
    {
        $date = $effectiveDate
            ? Carbon::parse($effectiveDate)->toDateString()
            : now()->toDateString();

        return Karyawan::query()
            ->select('mst_karyawan.*')
            ->join('tr_jabatan', 'tr_jabatan.NIP_KARYAWAN', '=', 'mst_karyawan.NIP_KARYAWAN')
            ->join('ref_jabatan_str', 'ref_jabatan_str.ID_JABATAN', '=', 'tr_jabatan.ID_JABATAN')
            ->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'Kepala Sekolah')
            ->where('ref_jabatan_str.IS_VALID_JABATAN', 1)
            ->whereDate('tr_jabatan.TGL_MULAI_JABATAN', '<=', $date)
            ->whereDate('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $date)
            ->orderByDesc('tr_jabatan.TGL_MULAI_JABATAN')
            ->first();
    }

    private function isValidated(string $status): bool
    {
        return $status === 'Sudah Divalidasi'
            || str_starts_with($status, 'Sudah Divalidasi#');
    }

    private function isSigned(string $status): bool
    {
        return $status === 'Sudah Ditandatangani'
            || $status === 'validated';
    }

    private function isRejectedOrDeleted(string $status): bool
    {
        return $status === 'Dihapus'
            || $status === 'Ditolak'
            || str_starts_with($status, 'Ditolak#');
    }

    private function signatureData(array $payload, Model $entry, array $config): array
    {
        $karyawan = Karyawan::query()
            ->select(['NIP_KARYAWAN', 'NAMA_KARYAWAN', 'NAMA_LENGKAP_GELAR'])
            ->where('NIP_KARYAWAN', $payload['nip_karyawan'])
            ->first();

        $displayRole = $payload['role'];
        if ($payload['document_type'] === 'id_card' && $payload['role'] === 'subject') {
            if ($karyawan) {
                $today = now()->toDateString();
                $activeRoles = $karyawan->jabatanStr()
                    ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
                    ->wherePivot('TGL_MULAI_JABATAN', '<=', $today)
                    ->wherePivot('TGL_SELESAI_JABATAN', '>=', $today)
                    ->pluck('ref_jabatan_str.DESKRIPSI_JABATAN')
                    ->filter()
                    ->implode(', ');
                    
                $displayRole = $activeRoles ?: 'STAF';
            }
        }

        return [
            'document_type' => $payload['document_type'],
            'entry_id' => (string) $entry->getKey(),
            'role' => $displayRole,
            'nip_karyawan' => $payload['nip_karyawan'],
            'nama_karyawan' => $karyawan?->NAMA_LENGKAP_GELAR ?: $karyawan?->NAMA_KARYAWAN,
            'status_entry' => $entry->{$config['status']} ?? null,
            'issued_at' => $payload['issued_at'],
        ];
    }

    private function invalid(string $message, ?array $payload = null, ?Model $entry = null, ?array $config = null): array
    {
        $data = [
            'valid' => false,
            'message' => $message,
        ];

        if ($payload) {
            $data['signature'] = [
                'document_type' => $payload['document_type'] ?? null,
                'entry_id' => $payload['entry_id'] ?? null,
                'role' => $payload['role'] ?? null,
                'nip_karyawan' => $payload['nip_karyawan'] ?? null,
                'issued_at' => $payload['issued_at'] ?? null,
            ];
        }

        if ($entry && $config) {
            $data['signature']['status_entry'] = $entry->{$config['status']} ?? null;
        }

        return $data;
    }

    private function sign(string $encodedPayload): string
    {
        return $this->base64UrlEncode(hash_hmac('sha256', $encodedPayload, $this->secret(), true));
    }

    private function signatureMatches(string $encodedPayload, string $signature): bool
    {
        return hash_equals($this->sign($encodedPayload), $signature)
            || hash_equals(hash_hmac('sha256', $encodedPayload, $this->secret()), $signature);
    }

    private function normalizePayload(array $payload): ?array
    {
        if (isset($payload['document_type'], $payload['entry_id'], $payload['nip_karyawan'], $payload['role'], $payload['issued_at'])) {
            return $payload;
        }

        if (!isset($payload['v'], $payload['t'], $payload['e'], $payload['n'], $payload['r'], $payload['i'])) {
            return null;
        }

        $documentType = self::DOCUMENT_CODES[(string) $payload['t']] ?? null;
        $role = self::ROLE_CODES[(string) $payload['r']] ?? null;

        if (!$documentType || !$role) {
            return null;
        }

        return [
            'v' => $payload['v'],
            'document_type' => $documentType,
            'entry_id' => (string) $payload['e'],
            'nip_karyawan' => (string) $payload['n'],
            'role' => $role,
            'issued_at' => Carbon::createFromTimestamp((int) $payload['i'])->timezone('Asia/Jakarta')->toIso8601String(),
        ];
    }

    private function documentCode(string $documentType): string
    {
        $code = array_search($documentType, self::DOCUMENT_CODES, true);

        return $code === false ? $documentType : $code;
    }

    private function roleCode(string $role): string
    {
        $code = array_search($role, self::ROLE_CODES, true);

        return $code === false ? $role : $code;
    }

    private function secret(): string
    {
        return (string) Config::get('app.key');
    }

    private function base64UrlEncode(string $value): string
    {
        return rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
    }

    private function base64UrlDecode(string $value): string
    {
        return base64_decode(strtr($value, '-_', '+/')) ?: '';
    }
}
