<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('demandes_achat', function (Blueprint $table) {
            $table->foreignId('chantier_id')->nullable()->constrained('chantiers')->nullOnDelete()->after('description');
            $table->json('lignes')->nullable()->after('chantier_id');
            $table->text('notes')->nullable()->after('lignes');
        });
    }

    public function down(): void
    {
        Schema::table('demandes_achat', function (Blueprint $table) {
            $table->dropForeign(['chantier_id']);
            $table->dropColumn(['chantier_id', 'lignes', 'notes']);
        });
    }
};