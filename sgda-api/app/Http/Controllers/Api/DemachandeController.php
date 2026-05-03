<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DemachandeAchat;
use App\Services\NotificationService;
use Illuminate\Http\Request;

class DemachandeController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = DemachandeAchat::with('demandeur', 'validateur');

        if ($user->hasRole('acheteur')) {
            $query->where('user_id', $user->id);
        }

        if ($request->statut) {
            $query->where('statut', $request->statut);
        }

        return response()->json($query->latest()->paginate(15));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'objet'          => 'required|string|max:255',
            'description'    => 'nullable|string',
            'montant_estime' => 'required|numeric|min:0',
        ]);

        $demande = DemachandeAchat::create([
            ...$validated,
            'user_id'   => $request->user()->id,
            'reference' => DemachandeAchat::genererReference(),
            'statut'    => 'brouillon',
        ]);

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties([
                'ip'        => $request->ip(),
                'reference' => $demande->reference,
                'montant'   => $demande->montant_estime,
            ])
            ->log("Demande {$demande->reference} créée");

        NotificationService::demandeCreee($demande->reference, $demande->montant_estime);

        return response()->json([
            'message' => 'Demande créée.',
            'demande' => $demande,
        ], 201);
    }

    public function show(DemachandeAchat $demande)
    {
        return response()->json($demande->load('demandeur', 'validateur', 'bonsCommande'));
    }

    public function update(Request $request, DemachandeAchat $demande)
    {
        if (!in_array($demande->statut, ['brouillon'])) {
            return response()->json([
                'message' => 'Impossible de modifier une demande déjà soumise.',
            ], 422);
        }

        $validated = $request->validate([
            'objet'          => 'sometimes|string|max:255',
            'description'    => 'nullable|string',
            'montant_estime' => 'sometimes|numeric|min:0',
            'statut'         => 'sometimes|in:brouillon,soumis',
        ]);

        $demande->update($validated);

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties([
                'ip'        => $request->ip(),
                'reference' => $demande->reference,
                'changes'   => $validated,
            ])
            ->log("Demande {$demande->reference} mise à jour");

        return response()->json([
            'message' => 'Demande mise à jour.',
            'demande' => $demande,
        ]);
    }

    public function destroy(DemachandeAchat $demande)
    {
        if ($demande->statut !== 'brouillon') {
            return response()->json([
                'message' => 'Seules les demandes en brouillon peuvent être supprimées.',
            ], 403);
        }

        activity('demandes')
            ->performedOn($demande)
            ->causedBy(request()->user())
            ->withProperties([
                'ip'        => request()->ip(),
                'reference' => $demande->reference,
            ])
            ->log("Demande {$demande->reference} supprimée");

        $demande->delete();

        return response()->json(['message' => 'Demande supprimée.']);
    }

    public function aValider()
    {
        $demandes = DemachandeAchat::with('demandeur')
            ->where('statut', 'soumis')
            ->latest()
            ->paginate(15);

        return response()->json($demandes);
    }

    public function valider(Request $request, DemachandeAchat $demande)
    {
        if ($demande->statut !== 'soumis') {
            return response()->json([
                'message' => 'Cette demande n\'est pas en attente de validation.',
            ], 422);
        }

        $demande->update([
            'statut'          => 'valide',
            'valide_par'      => $request->user()->id,
            'date_validation' => now(),
            'motif_rejet'     => null,
        ]);

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties([
                'ip'        => $request->ip(),
                'reference' => $demande->reference,
                'statut'    => 'valide',
            ])
            ->log("Demande {$demande->reference} validée");

        NotificationService::demandeValidee($demande->user_id, $demande->reference);

        return response()->json([
            'message' => 'Demande validée avec succès.',
            'demande' => $demande,
        ]);
    }

    public function rejeter(Request $request, DemachandeAchat $demande)
    {
        $request->validate([
            'motif_rejet' => 'required|string|min:5',
        ]);

        if ($demande->statut !== 'soumis') {
            return response()->json([
                'message' => 'Cette demande n\'est pas en attente de validation.',
            ], 422);
        }

        $demande->update([
            'statut'          => 'rejete',
            'valide_par'      => $request->user()->id,
            'date_validation' => now(),
            'motif_rejet'     => $request->motif_rejet,
        ]);

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties([
                'ip'        => $request->ip(),
                'reference' => $demande->reference,
                'statut'    => 'rejete',
                'motif'     => $request->motif_rejet,
            ])
            ->log("Demande {$demande->reference} rejetée : {$request->motif_rejet}");

        NotificationService::demandeRejetee(
            $demande->user_id,
            $demande->reference,
            $request->motif_rejet
        );

        return response()->json([
            'message' => 'Demande rejetée.',
            'demande' => $demande,
        ]);
    }
}