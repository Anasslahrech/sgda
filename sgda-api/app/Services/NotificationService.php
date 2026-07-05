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
            'title'   => $title,
            'message' => $message,
            'icon'    => $icon,
            'color'   => $color,
            'link'    => $link,
            'data'    => $data,
            'read'    => false,
        ]);

        try {
            $user = User::find($userId);
            if ($user?->expo_push_token) {
                \Illuminate\Support\Facades\Http::withoutVerifying()
                    ->post('https://exp.host/--/api/v2/push/send', [
                        'to'    => $user->expo_push_token,
                        'title' => $title,
                        'body'  => $message,
                        'sound' => 'default',
                    ]);
            }
        } catch (\Throwable $e) {}

        try {
            broadcast(new NotificationSent(
                $userId, $type, $title, $message, $icon, $color, $link, $data
            ))->toOthers();
        } catch (\Throwable $e) {}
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

    /**
     * Retourne le lien "bons de commande" adapté au rôle réel de l'utilisateur.
     * Évite les 403 quand le destinataire n'est pas celui attendu par défaut.
     */
    private static function lienBonsCommandeSelonRole(int $userId): string
    {
        $user = User::find($userId);
        if ($user?->hasRole('magasinier')) return '/magasinier/bons-commande';
        if ($user?->hasRole('comptable'))  return '/comptable/bons-commande';
        return '/chef-chantier/bons-commande';
    }

    // ── DEMANDES ──────────────────────────────────────────────────────────────

    public static function demandeValidee(int $chefId, string $reference): void
    {
        static::send(
            $chefId,
            'demande_validee',
            'Demande validée ✔',
            "Votre demande {$reference} a été validée.",
            '✅', 'green', '/chef-chantier/demandes'
        );
    }

    public static function demandeRejetee(int $chefId, string $reference, string $motif): void
    {
        static::send(
            $chefId,
            'demande_rejetee',
            'Demande rejetée',
            "Votre demande {$reference} a été rejetée : {$motif}",
            '❌', 'red', '/chef-chantier/demandes'
        );
    }

    // ── BONS DE COMMANDE ──────────────────────────────────────────────────────

    public static function bonCommandeCreee(string $reference, float $montant): void
    {
        static::sendToRole(
            'magasinier',
            'bc_cree',
            'Nouveau bon de commande 📦',
            "Le BC {$reference} (" . number_format($montant, 2) . " MAD) attend votre validation.",
            '📦', 'amber', '/magasinier/bons-commande'
        );
    }

    public static function bonCommandePretPourPaiement(string $reference, float $montant): void
    {
        static::sendToRole(
            'comptable',
            'bc_pret',
            'Bon de commande à payer 💰',
            "Le BC {$reference} (" . number_format($montant, 2, ',', ' ') . " MAD) est validé et prêt pour paiement.",
            '💰', 'blue', '/comptable/bons-commande'
        );
    }

    public static function bonCommandeValide(int $chefId, string $reference): void
    {
        static::send(
            $chefId,
            'bc_valide',
            'Bon de commande validé ✔',
            "Le BC {$reference} a été validé.",
            '✅', 'green', static::lienBonsCommandeSelonRole($chefId)
        );
    }

    public static function bonCommandeRejete(int $chefId, string $reference, string $motif): void
    {
        static::send(
            $chefId,
            'bc_rejete',
            'Bon de commande rejeté',
            "Le BC {$reference} a été rejeté : {$motif}",
            '❌', 'red', static::lienBonsCommandeSelonRole($chefId)
        );
    }

    // ── BONS DE LIVRAISON ─────────────────────────────────────────────────────

    public static function bonLivraisonDebloquee(int $livreurId, string $reference): void
    {
        static::send(
            $livreurId,
            'bl_debloque',
            'Livraison débloquée 🚚',
            "Le bon de livraison {$reference} est prêt à être livré.",
            '🚚', 'amber', '/tracking'
        );
    }

    // ── CHÈQUES ───────────────────────────────────────────────────────────────

    public static function chequeEmis(int $userId, string $bcRef, string $numeroCheque, float $montant): void
    {
        static::send(
            $userId,
            'cheque_emis',
            'Chèque émis 💳',
            "Le chèque {$numeroCheque} de " . number_format($montant, 2, ',', ' ') . " MAD a été émis pour le BC {$bcRef}.",
            '💳', 'blue', static::lienBonsCommandeSelonRole($userId)
        );
    }

    // ── ALERTES FOURNISSEURS ──────────────────────────────────────────────────

    public static function alerteFournisseurRetard(
        string $fournisseur,
        string $referenceBL,
        int    $joursDepasse,
        int    $delaiHabituel,
        bool   $emailActif = false
    ): void {
        static::sendToRole(
            'admin',
            'alerte_fournisseur',
            'Retard fournisseur ⚠️',
            "Le fournisseur {$fournisseur} dépasse de {$joursDepasse}j son délai habituel ({$delaiHabituel}j) pour le BL {$referenceBL}.",
            '⚠️', 'red', '/admin/fournisseurs'
        );

        if ($emailActif) {
            $users = User::role('admin')->get();
            foreach ($users as $user) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->queue(new \App\Mail\AlerteFournisseurEmail(
                        $fournisseur, $referenceBL, $joursDepasse, $delaiHabituel
                    ));
            }
        }
    }
}