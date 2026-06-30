<?php

namespace App\Http\Controllers\Keuangan;

use App\Models\AccessLog;
use App\Models\ActivityLog;
use App\Http\Requests\Keuangan\GetAccessLogsRequest;
use App\Http\Requests\Keuangan\GetActivityLogsRequest;
use App\Http\Resources\Keuangan\AccessLogResource;
use App\Http\Resources\Keuangan\ActivityLogResource;
use Illuminate\Support\Facades\DB;

class LogController extends Controller
{
    public function getAccessLogs(GetAccessLogsRequest $request)
    {
        $request->validated();
        $query = AccessLog::query()
            ->with(['karyawan', 'siswa'])
            ->leftJoin('mst_karyawan as karyawan_log_akses', 'access_log.USERNAME', '=', 'karyawan_log_akses.NIP_KARYAWAN')
            ->leftJoin('mst_siswa as siswa_log_akses', 'access_log.USERNAME', '=', 'siswa_log_akses.NISN_SISWA')
            ->select('access_log.*');

        // Pencarian berdasarkan username atau role
        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('USERNAME', 'like', "%{$search}%")
                  ->orWhere('ROLE', 'like', "%{$search}%");
            });
        }

        // Filter tanggal mulai dan selesai (berdasarkan START_LOGIN)
        if ($request->filled('tanggal_mulai')) {
            $query->where('START_LOGIN', '>=', $request->input('tanggal_mulai'));
        }
        if ($request->filled('tanggal_selesai')) {
            $query->where('START_LOGIN', '<=', $request->input('tanggal_selesai'));
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'access_log.ID_ACCESS_LOG',
                'username' => 'access_log.USERNAME',
                'role' => 'access_log.ROLE',
                'tanggal' => 'access_log.START_LOGIN',
                'logout' => 'access_log.END_LOGIN',
                'actor_name' => DB::raw("COALESCE(siswa_log_akses.NAMA_SISWA_TETAP, karyawan_log_akses.NAMA_KARYAWAN, access_log.USERNAME)"),
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            } else {
                $query->orderBy('START_LOGIN', 'desc');
            }
        } else {
            $query->orderBy('START_LOGIN', 'desc');
        }

        $perPage = $this->getPerPage($request);
        $logs = $query->paginate($perPage);

        return $this->paginated(
            AccessLogResource::collection($logs)->resolve(),
            $logs,
            'Berhasil mengambil data log akses'
        );
    }

    public function getActivityLogs(GetActivityLogsRequest $request)
    {
        $request->validated();
        $query = ActivityLog::query()
            ->with(['karyawan', 'siswa'])
            ->leftJoin('mst_karyawan as karyawan_log_aktivitas', 'activity_log.ACTOR_USERNAME', '=', 'karyawan_log_aktivitas.NIP_KARYAWAN')
            ->leftJoin('mst_siswa as siswa_log_aktivitas', 'activity_log.ACTOR_USERNAME', '=', 'siswa_log_aktivitas.NISN_SISWA')
            ->select('activity_log.*');

        // Pencarian berdasarkan aktor, deskripsi, atau nama aktivitas
        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('ACTOR_USERNAME', 'like', "%{$search}%")
                  ->orWhere('ACTIVITY_NAME', 'like', "%{$search}%")
                  ->orWhere('ACTIVITY_DESCRIPTION', 'like', "%{$search}%")
                  ->orWhere('RELATED_DATA', 'like', "%{$search}%");
            });
        }

        // Filter berdasarkan ID_ACCESS_LOG spesifik (misal mau lihat detail per login)
        if ($request->filled('id_access_log')) {
            $query->where('ID_ACCESS_LOG', $request->input('id_access_log'));
        }

        // Filter tanggal
        if ($request->filled('tanggal_mulai')) {
            $query->where('EVENT_TIME', '>=', $request->input('tanggal_mulai'));
        }
        if ($request->filled('tanggal_selesai')) {
            $query->where('EVENT_TIME', '<=', $request->input('tanggal_selesai'));
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'activity_log.ID_ACTIVITY_LOG',
                'id_access_log' => 'activity_log.ID_ACCESS_LOG',
                'aktor' => 'activity_log.ACTOR_USERNAME',
                'actor_name' => DB::raw("COALESCE(siswa_log_aktivitas.NAMA_SISWA_TETAP, karyawan_log_aktivitas.NAMA_KARYAWAN, activity_log.ACTOR_USERNAME)"),
                'actor_role' => 'activity_log.ACTOR_ROLE',
                'aktivitas' => 'activity_log.ACTIVITY_NAME',
                'activity_description' => 'activity_log.ACTIVITY_DESCRIPTION',
                'related_data' => 'activity_log.RELATED_DATA',
                'tanggal' => 'activity_log.EVENT_TIME',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            } else {
                $query->orderBy('EVENT_TIME', 'desc');
            }
        } else {
            $query->orderBy('EVENT_TIME', 'desc');
        }

        $perPage = $this->getPerPage($request);
        $logs = $query->paginate($perPage);

        return $this->paginated(
            ActivityLogResource::collection($logs)->resolve(),
            $logs,
            'Berhasil mengambil data log aktivitas'
        );
    }
}
