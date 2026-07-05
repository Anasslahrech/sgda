<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BonLivraison;
use App\Models\Chantier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;




class TrackingController extends Controller
{
    public function mesBonsLivraison(Request $request)
    {
        try {
            $bls = BonLivraison::with(['bonCommande.factures'])
                ->whereIn('statut', ['debloque', 'en_route', 'arrive', 'recu'])
                ->latest()
                ->get()
                ->map(function ($bl) {
                    $chantier = Chantier::where('nom', $bl->bonCommande?->chantier)->first();
                    return [
                        'id'              => $bl->id,
                        'reference'       => $bl->reference,
                        'statut'          => $bl->statut,
                        'date_livraison'  => $bl->date_livraison,
                        'chantier'        => $bl->bonCommande?->chantier ?? '-',
                        'fournisseur'     => $bl->bonCommande?->fournisseur ?? '-',
                        'fournisseur_lat' => null,
                        'fournisseur_lng' => null,
                        'chantier_lat'    => $chantier?->latitude,
                        'chantier_lng'    => $chantier?->longitude,
                        'photo_livraison' => $bl->photo_livraison ? true : false,
                        'facture_payee'   => $bl->bonCommande?->factures?->where('statut', 'payee')->isNotEmpty() ?? false,
                        'bon_commande'    => $bl->bonCommande ? [
                            'id'        => $bl->bonCommande->id,
                            'reference' => $bl->bonCommande->reference,
                            'chantier'  => $bl->bonCommande?->chantier ?? '-',
                        ] : null,
                    ];
                })
                ->filter(fn($bl) => !($bl['facture_payee'] && $bl['statut'] === 'recu'))
                ->values();
            return response()->json($bls);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function updatePosition(Request $request, BonLivraison $bonLivraison)
    {
        try {
            $data = $request->validate([
                'latitude'  => 'required|numeric|between:-90,90',
                'longitude' => 'required|numeric|between:-180,180',
                'vitesse'   => 'nullable|numeric|min:0',
            ]);
            DB::table('livraison_positions')->insert([
                'bon_livraison_id' => $bonLivraison->id,
                'user_id'          => $request->user()->id,
                'latitude'         => $data['latitude'],
                'longitude'        => $data['longitude'],
                'vitesse'          => $data['vitesse'] ?? 0,
                'created_at'       => now(),
            ]);
            return response()->json(['ok' => true]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function updateStatut(Request $request, BonLivraison $bonLivraison)
    {
        try {
            if (in_array($bonLivraison->statut, ['recu', 'livre'])) {
                return response()->json(['ok' => false, 'error' => 'Deja termine'], 422);
            }
            $statutDemande = $request->validate([
                'statut'    => 'required|in:en_route,arrive,livre',
                'latitude'  => 'nullable|numeric',
                'longitude' => 'nullable|numeric',
            ])['statut'];
            $messages = ['en_route' => 'Livraison en route', 'arrive' => 'Livreur arrive', 'livre' => 'Livraison terminee'];
            $icons    = ['en_route' => '🚚', 'arrive' => '📍', 'livre' => '✅'];
            $colors   = ['en_route' => 'amber', 'arrive' => 'blue', 'livre' => 'green'];
            $nouveauStatut = $statutDemande === 'livre' ? 'recu' : $statutDemande;
            $bonLivraison->update(['statut' => $nouveauStatut]);
            $chefIds = DB::table('model_has_roles')->whereIn('role_id', function ($q) {
                $q->select('id')->from('roles')->where('name', 'chef_chantier');
            })->pluck('model_id');
            $now = now();
            $notifications = $chefIds->map(fn($chefId) => [
                'id' => (string) Str::uuid(), 'user_id' => $chefId, 'type' => 'tracking',
                'title' => $messages[$statutDemande], 'message' => "BL {$bonLivraison->reference}",
                'icon' => $icons[$statutDemande], 'color' => $colors[$statutDemande],
                'link' => '/chef-chantier/livraisons', 'read' => false,
                'data' => json_encode(['bon_livraison_id' => $bonLivraison->id, 'statut' => $statutDemande]),
                'created_at' => $now, 'updated_at' => $now,
            ])->toArray();
            if (!empty($notifications)) DB::table('sgda_notifications')->insert($notifications);
            return response()->json(['ok' => true, 'statut' => $statutDemande]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage(), 'line' => $e->getLine()], 500);
        }
    }

    public function uploadSignature(Request $request, BonLivraison $bonLivraison)
    {
        try {
            $request->validate(['signature' => 'required|string', 'type' => 'required|in:chauffeur,responsable']);
            $field = $request->type === 'chauffeur' ? 'signature_chauffeur' : 'signature_responsable';
            $bonLivraison->update([$field => $request->signature]);
            return response()->json(['ok' => true]);
        } catch (\Exception $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 500);
        }
    }

    public function historique(BonLivraison $bonLivraison)
    {
        try {
            $positions = DB::table('livraison_positions')
                ->where('bon_livraison_id', $bonLivraison->id)
                ->orderBy('created_at')
                ->get(['latitude', 'longitude', 'vitesse', 'created_at']);
            return response()->json($positions);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }


    public function uploadPhoto(Request $request, BonLivraison $bonLivraison)
{
    try {
        $request->validate(['photo' => 'required|string']);
        $bonLivraison->update(['photo_livraison' => $request->photo]);
        return response()->json(['ok' => true]);
    } catch (\Exception $e) {
        return response()->json(['ok' => false, 'error' => $e->getMessage()], 500);
    }
}
} 
