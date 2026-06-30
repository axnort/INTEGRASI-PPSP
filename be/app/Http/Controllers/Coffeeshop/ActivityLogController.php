<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\ListActivityLogRequest;
use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class ActivityLogController extends Controller
{
    private const COFFEESHOP_ACTIVITY_ROLES = [
        'kitchen',
        'kasir',
        'barista',
        'waiter',
        'guru_koordinator',
        'guru_pendamping',
    ];

    public function index(ListActivityLogRequest $request): JsonResponse
    {
        $query = ActivityLog::query()
            ->with('accessLog')
            ->whereIn('ACTOR_ROLE', self::COFFEESHOP_ACTIVITY_ROLES)
            ->orderByDesc('EVENT_TIME');

        $this->applyFilters($query, $request);

        $perPage = (int) ($request->query('perPage', $request->query('per_page', 10)));
        $logs = $query->paginate($perPage);

        return $this->success([
            $logs->getCollection()->map(fn (ActivityLog $log): array => $this->mapActivityLog($log))->values()->all(),
            $this->paginationMeta($logs),
        ], 'Data aktivitas coffeeshop berhasil diambil.');
    }

    public function show(ActivityLog $activityLog): JsonResponse
    {
        return $this->success($this->mapActivityLog($activityLog->load('accessLog')), 'Detail aktivitas coffeeshop berhasil diambil.');
    }

    protected function applyFilters(Builder $query, ListActivityLogRequest $request): void
    {
        $filter = trim((string) $request->query('filter', ''));
        if ($filter !== '') {
            $query->where(function (Builder $query) use ($filter): void {
                $query->where('ACTOR_USERNAME', 'like', "%{$filter}%")
                    ->orWhere('ACTOR_ROLE', 'like', "%{$filter}%")
                    ->orWhere('ACTIVITY_NAME', 'like', "%{$filter}%")
                    ->orWhere('RELATED_DATA', 'like', "%{$filter}%")
                    ->orWhere('ACTIVITY_DESCRIPTION', 'like', "%{$filter}%");
            });
        }

        $query
            ->when($request->query('username'), fn (Builder $query, string $value) => $query->where('ACTOR_USERNAME', $value))
            ->when($request->query('role'), fn (Builder $query, string $value) => $query->where('ACTOR_ROLE', $value))
            ->when($request->query('activity_name'), fn (Builder $query, string $value) => $query->where('ACTIVITY_NAME', 'like', "%{$value}%"))
            ->when($request->query('related_data'), fn (Builder $query, string $value) => $query->where('RELATED_DATA', 'like', "%{$value}%"))
            ->when($request->query('start_login'), fn (Builder $query, string $value) => $query->where('EVENT_TIME', '>=', $value))
            ->when($request->query('end_login'), fn (Builder $query, string $value) => $query->where('EVENT_TIME', '<=', $value))
            ->when($request->query('date_from'), fn (Builder $query, string $value) => $query->where('EVENT_TIME', '>=', $value.' 00:00:00'))
            ->when($request->query('date_to'), fn (Builder $query, string $value) => $query->where('EVENT_TIME', '<=', $value.' 23:59:59'));
    }

    protected function mapActivityLog(ActivityLog $log): array
    {
        return [
            'id_activity_log' => $log->ID_ACTIVITY_LOG,
            'id_access_log' => $log->ID_ACCESS_LOG,
            'event_time' => optional($log->EVENT_TIME)->format('Y-m-d H:i:s'),
            'actor_username' => $log->ACTOR_USERNAME,
            'actor_role' => $log->ACTOR_ROLE,
            'activity_name' => $log->ACTIVITY_NAME,
            'related_data' => $log->RELATED_DATA,
            'activity_description' => $log->ACTIVITY_DESCRIPTION,
            'username' => $log->accessLog?->USERNAME,
            'role' => $log->accessLog?->ROLE,
            'start_login' => optional($log->accessLog?->START_LOGIN)->format('Y-m-d H:i:s'),
            'end_login' => optional($log->accessLog?->END_LOGIN)->format('Y-m-d H:i:s'),
        ];
    }

    protected function paginationMeta($paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'next_page_url' => $paginator->nextPageUrl(),
            'prev_page_url' => $paginator->previousPageUrl(),
        ];
    }
}
