<?php

use App\Models\Fournisseur;

$fournisseurs = [
    ['nom' => 'LAFARGE HOLCIM MAROC', 'ice' => '001234567000001', 'rc' => 'RC-CAS-12345', 'telephone' => '+212522234567', 'email' => 'commandes@lafargeholcim.ma', 'adresse' => 'Km 7, Route de Rabat', 'ville' => 'Casablanca', 'delai_livraison_jours' => 3, 'actif' => true, 'notes' => 'Ciment et beton pret a emploi. Tarifs negocies annuellement.'],
    ['nom' => 'CIMENTS DU MAROC', 'ice' => '001234567000002', 'rc' => 'RC-CAS-22345', 'telephone' => '+212522345678', 'email' => 'ventes@cimentsdumaroc.ma', 'adresse' => '23 Bd Zerktouni', 'ville' => 'Casablanca', 'delai_livraison_jours' => 4, 'actif' => true, 'notes' => 'CPJ 35 et CPJ 45. Livraison vrac ou sacs.'],
    ['nom' => 'BRIQUE ET BLOC SARL', 'ice' => '002345678000001', 'rc' => 'RC-RAB-33456', 'telephone' => '+212537456789', 'email' => 'contact@briqueterie-rabat.ma', 'adresse' => 'Zone Industrielle Ain Aouda', 'ville' => 'Rabat', 'delai_livraison_jours' => 2, 'actif' => true, 'notes' => 'Briques, blocs beton, hourdis. Stock permanent.'],
    ['nom' => 'GRANULATS DU SUD', 'ice' => '003456789000001', 'rc' => 'RC-MAR-44567', 'telephone' => '+212524567890', 'email' => 'granulats.sud@gmail.com', 'adresse' => 'Route de Taroudant, Km 12', 'ville' => 'Marrakech', 'delai_livraison_jours' => 5, 'actif' => true, 'notes' => 'Sable, gravier, tout-venant. Certificats qualite disponibles.'],
    ['nom' => 'ACIER ATLAS SARL', 'ice' => '004567890000001', 'rc' => 'RC-FES-55678', 'telephone' => '+212535678901', 'email' => 'ventes@acieratlas.ma', 'adresse' => 'Zone Industrielle Sidi Brahim', 'ville' => 'Fes', 'delai_livraison_jours' => 7, 'actif' => true, 'notes' => 'Rond a beton HA, treillis soude. Normes NM ISO.'],
    ['nom' => 'SONASID DISTRIBUTION', 'ice' => '004567890000002', 'rc' => 'RC-CAS-56789', 'telephone' => '+212522789012', 'email' => 'distribution@sonasid.ma', 'adresse' => 'Route Cotiere, Ain Sebaa', 'ville' => 'Casablanca', 'delai_livraison_jours' => 5, 'actif' => true, 'notes' => 'Acier lamine, profiles metalliques, toles.'],
    ['nom' => 'MAGHREB PLOMBERIE', 'ice' => '005678901000001', 'rc' => 'RC-CAS-66789', 'telephone' => '+212522789013', 'email' => 'devis@maghrebplomberie.ma', 'adresse' => 'Quartier Industriel Ain Sebaa', 'ville' => 'Casablanca', 'delai_livraison_jours' => 3, 'actif' => true, 'notes' => 'Tubes PVC, PPR, raccords, robinetterie. Distributeur Wavin.'],
    ['nom' => 'SANITEC MAROC', 'ice' => '006789012000001', 'rc' => 'RC-RAB-77890', 'telephone' => '+212537890123', 'email' => 'info@sanitecmaroc.ma', 'adresse' => 'Hay Ryad, Lot 45', 'ville' => 'Rabat', 'delai_livraison_jours' => 5, 'actif' => true, 'notes' => 'Appareils sanitaires, carrelage, faience. Showroom disponible.'],
    ['nom' => 'ELEC BATIMENT NORD', 'ice' => '007890123000001', 'rc' => 'RC-TAN-88901', 'telephone' => '+212539901234', 'email' => 'elec.nord@yahoo.fr', 'adresse' => 'Zone Franche, Bloc C', 'ville' => 'Tanger', 'delai_livraison_jours' => 6, 'actif' => true, 'notes' => 'Cablage, tableaux electriques, luminaires. Distributeur Schneider.'],
    ['nom' => 'MAROC CABLES', 'ice' => '008901234000001', 'rc' => 'RC-CAS-99012', 'telephone' => '+212522012345', 'email' => 'commercial@maroccables.ma', 'adresse' => '15 Rue de Industrie, Ain Sebaa', 'ville' => 'Casablanca', 'delai_livraison_jours' => 4, 'actif' => true, 'notes' => 'Cables U1000, H07, gaines, chemins de cables.'],
    ['nom' => 'BOIS ET MENUISERIE DU MAROC', 'ice' => '009012345000001', 'rc' => 'RC-KEN-10123', 'telephone' => '+212537123456', 'email' => 'ventes@bmm.ma', 'adresse' => 'Route Nationale 1, Km 30', 'ville' => 'Kenitra', 'delai_livraison_jours' => 10, 'actif' => true, 'notes' => 'Bois de charpente, contreplaque, panneaux MDF.'],
    ['nom' => 'ATLAS MENUISERIE ALU', 'ice' => '010123456000001', 'rc' => 'RC-MAR-21234', 'telephone' => '+212524234567', 'email' => 'devis@atlasalu.ma', 'adresse' => 'Zone Industrielle Mhamid', 'ville' => 'Marrakech', 'delai_livraison_jours' => 14, 'actif' => true, 'notes' => 'Portes et fenetres aluminium, volets roulants, double vitrage.'],
    ['nom' => 'COLORMAROC', 'ice' => '011234567000001', 'rc' => 'RC-CAS-32345', 'telephone' => '+212522345679', 'email' => 'pro@colormaroc.ma', 'adresse' => 'Bd Emile Zola, Casablanca', 'ville' => 'Casablanca', 'delai_livraison_jours' => 2, 'actif' => true, 'notes' => 'Peintures interieur/exterieur, enduits, impermeabilisants.'],
    ['nom' => 'CARRELAGES MOSAIC', 'ice' => '012345678000001', 'rc' => 'RC-SAL-43456', 'telephone' => '+212537456790', 'email' => 'commande@mosaiccarrelage.ma', 'adresse' => 'Hay Karima, Route de Casablanca', 'ville' => 'Sale', 'delai_livraison_jours' => 3, 'actif' => true, 'notes' => 'Carrelage sol/mur, zellige artisanal, mosaique. Import Espagne.'],
    ['nom' => 'LOCATION ENGINS BTP SARL', 'ice' => '013456789000001', 'rc' => 'RC-CAS-54567', 'telephone' => '+212661567890', 'email' => 'location@enginsbtp.ma', 'adresse' => 'Route de Aeroport, Km 5', 'ville' => 'Casablanca', 'delai_livraison_jours' => 1, 'actif' => true, 'notes' => 'Location grue, pelleteuse, betonniere, nacelle. Devis sous 24h.'],
    ['nom' => 'MANAR TRANSPORT BTP', 'ice' => '014567890000001', 'rc' => 'RC-FES-65678', 'telephone' => '+212664678901', 'email' => 'transport@manar-btp.ma', 'adresse' => 'Av. des FAR, Imm. Rachid', 'ville' => 'Fes', 'delai_livraison_jours' => 1, 'actif' => true, 'notes' => 'Transport materiaux, bennes, camions-grue. Zone Centre et Nord.'],
    ['nom' => 'QUINCAILLERIE ATLAS', 'ice' => '015678901000001', 'rc' => 'RC-RAB-76789', 'telephone' => '+212537789012', 'email' => 'atlas.quincaillerie@gmail.com', 'adresse' => 'Souika, Medina', 'ville' => 'Rabat', 'delai_livraison_jours' => 1, 'actif' => true, 'notes' => 'Visserie, chevilles, outils, EPI chantier. Livraison express Rabat-Sale.'],
    ['nom' => 'TECHNI-BUILD MAROC', 'ice' => '016789012000001', 'rc' => 'RC-CAS-87890', 'telephone' => '+212522890123', 'email' => 'info@technibuild.ma', 'adresse' => 'Twin Center, Tour A, Bureau 12', 'ville' => 'Casablanca', 'delai_livraison_jours' => 5, 'actif' => true, 'notes' => 'Etancheite, membranes bitumineuses, produits speciaux.'],
    ['nom' => 'ANCIENNE CARRIERE ZEMMOURI', 'ice' => '017890123000001', 'rc' => 'RC-MED-98901', 'telephone' => '+212535901234', 'email' => null, 'adresse' => 'Carriere Ain Taoujdate', 'ville' => 'Meknes', 'delai_livraison_jours' => 7, 'actif' => false, 'notes' => 'Ferme depuis janvier 2024. Ne pas commander.'],
];

$created = 0;
$skipped = 0;

foreach ($fournisseurs as $data) {
    if (!Fournisseur::where('ice', $data['ice'])->exists()) {
        Fournisseur::create($data);
        $created++;
    } else {
        $skipped++;
    }
}

echo "\n✅ $created fournisseurs crees, $skipped ignores (deja existants).\n";