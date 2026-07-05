<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class Paiement extends Model
{
    use HasFactory, LogsActivity;

    protected $table = 'paiements';

    protected $fillable = [
        'bon_commande_id', 'user_id', 'montant', 'type_paiement',
        'statut', 'reference_paiement', 'date_paiement',
        'approuve_par', 'date_approbation', 'notes',
    ];

    protected $casts = [
        'montant'          => 'decimal:2',
        'date_paiement'    => 'date',
        'date_approbation' => 'datetime',
    ];

    const TYPE_VIREMENT = 'virement';
    const TYPE_CHEQUE   = 'cheque';
    const TYPE_ESPECE   = 'espece';

    const STATUT_EN_ATTENTE = 'en_attente';
    const STATUT_APPROUVE   = 'approuve';
    const STATUT_REJETE     = 'rejete';

    // ── Activity Log ──────────────────────────────────────────────
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('paiements')                             // ✅ log_name correct
            ->logOnly(['statut', 'montant', 'type_paiement', 'reference_paiement'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs()
            ->setDescriptionForEvent(fn(string $eventName) => match ($eventName) {
                'created' => "Paiement {$this->reference_paiement} créé",
                'updated' => match ($this->statut) {
                    'approuve' => "Paiement {$this->reference_paiement} approuvé",
                    'rejete'   => "Paiement {$this->reference_paiement} rejeté",
                    default    => "Paiement {$this->reference_paiement} modifié",
                },
                'deleted' => "Paiement {$this->reference_paiement} supprimé",
                default   => "Paiement {$this->reference_paiement} {$eventName}",
            });
    }

    // ── Relations ─────────────────────────────────────────────────
    public function bonCommande()
    {
        return $this->belongsTo(BonCommande::class, 'bon_commande_id');
    }

    public function createur()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function approbateur()
    {
        return $this->belongsTo(User::class, 'approuve_par');
    }

    public function cheque()
    {
        return $this->hasOne(Cheque::class, 'paiement_id');
    }
}