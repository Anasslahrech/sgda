<?php
// app/Models/Facture.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Facture extends Model
{
    use HasFactory;

    protected $table = 'factures';

    protected $fillable = [
        'bon_commande_id', 'numero_facture', 'fournisseur',
        'montant_ht', 'tva', 'montant_ttc', 'statut',
        'date_facture', 'date_echeance', 'date_paiement',
        'notes',
    ];

    protected $casts = [
        'montant_ht'    => 'decimal:2',
        'tva'           => 'decimal:2',
        'montant_ttc'   => 'decimal:2',
        'date_facture'  => 'date',
        'date_echeance' => 'date',
        'date_paiement' => 'date',
    ];

    const STATUT_EN_ATTENTE = 'en_attente';
    const STATUT_PAYEE      = 'payee';
    const STATUT_EN_RETARD  = 'en_retard';

    public function bonCommande()
    {
        return $this->belongsTo(BonCommande::class, 'bon_commande_id');
    }
}