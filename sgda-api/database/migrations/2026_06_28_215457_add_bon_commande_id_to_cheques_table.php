<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cheques', function (Blueprint $table) {
            // Ajouter bon_commande_id si elle n'existe pas
            if (!Schema::hasColumn('cheques', 'bon_commande_id')) {
                $table->unsignedBigInteger('bon_commande_id')->nullable()->after('id');
                $table->foreign('bon_commande_id')
                      ->references('id')
                      ->on('bons_commande')
                      ->onDelete('set null');
            }

            // Ajouter date_echeance si elle n'existe pas
            if (!Schema::hasColumn('cheques', 'date_echeance')) {
                $table->date('date_echeance')->nullable()->after('date_emission');
            }
        });
    }

    public function down(): void
    {
        Schema::table('cheques', function (Blueprint $table) {
            $table->dropForeign(['bon_commande_id']);
            $table->dropColumn(['bon_commande_id', 'date_echeance']);
        });
    }
};