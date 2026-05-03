<?php
// ============================================================
// app/Exports/DemandesExport.php
// ============================================================
namespace App\Exports;
 
use App\Models\DemachandeAchat;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
 
class DemandesExport implements FromCollection, WithHeadings, WithMapping, WithStyles, ShouldAutoSize
{
    protected $filters;
 
    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }
 
    public function collection()
    {
        $query = DemachandeAchat::with('demandeur', 'validateur');
 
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
            'ID', 'Référence', 'Objet', 'Description',
            'Montant Estimé (MAD)', 'Statut', 'Demandeur',
            'Validé par', 'Date Validation', 'Motif Rejet',
            'Date Création',
        ];
    }
 
    public function map($demande): array
    {
        return [
            $demande->id,
            $demande->reference,
            $demande->objet,
            $demande->description,
            number_format($demande->montant_estime, 2),
            strtoupper($demande->statut),
            $demande->demandeur?->name,
            $demande->validateur?->name,
            $demande->date_validation?->format('d/m/Y H:i'),
            $demande->motif_rejet,
            $demande->created_at->format('d/m/Y H:i'),
        ];
    }
 
    public function styles(Worksheet $sheet)
    {
        return [
            1 => ['font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                  'fill' => ['fillType' => 'solid', 'startColor' => ['rgb' => '2563EB']]],
        ];
    }
}