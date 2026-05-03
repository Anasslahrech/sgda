<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    protected $table = 'sgda_notifications'; // ← ajouter cette ligne

    protected $fillable = [
        'user_id', 'type', 'title', 'message',
        'icon', 'color', 'link', 'data', 'read', 'read_at',
    ];

    protected $casts = [
        'data'    => 'array',
        'read'    => 'boolean',
        'read_at' => 'datetime',
    ];
}