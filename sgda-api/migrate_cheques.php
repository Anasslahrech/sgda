<?php

// Script à placer dans C:\xampp\htdocs\PFEA\sgda-api\
// Lancer avec : php artisan tinker --execute="require 'migrate_cheques.php';"

use App\Models\Cheque;
use App\Models\Paiement;

$cheques = Cheque::whereNull('paiement_id')->get();

echo "Cheques sans paiement : " . $cheques->count() . "\n\n";

$ok      = 0;
$skipped = 0;

foreach ($cheques as $c) {
    // Ignorer les cheques sans bon_commande_id (orphelins de l'ancien flux)
    if (is_null($c->bon_commande_id)) {
        echo "SKIP : Cheque " . $c->numero_cheque . " => bon_commande_id NULL, cheque orphelin ignore.\n";
        $skipped++;
        continue;
    }

    $paiement = Paiement::create([
        'bon_commande_id'    => $c->bon_commande_id,
        'user_id'            => 1,
        'montant'            => $c->montant,
        'type_paiement'      => 'cheque',
        'reference_paiement' => 'CHQ-' . $c->numero_cheque,
        'date_paiement'      => $c->date_emission,
        'statut'             => $c->statut === 'encaisse' ? 'approuve' : 'en_attente',
        'notes'              => 'Beneficiaire: ' . $c->beneficiaire . ' - Banque: ' . $c->banque . ' - N Cheque: ' . $c->numero_cheque,
    ]);

    $c->update(['paiement_id' => $paiement->id]);

    echo "OK : Cheque " . $c->numero_cheque . " => Paiement #" . $paiement->id . " (" . $paiement->statut . ")\n";
    $ok++;
}

echo "\n--- Termine ---\n";
echo "Migres  : " . $ok      . "\n";
echo "Skipped : " . $skipped . "\n";