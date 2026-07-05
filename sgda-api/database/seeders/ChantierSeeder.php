content = """<?php
// database/seeders/ChantierSeeder.php

namespace Database\\Seeders;

use Illuminate\\Database\\Seeder;
use Illuminate\\Support\\Facades\\DB;

class ChantierSeeder extends Seeder
{
    public function run(): void
    {
        $chantiers = [
            ['nom' => 'Residence Al Firdaws', 'code' => 'CHT-001', 'localisation' => 'Bd Zerktouni, Maarif, Casablanca', 'latitude' => 33.5887, 'longitude' => -7.6114, 'statut' => 'en_cours', 'date_debut' => '2024-01-15', 'date_fin' => '2025-12-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Hopital Regional Ibn Sina', 'code' => 'CHT-002', 'localisation' => 'Av. Ibn Sina, Agdal, Rabat', 'latitude' => 34.0081, 'longitude' => -6.8539, 'statut' => 'en_cours', 'date_debut' => '2023-06-01', 'date_fin' => '2026-06-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Autoroute Tanger-Tetouan', 'code' => 'CHT-003', 'localisation' => 'RN 1 km 15, Tanger', 'latitude' => 35.7595, 'longitude' => -5.8340, 'statut' => 'en_cours', 'date_debut' => '2023-03-01', 'date_fin' => '2025-09-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Centre Commercial Anfa Place', 'code' => 'CHT-004', 'localisation' => 'Bd de la Corniche, Ain Diab, Casablanca', 'latitude' => 33.5963, 'longitude' => -7.6833, 'statut' => 'termine', 'date_debut' => '2022-01-01', 'date_fin' => '2024-06-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Ecole Primaire Al Massira', 'code' => 'CHT-005', 'localisation' => 'Av. Al Massira, Gueliz, Marrakech', 'latitude' => 31.6340, 'longitude' => -8.0089, 'statut' => 'termine', 'date_debut' => '2023-09-01', 'date_fin' => '2024-08-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Residence Les Jardins de Fes', 'code' => 'CHT-006', 'localisation' => 'Route de Sefrou km 3, Fes', 'latitude' => 34.0181, 'longitude' => -4.9998, 'statut' => 'en_cours', 'date_debut' => '2024-03-01', 'date_fin' => '2026-03-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Port de Plaisance Agadir', 'code' => 'CHT-007', 'localisation' => 'Port Agadir, Agadir', 'latitude' => 30.4278, 'longitude' => -9.6176, 'statut' => 'en_cours', 'date_debut' => '2023-11-01', 'date_fin' => '2026-12-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Mosquee Hassan II Extension', 'code' => 'CHT-008', 'localisation' => 'Bd de la Corniche, Casablanca', 'latitude' => 33.6086, 'longitude' => -7.6320, 'statut' => 'en_cours', 'date_debut' => '2024-05-01', 'date_fin' => '2027-04-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Immeuble de Bureaux Twin Center', 'code' => 'CHT-009', 'localisation' => 'Av. Annakhil, Hay Riad, Rabat', 'latitude' => 33.9716, 'longitude' => -6.8498, 'statut' => 'termine', 'date_debut' => '2022-06-01', 'date_fin' => '2024-05-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Complexe Sportif Marrakech', 'code' => 'CHT-010', 'localisation' => 'Route de Ourika, Marrakech', 'latitude' => 31.6011, 'longitude' => -8.0600, 'statut' => 'en_cours', 'date_debut' => '2024-01-01', 'date_fin' => '2025-11-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Usine Agroalimentaire Meknes', 'code' => 'CHT-011', 'localisation' => 'Zone Industrielle Mejjate, Meknes', 'latitude' => 33.8731, 'longitude' => -5.5407, 'statut' => 'en_cours', 'date_debut' => '2023-08-01', 'date_fin' => '2025-07-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Residence Bab Tanger', 'code' => 'CHT-012', 'localisation' => 'Av. Mohammed VI, Tanger', 'latitude' => 35.7673, 'longitude' => -5.7995, 'statut' => 'en_cours', 'date_debut' => '2024-02-01', 'date_fin' => '2026-01-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Lycee Technique Agadir', 'code' => 'CHT-013', 'localisation' => 'Hay Dakhla, Agadir', 'latitude' => 30.4050, 'longitude' => -9.5820, 'statut' => 'termine', 'date_debut' => '2023-01-01', 'date_fin' => '2024-03-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Pont de Oued Bouregreg', 'code' => 'CHT-014', 'localisation' => 'Oued Bouregreg, Rabat', 'latitude' => 34.0209, 'longitude' => -6.8277, 'statut' => 'en_cours', 'date_debut' => '2023-04-01', 'date_fin' => '2026-04-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Hotel Sofitel Fes', 'code' => 'CHT-015', 'localisation' => 'Av. Lalla Meryem, Fes', 'latitude' => 34.0433, 'longitude' => -5.0006, 'statut' => 'termine', 'date_debut' => '2022-03-01', 'date_fin' => '2024-02-29', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Zone Logistique Kenitra', 'code' => 'CHT-016', 'localisation' => 'Zone Franche Kenitra, Kenitra', 'latitude' => 34.2610, 'longitude' => -6.5802, 'statut' => 'en_cours', 'date_debut' => '2024-04-01', 'date_fin' => '2026-03-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Residence Al Mazar Oujda', 'code' => 'CHT-017', 'localisation' => 'Bd Mohammed VI, Oujda', 'latitude' => 34.6814, 'longitude' => -1.9086, 'statut' => 'en_cours', 'date_debut' => '2024-06-01', 'date_fin' => '2026-05-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Clinique Privee Atlas Marrakech', 'code' => 'CHT-018', 'localisation' => 'Av. de France, Gueliz, Marrakech', 'latitude' => 31.6257, 'longitude' => -8.0007, 'statut' => 'en_cours', 'date_debut' => '2023-10-01', 'date_fin' => '2025-09-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Stade Municipal Tetouan', 'code' => 'CHT-019', 'localisation' => 'Route de Ceuta, Tetouan', 'latitude' => 35.5784, 'longitude' => -5.3726, 'statut' => 'termine', 'date_debut' => '2022-09-01', 'date_fin' => '2024-08-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Residence Marina Safi', 'code' => 'CHT-020', 'localisation' => 'Corniche de Safi, Safi', 'latitude' => 32.2994, 'longitude' => -9.2372, 'statut' => 'en_cours', 'date_debut' => '2024-07-01', 'date_fin' => '2026-06-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Centrale Solaire Ouarzazate', 'code' => 'CHT-021', 'localisation' => 'Km 10 Route Agdz, Ouarzazate', 'latitude' => 30.9335, 'longitude' => -6.9370, 'statut' => 'en_cours', 'date_debut' => '2023-05-01', 'date_fin' => '2026-05-31', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Residence Palmeraie Rabat', 'code' => 'CHT-022', 'localisation' => 'Route de Zaer km 5, Rabat', 'latitude' => 33.9411, 'longitude' => -6.9199, 'statut' => 'en_cours', 'date_debut' => '2024-02-15', 'date_fin' => '2026-02-28', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Centre Formation OFPPT Sale', 'code' => 'CHT-023', 'localisation' => 'Hay Salam, Sale', 'latitude' => 34.0365, 'longitude' => -6.7980, 'statut' => 'termine', 'date_debut' => '2023-02-01', 'date_fin' => '2024-04-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Immeuble Mixte Al Hoceima', 'code' => 'CHT-024', 'localisation' => 'Av. Mohammed V, Al Hoceima', 'latitude' => 35.2517, 'longitude' => -3.9372, 'statut' => 'en_cours', 'date_debut' => '2024-05-01', 'date_fin' => '2026-04-30', 'created_at' => now(), 'updated_at' => now()],
            ['nom' => 'Plateforme Industrielle Berrechid', 'code' => 'CHT-025', 'localisation' => 'Zone Industrielle Berrechid, Berrechid', 'latitude' => 33.2653, 'longitude' => -7.5878, 'statut' => 'en_cours', 'date_debut' => '2023-09-01', 'date_fin' => '2025-08-31', 'created_at' => now(), 'updated_at' => now()],
        ];

        DB::table('chantiers')->insert($chantiers);
    }
}
