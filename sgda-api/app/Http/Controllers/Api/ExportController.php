<?php
// app/Http/Controllers/Api/ExportController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\DemandesExport;
use App\Exports\BonsCommandeExport;
use App\Exports\BonsLivraisonExport;
use App\Exports\BonsSortieExport;
use App\Exports\PaiementsExport;
use App\Exports\FacturesExport;
use App\Exports\ChequesExport;
use App\Exports\UsersExport;
use App\Exports\AuditLogsExport;   // ✅ AJOUTÉ

class ExportController extends Controller
{
    public function export(Request $request, string $type)
    {
        $format  = $request->get('format', 'xlsx');
        $filters = $request->only(['statut', 'user_id', 'date_debut', 'date_fin', 'log_name', 'causer_id', 'search']);
        $user    = $request->user();

        if ($user->hasRole('acheteur', 'sanctum')) {
            $filters['user_id'] = $user->id;
        }

        $writerType = $format === 'csv'
            ? \Maatwebsite\Excel\Excel::CSV
            : \Maatwebsite\Excel\Excel::XLSX;

        $ext = $format === 'csv' ? 'csv' : 'xlsx';

        [$export, $filename] = match($type) {
            'demandes'       => [new DemandesExport($filters),    "demandes_{$this->date()}.{$ext}"],
            'bons-commande'  => [new BonsCommandeExport($filters), "bons_commande_{$this->date()}.{$ext}"],
            'bons-livraison' => [new BonsLivraisonExport(),        "bons_livraison_{$this->date()}.{$ext}"],
            'bons-sortie'    => [new BonsSortieExport(),           "bons_sortie_{$this->date()}.{$ext}"],
            'paiements'      => [new PaiementsExport($filters),    "paiements_{$this->date()}.{$ext}"],
            'factures'       => [new FacturesExport($filters),     "factures_{$this->date()}.{$ext}"],
            'cheques'        => [new ChequesExport(),              "cheques_{$this->date()}.{$ext}"],
            'users'          => [new UsersExport(),                "utilisateurs_{$this->date()}.{$ext}"],
            'audit-logs'     => [new AuditLogsExport($filters),    "audit_logs_{$this->date()}.{$ext}"],  // ✅ AJOUTÉ
            default          => abort(404, 'Type d\'export non reconnu'),
        };

        return Excel::download($export, $filename, $writerType);
    }

    public function template(string $type)
    {
        $templates = [
            'demandes'      => ['objet', 'description', 'montant_estime'],
            'bons-commande' => ['fournisseur', 'montant_ht', 'tva', 'notes'],
            'paiements'     => ['bon_commande_id', 'montant', 'type', 'reference', 'notes'],
            'users'         => ['nom', 'email', 'mot_de_passe'],
            'bons-sortie'   => [
                'reference_bs',
                'bon_de_livraison',
                'bon_de_commande',
                'fournisseur',
                'chantier',
                'montant_ttc_mad',
                'date_de_sortie',
                'observations',
            ],
            // ✅ AJOUTÉ — colonnes attendues par AuditLogsImport
            'audit-logs'    => ['module', 'action', 'ip', 'date'],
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