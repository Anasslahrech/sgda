<?php

namespace App\Exports;

use App\Models\Facture;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class FacturesExport implements FromCollection, WithHeadings, WithMapping, WithStyles, ShouldAutoSize
{
    protected $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function collection()
    {
        $query = Facture::with('bonCommande');

        if (!empty($this->filters['statut'])) {
            $query->where('statut', $this->filters['statut']);
        }

        return $query->latest()->get();
    }

    public function headings(): array
    {
        return [
            'ID', 'N° Facture', 'Fournisseur', 'Bon Commande',
            'Montant HT', 'TVA (%)', 'Montant TTC', 'Statut',
            'Date Facture', 'Date Échéance', 'Date Paiement',
        ];
    }

    public function map($f): array
    {
        return [
            $f->id,
            $f->numero_facture,
            $f->fournisseur,
            $f->bonCommande?->reference,
            number_format($f->montant_ht, 2),
            $f->tva,
            number_format($f->montant_ttc, 2),
            strtoupper($f->statut),
            $f->date_facture?->format('d/m/Y'),
            $f->date_echeance?->format('d/m/Y'),
            $f->date_paiement?->format('d/m/Y'),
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