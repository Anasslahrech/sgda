<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Paiement;
use App\Models\Cheque;
use Illuminate\Http\Request;

class PaiementController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = Paiement::with('bonCommande', 'createur', 'approbateur', 'cheque');

        // Le chef chantier ne voit que ses propres paiements
        if ($user->hasRole('chef_chantier')) {
            $query->where('user_id', $user->id);
        }

        // Filtres optionnels depuis HistoriquePaiements
        if ($request->type_paiement) {
            $query->where('type_paiement', $request->type_paiement);
        }
        if ($request->statut) {
            $query->where('statut', $request->statut);
        }

        // Retourner TOUS les paiements pour le comptable (pas de pagination pour l'historique)
        if ($user->hasRole('comptable') || $user->hasRole('admin')) {
            return response()->json(
                $query->orderBy('id', 'desc')->get()
            );
        }

        return response()->json($query->latest()->paginate(15));
    }

    public function store(Request $request)
    {
        $v = $request->validate([
            'bon_commande_id'    => 'required|exists:bons_commande,id',
            'montant'            => 'required|numeric|min:0.01',
            'type_paiement'      => 'required|in:virement,cheque,espece',
            'reference_paiement' => 'nullable|string',
            'date_paiement'      => 'nullable|date',
            'notes'              => 'nullable|string',
            'numero_cheque'      => 'required_if:type_paiement,cheque|nullable|string',
            'banque'             => 'required_if:type_paiement,cheque|nullable|string',
            'beneficiaire'       => 'required_if:type_paiement,cheque|nullable|string',
            'date_emission'      => 'required_if:type_paiement,cheque|nullable|date',
        ]);

        $paiement = Paiement::create([
            'bon_commande_id'    => $v['bon_commande_id'],
            'user_id'            => $request->user()->id,
            'montant'            => $v['montant'],
            'type_paiement'      => $v['type_paiement'],
            'reference_paiement' => $v['reference_paiement'] ?? null,
            'date_paiement'      => $v['date_paiement'] ?? null,
            'notes'              => $v['notes'] ?? null,
            'statut'             => 'en_attente',
        ]);

        if ($v['type_paiement'] === 'cheque') {
            Cheque::create([
                'paiement_id'   => $paiement->id,
                'numero_cheque' => $v['numero_cheque'],
                'banque'        => $v['banque'],
                'montant'       => $v['montant'],
                'beneficiaire'  => $v['beneficiaire'],
                'date_emission' => $v['date_emission'],
                'statut'        => 'en_attente',
            ]);
        }

        return response()->json([
            'message'  => 'Paiement soumis.',
            'paiement' => $paiement->load('cheque'),
        ], 201);
    }

    public function show(Paiement $paiement)
    {
        return response()->json($paiement->load('bonCommande', 'createur', 'approbateur', 'cheque'));
    }

    public function destroy(Paiement $paiement)
    {
        if ($paiement->statut !== 'en_attente') {
            return response()->json(['message' => 'Impossible d\'annuler un paiement déjà traité.'], 422);
        }
        $paiement->delete();
        return response()->json(['message' => 'Paiement annulé.']);
    }

    public function approuver(Request $request, Paiement $paiement)
    {
        if ($paiement->statut !== 'en_attente') {
            return response()->json(['message' => 'Ce paiement a déjà été traité.'], 422);
        }

        $paiement->update([
            'statut'           => 'approuve',
            'approuve_par'     => $request->user()->id,
            'date_approbation' => now(),
        ]);

        return response()->json(['message' => 'Paiement approuvé.', 'paiement' => $paiement]);
    }

    public function rejeterPaiement(Request $request, Paiement $paiement)
    {
        if ($paiement->statut !== 'en_attente') {
            return response()->json(['message' => 'Ce paiement a déjà été traité.'], 422);
        }

        $paiement->update([
            'statut'           => 'rejete',
            'approuve_par'     => $request->user()->id,
            'date_approbation' => now(),
        ]);

        return response()->json(['message' => 'Paiement rejeté.', 'paiement' => $paiement]);
    }
}