<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Spatie\Activitylog\Models\Activity;

class AuditController extends Controller
{
    public function index(Request $request)
    {
        $query = Activity::with('causer', 'subject')->latest();

        if ($request->log_name) {
            $query->inLog($request->log_name);
        }

        if ($request->causer_id) {
            $query->causedBy(User::find($request->causer_id));
        }

        if ($request->date_debut) {
            $query->where('created_at', '>=', $request->date_debut);
        }

        if ($request->date_fin) {
            $query->where('created_at', '<=', $request->date_fin . ' 23:59:59');
        }

        if ($request->search) {
            $query->where('description', 'like', '%' . $request->search . '%');
        }

        return response()->json($query->paginate(20));
    }
}