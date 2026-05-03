<?php
// ============================================================
// BonCommandeController.php
// ============================================================
namespace App\Http\Controllers\Api;
 
use App\Http\Controllers\Controller;
use App\Models\BonCommande;
use App\Models\BonLivraison;
use App\Models\Facture;
use Illuminate\Http\Request;
 
class BonCommandeController extends Controller
{
    public function index(Request $request)
    {
        $user  = $request->user();
        $query = BonCommande::with('demande', 'acheteur');
 
        if ($user->hasRole('acheteur')) {
            $query->where('user_id', $user->id);
        }
 
        return response()->json($query->latest()->paginate(15));
    }
 
    public function store(Request $request)
    {
        $v = $request->validate([
            'demande_id'            => 'required|exists:demandes_achat,id',
            'fournisseur'           => 'required|string|max:255',
            'adresse_fournisseur'   => 'nullable|string',
            'montant_ht'            => 'required|numeric|min:0',
            'tva'                   => 'nullable|numeric|min:0|max:100',
            'date_livraison_prevue' => 'nullable|date',
            'notes'                 => 'nullable|string',
        ]);
 
        $tva         = $v['tva'] ?? 20;
        $montant_ttc = round($v['montant_ht'] * (1 + $tva / 100), 2);
 
        $bc = BonCommande::create([
            ...$v,
            'user_id'     => $request->user()->id,
            'reference'   => BonCommande::genererReference(),
            'tva'         => $tva,
            'montant_ttc' => $montant_ttc,
        ]);
 
        return response()->json(['message' => 'Bon de commande créé.', 'bon_commande' => $bc], 201);
    }
 
    public function show(BonCommande $bonCommande)
    {
        return response()->json($bonCommande->load('demande', 'acheteur', 'bonsLivraison', 'paiements', 'factures'));
    }
 
    public function update(Request $request, BonCommande $bonCommande)
    {
        $v = $request->validate([
            'fournisseur'           => 'sometimes|string|max:255',
            'montant_ht'            => 'sometimes|numeric|min:0',
            'tva'                   => 'sometimes|numeric|min:0|max:100',
            'date_livraison_prevue' => 'nullable|date',
            'notes'                 => 'nullable|string',
        ]);
 
        if (isset($v['montant_ht']) || isset($v['tva'])) {
            $ht  = $v['montant_ht'] ?? $bonCommande->montant_ht;
            $tva = $v['tva'] ?? $bonCommande->tva;
            $v['montant_ttc'] = round($ht * (1 + $tva / 100), 2);
        }
 
        $bonCommande->update($v);
        return response()->json(['message' => 'Bon de commande mis à jour.', 'bon_commande' => $bonCommande]);
    }
 
    public function destroy(BonCommande $bonCommande)
    {
        $bonCommande->delete();
        return response()->json(['message' => 'Bon de commande supprimé.']);
    }
 
    public function genererFacture(BonCommande $bonCommande)
    {
        $count   = Facture::count() + 1;
        $facture = Facture::create([
            'bon_commande_id' => $bonCommande->id,
            'numero_facture'  => 'FACT-' . date('Y') . '-' . str_pad($count, 4, '0', STR_PAD_LEFT),
            'fournisseur'     => $bonCommande->fournisseur,
            'montant_ht'      => $bonCommande->montant_ht,
            'tva'             => $bonCommande->tva,
            'montant_ttc'     => $bonCommande->montant_ttc,
            'date_facture'    => now()->toDateString(),
            'statut'          => 'en_attente',
        ]);
 
        return response()->json(['message' => 'Facture générée.', 'facture' => $facture], 201);
    }
 
    public function genererBonLivraison(BonCommande $bonCommande)
    {
        $bl = BonLivraison::create([
            'bon_commande_id' => $bonCommande->id,
            'reference'       => BonLivraison::genererReference(),
            'statut'          => 'bloque',
            'date_livraison'  => $bonCommande->date_livraison_prevue,
        ]);
 
        return response()->json(['message' => 'Bon de livraison généré.', 'bon_livraison' => $bl], 201);
    }
}
 