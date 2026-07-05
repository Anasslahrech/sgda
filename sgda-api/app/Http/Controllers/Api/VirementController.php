<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VirementBeneficiaire;
use App\Models\Paiement;
use Illuminate\Http\Request;

class VirementController extends Controller
{
    // ── Bénéficiaires ─────────────────────────────────────────

    public function beneficiaires(Request $request)
    {
        $benefs = VirementBeneficiaire::where('user_id', $request->user()->id)
            ->orWhere('partage', true)
            ->latest()
            ->get();

        return response()->json($benefs);
    }

    public function ajouterBeneficiaire(Request $request)
    {
        $v = $request->validate([
            'nom'            => 'required|string|max:255',
            'numero_compte'  => 'required|string|max:50',
            'banque'         => 'required|string|max:255',
        ]);

        $benef = VirementBeneficiaire::create([
            'user_id'       => $request->user()->id,
            'nom'           => $v['nom'],
            'numero_compte' => $v['numero_compte'],
            'banque'        => $v['banque'],
            'actif'         => true,
        ]);

        return response()->json($benef, 201);
    }

    public function supprimerBeneficiaire(VirementBeneficiaire $beneficiaire)
    {
        $beneficiaire->delete();
        return response()->json(['message' => 'Bénéficiaire supprimé.']);
    }

    // ── Historique virements ───────────────────────────────────

    public function historique(Request $request)
    {
        // Retourne tous les paiements de type virement de l'utilisateur courant
        $virements = Paiement::with('bonCommande')
            ->where('type_paiement', 'virement')
            ->where('user_id', $request->user()->id)
            ->latest('date_paiement')
            ->take(50)
            ->get()
            ->map(function ($p) {
                return [
                    'id'               => $p->id,
                    'date'             => $p->date_paiement,
                    'beneficiaire_nom' => $p->notes ? explode('Bénéficiaire: ', $p->notes)[1] ?? null : null,
                    'motif'            => $p->notes,
                    'montant'          => $p->montant,
                    'statut'           => $p->statut,
                    'reference'        => $p->reference_paiement,
                    'bon_commande'     => $p->bonCommande?->reference,
                ];
            });

        return response()->json($virements);
    }
}