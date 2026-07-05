<?php
namespace App\Broadcasting;

use App\Models\BonLivraison;
use App\Models\User;

class LivraisonChannel
{
    public function join(User $user, BonLivraison $bonLivraison): array|bool
    {
        // Chef chantier, admin, magasinier, livreur assigné → accès autorisé
        $rolesAutorises = ['admin', 'chef_chantier', 'magasinier', 'livreur', 'directeur'];
        
        if (in_array($user->role, $rolesAutorises)) {
            return [
                'id'   => $user->id,
                'nom'  => $user->name,
                'role' => $user->role,
            ];
        }
        return false;
    }
}
