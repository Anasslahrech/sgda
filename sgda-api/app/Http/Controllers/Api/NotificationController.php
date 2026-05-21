<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    // GET /api/notifications
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $notifs = Notification::where('user_id', $userId)
            ->latest()
            ->paginate(20);

        $unread = Notification::where('user_id', $userId)
            ->where('read', false)
            ->count();

        return response()->json([
            'notifications' => $notifs,
            'unread_count'  => $unread,
        ]);
    }

    // POST /api/notifications/{id}/read
    public function markRead(Request $request, Notification $notification)
    {
        if ($notification->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $notification->update([
            'read'    => true,
            'read_at' => now(),
        ]);

        return response()->json(['message' => 'Notification lue.']);
    }

    // POST /api/notifications/read-all
    public function markAllRead(Request $request)
    {
        Notification::where('user_id', $request->user()->id)
            ->where('read', false)
            ->update(['read' => true, 'read_at' => now()]);

        return response()->json(['message' => 'Toutes les notifications ont été lues.']);
    }

    // DELETE /api/notifications/{id}
    public function destroy(Request $request, Notification $notification)
    {
        if ($notification->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $notification->delete();

        return response()->json(['message' => 'Notification supprimée.']);
    }

    // DELETE /api/notifications
    public function destroyAll(Request $request)
    {
        Notification::where('user_id', $request->user()->id)->delete();

        return response()->json(['message' => 'Toutes les notifications supprimées.']);
    }
}