<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\ActiveQrPresensiSiswaRequest;
use App\Http\Requests\Coffeeshop\GenerateQrPresensiSiswaRequest;
use App\Http\Requests\Coffeeshop\ListPresensiSiswaRequest;
use App\Http\Requests\Coffeeshop\ScanPresensiSiswaRequest;
use App\Http\Requests\Coffeeshop\VerifyPresensiSiswaRequest;
use App\Models\MstKaryawan;
use App\Models\Siswa;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;

class PresensiSiswaController extends Controller
{
    public function generateQR(GenerateQrPresensiSiswaRequest $request): JsonResponse
    {
        $tanggal = $this->resolveTanggal($request->input('tanggal'));

        $jadwalCount = DB::table('jadwal_coffeeshop')
            ->whereDate('TANGGAL_JADWAL_COFFEESHOP', $tanggal)
            ->where(function ($query) {
                $query->whereNotNull('ID_SISWA_TETAP')
                    ->orWhereNotNull('NIP_KARYAWAN');
            })
            ->count();

        if ($jadwalCount === 0) {
            return response()->json([
                'success' => false,
                'message' => 'Belum ada jadwal presensi aktif untuk tanggal tersebut.',
            ], 404);
        }

        $qrData = $this->rememberDailyQr($tanggal);

        return response()->json([
            'success' => true,
            'message' => 'QR presensi harian aktif.',
            'data' => $qrData,
        ], 200);
    }

    public function activeQr(ActiveQrPresensiSiswaRequest $request): JsonResponse
    {
        $tanggal = $this->resolveTanggal($request->input('tanggal'));
        $qrData = Cache::get($this->dailyQrCacheKey($tanggal));

        if (! is_array($qrData)) {
            return response()->json([
                'success' => false,
                'message' => 'QR presensi hari ini belum diaktifkan oleh guru.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $qrData,
        ], 200);
    }

    public function scan(ScanPresensiSiswaRequest $request): JsonResponse
    {
        $actorType = $request->attributes->get('auth.actor_type');
        $actor = $request->attributes->get('auth.actor');

        if ($actorType === 'siswa' && $actor instanceof Siswa) {
            $scheduleMatcher = ['column' => 'ID_SISWA_TETAP', 'value' => $actor->getKey()];
        } elseif ($actorType === 'karyawan' && $actor instanceof MstKaryawan) {
            $scheduleMatcher = ['column' => 'NIP_KARYAWAN', 'value' => $actor->getKey()];
        } else {
            return response()->json([
                'success' => false,
                'message' => 'Hanya akun siswa atau karyawan yang bisa melakukan scan presensi.',
            ], 403);
        }

        $payload = trim((string) $request->payload);
        $parsedPayload = $this->parseDailyPayload($payload);

        if ($parsedPayload === null) {
            return response()->json([
                'success' => false,
                'message' => 'QR Code tidak valid.',
            ], 400);
        }

        $today = now()->format('Y-m-d');
        $tanggalQR = $parsedPayload['tanggal'];

        if ($tanggalQR !== $today) {
            return response()->json([
                'success' => false,
                'message' => 'QR Code sudah kadaluarsa. Gunakan QR yang dibuat hari ini.',
            ], 400);
        }

        $activeQr = Cache::get($this->dailyQrCacheKey($today));
        $isMatchingActivePayload = is_array($activeQr)
            && hash_equals((string) ($activeQr['payload'] ?? ''), $payload);

        if (! $isMatchingActivePayload && ! hash_equals($this->buildDailySignature($tanggalQR), $parsedPayload['signature'])) {
            return response()->json([
                'success' => false,
                'message' => 'QR Code tidak valid.',
            ], 400);
        }

        if (! $isMatchingActivePayload) {
            return response()->json([
                'success' => false,
                'message' => 'QR presensi hari ini belum aktif atau tidak sesuai dengan QR guru.',
            ], 409);
        }

        $jadwalHariIni = DB::table('jadwal_coffeeshop')
            ->whereDate('TANGGAL_JADWAL_COFFEESHOP', $today)
            ->where($scheduleMatcher['column'], $scheduleMatcher['value'])
            ->get();

        if ($jadwalHariIni->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'Tidak ada jadwal coffeeshop aktif hari ini untuk akun ini.',
            ], 404);
        }

        $preparedSchedules = $this->prepareSchedulesForScan($jadwalHariIni);
        $updatableIds = $preparedSchedules['updatable_ids'];

