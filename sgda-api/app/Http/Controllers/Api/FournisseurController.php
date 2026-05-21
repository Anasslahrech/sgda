<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Fournisseur;
use Illuminate\Http\Request;

class FournisseurController extends Controller
{
    public function index(Request $request)
    {
        $query = Fournisseur::withCount('bonsCommande')
            ->withSum('bonsCommande', 'montant_ttc');

        if ($request->search) {
            $query->where(function ($q) use ($request) {
                $q->where('nom', 'like', '%' . $request->search . '%')
                  ->orWhere('ice', 'like', '%' . $request->search . '%')
                  ->orWhere('ville', 'like', '%' . $request->search . '%');
            });
        }

        if ($request->filled('actif')) {
            $query->where('actif', $request->boolean('actif'));
        }

        // Mode autocomplete : retourne juste id + nom + delai
        if ($request->boolean('autocomplete')) {
            return response()->json(
                $query->actif()->orderBy('nom')->get(['id', 'nom', 'ville', 'delai_livraison_jours', 'adresse'])
            );
        }

        return response()->json($query->orderBy('nom')->paginate(20));
    }

    public function store(Request $request)
    {
        $v = $request->validate([
            'nom'                   => 'required|string|max:255',
            'ice'                   => 'nullable|string|max:15|unique:fournisseurs,ice',
            'rc'                    => 'nullable|string|max:50',
            'telephone'             => 'nullable|string|max:30',
            'email'                 => 'nullable|email|max:255',
            'adresse'               => 'nullable|string',
            'ville'                 => 'nullable|string|max:100',
            'delai_livraison_jours' => 'nullable|integer|min:0',
            'actif'                 => 'boolean',
            'notes'                 => 'nullable|string',
        ]);

        $fournisseur = Fournisseur::create($v);

        return response()->json([
            'message'      => 'Fournisseur créé.',
            'fournisseur'  => $fournisseur,
        ], 201);
    }

    public function show(Fournisseur $fournisseur)
    {
        $fournisseur->load('articles');

        // Historique des prix des 12 derniers mois
        $historique = $fournisseur->prixHistorique()
            ->with('article:id,designation,unite')
            ->where('date_prix', '>=', now()->subYear())
            ->orderByDesc('date_prix')
            ->get();

        // Stats commandes
        $stats = [
            'nb_commandes'   => $fournisseur->bonsCommande()->count(),
            'montant_total'  => $fournisseur->bonsCommande()->sum('montant_ttc'),
            'derniere_cmd'   => $fournisseur->bonsCommande()->latest()->value('date_bc'),
            'delai_moyen'    => $fournisseur->delai_livraison_jours,
        ];

        return response()->json(compact('fournisseur', 'historique', 'stats'));
    }

    public function update(Request $request, Fournisseur $fournisseur)
    {
        $v = $request->validate([
            'nom'                   => 'sometimes|string|max:255',
            'ice'                   => 'nullable|string|max:15|unique:fournisseurs,ice,' . $fournisseur->id,
            'rc'                    => 'nullable|string|max:50',
            'telephone'             => 'nullable|string|max:30',
            'email'                 => 'nullable|email|max:255',
            'adresse'               => 'nullable|string',
            'ville'                 => 'nullable|string|max:100',
            'delai_livraison_jours' => 'nullable|integer|min:0',
            'actif'                 => 'boolean',
            'notes'                 => 'nullable|string',
        ]);

        $fournisseur->update($v);

        return response()->json(['message' => 'Fournisseur mis à jour.', 'fournisseur' => $fournisseur]);
    }

    public function destroy(Fournisseur $fournisseur)
    {
        if ($fournisseur->bonsCommande()->exists()) {
            // On désactive plutôt que supprimer si des BC sont liés
            $fournisseur->update(['actif' => false]);
            return response()->json(['message' => 'Fournisseur désactivé (des bons de commande y sont liés).']);
        }

        $fournisseur->delete();
        return response()->json(['message' => 'Fournisseur supprimé.']);
    }

    /**
     * Articles du fournisseur avec dernier prix.
     */
    public function articles(Fournisseur $fournisseur)
    {
        $articles = $fournisseur->articles()
            ->actif()
            ->orderBy('designation')
            ->get()
            ->map(function ($a) use ($fournisseur) {
                $a->dernier_prix_reel = $fournisseur->dernierPrix($a->id);
                return $a;
            });

        return response()->json($articles);
    }
}