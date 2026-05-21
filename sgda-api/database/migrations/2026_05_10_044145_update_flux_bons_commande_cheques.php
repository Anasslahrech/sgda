<?php
// database/migrations/2024_06_01_000001_update_flux_bons_commande_cheques.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Corriger le statut de bons_commande (anciens: en_cours,livre,annule)
        //    → nouveau flux: en_attente (magasinier), valide, rejete, en_cours, livre, annule
        DB::statement("ALTER TABLE bons_commande MODIFY COLUMN statut ENUM(
            'en_attente','valide','rejete','en_cours','livre','annule'
        ) NOT NULL DEFAULT 'en_attente'");

        // 2. Ajouter valide_par si pas déjà présent
        if (!Schema::hasColumn('bons_commande', 'valide_par')) {
            Schema::table('bons_commande', function (Blueprint $table) {
                $table->foreignId('valide_par')->nullable()->after('statut')
                      ->constrained('users')->nullOnDelete();
            });
        }

        // 3. Ajouter bon_commande_id dans cheques (cheque créé directement depuis BC)
        //    + rendre paiement_id nullable (optionnel dans nouveau flux)
        Schema::table('cheques', function (Blueprint $table) {
            // rendre paiement_id nullable
            $table->unsignedBigInteger('paiement_id')->nullable()->change();

            // lier directement au BC
            $table->foreignId('bon_commande_id')->nullable()->after('paiement_id')
                  ->constrained('bons_commande')->nullOnDelete();
        });
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE bons_commande MODIFY COLUMN statut ENUM(
            'en_cours','livre','annule'
        ) NOT NULL DEFAULT 'en_cours'");

        Schema::table('bons_commande', function (Blueprint $table) {
            $table->dropForeign(['valide_par']);
            $table->dropColumn('valide_par');
        });

        Schema::table('cheques', function (Blueprint $table) {
            $table->dropForeign(['bon_commande_id']);
            $table->dropColumn('bon_commande_id');
        });
    }
};