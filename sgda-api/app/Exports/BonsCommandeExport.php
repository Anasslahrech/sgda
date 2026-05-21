<?php

namespace App\Exports;

use App\Models\BonCommande;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class BonsCommandeExport implements FromCollection, WithHeadings, WithMapping, WithStyles, ShouldAutoSize
{
    protected $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function collection()
    {
        $query = BonCommande::with('demande', 'acheteur');

        if (!empty($this->filters['statut'])) {
            $query->where('statut', $this->filters['statut']);
        }

        if (!empty($this->filters['user_id'])) {
            $query->where('user_id', $this->filters['user_id']);
        }

        return $query->latest()->get();
    }

    public function headings(): array
    {
        return [
            'ID', 'Référence', 'Demande Réf', 'Fournisseur',
            'Montant HT', 'TVA (%)', 'Montant TTC', 'Statut',
            'Date Livraison Prévue', 'Acheteur', 'Notes', 'Date Création',
        ];
    }

    public function map($bc): array
    {
        return [
            $bc->id,
            $bc->reference,
            $bc->demande?->reference,
            $bc->fournisseur,
            number_format($bc->montant_ht, 2),
            $bc->tva,
            number_format($bc->montant_ttc, 2),
            strtoupper($bc->statut),
            $bc->date_livraison_prevue?->format('d/m/Y'),
            $bc->acheteur?->name,
            $bc->notes,
            $bc->created_at->format('d/m/Y H:i'),
        ];
    }

    public function styles(Worksheet $sheet)
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => 'solid', 'startColor' => ['rgb' => '7C3AED']]
            ],
        ];
    }
}