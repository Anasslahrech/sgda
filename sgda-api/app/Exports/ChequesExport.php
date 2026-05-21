<?php

namespace App\Exports;

use App\Models\Cheque;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class ChequesExport implements FromCollection, WithHeadings, WithMapping, WithStyles, ShouldAutoSize
{
    public function collection()
    {
        return Cheque::with('paiement.bonCommande', 'encaisseur')->latest()->get();
    }

    public function headings(): array
    {
        return [
            'ID', 'N° Chèque', 'Banque', 'Bénéficiaire',
            'Montant', 'Date Émission', 'Date Encaissement', 'Statut', 'Encaissé par',
        ];
    }

    public function map($c): array
    {
        return [
            $c->id,
            $c->numero_cheque,
            $c->banque,
            $c->beneficiaire,
            number_format($c->montant, 2),
            $c->date_emission?->format('d/m/Y'),
            $c->date_encaissement?->format('d/m/Y'),
            strtoupper($c->statut),
            $c->encaisseur?->name,
        ];
    }

    public function styles(Worksheet $sheet)
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => 'solid', 'startColor' => ['rgb' => 'DC2626']],
            ],
        ];
    }
}