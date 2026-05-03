<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('cheques', function (Blueprint $table) {
            $table->id();
            $table->foreignId('paiement_id')->constrained('paiements')->onDelete('cascade');
            $table->string('numero_cheque');
            $table->string('banque');
            $table->decimal('montant', 12, 2);
            $table->string('beneficiaire');
            $table->date('date_emission');
            $table->date('date_encaissement')->nullable();
            $table->enum('statut', ['en_attente', 'encaisse', 'rejete'])->default('en_attente');
            $table->foreignId('encaisse_par')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('cheques'); }
};