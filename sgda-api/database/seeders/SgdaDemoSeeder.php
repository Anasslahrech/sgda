<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Fournisseur;
use App\Models\Chantier;
use App\Models\DemachandeAchat;
use App\Models\BonCommande;
use App\Models\Paiement;
use App\Models\Cheque;
use App\Models\BonLivraison;
use App\Models\Facture;

class SgdaDemoSeeder extends Seeder
{
    private User $chefChantier;
    private User $magasinier;
    private User $comptable;
    private $fournisseurs;
    private $chantiers;

    public function run(): void
    {
        $this->chefChantier = User::role('chef_chantier')->first();
        $this->magasinier   = User::role('magasinier')->first();
        $this->comptable    = User::role('comptable')->first();

        if (!$this->chefChantier || !$this->magasinier || !$this->comptable) {
            $this->command->error('Rôles manquants : vérifie que chef_chantier, magasinier et comptable existent.');
            return;
        }

        $this->fournisseurs = Fournisseur::all()->isEmpty() ? $this->seedFournisseurs() : Fournisseur::all();
        $this->chantiers    = Chantier::all()->isEmpty() ? $this->seedChantiers() : Chantier::all();

        DB::transaction(function () {
            $this->nettoyer();

            // 1. DA encore en attente de validation (pas de BC)
            $this->creerDA('Ciment CPJ45', 'Pour fondations bloc B', 18000, 'soumis');
            $this->creerDA('Acier HA8', 'Ferraillage poteaux', 32000, 'soumis');

            // 2. DA rejetée
            $this->creerDA('Location grue', 'Demande hors budget', 95000, 'rejete', motif: 'Budget chantier dépassé ce trimestre.');

            // 3. BC validé, en attente de paiement
            $this->fluxComplet('Sable de construction', 'Fourniture sable 0/4', 45000, etape: 'valide');

            // 4. BC payé en espèces (facture encore en_attente — comportement normal de l'app)
            $this->fluxComplet('Briques creuses 20x20', 'Murs extérieurs', 28000, etape: 'espece');

            // 5. BC payé par virement
            $this->fluxComplet('Carrelage grès cérame', 'Revêtement sols étage 1', 67000, etape: 'virement');

            // 6. BC payé par chèque, en attente d'encaissement
            $this->fluxComplet('Bois de coffrage', 'Coffrage dalle RDC', 22000, etape: 'cheque_attente');

            // 7. BC payé par chèque, encaissé → cycle complet terminé
            $this->fluxComplet('Peinture façade', 'Finition extérieure bloc A', 31000, etape: 'cheque_encaisse');

            // 8. BL réceptionné (cycle vraiment bouclé, débloqué + reçu)
            $this->fluxComplet('Plomberie PVC', 'Évacuations sanitaires', 14500, etape: 'livre');
        });

        $this->command->info('SgdaDemoSeeder terminé : données cohérentes de bout en bout.');
    }

    // ── Helpers de flux ──────────────────────────────────────────

    private function fluxComplet(string $objet, string $description, float $montantHt, string $etape): void
    {
        $da = $this->creerDA($objet, $description, $montantHt, 'valide');
        $f  = $this->fournisseurs->random();
        $c  = $this->chantiers->random();

        $tva = 20;
        $bc = BonCommande::create([
            'demande_id'            => $da->id,
            'user_id'               => $this->chefChantier->id,
            'client_nom'            => config('app.company_name', 'FTPR-SARL'),
            'client_adresse'        => config('app.company_address', ''),
            'date_bc'               => now()->subDays(rand(5, 20))->toDateString(),
            'chantier'              => $c->nom,
            'chef_chantier'         => $this->chefChantier->name,
            'reference'             => BonCommande::genererReference(),
            'fournisseur'           => $f->nom,
            'fournisseur_id'        => $f->id,
            'adresse_fournisseur'   => $f->adresse,
            'montant_ht'            => $montantHt,
            'tva'                   => $tva,
            'montant_ttc'           => round($montantHt * (1 + $tva / 100), 2),
            'statut'                => 'valide',
            'valide_par'            => $this->magasinier->id,
            'date_livraison_prevue' => now()->addDays(rand(3, 15))->toDateString(),
        ]);

        if ($etape === 'valide') return; // s'arrête ici, en attente de paiement

        // ── Paiement selon le type demandé ──
        if ($etape === 'espece') {
            $this->payerEspeces($bc);
        } elseif ($etape === 'virement') {
            $this->payerVirement($bc);
        } elseif (in_array($etape, ['cheque_attente', 'cheque_encaisse', 'livre'])) {
            $cheque = $this->payerCheque($bc);
            if (in_array($etape, ['cheque_encaisse', 'livre'])) {
                $this->encaisserCheque($cheque);
            }
        }

        if ($etape === 'livre') {
            $bl = BonLivraison::where('bon_commande_id', $bc->id)->first();
            $bl?->update([
                'statut'        => 'recu',
                'date_reception'=> now()->toDateString(),
                'recu_par'      => $this->magasinier->id,
                'depart'        => $f->ville ?? 'Casablanca',
                'transporteur'  => 'Transport ' . $f->nom,
                'matricule'     => strtoupper(substr(md5($bc->id), 0, 6)) . '-A-' . rand(1, 9),
            ]);
        }
    }

