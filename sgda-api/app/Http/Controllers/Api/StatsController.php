<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\DemachandeAchat;
use App\Models\BonCommande;
use App\Models\BonLivraison;
use App\Models\Paiement;
use App\Models\Facture;
use App\Models\Cheque;
use App\Models\User;

class StatsController extends Controller
{
    // ── ADMIN ────────────────────────────────────────────────
    public function admin(Request $request)
{
    $year = $request->get('year', now()->year);

    $demandesMensuelles = $this->mensuel('demandes_achat', $year);

    $montantMensuel = DB::table('bons_commande')
        ->select(DB::raw('MONTH(created_at) as mois'), DB::raw('SUM(montant_ttc) as total'))
        ->whereYear('created_at', $year)
        ->groupBy('mois')->orderBy('mois')->get()->keyBy('mois');

    $statutsDemandes = DemachandeAchat::whereYear('created_at', $year)
        ->select('statut', DB::raw('count(*) as total'))
        ->groupBy('statut')->get();

    $usersParRole = DB::table('model_has_roles')
        ->join('roles', 'model_has_roles.role_id', '=', 'roles.id')
        ->select('roles.name as role', DB::raw('count(*) as total'))
        ->where('model_has_roles.model_type', 'App\\Models\\User')
        ->groupBy('roles.name')->get();

    $topFournisseurs = BonCommande::whereYear('created_at', $year)
        ->select('fournisseur', DB::raw('SUM(montant_ttc) as total'), DB::raw('count(*) as nb'))
        ->groupBy('fournisseur')->orderByDesc('total')->limit(5)->get();

    $statutsBL = BonLivraison::whereYear('created_at', $year)
        ->select('statut', DB::raw('count(*) as total'))
        ->groupBy('statut')->get();

    $kpis = [
        'total_demandes'    => DemachandeAchat::whereYear('created_at', $year)->count(),
        'demandes_validees' => DemachandeAchat::whereYear('created_at', $year)->where('statut', 'valide')->count(),
        'total_commandes'   => BonCommande::whereYear('created_at', $year)->count(),
        'montant_total'     => BonCommande::whereYear('created_at', $year)->sum('montant_ttc'),
        'factures_impayees' => Facture::whereYear('created_at', $year)->where('statut', 'en_attente')->count(),
        'montant_impaye'    => Facture::whereYear('created_at', $year)->where('statut', 'en_attente')->sum('montant_ttc'),
        'total_users'       => User::count(),   // pas d'année, c'est un total global voulu
        'cheques_en_attente'=> Cheque::whereYear('created_at', $year)->where('statut', 'en_attente')->count(),
    ];

    $mois_labels   = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
    $demandes_data = [];
    $montants_data = [];
    for ($m = 1; $m <= 12; $m++) {
        $demandes_data[] = $demandesMensuelles->get($m)->total ?? 0;
        $montants_data[] = round($montantMensuel->get($m)->total ?? 0, 2);
    }

    return response()->json([
        'kpis'             => $kpis,
        'mois_labels'      => $mois_labels,
        'demandes_data'    => $demandes_data,
        'montants_data'    => $montants_data,
        'statuts_demandes' => $statutsDemandes,
        'users_par_role'   => $usersParRole,
        'top_fournisseurs' => $topFournisseurs,
        'statuts_bl'       => $statutsBL,
    ]);
}

