<?php

namespace App\Http\Controllers;

use App\Models\AccessLog;
use App\Models\ActivityLog;
use App\Responses\ApiResponse;
use App\Http\Resources\LogCollection;
use App\Http\Resources\LogResource;
use App\Http\Resources\ActivityLogResource;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class LogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('perPage');
        $filter = $request->query('filter', '');

        $query = AccessLog::where(function ($q) use ($filter) {
                $q->where('USERNAME', 'like', "%$filter%")
                ->orWhere('START_LOGIN', 'like', "%$filter%")
                ->orWhereHas('karyawan', function ($subQ) use ($filter) {
                    $subQ->where('NAMA_KARYAWAN', 'like', "%$filter%");
                });
            })
            ->with(['karyawan', 'activities' => function ($q) {
                $q->orderBy('ID_ACTIVITY_LOG', 'desc');
            }]);

        $this->applyDateRangeFilters($query, $request);
        $this->applySorting($query, $request);

        if ($request->has('perPage')) {
            $logs = $query->paginate($perPage);
            $data = new LogCollection($logs);
            $paginationData = [
                'current_page' => $logs->currentPage(),
                'last_page'    => $logs->lastPage(),
                'per_page'     => $logs->perPage(),
                'total'        => $logs->total(),
                'next_page_url'=> $logs->nextPageUrl(),
                'prev_page_url'=> $logs->previousPageUrl(),
            ];
        } else {
            $logs = $query->get();
            $data = new LogCollection($logs);
            $paginationData = null;
        }

        if ($logs->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$data, $paginationData], 'Data log akses berhasil diambil');
    }

    public function show(Request $request, $id_access_log): JsonResponse
    {
        $filter = $request->query("filter");
        $eventTimeFrom = $request->query("event_time_from");
        $eventTimeTo = $request->query("event_time_to");

        $perPage = $request->query("perPage");

        $query = ActivityLog::where("ID_ACCESS_LOG", $id_access_log);

        if ($filter != "") {
            $query->where(function ($q) use ($filter) {
                $q->where("ACTIVITY_NAME", "like", "%$filter%")
                  ->orWhere("RELATED_DATA", "like", "%$filter%")
                  ->orWhere("ACTIVITY_DESCRIPTION", "like", "%$filter%");
            });
        }

        if ($eventTimeFrom != "") {
            $query->where("EVENT_TIME", ">=", $eventTimeFrom);
        }

        if ($eventTimeTo != "") {
            $query->where("EVENT_TIME", "<=", $eventTimeTo);
        }

        if ($request->has("perPage")) {
            $logs = $query->paginate($perPage);
            $data = ActivityLogResource::collection($logs->items());
            $paginationData = [
                'current_page' => $logs->currentPage(),
                'last_page'    => $logs->lastPage(),
                'per_page'     => $logs->perPage(),
                'total'        => $logs->total(),
                'next_page_url'=> $logs->nextPageUrl(),
                'prev_page_url'=> $logs->previousPageUrl(),
            ];
        } else {
            $logs = $query->get();
            $data = ActivityLogResource::collection($logs);
            $paginationData = null;
        }

        if ($logs->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$data, $paginationData], 'Data log akses berhasil diambil');
    }

    public function myLog(Request $request): JsonResponse
    {
        $perPage = $request->query('perPage');
        $filter = $request->query('filter', '');
        
        $user = Auth::user(); 

        $query = AccessLog::where('USERNAME', $user->NIP_KARYAWAN)
            ->where(function ($q) use ($filter) {
                $q->where('USERNAME', 'like', "%$filter%")
                ->orWhere('START_LOGIN', 'like', "%$filter%");
            })
            ->with(['activities' => function ($q) {
                $q->orderBy('ID_ACTIVITY_LOG', 'desc');
            }]);

        $this->applyDateRangeFilters($query, $request);
        $this->applySorting($query, $request);

        if ($request->has('perPage')) {
            $logs = $query->paginate($perPage);
            $data = new LogCollection($logs);
            $paginationData = [
                'current_page' => $logs->currentPage(),
                'last_page'    => $logs->lastPage(),
                'per_page'     => $logs->perPage(),
                'total'        => $logs->total(),
                'next_page_url'=> $logs->nextPageUrl(),
                'prev_page_url'=> $logs->previousPageUrl(),
            ];
        } else {
            $logs = $query->get();
            $data = new LogCollection($logs);
            $paginationData = null;
        }

        if ($logs->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$data, $paginationData], 'Data log akses berhasil diambil');
    }

    private function applyDateRangeFilters(Builder $query, Request $request): void
    {
        $startLoginFrom = $request->query('start_login_from');
        $startLoginTo = $request->query('start_login_to');
        $endLoginFrom = $request->query('end_login_from');
        $endLoginTo = $request->query('end_login_to');

        $query
            ->when($startLoginFrom, function (Builder $query) use ($startLoginFrom) {
                $query->where('START_LOGIN', '>=', $startLoginFrom);
            })
            ->when($startLoginTo, function (Builder $query) use ($startLoginTo) {
                $query->where('START_LOGIN', '<=', $startLoginTo);
            })
            ->when($endLoginFrom, function (Builder $query) use ($endLoginFrom) {
                $query->where('END_LOGIN', '>=', $endLoginFrom);
            })
            ->when($endLoginTo, function (Builder $query) use ($endLoginTo) {
                $query->where('END_LOGIN', '<=', $endLoginTo);
            });
    }

    private function applySorting(Builder $query, Request $request): void
    {
        $sortBy = $request->query('sort_by', 'start_login');
        $sortDir = $request->query('sort_dir', 'desc');

        if (!in_array(strtolower($sortDir), ['asc', 'desc'])) {
            $sortDir = 'desc';
        }

        switch ($sortBy) {
            case 'username':
            case 'nip_karyawan':
                $query->orderBy('USERNAME', $sortDir);
                break;
            case 'nama_karyawan':
            case 'nama':
                $query->leftJoin('mst_karyawan', 'ACCESS_LOG.USERNAME', '=', 'mst_karyawan.NIP_KARYAWAN')
                      ->select('ACCESS_LOG.*')
                      ->orderBy('mst_karyawan.NAMA_KARYAWAN', $sortDir);
                break;
            case 'role':
            case 'role_karyawan':
                $query->orderBy('ROLE', $sortDir);
                break;
            case 'start_login':
            case 'login_at':
                $query->orderBy('START_LOGIN', $sortDir);
                break;
            case 'end_login':
            case 'last_seen':
                $query->orderBy('END_LOGIN', $sortDir);
                break;
            case 'duration':
            case 'durasi':
                $query->orderByRaw("TIMEDIFF(IFNULL(END_LOGIN, NOW()), START_LOGIN) $sortDir");
                break;
            case 'aktivitas':
                $query->withCount('activities')->orderBy('activities_count', $sortDir);
                break;
            default:
                $query->orderBy('START_LOGIN', 'desc');
                break;
        }
    }

    public function allLog(Request $request): JsonResponse
    {
        $perPage = $request->query('perPage');
        $filter = $request->query('filter', '');

        $query = ActivityLog::with([
            'accessLog.karyawan'
        ])
        ->when($filter, function ($query) use ($filter) {
            $query->where(function ($q) use ($filter) {
                $q->where('ACTIVITY_NAME', 'like', "%{$filter}%")
                ->orWhere('ACTIVITY_DESCRIPTION', 'like', "%{$filter}%")
                ->orWhereHas('accessLog.karyawan', function ($subQ) use ($filter) {
                    $subQ->where('NAMA_KARYAWAN', 'like', "%{$filter}%")
                        ->orWhere('NIP_KARYAWAN', 'like', "%{$filter}%");
                });
            });
        });

        $startLogin = $request->query('start_login');
        $endLogin = $request->query('end_login');

        $query
            ->when($startLogin, function ($q) use ($startLogin) {
                $q->where('EVENT_TIME', '>=', $startLogin);
            })
            ->when($endLogin, function ($q) use ($endLogin) {
                $q->where('EVENT_TIME', '<=', $endLogin);
            })
            ->orderBy('EVENT_TIME', 'desc');

        if ($request->has('perPage')) {
            $logs = $query->paginate($perPage);
            $data = collect($logs->items())->map(function ($log) {
                return [
                    'id_activity_log'      => $log->ID_ACTIVITY_LOG,
                    'id_access_log'        => $log->ID_ACCESS_LOG,
                    'event_time'           => $log->EVENT_TIME ? $log->EVENT_TIME->toDateTimeString() : null,
                    'actor_username'       => $log->ACTOR_USERNAME,
                    'actor_role'           => $log->ACTOR_ROLE,
                    'activity_name'        => $log->ACTIVITY_NAME,
                    'related_data'         => $log->RELATED_DATA,
                    'activity_description' => $log->ACTIVITY_DESCRIPTION,
                    'username'             => $log->accessLog?->USERNAME,
                    'start_login'          => $log->accessLog?->START_LOGIN ? $log->accessLog->START_LOGIN->toDateTimeString() : null,
                    'end_login'            => $log->accessLog?->END_LOGIN ? $log->accessLog->END_LOGIN->toDateTimeString() : null,
                    'nip_karyawan'         => $log->accessLog?->karyawan?->NIP_KARYAWAN,
                    'nama_karyawan'        => $log->accessLog?->karyawan?->NAMA_KARYAWAN,
                ];
            });

            $paginationData = [
                'current_page' => $logs->currentPage(),
                'last_page'    => $logs->lastPage(),
                'per_page'     => $logs->perPage(),
                'total'        => $logs->total(),
                'next_page_url'=> $logs->nextPageUrl(),
                'prev_page_url'=> $logs->previousPageUrl(),
            ];
        } else {
            $data = $query->get()->map(function ($log) {
                return [
                    'id_activity_log'      => $log->ID_ACTIVITY_LOG,
                    'id_access_log'        => $log->ID_ACCESS_LOG,
                    'event_time'           => $log->EVENT_TIME ? $log->EVENT_TIME->toDateTimeString() : null,
                    'actor_username'       => $log->ACTOR_USERNAME,
                    'actor_role'           => $log->ACTOR_ROLE,
                    'activity_name'        => $log->ACTIVITY_NAME,
                    'related_data'         => $log->RELATED_DATA,
                    'activity_description' => $log->ACTIVITY_DESCRIPTION,
                    'username'             => $log->accessLog?->USERNAME,
                    'start_login'          => $log->accessLog?->START_LOGIN ? $log->accessLog->START_LOGIN->toDateTimeString() : null,
                    'end_login'            => $log->accessLog?->END_LOGIN ? $log->accessLog->END_LOGIN->toDateTimeString() : null,
                    'nip_karyawan'         => $log->accessLog?->karyawan?->NIP_KARYAWAN,
                    'nama_karyawan'        => $log->accessLog?->karyawan?->NAMA_KARYAWAN,
                ];
            });
            $paginationData = null;
        }

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success(
            [$data, $paginationData],
            'Berhasil mendapatkan data log'
        );
    }
}
