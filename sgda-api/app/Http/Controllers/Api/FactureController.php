<?php
// app/Http/Controllers/Api/FactureController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Facture;
use Illuminate\Http\Request;


 
class FactureController extends Controller
{
    public function index(Request $request)
    {
        $query = Facture::with('bonCommande');
        if ($request->statut) $query->where('statut', $request->statut);
        return response()->json($query->latest()->paginate(15));
    }
 
    public function store(Request $request)
    {
        $v = $request->validate([
            'bon_commande_id' => 'required|exists:bons_commande,id',
            'numero_facture'  => 'required|string|unique:factures,numero_facture',
            'fournisseur'     => 'required|string|max:255',
            'montant_ht'      => 'required|numeric|min:0',
            'tva'             => 'nullable|numeric|min:0|max:100',
            'date_facture'    => 'required|date',
            'date_echeance'   => 'nullable|date',
            'notes'           => 'nullable|string',
        ]);
 
        $tva  = $v['tva'] ?? 20;
        $facture = Facture::create([
            ...$v,
            'tva'         => $tva,
            'montant_ttc' => round($v['montant_ht'] * (1 + $tva / 100), 2),
        ]);
 
        return response()->json(['message' => 'Facture créée.', 'facture' => $facture], 201);
    }
 
    public function show(Facture $facture)
    {
        return response()->json($facture->load('bonCommande.demande'));
    }
 
    public function update(Request $request, Facture $facture)
    {
        $v = $request->validate([
            'date_echeance' => 'nullable|date',
            'notes'         => 'nullable|string',
        ]);
        $facture->update($v);
        return response()->json(['message' => 'Facture mise à jour.', 'facture' => $facture]);
    }
 
    public function destroy(Facture $facture)
    {
        $facture->delete();
        return response()->json(['message' => 'Facture supprimée.']);
    }
 
    public function marquerPayee(Facture $facture)
    {
        $facture->update(['statut' => 'payee', 'date_paiement' => now()->toDateString()]);
        return response()->json(['message' => 'Facture marquée comme payée.', 'facture' => $facture]);
    }
}