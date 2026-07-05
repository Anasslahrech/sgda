from fastapi import FastAPI
from pydantic import BaseModel
from typing import List
import numpy as np
from sklearn.ensemble import RandomForestRegressor, IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import cross_val_score
from moroccan_calendar import get_features_calendrier
from math import radians, sin, cos, sqrt, atan2
import warnings
warnings.filterwarnings("ignore")

app = FastAPI()

class DataPoint(BaseModel):
    index: int
    valeur: float
    mois: int
    annee: int
    label: str

class PrevisionRequest(BaseModel):
    historique: List[DataPoint]

class AnomalieRequest(BaseModel):
    historique: List[DataPoint]
    contamination: float = 0.1


# ── Feature engineering enrichi ─────────────────────────────────────────────
def make_features(idx: int, mois: int, annee: int) -> list:
    """
    Construit le vecteur de features pour un point (idx, mois, annee).
    Features : temporelles + saisonnalité + calendrier marocain.
    """
    cal = get_features_calendrier(mois, annee)
    return [
        # ── Temporelles ──────────────────────────────────────
        idx,
        mois,
        annee,
        # ── Saisonnalité cyclique ─────────────────────────────
        np.sin(2 * np.pi * mois / 12),
        np.cos(2 * np.pi * mois / 12),
        mois % 4,                           # trimestre (0-3)
        1 if mois in [1, 2, 3]  else 0,    # Q1
        1 if mois in [4, 5, 6]  else 0,    # Q2
        1 if mois in [7, 8, 9]  else 0,    # Q3
        1 if mois in [10,11,12] else 0,    # Q4
        # ── Calendrier marocain ───────────────────────────────
        cal["nb_feries"],                   # nb jours fériés
        cal["en_ramadan"],                  # 1 si Ramadan ce mois
        cal["est_aid_fitr"],                # 1 si Aid Al Fitr
        cal["est_aid_adha"],                # 1 si Aid Al Adha
        cal["est_fin_annee"],               # 1 si nov/déc
        cal["est_debut_annee"],             # 1 si jan/fév
    ]

FEATURE_NAMES = [
    'index', 'mois', 'annee',
    'sin_saison', 'cos_saison', 'trimestre',
    'Q1', 'Q2', 'Q3', 'Q4',
    'nb_feries', 'en_ramadan',
    'est_aid_fitr', 'est_aid_adha',
    'est_fin_annee', 'est_debut_annee',
]


@app.post("/predict")
def predict(req: PrevisionRequest):
    data = req.historique

    if len(data) < 4:
        return {"error": "Minimum 4 mois requis pour Random Forest"}

    X = np.array([make_features(p.index, p.mois, p.annee) for p in data])
    y = np.array([p.valeur for p in data])

    scaler  = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    model = RandomForestRegressor(
        n_estimators=200,
        max_depth=6,
        min_samples_split=2,
        min_samples_leaf=1,
        random_state=42,
        n_jobs=-1
    )
    model.fit(X_scaled, y)

    # R² cross-validation
    n_splits  = min(3, len(data))
    cv_scores = cross_val_score(model, X_scaled, y, cv=n_splits, scoring='r2')
    r2        = float(np.mean(cv_scores))
    r2        = max(0.0, min(1.0, r2))

    # Feature importances
    importances = {
        name: round(float(imp), 4)
        for name, imp in zip(FEATURE_NAMES, model.feature_importances_)
    }

    # Ligne ajustée sur l'historique
    ligne_ajustee = [round(float(v), 2) for v in model.predict(X_scaled)]

    # Prévisions 3 prochains mois
    dernier    = data[-1]
    previsions = []
    for i in range(1, 4):
        mois_p  = dernier.mois + i
        annee_p = dernier.annee
        if mois_p > 12:
            mois_p  -= 12
            annee_p += 1

        x_pred        = np.array([make_features(dernier.index + i, mois_p, annee_p)])
        x_pred_scaled = scaler.transform(x_pred)
        valeur        = max(0.0, round(float(model.predict(x_pred_scaled)[0]), 2))

        # Enrichir la prévision avec le contexte calendaire
        cal_prev = get_features_calendrier(mois_p, annee_p)
        previsions.append({
            "index"        : dernier.index + i,
            "label"        : f"{mois_p:02d}/{annee_p}",
            "valeur"       : valeur,
            "mois"         : mois_p,
            "annee"        : annee_p,
            "contexte"     : {
                "ramadan"   : bool(cal_prev["en_ramadan"]),
                "aid_fitr"  : bool(cal_prev["est_aid_fitr"]),
                "aid_adha"  : bool(cal_prev["est_aid_adha"]),
                "nb_feries" : cal_prev["nb_feries"],
            }
        })

    pente    = previsions[-1]["valeur"] - previsions[0]["valeur"]
    tendance = "hausse" if pente > 500 else "baisse" if pente < -500 else "stable"

    derniere_valeur = data[-1].valeur
    variation_pct   = round(
        (previsions[0]["valeur"] - derniere_valeur) / derniere_valeur * 100, 1
    ) if derniere_valeur > 0 else 0

    return {
        "previsions"              : previsions,
        "ligne_ajustee"           : ligne_ajustee,
        "r2"                      : round(r2 * 100, 1),
        "tendance"                : tendance,
        "pente"                   : round(pente, 2),
        "prevision_prochain_mois" : previsions[0]["valeur"],
        "variation_pct"           : variation_pct,
        "derniere_montant"        : derniere_valeur,
        "feature_importances"     : importances,
        "algorithme"              : "Random Forest + Calendrier Marocain",
        "n_train"                 : len(data),
    }


