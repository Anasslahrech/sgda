<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class DemachandeAchat extends Model
{
    use HasFactory, LogsActivity;

    protected $table = 'demandes_achat';

    protected $fillable = [
        'user_id', 'reference', 'objet', 'description',
        'montant_estime', 'statut', 'valide_par', 'date_validation',
        'motif_rejet',
    ];

    protected $casts = [
        'date_validation' => 'datetime',
        'montant_estime'  => 'decimal:2',
    ];

    const STATUT_BROUILLON = 'brouillon';
    const STATUT_SOUMIS    = 'soumis';
    const STATUT_VALIDE    = 'valide';
    const STATUT_REJETE    = 'rejete';

    // ── Activity Log ──────────────────────────────────────────
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['objet', 'statut', 'montant_estime', 'motif_rejet'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->setDescriptionForEvent(fn(string $eventName) => match ($eventName) {
                'created' => "Demande {$this->reference} créée",
                'updated' => "Demande {$this->reference} mise à jour",
                'deleted' => "Demande {$this->reference} supprimée",
                default   => "Demande {$this->reference} {$eventName}",
            });
    }

    // ── Relations ─────────────────────────────────────────────
    public function demandeur()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function validateur()
    {
        return $this->belongsTo(User::class, 'valide_par');
    }

    public function bonsCommande()
    {
        return $this->hasMany(BonCommande::class, 'demande_id');
    }

    // ── Génération de référence unique et sécurisée ───────────
    /**
     * Génère une référence de type DA-YYYY-XXXX.
     *
     * ⚠️  DOIT être appelée à l'intérieur d'une DB::transaction()
     *     pour que le lockForUpdate() soit effectif.
     *
     * Ancienne logique (❌ bugguée) :
     *   $count = self::count() + 1;  → casse si un enregistrement est supprimé
     *
     * Nouvelle logique (✅) :
     *   On cherche la dernière référence de l'année et on incrémente.
     */
    public static function genererReference(): string
    {
        $year   = date('Y');
        $prefix = "DA-{$year}-";

        $last = DB::table('demandes_achat')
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