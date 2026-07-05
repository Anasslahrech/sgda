<?php
namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class LivraisonStatutUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int    $bonLivraisonId,
        public string $statut,
        public string $message = '',
        public ?float $latitude = null,
        public ?float $longitude = null,
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PresenceChannel("livraison.{$this->bonLivraisonId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'statut.updated';
    }
}
