<?php
// ============================================================
// app/Imports/DemandesImport.php
// ============================================================
namespace App\Imports;
 
use App\Models\DemachandeAchat;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsOnError;
use Maatwebsite\Excel\Concerns\SkipsErrors;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithChunkReading;
 
class DemandesImport implements ToModel, WithHeadingRow, WithValidation, SkipsOnError, WithBatchInserts, WithChunkReading
{
    use SkipsErrors;
 
    protected int $userId;
 
    public function __construct(int $userId)
    {
        $this->userId = $userId;
    }
 
    public function model(array $row)
    {
        // Générer référence
        $count = DemachandeAchat::count() + 1;
        $ref   = 'DA-' . date('Y') . '-' . str_pad($count, 4, '0', STR_PAD_LEFT);
 
        return new DemachandeAchat([
            'user_id'        => $this->userId,
            'reference'      => $ref,
            'objet'          => $row['objet'] ?? $row['titre'] ?? 'Import',
            'description'    => $row['description'] ?? null,
            'montant_estime' => $row['montant_estime'] ?? $row['montant'] ?? 0,
            'statut'         => 'brouillon',
        ]);
    }
 
    public function rules(): array
    {
        return [
            'objet' => 'required|string',
        ];
    }
 
    public function batchSize(): int  { return 100; }
    public function chunkSize(): int  { return 100; }
}