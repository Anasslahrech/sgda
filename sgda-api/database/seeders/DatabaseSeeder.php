<?php
// database/seeders/DatabaseSeeder.php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // ── 1. Créer les rôles ───────────────────────────────
        $roles = ['admin', 'chef_chantier', 'magasinier', 'comptable', 'livreur'];

        foreach ($roles as $roleName) {
            Role::firstOrCreate(
                ['name' => $roleName, 'guard_name' => 'sanctum']
            );
        }

        // ── 2. Créer les utilisateurs de test ────────────────
        $users = [
            [
                'name'     => 'Administrateur',
                'email'    => 'admin@sgda.ma',
                'password' => Hash::make('password'),
                'role'     => 'admin',
            ],
            [
                'name'     => 'Chef Chantier',
                'email'    => 'chef@sgda.ma',
                'password' => Hash::make('password'),
                'role'     => 'chef_chantier',
            ],
            [
                'name'     => 'Magasinier',
                'email'    => 'magasinier@sgda.ma',
                'password' => Hash::make('password'),
                'role'     => 'magasinier',
            ],
            [
                'name'     => 'Comptable',
                'email'    => 'comptable@sgda.ma',
                'password' => Hash::make('password'),
                'role'     => 'comptable',
            ],
            [
                'name'     => 'Livreur',
                'email'    => 'livreur@sgda.ma',
                'password' => Hash::make('password'),
                'role'     => 'livreur',
            ],
        ];

        foreach ($users as $userData) {
            $role = $userData['role'];
            unset($userData['role']);

            $user = User::firstOrCreate(
                ['email' => $userData['email']],
                $userData
            );

            $user->syncRoles([$role]);
        }

        // ── 3. Seeder des chantiers ───────────────────────────
        $this->call(ChantierSeeder::class);
    }
}