<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\DemachandeController;
use App\Http\Controllers\Api\BonCommandeController;
use App\Http\Controllers\Api\BonLivraisonController;
use App\Http\Controllers\Api\BonSortieController;
use App\Http\Controllers\Api\FactureController;
use App\Http\Controllers\Api\ChequeController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ExportController;
use App\Http\Controllers\Api\ImportController;
use App\Http\Controllers\Api\StatsController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\AuditController;
use App\Http\Controllers\Api\ComptableController;
use App\Http\Controllers\Api\PaiementController;
use App\Http\Controllers\Api\FournisseurController;
use App\Http\Controllers\Api\ChantierController;
use App\Http\Controllers\Api\AlerteController; // ✅ AJOUTÉ

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
});

Route::middleware('auth:sanctum')->group(function () {

    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me',      [AuthController::class, 'me']);
    });

    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::get('/export/template/{type}', [ExportController::class, 'template']);
    Route::get('/export/{type}',          [ExportController::class, 'export']);
    Route::post('/import/{type}',         [ImportController::class, 'import']);

    // ── ADMIN ────────────────────────────────────────────────
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::apiResource('users', UserController::class);
        Route::post('users/{user}/assign-role',   [UserController::class, 'assignRole']);
        Route::post('users/{user}/toggle-active', [UserController::class, 'toggleActive']);
        Route::get('roles',                       [UserController::class, 'getRoles']);
        Route::get('permissions',                 [UserController::class, 'getPermissions']);
        Route::get('audit',                       [AuditController::class, 'index']);
        Route::get('audit/export',                [AuditController::class, 'export']);
    });

    // ════════════════════════════════════════════════════════
    // BONS COMMANDE
    // ════════════════════════════════════════════════════════
    Route::get('bons-commande',               [BonCommandeController::class, 'index']);
    Route::get('bons-commande/{bonCommande}', [BonCommandeController::class, 'show']);

    Route::middleware('role:chef_chantier|admin')->group(function () {
        Route::post('bons-commande',                 [BonCommandeController::class, 'store']);
        Route::put('bons-commande/{bonCommande}',    [BonCommandeController::class, 'update']);
        Route::delete('bons-commande/{bonCommande}', [BonCommandeController::class, 'destroy']);
    });

    Route::middleware('role:magasinier|admin')->group(function () {
        Route::post('bons-commande/{bonCommande}/valider', [BonCommandeController::class, 'valider']);
        Route::post('bons-commande/{bonCommande}/rejeter', [BonCommandeController::class, 'rejeter']);
    });

    // ════════════════════════════════════════════════════════
    // BONS LIVRAISON
    // ════════════════════════════════════════════════════════
    Route::get('bons-livraison',                [BonLivraisonController::class, 'index']);
    Route::get('bons-livraison/{bonLivraison}', [BonLivraisonController::class, 'show']);

    Route::middleware('role:chef_chantier|admin')->group(function () {
        Route::post('bons-livraison/{bonLivraison}/debloquer', [BonLivraisonController::class, 'debloquer']);
    });

    Route::middleware('role:magasinier|admin')->group(function () {
        Route::put('bons-livraison/{bonLivraison}',               [BonLivraisonController::class, 'update']);
        Route::post('bons-livraison/{bonLivraison}/receptionner', [BonLivraisonController::class, 'receptionner']);
    });

    // ════════════════════════════════════════════════════════
    // BONS SORTIE
    // ════════════════════════════════════════════════════════
    Route::get('bons-sortie',             [BonSortieController::class, 'index']);
    Route::get('bons-sortie/{bonSortie}', [BonSortieController::class, 'show']);

    // ════════════════════════════════════════════════════════
    // DEMANDES
    // ════════════════════════════════════════════════════════
    Route::middleware('role:chef_chantier|admin')->group(function () {
        Route::apiResource('demandes', DemachandeController::class);
        Route::post('demandes/{demande}/soumettre', [DemachandeController::class, 'soumettre']);
        Route::get('demandes-a-valider',            [DemachandeController::class, 'aValider']);
        Route::post('demandes/{demande}/valider',   [DemachandeController::class, 'valider']);
        Route::post('demandes/{demande}/rejeter',   [DemachandeController::class, 'rejeter']);
    });

    // ════════════════════════════════════════════════════════
    // FOURNISSEURS
    // ════════════════════════════════════════════════════════
    Route::get('fournisseurs',                   [FournisseurController::class, 'index']);
    Route::post('fournisseurs',                  [FournisseurController::class, 'store']);
    Route::get('fournisseurs/{fournisseur}',     [FournisseurController::class, 'show']);
    Route::put('fournisseurs/{fournisseur}',     [FournisseurController::class, 'update']);
    Route::delete('fournisseurs/{fournisseur}',  [FournisseurController::class, 'destroy']);
    Route::get('fournisseurs/{fournisseur}/articles', [FournisseurController::class, 'articles']);

    // ════════════════════════════════════════════════════════
    // CHANTIERS
    // ════════════════════════════════════════════════════════
    Route::apiResource('chantiers', ChantierController::class);

    // ════════════════════════════════════════════════════════
    // PAIEMENTS
    // ════════════════════════════════════════════════════════
    Route::get('paiements',                       [PaiementController::class, 'index']);
    Route::post('paiements',                      [PaiementController::class, 'store']);
    Route::get('paiements/{paiement}',            [PaiementController::class, 'show']);
    Route::delete('paiements/{paiement}',         [PaiementController::class, 'destroy']);
    Route::post('paiements/{paiement}/approuver', [PaiementController::class, 'approuver']);
    Route::post('paiements/{paiement}/rejeter',   [PaiementController::class, 'rejeterPaiement']);

    // ════════════════════════════════════════════════════════
    // COMPTABLE
    // ════════════════════════════════════════════════════════
    Route::middleware('role:comptable|admin')->group(function () {
        Route::get('comptable/bons-commande',                       [ComptableController::class, 'bonsCommande']);
        Route::post('comptable/bons-commande/{bonCommande}/cheque', [ComptableController::class, 'emettreChecque']);
        Route::post('comptable/cheques/{cheque}/encaisser',         [ComptableController::class, 'encaisserCheque']);

        Route::get('factures',                          [FactureController::class, 'index']);
        Route::get('factures/{facture}',                [FactureController::class, 'show']);
        Route::post('factures/{facture}/marquer-payee', [FactureController::class, 'marquerPayee']);

        Route::get('cheques',          [ChequeController::class, 'index']);
        Route::get('cheques/{cheque}', [ChequeController::class, 'show']);

        Route::get('comptable/stats', [DashboardController::class, 'comptableStats']);
    });

    // ════════════════════════════════════════════════════════
    // STATS
    // ════════════════════════════════════════════════════════
    Route::prefix('stats')->group(function () {
        Route::get('/admin',         [StatsController::class, 'admin']);
        Route::get('/chef-chantier', [StatsController::class, 'chefChantier']);
        Route::get('/magasinier',    [StatsController::class, 'magasinier']);
        Route::get('/comptable',     [StatsController::class, 'comptable']);
    });

    // ════════════════════════════════════════════════════════
    // NOTIFICATIONS
    // ════════════════════════════════════════════════════════
    Route::get('/notifications',                      [NotificationController::class, 'index']);
    Route::post('/notifications/read-all',            [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::delete('/notifications/{notification}',    [NotificationController::class, 'destroy']);
    Route::delete('/notifications',                   [NotificationController::class, 'destroyAll']);

    // ════════════════════════════════════════════════════════
    // ALERTES ✅ AJOUTÉ
    // ════════════════════════════════════════════════════════
    Route::middleware('role:admin')->prefix('alertes')->group(function () {
        Route::get('/',             [AlerteController::class, 'index']);
        Route::put('/{config}',     [AlerteController::class, 'update']);
        Route::post('/test/{type}', [AlerteController::class, 'test']);
    });
});