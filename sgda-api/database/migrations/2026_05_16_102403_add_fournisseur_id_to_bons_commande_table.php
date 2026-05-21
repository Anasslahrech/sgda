<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bons_commande', function (Blueprint $table) {
            // On ajoute fournisseur_id en gardant fournisseur (string) pour
            // la compatibilité avec les anciens enregistrements et le PDF.
            // Une fois la migration des données faite, fournisseur peut
            // devenir un champ calculé depuis la relation.
            $table->foreignId('fournisseur_id')
                  ->nullable()
                  ->after('fournisseur')
                  ->constrained('fournisseurs')
                  ->nullOnDelete();

            // Champ chef_chantier (string) déjà présent via migration précédente.
            // On ajoute également adresse_fournisseur si absent.
            if (!Schema::hasColumn('bons_commande', 'adresse_fournisseur')) {
                $table->text('adresse_fournisseur')->nullable()->after('fournisseur_id');
            }
        });
    }

    public function down(): void
    {
        Schema::table('bons_commande', function (Blueprint $table) {
            $table->dropForeign(['fournisseur_id']);
            $table->dropColumn('fournisseur_id');
        });
    }
};