<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AlerteEmail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $titre,
        public string $message,
        public string $lien   = '',
        public string $couleur = 'orange',
    ) {}

    public function build(): self
    {
        return $this
            ->subject('[SGDA] ' . $this->titre)
            ->view('emails.alerte');
    }
}