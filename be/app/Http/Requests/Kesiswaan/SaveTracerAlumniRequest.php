<?php

namespace App\Http\Requests\Kesiswaan;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaveTracerAlumniRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $answers = $this->input('answers');

        if (!is_array($answers)) {
            return;
        }

        $this->merge([
            'answers' => array_map(fn ($item) => [
                'question_id' => $item['question_id'] ?? null,
                'answer' => isset($item['answer'])
                    ? strip_tags(trim((string) $item['answer']))
                    : null,
            ], $answers),
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'answers' => ['required', 'array', 'min:1'],
            'answers.*.question_id' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('mst_pertanyaan_tracer', 'ID_MST_PERTANYAAN')
                    ->where(fn ($query) => $query->where('IS_DELETE', 0)),
            ],
            'answers.*.answer' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $inputAnswers = $this->input('answers', []);

            if (!is_array($inputAnswers)) {
                return;
            }

            $answers = collect($inputAnswers)
                ->mapWithKeys(fn ($item) => [(int) ($item['question_id'] ?? 0) => trim((string) ($item['answer'] ?? ''))]);

            $activityAnswer = $answers->get(6, '');
            $activities = $this->activitiesFromAnswer($activityAnswer);

            if ($activities->intersect(['Belum bekerja', 'Lainnya'])->isNotEmpty() && $activities->count() > 1) {
                $validator->errors()->add('answers', 'Pilihan Belum bekerja atau Lainnya tidak boleh digabung dengan aktivitas lain.');
                return;
            }

            $requiredQuestionIds = $this->requiredQuestionIds($activityAnswer);
            $extraQuestionIds = $answers->keys()->diff($requiredQuestionIds);

            if ($extraQuestionIds->isNotEmpty()) {
                $validator->errors()->add('answers', 'Terdapat jawaban untuk pertanyaan tracer yang tidak relevan.');
                return;
            }

            foreach ($requiredQuestionIds as $questionId) {
                if (!$answers->has($questionId) || $answers->get($questionId) === '') {
                    $validator->errors()->add('answers', 'Semua pertanyaan tracer yang relevan wajib diisi.');
                    break;
                }
            }
        });
    }

    public function messages(): array
    {
        return [
            'answers.required' => 'Data jawaban tracer wajib dikirim.',
            'answers.array' => 'Format jawaban tracer tidak valid.',
            'answers.min' => 'Minimal terdapat satu jawaban tracer.',
            'answers.*.question_id.required' => 'ID pertanyaan wajib diisi.',
            'answers.*.question_id.distinct' => 'Pertanyaan tracer tidak boleh dikirim lebih dari satu kali.',
            'answers.*.question_id.exists' => 'Pertanyaan tracer tidak ditemukan.',
            'answers.*.answer.string' => 'Jawaban harus berupa teks.',
            'answers.*.answer.max' => 'Jawaban maksimal 255 karakter.',
        ];
    }

    private function requiredQuestionIds(string $activityAnswer): array
    {
        $activities = $this->activitiesFromAnswer($activityAnswer);

        $ids = collect(range(1, 7));

        if ($activities->contains('Bekerja')) {
            $ids = $ids->merge(range(8, 15))->merge([27, 28]);
        }

        if ($activities->contains('Berwirausaha')) {
            $ids = $ids->merge(range(16, 22))->merge([29, 30]);
        }

        if ($activities->contains('Melanjutkan studi')) {
            $ids = $ids->merge(range(23, 26));
        }

        if ($activities->contains('Bekerja') && $activities->contains('Melanjutkan studi')) {
            $ids = $ids->merge([31, 32]);
        }

        if ($activities->contains('Berwirausaha') && $activities->contains('Melanjutkan studi')) {
            $ids = $ids->merge([33, 34]);
        }

        return $ids->unique()->sort()->values()->all();
    }

    private function activitiesFromAnswer(string $activityAnswer)
    {
        return collect(explode(',', $activityAnswer))
            ->map(fn ($activity) => trim($activity))
            ->filter()
            ->unique()
            ->values();
    }
}
