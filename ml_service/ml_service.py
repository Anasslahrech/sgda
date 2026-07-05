import os, glob, joblib, math
import pandas as pd
import numpy as np
from flask import Flask, request, jsonify
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import mean_absolute_error, r2_score

# ─────────────────────────────────────────────────────────────
# COORDONNÉES GPS DES VILLES MAROCAINES
# ─────────────────────────────────────────────────────────────
VILLES_COORDS = {
    'Casablanca' : (33.5731, -7.5898),
    'Rabat'      : (34.0209, -6.8416),
    'Marrakech'  : (31.6295, -7.9811),
    'Agadir'     : (30.4278, -9.5981),
    'Tanger'     : (35.7595, -5.8340),
    'Fès'        : (34.0181, -5.0078),
    'Oujda'      : (34.6814, -1.9086),
    'Meknès'     : (33.8935, -5.5547),
    'Laâyoune'   : (27.1253, -13.1625),
    'Dakhla'     : (23.6848, -15.9571),
    'Kénitra'    : (34.2610, -6.5802),
    'Tétouan'    : (35.5785, -5.3684),
    'Safi'       : (32.2994, -9.2372),
    'El Jadida'  : (33.2549, -8.5078),
    'Beni Mellal': (32.3373, -6.3498),
    'Nador'      : (35.1681, -2.9335),
    'Settat'     : (33.0014, -7.6194),
    'Berrechid'  : (33.2655, -7.5880),
    'Khouribga'  : (32.8811, -6.9063),
    'Mohammedia' : (33.6866, -7.3831),
}

# ─────────────────────────────────────────────────────────────
# COEFFICIENT DE MAJORATION PAR RÉGION (surcoût logistique)
# ─────────────────────────────────────────────────────────────
COEF_REGION = {
    'Casablanca' : 1.00,
    'Rabat'      : 1.02,
    'Tanger'     : 1.05,
    'Marrakech'  : 1.04,
    'Agadir'     : 1.06,
    'Fès'        : 1.03,
    'Meknès'     : 1.03,
    'Kénitra'    : 1.02,
    'Mohammedia' : 1.01,
    'El Jadida'  : 1.04,
    'Safi'       : 1.05,
    'Beni Mellal': 1.06,
    'Settat'     : 1.03,
    'Berrechid'  : 1.02,
    'Khouribga'  : 1.05,
    'Tétouan'    : 1.06,
    'Nador'      : 1.07,
    'Oujda'      : 1.07,
    'Laâyoune'   : 1.20,
    'Dakhla'     : 1.35,
}

# Coût MO MAD/jour — utilisé comme signal de niveau de vie région
COUT_MO_REGION = {
    'Casablanca' : 280, 'Rabat': 265, 'Tanger': 255, 'Marrakech': 230,
    'Agadir': 220, 'Fès': 210, 'Meknès': 205, 'Kénitra': 215,
    'Mohammedia': 260, 'El Jadida': 200, 'Safi': 195, 'Beni Mellal': 190,
    'Settat': 195, 'Berrechid': 210, 'Khouribga': 200, 'Tétouan': 220,
    'Nador': 205, 'Oujda': 195, 'Laâyoune': 320, 'Dakhla': 380,
}

# Coût transport MAD/km/tonne
COUT_TRANSPORT_MAD_KM_TONNE = 2.8

