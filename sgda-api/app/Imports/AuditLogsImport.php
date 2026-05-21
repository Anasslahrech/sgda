<?php
// app/Imports/AuditLogsImport.php

namespace App\Imports;

use Spatie\Activitylog\Models\Activity;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsOnFailure;
use Maatwebsite\Excel\Concerns\SkipsFailures;
use Maatwebsite\Excel\Validators\Failure;

class AuditLogsImport implements ToModel, WithHeadingRow, WithValidation, SkipsOnFailure
{
    use SkipsFailures;

    private int $rowCount = 0;

    public function model(array $row): ?Activity
    {
        // L'audit log étant un journal, l'import recrée des entrées historiques.
        // Utile par ex. pour migrer des logs depuis un autre système.
        $modules = [
            'demandes'         => 'demandes',
            'bons de commande' => 'commandes',
            'paiements'        => 'paiements',
        ];

        $logName = $modules[mb_strtolower(trim($row['module'] ?? ''))] ?? 'default';

        $activity = new Activity();
        $activity->log_name    = $logName;
        $activity->description = $row['action']        ?? '';
        $activity->causer_type = null;
        $activity->causer_id   = null;
        $activity->subject_type = null;
        $activity->subject_id   = null;
        $activity->properties  = array_filter([
            'ip'      => $row['ip'] ?? null,
            'source'  => 'import',
        ]);

        // Date : accepte d/m/Y H:i:s ou Y-m-d
        if (!empty($row['date'])) {
            foreach (['d/m/Y H:i:s', 'd/m/Y', 'Y-m-d H:i:s', 'Y-m-d'] as $fmt) {
                $parsed = \DateTime::createFromFormat($fmt, trim($row['date']));
                if ($parsed) {
                    $activity->created_at = $parsed;
                    $activity->updated_at = $parsed;
                    break;
                }
            }
        }

        $this->rowCount++;
        return $activity;
    }

    public function rules(): array
    {
        return [
            'action' => 'required|string|max:500',
            'module' => 'nullable|string|max:100',
            'ip'     => 'nullable|ip',
            'date'   => 'nullable|string',
        ];
    }

    public function getRowCount(): int
    {
        return $this->rowCount;
    }
}