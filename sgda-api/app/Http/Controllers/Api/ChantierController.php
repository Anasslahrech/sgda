<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Chantier;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;

class ChantierController extends Controller
{
    /**
     * GET /api/chantiers
     * Liste tous les chantiers (avec filtre optionnel par statut)
     */
    public function index(Request $request): JsonResponse
    {
        $query = Chantier::query();

        if ($request->filled('statut')) {
            $query->where('statut', $request->statut);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nom',  'like', "%{$search}%")
                  ->orWhere('code', 'like', "%{$search}%")
                  ->orWhere('localisation', 'like', "%{$search}%");
            });
        }

        $chantiers = $query->orderBy('created_at', 'desc')->get();

        return response()->json($chantiers);
    }

    /**
     * GET /api/chantiers/actifs
     * Retourne uniquement les chantiers en_cours et suspendu
     * Utilisé dans les formulaires (BC, demandes) pour exclure les terminés
     */
    public function actifs(): JsonResponse
    {
        $chantiers = Chantier::where('statut', 'en_cours')
            ->orderBy('nom')
            ->get(['id', 'nom', 'code', 'statut', 'localisation']);

        return response()->json($chantiers);
    }

    /**
     * POST /api/chantiers
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nom'          => 'required|string|max:255',
            'code'         => 'required|string|max:50|unique:chantiers,code',
            'localisation' => 'nullable|string|max:255',
            'latitude'     => 'nullable|numeric|between:-90,90',
            'longitude'    => 'nullable|numeric|between:-180,180',
            'date_debut'   => 'nullable|date',
            'date_fin'     => 'nullable|date|after_or_equal:date_debut',
            'statut'       => ['nullable', Rule::in(['en_cours', 'termine', 'suspendu'])],
        ], [
            'nom.required'            => 'Le nom du chantier est obligatoire.',
            'code.required'           => 'Le code du chantier est obligatoire.',
            'code.unique'             => 'Ce code est déjà utilisé par un autre chantier.',
            'date_fin.after_or_equal' => 'La date de fin doit être après la date de début.',
        ]);

        $chantier = Chantier::create($data);

        return response()->json($chantier, 201);
    }

    /**
     * GET /api/chantiers/{chantier}
     */
    public function show(Chantier $chantier): JsonResponse
    {
        return response()->json($chantier);
    }

    /**
     * PUT /api/chantiers/{chantier}
     */
    public function update(Request $request, Chantier $chantier): JsonResponse
    {
        $data = $request->validate([
            'nom'          => 'sometimes|required|string|max:255',
            'code'         => ['sometimes', 'required', 'string', 'max:50',
                               Rule::unique('chantiers', 'code')->ignore($chantier->id)],
            'localisation' => 'nullable|string|max:255',
            'latitude'     => 'nullable|numeric|between:-90,90',
            'longitude'    => 'nullable|numeric|between:-180,180',
            'date_debut'   => 'nullable|date',
            'date_fin'     => 'nullable|date|after_or_equal:date_debut',
            'statut'       => ['nullable', Rule::in(['en_cours', 'termine', 'suspendu'])],
        ], [
            'nom.required'            => 'Le nom du chantier est obligatoire.',
            'code.required'           => 'Le code est obligatoire.',
            'code.unique'             => 'Ce code est déjà utilisé par un autre chantier.',
            'date_fin.after_or_equal' => 'La date de fin doit être après la date de début.',
        ]);

        $chantier->update($data);

        return response()->json($chantier);
    }

    /**
     * DELETE /api/chantiers/{chantier}
     */
    public function destroy(Chantier $chantier): JsonResponse
    {
        $chantier->delete();

        return response()->json(['message' => 'Chantier supprimé avec succès.']);
    }
}
