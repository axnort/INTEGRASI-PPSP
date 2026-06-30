<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class EwsService
{
    protected string $baseUrl;

    protected int $timeout;

    public function __construct()
    {
        $this->baseUrl = rtrim(config('services.ews.url', 'http://localhost:8001'), '/');
        $this->timeout = (int) config('services.ews.timeout', 10);
    }

    public function isHealthy(): bool
    {
        try {
            return Http::timeout($this->timeout)
                ->get("{$this->baseUrl}/health")
                ->successful();
        } catch (\Throwable $e) {
            Log::warning('[EwsService] Health check failed', [
                'error' => $e->getMessage(),
            ]);

            return false;
        }
    }

    public function predictBatch(array $records): ?array
    {
        try {
            $response = Http::timeout($this->timeout)
                ->post("{$this->baseUrl}/predict/batch", [
                    'records' => $records,
                ]);

            if (!$response->successful()) {
                Log::error('[EwsService] Predict batch failed', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return null;
            }

            $data = $response->json();

            if (isset($data['results']) && is_array($data['results'])) {
                return $data['results'];
            }

            if (is_array($data) && array_is_list($data)) {
                return $data;
            }

            Log::error('[EwsService] Predict batch response is not recognized', [
                'response' => $data,
            ]);

            return null;
        } catch (\Throwable $e) {
            Log::error('[EwsService] Predict batch exception', [
                'error' => $e->getMessage(),
            ]);

            return null;
        }
    }
}
