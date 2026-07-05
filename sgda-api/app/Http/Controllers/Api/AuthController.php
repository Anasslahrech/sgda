<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        if (!Auth::attempt([
            'email'     => $request->email,
            'password'  => $request->password,
            'is_active' => true,
        ])) {
            return response()->json([
                'message' => 'Identifiants incorrects ou compte désactivé.',
            ], 401);
        }

        $user  = Auth::user();
        $token = $user->createToken('sgda_token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user'  => [
                'id'          => $user->id,
                'name'        => $user->name,
                'email'       => $user->email,
                'is_active'   => $user->is_active,
                'role'        => $user->getRoleNames()->first() ?? '', // ✅ Pour Android
                'roles'       => $user->getRoleNames(),                // ✅ Pour React
                'permissions' => $user->getAllPermissions()->pluck('name'),
            ],
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Déconnexion réussie.',
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'id'          => $user->id,
            'name'        => $user->name,
            'email'       => $user->email,
            'is_active'   => $user->is_active,
            'role'        => $user->getRoleNames()->first() ?? '', // ✅ Pour Android
            'roles'       => $user->getRoleNames(),                // ✅ Pour React
            'permissions' => $user->getAllPermissions()->pluck('name'),
        ]);
    }
}