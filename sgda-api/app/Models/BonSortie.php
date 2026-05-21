<?php
// app/Models/BonSortie.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BonSortie extends Model
{
    use HasFactory;

    protected $table = 'bons_sortie';

    protected $fillable = [
        'bon_livraison_id',
        'bon_commande_id',
        'genere_par',
        'reference',
        'fournisseur',
        'chantier',
        'lignes',
        'montant_ttc',
        'date_sortie',
        'observations',
    ];

    protected $casts = [
        'lignes'      => 'array',
        'date_sortie' => 'datetime',
        'montant_ttc' => 'decimal:2',
    ];

    public function bonLivraison()
    {
        return $this->belongsTo(BonLivraison::class, 'bon_livraison_id');
    }

    public function bonCommande()
    {
        return $this->belongsTo(BonCommande::class, 'bon_commande_id');
    }

    public function generePar()
    {
        return $this->belongsTo(User::class, 'genere_par');
    }

    public static function genererReference(): string
    {
        $count = self::count() + 1;
        return 'BS-' . date('Y') . '-' . str_pad($count, 4, '0', STR_PAD_LEFT);
    }
}