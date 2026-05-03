<?php
// app/Http/Controllers/Api/BonLivraisonController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BonLivraison;
use Illuminate\Http\Request;

class BonLivraisonController extends Controller
{
    public function index()
    {
        $bls = BonLivraison::with('bonCommande.acheteur')->latest()->paginate(15);
        return response()->json($bls);
    }
 
    public function show(BonLivraison $bonLivraison)
    {
        return response()->json($bonLivraison->load('bonCommande.demande', 'receptionnaire'));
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
 
        $bonLivraison->update([
            'statut'         => 'recu',
            'date_reception' => now(),
            'recu_par'       => $request->user()->id,
            'observations'   => $request->observations,
        ]);
 
        return response()->json(['message' => 'Réception enregistrée.', 'bon_livraison' => $bonLivraison]);
    }
}