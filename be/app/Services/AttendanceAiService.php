<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;

class AttendanceAiService
{
    public function detectAttendance(UploadedFile $file, array $options = []): array
    {
        $endpoint = rtrim(env('ATTENDANCE_AI_BASE_URL', 'http://127.0.0.1:5051'), '/')
            . '/cv/attendance/detect';

        $payload = array_filter([
            'dataset_dir' => $options['dataset_dir'] ?? null,
            'output_path' => $options['output_path'] ?? null,
            'force_rebuild_gallery' => isset($options['force_rebuild_gallery'])
                ? ($options['force_rebuild_gallery'] ? 'true' : 'false')
                : null,
            'match_threshold' => isset($options['match_threshold'])
                ? (string) $options['match_threshold']
                : null,
            'min_face_size' => isset($options['min_face_size'])
                ? (string) $options['min_face_size']
                : null,
        ], static fn ($value) => $value !== null && $value !== '');

        try {
            $response = Http::timeout((int) env('ATTENDANCE_AI_TIMEOUT', 120))
                ->attach(
                    'classroom_image',
                    fopen($file->getRealPath(), 'r'),
                    $file->getClientOriginalName()
                )
                ->post($endpoint, $payload);
        } catch (\Throwable $e) {
            return [
                'success' => false,
                'message' => 'Gagal terhubung ke service attendance AI.',
                'status_code' => 500,
                'error' => $e->getMessage(),
            ];
        }

        $data = $response->json();
        if (!is_array($data)) {
            $data = [];
        }

        $isSuccess = $response->successful() && (($data['success'] ?? false) === true);

        return [
            'success' => $isSuccess,
            'message' => $data['message'] ?? ($response->successful()
                ? 'Permintaan ke service attendance AI berhasil.'
                : 'Service attendance AI mengembalikan error.'),
            'status_code' => $response->status(),
            'output_path' => $data['output_path'] ?? null,
            'output_path_absolute' => $data['output_path_absolute'] ?? null,
            'elapsed_time' => $data['elapsed_time'] ?? null,
            'results' => is_array($data['results'] ?? null) ? $data['results'] : [],
            'raw' => $data,
            'error' => $data['error'] ?? null,
        ];
    }

    public function mapDetectionResults(array $results): array
    {
        return collect($results)
            ->map(function (array $item) {
                $bbox = $item['bbox'] ?? [];

                return [
                    'label' => $item['label'] ?? null,
                    'distance' => $item['distance'] ?? null,
                    'confidence' => $item['confidence'] ?? null,
                    'bbox_x1' => $bbox['x1'] ?? null,
                    'bbox_y1' => $bbox['y1'] ?? null,
                    'bbox_x2' => $bbox['x2'] ?? null,
                    'bbox_y2' => $bbox['y2'] ?? null,
                    'status' => $item['status'] ?? null,
                    'face_index' => $item['face_index'] ?? null,
                ];
            })
            ->values()
            ->all();
    }
}
