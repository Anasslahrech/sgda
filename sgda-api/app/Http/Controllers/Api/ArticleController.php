<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Article;
use Illuminate\Http\Request;

class ArticleController extends Controller
{
    public function index(Request $request)
    {
        $query = Article::with('fournisseur:id,nom');

        if ($request->search) {
            $query->where('designation', 'like', '%' . $request->search . '%')
                  ->orWhere('reference_article', 'like', '%' . $request->search . '%');
        }

        if ($request->fournisseur_id) {
            $query->where('fournisseur_id', $request->fournisseur_id);
        }

        if ($request->categorie) {
            $query->where('categorie', $request->categorie);
        }

        if ($request->boolean('actif', true)) {
            $query->actif();
        }

        // Autocomplete : retourne juste les champs utiles au formulaire BC
        if ($request->boolean('autocomplete')) {
            return response()->json(
                $query->orderBy('designation')
                    ->get(['id', 'fournisseur_id', 'designation', 'unite', 'prix_unitaire', 'reference_article'])
            );
        }

        return response()->json($query->orderBy('designation')->paginate(20));
    }

    public function store(Request $request)
    {
        $v = $request->validate([
            'fournisseur_id'     => 'nullable|exists:fournisseurs,id',
            'designation'        => 'required|string|max:500',
            'reference_article'  => 'nullable|string|max:100',
            'unite'              => 'nullable|string|max:20',
            'prix_unitaire'      => 'nullable|numeric|min:0',
            'prix_min'           => 'nullable|numeric|min:0',
            'prix_max'           => 'nullable|numeric|min:0',
            'categorie'          => 'nullable|string|max:100',
            'actif'              => 'boolean',
            'notes'              => 'nullable|string',
        ]);

        $article = Article::create($v);

        return response()->json(['message' => 'Article créé.', 'article' => $article->load('fournisseur:id,nom')], 201);
    }

    public function update(Request $request, Article $article)
    {
        $v = $request->validate([
            'fournisseur_id'     => 'nullable|exists:fournisseurs,id',
            'designation'        => 'sometimes|string|max:500',
            'reference_article'  => 'nullable|string|max:100',
            'unite'              => 'nullable|string|max:20',
            'prix_unitaire'      => 'nullable|numeric|min:0',
            'prix_min'           => 'nullable|numeric|min:0',
            'prix_max'           => 'nullable|numeric|min:0',
            'categorie'          => 'nullable|string|max:100',
            'actif'              => 'boolean',
            'notes'              => 'nullable|string',
        ]);

        $article->update($v);

        return response()->json(['message' => 'Article mis à jour.', 'article' => $article]);
    }

    public function destroy(Article $article)
    {
        $article->update(['actif' => false]);
        return response()->json(['message' => 'Article désactivé.']);
    }

    /**
     * Historique des prix de cet article (tous fournisseurs).
     */
    public function historiquePrix(Article $article)
    {
        $historique = $article->prixHistorique()
            ->with('fournisseur:id,nom', 'bonCommande:id,reference')
            ->orderByDesc('date_prix')
            ->limit(50)
            ->get();

        return response()->json($historique);
    }
}