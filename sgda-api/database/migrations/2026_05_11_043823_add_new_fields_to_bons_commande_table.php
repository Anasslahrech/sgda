<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bons_commande', function (Blueprint $table) {
            $table->string('client_nom')->nullable()->after('user_id');
            $table->string('client_adresse')->nullable()->after('client_nom');
            $table->date('date_bc')->nullable()->after('client_adresse');
            $table->string('chantier')->nullable()->after('date_bc');
            $table->json('lignes')->nullable()->after('notes');
        });
    }

    public function down(): void
    {
        Schema::table('bons_commande', function (Blueprint $table) {
            $table->dropColumn(['client_nom', 'client_adresse', 'date_bc', 'chantier', 'lignes']);
        });
    }
};