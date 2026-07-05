<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('virement_beneficiaires', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('nom');
            $table->string('numero_compte', 50);
            $table->string('banque');
            $table->boolean('actif')->default(true);
            $table->boolean('partage')->default(false); // visible par tous les comptables
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('virement_beneficiaires');
    }
};