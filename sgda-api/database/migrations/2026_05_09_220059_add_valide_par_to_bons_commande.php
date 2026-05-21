<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
{
    Schema::table('bons_commande', function (Blueprint $table) {
        $table->unsignedBigInteger('valide_par')->nullable()->after('statut');
        $table->foreign('valide_par')->references('id')->on('users')->nullOnDelete();
    });
}

public function down(): void
{
    Schema::table('bons_commande', function (Blueprint $table) {
        $table->dropForeign(['valide_par']);
        $table->dropColumn('valide_par');
    });
}
};
