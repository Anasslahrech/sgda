<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Imports\DemandesImport;
use App\Imports\BonsCommandeImport;
use App\Imports\UsersImport;
use App\Imports\PaiementsImport;
use Illuminate\Support\Facades\Validator;
 
class ImportController extends Controller
{
    public function import(Request $request, string $type)
    {
        $request->validate([
            'file' => 'required|file|mimes:xlsx,xls,csv|max:5120',
        ]);
 
        $user = $request->user();
 
        try {
            $result = match($type) {
                'demandes'      => $this->importDemandes($request, $user),
                'bons-commande' => $this->importBonsCommande($request, $user),
                'paiements'     => $this->importPaiements($request, $user),
                'users'         => $this->importUsers($request),
                default         => abort(404, 'Type d\'import non reconnu'),
            };
 
            return response()->json([
                'message' => "Import réussi : {$result['count']} enregistrement(s) importé(s).",
                'count'   => $result['count'],
                'errors'  => $result['errors'] ?? [],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Erreur lors de l\'import : ' . $e->getMessage(),
            ], 422);
        }
    }
 
    private function importDemandes(Request $request, $user): array
    {
        $import = new DemandesImport($user->id);
        Excel::import($import, $request->file('file'));
        return ['count' => $import->getRowCount() ?? 0, 'errors' => []];
    }
 
    private function importBonsCommande(Request $request, $user): array
    {
        $import = new BonsCommandeImport($user->id);
        Excel::import($import, $request->file('file'));
        return ['count' => 0, 'errors' => []];
    }
 
    private function importPaiements(Request $request, $user): array
    {
        $import = new PaiementsImport($user->id);
        Excel::import($import, $request->file('file'));
        return ['count' => 0, 'errors' => []];
    }
 
    private function importUsers(Request $request): array
    {
        // Admin seulement
        if (!auth()->user()->hasRole('admin')) {
            abort(403, 'Non autorisé');
        }
        $import = new UsersImport();
        Excel::import($import, $request->file('file'));
        return ['count' => 0, 'errors' => []];
    }
}
 