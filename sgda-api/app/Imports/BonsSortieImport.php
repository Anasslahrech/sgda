<?php
// app/Imports/BonsSortieImport.php

namespace App\Imports;

use App\Models\BonSortie;
use App\Models\BonLivraison;
use App\Models\BonCommande;
use App\Models\User;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsOnError;
use Maatwebsite\Excel\Concerns\SkipsErrors;

class BonsSortieImport implements ToModel, WithHeadingRow, SkipsOnError
{
    use SkipsErrors;

    private int $rowCount = 0;
    private int $userId;

    public function __construct(int $userId)
    {
        $this->userId = $userId;
    }

    public function model(array $row): ?BonSortie
    {
        // Ignorer lignes vides
        if (empty($row['reference_bs'])) return null;

        // Éviter les doublons
        if (BonSortie::where('reference', $row['reference_bs'])->exists()) return null;

        // Résoudre les relations optionnelles
        $bonLivraison = isset($row['bon_de_livraison'])
            ? BonLivraison::where('reference', $row['bon_de_livraison'])->first()
            : null;

        $bonCommande = isset($row['bon_de_commande'])
            ? BonCommande::where('reference', $row['bon_de_commande'])->first()
            : null;

        $this->rowCount++;

        return new BonSortie([
            'reference'        => $row['reference_bs'],
            'bon_livraison_id' => $bonLivraison?->id,
            'bon_commande_id'  => $bonCommande?->id,
            'genere_par'       => $this->userId,
            'fournisseur'      => $row['fournisseur']      ?? null,
            'chantier'         => $row['chantier']         ?? null,
            'montant_ttc'      => $row['montant_ttc_mad']  ?? null,
            'date_sortie'      => isset($row['date_de_sortie'])
                                    ? \Carbon\Carbon::parse($row['date_de_sortie'])
                                    : now(),
            'observations'     => $row['observations']     ?? null,
        ]);
    }

    public function getRowCount(): int
    {
        return $this->rowCount;
    }
}