    // ── CHEF CHANTIER : fusion acheteur + responsable ────────
    public function chefChantier(Request $request)
    {
        $user = $request->user();
        $year = $request->get('year', now()->year);

        // Mes demandes par mois (créées)
        $demandesMensuelles = $this->mensuel('demandes_achat', $year, 'user_id', $user->id);

        // Mes montants engagés (bons de commande)
        $montantMensuel = DB::table('bons_commande')
            ->select(DB::raw('MONTH(created_at) as mois'), DB::raw('SUM(montant_ttc) as total'))
            ->whereYear('created_at', $year)
            ->where('user_id', $user->id)
            ->groupBy('mois')->orderBy('mois')->get()->keyBy('mois');

        // Demandes à valider (soumises par d'autres chefs ou lui-même)
        $traiteesMois = DB::table('demandes_achat')
            ->select(DB::raw('MONTH(date_validation) as mois'), 'statut', DB::raw('count(*) as total'))
            ->whereYear('date_validation', $year)
            ->where('valide_par', $user->id)
            ->whereIn('statut', ['valide', 'rejete'])
            ->groupBy('mois', 'statut')->orderBy('mois')->get();

        $validees_data = array_fill(1, 12, 0);
        $rejetees_data = array_fill(1, 12, 0);
        foreach ($traiteesMois as $row) {
            if ($row->statut === 'valide') $validees_data[$row->mois] = $row->total;
            if ($row->statut === 'rejete') $rejetees_data[$row->mois] = $row->total;
        }

        // Statuts de mes demandes
        $statutsDemandes = DemachandeAchat::select('statut', DB::raw('count(*) as total'))
            ->where('user_id', $user->id)->groupBy('statut')->get();

        // Mes paiements par statut
        $statutsPaiements = Paiement::select('statut', DB::raw('count(*) as total'), DB::raw('SUM(montant) as montant'))
            ->where('user_id', $user->id)->groupBy('statut')->get();

        // Top fournisseurs (mes commandes)
        $topFournisseurs = BonCommande::select('fournisseur', DB::raw('SUM(montant_ttc) as total'), DB::raw('count(*) as nb'))
            ->where('user_id', $user->id)->groupBy('fournisseur')->orderByDesc('total')->limit(5)->get();

        // Statuts BL (visibles par chef chantier)
        $statutsBL = BonLivraison::select('statut', DB::raw('count(*) as total'))
            ->groupBy('statut')->get();

        $mois_labels   = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
        $demandes_data = [];
        $montants_data = [];
        for ($m = 1; $m <= 12; $m++) {
            $demandes_data[] = $demandesMensuelles->get($m)->total ?? 0;
            $montants_data[] = round($montantMensuel->get($m)->total ?? 0, 2);
        }

        $kpis = [
            // Partie "acheteur" (ses propres données)
            'mes_demandes'          => DemachandeAchat::where('user_id', $user->id)->count(),
            'demandes_validees'     => DemachandeAchat::where('user_id', $user->id)->where('statut', 'valide')->count(),
            'demandes_en_attente'   => DemachandeAchat::where('user_id', $user->id)->where('statut', 'soumis')->count(),
            'montant_engage'        => BonCommande::where('user_id', $user->id)->sum('montant_ttc'),
            'bons_commande'         => BonCommande::where('user_id', $user->id)->count(),
            'paiements_approuves'   => Paiement::where('user_id', $user->id)->where('statut', 'approuve')->sum('montant'),
            // Partie "responsable" (validation globale)
            'a_valider'             => DemachandeAchat::where('statut', 'soumis')->count(),
            'validees_ce_mois'      => DemachandeAchat::where('statut', 'valide')->where('valide_par', $user->id)->whereMonth('date_validation', now()->month)->count(),
            'rejetees_ce_mois'      => DemachandeAchat::where('statut', 'rejete')->where('valide_par', $user->id)->whereMonth('date_validation', now()->month)->count(),
            'paiements_a_approuver' => Paiement::where('statut', 'en_attente')->count(),
            'montant_a_approuver'   => Paiement::where('statut', 'en_attente')->sum('montant'),
            'bls_a_debloquer'       => BonLivraison::where('statut', 'bloque')->count(),
        ];

        return response()->json([
            'kpis'              => $kpis,
            'mois_labels'       => $mois_labels,
            'demandes_data'     => $demandes_data,
            'montants_data'     => $montants_data,
            'validees_data'     => array_values($validees_data),
            'rejetees_data'     => array_values($rejetees_data),
            'statuts_demandes'  => $statutsDemandes,
            'statuts_paiements' => $statutsPaiements,
            'top_fournisseurs'  => $topFournisseurs,
            'statuts_bl'        => $statutsBL,
        ]);
    }

