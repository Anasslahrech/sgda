<?php

namespace App\Services;

use App\Mail\AlerteEmail;
use App\Models\AlerteConfig;
use App\Models\BonCommande;
use App\Models\BonLivraison;
use App\Models\Facture;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class AlerteService
{
    public function verifierTout(): void
    {
        $configs = AlerteConfig::where('actif', true)->get()->keyBy('type');

        if ($config = $configs->get('facture_echeance')) {
            $this->verifierFacturesEchues($config);
        }
        if ($config = $configs->get('livraison_retard')) {
            $this->verifierLivraisonsEnRetard($config);
        }
        if ($config = $configs->get('fournisseur_delai')) {
            $this->verifierDelaisFournisseurs($config);
        }
    }

    // ── CHECK 1 : Factures proches d'échéance ou en retard ───────────────────
    private function verifierFacturesEchues(AlerteConfig $config): void
    {
        $seuil = Carbon::today()->addDays($config->seuil_jours);

        $factures = Facture::where('statut', '!=', Facture::STATUT_PAYEE)
            ->whereNotNull('date_echeance')
            ->where('date_echeance', '<=', $seuil)
            ->with('bonCommande.fournisseurRelation')
            ->get();

        foreach ($factures as $facture) {
            $jours       = Carbon::today()->diffInDays($facture->date_echeance, false);
            $fournisseur = $facture->bonCommande?->fournisseurRelation?->nom
                         ?? $facture->fournisseur;

            [$titre, $corps, $couleur] = $jours < 0
                ? [
                    "Facture en retard — {$fournisseur}",
                    "La facture {$facture->numero_facture} ({$facture->montant_ttc} MAD TTC) "
                        . "est échue depuis " . abs($jours) . " jour(s). Règlement requis.",
                    'red',
                ]
                : [
                    "Facture échéance dans {$jours}j — {$fournisseur}",
                    "La facture {$facture->numero_facture} ({$facture->montant_ttc} MAD TTC) "
                        . "arrive à échéance le {$facture->date_echeance->format('d/m/Y')}.",
                    'amber',
                ];

            $this->envoyer(
                config : $config,
                titre  : $titre,
                corps  : $corps,
                couleur: $couleur,
                lien   : '/comptable/factures/' . $facture->id,
                dedup  : "facture_echeance_{$facture->id}_" . Carbon::today()->format('Y-m-d'),
            );
        }

        Log::info("[AlerteService] Factures vérifiées : {$factures->count()} trouvée(s).");
    }

    // ── CHECK 2 : Bons de commande non livrés à date prévue ──────────────────
    private function verifierLivraisonsEnRetard(AlerteConfig $config): void
    {
        $limite = Carbon::today()->subDays($config->seuil_jours);

        $bcs = BonCommande::whereNotIn('statut', [
                BonCommande::STATUT_LIVRE,
                BonCommande::STATUT_REGLE,
                BonCommande::STATUT_ANNULE,
            ])
            ->whereNotNull('date_livraison_prevue')
            ->where('date_livraison_prevue', '<', $limite)
            ->with('fournisseurRelation')
            ->get();

        foreach ($bcs as $bc) {
            $joursRetard = Carbon::today()->diffInDays($bc->date_livraison_prevue);
            $fournisseur = $bc->fournisseurRelation?->nom ?? $bc->fournisseur;

            $this->envoyer(
                config : $config,
                titre  : "Livraison en retard — {$fournisseur}",
                corps  : "Le bon de commande {$bc->reference} ({$bc->montant_ttc} MAD TTC) "
                       . "était attendu le {$bc->date_livraison_prevue->format('d/m/Y')}. "
                       . "Retard : {$joursRetard} jour(s). Chantier : {$bc->chantier}.",
                couleur: 'amber',
                lien   : '/bons-commande/' . $bc->id,
                dedup  : "livraison_retard_{$bc->id}_" . Carbon::today()->format('Y-m-d'),
            );
        }

        Log::info("[AlerteService] Livraisons vérifiées : {$bcs->count()} en retard.");
    }

    // ── CHECK 3 : Fournisseur dépasse son délai habituel ─────────────────────
    private function verifierDelaisFournisseurs(AlerteConfig $config): void
    {
        $bls = BonLivraison::where('statut', '!=', 'recu')
            ->whereNotNull('date_livraison')
            ->with(['bonCommande.fournisseurRelation'])
            ->get()
            ->filter(function (BonLivraison $bl) use ($config) {
                $fournisseur = $bl->bonCommande?->fournisseurRelation;
                if (!$fournisseur) return false;

                $delaiMax = Carbon::parse($bl->created_at)
                    ->addDays($fournisseur->delai_livraison_jours + $config->seuil_jours);

                return Carbon::today()->greaterThan($delaiMax);
            });

        foreach ($bls as $bl) {
            $fournisseur  = $bl->bonCommande->fournisseurRelation;
            $joursAttente = Carbon::parse($bl->created_at)->diffInDays(Carbon::today());

            $this->envoyer(
                config : $config,
                titre  : "Délai fournisseur dépassé — {$fournisseur->nom}",
                corps  : "Le bon de livraison {$bl->reference} n'a pas encore été réceptionné. "
                       . "Délai habituel : {$fournisseur->delai_livraison_jours}j. "
                       . "Temps écoulé depuis la commande : {$joursAttente}j.",
                couleur: 'red',
                lien   : '/bons-livraison/' . $bl->id,
                dedup  : "fournisseur_delai_{$bl->id}_" . Carbon::today()->format('Y-m-d'),
            );
        }

        Log::info("[AlerteService] Délais fournisseurs vérifiés : {$bls->count()} dépassement(s).");
    }

    // ── Envoi (notification in-app + email) avec déduplication ───────────────
    private function envoyer(
        AlerteConfig $config,
        string $titre,
        string $corps,
        string $couleur,
        string $lien,
        string $dedup,
    ): void {
        // ✅ FIX : décoder roles_destinataires si double-encodé en string JSON
        $roles = $config->roles_destinataires;
        if (is_string($roles)) {
            $roles = json_decode($roles, true) ?? [];
        }
        $roles = $roles ?? [];

        if (empty($roles)) {
            Log::warning("[AlerteService] Aucun rôle destinataire pour {$config->type}");
            return;
        }

        $destinataires = User::whereHas('roles', function ($q) use ($roles) {
            $q->whereIn('name', $roles);
        })
        ->where('is_active', true)
        ->get();

        if ($destinataires->isEmpty()) {
            Log::warning("[AlerteService] Aucun destinataire actif trouvé pour roles: " . implode(',', $roles));
            return;
        }

        foreach ($destinataires as $user) {

            // ── Notification in-app ──────────────────────────────────────────
            if ($config->notification_actif) {

                $dejaEnvoyee = Notification::where('user_id', $user->id)
                    ->whereRaw(
                        "JSON_UNQUOTE(JSON_EXTRACT(data, '$.dedup')) = ?",
                        [$dedup]
                    )
                    ->exists();

                if (!$dejaEnvoyee) {
                    Notification::create([
                        'user_id' => $user->id,
                        'title'   => $titre,
                        'message' => $corps,
                        'icon'    => $couleur === 'red' ? '🔴' : '🟠',
                        'color'   => $couleur, // ✅ 'red' ou 'amber' — compatible avec le frontend
                        'link'    => $lien,
                        'data'    => ['dedup' => $dedup, 'type' => 'alerte_auto'],
                        'read'    => false,
                    ]);
                }
            }

            // ── Email ────────────────────────────────────────────────────────
            if ($config->email_actif && $user->email) {

                $emailDejaEnvoye = Notification::where('user_id', $user->id)
                    ->whereRaw(
                        "JSON_UNQUOTE(JSON_EXTRACT(data, '$.dedup')) = ?",
                        [$dedup . '_email']
                    )
                    ->exists();

                if (!$emailDejaEnvoye) {
                    try {
                        Mail::to($user->email)->queue(
    new AlerteEmail($titre, $corps, config('app.url') . $lien, $couleur)
);
                        Notification::create([
                            'user_id' => $user->id,
                            'title'   => $titre,
                            'message' => 'Email envoyé',
                            'icon'    => 'mail',
                            'color'   => 'gray',
                            'link'    => $lien,
                            'data'    => ['dedup' => $dedup . '_email', 'type' => 'email_log'],
                            'read'    => true,
                        ]);
                    } catch (\Throwable $e) {
                        Log::error("[AlerteService] Email échoué pour {$user->email}: " . $e->getMessage());
                    }
                }
            }
        }
    }
}