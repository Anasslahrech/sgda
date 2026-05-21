<?php
// database/migrations/2026_05_21_000001_create_alerte_configs_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('alerte_configs', function (Blueprint $table) {
            $table->id();
            // Type d'alerte
            $table->enum('type', [
                'facture_echeance',    // Facture proche/dépassée
                'livraison_retard',    // BC non livré à temps
                'fournisseur_delai',   // Fournisseur dépasse son délai habituel
            ]);
            // Seuils configurables
            $table->integer('seuil_jours')->default(3);
            // Ex: envoyer alerte si facture due dans 3 jours
            $table->boolean('actif')->default(true);
            $table->boolean('email_actif')->default(true);
            $table->boolean('notification_actif')->default(true);
            // Rôles qui reçoivent l'alerte (JSON: ["admin","comptable"])
            $table->json('roles_destinataires');
            $table->timestamps();
        });

        // Valeurs par défaut
        DB::table('alerte_configs')->insert([
            [
                'type'                 => 'facture_echeance',
                'seuil_jours'          => 3,
                'actif'                => true,
                'email_actif'          => true,
                'notification_actif'   => true,
                'roles_destinataires'  => json_encode(['admin', 'comptable']),
                'created_at'           => now(),
                'updated_at'           => now(),
            ],
            [
                'type'                 => 'livraison_retard',
                'seuil_jours'          => 0, // dès le jour J
                'actif'                => true,
                'email_actif'          => true,
                'notification_actif'   => true,
                'roles_destinataires'  => json_encode(['admin', 'chef_chantier']),
                'created_at'           => now(),
                'updated_at'           => now(),
            ],
            [
                'type'                 => 'fournisseur_delai',
                'seuil_jours'          => 1, // 1 jour après délai habituel
                'actif'                => true,
                'email_actif'          => false,
                'notification_actif'   => true,
                'roles_destinataires'  => json_encode(['admin', 'magasinier']),
                'created_at'           => now(),
                'updated_at'           => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('alerte_configs');
    }
};