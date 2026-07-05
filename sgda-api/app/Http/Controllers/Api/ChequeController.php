<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cheque;
use Illuminate\Http\Request;

class ChequeController extends Controller
{
    public function index()
    {
        return response()->json(
            Cheque::with('bonCommande', 'paiement.bonCommande', 'encaisseur')
                  ->latest()
                  ->paginate(15)
        );
    }

    public function store(Request $request)
    {
        $v = $request->validate([
            'paiement_id'   => 'required|exists:paiements,id',
            'numero_cheque' => 'required|string',
            'banque'        => 'required|string|max:255',
            'montant'       => 'required|numeric|min:0',
            'beneficiaire'  => 'required|string|max:255',
            'date_emission' => 'required|date',
        ]);

        $cheque = Cheque::create([...$v, 'statut' => 'en_attente']);
        return response()->json(['message' => 'Chèque créé.', 'cheque' => $cheque], 201);
    }

    public function show(Cheque $cheque)
    {
        return response()->json(
            $cheque->load('bonCommande', 'paiement.bonCommande', 'encaisseur')
        );
    }

    public function update(Request $request, Cheque $cheque)
    {
        $cheque->update($request->only(['numero_cheque', 'banque', 'beneficiaire']));
        return response()->json(['message' => 'Chèque mis à jour.', 'cheque' => $cheque]);
    }

    public function destroy(Cheque $cheque)
    {
        $cheque->delete();
        return response()->json(['message' => 'Chèque supprimé.']);
    }

    public function encaisser(Request $request, Cheque $cheque)
    {
        if ($cheque->statut === 'encaisse') {
            return response()->json(['message' => 'Ce chèque est déjà encaissé.'], 422);
        }

        $cheque->update([
            'statut'            => 'encaisse',
            'date_encaissement' => now()->toDateString(),
            'encaisse_par'      => $request->user()->id,
        ]);

        // Synchroniser le Paiement lié
        if ($cheque->paiement_id) {
            \App\Models\Paiement::where('id', $cheque->paiement_id)->update([
                'statut'           => 'approuve',
                'approuve_par'     => $request->user()->id,
                'date_approbation' => now(),
            ]);
        }

        // Marquer la facture associée comme payée
        $facture = \App\Models\Facture::where('bon_commande_id', $cheque->bon_commande_id)
                                      ->latest()
                                      ->first();
        if ($facture) {
            $facture->update([
                'statut'        => 'payee',
                'date_paiement' => now()->toDateString(),
            ]);
        }

        return response()->json([
            'message' => 'Chèque encaissé avec succès.',
            'cheque'  => $cheque->load('bonCommande', 'paiement'),
            'facture' => $facture,
        ]);
    }
}