# ─────────────────────────────────────────────────────────────
# PRIX UNITAIRES RÉELS MAD — ce sont les prix de marché des articles
# Le ML va prédire : montant_commande = f(qté, pu, distance, région, ...)
# ─────────────────────────────────────────────────────────────
PRIX_ARTICLES_MAD = {
    'Ciment Portland 50kg'   : (65,   85,   'Matériaux'),
    'Sable de construction'  : (120,  200,  'Matériaux'),
    'Gravier 10/25'          : (150,  250,  'Matériaux'),
    'Brique creuse 8T'       : (2.5,  4.5,  'Matériaux'),
    'Fer à béton HA 12mm'    : (9,    13,   'Matériaux'),
    'Bois coffrage'          : (55,   90,   'Matériaux'),
    'Enduit ciment 25kg'     : (45,   70,   'Matériaux'),
    'Carrelage sol 60x60'    : (120,  350,  'Matériaux'),
    'Peinture intérieure'    : (35,   80,   'Matériaux'),
    'Tuyau PVC 100mm'        : (28,   55,   'Matériaux'),
    'Câble électrique 2.5mm' : (8,    18,   'Matériaux'),
    'Porte intérieure'       : (900,  3500, 'Matériaux'),
    'Fenêtre aluminium'      : (850,  2200, 'Matériaux'),
    'Ouvrier manœuvre'       : (120,  180,  "Main d'œuvre"),
    'Maçon qualifié'         : (250,  400,  "Main d'œuvre"),
    'Chef équipe BTP'        : (450,  700,  "Main d'œuvre"),
    'Grue mobile'            : (3500, 8000, 'Équipement'),
    'Bétonnière 350L'        : (400,  900,  'Équipement'),
    'Camion benne 10T'       : (600,  1400, 'Transport'),
    'Livraison matériaux'    : (350,  800,  'Transport'),
}

ALL_TYPES      = ['Résidentiel', 'Commercial', 'Industriel', 'Infrastructure', 'Rénovation']
ALL_CATEGORIES = ['Matériaux', "Main d'œuvre", 'Équipement', 'Transport']
ALL_VILLES     = list(VILLES_COORDS.keys())

# ─────────────────────────────────────────────────────────────
# FEATURES — centrées sur la COMMANDE, pas le chantier global
# ─────────────────────────────────────────────────────────────
FEATURES = [
    'quantite',              # quantité commandée
    'prix_unitaire',         # PU de base
    'montant_base',          # quantite × prix_unitaire (signal principal)
    'nb_articles',           # nombre de lignes dans la commande
    'duree_jours',           # durée chantier (contexte)
    'type_enc',              # type chantier encodé
    'categorie_enc',         # catégorie article encodée
    'coef_region',           # surcoût logistique région chantier
    'cout_mo_chantier',      # niveau de vie région
    'distance_km',           # distance fournisseur ↔ chantier
    'cout_transport',        # coût transport estimé MAD
    'ratio_transport',       # transport / montant_base
]

# ─────────────────────────────────────────────────────────────
# UTILITAIRES
# ─────────────────────────────────────────────────────────────

def haversine(lat1, lon1, lat2, lon2) -> float:
    R = 6371.0
    φ1, φ2 = math.radians(lat1), math.radians(lat2)
    dφ = math.radians(lat2 - lat1)
    dλ = math.radians(lon2 - lon1)
    a = math.sin(dφ/2)**2 + math.cos(φ1)*math.cos(φ2)*math.sin(dλ/2)**2
    return R * 2 * math.asin(math.sqrt(a))

def distance_villes(ville_a: str, ville_b: str) -> float:
    if ville_a == ville_b:
        return 0.0
    c1 = VILLES_COORDS.get(ville_a)
    c2 = VILLES_COORDS.get(ville_b)
    if not c1 or not c2:
        return 200.0
    return round(haversine(c1[0], c1[1], c2[0], c2[1]), 1)

def cout_transport_estime(distance_km: float, quantite: float, nb_articles: float) -> float:
    """Coût transport MAD — 1 article BTP ≈ 0.5 tonne"""
    tonnes = max(quantite * nb_articles * 0.5 / 100, 0.5)
    return round(distance_km * COUT_TRANSPORT_MAD_KM_TONNE * tonnes, 2)

# ─────────────────────────────────────────────────────────────
# ÉTAT GLOBAL ML
# ─────────────────────────────────────────────────────────────
model           = None
scaler          = StandardScaler()
metriques       : dict = {}
feature_columns : list = []
le_type         = LabelEncoder()
le_categorie    = LabelEncoder()

# ─────────────────────────────────────────────────────────────
# GÉNÉRATION DATASET — CIBLE = montant réel de la commande
# ─────────────────────────────────────────────────────────────

