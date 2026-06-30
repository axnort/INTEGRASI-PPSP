<?php

namespace App\Providers;

use App\Services\FileUploadService;
use App\Services\Impl\FileUploadServiceImpl;
use App\Services\Impl\JadwalGuruServiceImpl;
use App\Services\Impl\LessonPlanServiceImpl;
use App\Services\JadwalGuruService;
use App\Services\LessonPlanService;
use App\Support\PerpustakaanReportSigner;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\View;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(FileUploadService::class, FileUploadServiceImpl::class);
        $this->app->singleton(LessonPlanService::class, LessonPlanServiceImpl::class);
        $this->app->singleton(JadwalGuruService::class, JadwalGuruServiceImpl::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        \Carbon\Carbon::setLocale('id');
    }
}
