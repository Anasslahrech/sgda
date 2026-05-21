<?php
// app/Exports/AuditLogsExport.php

namespace App\Exports;

use Spatie\Activitylog\Models\Activity;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class AuditLogsExport implements FromQuery, WithHeadings, WithMapping, WithStyles, ShouldAutoSize
{
    public function __construct(private array $filters = []) {}

    public function query()
    {
        $q = Activity::with('causer')->latest();

        if (!empty($this->filters['log_name'])) {
            $q->where('log_name', $this->filters['log_name']);
        }

        if (!empty($this->filters['causer_id'])) {
            $q->where('causer_id', $this->filters['causer_id']);
        }

        if (!empty($this->filters['date_debut'])) {
            $q->whereDate('created_at', '>=', $this->filters['date_debut']);
        }

        if (!empty($this->filters['date_fin'])) {
            $q->whereDate('created_at', '<=', $this->filters['date_fin']);
        }

        if (!empty($this->filters['search'])) {
            $q->where('description', 'like', '%' . $this->filters['search'] . '%');
        }

        return $q;
    }

    public function headings(): array
    {
        return ['#', 'Module', 'Action', 'Effectué par', 'IP', 'Date'];
    }

    public function map($log): array
    {
        $modules = [
            'demandes'  => 'Demandes',
            'commandes' => 'Bons de commande',
            'paiements' => 'Paiements',
        ];

        return [
            $log->id,
            $modules[$log->log_name] ?? 'Système',
            $log->description,
            $log->causer?->name ?? 'Système',
            $log->properties['ip'] ?? '—',
            $log->created_at?->format('d/m/Y H:i:s') ?? '—',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => ['font' => ['bold' => true]],
        ];
    }
}