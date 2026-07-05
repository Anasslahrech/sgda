<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BonCommande;
use App\Models\Cheque;
use App\Models\Facture;
use App\Models\BonLivraison;
use App\Models\Paiement;
use App\Services\NotificationService;
use Illuminate\Http\Request;

class ComptableController extends Controller
{
    public function bonsCommande(Request $request)
    {
        $query = BonCommande::with('demande.demandeur', 'acheteur', 'cheques', 'factures', 'paiements')
            ->where('statut', 'valide');

        if ($request->search) {
            $query->where(function ($q) use ($request) {
                $q->where('reference', 'like', "%{$request->search}%")
                  ->orWhere('fournisseur', 'like', "%{$request->search}%");
            });
        }

        return response()->json($query->latest()->paginate(15));
    }

    // ── Chèque ────────────────────────────────────────────────────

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
            'ville'         => 'nullable|string|max:100',
        ]);

        // 1. Créer le Paiement — apparaîtra dans /paiements (historique)
        $paiement = Paiement::create([
            'bon_commande_id'    => $bonCommande->id,
            'user_id'            => $request->user()->id,
            'montant'            => $bonCommande->montant_ttc,
            'type_paiement'      => 'cheque',
            'reference_paiement' => 'CHQ-' . $v['numero_cheque'],
            'date_paiement'      => $v['date_emission'],
            'notes'              => implode(' — ', array_filter([
                "Bénéficiaire: {$v['beneficiaire']}",
                "Banque: {$v['banque']}",
                "N° Chèque: {$v['numero_cheque']}",
                isset($v['date_echeance']) ? "Échéance: {$v['date_echeance']}" : null,
            ])),
            'statut'             => 'en_attente', // devient 'approuve' à l'encaissement
        ]);

        // 2. Créer le Cheque lié au Paiement
        $cheque = Cheque::create([
            'bon_commande_id' => $bonCommande->id,
            'paiement_id'     => $paiement->id,
            'numero_cheque'   => $v['numero_cheque'],
            'banque'          => $v['banque'],
            'montant'         => $bonCommande->montant_ttc,
            'beneficiaire'    => $v['beneficiaire'],
            'date_emission'   => $v['date_emission'],
            'date_echeance'   => $v['date_echeance'] ?? null,
            'statut'          => 'en_attente',
        ]);

        [$facture, $bl] = $this->genererFactureEtBL($bonCommande, "Chèque {$cheque->numero_cheque}");

        $bonCommande->update(['statut' => 'en_cours']);

        NotificationService::chequeEmis(
            $bonCommande->user_id,
            $bonCommande->reference,
            $cheque->numero_cheque,
            $bonCommande->montant_ttc
        );

        return response()->json([
            'message'       => "Chèque émis. Facture {$facture->numero_facture} et BL {$bl->reference} générés automatiquement.",
            'cheque'        => $cheque,
            'paiement'      => $paiement,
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

        // Synchroniser le Paiement lié → approuve (visible dans l'historique)
        if ($cheque->paiement_id) {
            Paiement::where('id', $cheque->paiement_id)->update([
                'statut'           => 'approuve',
                'approuve_par'     => $request->user()->id,
                'date_approbation' => now(),
            ]);
        }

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

    // ── Virement ──────────────────────────────────────────────────

    public function emettreVirement(Request $request, BonCommande $bonCommande)
    {
        if ($bonCommande->statut !== 'valide') {
            return response()->json([
                'message' => 'Le bon de commande doit être validé par le magasinier avant tout paiement.',
            ], 422);
        }

        // Vérifie qu'aucun paiement virement non-rejeté n'existe déjà
        if ($bonCommande->paiements()
            ->where('type_paiement', 'virement')
            ->where('statut', '!=', 'rejete')
            ->exists()
        ) {
            return response()->json([
                'message' => 'Un virement a déjà été enregistré pour ce bon de commande.',
            ], 422);
        }

        $v = $request->validate([
            'montant'              => 'required|numeric|min:0.01',
            'beneficiaire_nom'     => 'required|string|max:255',
            'numero_compte'        => 'required|string|max:50',
            'banque'               => 'required|string|max:255',
            'motif'                => 'nullable|string|max:500',
            'reference_virement'   => 'nullable|string|max:100',
            'date_virement'        => 'nullable|date',
        ]);

        $notes = implode(' — ', array_filter([
            "Bénéficiaire: {$v['beneficiaire_nom']}",
            "Compte: {$v['numero_compte']}",
            "Banque: {$v['banque']}",
            $v['motif'] ? "Motif: {$v['motif']}" : null,
        ]));

        $paiement = Paiement::create([
            'bon_commande_id'    => $bonCommande->id,
            'user_id'            => $request->user()->id,
            'montant'            => $v['montant'],
            'type_paiement'      => 'virement',
            'reference_paiement' => $v['reference_virement'] ?? ('VIR-' . strtoupper(uniqid())),
            'date_paiement'      => $v['date_virement'] ?? now()->toDateString(),
            'notes'              => $notes,
            'statut'             => 'approuve', // virement comptable = approuvé directement
        ]);

        [$facture, $bl] = $this->genererFactureEtBL($bonCommande, "Virement {$paiement->reference_paiement}");

        $bonCommande->update(['statut' => 'en_cours']);

        // Notification admin + créateur BC
        NotificationService::send(
    $bonCommande->user_id,
    'virement_emis',
    'Virement effectué 🏦',
    "Un virement de " . number_format($v['montant'], 2, ',', ' ') . " MAD a été enregistré pour le BC {$bonCommande->reference}.",
    '🏦', 'blue', '/chef-chantier/bons-commande'
);

        return response()->json([
            'message'       => "Virement enregistré. Facture {$facture->numero_facture} et BL {$bl->reference} générés automatiquement.",
            'paiement'      => $paiement->load('bonCommande'),
            'facture'       => $facture,
            'bon_livraison' => $bl,
        ], 201);
    }

    // ── Espèces ───────────────────────────────────────────────────

    public function emettreEspeces(Request $request, BonCommande $bonCommande)
    {
        if ($bonCommande->statut !== 'valide') {
            return response()->json([
                'message' => 'Le bon de commande doit être validé par le magasinier avant tout paiement.',
            ], 422);
        }

        if ($bonCommande->paiements()
            ->where('type_paiement', 'espece')
            ->where('statut', '!=', 'rejete')
            ->exists()
        ) {
            return response()->json([
                'message' => 'Un paiement espèces a déjà été enregistré pour ce bon de commande.',
            ], 422);
        }

        $v = $request->validate([
            'montant'        => 'required|numeric|min:0.01',
            'notes'          => 'nullable|string|max:500',
            'date_paiement'  => 'nullable|date',
        ]);

        $paiement = Paiement::create([
            'bon_commande_id'    => $bonCommande->id,
            'user_id'            => $request->user()->id,
            'montant'            => $v['montant'],
            'type_paiement'      => 'espece',
            'reference_paiement' => 'ESP-' . strtoupper(uniqid()),
            'date_paiement'      => $v['date_paiement'] ?? now()->toDateString(),
            'notes'              => $v['notes'] ?? null,
            'statut'             => 'approuve',
        ]);

        [$facture, $bl] = $this->genererFactureEtBL($bonCommande, "Espèces {$paiement->reference_paiement}");

        $bonCommande->update(['statut' => 'en_cours']);

        NotificationService::send(
            $bonCommande->user_id,
            'especes_emis',
            'Paiement espèces enregistré 💵',
            "Un paiement de " . number_format($v['montant'], 2, ',', ' ') . " MAD en espèces a été enregistré pour le BC {$bonCommande->reference}.",
            '💵', 'green', '/chef-chantier/bons-commande'
        );

        return response()->json([
            'message'       => "Paiement espèces enregistré. Facture {$facture->numero_facture} et BL {$bl->reference} générés automatiquement.",
            'paiement'      => $paiement->load('bonCommande'),
            'facture'       => $facture,
            'bon_livraison' => $bl,
        ], 201);
    }

    // ── Helpers privés ────────────────────────────────────────────

    private function genererFactureEtBL(BonCommande $bonCommande, string $origine): array
    {
        $countF  = Facture::count() + 1;
        $facture = Facture::create([
            'bon_commande_id' => $bonCommande->id,
            'numero_facture'  => 'FACT-' . date('Y') . '-' . str_pad($countF, 4, '0', STR_PAD_LEFT),
            'fournisseur'     => $bonCommande->fournisseur,
            'montant_ht'      => $bonCommande->montant_ht,
            'tva'             => $bonCommande->tva,
            'montant_ttc'     => $bonCommande->montant_ttc,
            'date_facture'    => now()->toDateString(),
            'statut'          => 'en_attente',
            'notes'           => "Générée automatiquement depuis BC {$bonCommande->reference} — {$origine}",
        ]);

        $bl = BonLivraison::create([
            'bon_commande_id' => $bonCommande->id,
            'reference'       => BonLivraison::genererReference(),
            'statut'          => 'bloque',
            'date_livraison'  => $bonCommande->date_livraison_prevue,
            'observations'    => "BL généré automatiquement lors du paiement : {$origine}",
        ]);

        return [$facture, $bl];
    }
}