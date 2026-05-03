<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\DemachandeController;
use App\Http\Controllers\Api\BonCommandeController;
use App\Http\Controllers\Api\BonLivraisonController;
use App\Http\Controllers\Api\PaiementController;
use App\Http\Controllers\Api\FactureController;
use App\Http\Controllers\Api\ChequeController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ExportController;
use App\Http\Controllers\Api\ImportController;
use App\Http\Controllers\Api\StatsController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\AuditController;

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
});

Route::middleware('auth:sanctum')->group(function () {

    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me',      [AuthController::class, 'me']);
    });

    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::get('/export/{type}',          [ExportController::class, 'export']);
    Route::get('/export/template/{type}', [ExportController::class, 'template']);
    Route::post('/import/{type}',         [ImportController::class, 'import']);

    // ── ADMIN ─────────────────────────────────────────────────
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::apiResource('users', UserController::class);
        Route::post('users/{user}/assign-role',   [UserController::class, 'assignRole']);
        Route::post('users/{user}/toggle-active', [UserController::class, 'toggleActive']);
        Route::get('roles',                       [UserController::class, 'getRoles']);
        Route::get('permissions',                 [UserController::class, 'getPermissions']);
        Route::get('audit', [AuditController::class, 'index']);
    });

    // ── ACHETEUR : actions exclusives ─────────────────────────
    Route::middleware('role:acheteur|admin')->group(function () {
        Route::apiResource('demandes', DemachandeController::class);
        Route::post('demandes/{demande}/soumettre',                      [DemachandeController::class, 'soumettre']);
        Route::apiResource('bons-commande', BonCommandeController::class);
        Route::post('bons-commande/{bonCommande}/generer-facture',       [BonCommandeController::class, 'genererFacture']);
        Route::post('bons-commande/{bonCommande}/generer-bon-livraison', [BonCommandeController::class, 'genererBonLivraison']);
        // Acheteur : écriture seulement
        Route::post('paiements',              [PaiementController::class, 'store']);
        Route::delete('paiements/{paiement}', [PaiementController::class, 'destroy']);
    });

    // ── RESPONSABLE : actions exclusives ──────────────────────
    Route::middleware('role:responsable|admin')->group(function () {
        Route::get('demandes-a-valider',                       [DemachandeController::class,  'aValider']);
        Route::post('demandes/{demande}/valider',              [DemachandeController::class,  'valider']);
        Route::post('demandes/{demande}/rejeter',              [DemachandeController::class,  'rejeter']);
        Route::post('paiements/{paiement}/approuver',          [PaiementController::class,    'approuver']);
        Route::post('paiements/{paiement}/rejeter',            [PaiementController::class,    'rejeterPaiement']);
        Route::post('bons-livraison/{bonLivraison}/debloquer', [BonLivraisonController::class,'debloquer']);
    });

    // ── MAGASINIER : actions exclusives ───────────────────────
    Route::middleware('role:magasinier|admin')->group(function () {
        Route::put('bons-livraison/{bonLivraison}',               [BonLivraisonController::class,'update']);
        Route::post('bons-livraison/{bonLivraison}/receptionner', [BonLivraisonController::class,'receptionner']);
    });

    // ── COMPTABLE : actions exclusives ────────────────────────
    Route::middleware('role:comptable|admin')->group(function () {
        Route::apiResource('factures', FactureController::class);
        Route::post('factures/{facture}/marquer-payee', [FactureController::class,'marquerPayee']);
        Route::apiResource('cheques', ChequeController::class);
        Route::post('cheques/{cheque}/encaisser',       [ChequeController::class,'encaisser']);
        Route::get('comptable/stats',                   [DashboardController::class,'comptableStats']);
    });

    // ── PAIEMENTS : lecture partagée (acheteur + responsable + comptable) ──
    Route::middleware('role:acheteur|responsable|comptable|admin')->group(function () {
        Route::get('paiements',            [PaiementController::class, 'index']);
        Route::get('paiements/{paiement}', [PaiementController::class, 'show']);
    });

    // ── BONS LIVRAISON : lecture partagée (responsable + magasinier) ───────
    Route::middleware('role:responsable|magasinier|admin')->group(function () {
        Route::get('bons-livraison',                    [BonLivraisonController::class,'index']);
        Route::get('bons-livraison/{bonLivraison}',     [BonLivraisonController::class,'show']);
    });


    // Stats pour les graphiques — chaque rôle a son endpoint
    Route::prefix('stats')->middleware('auth:sanctum')->group(function () {
    Route::get('/admin',       [StatsController::class, 'admin']);
    Route::get('/acheteur',    [StatsController::class, 'acheteur']);
    Route::get('/responsable', [StatsController::class, 'responsable']);
    Route::get('/magasinier',  [StatsController::class, 'magasinier']);
    Route::get('/comptable',   [StatsController::class, 'comptable']);
});



    Route::get('/notifications',                        [NotificationController::class, 'index']);
    Route::post('/notifications/read-all',              [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{notification}/read',   [NotificationController::class, 'markRead']);
    Route::delete('/notifications/{notification}',      [NotificationController::class, 'destroy']);
    Route::delete('/notifications',                     [NotificationController::class, 'destroyAll']);


   

});