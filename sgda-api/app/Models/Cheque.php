<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Cheque extends Model
{
    use HasFactory;

    protected $table = 'cheques';

    protected $fillable = [
        'bon_commande_id',   // ← AJOUTÉ
        'paiement_id',
        'numero_cheque',
        'banque',
        'montant',
        'beneficiaire',
        'date_emission',
        'date_echeance',     // ← AJOUTÉ
        'date_encaissement',
        'statut',
        'encaisse_par',
    ];

    protected $casts = [
        'montant'           => 'decimal:2',
        'date_emission'     => 'date',
        'date_echeance'     => 'date',
        'date_encaissement' => 'date',
    ];

    const STATUT_EN_ATTENTE = 'en_attente';
    const STATUT_ENCAISSE   = 'encaisse';
    const STATUT_REJETE     = 'rejete';

    public function bonCommande()
    {
        return $this->belongsTo(BonCommande::class, 'bon_commande_id');
    }

    public function paiement()
    {
        return $this->belongsTo(Paiement::class, 'paiement_id');
    }

    public function encaisseur()
    {
        return $this->belongsTo(User::class, 'encaisse_par');
    }
}