<?php
// app/Models/Paiement.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Paiement extends Model
{
    use HasFactory;

    protected $table = 'paiements';

    protected $fillable = [
        'bon_commande_id', 'user_id', 'montant', 'type_paiement',
        'statut', 'reference_paiement', 'date_paiement',
        'approuve_par', 'date_approbation', 'notes',
    ];

    protected $casts = [
        'montant'          => 'decimal:2',
        'date_paiement'    => 'date',
        'date_approbation' => 'datetime',
    ];

    const TYPE_VIREMENT = 'virement';
    const TYPE_CHEQUE   = 'cheque';
    const TYPE_ESPECE   = 'espece';

    const STATUT_EN_ATTENTE = 'en_attente';
    const STATUT_APPROUVE   = 'approuve';
    const STATUT_REJETE     = 'rejete';

    public function bonCommande()
    {
        return $this->belongsTo(BonCommande::class, 'bon_commande_id');
    }

    public function createur()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function approbateur()
    {
        return $this->belongsTo(User::class, 'approuve_par');
    }

    public function cheque()
    {
        return $this->hasOne(Cheque::class, 'paiement_id');
    }
}