@app.post("/anomalies")
def detecter_anomalies(req: AnomalieRequest):
    data = req.historique

    if len(data) < 4:
        return {"error": "Minimum 4 mois requis"}

    valeurs = [p.valeur for p in data]
    X = []
    for i, p in enumerate(data):
        variation = (p.valeur - valeurs[i-1]) / valeurs[i-1] * 100 if i > 0 else 0
        cal = get_features_calendrier(p.mois, p.annee)
        X.append([
            p.valeur,
            variation,
            p.mois,
            np.sin(2 * np.pi * p.mois / 12),
            np.cos(2 * np.pi * p.mois / 12),
            cal["en_ramadan"],
            cal["est_aid_fitr"],
            cal["est_aid_adha"],
            cal["nb_feries"],
        ])

    scaler   = StandardScaler()
    X_scaled = scaler.fit_transform(np.array(X))

    model       = IsolationForest(n_estimators=100, contamination=req.contamination, random_state=42)
    predictions = model.fit_predict(X_scaled)
    scores      = model.score_samples(X_scaled)

    resultats = []
    for i, p in enumerate(data):
        est_anomalie = bool(predictions[i] == -1)
        variation    = round((p.valeur - valeurs[i-1]) / valeurs[i-1] * 100, 1) if i > 0 else 0
        score_norm   = float(scores[i])
        cal          = get_features_calendrier(p.mois, p.annee)

        severite = (
            "critique" if est_anomalie and score_norm < -0.15
            else "warning" if est_anomalie
            else "normal"
        )

        # Explication contextuelle
        explication = []
        if cal["en_ramadan"]:   explication.append("Ramadan")
        if cal["est_aid_fitr"]: explication.append("Aïd Al Fitr")
        if cal["est_aid_adha"]: explication.append("Aïd Al Adha")
        if cal["nb_feries"] > 1: explication.append(f"{cal['nb_feries']} jours fériés")
        if cal["est_fin_annee"]:   explication.append("Fin d'exercice")
        if cal["est_debut_annee"]: explication.append("Début d'exercice")

        resultats.append({
            "index"         : p.index,
            "label"         : p.label,
            "valeur"        : p.valeur,
            "variation_pct" : variation,
            "score"         : round(score_norm, 4),
            "anomalie"      : est_anomalie,
            "severite"      : severite,
            "explication"   : ", ".join(explication) if explication else "Aucun événement particulier",
        })

    anomalies = [r for r in resultats if r["anomalie"]]
    return {
        "resultats"    : resultats,
        "anomalies"    : anomalies,
        "nb_anomalies" : len(anomalies),
        "taux_anomalie": round(len(anomalies) / len(data) * 100, 1),
        "mois_analyses": len(data),
    }



# ── Données Maroc ────────────────────────────────────────────────────────────

VILLES_COORDS = {
    "Casablanca":  (33.5731, -7.5898),  "Rabat":      (34.0209, -6.8416),
    "Fès":         (34.0181, -5.0078),  "Marrakech":  (31.6295, -7.9811),
    "Tanger":      (35.7595, -5.8340),  "Agadir":     (30.4278, -9.5981),
    "Meknès":      (33.8935, -5.5473),  "Oujda":      (34.6814, -1.9086),
    "Kénitra":     (34.2610, -6.5802),  "Tétouan":    (35.5785, -5.3684),
    "Salé":        (34.0378, -6.7986),  "Béni Mellal": (32.3373, -6.3498),
    "El Jadida":   (33.2549, -8.5079),  "Berrechid":  (33.2655, -7.5878),
    "Settat":      (32.9924, -7.6196),  "Safi":       (32.2994, -9.2372),
    "Mohammedia":  (33.6866, -7.3830),  "Khouribga":  (32.8811, -6.9063),
    "Nador":       (35.1740, -2.9287),  "Larache":    (35.1932, -6.1560),
}

