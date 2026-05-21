<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class UserController extends Controller
{
    public function index()
    {
        $users = User::with('roles')->latest()->paginate(15);
        return response()->json($users);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
            'role'     => 'sometimes|string|exists:roles,name',
        ]);

        $user = User::create([
            'name'      => $validated['name'],
            'email'     => $validated['email'],
            'password'  => bcrypt($validated['password']),
            'is_active' => true,
        ]);

        if (!empty($validated['role'])) {
            $user->assignRole($validated['role']);
        }

        return response()->json([
            'message' => 'Utilisateur créé.',
            'data'    => $user->load('roles'),
        ], 201);
    }

    public function show(User $user)
    {
        return response()->json($user->load('roles', 'permissions'));
    }

    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'name'     => 'sometimes|string|max:255',
            'email'    => ['sometimes', 'email', Rule::unique('users')->ignore($user->id)],
            'password' => 'sometimes|string|min:8',
        ]);

        if (!empty($validated['password'])) {
            $validated['password'] = bcrypt($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);

        return response()->json([
            'message' => 'Utilisateur mis à jour.',
            'data'    => $user->load('roles'),
        ]);
    }

    public function destroy(User $user)
    {
        // Empêcher la suppression de son propre compte
        if ($user->id === auth()->id()) {
            return response()->json([
                'message' => 'Impossible de supprimer votre propre compte.'
            ], 403);
        }

        try {
            // Nullifier les FK vers cet utilisateur avant suppression
            // pour ne pas casser les historiques (bons de commande, demandes, etc.)
            foreach ([
                'bons_commande',
                'demandes_achat',
                'paiements',
                'factures',
                'bons_livraison',
            ] as $table) {
                if (\Schema::hasTable($table) && \Schema::hasColumn($table, 'user_id')) {
                    \DB::table($table)->where('user_id', $user->id)->update(['user_id' => null]);
                }
            }

            $user->delete();

            return response()->json(['message' => 'Utilisateur supprimé.']);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Impossible de supprimer cet utilisateur : il possède des données liées.'
            ], 422);
        }
    }

    public function assignRole(Request $request, User $user)
    {
        $request->validate(['role' => 'required|string|exists:roles,name']);
        $user->syncRoles([$request->role]);
        return response()->json([
            'message' => 'Rôle assigné.',
            'data'    => $user->load('roles'),
        ]);
    }

    public function toggleActive(User $user)
    {
        $user->update(['is_active' => !$user->is_active]);
        return response()->json([
            'message'   => $user->is_active ? 'Compte activé.' : 'Compte désactivé.',
            'is_active' => $user->is_active,
        ]);
    }

    public function getRoles()
    {
        return response()->json(Role::where('guard_name', 'sanctum')->get());
    }

    public function getPermissions()
    {
        return response()->json(Permission::where('guard_name', 'web')->get());
    }
}