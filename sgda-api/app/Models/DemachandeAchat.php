<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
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
            ->setDescriptionForEvent(fn(string $eventName) => match($eventName) {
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

    public static function genererReference(): string
    {
        $count = self::count() + 1;
        return 'DA-' . date('Y') . '-' . str_pad($count, 4, '0', STR_PAD_LEFT);
    }
}