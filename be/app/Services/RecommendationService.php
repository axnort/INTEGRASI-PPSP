<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class RecommendationService
{
    protected string $recommendationApiUrl;

    protected int $timeout = 60;

    public function __construct()
    {
        $this->recommendationApiUrl = config('services.recommendation_api_url', 'http://localhost:8002');
    }

    public function generateRecommendations(
        array $ewsData,
        string $namaSiswa,
        string $nisn,
        float $nilaiHarian = 0,
        float $nilaiUts = 0,
        float $persentaseHadir = 0,
        float $kkm = 75
    ): array {
        try {
            $mapelRisiko = collect($ewsData)
                ->filter(fn($item) => ($item['status'] ?? null) === 'RISIKO')
                ->map(fn($item) => [
                    'mapel'        => $item['mapel'] ?? $item['kode_mapel'] ?? 'Unknown',
                    'kode_mapel'   => $item['kode_mapel'] ?? 'UNKNOWN',
                    'nilai_akhir'  => (float) ($item['nilai_akhir'] ?? 0),
                    'nilai_harian' => (float) ($item['nilai_harian'] ?? $item['tugas'] ?? 0),
                    'uts'          => (float) ($item['uts'] ?? 0),
                ])
                ->values()
                ->toArray();

            if (empty($mapelRisiko)) {
                $mapelRisiko = collect($ewsData)
                    ->sortBy('nilai_akhir')
                    ->take(3)
                    ->map(fn($item) => [
                        'mapel'        => $item['mapel'] ?? $item['kode_mapel'] ?? 'Unknown',
                        'kode_mapel'   => $item['kode_mapel'] ?? 'UNKNOWN',
                        'nilai_akhir'  => (float) ($item['nilai_akhir'] ?? 0),
                        'nilai_harian' => (float) ($item['nilai_harian'] ?? $item['tugas'] ?? 0),
                        'uts'          => (float) ($item['uts'] ?? 0),
                    ])
                    ->values()
                    ->toArray();
            }

            if (empty($mapelRisiko)) {
                return [
                    'success' => false,
                    'recommendations' => [],
                    'error' => 'Tidak ada data mapel untuk di-analisis',
                ];
            }

            $nilaiHarian = $nilaiHarian ?: (float) (collect($mapelRisiko)->avg('nilai_harian') ?: 70);
            $nilaiUts = $nilaiUts ?: (float) (collect($mapelRisiko)->avg('uts') ?: 70);

            $payload = [
                'nama_siswa'       => $namaSiswa,
                'nisn'             => $nisn,
                'mapel_risiko'     => $mapelRisiko,
                'nilai_harian'     => $nilaiHarian,
                'nilai_uts'        => $nilaiUts,
                'persentase_hadir' => $persentaseHadir,
                'kkm'              => $kkm,
            ];

            Log::info('[RecommendationService] Generating recommendations', [
                'nisn'  => $nisn,
                'nama'  => $namaSiswa,
                'mapel' => count($mapelRisiko),
            ]);

            $response = Http::timeout($this->timeout)
                ->post($this->recommendationApiUrl . '/generate-recommendations', $payload);

            if (!$response->successful()) {
                throw new \Exception("API error: {$response->status()} - {$response->body()}");
            }

            $data = $response->json();

            if (!($data['success'] ?? false)) {
                throw new \Exception($data['error'] ?? 'Unknown error from API');
            }

            return [
                'success' => true,
                'recommendations' => $this->filterStudentFocusedRecommendations($data['recommendations'] ?? []),
            ];
        } catch (\Exception $e) {
            Log::error('[RecommendationService] Error generating recommendations', [
                'nisn' => $nisn,
                'error' => $e->getMessage(),
            ]);

            return [
                'success' => false,
                'recommendations' => [],
                'error' => $e->getMessage(),
            ];
        }
    }

    public function generateRecommendationsWithFallback(
        array $ewsData,
        string $namaSiswa,
        string $nisn = 'N/A',
        float $nilaiHarian = 0,
        float $nilaiUts = 0,
        float $persentaseHadir = 0
    ): array {
        $result = $this->generateRecommendations(
            $ewsData,
            $namaSiswa,
            $nisn,
            $nilaiHarian,
            $nilaiUts,
            $persentaseHadir
        );

        if ($result['success'] && !empty($result['recommendations'])) {
            return $result;
        }

        return $this->generateRuleBasedRecommendations(
            $ewsData,
            $nilaiHarian,
            $nilaiUts,
            $persentaseHadir
        );
    }

    protected function generateRuleBasedRecommendations(
        array $ewsData,
        float $nilaiHarian = 0,
        float $nilaiUts = 0,
        float $persentaseHadir = 0
    ): array {
        $recommendations = [];
        $kkm = 75;

        if ($nilaiHarian < $kkm * 0.6) {
            $recommendations[] = 'Perbanyak latihan soal harian untuk mapel yang nilainya rendah. Targetkan minimal 10 soal per hari dan catat nomor soal yang masih salah.';
        } elseif ($nilaiHarian < $kkm * 0.8) {
            $recommendations[] = 'Tingkatkan konsistensi belajar dengan jadwal 30 menit per hari untuk mengulang materi dan membuat rangkuman singkat.';
        }

        if ($nilaiUts < $kkm * 0.7) {
            $recommendations[] = 'Mulai belajar untuk UAS dari topik yang belum dikuasai di UTS, lalu ulangi latihan sampai Anda bisa menjelaskan langkah jawabannya.';
        }

        if ($persentaseHadir < 0.75) {
            $recommendations[] = 'Karena kehadiran Anda rendah, minta daftar materi yang tertinggal lalu kerjakan rangkuman dan latihan soal dari materi tersebut minggu ini.';
        }

        $mapelRendah = collect($ewsData)
            ->filter(fn($m) => ($m['nilai_akhir'] ?? 0) < $kkm)
            ->sortBy('nilai_akhir')
            ->take(2);

        foreach ($mapelRendah as $mapel) {
            $namaMapel = $mapel['mapel'] ?? $mapel['kode_mapel'] ?? 'Mapel';
            $gap = round(max(1, $kkm - ($mapel['nilai_akhir'] ?? 0)), 1);

            if ($gap > 15) {
                $recommendations[] = "{$namaMapel}: Nilai Anda masih jauh dari KKM. Fokuskan belajar pada materi dasar dan kerjakan minimal 10 soal latihan setiap hari.";
            } else {
                $recommendations[] = "{$namaMapel}: Anda perlu menambah sekitar {$gap} poin. Buat target mingguan dan ulangi soal yang sebelumnya salah.";
            }
        }

        if (empty($recommendations)) {
            $recommendations[] = 'Buat daftar 3 materi yang paling sulit dari mapel berisiko, lalu pelajari satu per satu selama 30 menit setiap hari.';
            $recommendations[] = 'Siapkan pertanyaan spesifik sebelum pelajaran atau remedial agar Anda tahu bagian mana yang harus diperbaiki.';
        }

        return [
            'success' => true,
            'recommendations' => array_slice($this->filterStudentFocusedRecommendations($recommendations), 0, 4),
        ];
    }

    protected function filterStudentFocusedRecommendations(array $recommendations): array
    {
        $blockedPatterns = [
            '/\bguru\s+(perlu|harus|dapat|sebaiknya|bisa|wajib)\b/i',
            '/\bwali\s+kelas\s+(perlu|harus|dapat|sebaiknya|bisa|wajib)\b/i',
            '/\borang\s+tua\s+(perlu|harus|dapat|sebaiknya|bisa|wajib)\b/i',
            '/\bsekolah\s+(perlu|harus|dapat|sebaiknya|bisa|wajib|menyediakan)\b/i',
            '/\badmin\s+(perlu|harus|dapat|sebaiknya|bisa|wajib)\b/i',
            '/\bpantau\s+siswa\b/i',
            '/\bberikan\s+(tugas|remedial|bimbingan|perhatian)\b/i',
            '/\bhubungi\s+orang\s+tua\b/i',
            '/\b(motivasi|semangat|percaya diri|emosi|stres|kesehatan|tidur|makan|keluarga|rumah|hobi|organisasi)\b/i',
        ];
        $academicPattern = '/\b(soal|latihan|materi|rangkuman|catatan|tugas|uts|uas|ujian|remedial|kkm|nilai|poin|mapel|pelajaran|topik|konsep|jawaban|rumus|mengulang|belajar|kuis|bab)\b/i';

        $filtered = [];
        foreach ($recommendations as $recommendation) {
            $text = trim(preg_replace('/^\s*(?:\d+[\.\)]|[-*•])\s*/u', '', (string) $recommendation));
            $text = preg_replace('/\s+/', ' ', $text);

            if ($text === '') {
                continue;
            }

            foreach ($blockedPatterns as $pattern) {
                if (preg_match($pattern, $text)) {
                    continue 2;
                }
            }

            if (!preg_match($academicPattern, $text)) {
                continue;
            }

            $filtered[] = $text;
        }

        return array_values(array_unique($filtered));
    }

    public function checkHealthStatus(): bool
    {
        try {
            $response = Http::timeout(5)
                ->get($this->recommendationApiUrl . '/health');

            return $response->successful();
        } catch (\Exception $e) {
            Log::warning('[RecommendationService] API health check failed', [
                'error' => $e->getMessage(),
            ]);

            return false;
        }
    }
}
