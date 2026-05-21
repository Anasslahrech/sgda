<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bons_commande', function (Blueprint $table) {

            // ── Colonne valide_par ─────────────────────────────────────
            if (!Schema::hasColumn('bons_commande', 'valide_par')) {
                $table->foreignId('valide_par')
                      ->nullable()
                      ->after('user_id')
                      ->constrained('users')
                      ->nullOnDelete();
            }

            // ── Infos client/société ───────────────────────────────────
            if (!Schema::hasColumn('bons_commande', 'client_nom')) {
                $table->string('client_nom')->nullable()->after('reference');
            }

            if (!Schema::hasColumn('bons_commande', 'client_adresse')) {
                $table->text('client_adresse')->nullable()->after('client_nom');
            }

            if (!Schema::hasColumn('bons_commande', 'date_bc')) {
                $table->date('date_bc')->nullable()->after('client_adresse');
            }

            // ── Fournisseur ────────────────────────────────────────────
            if (!Schema::hasColumn('bons_commande', 'adresse_fournisseur')) {
                $table->text('adresse_fournisseur')->nullable()->after('fournisseur');
            }

            // ── Chantier & chef chantier (saisie manuelle → PDF) ───────
            if (!Schema::hasColumn('bons_commande', 'chantier')) {
                $table->string('chantier')->nullable()->after('adresse_fournisseur');
            }

            if (!Schema::hasColumn('bons_commande', 'chef_chantier')) {
                $table->string('chef_chantier')->nullable()->after('chantier');
            }

            // ── Lignes JSON ────────────────────────────────────────────
            if (!Schema::hasColumn('bons_commande', 'lignes')) {
                $table->json('lignes')->nullable()->after('montant_ttc');
            }

            // ── Correction de l'enum statut ────────────────────────────
            // On modifie le type pour inclure toutes les valeurs nécessaires.
            // Utilise DB::statement car Laravel ne supporte pas nativement
            // la modification d'enum via $table->enum()->change() sur MySQL < 8.
            \DB::statement("
                ALTER TABLE bons_commande
                MODIFY COLUMN statut ENUM(
                    'en_attente',
                    'valide',
                    'rejete',
                    'en_cours',
                    'livre',
                    'regle',
                    'annule'
                ) NOT NULL DEFAULT 'en_attente'
            ");
        });
    }

    public function down(): void
    {
        Schema::table('bons_commande', function (Blueprint $table) {

            // Supprimer la clé étrangère avant la colonne
            if (Schema::hasColumn('bons_commande', 'valide_par')) {
                $table->dropForeign(['valide_par']);
                $table->dropColumn('valide_par');
            }

            foreach ([
                'client_nom',
                'client_adresse',
                'date_bc',
                'adresse_fournisseur',
                'chantier',
                'chef_chantier',
                'lignes',
            ] as $col) {
                if (Schema::hasColumn('bons_commande', $col)) {
                    $table->dropColumn($col);
                }
            }

            // Remettre l'ancien enum
            \DB::statement("
                ALTER TABLE bons_commande
                MODIFY COLUMN statut ENUM(
                    'en_cours',
                    'livre',
                    'annule'
                ) NOT NULL DEFAULT 'en_cours'
            ");
        });
    }
};