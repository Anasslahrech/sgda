<?php
// app/Models/BonLivraison.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BonLivraison extends Model
{
    use HasFactory;

    protected $table = 'bons_livraison';

    protected $fillable = [
        'bon_commande_id',
        'reference',
        'statut',
        'client_nom',
        'chantier',
        'depart',
        'transporteur',
        'matricule',
        'lignes',
        'date_livraison',
        'date_reception',
        'recu_par',
        'observations',
        'signature_chauffeur',
        'signature_responsable',
    ];

    protected $casts = [
        'date_livraison' => 'date',
        'date_reception' => 'datetime',
        'lignes'         => 'array',
    ];

    public function bonCommande()
    {
        return $this->belongsTo(BonCommande::class, 'bon_commande_id');
    }

    public function receptionnaire()
    {
        return $this->belongsTo(User::class, 'recu_par');
    }

    // ✅ AJOUTÉ
    public function bonSortie()
    {
        return $this->hasOne(BonSortie::class, 'bon_livraison_id');
    }

    public static function genererReference(): string
    {
        $count = self::count() + 1;
        return 'BL' . date('y') . '-' . str_pad($count, 5, '0', STR_PAD_LEFT);
    }
}