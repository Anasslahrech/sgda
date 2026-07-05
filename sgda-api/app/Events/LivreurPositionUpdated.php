<?php
namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class LivreurPositionUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int    $bonLivraisonId,
        public int    $livreurId,
        public string $livreurNom,
        public float  $latitude,
        public float  $longitude,
        public float  $vitesse = 0,
        public string $timestamp = '',
    ) {
        $this->timestamp = now()->toISOString();
    }

    public function broadcastOn(): array
    {
        return [
            new PresenceChannel("livraison.{$this->bonLivraisonId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'position.updated';
    }
}
