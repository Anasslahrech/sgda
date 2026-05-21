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
    public function index(Request $request)
    {
        $query = Activity::with('causer', 'subject')->latest();

        if ($request->log_name) {
            $query->inLog($request->log_name);
        }

        // ✅ FIX : causedBy plante si l'user est null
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

        // ✅ FIX : respecter per_page envoyé par le frontend (max 200)
        $perPage = min((int) $request->get('per_page', 20), 200);

        return response()->json($query->paginate($perPage));
    }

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