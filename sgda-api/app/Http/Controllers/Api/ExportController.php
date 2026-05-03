<?php
// ============================================================
// app/Http/Controllers/Api/ExportController.php
// ============================================================
namespace App\Http\Controllers\Api;
 
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\DemandesExport;
use App\Exports\BonsCommandeExport;
use App\Exports\BonsLivraisonExport;
use App\Exports\PaiementsExport;
use App\Exports\FacturesExport;
use App\Exports\ChequesExport;
use App\Exports\UsersExport;
 
class ExportController extends Controller
{
    /**
     * Export générique — route: GET /api/export/{type}?format=xlsx|csv&statut=...
     */
    public function export(Request $request, string $type)
    {
        $format  = $request->get('format', 'xlsx');
        $filters = $request->only(['statut', 'user_id', 'date_debut', 'date_fin']);
        $user    = $request->user();
 
        // Filtrer par user pour les rôles non-admin
      if ($user->hasRole('acheteur', 'sanctum')) {
    $filters['user_id'] = $user->id;
}
        $writerType = $format === 'csv'
            ? \Maatwebsite\Excel\Excel::CSV
            : \Maatwebsite\Excel\Excel::XLSX;
 
        $ext = $format === 'csv' ? 'csv' : 'xlsx';
 
        [$export, $filename] = match($type) {
            'demandes'      => [new DemandesExport($filters),     "demandes_{$this->date()}.{$ext}"],
            'bons-commande' => [new BonsCommandeExport($filters),  "bons_commande_{$this->date()}.{$ext}"],
            'bons-livraison'=> [new BonsLivraisonExport(),         "bons_livraison_{$this->date()}.{$ext}"],
            'paiements'     => [new PaiementsExport($filters),     "paiements_{$this->date()}.{$ext}"],
            'factures'      => [new FacturesExport($filters),      "factures_{$this->date()}.{$ext}"],
            'cheques'       => [new ChequesExport(),               "cheques_{$this->date()}.{$ext}"],
            'users'         => [new UsersExport(),                 "utilisateurs_{$this->date()}.{$ext}"],
            default         => abort(404, 'Type d\'export non reconnu'),
        };
 
        return Excel::download($export, $filename, $writerType);
    }
 
    /**
     * Template de téléchargement pour faciliter l'import
     */
    public function template(string $type)
    {
        $templates = [
            'demandes'      => ['objet', 'description', 'montant_estime'],
            'bons-commande' => ['fournisseur', 'montant_ht', 'tva', 'notes'],
            'paiements'     => ['bon_commande_id', 'montant', 'type', 'reference', 'notes'],
            'users'         => ['nom', 'email', 'mot_de_passe'],
        ];
 
        if (!isset($templates[$type])) {
            return response()->json(['message' => 'Template non disponible'], 404);
        }
 
        $filename = "template_{$type}.csv";
        $headers  = implode(',', $templates[$type]);
 
        return response($headers . "\n", 200, [
            'Content-Type'        => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }
 
    private function date(): string
    {
        return now()->format('Y-m-d_H-i');
    }
}