<?php

namespace App\Exports;

use App\Models\BonLivraison;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class BonsLivraisonExport implements FromCollection, WithHeadings, WithMapping, WithStyles, ShouldAutoSize
{
    public function collection()
    {
        return BonLivraison::with('bonCommande', 'receptionnaire')->latest()->get();
    }

    public function headings(): array
    {
        return [
            'ID', 'Référence', 'Bon Commande', 'Statut',
            'Date Livraison', 'Date Réception', 'Reçu par', 'Observations',
        ];
    }

    public function map($bl): array
    {
        return [
            $bl->id,
            $bl->reference,
            $bl->bonCommande?->reference,
            strtoupper($bl->statut),
            $bl->date_livraison?->format('d/m/Y'),
            $bl->date_reception ? Carbon::parse($bl->date_reception)->format('d/m/Y H:i') : '',
            $bl->receptionnaire?->name,
            $bl->observations,
        ];
    }

    public function styles(Worksheet $sheet)
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => 'solid', 'startColor' => ['rgb' => 'D97706']],
            ],
        ];
    }
}