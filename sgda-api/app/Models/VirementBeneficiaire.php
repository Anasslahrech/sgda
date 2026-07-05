<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VirementBeneficiaire extends Model
{
    use HasFactory;

    protected $table = 'virement_beneficiaires';

    protected $fillable = [
        'user_id',
        'nom',
        'numero_compte',
        'banque',
        'actif',
        'partage',
    ];

    protected $casts = [
        'actif'   => 'boolean',
        'partage' => 'boolean',
    ];

    public function createur()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}