        if ($updatableIds === []) {
            $message = $preparedSchedules['already_present_ids'] !== []
                ? 'Presensi hari ini sudah tercatat sebelumnya.'
                : 'Presensi hari ini sudah memiliki status final dan tidak bisa diubah lewat scan.';

            return response()->json([
                'success' => false,
                'message' => $message,
            ], 409);
        }

        DB::table('jadwal_coffeeshop')
            ->whereIn('ID_JADWAL_COFFEESHOP', $updatableIds)
            ->update([
                'STATUS_PRESENSI' => 'HADIR',
            ]);

        $message = count($updatableIds) > 1
            ? 'Presensi berhasil dicatat untuk semua jadwal hari ini.'
            : 'Presensi berhasil dicatat.';

        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => [
                'id_siswa_tetap' => (int) $actor->getKey(),
                'updated_jadwal_ids' => $updatableIds,
                'status_presensi' => 'HADIR',
                'tanggal' => $today,
            ],
        ], 200);
    }

    public function verifikasi(VerifyPresensiSiswaRequest $request, $id_jadwal_coffeeshop, $id_siswa_tetap): JsonResponse
    {
        $actor = $request->attributes->get('auth.actor');

        $validatorNip = trim((string) (
            $request->input('nip_validator')
            ?: ($actor instanceof MstKaryawan ? $actor->getKey() : '')
        ));

        if ($validatorNip === '') {
            return response()->json([
                'success' => false,
                'message' => 'NIP validator presensi tidak tersedia.',
            ], 422);
        }

        $jadwal = DB::table('jadwal_coffeeshop')
            ->where('ID_JADWAL_COFFEESHOP', $id_jadwal_coffeeshop)
            ->where('ID_SISWA_TETAP', $id_siswa_tetap)
            ->first();

        if (!$jadwal) {
            return response()->json([
                'success' => false,
                'message' => 'Data jadwal / siswa tidak ditemukan.',
            ], 404);
        }

        DB::table('jadwal_coffeeshop')
            ->where('ID_JADWAL_COFFEESHOP', $id_jadwal_coffeeshop)
            ->where('ID_SISWA_TETAP', $id_siswa_tetap)
            ->update([
                'STATUS_PRESENSI'       => strtoupper($request->status_presensi),
                'NIP_VALIDATOR_PRESENSI' => $validatorNip,
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Presensi berhasil diverifikasi.',
            'data' => [
                'id_jadwal_coffeeshop' => (int) $id_jadwal_coffeeshop,
                'id_siswa_tetap' => (int) $id_siswa_tetap,
                'status_presensi' => strtoupper((string) $request->status_presensi),
                'nip_validator_presensi' => $validatorNip,
            ],
        ], 200);
    }

    public function index(ListPresensiSiswaRequest $request): JsonResponse
    {
        $query = DB::table('jadwal_coffeeshop as j')
            ->leftJoin('mst_siswa as s', 'j.ID_SISWA_TETAP', '=', 's.ID_SISWA_TETAP')
            ->leftJoin('role_coffeeshop as r', 'j.ID_ROLE_COFFEESHOP', '=', 'r.ID_ROLE_COFFEESHOP')
            ->leftJoin('mst_karyawan as k', 'j.NIP_VALIDATOR_PRESENSI', '=', 'k.NIP_KARYAWAN')
            ->whereNotNull('j.ID_SISWA_TETAP')
            ->select(
                'j.ID_JADWAL_COFFEESHOP      as id_jadwal_coffeeshop',
                'j.TANGGAL_JADWAL_COFFEESHOP as tanggal_jadwal_coffeeshop',
                'j.ID_SISWA_TETAP            as id_siswa_tetap',
                's.NAMA_SISWA_TETAP          as nama_siswa_tetap',
                'r.NAMA_ROLE_COFFEESHOP      as nama_role_coffeeshop',
                'j.STATUS_PRESENSI           as status_presensi',
                'j.NIP_VALIDATOR_PRESENSI    as nip_validator_presensi',
                'k.NAMA_KARYAWAN             as nama_validator'
            );

        if ($request->filled('tanggal')) {
            $query->whereDate('j.TANGGAL_JADWAL_COFFEESHOP', $request->tanggal);
        }

        if ($request->filled('id_siswa_tetap')) {
            $query->where('j.ID_SISWA_TETAP', $request->id_siswa_tetap);
        }

        if ($request->filled('status_presensi')) {
            $query->where('j.STATUS_PRESENSI', strtoupper($request->status_presensi));
        }

        $data = $query
            ->orderByDesc('j.TANGGAL_JADWAL_COFFEESHOP')
            ->orderBy('s.NAMA_SISWA_TETAP')
            ->get();

        return response()->json([
            'success' => true,
            'total'   => $data->count(),
            'data'    => $data,
        ], 200);
    }

    protected function rememberDailyQr(string $tanggal): array
    {
        $cacheKey = $this->dailyQrCacheKey($tanggal);
        $cachedData = Cache::get($cacheKey);

        if (is_array($cachedData)) {
            return $cachedData;
        }

        $payload = $this->buildDailyPayload($tanggal);
        $qrData = [
            'tanggal' => $tanggal,
            'payload' => $payload,
            'qr_image' => $this->renderQrBase64($payload),
            'expires_at' => CarbonImmutable::parse($tanggal)->endOfDay()->toIso8601String(),
        ];

        Cache::put($cacheKey, $qrData, $this->resolveQrExpiry($tanggal));

        return $qrData;
    }

    protected function resolveTanggal(mixed $tanggal): string
    {
        if (! is_string($tanggal) || trim($tanggal) === '') {
            return now()->format('Y-m-d');
        }

        return trim($tanggal);
    }

    protected function dailyQrCacheKey(string $tanggal): string
    {
        return 'coffeeshop:presensi:daily-qr:'.$tanggal;
    }

    protected function resolveQrExpiry(string $tanggal): CarbonImmutable
    {
        $endOfDay = CarbonImmutable::parse($tanggal)->endOfDay();
        $fallback = CarbonImmutable::now()->addHours(12);

        return $endOfDay->greaterThan($fallback) ? $endOfDay : $fallback;
    }

    protected function buildDailyPayload(string $tanggal): string
    {
        return 'presensi_harian:'.$tanggal.':'.$this->buildDailySignature($tanggal);
    }

    protected function buildDailySignature(string $tanggal): string
    {
        return substr(hash_hmac('sha256', 'presensi_harian|'.$tanggal, $this->qrSecret()), 0, 32);
    }

    protected function qrSecret(): string
    {
        $appKey = (string) config('app.key', '');

        if (str_starts_with($appKey, 'base64:')) {
            $decodedKey = base64_decode(substr($appKey, 7), true);

            if (is_string($decodedKey) && $decodedKey !== '') {
                return $decodedKey;
            }
        }

        return $appKey !== '' ? $appKey : config('app.name', 'coffeeshop-presensi');
    }

    protected function renderQrBase64(string $payload): string
    {
        $renderer = new ImageRenderer(
            new RendererStyle(300),
            new SvgImageBackEnd()
        );
        $writer = new Writer($renderer);
        $qrSvg = $writer->writeString($payload);

        return 'data:image/svg+xml;base64,'.base64_encode($qrSvg);
    }

    protected function parseDailyPayload(string $payload): ?array
    {
        $parts = explode(':', $payload);

        if (count($parts) !== 3 || $parts[0] !== 'presensi_harian') {
            return null;
        }

        return [
            'tanggal' => $parts[1],
            'signature' => $parts[2],
        ];
    }

    protected function prepareSchedulesForScan(Collection $schedules): array
    {
        $updatableIds = [];
        $alreadyPresentIds = [];
        $finalizedIds = [];

        foreach ($schedules as $schedule) {
            $status = $this->normalizeStatusPresensi($schedule->STATUS_PRESENSI ?? null);
            $scheduleId = (int) $schedule->ID_JADWAL_COFFEESHOP;

            if (in_array($status, ['HADIR', 'TERLAMBAT'], true)) {
                $alreadyPresentIds[] = $scheduleId;
                continue;
            }

            if (in_array($status, ['IZIN', 'SAKIT', 'TIDAK HADIR'], true)) {
                $finalizedIds[] = $scheduleId;
                continue;
            }

            $updatableIds[] = $scheduleId;
        }

        return [
            'updatable_ids' => $updatableIds,
            'already_present_ids' => $alreadyPresentIds,
            'finalized_ids' => $finalizedIds,
        ];
    }

    protected function normalizeStatusPresensi(mixed $status): string
    {
        return strtoupper(trim((string) $status));
    }
}
