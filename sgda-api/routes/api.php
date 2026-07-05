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
use App\Http\Controllers\Api\AlerteController;
use App\Http\Controllers\Api\PrevisionController;
use App\Http\Controllers\Api\AnomalieController;
use App\Http\Controllers\Api\TrackingController;
use App\Http\Controllers\Api\MLBudgetController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\VirementController;  // ← NOUVEAU

Route::options('{any}', fn() => response()->json([], 200))->where('any', '.*');

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
});

Route::middleware('auth:sanctum')->group(function () {

    // ── Auth ──────────────────────────────────────────────────
    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/mobile/push-token', function(\Illuminate\Http\Request $req) {
            $req->user()->forceFill(['expo_push_token' => $req->token])->save();
            return response()->json(['ok' => true]);
        });
        Route::get('/me', [AuthController::class, 'me']);
    });

    // ── Profile ───────────────────────────────────────────────
    Route::put('/profile',          [ProfileController::class, 'update']);
    Route::put('/profile/password', [ProfileController::class, 'changePassword']);

    // ── Dashboard ─────────────────────────────────────────────
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // ── Export / Import ───────────────────────────────────────
    Route::get('/export/template/{type}', [ExportController::class, 'template']);
    Route::get('/export/{type}',          [ExportController::class, 'export']);
    Route::post('/import/{type}',         [ImportController::class, 'import']);

    // ── Admin ─────────────────────────────────────────────────
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::apiResource('users', UserController::class);
        Route::post('users/{user}/assign-role',   [UserController::class, 'assignRole']);
        Route::post('users/{user}/toggle-active', [UserController::class, 'toggleActive']);
        Route::get('roles',                       [UserController::class, 'getRoles']);
        Route::get('permissions',                 [UserController::class, 'getPermissions']);

        Route::get('audit/stats',  [AuditController::class, 'stats']);
        Route::get('audit/export', [AuditController::class, 'export']);
        Route::get('audit',        [AuditController::class, 'index']);
    });

    // ── Bons de commande ──────────────────────────────────────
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

    // ── Bons de livraison ─────────────────────────────────────
    Route::get('bons-livraison',                [BonLivraisonController::class, 'index']);
    Route::get('bons-livraison/{bonLivraison}', [BonLivraisonController::class, 'show']);

    Route::middleware('role:chef_chantier|admin')->group(function () {
        Route::post('bons-livraison/{bonLivraison}/debloquer', [BonLivraisonController::class, 'debloquer']);
    });

    Route::middleware('role:magasinier|admin')->group(function () {
        Route::put('bons-livraison/{bonLivraison}',               [BonLivraisonController::class, 'update']);
        Route::post('bons-livraison/{bonLivraison}/receptionner', [BonLivraisonController::class, 'receptionner']);
    });

    // ── Bons de sortie ────────────────────────────────────────
    Route::get('bons-sortie',             [BonSortieController::class, 'index']);
    Route::get('bons-sortie/{bonSortie}', [BonSortieController::class, 'show']);

    // ── Demandes ──────────────────────────────────────────────
    Route::middleware('role:chef_chantier|admin')->group(function () {
        Route::apiResource('demandes', DemachandeController::class);
        Route::post('demandes/{demande}/soumettre', [DemachandeController::class, 'soumettre']);
        Route::post('demandes/{demande}/valider',   [DemachandeController::class, 'valider']);
    });

    Route::middleware('role:magasinier|chef_chantier|admin')->group(function () {
        Route::get('demandes-a-valider',             [DemachandeController::class, 'aValider']);
        Route::post('demandes/{demande}/rejeter',    [DemachandeController::class, 'rejeter']);
        Route::post('demandes/{demande}/creer-bc',   [DemachandeController::class, 'creerBC']);
    });

    // ── Fournisseurs ──────────────────────────────────────────
    Route::get('fournisseurs',                        [FournisseurController::class, 'index']);
    Route::post('fournisseurs',                       [FournisseurController::class, 'store']);
    Route::get('fournisseurs/{fournisseur}',          [FournisseurController::class, 'show']);
    Route::put('fournisseurs/{fournisseur}',          [FournisseurController::class, 'update']);
    Route::delete('fournisseurs/{fournisseur}',       [FournisseurController::class, 'destroy']);
    Route::get('fournisseurs/{fournisseur}/articles', [FournisseurController::class, 'articles']);

    // ── Chantiers ─────────────────────────────────────────────
    Route::get('chantiers/actifs', [ChantierController::class, 'actifs']);
    Route::apiResource('chantiers', ChantierController::class);

    // ── Paiements — GET historique (lecture seule pour comptable)
    //    Les créations passent par POST comptable/bons-commande/{id}/especes|virement|cheque ──
    Route::get('paiements',                       [PaiementController::class, 'index']);
    Route::post('paiements',                      [PaiementController::class, 'store']);
    Route::get('paiements/{paiement}',            [PaiementController::class, 'show']);
    Route::delete('paiements/{paiement}',         [PaiementController::class, 'destroy']);
    Route::post('paiements/{paiement}/approuver', [PaiementController::class, 'approuver']);
    Route::post('paiements/{paiement}/rejeter',   [PaiementController::class, 'rejeterPaiement']);

    // ── Comptable ─────────────────────────────────────────────
    Route::middleware('role:comptable|admin')->group(function () {

        // Bons de commande vue comptable (filtre statut=valide)
        Route::get('comptable/bons-commande',                       [ComptableController::class, 'bonsCommande']);
        Route::post('comptable/bons-commande/{bonCommande}/cheque',    [ComptableController::class, 'emettreChecque']);
        Route::post('comptable/bons-commande/{bonCommande}/especes',   [ComptableController::class, 'emettreEspeces']);
        Route::post('comptable/bons-commande/{bonCommande}/virement',  [ComptableController::class, 'emettreVirement']);
        Route::post('comptable/cheques/{cheque}/encaisser',         [ComptableController::class, 'encaisserCheque']);

        // Factures
        Route::get('factures',                          [FactureController::class, 'index']);
        Route::get('factures/{facture}',                [FactureController::class, 'show']);
        Route::post('factures/{facture}/marquer-payee', [FactureController::class, 'marquerPayee']);

        // Chèques
        Route::get('cheques',          [ChequeController::class, 'index']);
        Route::get('cheques/{cheque}', [ChequeController::class, 'show']);

        // Stats dashboard comptable
        Route::get('comptable/stats', [DashboardController::class, 'comptableStats']);

        // ── Virements — bénéficiaires + historique ────────────
        Route::prefix('virements')->group(function () {
            Route::get('/beneficiaires',                          [VirementController::class, 'beneficiaires']);
            Route::post('/beneficiaires',                         [VirementController::class, 'ajouterBeneficiaire']);
            Route::delete('/beneficiaires/{beneficiaire}',        [VirementController::class, 'supprimerBeneficiaire']);
            Route::get('/historique',                             [VirementController::class, 'historique']);
        });
    });

    // ── Stats ─────────────────────────────────────────────────
    Route::prefix('stats')->group(function () {
        Route::get('/admin',         [StatsController::class, 'admin']);
        Route::get('/chef-chantier', [StatsController::class, 'chefChantier']);
        Route::get('/magasinier',    [StatsController::class, 'magasinier']);
        Route::get('/comptable',     [StatsController::class, 'comptable']);
    });

    // ── ML / Prévisions ───────────────────────────────────────
    Route::middleware('role:admin')->group(function () {
        Route::get('/prevision', [PrevisionController::class, 'index']);
        Route::get('/anomalies', [AnomalieController::class, 'index']);
    });

    // ── Notifications ─────────────────────────────────────────
    Route::get('/notifications',                      [NotificationController::class, 'index']);
    Route::post('/notifications/read-all',            [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::delete('/notifications/{notification}',    [NotificationController::class, 'destroy']);
    Route::delete('/notifications',                   [NotificationController::class, 'destroyAll']);

    // ── Alertes ───────────────────────────────────────────────
    Route::middleware('role:admin|chef_chantier|magasinier|comptable')->prefix('alertes')->group(function () {
        Route::get('/',             [AlerteController::class, 'index']);
        Route::put('/{config}',     [AlerteController::class, 'update']);
        Route::post('/test/{type}', [AlerteController::class, 'test']);
    });

    // ── Tracking GPS ──────────────────────────────────────────
    Route::prefix('tracking')->group(function () {
        Route::get('/mes-livraisons',                       [TrackingController::class, 'mesBonsLivraison']);
        Route::post('/livraisons/{bonLivraison}/position',  [TrackingController::class, 'updatePosition']);
        Route::post('/livraisons/{bonLivraison}/statut',    [TrackingController::class, 'updateStatut']);
        Route::post('/livraisons/{bonLivraison}/signature', [TrackingController::class, 'uploadSignature']);
        Route::post('/livraisons/{bonLivraison}/photo',     [TrackingController::class, 'uploadPhoto']);
        Route::get('/livraisons/{bonLivraison}/historique', [TrackingController::class, 'historique']);
    });

    // ── ML Budget ─────────────────────────────────────────────
    Route::prefix('ml')->group(function () {
        Route::get('/budget/health',               [MLBudgetController::class, 'health']);
        Route::post('/budget/predire',             [MLBudgetController::class, 'predireBudget']);
        Route::post('/budget/demande/{demandeId}', [MLBudgetController::class, 'predireDepuisDemande']);
    });
});