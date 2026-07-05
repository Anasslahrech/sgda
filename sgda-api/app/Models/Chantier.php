<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Chantier extends Model
{
    use HasFactory;

    protected $fillable = [
        'nom',
        'code',
        'localisation', 'latitude', 'longitude',
        'date_debut',
        'date_fin',
        'statut',
    ];

    protected $casts = [
        'date_debut' => 'date',
        'date_fin'   => 'date',
    ];

    // ── Scopes utiles ────────────────────────────────────────

    public function scopeEnCours($query)
    {
        return $query->where('statut', 'en_cours');
    }

    public function scopeTermine($query)
    {
        return $query->where('statut', 'termine');
    }

    public function scopeSuspendu($query)
    {
        return $query->where('statut', 'suspendu');
    }
}