    private function creerDA(string $objet, string $description, float $montant, string $statut, ?string $motif = null): DemachandeAchat
    {
        $count = DemachandeAchat::count() + 1;
        return DemachandeAchat::create([
            'user_id'         => $this->chefChantier->id,
            'reference'       => 'DA-' . now()->year . '-' . str_pad($count, 4, '0', STR_PAD_LEFT),
            'objet'           => $objet,
            'description'     => $description,
            'montant_estime'  => $montant,
            'statut'          => $statut,
            'chantier_id'     => $this->chantiers->isNotEmpty() ? $this->chantiers->random()->id : null,
            'valide_par'      => $statut !== 'soumis' ? $this->magasinier->id : null,
            'date_validation' => $statut !== 'soumis' ? now()->subDays(rand(1, 10)) : null,
            'motif_rejet'     => $motif,
        ]);
    }

    private function payerEspeces(BonCommande $bc): void
    {
        Paiement::create([
            'bon_commande_id'    => $bc->id,
            'user_id'            => $this->comptable->id,
            'montant'            => $bc->montant_ttc,
            'type_paiement'      => 'espece',
            'reference_paiement' => 'ESP-' . strtoupper(uniqid()),
            'date_paiement'      => now()->subDays(rand(1, 8))->toDateString(),
            'statut'             => 'approuve',
        ]);
        $this->genererFactureEtBL($bc, 'Espèces');
        $bc->update(['statut' => 'en_cours']);
    }

    private function payerVirement(BonCommande $bc): void
    {
        $ref = 'VIR-' . strtoupper(uniqid());
        Paiement::create([
            'bon_commande_id'    => $bc->id,
            'user_id'            => $this->comptable->id,
            'montant'            => $bc->montant_ttc,
            'type_paiement'      => 'virement',
            'reference_paiement' => $ref,
            'date_paiement'      => now()->subDays(rand(1, 8))->toDateString(),
            'notes'              => "Bénéficiaire: {$bc->fournisseur} — Compte: 0123456789 — Banque: Chaabi Bank",
            'statut'             => 'approuve',
        ]);
        $this->genererFactureEtBL($bc, "Virement {$ref}");
        $bc->update(['statut' => 'en_cours']);
    }

    private function payerCheque(BonCommande $bc): Cheque
    {
        $numero = (string) rand(1000000, 9999999);

        $paiement = Paiement::create([
            'bon_commande_id'    => $bc->id,
            'user_id'            => $this->comptable->id,
            'montant'            => $bc->montant_ttc,
            'type_paiement'      => 'cheque',
            'reference_paiement' => 'CHQ-' . $numero,
            'date_paiement'      => now()->subDays(rand(1, 8))->toDateString(),
            'notes'              => "Bénéficiaire: {$bc->fournisseur} — Banque: Chaabi Bank — N° Chèque: {$numero}",
            'statut'             => 'en_attente',
        ]);

        $cheque = Cheque::create([
            'bon_commande_id' => $bc->id,
            'paiement_id'     => $paiement->id,
            'numero_cheque'   => $numero,
            'banque'          => 'Chaabi Bank',
            'montant'         => $bc->montant_ttc,
            'beneficiaire'    => $bc->fournisseur,
            'date_emission'   => now()->subDays(rand(1, 8))->toDateString(),
            'date_echeance'   => now()->addDays(30)->toDateString(),
            'statut'          => 'en_attente',
        ]);

        $this->genererFactureEtBL($bc, "Chèque {$numero}");
        $bc->update(['statut' => 'en_cours']);

        return $cheque;
    }

