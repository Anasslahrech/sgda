<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\ArticlePrixHistorique;
use App\Models\BonCommande;
use App\Models\Fournisseur;
use App\Services\NotificationService;
use Illuminate\Http\Request;

class BonCommandeController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = BonCommande::with('demande', 'chefChantier', 'fournisseurRelation:id,nom,ville,delai_livraison_jours');

        if ($user->hasRole('chef_chantier')) {
            $query->where('user_id', $user->id);
        }

        if ($user->hasRole('magasinier')) {
            $query->whereIn('statut', ['en_attente', 'valide', 'rejete', 'en_cours']);
        }

        if ($request->statut) {
            $query->where('statut', $request->statut);
        }

        return response()->json($query->latest()->paginate(15));
    }

    public function show(BonCommande $bonCommande)
    {
        return response()->json(
            $bonCommande->load(
                'demande.demandeur',
                'chefChantier',
                'fournisseurRelation:id,nom,adresse,ville,telephone,ice',
                'factures',
                'bonsLivraison',
                'cheques'
            )
        );
    }

    public function store(Request $request)
    {
        $v = $request->validate([
            'demande_id'            => 'nullable|exists:demandes_achat,id',
            'fournisseur_id'        => 'nullable|exists:fournisseurs,id',
            'fournisseur'           => 'required_without:fournisseur_id|string|max:255',
            'adresse_fournisseur'   => 'nullable|string',
            'montant_ht'            => 'required|numeric|min:0',
            'tva'                   => 'nullable|numeric|min:0|max:100',
            'date_livraison_prevue' => 'nullable|date',
            'chantier'              => 'nullable|string|max:255',
            'chef_chantier'         => 'nullable|string|max:255',
            'notes'                 => 'nullable|string',
            'lignes'                => 'nullable|array',
            'lignes.*.designation'  => 'required_with:lignes|string',
            'lignes.*.article_id'   => 'nullable|exists:articles,id',
            'lignes.*.unite'        => 'nullable|string',
            'lignes.*.quantite'     => 'required_with:lignes|numeric|min:0',
            'lignes.*.prix_unitaire'=> 'nullable|numeric|min:0',
        ]);

        $tva = $v['tva'] ?? 20;

        if (!empty($v['fournisseur_id'])) {
            $f = Fournisseur::find($v['fournisseur_id']);
            $v['fournisseur']         = $f->nom;
            $v['adresse_fournisseur'] = $v['adresse_fournisseur'] ?? $f->adresse;
        }

        $bc = BonCommande::create([
            ...$v,
            'user_id'        => $request->user()->id,
            'reference'      => BonCommande::genererReference(),
            'client_nom'     => config('app.company_name', 'FTPR-SARL'),
            'client_adresse' => config('app.company_address', ''),
            'date_bc'        => now()->toDateString(),
            'tva'            => $tva,
            'montant_ttc'    => round($v['montant_ht'] * (1 + $tva / 100), 2),
            'statut'         => 'en_attente',
        ]);

        $this->enregistrerHistoriquePrix($bc, $v['lignes'] ?? []);

        return response()->json(['message' => 'Bon de commande créé.', 'bon_commande' => $bc], 201);
    }

    public function update(Request $request, BonCommande $bonCommande)
    {
        if ($bonCommande->statut !== 'en_attente') {
            return response()->json(['message' => 'Ce bon de commande ne peut plus être modifié.'], 422);
        }

        $v = $request->validate([
            'fournisseur_id'        => 'nullable|exists:fournisseurs,id',
            'fournisseur'           => 'sometimes|string|max:255',
            'adresse_fournisseur'   => 'nullable|string',
            'montant_ht'            => 'sometimes|numeric|min:0',
            'tva'                   => 'sometimes|numeric|min:0|max:100',
            'date_livraison_prevue' => 'nullable|date',
            'chantier'              => 'nullable|string|max:255',
            'chef_chantier'         => 'nullable|string|max:255',
            'notes'                 => 'nullable|string',
            'lignes'                => 'nullable|array',
            'lignes.*.designation'  => 'required_with:lignes|string',
            'lignes.*.article_id'   => 'nullable|exists:articles,id',
            'lignes.*.unite'        => 'nullable|string',
            'lignes.*.quantite'     => 'required_with:lignes|numeric|min:0',
            'lignes.*.prix_unitaire'=> 'nullable|numeric|min:0',
        ]);

        if (!empty($v['fournisseur_id'])) {
            $f = Fournisseur::find($v['fournisseur_id']);
            $v['fournisseur']         = $f->nom;
            $v['adresse_fournisseur'] = $v['adresse_fournisseur'] ?? $bonCommande->adresse_fournisseur ?? $f->adresse;
        }

        if (isset($v['montant_ht']) || isset($v['tva'])) {
            $ht  = $v['montant_ht'] ?? $bonCommande->montant_ht;
            $tva = $v['tva']        ?? $bonCommande->tva;
            $v['montant_ttc'] = round($ht * (1 + $tva / 100), 2);
        }

        $bonCommande->update($v);

        $this->enregistrerHistoriquePrix($bonCommande, $v['lignes'] ?? []);

        return response()->json(['message' => 'Bon de commande mis à jour.', 'bon_commande' => $bonCommande]);
    }

    public function destroy(BonCommande $bonCommande)
    {
        $bonCommande->delete();
        return response()->json(['message' => 'Bon de commande supprimé.']);
    }

    public function valider(Request $request, BonCommande $bonCommande)
    {
        if ($bonCommande->statut !== 'en_attente') {
            return response()->json(['message' => 'Ce bon de commande ne peut pas être validé.'], 422);
        }

        $bonCommande->update([
            'statut'     => 'valide',
            'valide_par' => $request->user()->id,
        ]);

        // Notifier le créateur du BC (magasinier ou chef chantier)
        try {
            NotificationService::bonCommandeValide(
                (int) $bonCommande->user_id,
                $bonCommande->reference
            );
        } catch (\Throwable $e) {}

        // Notifier les comptables qu'un BC est prêt pour paiement
        try {
            NotificationService::bonCommandePretPourPaiement(
                $bonCommande->reference,
                $bonCommande->montant_ttc
            );
        } catch (\Throwable $e) {}

        return response()->json([
            'message'      => 'Bon de commande validé.',
            'bon_commande' => $bonCommande,
        ]);
    }

    public function rejeter(Request $request, BonCommande $bonCommande)
    {
        $request->validate(['motif' => 'required|string|min:3']);

        if ($bonCommande->statut !== 'en_attente') {
            return response()->json(['message' => 'Ce bon de commande ne peut pas être rejeté.'], 422);
        }

        $bonCommande->update([
            'statut' => 'rejete',
            'notes'  => $request->motif,
        ]);

        try {
            NotificationService::bonCommandeRejete(
                (int) $bonCommande->user_id,
                $bonCommande->reference,
                $request->motif
            );
        } catch (\Throwable $e) {}

        return response()->json(['message' => 'Bon de commande rejeté.', 'bon_commande' => $bonCommande]);
    }

    // ── Helpers privés ───────────────────────────────────────────

    private function enregistrerHistoriquePrix(BonCommande $bc, array $lignes): void
    {
        $fournisseurId = $bc->fournisseur_id;
        if (!$fournisseurId || empty($lignes)) return;

        foreach ($lignes as $ligne) {
            if (empty($ligne['article_id']) || empty($ligne['prix_unitaire'])) continue;

            ArticlePrixHistorique::create([
                'article_id'      => $ligne['article_id'],
                'fournisseur_id'  => $fournisseurId,
                'bon_commande_id' => $bc->id,
                'prix_unitaire'   => $ligne['prix_unitaire'],
                'date_prix'       => now()->toDateString(),
            ]);

            Article::where('id', $ligne['article_id'])->update([
                'prix_unitaire' => $ligne['prix_unitaire'],
            ]);
        }
    }
}