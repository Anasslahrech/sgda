<?php
// app/Services/NotificationService.php

namespace App\Services;

use App\Events\NotificationSent;
use App\Models\Notification;
use App\Models\User;

class NotificationService
{
    public static function send(
        int     $userId,
        string  $type,
        string  $title,
        string  $message,
        string  $icon   = '🔔',
        string  $color  = 'blue',
        ?string $link   = null,
        array   $data   = []
    ): void {
        // ✅ 'type' retiré — colonne inexistante dans sgda_notifications
        Notification::create([
            'user_id' => $userId,
            'title'   => $title,
            'message' => $message,
            'icon'    => $icon,
            'color'   => $color,
            'link'    => $link,
            'data'    => $data,
            'read'    => false,
        ]);

        try {
            broadcast(new NotificationSent(
                $userId, $type, $title, $message, $icon, $color, $link, $data
            ))->toOthers();
        } catch (\Throwable $e) {
            // WebSocket optionnel — ne bloque pas l'API
        }
    }

    public static function sendToRole(
        string  $role,
        string  $type,
        string  $title,
        string  $message,
        string  $icon  = '🔔',
        string  $color = 'blue',
        ?string $link  = null
    ): void {
        $users = User::role($role)->get();
        foreach ($users as $user) {
            static::send($user->id, $type, $title, $message, $icon, $color, $link);
        }
    }

    // ────────────────────────────────────────────────────────
    // DEMANDES
    // ────────────────────────────────────────────────────────

    public static function demandeValidee(int $chefId, string $reference): void
    {
        static::send($chefId, 'demande_validee', 'Demande validée ✓',
            "Votre demande {$reference} a été validée.",
            '✅', 'green', '/chef-chantier/demandes');
    }

    public static function demandeRejetee(int $chefId, string $reference, string $motif): void
    {
        static::send($chefId, 'demande_rejetee', 'Demande rejetée',
            "Votre demande {$reference} a été rejetée : {$motif}",
            '❌', 'red', '/chef-chantier/demandes');
    }

    // ────────────────────────────────────────────────────────
    // BON DE COMMANDE
    // ────────────────────────────────────────────────────────

    public static function bonCommandeCreee(string $reference, float $montant): void
    {
        static::sendToRole('magasinier', 'bon_commande_cree',
            'Nouveau bon de commande à valider',
            "Le BC {$reference} (" . number_format($montant, 2) . " MAD) attend votre validation.",
            '📦', 'amber', '/magasinier/bons-commande');
    }

    public static function bonCommandeValide(string $reference, float $montant): void
    {
        static::sendToRole('comptable', 'bon_commande_valide',
            'Bon de commande validé — paiement requis',
            "Le BC {$reference} (" . number_format($montant, 2) . " MAD) est prêt pour le paiement.",
            '✅', 'green', '/comptable/cheques');
    }

    public static function bonCommandeValideMagasinier(int $chefId, string $reference): void
    {
        static::send($chefId, 'bc_valide_magasinier', 'Bon de commande validé ✓',
            "Votre BC {$reference} a été validé par le magasinier. Le comptable va procéder au paiement.",
            '✅', 'green', '/chef-chantier/bons-commande');
    }

    public static function bonCommandeRejete(int $chefId, string $reference, string $motif): void
    {
        static::send($chefId, 'bc_rejete_magasinier', 'Bon de commande rejeté',
            "Votre BC {$reference} a été rejeté : {$motif}",
            '❌', 'red', '/chef-chantier/bons-commande');
    }

    public static function chequeEmis(int $chefId, string $bcReference, string $numeroCheque, float $montant): void
    {
        static::send($chefId, 'cheque_emis', 'Chèque émis 💳',
            "Un chèque ({$numeroCheque}) de " . number_format($montant, 2) . " MAD a été émis pour le BC {$bcReference}. Facture et BL générés automatiquement.",
            '💳', 'blue', '/chef-chantier/livraisons');
    }

    // ────────────────────────────────────────────────────────
    // PAIEMENTS
    // ────────────────────────────────────────────────────────

    public static function paiementSoumis(float $montant, string $type): void
    {
        static::sendToRole('chef_chantier', 'paiement_soumis',
            'Paiement en attente',
            "Un paiement de " . number_format($montant, 2) . " MAD ({$type}) attend votre approbation.",
            '💰', 'amber', '/chef-chantier/paiements');
    }

    public static function paiementApprouve(int $userId, float $montant): void
    {
        static::send($userId, 'paiement_approuve', 'Paiement approuvé ✓',
            "Votre paiement de " . number_format($montant, 2) . " MAD a été approuvé.",
            '✅', 'green');
    }

    // ────────────────────────────────────────────────────────
    // BL & FACTURES
    // ────────────────────────────────────────────────────────

    public static function bonLivraisonDebloque(string $reference): void
    {
        static::sendToRole('magasinier', 'bl_debloque',
            'Bon de livraison débloqué',
            "Le BL {$reference} est débloqué. Vous pouvez réceptionner la marchandise.",
            '🔓', 'amber', '/magasinier/reception');
    }

    public static function factureGeneree(string $numero, float $montant): void
    {
        static::sendToRole('comptable', 'facture_generee',
            'Nouvelle facture',
            "Facture {$numero} de " . number_format($montant, 2) . " MAD générée.",
            '🧾', 'red', '/comptable/factures');
    }
}