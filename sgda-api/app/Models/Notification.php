<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Notification extends Model
{
    protected $table      = 'sgda_notifications';
    protected $keyType    = 'string';   // ✅ UUID = string
    public    $incrementing = false;    // ✅ pas d'auto-increment

    protected $fillable = [
        'user_id', 'title', 'message',
        'icon', 'color', 'link', 'data', 'read', 'read_at',
    ];

    protected $casts = [
        'data'    => 'array',
        'read'    => 'boolean',
        'read_at' => 'datetime',
    ];

    // ✅ Générer l'UUID automatiquement à la création
    protected static function boot(): void
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->id)) {
                $model->id = (string) Str::uuid();
            }
        });
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}