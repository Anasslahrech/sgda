<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AlerteLivraisonEmail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $reference,
        public string $fournisseur,
        public string $datePrevue,
        public int    $joursRetard,
        public string $chantier = '',
    ) {}

    public function build(): self
    {
        return $this
            ->subject('[SGDA] 🚛 Livraison en retard — ' . $this->reference)
            ->view('emails.alerte_livraison')
            ->with([
                'reference'   => $this->reference,
                'fournisseur' => $this->fournisseur,
                'datePrevue'  => $this->datePrevue,
                'joursRetard' => $this->joursRetard,
                'chantier'    => $this->chantier,
            ]);
    }
}