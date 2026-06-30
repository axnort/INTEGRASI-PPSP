<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('tr_pkg', function (Blueprint $table) {
            $table->text('CATATAN_EVALUATOR')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tr_pkg', function (Blueprint $table) {
            $table->char('CATATAN_EVALUATOR', 10)->nullable()->change();
        });
    }
};
