<?php

namespace App\Console\Commands;

use App\Services\AlerteService;
use Illuminate\Console\Command;

class CheckAlertes extends Command
{
    protected $signature   = 'alertes:check';
    protected $description = 'Vérifie et envoie les alertes automatiques SGDA';

    public function handle(AlerteService $service): int
    {
        $this->info('[SGDA] Vérification des alertes en cours...');

        try {
            $service->verifierTout();
            $this->info('[SGDA] Alertes vérifiées avec succès.');
            return Command::SUCCESS;
        } catch (\Throwable $e) {
            $this->error('[SGDA] Erreur : ' . $e->getMessage());
            return Command::FAILURE;
        }
    }
}