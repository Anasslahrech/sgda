<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('demandes_achat', function (Blueprint $table) {
            $table->string('reference')->unique()->after('user_id');
            $table->string('objet')->after('reference');
            $table->text('description')->nullable()->after('objet');
            $table->decimal('montant_estime', 15, 2)->after('description');
            $table->enum('statut', ['brouillon','soumis','valide','rejete'])->default('brouillon')->after('montant_estime');
            $table->unsignedBigInteger('valide_par')->nullable()->after('statut');
            $table->timestamp('date_validation')->nullable()->after('valide_par');
            $table->text('motif_rejet')->nullable()->after('date_validation');
        });

        Schema::table('paiements', function (Blueprint $table) {
            $table->foreignId('bon_commande_id')->constrained('bons_commande')->after('id');
            $table->foreignId('user_id')->constrained('users')->after('bon_commande_id');
            $table->decimal('montant', 15, 2)->after('user_id');
            $table->enum('type_paiement', ['virement','cheque','espece'])->after('montant');
            $table->enum('statut', ['en_attente','approuve','rejete'])->default('en_attente')->after('type_paiement');
            $table->string('reference_paiement')->nullable()->after('statut');
            $table->date('date_paiement')->nullable()->after('reference_paiement');
            $table->unsignedBigInteger('approuve_par')->nullable()->after('date_paiement');
            $table->timestamp('date_approbation')->nullable()->after('approuve_par');
            $table->text('notes')->nullable()->after('date_approbation');
        });
    }

    public function down(): void
    {
        Schema::table('demandes_achat', function (Blueprint $table) {
            $table->dropColumn(['reference','objet','description','montant_estime','statut','valide_par','date_validation','motif_rejet']);
        });

        Schema::table('paiements', function (Blueprint $table) {
            $table->dropForeign(['bon_commande_id']);
            $table->dropForeign(['user_id']);
            $table->dropColumn(['bon_commande_id','user_id','montant','type_paiement','statut','reference_paiement','date_paiement','approuve_par','date_approbation','notes']);
        });
    }
};