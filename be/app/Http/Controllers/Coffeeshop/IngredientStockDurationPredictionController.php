<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Requests\Coffeeshop\ListIngredientStockDurationPredictionRequest;
use App\Http\Requests\Coffeeshop\MetricsIngredientStockDurationPredictionRequest;
use App\Http\Requests\Coffeeshop\PredictIngredientStockDurationRequest;
use App\Services\Coffeeshop\IngredientStockDurationPredictionService;
use Illuminate\Http\JsonResponse;
use RuntimeException;

class IngredientStockDurationPredictionController extends Controller
{
    public function __construct(
        private readonly IngredientStockDurationPredictionService $predictionService,
    ) {
    }

    public function index(ListIngredientStockDurationPredictionRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            $predictions = $this->predictionService->getStoredPredictions(
                isset($validated['bahan_baku_id']) ? (int) $validated['bahan_baku_id'] : null,
                isset($validated['observation_days']) ? (int) $validated['observation_days'] : null,
                isset($validated['limit']) ? (int) $validated['limit'] : 50,
            );

            return response()->json([
                'message' => 'Estimasi lama stok bahan baku berhasil dibaca.',
                'data' => $predictions,
            ]);
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 500);
        }
    }

    public function metrics(MetricsIngredientStockDurationPredictionRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            return response()->json([
                'message' => 'Informasi perhitungan estimasi lama stok bahan baku berhasil dibaca.',
                'data' => $this->predictionService->getMetrics(
                    isset($validated['observation_days']) ? (int) $validated['observation_days'] : null,
                ),
            ]);
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 500);
        }
    }

    public function predict(PredictIngredientStockDurationRequest $request): JsonResponse
    {
        try {
            $prediction = $this->predictionService->predict($request->validated());

            return response()->json([
                'message' => 'Estimasi lama stok bahan baku berhasil dihitung.',
                'data' => $prediction,
            ]);
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 500);
        }
    }
}
