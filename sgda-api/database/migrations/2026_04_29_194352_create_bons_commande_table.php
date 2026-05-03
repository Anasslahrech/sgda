<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bons_commande', function (Blueprint $table) {
            $table->id();
            $table->foreignId('demande_id')->constrained('demandes_achat')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users');
            $table->string('reference')->unique();
            $table->string('fournisseur');
            $table->text('adresse_fournisseur')->nullable();
            $table->decimal('montant_ht', 12, 2)->default(0);
            $table->decimal('tva', 5, 2)->default(20);
            $table->decimal('montant_ttc', 12, 2)->default(0);
            $table->enum('statut', ['en_cours', 'livre', 'annule'])->default('en_cours');
            $table->date('date_livraison_prevue')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bons_commande');
    }
};