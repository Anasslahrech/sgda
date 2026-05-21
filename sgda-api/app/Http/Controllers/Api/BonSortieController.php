<?php
// app/Http/Controllers/Api/BonSortieController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BonSortie;

class BonSortieController extends Controller
{
    public function index()
    {
        $bons = BonSortie::with([
            'bonLivraison',
            'bonCommande',
            'generePar',
        ])->latest()->paginate(15);

        return response()->json($bons);
    }

    public function show(BonSortie $bonSortie)
    {
        return response()->json($bonSortie->load([
            'bonLivraison',
            'bonCommande',
            'generePar',
        ]));
    }
}