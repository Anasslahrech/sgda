<?php
// app/Models/AlerteConfig.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AlerteConfig extends Model
{
    protected $table = 'alerte_configs';

    protected $fillable = [
        'type', 'seuil_jours', 'actif',
        'email_actif', 'notification_actif', 'roles_destinataires',
    ];

    protected $casts = [
        'actif'                => 'boolean',
        'email_actif'          => 'boolean',
        'notification_actif'   => 'boolean',
        'roles_destinataires'  => 'array',
        'seuil_jours'          => 'integer',
    ];
}