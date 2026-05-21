<?php

namespace App\Imports;

// ============================================================
// app/Imports/BonsCommandeImport.php
// ============================================================

use App\Models\DemachandeAchat;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\SkipsOnError;
use Maatwebsite\Excel\Concerns\SkipsErrors;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use App\Models\BonCommande;

class BonsCommandeImport implements ToModel, WithHeadingRow, SkipsOnError, WithBatchInserts, WithChunkReading
{
    use SkipsErrors;

    protected int $userId;

    public function __construct(int $userId)
    {
        $this->userId = $userId;
    }

    public function model(array $row)
    {
        $count = BonCommande::count() + 1;
        $ref   = 'BC-' . date('Y') . '-' . str_pad($count, 4, '0', STR_PAD_LEFT);

        $ht  = floatval($row['montant_ht'] ?? 0);
        $tva = floatval($row['tva'] ?? 20);

        return new BonCommande([
            'user_id'     => $this->userId,
            'reference'   => $ref,
            'fournisseur' => $row['fournisseur'] ?? 'Import',
            'montant_ht'  => $ht,
            'tva'         => $tva,
            'montant_ttc' => round($ht * (1 + $tva / 100), 2),
            'statut'      => 'en_cours',
            'notes'       => $row['notes'] ?? null,
        ]);
    }

    public function batchSize(): int
    {
        return 100;
    }

    public function chunkSize(): int
    {
        return 100;
    }
}