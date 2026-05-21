<?php
// app/Services/AlerteService.php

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
    /**
     * Point d'entrée : exécute toutes les vérifications actives.
     */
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

    // ─────────────────────────────────────────────────────────────
    // CHECK 1 : Factures proches d'échéance ou en retard
    // ─────────────────────────────────────────────────────────────
    private function verifierFacturesEchues(AlerteConfig $config): void
    {
        $seuil = Carbon::today()->addDays($config->seuil_jours);

        // Factures non payées dont l'échéance arrive dans X jours ou est dépassée
        $factures = Facture::where('statut', '!=', Facture::STATUT_PAYEE)
            ->whereNotNull('date_echeance')
            ->where('date_echeance', '<=', $seuil)
            ->with('bonCommande.fournisseurRelation')
            ->get();

        foreach ($factures as $facture) {
            $jours     = Carbon::today()->diffInDays($facture->date_echeance, false);
            $fournisseur = $facture->bonCommande?->fournisseurRelation?->nom
                        ?? $facture->fournisseur;

            [$titre, $message, $couleur] = $jours < 0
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
                    'orange',
                ];

            // Clé unique pour éviter les doublons sur le même jour
            $cleDedup = "facture_echeance_{$facture->id}_" . Carbon::today()->format('Y-m-d');

            $this->envoyer(
                config : $config,
                titre  : $titre,
                message: $message,
                couleur: $couleur,
                lien   : '/comptable/factures/' . $facture->id,
                dedup  : $cleDedup,
            );
        }

        Log::info("[AlerteService] Factures vérifiées : {$factures->count()} trouvée(s).");
    }

    // ─────────────────────────────────────────────────────────────
    // CHECK 2 : Bons de commande non livrés à date prévue
    // ─────────────────────────────────────────────────────────────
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
                message: "Le bon de commande {$bc->reference} ({$bc->montant_ttc} MAD TTC) "
                       . "était attendu le {$bc->date_livraison_prevue->format('d/m/Y')}. "
                       . "Retard : {$joursRetard} jour(s). Chantier : {$bc->chantier}.",
                couleur: 'orange',
                lien   : '/bons-commande/' . $bc->id,
                dedup  : "livraison_retard_{$bc->id}_" . Carbon::today()->format('Y-m-d'),
            );
        }

        Log::info("[AlerteService] Livraisons vérifiées : {$bcs->count()} en retard.");
    }

    // ─────────────────────────────────────────────────────────────
    // CHECK 3 : Fournisseur dépasse son délai habituel
    // ─────────────────────────────────────────────────────────────
    private function verifierDelaisFournisseurs(AlerteConfig $config): void
    {
        // BL non réceptionnés dont la date de livraison prévue est dépassée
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
            $fournisseur = $bl->bonCommande->fournisseurRelation;
            $joursAttente = Carbon::parse($bl->created_at)->diffInDays(Carbon::today());

            $this->envoyer(
                config : $config,
                titre  : "Délai fournisseur dépassé — {$fournisseur->nom}",
                message: "Le bon de livraison {$bl->reference} n'a pas encore été réceptionné. "
                       . "Délai habituel : {$fournisseur->delai_livraison_jours}j. "
                       . "Temps écoulé depuis la commande : {$joursAttente}j.",
                couleur: 'red',
                lien   : '/bons-livraison/' . $bl->id,
                dedup  : "fournisseur_delai_{$bl->id}_" . Carbon::today()->format('Y-m-d'),
            );
        }

        Log::info("[AlerteService] Délais fournisseurs vérifiés : {$bls->count()} dépassement(s).");
    }

    // ─────────────────────────────────────────────────────────────
    // Envoi (notification in-app + email) avec déduplication
    // ─────────────────────────────────────────────────────────────
    private function envoyer(
        AlerteConfig $config,
        string $titre,
        string $message,
        string $couleur,
        string $lien,
        string $dedup,
    ): void {
        // Récupérer les utilisateurs concernés par leurs rôles
        $destinataires = User::whereHas('roles', function ($q) use ($config) {
            $q->whereIn('name', $config->roles_destinataires);
        })
        ->where('is_active', true)
        ->get();

        foreach ($destinataires as $user) {
            // ── Notification in-app ──────────────────────────────
            if ($config->notification_actif) {
                // Évite d'envoyer la même alerte deux fois le même jour
                $dejaEnvoyee = Notification::where('user_id', $user->id)
                    ->where('data->dedup', $dedup)
                    ->exists();

                if (!$dejaEnvoyee) {
                    Notification::create([
                        'user_id' => $user->id,
                        'title'   => $titre,
                        'message' => $message,
                        'icon'    => $couleur === 'red' ? 'alert-circle' : 'alert-triangle',
                        'color'   => $couleur === 'red' ? 'red' : 'orange',
                        'link'    => $lien,
                        'data'    => ['dedup' => $dedup, 'type' => 'alerte_auto'],
                        'read'    => false,
                    ]);
                }
            }

            // ── Email ──────────────────────────────────────────
            if ($config->email_actif && $user->email) {
                // Vérifie que l'email n'a pas été envoyé aujourd'hui
                $emailDejaEnvoye = Notification::where('user_id', $user->id)
                    ->where('data->dedup', $dedup . '_email')
                    ->exists();

                if (!$emailDejaEnvoye) {
                    Mail::to($user->email)
                        ->queue(new AlerteEmail($titre, $message, config('app.url') . $lien, $couleur));

                    // Marque l'email comme envoyé (via une notif fantôme)
                    Notification::create([
                        'user_id' => $user->id,
                        'title'   => $titre,
                        'message' => 'Email envoyé',
                        'icon'    => 'mail',
                        'color'   => 'gray',
                        'link'    => $lien,
                        'data'    => ['dedup' => $dedup . '_email', 'type' => 'email_log'],
                        'read'    => true, // invisible dans l'UI
                    ]);
                }
            }
        }
    }
}