<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class BonCommande extends Model
{
    use HasFactory, LogsActivity;

    protected $table = 'bons_commande';

    protected $fillable = [
        'demande_id',
        'user_id',
        'valide_par',
        'reference',
        'client_nom',
        'client_adresse',
        'fournisseur_id',
        'fournisseur',
        'adresse_fournisseur',
        'montant_ht',
        'tva',
        'montant_ttc',
        'lignes',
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

    // ── Activity Log ──────────────────────────────────────────────
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('commandes')                             // ✅ log_name correct
            ->logOnly(['statut', 'montant_ttc', 'fournisseur', 'reference'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->setDescriptionForEvent(fn(string $eventName) => match ($eventName) {
                'created' => "Bon de commande {$this->reference} créé",
                'updated' => match ($this->statut) {
                    'valide'     => "Bon de commande {$this->reference} validé",
                    'rejete'     => "Bon de commande {$this->reference} rejeté",
                    'en_cours'   => "Bon de commande {$this->reference} en cours",
                    'livre'      => "Bon de commande {$this->reference} livré",
                    'annule'     => "Bon de commande {$this->reference} annulé",
                    default      => "Bon de commande {$this->reference} modifié",
                },
                'deleted' => "Bon de commande {$this->reference} supprimé",
                default   => "Bon de commande {$this->reference} {$eventName}",
            });
    }

    // ── Relations ─────────────────────────────────────────────────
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

    // ── Génération référence sécurisée ────────────────────────────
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