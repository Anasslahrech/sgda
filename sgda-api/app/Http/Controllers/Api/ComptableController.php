<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BonCommande;
use App\Models\Cheque;
use App\Models\Facture;
use App\Models\BonLivraison;
use App\Services\NotificationService;
use Illuminate\Http\Request;

class ComptableController extends Controller
{
    public function bonsCommande(Request $request)
    {
        $query = BonCommande::with('demande.demandeur', 'acheteur', 'cheques', 'factures')
            ->where('statut', 'valide');

        if ($request->search) {
            $query->where(function ($q) use ($request) {
                $q->where('reference', 'like', "%{$request->search}%")
                  ->orWhere('fournisseur', 'like', "%{$request->search}%");
            });
        }

        return response()->json($query->latest()->paginate(15));
    }

    public function emettreChecque(Request $request, BonCommande $bonCommande)
    {
        if ($bonCommande->statut !== 'valide') {
            return response()->json([
                'message' => 'Le bon de commande doit être validé par le magasinier avant tout paiement.',
            ], 422);
        }

        if ($bonCommande->cheques()->where('statut', '!=', 'rejete')->exists()) {
            return response()->json([
                'message' => 'Un chèque a déjà été émis pour ce bon de commande.',
            ], 422);
        }

        $v = $request->validate([
            'numero_cheque' => 'required|string|max:100',
            'banque'        => 'required|string|max:255',
            'beneficiaire'  => 'required|string|max:255',
            'date_emission' => 'required|date',
            'date_echeance' => 'nullable|date|after_or_equal:date_emission',
        ]);

        $cheque = Cheque::create([
            'bon_commande_id' => $bonCommande->id,
            'paiement_id'     => null,
            'numero_cheque'   => $v['numero_cheque'],
            'banque'          => $v['banque'],
            'montant'         => $bonCommande->montant_ttc,
            'beneficiaire'    => $v['beneficiaire'],
            'date_emission'   => $v['date_emission'],
            'date_echeance'   => $v['date_echeance'] ?? null,
            'statut'          => 'en_attente',
        ]);

        $countF  = Facture::count() + 1;
        $facture = Facture::create([
            'bon_commande_id' => $bonCommande->id,
            'numero_facture'  => 'FACT-' . date('Y') . '-' . str_pad($countF, 4, '0', STR_PAD_LEFT),
            'fournisseur'     => $bonCommande->fournisseur,
            'montant_ht'      => $bonCommande->montant_ht,
            'tva'             => $bonCommande->tva,
            'montant_ttc'     => $bonCommande->montant_ttc,
            'date_facture'    => now()->toDateString(),
            'date_echeance'   => $v['date_echeance'] ?? null,
            'statut'          => 'en_attente',
            'notes'           => "Générée automatiquement depuis BC {$bonCommande->reference} — Chèque {$cheque->numero_cheque}",
        ]);

        $bl = BonLivraison::create([
            'bon_commande_id' => $bonCommande->id,
            'reference'       => BonLivraison::genererReference(),
            'statut'          => 'bloque',
            'date_livraison'  => $bonCommande->date_livraison_prevue,
            'observations'    => "BL généré automatiquement lors de l'émission du chèque {$cheque->numero_cheque}",
        ]);

        $bonCommande->update(['statut' => 'en_cours']);

        NotificationService::chequeEmis(
            $bonCommande->user_id,
            $bonCommande->reference,
            $cheque->numero_cheque,
            $bonCommande->montant_ttc
        );

        return response()->json([
            'message'       => "Chèque émis. Facture {$facture->numero_facture} et Bon de Livraison {$bl->reference} générés automatiquement.",
            'cheque'        => $cheque,
            'facture'       => $facture,
            'bon_livraison' => $bl,
        ], 201);
    }

    public function encaisserCheque(Request $request, Cheque $cheque)
    {
        if ($cheque->statut === 'encaisse') {
            return response()->json(['message' => 'Ce chèque est déjà encaissé.'], 422);
        }

        $cheque->update([
            'statut'            => 'encaisse',
            'date_encaissement' => now()->toDateString(),
            'encaisse_par'      => $request->user()->id,
        ]);

        $facture = Facture::where('bon_commande_id', $cheque->bon_commande_id)->latest()->first();
        if ($facture) {
            $facture->update([
                'statut'        => 'payee',
                'date_paiement' => now()->toDateString(),
            ]);
        }

        return response()->json([
            'message' => 'Chèque encaissé. Facture marquée comme payée.',
            'cheque'  => $cheque,
            'facture' => $facture,
        ]);
    }
}