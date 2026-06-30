<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class AiRaporService
{
    protected string $baseUrl;
    protected int $timeout;

    public function __construct()
    {
        $this->baseUrl = rtrim((string) config('services.ai_rapor.base_url'), '/');
        $this->timeout = (int) config('services.ai_rapor.timeout', 600);
    }

    public function generateRaporNote(array $payload): array
    {
        return $this->post('/llm/generate-rapor-note', $payload);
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
            throw new RuntimeException('Service AI rapor tidak dapat dihubungi.');
        } catch (RequestException $exception) {
            $message = $exception->response?->json('message')
                ?? $exception->response?->body()
                ?? 'Terjadi kesalahan saat memanggil service AI rapor.';

            throw new RuntimeException($message);
        }

        $data = $response->json();

        if (! is_array($data)) {
            throw new RuntimeException('Response AI rapor tidak valid.');
        }

        return $data;
    }
}
