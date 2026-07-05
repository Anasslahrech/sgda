<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class AlerteFournisseurEmail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $fournisseur,
        public string $referenceBL,
        public int    $joursDepasse,
        public int    $delaiHabituel,
    ) {}

    public function build(): self
    {
        return $this
            ->subject('[SGDA] 🏭 Délai fournisseur dépassé — ' . $this->fournisseur)
            ->view('emails.alerte_fournisseur')
            ->with([
                'fournisseur'   => $this->fournisseur,
                'referenceBL'   => $this->referenceBL,
                'joursDepasse'  => $this->joursDepasse,
                'delaiHabituel' => $this->delaiHabituel,
            ]);
    }
}