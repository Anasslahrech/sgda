<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AlerteFactureEmail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $reference,
        public float  $montant,
        public string $fournisseur,
        public string $dateEcheance,
        public int    $joursRetard,
    ) {}

    public function build(): self
    {
        return $this
            ->subject('[SGDA] ⚠️ Facture échue — ' . $this->reference)
            ->view('emails.alerte_facture')
            ->with([
                'reference'   => $this->reference,
                'montant'     => $this->montant,
                'fournisseur' => $this->fournisseur,
                'dateEcheance'=> $this->dateEcheance,
                'joursRetard' => $this->joursRetard,
            ]);
    }
}