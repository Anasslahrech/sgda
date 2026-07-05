<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // MySQL n'accepte pas de modifier un ENUM via Schema::table proprement,
        // on passe par une requête SQL brute pour redéfinir la liste des valeurs.
        DB::statement("
            ALTER TABLE bons_livraison
            MODIFY COLUMN statut
            ENUM('bloque', 'debloque', 'en_route', 'arrive', 'recu')
            NOT NULL DEFAULT 'bloque'
        ");
    }

    public function down(): void
    {
        // Attention : si des lignes ont 'en_route' ou 'arrive' au moment du rollback,
        // cette requête échouera. Convertir ces statuts avant de rollback si besoin.
        DB::statement("
            ALTER TABLE bons_livraison
            MODIFY COLUMN statut
            ENUM('bloque', 'debloque', 'recu')
            NOT NULL DEFAULT 'bloque'
        ");
    }
};