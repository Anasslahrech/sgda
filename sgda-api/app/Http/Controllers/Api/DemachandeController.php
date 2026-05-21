<?php

// app/Http/Controllers/Api/DemachandeController.php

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
        $query = DemachandeAchat::with('demandeur', 'validateur', 'bonsCommande');

        if ($user->hasRole('chef_chantier')) {
            $query->where('user_id', $user->id);
        }

        if ($request->statut) {
            $query->where('statut', $request->statut);
        }

        return response()->json($query->latest()->paginate(15));
    }

    /**
     * Création d'une demande en brouillon.
     * Protégée par transaction pour éviter tout doublon (SQLSTATE 23000).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'objet'          => 'required|string|max:255',
            'description'    => 'nullable|string',
            'montant_estime' => 'required|numeric|min:0',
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
            'objet'          => 'sometimes|string|max:255',
            'description'    => 'nullable|string',
            'montant_estime' => 'sometimes|numeric|min:0',
        ]);

        $demande->update($validated);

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
            DemachandeAchat::with('demandeur')
                ->where('statut', 'soumis')
                ->latest()
                ->paginate(15)
        );
    }

    /**
     * Soumettre → crée automatiquement le BC → envoyé au magasinier.
     *
     * Double protection contre les doublons :
     *  1. lockForUpdate() sur la demande dans la transaction
     *  2. lockForUpdate() dans BonCommande::genererReference()
     */
    public function soumettre(Request $request, DemachandeAchat $demande)
    {
        if ($demande->statut !== 'brouillon') {
            return response()->json(['message' => 'Seules les demandes en brouillon peuvent être soumises.'], 422);
        }

        $request->validate([
            'fournisseur'            => 'required|string|max:255',
            'tva'                    => 'nullable|numeric|min:0|max:100',
            'date_livraison_prevue'  => 'nullable|date',
            'notes'                  => 'nullable|string',
            'chantier'               => 'nullable|string',
            'lignes'                 => 'nullable|array',
            'lignes.*.designation'   => 'required_with:lignes|string',
            'lignes.*.unite'         => 'nullable|string',
            'lignes.*.quantite'      => 'required_with:lignes|numeric|min:0',
            'lignes.*.prix_unitaire' => 'nullable|numeric|min:0',
        ]);

        $tva = $request->tva ?? 20;

        $lignes = $request->lignes ?? [
            [
                'designation'   => $demande->objet,
                'unite'         => 'U',
                'quantite'      => 1,
                'prix_unitaire' => $demande->montant_estime,
                'montant_ttc'   => round($demande->montant_estime * (1 + $tva / 100), 2),
            ],
        ];

        $montantHt = count($request->lignes ?? []) > 0
            ? collect($lignes)->sum(fn($l) => ($l['quantite'] ?? 0) * ($l['prix_unitaire'] ?? 0))
            : $demande->montant_estime;

        // Transaction atomique : si le BC échoue, la demande reste en brouillon
        [$demande, $bc] = DB::transaction(function () use ($demande, $request, $tva, $lignes, $montantHt) {
            // Re-lire la demande avec un verrou pour éviter la double soumission
            $demande = DemachandeAchat::lockForUpdate()->find($demande->id);

            if ($demande->statut !== 'brouillon') {
                abort(422, 'Cette demande a déjà été soumise.');
            }

            $demande->update(['statut' => 'soumis']);

            $bc = BonCommande::create([
                'demande_id'            => $demande->id,
                'user_id'               => $request->user()->id,
                'reference'             => BonCommande::genererReference(),
                'client_nom'            => config('app.company_name', 'FTPR-SARL'),
                'client_adresse'        => config('app.company_address', ''),
                'date_bc'               => now()->toDateString(),
                'fournisseur'           => $request->fournisseur,
                'montant_ht'            => $montantHt,
                'tva'                   => $tva,
                'montant_ttc'           => round($montantHt * (1 + $tva / 100), 2),
                'statut'                => 'en_attente',
                'date_livraison_prevue' => $request->date_livraison_prevue,
                'chantier'              => $request->chantier,
                'notes'                 => $request->notes,
                'lignes'                => $lignes,
            ]);

            return [$demande, $bc];
        });

        activity('demandes')
            ->performedOn($demande)
            ->causedBy($request->user())
            ->withProperties([
                'ip'        => $request->ip(),
                'reference' => $demande->reference,
                'bc'        => $bc->reference,
            ])
            ->log("Demande {$demande->reference} soumise → BC {$bc->reference} créé auto");

        NotificationService::bonCommandeCreee($bc->reference, $bc->montant_ttc);

        return response()->json([
            'message'      => 'Demande soumise. Bon de commande créé automatiquement et envoyé au magasinier.',
            'data'         => $demande,
            'bon_commande' => $bc,
        ]);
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

        NotificationService::demandeRejetee($demande->user_id, $demande->reference, $request->motif_rejet);

        return response()->json(['message' => 'Demande rejetée.', 'data' => $demande]);
    }
}