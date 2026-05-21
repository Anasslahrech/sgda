<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('articles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fournisseur_id')->nullable()->constrained('fournisseurs')->nullOnDelete();
            $table->string('designation');
            $table->string('reference_article')->nullable();
            $table->string('unite')->default('U')->comment('U, KG, ML, M2, M3, T, L, H');
            $table->decimal('prix_unitaire', 12, 2)->nullable()->comment('Prix de référence');
            $table->decimal('prix_min', 12, 2)->nullable();
            $table->decimal('prix_max', 12, 2)->nullable();
            $table->string('categorie')->nullable();
            $table->boolean('actif')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // Table pivot : historique des prix par fournisseur et article
        Schema::create('article_prix_historique', function (Blueprint $table) {
            $table->id();
            $table->foreignId('article_id')->constrained('articles')->cascadeOnDelete();
            $table->foreignId('fournisseur_id')->constrained('fournisseurs')->cascadeOnDelete();
            $table->foreignId('bon_commande_id')->nullable()->constrained('bons_commande')->nullOnDelete();
            $table->decimal('prix_unitaire', 12, 2);
            $table->date('date_prix');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('article_prix_historique');
        Schema::dropIfExists('articles');
    }
};