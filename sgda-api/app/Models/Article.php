<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Article extends Model
{
    use HasFactory;

    protected $fillable = [
        'fournisseur_id',
        'designation',
        'reference_article',
        'unite',
        'prix_unitaire',
        'prix_min',
        'prix_max',
        'categorie',
        'actif',
        'notes',
    ];

    protected $casts = [
        'actif'          => 'boolean',
        'prix_unitaire'  => 'decimal:2',
        'prix_min'       => 'decimal:2',
        'prix_max'       => 'decimal:2',
    ];

    // ── Relations ────────────────────────────────────────────

    public function fournisseur()
    {
        return $this->belongsTo(Fournisseur::class);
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

    public function scopePourFournisseur($query, int $fournisseurId)
    {
        return $query->where('fournisseur_id', $fournisseurId);
    }

    // ── Helpers ──────────────────────────────────────────────

    /**
     * Dernier prix réel payé (depuis l'historique des BC).
     */
    public function getDernierPrixReelAttribute(): ?float
    {
        return $this->prixHistorique()
            ->latest('date_prix')
            ->value('prix_unitaire');
    }

    /**
     * Prix effectif : dernier prix réel ou prix de référence.
     */
    public function getPrixEffectifAttribute(): ?float
    {
        return $this->dernier_prix_reel ?? $this->prix_unitaire;
    }
}


class ArticlePrixHistorique extends Model
{
    protected $table = 'article_prix_historique';

    protected $fillable = [
        'article_id',
        'fournisseur_id',
        'bon_commande_id',
        'prix_unitaire',
        'date_prix',
    ];

    protected $casts = [
        'prix_unitaire' => 'decimal:2',
        'date_prix'     => 'date',
    ];

    public function article()
    {
        return $this->belongsTo(Article::class);
    }

    public function fournisseur()
    {
        return $this->belongsTo(Fournisseur::class);
    }

    public function bonCommande()
    {
        return $this->belongsTo(BonCommande::class);
    }
}