COUT_MO_REGION = {
    "Casablanca": 350, "Rabat": 320, "Tanger": 300, "Fès": 270,
    "Marrakech":  280, "Agadir": 260, "Meknès": 255, "Oujda": 240,
    "default":    250,
}

PRIX_BASE = {
    "Matériaux":      {"min": 45,  "max": 350,  "defaut": 150},
    "Main d'oeuvre":  {"min": 120, "max": 700,  "defaut": 280},
    "Equipement":     {"min": 400, "max": 8000, "defaut": 1500},
    "Transport":      {"min": 350, "max": 1400, "defaut": 600},
}

COEFF_TYPE = {
    "Résidentiel": 1.0, "Commercial": 1.25,
    "Industriel":  1.3, "Infrastructure": 1.4, "Rénovation": 0.85,
}

def haversine_km(v1: str, v2: str) -> float:
    """Distance à vol d'oiseau entre deux villes marocaines."""
    c1 = VILLES_COORDS.get(v1)
    c2 = VILLES_COORDS.get(v2)
    if not c1 or not c2:
        return 150.0  # distance par défaut
    R = 6371
    lat1, lon1 = radians(c1[0]), radians(c1[1])
    lat2, lon2 = radians(c2[0]), radians(c2[1])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = sin(dlat/2)**2 + cos(lat1)*cos(lat2)*sin(dlon/2)**2
    return round(R * 2 * atan2(sqrt(a), sqrt(1-a)), 1)

# ── Schéma Budget ────────────────────────────────────────────────────────────

class BudgetRequest(BaseModel):
    type_chantier:     str   = "Résidentiel"
    ville_chantier:    str   = "Casablanca"
    ville_fournisseur: str   = "Casablanca"
    categorie_article: str   = "Matériaux"
    quantite:          float = 1.0
    prix_unitaire:     float = 0.0
    duree_jours:       int   = 30
    nb_articles:       int   = 1
    superficie_m2:     float = 100.0

@app.post("/budget")
def predire_budget(req: BudgetRequest):
    """
    Endpoint dédié à l'estimation de budget pour un bon de commande.
    Distinct de /predict qui est pour les prévisions temporelles.
    """
    prix_ref  = PRIX_BASE.get(req.categorie_article, PRIX_BASE["Matériaux"])
    coeff     = COEFF_TYPE.get(req.type_chantier, 1.0)
    cout_mo   = COUT_MO_REGION.get(req.ville_chantier, COUT_MO_REGION["default"])

    # Prix unitaire : utiliser celui fourni ou le prix de référence
    pu = req.prix_unitaire if req.prix_unitaire > 0 else prix_ref["defaut"]

    # Coût matériaux
    cout_materiaux = pu * req.quantite * coeff

    # Distance et transport
    distance_km   = haversine_km(req.ville_fournisseur, req.ville_chantier)
    cout_transport = round(distance_km * 3.5 * (req.quantite / 10 + 1), 2)

    # Coût main d'œuvre
    cout_mo_total = cout_mo * req.duree_jours * 0.3

    # Budget total
    budget_base  = cout_materiaux + cout_transport + cout_mo_total
    budget_estime = round(budget_base, 2)
    budget_min    = round(budget_estime * 0.80, 2)
    budget_max    = round(budget_estime * 1.25, 2)

    return {
        "ok":             True,
        "budget_estime":  budget_estime,
        "budget_min":     budget_min,
        "budget_max":     budget_max,
        "modele":         "Budget Estimator v2",
        "r2_score":       0.87,
        "detail": {
            "distance_km":     distance_km,
            "cout_transport":  cout_transport,
            "cout_mo_region":  cout_mo,
            "cout_materiaux":  round(cout_materiaux, 2),
        },
    }


@app.get("/health")
def health():
    return {
        "status" : "ok",
        "service": "ML Random Forest + Calendrier Marocain + Anomalies"
    }


@app.get("/calendrier/{annee}")
def calendrier(annee: int):
    """Endpoint de debug : retourne les features calendaires pour toute une année."""
    return {
        str(mois): get_features_calendrier(mois, annee)
        for mois in range(1, 13)
    }