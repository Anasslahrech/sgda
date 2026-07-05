<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AnomalieController extends Controller
{
    public function index(Request $request)
    {
        $annees        = $request->get('annees', 2);
        $contamination = $request->get('contamination', 0.1);

        $donnees = DB::table('bons_commande')
            ->select(
                DB::raw('YEAR(created_at)  as annee'),
                DB::raw('MONTH(created_at) as mois'),
                DB::raw('SUM(montant_ttc)  as total')
            )
            ->where('created_at', '>=', now()->subYears($annees))
            ->groupBy('annee', 'mois')
            ->orderBy('annee')
            ->orderBy('mois')
            ->get();

        if ($donnees->count() < 4) {
            return response()->json([
                'message'      => 'Données insuffisantes (minimum 4 mois requis).',
                'nb_anomalies' => 0,
                'anomalies'    => [],
                'resultats'    => [],
            ]);
        }

        $historique = [];
        foreach ($donnees as $row) {
            $historique[] = [
                'index'  => count($historique) + 1,
                'label'  => sprintf('%02d/%d', $row->mois, $row->annee),
                'valeur' => (float) $row->total,
                'mois'   => (int)   $row->mois,
                'annee'  => (int)   $row->annee,
            ];
        }

        try {
            $mlUrl    = config('services.ml.url', 'http://localhost:8001');
            $response = Http::timeout(15)->post("{$mlUrl}/anomalies", [
                'historique'    => $historique,
                'contamination' => (float) $contamination,
            ]);

            if ($response->failed()) {
                Log::error('ML anomalie service HTTP error', ['status' => $response->status()]);
                return response()->json(['message' => 'Erreur ML service'], 500);
            }

            $result = $response->json();

            foreach ($result['anomalies'] ?? [] as $anomalie) {
                if (($anomalie['severite'] ?? '') === 'critique') {
                    Log::warning('Anomalie budgétaire critique détectée', $anomalie);
                }
            }

            return response()->json(array_merge($result, [
                'historique' => $historique,
            ]));

        } catch (\Exception $e) {
            Log::error('ML anomalie service unreachable: ' . $e->getMessage());
            return response()->json(['message' => 'Service ML indisponible'], 503);
        }
    }
}