    // ── MAGASINIER ───────────────────────────────────────────
    public function magasinier(Request $request)
    {
        $year = $request->get('year', now()->year);

        $blMois = DB::table('bons_livraison')
            ->select(DB::raw('MONTH(date_reception) as mois'), DB::raw('count(*) as total'))
            ->whereYear('date_reception', $year)
            ->where('statut', 'recu')
            ->groupBy('mois')->get()->keyBy('mois');

        $bl_data = [];
        for ($m = 1; $m <= 12; $m++) {
            $bl_data[] = $blMois->get($m)->total ?? 0;
        }

        $statutsBL = BonLivraison::select('statut', DB::raw('count(*) as total'))
            ->groupBy('statut')->get();

        $delaiMoyen = DB::table('bons_livraison')
            ->whereNotNull('date_reception')->whereNotNull('date_livraison')
            ->selectRaw('AVG(DATEDIFF(date_reception, date_livraison)) as delai')
            ->value('delai');

        $kpis = [
            'bls_bloques'   => BonLivraison::where('statut', 'bloque')->count(),
            'bls_debloques' => BonLivraison::where('statut', 'debloque')->count(),
            'bls_recus'     => BonLivraison::where('statut', 'recu')->count(),
            'recus_ce_mois' => BonLivraison::where('statut', 'recu')->whereMonth('date_reception', now()->month)->count(),
            'delai_moyen'   => round($delaiMoyen ?? 0, 1),
        ];

        return response()->json([
            'kpis'        => $kpis,
            'mois_labels' => ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'],
            'bl_data'     => $bl_data,
            'statuts_bl'  => $statutsBL,
        ]);
    }

    // ── COMPTABLE ────────────────────────────────────────────
    public function comptable(Request $request)
{
    $year = $request->get('year', now()->year);

    $facturesMois = DB::table('factures')
        ->select(DB::raw('MONTH(created_at) as mois'), 'statut', DB::raw('SUM(montant_ttc) as total'))
        ->whereYear('created_at', $year)
        ->groupBy('mois', 'statut')->get();

    $payees_data   = array_fill(1, 12, 0);
    $impayees_data = array_fill(1, 12, 0);
    foreach ($facturesMois as $row) {
        if ($row->statut === 'payee')      $payees_data[$row->mois]   = round($row->total, 2);
        if ($row->statut === 'en_attente') $impayees_data[$row->mois] = round($row->total, 2);
    }

    $chequesMois = DB::table('cheques')
        ->select(DB::raw('MONTH(created_at) as mois'), DB::raw('SUM(montant) as total'), DB::raw('count(*) as nb'))
        ->whereYear('created_at', $year)
        ->groupBy('mois')->get()->keyBy('mois');

    $cheques_data = [];
    for ($m = 1; $m <= 12; $m++) {
        $cheques_data[] = round($chequesMois->get($m)->total ?? 0, 2);
    }

    // ── Filtrés par année ──
    $typesPaiements = Paiement::whereYear('created_at', $year)
        ->select('type_paiement', DB::raw('count(*) as total'), DB::raw('SUM(montant) as montant'))
        ->groupBy('type_paiement')->get();

    $statutsCheques = Cheque::whereYear('created_at', $year)
        ->select('statut', DB::raw('count(*) as total'), DB::raw('SUM(montant) as montant'))
        ->groupBy('statut')->get();

    // ── KPIs filtrés par année ──
    $kpis = [
        'factures_total'    => Facture::whereYear('created_at', $year)->count(),
        'factures_payees'   => Facture::whereYear('created_at', $year)->where('statut', 'payee')->count(),
        'montant_encaisse'  => Facture::whereYear('created_at', $year)->where('statut', 'payee')->sum('montant_ttc'),
        'montant_impaye'    => Facture::whereYear('created_at', $year)->where('statut', 'en_attente')->sum('montant_ttc'),
        'cheques_en_attente'=> Cheque::whereYear('created_at', $year)->where('statut', 'en_attente')->count(),
        'montant_cheques'   => Cheque::whereYear('created_at', $year)->where('statut', 'en_attente')->sum('montant'),
    ];

    return response()->json([
        'kpis'            => $kpis,
        'mois_labels'     => ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'],
        'payees_data'     => array_values($payees_data),
        'impayees_data'   => array_values($impayees_data),
        'cheques_data'    => $cheques_data,
        'types_paiements' => $typesPaiements,
        'statuts_cheques' => $statutsCheques,
    ]);
}

    // ── Helper ───────────────────────────────────────────────
    private function mensuel(string $table, int $year, ?string $col = null, ?int $val = null)
    {
        $q = DB::table($table)
            ->select(DB::raw('MONTH(created_at) as mois'), DB::raw('count(*) as total'))
            ->whereYear('created_at', $year);
        if ($col && $val) $q->where($col, $val);
        return $q->groupBy('mois')->orderBy('mois')->get()->keyBy('mois');
    }
}