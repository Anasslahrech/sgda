<?php
// app/Http/Controllers/Api/BonLivraisonController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BonLivraison;
use App\Models\BonSortie;
use Illuminate\Http\Request;

class BonLivraisonController extends Controller
{
    public function index()
    {
        $bls = BonLivraison::with([
            'bonCommande.demande',
            'bonCommande.chefChantier',
            'receptionnaire',
            'bonSortie', // ✅ AJOUTÉ
        ])->latest()->paginate(15);

        return response()->json($bls);
    }

    public function show(BonLivraison $bonLivraison)
    {
        return response()->json($bonLivraison->load([
            'bonCommande.demande',
            'bonCommande.chefChantier',
            'receptionnaire',
            'bonSortie', // ✅ AJOUTÉ
        ]));
    }

    public function debloquer(BonLivraison $bonLivraison)
    {
        if ($bonLivraison->statut !== 'bloque') {
            return response()->json(['message' => 'Ce bon n\'est pas bloqué.'], 422);
        }
        $bonLivraison->update(['statut' => 'debloque']);
        return response()->json(['message' => 'Bon de livraison débloqué.', 'bon_livraison' => $bonLivraison]);
    }

    public function receptionner(Request $request, BonLivraison $bonLivraison)
    {
        if ($bonLivraison->statut !== 'debloque') {
            return response()->json(['message' => 'Ce bon n\'est pas encore débloqué.'], 422);
        }

        $request->validate(['observations' => 'nullable|string']);

        // 1. Marquer le BL comme reçu
        $bonLivraison->update([
            'statut'         => 'recu',
            'date_reception' => now(),
            'recu_par'       => $request->user()->id,
            'observations'   => $request->observations,
        ]);

        // 2. ✅ Générer automatiquement le Bon de Sortie
        $bonCommande = $bonLivraison->bonCommande;

        $bonSortie = BonSortie::create([
            'bon_livraison_id' => $bonLivraison->id,
            'bon_commande_id'  => $bonLivraison->bon_commande_id,
            'genere_par'       => $request->user()->id,
            'reference'        => BonSortie::genererReference(),
            'fournisseur'      => $bonCommande?->fournisseur,
            'chantier'         => $bonCommande?->chantier ?? $bonLivraison->chantier,
            'lignes'           => $bonLivraison->lignes,
            'montant_ttc'      => $bonCommande?->montant_ttc,
            'date_sortie'      => now(),
            'observations'     => $request->observations,
        ]);

        return response()->json([
            'message'      => 'Réception enregistrée et bon de sortie généré.',
            'bon_livraison' => $bonLivraison->load('bonSortie'),
            'bon_sortie'    => $bonSortie,
        ]);
    }
}