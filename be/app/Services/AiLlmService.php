<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class AiLlmService
{
    protected string $baseUrl;
    protected int $timeout;

    public function __construct()
    {
        $this->baseUrl = rtrim((string) config('services.ai_llm.base_url', 'http://127.0.0.1:5050'), '/');
        $this->timeout = (int) config('services.ai_llm.timeout', 600);
    }

    public function recommendMaterial(array $payload): array
    {
        return $this->post('/llm/recommend-material', $payload);
    }

    public function generateWeeklyLessonPlan(array $payload): array
    {
        return $this->post('/llm/generate-weekly-lesson-plan', $payload);
    }

    protected function post(string $path, array $payload): array
    {
        @set_time_limit($this->timeout + 30);
        @ini_set('max_execution_time', (string) ($this->timeout + 30));

        try {
            $response = Http::timeout($this->timeout)
                ->acceptJson()
                ->asJson()
                ->post($this->baseUrl . $path, $payload);

            $response->throw();
        } catch (ConnectionException $exception) {
            throw new RuntimeException('Service AI tidak dapat dihubungi.');
        } catch (RequestException $exception) {
            $message = $exception->response?->json('message')
                ?? $exception->response?->body()
                ?? 'Terjadi kesalahan saat memanggil service AI.';

            throw new RuntimeException($message);
        }

        $data = $response->json();

        if (! is_array($data)) {
            throw new RuntimeException('Response AI tidak valid.');
        }

        return $data;
    }
}
