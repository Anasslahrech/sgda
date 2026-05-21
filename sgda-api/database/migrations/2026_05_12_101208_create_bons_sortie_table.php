<?php
// database/migrations/xxxx_create_bons_sortie_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bons_sortie', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bon_livraison_id')->constrained('bons_livraison')->onDelete('cascade');
            $table->foreignId('bon_commande_id')->constrained('bons_commande')->onDelete('cascade');
            $table->foreignId('genere_par')->constrained('users')->onDelete('cascade');
            $table->string('reference')->unique();
            $table->string('fournisseur')->nullable();
            $table->string('chantier')->nullable();
            $table->json('lignes')->nullable();       // copie des lignes livrées
            $table->decimal('montant_ttc', 12, 2)->nullable();
            $table->timestamp('date_sortie')->nullable();
            $table->text('observations')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bons_sortie');
    }
};