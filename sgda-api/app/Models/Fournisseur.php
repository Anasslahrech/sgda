<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Fournisseur extends Model
{
    use HasFactory;

    protected $fillable = [
        'nom',
        'ice',
        'rc',
        'telephone',
        'email',
        'adresse',
        'ville',
        'delai_livraison_jours',
        'actif',
        'notes',
    ];

    protected $casts = [
        'actif'                 => 'boolean',
        'delai_livraison_jours' => 'integer',
    ];

    // ── Relations ────────────────────────────────────────────

    public function articles()
    {
        return $this->hasMany(Article::class);
    }

    public function bonsCommande()
    {
        return $this->hasMany(BonCommande::class);
    }

    public function prixHistorique()
    {
        return $this->hasMany(ArticlePrixHistorique::class);
    }

    // ── Scopes ───────────────────────────────────────────────

    public function scopeActif($query)
    {
        return $query->where('actif', true);
    }

    // ── Helpers ──────────────────────────────────────────────

    public function dernierPrix(int $articleId): ?float
    {
        return $this->prixHistorique()
            ->where('article_id', $articleId)
            ->latest('date_prix')
            ->value('prix_unitaire');
    }

    public function getNbCommandesAttribute(): int
    {
        return $this->bonsCommande()->count();
    }

    public function getMontantTotalAttribute(): float
    {
        return (float) $this->bonsCommande()->sum('montant_ttc');
    }
}