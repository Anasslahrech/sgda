<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bons_livraison', function (Blueprint $table) {
            $table->longText('photo_livraison')->nullable()->after('signature_responsable');
        });
    }
    public function down(): void
    {
        Schema::table('bons_livraison', function (Blueprint $table) {
            $table->dropColumn('photo_livraison');
        });
    }
};
