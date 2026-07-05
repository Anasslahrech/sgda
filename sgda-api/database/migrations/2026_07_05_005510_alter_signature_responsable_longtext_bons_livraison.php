<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bons_livraison', function (Blueprint $table) {
            $table->longText('signature_responsable')->nullable()->change();
            $table->longText('signature_chauffeur')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('bons_livraison', function (Blueprint $table) {
            $table->string('signature_responsable')->nullable()->change();
            $table->string('signature_chauffeur')->nullable()->change();
        });
    }
};