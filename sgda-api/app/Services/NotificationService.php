<?php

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
        Notification::create([
            'user_id' => $userId,
            'type'    => $type,
            'title'   => $title,
            'message' => $message,
            'icon'    => $icon,
            'color'   => $color,
            'link'    => $link,
            'data'    => $data,
            'read'    => false,
        ]);

        broadcast(new NotificationSent(
            $userId, $type, $title, $message, $icon, $color, $link, $data
        ))->toOthers();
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

    // ── Types de notifications SGDA ───────────────────────────

    public static function demandeCreee(string $reference, float $montant): void
    {
        static::sendToRole('responsable',
            'demande_creee',
            'Nouvelle demande d\'achat',
            "La demande {$reference} de " . number_format($montant, 2) . " MAD attend votre validation.",
            '📋', 'blue',
            '/responsable/validation'
        );
    }

    public static function demandeValidee(int $acheteurId, string $reference): void
    {
        static::send($acheteurId,
            'demande_validee',
            'Demande validée ✓',
            "Votre demande {$reference} a été validée. Vous pouvez créer un bon de commande.",
            '✅', 'green',
            '/acheteur/bons-commande'
        );
    }

    public static function demandeRejetee(int $acheteurId, string $reference, string $motif): void
    {
        static::send($acheteurId,
            'demande_rejetee',
            'Demande rejetée',
            "Votre demande {$reference} a été rejetée : {$motif}",
            '❌', 'red',
            '/acheteur/demandes'
        );
    }

    public static function bonCommandeCreee(int $responsableId, string $reference, string $fournisseur): void
    {
        static::send($responsableId,
            'bon_commande_cree',
            'Nouveau bon de commande',
            "Bon de commande {$reference} créé pour {$fournisseur}.",
            '📦', 'blue',
            '/responsable/validation'
        );
    }

    public static function paiementSoumis(float $montant, string $type): void
    {
        static::sendToRole('responsable',
            'paiement_soumis',
            'Paiement en attente d\'approbation',
            "Un paiement de " . number_format($montant, 2) . " MAD ({$type}) attend votre approbation.",
            '💰', 'amber',
            '/responsable/paiements'
        );
    }

    public static function paiementApprouve(int $acheteurId, float $montant): void
    {
        static::send($acheteurId,
            'paiement_approuve',
            'Paiement approuvé ✓',
            "Votre paiement de " . number_format($montant, 2) . " MAD a été approuvé.",
            '✅', 'green',
            '/acheteur/paiements'
        );
    }

    public static function bonLivraisonGenere(string $reference): void
    {
        static::sendToRole('magasinier',
            'bl_genere',
            'Nouveau bon de livraison',
            "Le bon de livraison {$reference} est disponible.",
            '📬', 'blue',
            '/magasinier/reception'
        );
    }

    public static function bonLivraisonDebloque(string $reference): void
    {
        static::sendToRole('magasinier',
            'bl_debloque',
            'Bon de livraison débloqué',
            "Le bon de livraison {$reference} est débloqué. Vous pouvez réceptionner la marchandise.",
            '🔓', 'amber',
            '/magasinier/reception'
        );
    }

    public static function factureGeneree(string $numero, float $montant): void
    {
        static::sendToRole('comptable',
            'facture_generee',
            'Nouvelle facture',
            "Facture {$numero} de " . number_format($montant, 2) . " MAD générée.",
            '🧾', 'red',
            '/comptable/factures'
        );
    }
}