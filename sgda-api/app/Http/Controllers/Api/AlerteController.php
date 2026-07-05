<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AlerteConfig;
use App\Models\Notification;
use App\Services\AlerteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlerteController extends Controller
{
    public function __construct(private AlerteService $service) {}

    /**
     * Liste les configs d'alertes.
     * - admin      : toutes les configs
     * - autre rôle : uniquement les configs où ce rôle figure dans roles_destinataires
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasRole('admin')) {
            return response()->json(AlerteConfig::all());
        }

        $userRoles = $user->getRoleNames();

        $configs = AlerteConfig::all()->filter(function (AlerteConfig $config) use ($userRoles) {
            $destinataires = $config->roles_destinataires ?? [];
            return collect($destinataires)->intersect($userRoles)->isNotEmpty();
        })->values();

        return response()->json($configs);
    }

    /** Modifier seuil / activation d'une config */
    public function update(Request $request, AlerteConfig $config): JsonResponse
    {
        $user    = $request->user();
        $isAdmin = $user->hasRole('admin');

        if (!$isAdmin) {
            $destinataires = $config->roles_destinataires ?? [];

            if (collect($destinataires)->intersect($user->getRoleNames())->isEmpty()) {
                return response()->json(['message' => 'Accès refusé à cette alerte.'], 403);
            }
        }

        $rules = [
            'seuil_jours'        => 'sometimes|integer|min:0|max:90',
            'actif'              => 'sometimes|boolean',
            'email_actif'        => 'sometimes|boolean',
            'notification_actif' => 'sometimes|boolean',
        ];

        // Seul l'admin peut réassigner les rôles destinataires
        if ($isAdmin) {
            $rules['roles_destinataires'] = 'sometimes|array';
        }

        $data = $request->validate($rules);

        $config->update($data);

        return response()->json([
            'message' => 'Configuration mise à jour.',
            'config'  => $config->fresh(),
        ]);
    }

    /** Déclenche manuellement un type d'alerte (pour tester) */
    public function test(Request $request, string $type): JsonResponse
    {
        $types = ['facture_echeance', 'livraison_retard', 'fournisseur_delai', 'cheque_echeance', 'stock_faible'];

        if (!in_array($type, $types)) {
            return response()->json(['message' => 'Type invalide.'], 422);
        }

        $user = $request->user();

        if (!$user->hasRole('admin')) {
            $config        = AlerteConfig::where('type', $type)->first();
            $destinataires = $config?->roles_destinataires ?? [];

            if (collect($destinataires)->intersect($user->getRoleNames())->isEmpty()) {
                return response()->json(['message' => 'Accès refusé à cette alerte.'], 403);
            }
        }

        // ✅ Supprimer les doublons du jour pour forcer la recréation
        Notification::whereDate('created_at', today())
            ->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(data, '$.type')) = 'alerte_auto'")
            ->delete();

        $this->service->verifierTout();

        return response()->json(['message' => "Alerte '{$type}' déclenchée manuellement."]);
    }
}