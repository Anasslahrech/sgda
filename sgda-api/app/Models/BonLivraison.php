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
        'bon_commande_id', 'reference', 'statut',
        'date_livraison', 'date_reception', 'recu_par',
        'observations',
    ];

    protected $casts = [
        'date_livraison' => 'date',
        'date_reception' => 'datetime',
    ];

    const STATUT_BLOQUE   = 'bloque';
    const STATUT_DEBLOQUE = 'debloque';
    const STATUT_RECU     = 'recu';

    public function bonCommande()
    {
        return $this->belongsTo(BonCommande::class, 'bon_commande_id');
    }

    public function receptionnaire()
    {
        return $this->belongsTo(User::class, 'recu_par');
    }

    public static function genererReference(): string
    {
        $count = self::count() + 1;
        return 'BL-' . date('Y') . '-' . str_pad($count, 4, '0', STR_PAD_LEFT);
    }
}