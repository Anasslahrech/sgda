<?php
// app/Exports/BonsSortieExport.php

namespace App\Exports;

use App\Models\BonSortie;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class BonsSortieExport implements
    FromCollection,
    WithHeadings,
    WithMapping,
    WithStyles,
    ShouldAutoSize
{
    public function collection()
    {
        return BonSortie::with([
            'bonLivraison',
            'bonCommande',
            'generePar',
        ])->latest()->get();
    }

    public function headings(): array
    {
        return [
            'Référence BS',
            'Bon de livraison',
            'Bon de commande',
            'Fournisseur',
            'Chantier',
            'Montant TTC (MAD)',
            'Date de sortie',
            'Généré par',
            'Observations',
        ];
    }

    public function map($bs): array
    {
        return [
            $bs->reference,
            $bs->bonLivraison?->reference  ?? '—',
            $bs->bonCommande?->reference   ?? '—',
            $bs->fournisseur               ?? '—',
            $bs->chantier                  ?? '—',
            $bs->montant_ttc               ?? '—',
            $bs->date_sortie?->format('d/m/Y H:i') ?? '—',
            $bs->generePar?->name          ?? '—',
            $bs->observations              ?? '—',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font'      => ['bold' => true, 'color' => ['argb' => 'FFFFFFFF']],
                'fill'      => ['fillType' => 'solid', 'startColor' => ['argb' => 'FF16a34a']],
                'alignment' => ['horizontal' => 'center'],
            ],
        ];
    }
}