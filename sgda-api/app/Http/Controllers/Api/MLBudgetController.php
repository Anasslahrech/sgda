<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class MLBudgetController extends Controller
{
    private string $mlUrl;

    public function __construct()
    {
        $this->mlUrl = env('ML_SERVICE_URL', 'http://localhost:8001');
    }

    public function predireBudget(Request $request)
    {
        try {
            $data = $request->all();

            // ✅ Payload propre pour l'endpoint /budget
            $payload = [
                'type_chantier'     => $data['type_chantier']     ?? 'Résidentiel',
                'ville_chantier'    => $data['ville_chantier']    ?? 'Casablanca',
                'ville_fournisseur' => $data['ville_fournisseur'] ?? 'Casablanca',
                'categorie_article' => $data['categorie_article'] ?? 'Matériaux',
                'quantite'          => (float)($data['quantite']       ?? 1),
                'prix_unitaire'     => (float)($data['prix_unitaire']  ?? 0),
                'duree_jours'       => (int)($data['duree_jours']      ?? 30),
                'nb_articles'       => (int)($data['nb_articles']      ?? 1),
                'superficie_m2'     => (float)($data['superficie_m2']  ?? 100),
            ];

            // ✅ /budget et non /predict (qui attend historique)
            $response = Http::timeout(15)->post("{$this->mlUrl}/budget", $payload);

            if ($response->failed()) {
                return response()->json([
                    'ok'    => false,
                    'error' => 'Service ML erreur : ' . $response->body(),
                ], 503);
            }

            return response()->json($response->json());

        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            return response()->json([
                'ok'    => false,
                'error' => 'Service ML hors ligne — lancez uvicorn main:app sur le port 8001',
            ], 503);
        } catch (\Exception $e) {
            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function health()
    {
        try {
            $response = Http::timeout(5)->get("{$this->mlUrl}/health");
            return response()->json($response->json());
        } catch (\Exception $e) {
            return response()->json(['ok' => false, 'error' => 'ML Service hors ligne'], 503);
        }
    }

    public function predireDepuisDemande(Request $request, $demandeId)
    {
        try {
            $demande = \App\Models\DemandeAchat::with(['chantier', 'articles'])->findOrFail($demandeId);

            $payload = [
                'type_chantier'     => $demande->chantier->type              ?? 'Résidentiel',
                'ville_chantier'    => $demande->chantier->ville             ?? 'Casablanca',
                'ville_fournisseur' => 'Casablanca',
                'categorie_article' => $demande->articles->first()?->categorie ?? 'Matériaux',
                'quantite'          => (float)($demande->articles->sum('quantite') ?: 1),
                'prix_unitaire'     => (float)($demande->articles->avg('prix_unitaire') ?: 0),
                'duree_jours'       => (int)($demande->chantier->duree_jours  ?? 30),
                'nb_articles'       => $demande->articles->count() ?: 1,
                'superficie_m2'     => (float)($demande->chantier->superficie_m2 ?? 100),
            ];

            // ✅ /budget et non /predict
            $response = Http::timeout(15)->post("{$this->mlUrl}/budget", $payload);
            $prediction = $response->json();

            if ($prediction['ok'] ?? false) {
                $demande->update(['budget_estime' => $prediction['budget_estime']]);
            }

            return response()->json($prediction);

        } catch (\Exception $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 500);
        }
    }
}