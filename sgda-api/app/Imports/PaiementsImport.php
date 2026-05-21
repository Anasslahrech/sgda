<?php

namespace App\Imports;

// ============================================================
// app/Imports/PaiementsImport.php
// ============================================================

use App\Models\Paiement;
use App\Models\DemachandeAchat;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\SkipsOnError;
use Maatwebsite\Excel\Concerns\SkipsErrors;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithChunkReading;

class PaiementsImport implements ToModel, WithHeadingRow, SkipsOnError, WithBatchInserts, WithChunkReading
{
    use SkipsErrors;

    protected int $userId;

    public function __construct(int $userId)
    {
        $this->userId = $userId;
    }

    public function model(array $row)
    {
        return new Paiement([
            'user_id'            => $this->userId,
            'bon_commande_id'    => $row['bon_commande_id'] ?? null,
            'montant'            => floatval($row['montant'] ?? 0),
            'type_paiement'      => in_array($row['type'] ?? '', ['virement','cheque','espece']) ? $row['type'] : 'virement',
            'reference_paiement' => $row['reference'] ?? null,
            'statut'             => 'en_attente',
            'notes'              => $row['notes'] ?? null,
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