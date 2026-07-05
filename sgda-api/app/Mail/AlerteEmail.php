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
        public string $corps,
        public string $lien    = '',
        public string $couleur = 'orange',
    ) {}

    public function build(): self
    {
        return $this
            ->subject('[SGDA] ' . $this->titre)
            ->view('emails.alerte')
            ->with([                // ✅ passer explicitement les variables
                'titre'   => $this->titre,
                'corps'   => $this->corps,
                'lien'    => $this->lien,
                'couleur' => $this->couleur,
            ]);
    }
}