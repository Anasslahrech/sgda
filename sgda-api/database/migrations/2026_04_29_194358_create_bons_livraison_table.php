<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('bons_livraison', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bon_commande_id')->constrained('bons_commande')->onDelete('cascade');
            $table->string('reference')->unique();
            $table->enum('statut', ['bloque', 'debloque', 'recu'])->default('bloque');
            $table->date('date_livraison')->nullable();
            $table->timestamp('date_reception')->nullable();
            $table->foreignId('recu_par')->nullable()->constrained('users')->nullOnDelete();
            $table->text('observations')->nullable();
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('bons_livraison'); }
};