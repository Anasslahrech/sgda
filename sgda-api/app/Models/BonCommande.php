<?php
// app/Models/BonCommande.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BonCommande extends Model
{
    use HasFactory;

    protected $table = 'bons_commande';

    protected $fillable = [
        'demande_id', 'user_id', 'reference', 'fournisseur',
        'adresse_fournisseur', 'montant_ht', 'tva', 'montant_ttc',
        'statut', 'date_livraison_prevue', 'notes',
    ];

    protected $casts = [
        'date_livraison_prevue' => 'date',
        'montant_ht'            => 'decimal:2',
        'tva'                   => 'decimal:2',
        'montant_ttc'           => 'decimal:2',
    ];

    const STATUT_EN_COURS = 'en_cours';
    const STATUT_LIVRE    = 'livre';
    const STATUT_ANNULE   = 'annule';

    public function demande()
    {
        return $this->belongsTo(DemachandeAchat::class, 'demande_id');
    }

    public function acheteur()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function bonsLivraison()
    {
        return $this->hasMany(BonLivraison::class, 'bon_commande_id');
    }

    public function paiements()
    {
        return $this->hasMany(Paiement::class, 'bon_commande_id');
    }

    public function factures()
    {
        return $this->hasMany(Facture::class, 'bon_commande_id');
    }

    public static function genererReference(): string
    {
        $count = self::count() + 1;
        return 'BC-' . date('Y') . '-' . str_pad($count, 4, '0', STR_PAD_LEFT);
    }
}