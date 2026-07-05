<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Exports\AuditLogsExport;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use Spatie\Activitylog\Models\Activity;

class AuditController extends Controller
{
    /**
     * Liste paginée des logs (vue Table).
     */
    public function index(Request $request)
    {
        $query = Activity::with('causer', 'subject')->latest();

        if ($request->log_name) {
            $query->inLog($request->log_name);
        }

        if ($request->causer_id) {
            $user = User::find($request->causer_id);
            if ($user) {
                $query->causedBy($user);
            }
        }

        if ($request->date_debut) {
            $query->whereDate('created_at', '>=', $request->date_debut);
        }

        if ($request->date_fin) {
            $query->whereDate('created_at', '<=', $request->date_fin);
        }

        if ($request->search) {
            $query->where('description', 'like', '%' . $request->search . '%');
        }

        $perPage = min((int) $request->get('per_page', 20), 200);

        return response()->json($query->paginate($perPage));
    }

    /**
     * Statistiques globales calculées côté serveur (vue Dashboard).
     * Applique les mêmes filtres que index() mais sans pagination.
     */
    public function stats(Request $request)
    {
        $query = Activity::with('causer')->latest();

        if ($request->log_name) {
            $query->inLog($request->log_name);
        }

        if ($request->causer_id) {
            $user = User::find($request->causer_id);
            if ($user) {
                $query->causedBy($user);
            }
        }

        if ($request->date_debut) {
            $query->whereDate('created_at', '>=', $request->date_debut);
        }

        if ($request->date_fin) {
            $query->whereDate('created_at', '<=', $request->date_fin);
        }

        if ($request->search) {
            $query->where('description', 'like', '%' . $request->search . '%');
        }

        $logs = $query->get();

        // ── Stats par module ──────────────────────────────────────────
        $moduleStats = [
            'demandes'  => $logs->where('log_name', 'demandes')->count(),
            'commandes' => $logs->where('log_name', 'commandes')->count(),
            'paiements' => $logs->where('log_name', 'paiements')->count(),
        ];

        // ── Stats par type d'action ───────────────────────────────────
        $actionStats = [
            'creees'     => $logs->filter(fn($l) => preg_match('/créé|créée|ajout/i',   $l->description ?? ''))->count(),
            'validees'   => $logs->filter(fn($l) => preg_match('/valid/i',               $l->description ?? ''))->count(),
            'rejetees'   => $logs->filter(fn($l) => preg_match('/rejet/i',               $l->description ?? ''))->count(),
            'modifiees'  => $logs->filter(fn($l) => preg_match('/modifi|mis à jour/i',  $l->description ?? ''))->count(),
            'supprimees' => $logs->filter(fn($l) => preg_match('/supprim/i',             $l->description ?? ''))->count(),
        ];

        // ── Activité des 7 derniers jours ─────────────────────────────
        $timeline = collect(range(6, 0))->map(function ($daysAgo) use ($logs) {
            $date    = now()->subDays($daysAgo)->toDateString();
            $nameMap = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
            $dow     = (int) now()->subDays($daysAgo)->format('N') - 1; // 0 = lundi
            return [
                'date'  => $date,
                'name'  => $nameMap[$dow] ?? $date,
                'count' => $logs->filter(
                    fn($l) => optional($l->created_at)->toDateString() === $date
                )->count(),
            ];
        })->values();

        // ── Utilisateurs uniques ──────────────────────────────────────
        $uniqueUsers = $logs->pluck('causer.name')->filter()->unique()->count();

        return response()->json([
            'total'        => $logs->count(),
            'validations'  => $actionStats['validees'],
            'rejets'       => $actionStats['rejetees'],
            'unique_users' => $uniqueUsers,
            'module_stats' => $moduleStats,
            'action_stats' => $actionStats,
            'timeline'     => $timeline,
        ]);
    }

    /**
     * Export Excel / CSV avec les filtres actifs.
     */
    public function export(Request $request)
    {
        $filters = $request->only(['log_name', 'causer_id', 'date_debut', 'date_fin', 'search']);
        $format  = $request->get('format', 'xlsx');

        $writerType = $format === 'csv'
            ? \Maatwebsite\Excel\Excel::CSV
            : \Maatwebsite\Excel\Excel::XLSX;

        $ext      = $format === 'csv' ? 'csv' : 'xlsx';
        $filename = 'audit_logs_' . now()->format('Y-m-d_H-i') . '.' . $ext;

        return Excel::download(new AuditLogsExport($filters), $filename, $writerType);
    }
}