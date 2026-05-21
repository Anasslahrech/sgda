<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class BonCommande extends Model
{
    use HasFactory;

    protected $table = 'bons_commande';

    protected $fillable = [
        'demande_id',
        'user_id',
        'valide_par',
        'reference',
        // Infos client/société
        'client_nom',
        'client_adresse',
        // Fournisseur — relation catalogue
        'fournisseur_id',        // ✅ clé étrangère vers fournisseurs
        // Fournisseur — champ texte (synchronisé depuis la relation)
        'fournisseur',
        'adresse_fournisseur',
        // Financier
        'montant_ht',
        'tva',
        'montant_ttc',
        // Lignes commande (JSON)
        'lignes',
        // Logistique
        'statut',
        'date_bc',
        'date_livraison_prevue',
        'chantier',
        'chef_chantier',
        'notes',
    ];

    protected $casts = [
        'date_livraison_prevue' => 'date',
        'date_bc'               => 'date',
        'montant_ht'            => 'decimal:2',
        'tva'                   => 'decimal:2',
        'montant_ttc'           => 'decimal:2',
        'lignes'                => 'array',
    ];

    const STATUT_EN_ATTENTE = 'en_attente';
    const STATUT_VALIDE     = 'valide';
    const STATUT_EN_COURS   = 'en_cours';
    const STATUT_LIVRE      = 'livre';
    const STATUT_REGLE      = 'regle';
    const STATUT_ANNULE     = 'annule';
    const STATUT_REJETE     = 'rejete';

    // ─── Relations ────────────────────────────────────────────────

    public function demande()
    {
        return $this->belongsTo(DemachandeAchat::class, 'demande_id');
    }

    public function chefChantier()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function acheteur()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function validateur()
    {
        return $this->belongsTo(User::class, 'valide_par');
    }

    /**
     * ✅ Relation vers la table fournisseurs (catalogue).
     * Appelée via ->with('fournisseurRelation') dans le controller.
     */
    public function fournisseurRelation()
    {
        return $this->belongsTo(Fournisseur::class, 'fournisseur_id');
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

    public function cheques()
    {
        return $this->hasMany(Cheque::class, 'bon_commande_id');
    }

    // ─── Génération référence sécurisée ──────────────────────────

    /**
     * ✅ Utilise la dernière référence de l'année + lockForUpdate()
     *    au lieu de count() pour éviter les doublons.
     *    DOIT être appelée dans une DB::transaction().
     */
    public static function genererReference(): string
    {
        $year   = date('Y');
        $prefix = "BC-{$year}-";

        $last = DB::table('bons_commande')
            ->where('reference', 'like', $prefix . '%')
            ->orderByDesc('reference')
            ->lockForUpdate()
            ->value('reference');

        $next = $last
            ? str_pad((int) substr($last, -4) + 1, 4, '0', STR_PAD_LEFT)
            : '0001';

        return $prefix . $next;
    }
}