def generer_dataset(n: int = 8000) -> pd.DataFrame:
    """
    Le dataset modélise des COMMANDES BTP marocaines réelles.
    La cible budget_mad = montant_commande avec majoration région + transport.
    PAS de budget chantier global — on prédit ce que coûte la commande.
    """
    np.random.seed(42)
    rows = []
    articles = list(PRIX_ARTICLES_MAD.keys())

    for _ in range(n):
        type_ch           = np.random.choice(ALL_TYPES)
        ville_chantier    = np.random.choice(ALL_VILLES)
        ville_fournisseur = np.random.choice(ALL_VILLES)

        # Article & prix unitaire réalistes
        article = np.random.choice(articles)
        pu_min, pu_max, categorie = PRIX_ARTICLES_MAD[article]
        prix_unitaire = round(np.random.uniform(pu_min, pu_max), 2)

        # Quantité selon catégorie
        if categorie == 'Matériaux':
            quantite = round(np.random.uniform(5, 500), 2)
        elif categorie == "Main d'œuvre":
            quantite = round(np.random.uniform(1, 60), 2)   # jours/ouvriers
        elif categorie == 'Équipement':
            quantite = round(np.random.uniform(1, 10), 2)
        else:  # Transport
            quantite = round(np.random.uniform(1, 20), 2)

        nb_articles = int(np.random.randint(1, 25))
        duree       = int(np.random.randint(7, 365))

        # ── Calculs logistiques ──────────────────────────────
        cout_mo    = COUT_MO_REGION.get(ville_chantier, 220)
        coef_reg   = COEF_REGION.get(ville_chantier, 1.05)
        dist_km    = distance_villes(ville_fournisseur, ville_chantier)
        cout_transp = cout_transport_estime(dist_km, quantite, nb_articles)

        # ── Montant commande réaliste ────────────────────────
        # Base : quantité × prix_unitaire × nb_articles
        montant_base = quantite * prix_unitaire * nb_articles

        # Majoration région (logistique, niveau de vie)
        majoration_region = coef_reg * (1 + (cout_mo - 220) / 2200)

        # Coût transport ajouté directement
        montant_commande = (montant_base * majoration_region) + cout_transp

        # Bruit réaliste ±8%
        montant_commande *= np.random.normal(1.0, 0.08)

        # Bornes réalistes pour une COMMANDE BTP (pas un chantier entier)
        montant_commande = round(float(np.clip(montant_commande, 500, 2_000_000)), 2)

        ratio = round(cout_transp / max(montant_base, 1), 4)

        rows.append({
            'type_chantier'    : type_ch,
            'categorie_article': categorie,
            'quantite'         : quantite,
            'prix_unitaire'    : prix_unitaire,
            'montant_base'     : montant_base,
            'duree_jours'      : duree,
            'nb_articles'      : nb_articles,
            'coef_region'      : coef_reg,
            'cout_mo_chantier' : cout_mo,
            'distance_km'      : dist_km,
            'cout_transport'   : cout_transp,
            'ratio_transport'  : ratio,
            'budget_mad'       : montant_commande,
        })

    df = pd.DataFrame(rows)
    print(f"[✓] {len(df)} commandes | moy={df['budget_mad'].mean():,.0f} MAD "
          f"| médiane={df['budget_mad'].median():,.0f} MAD "
          f"| min={df['budget_mad'].min():,.0f} | max={df['budget_mad'].max():,.0f}")
    return df


# ─────────────────────────────────────────────────────────────
# PRÉPARATION FEATURES
# ─────────────────────────────────────────────────────────────

def preparer_features(df: pd.DataFrame, fit: bool = True) -> pd.DataFrame:
    global le_type, le_categorie, feature_columns

    df = df.copy()

    if fit:
        le_type.fit(ALL_TYPES)
        le_categorie.fit(ALL_CATEGORIES)

    def safe_enc(enc, vals, fallback=0):
        def _e(v):
            try: return int(enc.transform([v])[0])
            except: return fallback
        return [_e(v) for v in vals]

    df['type_enc']      = safe_enc(le_type,      df['type_chantier'],     fallback=0)
    df['categorie_enc'] = safe_enc(le_categorie, df['categorie_article'], fallback=0)

    if fit:
        feature_columns = FEATURES

    for c in feature_columns:
        if c not in df.columns:
            df[c] = 0.0

    return df[feature_columns].fillna(0)


# ─────────────────────────────────────────────────────────────
# ENTRAÎNEMENT
# ─────────────────────────────────────────────────────────────

