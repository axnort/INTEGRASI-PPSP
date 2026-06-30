<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\SaveTracerAlumniRequest;
use App\Models\PertanyaanTracer;
use App\Models\Siswa;
use App\Models\Tracer;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TracerAlumniController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $alumni = $this->authenticatedAlumni($request);

        if (!$alumni) {
            return ApiResponse::forbidden('Akses alumni tidak valid');
        }

        $questions = PertanyaanTracer::query()
            ->orderBy('ID_MST_PERTANYAAN')
            ->get();

        $answers = $alumni->tracers()
            ->get()
            ->keyBy('ID_MST_PERTANYAAN');

        $data = $questions->map(function (PertanyaanTracer $question) use ($answers) {
            $answer = $answers->get($question->ID_MST_PERTANYAAN);
            $metadata = $this->inputMetadataForQuestion((int) $question->ID_MST_PERTANYAAN);

            return [
                'question_id' => $question->ID_MST_PERTANYAAN,
                'question' => $question->PERTANYAAN_TRACER,
                'input_type' => $metadata['type'],
                'options' => $metadata['options'],
                'placeholder' => $metadata['placeholder'],
                'tracer_id' => $answer?->ID_TRACER,
                'answer' => $answer?->JAWABAN_PERTANYAAN,
            ];
        })->values();

        return ApiResponse::success([
            'alumni' => [
                'id' => $alumni->ID_SISWA_TETAP,
                'nama' => $alumni->NAMA_SISWA_TETAP,
                'tahun_lulus' => $alumni->TAHUN_LULUS,
            ],
            'data' => $data,
        ], 'Data tracer berhasil dimuat');
    }

    public function store(SaveTracerAlumniRequest $request): JsonResponse
    {
        $alumni = $this->authenticatedAlumni($request);

        if (!$alumni) {
            return ApiResponse::forbidden('Akses alumni tidak valid');
        }

        if ($alumni->tracers()->exists()) {
            return ApiResponse::error('Data tracer alumni ini sudah pernah diisi', 409);
        }

        $answers = $request->validated('answers');

        if (!$this->allQuestionsAreActive($answers)) {
            return ApiResponse::error('Terdapat pertanyaan tracer yang tidak valid', 422);
        }

        DB::transaction(function () use ($answers, $alumni): void {
            foreach ($answers as $answer) {
                Tracer::create([
                    'ID_MST_PERTANYAAN' => $answer['question_id'],
                    'ID_SISWA_TETAP' => $alumni->ID_SISWA_TETAP,
                    'JAWABAN_PERTANYAAN' => $answer['answer'],
                ]);
            }
        });

        return ApiResponse::success(
            $this->savedAnswers($alumni),
            'Data tracer berhasil disimpan',
            201
        );
    }

    public function update(SaveTracerAlumniRequest $request): JsonResponse
    {
        $alumni = $this->authenticatedAlumni($request);

        if (!$alumni) {
            return ApiResponse::forbidden('Akses alumni tidak valid');
        }

        if (!$alumni->tracers()->exists()) {
            return ApiResponse::notFound('Data tracer alumni belum pernah diisi');
        }

        $answers = $request->validated('answers');

        if (!$this->allQuestionsAreActive($answers)) {
            return ApiResponse::error('Terdapat pertanyaan tracer yang tidak valid', 422);
        }

        DB::transaction(function () use ($answers, $alumni): void {
            $submittedQuestionIds = collect($answers)->pluck('question_id')->map(fn ($id) => (int) $id)->all();

            foreach ($answers as $answer) {
                Tracer::updateOrCreate(
                    [
                        'ID_SISWA_TETAP' => $alumni->ID_SISWA_TETAP,
                        'ID_MST_PERTANYAAN' => $answer['question_id'],
                    ],
                    [
                        'JAWABAN_PERTANYAAN' => $answer['answer'],
                    ]
                );
            }

            $alumni->tracers()
                ->whereNotIn('ID_MST_PERTANYAAN', $submittedQuestionIds)
                ->delete();
        });

        return ApiResponse::success(
            $this->savedAnswers($alumni),
            'Data tracer berhasil diperbarui'
        );
    }

    private function savedAnswers(Siswa $alumni)
    {
        return $alumni->tracers()
            ->with('pertanyaanTracer')
            ->orderBy('ID_MST_PERTANYAAN')
            ->get();
    }

    private function allQuestionsAreActive(array $answers): bool
    {
        $questionIds = collect($answers)
            ->pluck('question_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        return PertanyaanTracer::query()
            ->whereIn('ID_MST_PERTANYAAN', $questionIds)
            ->count() === $questionIds->count();
    }

    private function authenticatedAlumni(Request $request): ?Siswa
    {
        $alumni = $request->user();

        return $alumni instanceof Siswa && $alumni->TAHUN_LULUS !== null
            ? $alumni
            : null;
    }

    private function inputMetadataForQuestion(int $questionId): array
    {
        $incomeOptions = ['Di bawah', 'Setara', 'Di atas', 'Tidak ada pendapatan'];
        $yesNoOptions = ['Ya, sesuai', 'Tidak sesuai'];

        $metadata = [
            1 => ['type' => 'radio', 'options' => ['Belum menikah', 'Sudah menikah']],
            2 => ['type' => 'text', 'placeholder' => 'Contoh: Prov. D.I. Yogyakarta'],
            3 => ['type' => 'text', 'placeholder' => 'Contoh: Kota Yogyakarta'],
            4 => ['type' => 'email', 'placeholder' => 'nama@email.com'],
            5 => ['type' => 'tel', 'placeholder' => '08xxxxxxxxxx'],
            6 => ['type' => 'checkbox', 'options' => ['Bekerja', 'Berwirausaha', 'Melanjutkan studi', 'Belum bekerja', 'Lainnya']],
            7 => ['type' => 'textarea'],
            8 => ['type' => 'number', 'placeholder' => 'Tuliskan dalam satuan bulan'],
            9 => ['type' => 'text', 'placeholder' => 'Contoh: Sertifikat Kompetensi Kuliner'],
            10 => ['type' => 'text', 'placeholder' => 'Contoh: Commis Chef'],
            11 => ['type' => 'text', 'placeholder' => 'Contoh: Hotel Abadi Yogyakarta'],
            12 => ['type' => 'text', 'placeholder' => 'Contoh: Prov. D.I. Yogyakarta'],
            13 => ['type' => 'text', 'placeholder' => 'Contoh: Kota Yogyakarta'],
            14 => ['type' => 'text', 'placeholder' => 'Contoh: Indonesia'],
            15 => ['type' => 'radio', 'options' => $yesNoOptions],
            16 => ['type' => 'text', 'placeholder' => 'Contoh: Prov. D.I. Yogyakarta'],
            17 => ['type' => 'text', 'placeholder' => 'Contoh: Kota Yogyakarta'],
            18 => ['type' => 'text', 'placeholder' => 'Contoh: Indonesia'],
            19 => ['type' => 'text', 'placeholder' => 'Contoh: Kuliner'],
            20 => ['type' => 'text', 'placeholder' => 'Contoh: Makanan'],
            21 => ['type' => 'radio', 'options' => $yesNoOptions],
            22 => ['type' => 'text', 'placeholder' => 'Contoh: Dapur Sekar'],
            23 => ['type' => 'radio', 'options' => ['D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3', 'Lainnya']],
            24 => ['type' => 'text', 'placeholder' => 'Contoh: Universitas Negeri Yogyakarta'],
            25 => ['type' => 'text', 'placeholder' => 'Contoh: Pendidikan Tata Boga'],
            26 => ['type' => 'radio', 'options' => $yesNoOptions],
            27 => ['type' => 'radio', 'options' => $incomeOptions],
            28 => ['type' => 'radio', 'options' => $incomeOptions],
            29 => ['type' => 'radio', 'options' => $incomeOptions],
            30 => ['type' => 'radio', 'options' => $incomeOptions],
            31 => ['type' => 'radio', 'options' => $incomeOptions],
            32 => ['type' => 'radio', 'options' => $incomeOptions],
            33 => ['type' => 'radio', 'options' => $incomeOptions],
            34 => ['type' => 'radio', 'options' => $incomeOptions],
        ];

        return array_merge(
            ['type' => 'textarea', 'options' => [], 'placeholder' => null],
            $metadata[$questionId] ?? []
        );
    }
}
