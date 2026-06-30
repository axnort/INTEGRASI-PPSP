<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\ListAccessLogRequest;
use App\Models\AccessLog;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class AccessLogController extends Controller
{
    private const COFFEESHOP_ROLE_PATTERNS = [
        'kitchen',
        'kasir',
        'barista',
        'waiter',
        'guru_koor%',
        'guru_pend%',
    ];

    public function index(ListAccessLogRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $perPage = (int) ($validated['per_page'] ?? $request->query('perPage', 10));

        $query = AccessLog::query()
            ->with(['activities' => fn ($query) => $query->orderByDesc('ID_ACTIVITY_LOG')])
            ->where(function (Builder $query): void {
                foreach (self::COFFEESHOP_ROLE_PATTERNS as $pattern) {
                    str_contains($pattern, '%')
                        ? $query->orWhere('ROLE', 'like', $pattern)
                        : $query->orWhere('ROLE', $pattern);
                }
            });

        $this->applyFilters($query, $request);
        $this->applySorting($query, $request);

        $logs = $query->paginate($perPage);

        return $this->success([
            $logs->getCollection()->map(fn (AccessLog $log): array => $this->mapAccessLog($log))->values()->all(),
            $this->paginationMeta($logs),
        ], 'Data log akses coffeeshop berhasil diambil.');
    }

    public function show(ListAccessLogRequest $request, AccessLog $accessLog): JsonResponse
    {
        $query = $accessLog->activities()
            ->orderByDesc('EVENT_TIME');

        $filter = trim((string) $request->query('filter', ''));
        if ($filter !== '') {
            $query->where(function (Builder $query) use ($filter): void {
                $query->where('ACTIVITY_NAME', 'like', "%{$filter}%")
                    ->orWhere('RELATED_DATA', 'like', "%{$filter}%")
                    ->orWhere('ACTIVITY_DESCRIPTION', 'like', "%{$filter}%");
            });
        }

        if ($request->query('event_time_from')) {
            $query->where('EVENT_TIME', '>=', $request->query('event_time_from'));
        }

        if ($request->query('event_time_to')) {
            $query->where('EVENT_TIME', '<=', $request->query('event_time_to'));
        }

        $perPage = (int) $request->query('perPage', $request->query('per_page', 10));
        $logs = $query->paginate($perPage);

        return $this->success([
            $logs->getCollection()->map(fn ($log): array => [
                'id_activity_log' => $log->ID_ACTIVITY_LOG,
                'id_access_log' => $log->ID_ACCESS_LOG,
                'event_time' => optional($log->EVENT_TIME)->format('Y-m-d H:i:s'),
                'actor_username' => $log->ACTOR_USERNAME,
                'actor_role' => $log->ACTOR_ROLE,
                'activity_name' => $log->ACTIVITY_NAME,
                'related_data' => $log->RELATED_DATA,
                'activity_description' => $log->ACTIVITY_DESCRIPTION,
            ])->values()->all(),
            $this->paginationMeta($logs),
        ], 'Data detail log coffeeshop berhasil diambil.');
    }

    protected function applyFilters(Builder $query, ListAccessLogRequest $request): void
    {
        $filter = trim((string) $request->query('filter', ''));
        if ($filter !== '') {
            $query->where(function (Builder $query) use ($filter): void {
                $query->where('USERNAME', 'like', "%{$filter}%")
                    ->orWhere('ROLE', 'like', "%{$filter}%");
            });
        }

        if ($request->query('username')) {
            $query->where('USERNAME', $request->query('username'));
        }

        if ($request->query('role')) {
            $query->where('ROLE', 'like', $request->query('role').'%');
        }

        $query
            ->when($request->query('start_login_from'), fn (Builder $query, string $value) => $query->where('START_LOGIN', '>=', $value))
            ->when($request->query('start_login_to'), fn (Builder $query, string $value) => $query->where('START_LOGIN', '<=', $value))
            ->when($request->query('end_login_from'), fn (Builder $query, string $value) => $query->where('END_LOGIN', '>=', $value))
            ->when($request->query('end_login_to'), fn (Builder $query, string $value) => $query->where('END_LOGIN', '<=', $value))
            ->when($request->query('date_from'), fn (Builder $query, string $value) => $query->where('START_LOGIN', '>=', $value.' 00:00:00'))
            ->when($request->query('date_to'), fn (Builder $query, string $value) => $query->where('START_LOGIN', '<=', $value.' 23:59:59'));
    }

    protected function applySorting(Builder $query, ListAccessLogRequest $request): void
    {
        $sortBy = (string) $request->query('sort_by', 'start_login');
        $sortDir = strtolower((string) $request->query('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';

        match ($sortBy) {
            'username' => $query->orderBy('USERNAME', $sortDir),
            'role' => $query->orderBy('ROLE', $sortDir),
            'end_login' => $query->orderBy('END_LOGIN', $sortDir),
            'aktivitas' => $query->withCount('activities')->orderBy('activities_count', $sortDir),
            default => $query->orderBy('START_LOGIN', $sortDir),
        };
    }

    protected function mapAccessLog(AccessLog $log): array
    {
        $activities = $log->activities
            ->map(fn ($activity): array => [
                'id_activity_log' => $activity->ID_ACTIVITY_LOG,
                'event_time' => optional($activity->EVENT_TIME)->format('Y-m-d H:i:s'),
                'activity_name' => $activity->ACTIVITY_NAME,
                'related_data' => $activity->RELATED_DATA,
                'activity_description' => $activity->ACTIVITY_DESCRIPTION,
            ])
            ->values()
            ->all();

        return [
            'id_access_log' => $log->ID_ACCESS_LOG,
            'start_login' => optional($log->START_LOGIN)->format('Y-m-d H:i:s'),
            'end_login' => optional($log->END_LOGIN)->format('Y-m-d H:i:s'),
            'username' => $log->USERNAME,
            'role' => $log->ROLE,
            'activities' => $activities,
            'activity_logs' => $activities,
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