def entrainer_modele():
    global model, scaler, metriques, feature_columns

    print("\n" + "="*60)
    print("  SGDA — ML Montant Commande BTP · MAD · Maroc 2024")
    print("="*60)

    csv_files = glob.glob("data/*.csv")
    if csv_files:
        df = pd.read_csv(csv_files[0])
        print(f"[✓] Dataset réel : {csv_files[0]} ({len(df)} lignes)")
        if 'budget_mad' not in df.columns:
            print("[!] Colonne 'budget_mad' absente → synthétique")
            df = generer_dataset()
    else:
        print("[!] Aucun CSV → dataset synthétique calibré MAD")
        df = generer_dataset()

    df = df[df['budget_mad'] > 0].dropna(subset=['budget_mad'])

    X = preparer_features(df, fit=True)
    y = df['budget_mad']

    print(f"[✓] Features : {feature_columns}")
    print(f"[✓] Cible    : montant commande BTP (MAD)")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    X_train_s = scaler.fit_transform(X_train)
    X_test_s  = scaler.transform(X_test)

    modeles = {
        'RandomForest': RandomForestRegressor(
            n_estimators=300, max_depth=20,
            min_samples_leaf=2, max_features='sqrt',
            n_jobs=-1, random_state=42,
        ),
        'GradientBoosting': GradientBoostingRegressor(
            n_estimators=300, learning_rate=0.05,
            max_depth=6, subsample=0.8, random_state=42,
        ),
        'LinearRegression': LinearRegression(),
    }

    meilleur_r2, meilleur_nom, meilleur_model = -999, None, None

    for nom, m in modeles.items():
        m.fit(X_train_s, y_train)
        y_pred = m.predict(X_test_s)
        r2  = r2_score(y_test, y_pred)
        mae = mean_absolute_error(y_test, y_pred)
        print(f"  [{nom:18s}]  R²={r2:.4f}   MAE={mae:,.0f} MAD")
        if r2 > meilleur_r2:
            meilleur_r2, meilleur_nom, meilleur_model = r2, nom, m

    model = meilleur_model

    if hasattr(model, 'feature_importances_'):
        imp = dict(zip(feature_columns,
                       [round(float(v), 3) for v in model.feature_importances_]))
        print(f"\n  Importances features : {imp}")

    mae_f = mean_absolute_error(y_test, model.predict(X_test_s))
    metriques = {
        'modele'      : meilleur_nom,
        'r2'          : round(meilleur_r2, 4),
        'mae_mad'     : round(float(mae_f), 2),
        'nb_exemples' : len(X),
        'devise'      : 'MAD',
        'cible'       : 'montant_commande',
        'features'    : feature_columns,
    }

    print(f"\n[✓] Meilleur : {meilleur_nom} (R²={meilleur_r2:.4f}, MAE={mae_f:,.0f} MAD)")

    joblib.dump(model,          'model.pkl')
    joblib.dump(scaler,         'scaler.pkl')
    joblib.dump(feature_columns,'features.pkl')
    joblib.dump(metriques,      'metriques.pkl')
    joblib.dump(le_type,        'le_type.pkl')
    joblib.dump(le_categorie,   'le_categorie.pkl')
    print("[✓] Artefacts sauvegardés\n" + "="*60)


def charger_modele_existant() -> bool:
    global model, scaler, feature_columns, metriques, le_type, le_categorie
    try:
        model           = joblib.load('model.pkl')
        scaler          = joblib.load('scaler.pkl')
        feature_columns = joblib.load('features.pkl')
        metriques       = joblib.load('metriques.pkl')
        le_type         = joblib.load('le_type.pkl')
        le_categorie    = joblib.load('le_categorie.pkl')
        print(f"[✓] Modèle chargé : {metriques.get('modele')} R²={metriques.get('r2')}")
        return True
    except:
        return False


# ─────────────────────────────────────────────────────────────
# PRÉDICTION — retourne le montant estimé de la COMMANDE
# ─────────────────────────────────────────────────────────────