    private function encaisserCheque(Cheque $cheque): void
    {
        $cheque->update([
            'statut'            => 'encaisse',
            'date_encaissement' => now()->subDays(rand(0, 3))->toDateString(),
            'encaisse_par'      => $this->comptable->id,
        ]);

        if ($cheque->paiement_id) {
            Paiement::where('id', $cheque->paiement_id)->update([
                'statut'           => 'approuve',
                'approuve_par'     => $this->comptable->id,
                'date_approbation' => now(),
            ]);
        }

        Facture::where('bon_commande_id', $cheque->bon_commande_id)->latest()->first()?->update([
            'statut'        => 'payee',
            'date_paiement' => now()->toDateString(),
        ]);
    }

    private function genererFactureEtBL(BonCommande $bc, string $origine): void
    {
        $countF = Facture::count() + 1;
        Facture::create([
            'bon_commande_id' => $bc->id,
            'numero_facture'  => 'FACT-' . now()->year . '-' . str_pad($countF, 4, '0', STR_PAD_LEFT),
            'fournisseur'     => $bc->fournisseur,
            'montant_ht'      => $bc->montant_ht,
            'tva'             => $bc->tva,
            'montant_ttc'     => $bc->montant_ttc,
            'date_facture'    => now()->toDateString(),
            'statut'          => 'en_attente',
            'notes'           => "Générée automatiquement depuis BC {$bc->reference} — {$origine}",
        ]);

        BonLivraison::create([
            'bon_commande_id' => $bc->id,
            'reference'       => BonLivraison::genererReference(),
            'statut'          => 'bloque',
            'date_livraison'  => $bc->date_livraison_prevue,
            'observations'    => "BL généré automatiquement lors du paiement : {$origine}",
        ]);
    }

    // ── Données de base si vides ─────────────────────────────────

    private function seedFournisseurs()
    {
        $data = [
            ['nom' => 'BRIQUE ET BLOC SARL',      'ville' => 'Casablanca', 'ice' => '001234567000045', 'delai_livraison_jours' => 5],
            ['nom' => 'BOIS ET MENUISERIE DU MAROC','ville' => 'Salé',     'ice' => '001234568000046', 'delai_livraison_jours' => 7],
            ['nom' => 'CARRELAGE EXPRESS',         'ville' => 'Rabat',     'ice' => '001234569000047', 'delai_livraison_jours' => 4],
            ['nom' => 'SABLES & GRAVIERS ATLAS',   'ville' => 'Kénitra',   'ice' => '001234570000048', 'delai_livraison_jours' => 3],
        ];
        foreach ($data as $d) {
            Fournisseur::create($d + ['actif' => true, 'adresse' => $d['ville'] . ', Maroc']);
        }
        return Fournisseur::all();
    }

    private function seedChantiers()
    {
        $data = [
            ['nom' => 'Immeuble Mixte Al Hoceima', 'code' => 'CH-001', 'statut' => 'actif'],
            ['nom' => 'Residence Al Firdaws',      'code' => 'CH-002', 'statut' => 'actif'],
        ];
        foreach ($data as $d) {
            Chantier::create($d + ['localisation' => 'Maroc', 'date_debut' => now()->subMonths(3)]);
        }
        return Chantier::all();
    }

    // ── Nettoyage avant reseed ───────────────────────────────────

    private function nettoyer(): void
    {
        DB::table('cheques')->delete();
        DB::table('paiements')->delete();
        DB::table('bons_livraison')->delete();
        DB::table('factures')->delete();
        DB::table('bons_commande')->delete();
        DB::table('demandes_achat')->delete();
    }
}