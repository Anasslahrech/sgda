<?php

namespace App\Exports;

use App\Models\Paiement;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class PaiementsExport implements FromCollection, WithHeadings, WithMapping, WithStyles, ShouldAutoSize
{
    protected $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function collection()
    {
        $query = Paiement::with('bonCommande', 'createur', 'approbateur');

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
            'ID', 'Bon Commande', 'Montant (MAD)', 'Type Paiement',
            'Référence', 'Statut', 'Date Paiement', 'Créé par',
            'Approuvé par', 'Date Approbation', 'Notes',
        ];
    }

    public function map($p): array
    {
        return [
            $p->id,
            $p->bonCommande?->reference,
            number_format($p->montant, 2),
            strtoupper($p->type_paiement),
            $p->reference_paiement,
            strtoupper($p->statut),
            $p->date_paiement?->format('d/m/Y'),
            $p->createur?->name,
            $p->approbateur?->name,
            $p->date_approbation ? Carbon::parse($p->date_approbation)->format('d/m/Y H:i') : '',
            $p->notes,
        ];
    }

    public function styles(Worksheet $sheet)
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => 'solid', 'startColor' => ['rgb' => '16A34A']],
            ],
        ];
    }
}