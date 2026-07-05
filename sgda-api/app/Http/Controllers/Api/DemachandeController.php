<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DemachandeAchat;
use App\Models\BonCommande;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DemachandeController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = DemachandeAchat::with('demandeur', 'validateur', 'bonsCommande', 'chantier');

        if ($user->hasRole('chef_chantier')) {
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
            'objet'       => 'required|string|max:255',
            'description' => 'nullable|string',
            'chantier_id' => 'nullable|exists:chantiers,id',
            'lignes'      => 'nullable|array',
            'lignes.*.designation' => 'required_with:lignes|string',
            'lignes.*.unite'       => 'nullable|string',
            'lignes.*.quantite'    => 'required_with:lignes|numeric|min:0',
        ]);

        $demande = DB::transaction(function () use ($validated, $request) {
            return DemachandeAchat::create([
                ...$validated,
                'user_id'   => $request->user()->id,
                'reference' => DemachandeAchat::genererReference(),
                'statut'    => 'brouillon',
            ]);
        });

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties(['ip' => $request->ip(), 'reference' => $demande->reference])
            ->log("Demande {$demande->reference} créée");

        return response()->json([
            'message' => 'Demande créée.',
            'data'    => $demande->load('demandeur'),
        ], 201);
    }

    public function show(DemachandeAchat $demande)
    {
        return response()->json($demande->load('demandeur', 'validateur', 'bonsCommande'));
    }

    public function update(Request $request, DemachandeAchat $demande)
    {
        if ($demande->statut !== 'brouillon') {
            return response()->json(['message' => 'Impossible de modifier une demande déjà soumise.'], 422);
        }

        $validated = $request->validate([
            'objet'       => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'chantier_id' => 'nullable|exists:chantiers,id',
            'lignes'      => 'nullable|array',
            'lignes.*.designation' => 'required_with:lignes|string',
            'lignes.*.unite'       => 'nullable|string',
            'lignes.*.quantite'    => 'required_with:lignes|numeric|min:0',
        ]);

        $demande->update($validated);

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties(['ip' => $request->ip(), 'reference' => $demande->reference])
            ->log("Demande {$demande->reference} modifiée");

        return response()->json(['message' => 'Demande mise à jour.', 'data' => $demande]);
    }

    public function destroy(DemachandeAchat $demande)
    {
        if ($demande->statut !== 'brouillon') {
            return response()->json(['message' => 'Seules les demandes en brouillon peuvent être supprimées.'], 403);
        }

        activity('demandes')
            ->performedOn($demande)
            ->causedBy(request()->user())
            ->withProperties(['ip' => request()->ip(), 'reference' => $demande->reference])
            ->log("Demande {$demande->reference} supprimée");

        $demande->delete();

        return response()->json(['message' => 'Demande supprimée.']);
    }

    public function aValider()
{
    return response()->json(
        DemachandeAchat::with('demandeur', 'chantier')
            ->where('statut', 'soumis')
            ->latest()
            ->paginate(15)
    );
}

    /**
     * Chef chantier soumet son brouillon → statut soumis uniquement.
     * Aucun BC créé ici. Le magasinier crée le BC via creerBC().
     */
    public function soumettre(Request $request, DemachandeAchat $demande)
    {
        if ($demande->statut !== 'brouillon') {
            return response()->json(['message' => 'Seules les demandes en brouillon peuvent être soumises.'], 422);
        }

        $request->validate([
            'notes'   => 'nullable|string',
            'lignes'  => 'nullable|array',
            'lignes.*.designation' => 'required_with:lignes|string',
            'lignes.*.unite'       => 'nullable|string',
            'lignes.*.quantite'    => 'required_with:lignes|numeric|min:0',
        ]);

        DB::transaction(function () use ($demande, $request) {
            $demande = DemachandeAchat::lockForUpdate()->find($demande->id);

            if ($demande->statut !== 'brouillon') {
                abort(422, 'Cette demande a déjà été soumise.');
            }

            $updateData = ['statut' => 'soumis'];

            if ($request->filled('notes')) {
                $updateData['notes'] = $request->notes;
            }

            if ($request->filled('lignes')) {
                $updateData['lignes'] = $request->lignes;
            }

            $demande->update($updateData);
        });

        $demande->refresh();

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties(['ip' => $request->ip(), 'reference' => $demande->reference])
            ->log("Demande {$demande->reference} soumise au magasinier");

        // Notifier tous les magasiniers
        NotificationService::sendToRole(
            'magasinier',
            'demande_soumise',
            'Nouvelle demande à traiter 📋',
            "La demande {$demande->reference} — « {$demande->objet} » attend votre bon de commande.",
            '📋', 'blue', '/magasinier/demandes'
        );

        return response()->json([
            'message' => 'Demande soumise au magasinier.',
            'data'    => $demande->load('demandeur'),
        ]);
    }

    /**
     * Magasinier crée le BC à partir d'une demande soumise.
     * Route : POST /api/demandes/{demande}/creer-bc
     */
    public function creerBC(Request $request, DemachandeAchat $demande)
    {
        if ($demande->statut !== 'soumis') {
            return response()->json(['message' => 'La demande doit être soumise pour créer un BC.'], 422);
        }

        $request->validate([
            'fournisseur_id'        => 'nullable|exists:fournisseurs,id',
            'fournisseur'           => 'required|string|max:255',
            'tva'                   => 'nullable|numeric|min:0|max:100',
            'date_livraison_prevue' => 'nullable|date',
            'chantier'              => 'nullable|string',
            'chantier_id'           => 'nullable|exists:chantiers,id',
            'notes'                 => 'nullable|string',
            'lignes'                => 'required|array|min:1',
            'lignes.*.designation'  => 'required|string',
            'lignes.*.unite'        => 'nullable|string',
            'lignes.*.quantite'     => 'required|numeric|min:0',
            'lignes.*.prix_unitaire'=> 'required|numeric|min:0',
        ]);

        $tva    = $request->tva ?? 20;
        $lignes = collect($request->lignes)->map(fn($l) => [
            'designation'   => $l['designation'],
            'unite'         => $l['unite'] ?? 'U',
            'quantite'      => (float) $l['quantite'],
            'prix_unitaire' => (float) $l['prix_unitaire'],
            'montant_ht'    => round((float) $l['quantite'] * (float) $l['prix_unitaire'], 2),
            'montant_ttc'   => round((float) $l['quantite'] * (float) $l['prix_unitaire'] * (1 + $tva / 100), 2),
        ])->toArray();

        $montantHt = collect($lignes)->sum('montant_ht');

        $bc = DB::transaction(function () use ($demande, $request, $tva, $lignes, $montantHt) {
            // Marquer la demande comme ayant un BC
            $demande->update(['statut' => 'valide']);

            return BonCommande::create([
                'demande_id'            => $demande->id,
                'user_id'               => $request->user()->id,
                'reference'             => BonCommande::genererReference(),
                'client_nom'            => config('app.company_name', 'FTPR-SARL'),
                'client_adresse'        => config('app.company_address', ''),
                'date_bc'               => now()->toDateString(),
                'fournisseur_id'        => $request->fournisseur_id,
                'fournisseur'           => $request->fournisseur,
                'montant_ht'            => $montantHt,
                'tva'                   => $tva,
                'montant_ttc'           => round($montantHt * (1 + $tva / 100), 2),
                'statut'                => 'en_attente',
                'date_livraison_prevue' => $request->date_livraison_prevue,
                'chantier_id'           => $request->chantier_id,
                'chantier'              => $request->chantier,
                'notes'                 => $request->notes,
                'lignes'                => $lignes,
            ]);
        });

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties(['ip' => $request->ip(), 'reference' => $demande->reference, 'bc' => $bc->reference])
            ->log("BC {$bc->reference} créé par magasinier pour demande {$demande->reference}");

        NotificationService::bonCommandeCreee($bc->reference, $bc->montant_ttc);

        return response()->json([
            'message'      => 'Bon de commande créé.',
            'data'         => $demande->load('demandeur'),
            'bon_commande' => $bc,
        ], 201);
    }

    public function valider(Request $request, DemachandeAchat $demande)
    {
        if ($demande->statut !== 'soumis') {
            return response()->json(['message' => "Cette demande n'est pas en attente de validation."], 422);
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
            ->withProperties(['ip' => $request->ip(), 'reference' => $demande->reference])
            ->log("Demande {$demande->reference} validée");

        NotificationService::demandeValidee($demande->user_id, $demande->reference);

        return response()->json(['message' => 'Demande validée.', 'data' => $demande]);
    }

    public function rejeter(Request $request, DemachandeAchat $demande)
    {
        $request->validate(['motif_rejet' => 'required|string|min:5']);

        if ($demande->statut !== 'soumis') {
            return response()->json(['message' => "Cette demande n'est pas en attente de validation."], 422);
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
            ->withProperties(['ip' => $request->ip(), 'reference' => $demande->reference, 'motif' => $request->motif_rejet])
            ->log("Demande {$demande->reference} rejetée");

        NotificationService::demandeRejetee($demande->user_id, $demande->reference, $request->motif_rejet);

        return response()->json(['message' => 'Demande rejetée.', 'data' => $demande]);
    }
}