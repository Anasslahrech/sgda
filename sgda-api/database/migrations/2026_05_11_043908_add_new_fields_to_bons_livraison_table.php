<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bons_livraison', function (Blueprint $table) {
            $table->string('client_nom')->nullable()->after('bon_commande_id');
            $table->string('chantier')->nullable()->after('client_nom');
            $table->string('depart')->nullable()->after('chantier');
            $table->string('transporteur')->nullable()->after('depart');
            $table->string('matricule')->nullable()->after('transporteur');
            $table->json('lignes')->nullable()->after('observations');
            $table->string('signature_chauffeur')->nullable()->after('lignes');
            $table->string('signature_responsable')->nullable()->after('signature_chauffeur');
        });
    }

    public function down(): void
    {
        Schema::table('bons_livraison', function (Blueprint $table) {
            $table->dropColumn([
                'client_nom', 'chantier', 'depart', 'transporteur',
                'matricule', 'lignes', 'signature_chauffeur', 'signature_responsable'
            ]);
        });
    }
};