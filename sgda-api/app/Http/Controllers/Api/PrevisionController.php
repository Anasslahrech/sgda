<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PrevisionController extends Controller
{
    private string $mlServiceUrl;

    public function __construct()
    {
        $this->mlServiceUrl = config('services.ml.url', 'http://localhost:8001');
    }

    public function index(Request $request)
    {
        $annees = $request->get('annees', 2);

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
                'message'                 => 'Données insuffisantes (minimum 4 mois requis pour Random Forest).',
                'historique'              => [],
                'previsions'              => [],
                'r2'                      => 0,
                'tendance'                => 'stable',
                'prevision_prochain_mois' => 0,
                'variation_pct'           => 0,
            ]);
        }

        $historique = [];
        foreach ($donnees as $row) {
            $historique[] = [
                'index'  => count($historique) + 1,
                'label'  => sprintf('%02d/%d', $row->mois, $row->annee),
                'valeur' => (float) $row->total,
                'mois'   => (int) $row->mois,
                'annee'  => (int) $row->annee,
            ];
        }

        try {
            $response = Http::timeout(15)
                ->post("{$this->mlServiceUrl}/predict", [
                    'historique' => $historique,
                ]);

            if ($response->failed()) {
                Log::error('ML Service error', ['status' => $response->status()]);
                return $this->fallbackRegression($historique);
            }

            $ml = $response->json();

            if (isset($ml['error'])) {
                return $this->fallbackRegression($historique);
            }

            // Enrichir chaque prévision avec le contexte calendaire
            $previsions = array_map(function ($p) {
                $p['contexte'] = $this->contexteCalendaire($p['mois'], $p['annee']);
                return $p;
            }, $ml['previsions']);

            return response()->json([
                'historique'              => $historique,
                'previsions'              => $previsions,
                'ligne_regression'        => $ml['ligne_ajustee'],
                'r2'                      => $ml['r2'],
                'tendance'                => $ml['tendance'],
                'pente'                   => $ml['pente'],
                'prevision_prochain_mois' => $ml['prevision_prochain_mois'],
                'variation_pct'           => $ml['variation_pct'],
                'derniere_montant'        => $ml['derniere_montant'],
                'feature_importances'     => $ml['feature_importances'] ?? [],
                'algorithme'              => $ml['algorithme'] ?? 'Random Forest',
                'n_train'                 => $ml['n_train'] ?? count($historique),
                'ml_service'              => true,
            ]);

        } catch (\Exception $e) {
            Log::error('ML Service unreachable: ' . $e->getMessage());
            return $this->fallbackRegression($historique);
        }
    }

    // ── Fallback régression linéaire ─────────────────────────────────
    private function fallbackRegression(array $serie)
    {
        [$a, $b, $r2] = $this->regressionLineaire($serie);

        $dernierIndex  = count($serie);
        $dernierMois   = $serie[$dernierIndex - 1]['mois'];
        $derniereAnnee = $serie[$dernierIndex - 1]['annee'];
        $previsions    = [];

        for ($i = 1; $i <= 3; $i++) {
            $moisPredit  = $dernierMois + $i;
            $anneePredit = $derniereAnnee;
            if ($moisPredit > 12) {
                $moisPredit -= 12;
                $anneePredit++;
            }

            $previsions[] = [
                'index'    => $dernierIndex + $i,
                'label'    => sprintf('%02d/%d', $moisPredit, $anneePredit),
                'valeur'   => max(0, round($a * ($dernierIndex + $i) + $b, 2)),
                'mois'     => $moisPredit,
                'annee'    => $anneePredit,
                'contexte' => $this->contexteCalendaire($moisPredit, $anneePredit),
            ];
        }

        $derniereMontant = end($serie)['valeur'];
        $variation = $derniereMontant > 0
            ? round(($previsions[0]['valeur'] - $derniereMontant) / $derniereMontant * 100, 1)
            : 0;

        return response()->json([
            'historique'              => $serie,
            'previsions'              => $previsions,
            'ligne_regression'        => array_map(fn($p) => round($a * $p['index'] + $b, 2), $serie),
            'r2'                      => round($r2 * 100, 1),
            'tendance'                => $a > 500 ? 'hausse' : ($a < -500 ? 'baisse' : 'stable'),
            'pente'                   => round($a, 2),
            'prevision_prochain_mois' => $previsions[0]['valeur'],
            'variation_pct'           => $variation,
            'derniere_montant'        => $derniereMontant,
            'algorithme'              => 'Régression linéaire (fallback)',
            'ml_service'              => false,
        ]);
    }

    // ── Contexte calendaire marocain ─────────────────────────────────
    private function contexteCalendaire(int $mois, int $annee): array
    {
        // Jours fériés fixes marocains par mois
        $feriesFixe = [
            1  => [1, 11],
            3  => [3],
            5  => [1, 23],
            7  => [30],
            8  => [14, 20],
            11 => [6, 18],
        ];

        $nbFeries = isset($feriesFixe[$mois]) ? count($feriesFixe[$mois]) : 0;

        // Calendrier hijri approximatif (à mettre à jour chaque année)
        $calendrierHijri = [
            2024 => [
                'ramadan'  => ['debut' => [3, 11], 'fin' => [4,  9]],
                'aid_fitr' => ['debut' => [4, 10], 'fin' => [4, 12]],
                'aid_adha' => ['debut' => [6, 16], 'fin' => [6, 18]],
            ],
            2025 => [
                'ramadan'  => ['debut' => [3,  1], 'fin' => [3, 29]],
                'aid_fitr' => ['debut' => [3, 30], 'fin' => [4,  1]],
                'aid_adha' => ['debut' => [6,  6], 'fin' => [6,  8]],
            ],
            2026 => [
                'ramadan'  => ['debut' => [2, 18], 'fin' => [3, 19]],
                'aid_fitr' => ['debut' => [3, 20], 'fin' => [3, 22]],
                'aid_adha' => ['debut' => [5, 27], 'fin' => [5, 29]],
            ],
            2027 => [
                'ramadan'  => ['debut' => [2,  8], 'fin' => [3,  8]],
                'aid_fitr' => ['debut' => [3,  9], 'fin' => [3, 11]],
                'aid_adha' => ['debut' => [5, 16], 'fin' => [5, 18]],
            ],
        ];

        $fetes = $calendrierHijri[$annee] ?? [];

        $dansIntervalle = function (array $fete) use ($mois): bool {
            return $mois >= $fete['debut'][0] && $mois <= $fete['fin'][0];
        };

        return [
            'ramadan'   => isset($fetes['ramadan'])  && $dansIntervalle($fetes['ramadan']),
            'aid_fitr'  => isset($fetes['aid_fitr']) && $dansIntervalle($fetes['aid_fitr']),
            'aid_adha'  => isset($fetes['aid_adha']) && $dansIntervalle($fetes['aid_adha']),
            'nb_feries' => $nbFeries,
        ];
    }

    // ── Régression linéaire ──────────────────────────────────────────
    private function regressionLineaire(array $serie): array
    {
        $n = count($serie);
        $sumX = $sumY = $sumXY = $sumX2 = 0;

        foreach ($serie as $p) {
            $sumX  += $p['index'];
            $sumY  += $p['valeur'];
            $sumXY += $p['index'] * $p['valeur'];
            $sumX2 += $p['index'] * $p['index'];
        }

        $denom = $n * $sumX2 - $sumX * $sumX;
        if ($denom == 0) return [0, $sumY / $n, 0];

        $a    = ($n * $sumXY - $sumX * $sumY) / $denom;
        $b    = ($sumY - $a * $sumX) / $n;
        $moyY = $sumY / $n;

        $ssTot = $ssRes = 0;
        foreach ($serie as $p) {
            $ssTot += pow($p['valeur'] - $moyY, 2);
            $ssRes += pow($p['valeur'] - ($a * $p['index'] + $b), 2);
        }

        return [$a, $b, max(0, $ssTot > 0 ? 1 - $ssRes / $ssTot : 0)];
    }
}