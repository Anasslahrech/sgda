<?php

namespace App\Events;
 
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;
 
class NotificationSent implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;
 
    public function __construct(
        public readonly int    $userId,
        public readonly string $type,
        public readonly string $title,
        public readonly string $message,
        public readonly string $icon    = '🔔',
        public readonly string $color   = 'blue',
        public readonly ?string $link   = null,
        public readonly array  $data    = [],
    ) {}
 
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('notifications.' . $this->userId),
        ];
    }
 
    public function broadcastAs(): string
    {
        return 'notification.new';
    }
 
    public function broadcastWith(): array
    {
        return [
            'id'      => uniqid('notif_'),
            'type'    => $this->type,
            'title'   => $this->title,
            'message' => $this->message,
            'icon'    => $this->icon,
            'color'   => $this->color,
            'link'    => $this->link,
            'data'    => $this->data,
            'read'    => false,
            'created_at' => now()->toISOString(),
        ];
    }
}