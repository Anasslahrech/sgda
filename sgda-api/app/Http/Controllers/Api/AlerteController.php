<?php
// app/Http/Controllers/Api/AlerteController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AlerteConfig;
use App\Services\AlerteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlerteController extends Controller
{
    public function __construct(private AlerteService $service) {}

    /** Liste toutes les configs d'alertes */
    public function index(): JsonResponse
    {
        return response()->json(AlerteConfig::all());
    }

    /** Modifier seuil / activation d'une config */
    public function update(Request $request, AlerteConfig $config): JsonResponse
    {
        $data = $request->validate([
            'seuil_jours'         => 'sometimes|integer|min:0|max:90',
            'actif'               => 'sometimes|boolean',
            'email_actif'         => 'sometimes|boolean',
            'notification_actif'  => 'sometimes|boolean',
            'roles_destinataires' => 'sometimes|array',
        ]);

        $config->update($data);

        return response()->json([
            'message' => 'Configuration mise à jour.',
            'config'  => $config->fresh(),
        ]);
    }

    /** Déclenche manuellement un type d'alerte (pour tester) */
    public function test(Request $request, string $type): JsonResponse
    {
        $types = ['facture_echeance', 'livraison_retard', 'fournisseur_delai'];

        if (!in_array($type, $types)) {
            return response()->json(['message' => 'Type invalide.'], 422);
        }

        $this->service->verifierTout();

        return response()->json(['message' => "Alerte '{$type}' déclenchée manuellement."]);
    }
}