def _predict(data: dict) -> dict:
    ville_chantier    = data.get('ville_chantier',    'Casablanca')
    ville_fournisseur = data.get('ville_fournisseur', 'Casablanca')
    quantite          = float(data.get('quantite',     1))
    nb_articles       = float(data.get('nb_articles',  1))
    prix_unitaire     = float(data.get('prix_unitaire', 500))

    # Calculs logistiques
    dist_km      = distance_villes(ville_fournisseur, ville_chantier)
    cout_transp  = cout_transport_estime(dist_km, quantite, nb_articles)
    cout_mo      = COUT_MO_REGION.get(ville_chantier, 220)
    coef_reg     = COEF_REGION.get(ville_chantier, 1.05)
    montant_base = quantite * prix_unitaire * nb_articles
    ratio        = round(cout_transp / max(montant_base, 1), 4)

    row = pd.DataFrame([{
        'type_chantier'    : data.get('type_chantier',    'Résidentiel'),
        'categorie_article': data.get('categorie_article','Matériaux'),
        'quantite'         : quantite,
        'prix_unitaire'    : prix_unitaire,
        'montant_base'     : montant_base,
        'duree_jours'      : float(data.get('duree_jours', 30)),
        'nb_articles'      : nb_articles,
        'coef_region'      : coef_reg,
        'cout_mo_chantier' : cout_mo,
        'distance_km'      : dist_km,
        'cout_transport'   : cout_transp,
        'ratio_transport'  : ratio,
    }])

    X    = preparer_features(row, fit=False)
    pred = float(model.predict(scaler.transform(X))[0])
    pred = max(0.0, round(pred, 2))

    # Marge ±12% (incertitude marché)
    marge = pred * 0.12

    # Sanity check : si le résultat ML dévie trop de montant_base × coef,
    # on blende avec l'estimation déterministe pour éviter les aberrations
    montant_deterministique = montant_base * coef_reg + cout_transp
    if montant_deterministique > 0:
        ratio_ecart = abs(pred - montant_deterministique) / montant_deterministique
        if ratio_ecart > 2.0:
            # Écart > 200% → blend 50/50 ML + déterministique
            pred = round((pred + montant_deterministique) / 2, 2)
            marge = pred * 0.15

    return {
        'ok'            : True,
        'budget_estime' : pred,
        'budget_min'    : round(max(pred - marge, montant_base * 0.9), 2),
        'budget_max'    : round(pred + marge, 2),
        'devise'        : 'MAD',
        'modele'        : metriques.get('modele'),
        'r2_score'      : metriques.get('r2'),
        'mae_mad'       : metriques.get('mae_mad'),
        'detail': {
            'distance_km'         : dist_km,
            'cout_transport'      : cout_transp,
            'cout_mo_region'      : cout_mo,
            'coef_region'         : coef_reg,
            'montant_base'        : round(montant_base, 2),
            'majoration_estimee'  : round(pred - montant_base, 2),
            'ville_chantier'      : ville_chantier,
            'ville_fournisseur'   : ville_fournisseur,
        }
    }


# ─────────────────────────────────────────────────────────────
# API FLASK
# ─────────────────────────────────────────────────────────────

app = Flask(__name__)

@app.route('/health',    methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'modele': metriques})

@app.route('/metriques', methods=['GET'])
def get_metriques():
    return jsonify(metriques)

@app.route('/predict',   methods=['POST'])
def predict():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Body JSON requis'}), 400
        return jsonify(_predict(data))
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)}), 500

@app.route('/retrain',   methods=['POST'])
def retrain():
    try:
        entrainer_modele()
        return jsonify({'ok': True, 'metriques': metriques})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)}), 500

@app.route('/villes',    methods=['GET'])
def get_villes():
    return jsonify({
        'villes'  : ALL_VILLES,
        'cout_mo' : COUT_MO_REGION,
        'coords'  : {v: {'lat': c[0], 'lng': c[1]} for v, c in VILLES_COORDS.items()},
    })

@app.route('/distance',  methods=['GET'])
def get_distance():
    a = request.args.get('de', '')
    b = request.args.get('a',  '')
    if not a or not b:
        return jsonify({'error': 'Paramètres "de" et "a" requis'}), 400
    d = distance_villes(a, b)
    return jsonify({
        'de': a, 'a': b,
        'distance_km'   : d,
        'cout_transport': cout_transport_estime(d, 100, 5),
    })

if __name__ == '__main__':
    if not charger_modele_existant():
        entrainer_modele()
    print("[✓] API Flask sur http://localhost:8001")
    app.run(host='0.0.0.0', port=8001, debug=False)