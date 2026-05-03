<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Facture;
use App\Models\Cheque;
use App\Models\Paiement;
use App\Models\BonLivraison;
use App\Models\DemandeAchat;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $role = $user->getRoleNames()->first();

        try {
            return match ($role) {
                'admin'       => $this->adminStats(),
                'acheteur'    => $this->acheteurStats($user),
                'responsable' => $this->responsableStats(),
                'magasinier'  => $this->magasinierStats(),
                'comptable'   => $this->comptableStats(),
                default       => response()->json(['message' => 'Rôle non reconnu'], 403),
            };
        } catch (\Exception $e) {
            \Log::error('Dashboard error: ' . $e->getMessage());
            return response()->json([
                'error' => $e->getMessage(),
                'file'  => $e->getFile(),
                'line'  => $e->getLine(),
            ], 500);
        }
    }

    private function safeCount($table)
    {
        try { return DB::table($table)->count(); }
        catch (\Exception $e) { return 0; }
    }

    private function adminStats()
    {
        return response()->json([
            'total_demandes'      => $this->safeCount('demandes_achat'),
            'total_bons'          => $this->safeCount('bons_commande'),
            'total_factures'      => $this->safeCount('factures'),
            'total_users'         => $this->safeCount('users'),
            // ✅ montant_ttc au lieu de montant_total
            'montant_total'       => DB::table('bons_commande')->sum('montant_ttc') ?? 0,
            'demandes_en_attente' => DB::table('demandes_achat')->where('statut', 'soumis')->count(),
            'factures_impayees'   => DB::table('factures')->where('statut', 'en_attente')->count(),
            'recent_demandes'     => DB::table('demandes_achat')
                                        ->join('users', 'users.id', '=', 'demandes_achat.user_id')
                                        ->select('demandes_achat.*', 'users.name as demandeur_name')
                                        ->orderByDesc('demandes_achat.created_at')
                                        ->limit(5)
                                        ->get(),
        ]);
    }

    private function acheteurStats($user)
    {
        return response()->json([
            'mes_demandes'        => DB::table('demandes_achat')->where('user_id', $user->id)->count(),
            'demandes_validees'   => DB::table('demandes_achat')->where('user_id', $user->id)->where('statut', 'valide')->count(),
            'demandes_en_attente' => DB::table('demandes_achat')->where('user_id', $user->id)->where('statut', 'soumis')->count(),
            'bons_commande'       => DB::table('bons_commande')->where('user_id', $user->id)->count(),
            'recent_demandes'     => DB::table('demandes_achat')
                                        ->where('user_id', $user->id)
                                        ->orderByDesc('created_at')
                                        ->limit(5)
                                        ->get(),
        ]);
    }

    private function responsableStats()
    {
        return response()->json([
            'a_valider'             => DB::table('demandes_achat')->where('statut', 'soumis')->count(),
            'validees'              => DB::table('demandes_achat')->where('statut', 'valide')->count(),
            'rejetees'              => DB::table('demandes_achat')->where('statut', 'rejete')->count(),
            'paiements_a_approuver' => DB::table('paiements')->where('statut', 'en_attente')->count(),
            'bls_a_debloquer'       => DB::table('bons_livraison')->where('statut', 'bloque')->count(),
            'recent_demandes'       => DB::table('demandes_achat')
                                          ->where('statut', 'soumis')
                                          ->orderByDesc('created_at')
                                          ->limit(5)
                                          ->get(),
        ]);
    }

    private function magasinierStats()
    {
        return response()->json([
            'bls_bloques'   => DB::table('bons_livraison')->where('statut', 'bloque')->count(),
            'bls_debloques' => DB::table('bons_livraison')->where('statut', 'debloque')->count(),
            'bls_recus'     => DB::table('bons_livraison')->where('statut', 'recu')->count(),
            'recent_bls'    => DB::table('bons_livraison')
                                    ->orderByDesc('created_at')
                                    ->limit(5)
                                    ->get(),
        ]);
    }

    public function comptableStats()
    {
        return response()->json(['data' => [
            'factures_total'      => DB::table('factures')->count(),
            'factures_payees'     => DB::table('factures')->where('statut', 'payee')->count(),
            'factures_impayees'   => DB::table('factures')->where('statut', 'en_attente')->count(),
            'cheques_attente'     => DB::table('cheques')->where('statut', 'en_attente')->count(),
            'montant_a_encaisser' => DB::table('cheques')->where('statut', 'en_attente')->sum('montant') ?? 0,
            'paiements_valides'   => DB::table('paiements')->where('statut', 'approuve')->count(),
        ]]);
    }
}