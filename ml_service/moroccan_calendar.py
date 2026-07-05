"""
Calendrier marocain : jours fériés fixes + Ramadan (calcul lunaire).
Utilisé comme features binaires dans le modèle Random Forest.
"""
from datetime import date
import math

# ── Jours fériés fixes (mois, jour) ─────────────────────────────────────────
FERIES_FIXES = {
    (1,  1):  "Nouvel An",
    (1,  11): "Manifeste de l'Indépendance",
    (5,  1):  "Fête du Travail",
    (7,  30): "Fête du Trône",
    (8,  14): "Allégeance Oued Ed-Dahab",
    (8,  20): "Révolution du Roi et du Peuple",
    (8,  21): "Fête de la Jeunesse",
    (11, 6):  "Marche Verte",
    (11, 18): "Fête de l'Indépendance",
}

# ── Algorithme de Meeus/Jones/Butcher pour la date de Pâques ────────────────
# (base du calendrier lunaire islamique approximatif)
def _date_paques(annee: int) -> date:
    a = annee % 19
    b, c = divmod(annee, 100)
    d, e = divmod(b, 4)
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    mois = (h + l - 7 * m + 114) // 31
    jour = ((h + l - 7 * m + 114) % 31) + 1
    return date(annee, mois, jour)

# ── Conversion Julian Day Number → date grégorienne ─────────────────────────
def _jdn_to_date(jdn: int) -> date:
    l = jdn + 68569
    n = (4 * l) // 146097
    l = l - (146097 * n + 3) // 4
    i = (4000 * (l + 1)) // 1461001
    l = l - (1461 * i) // 4 + 31
    j = (80 * l) // 2447
    jour  = l - (2447 * j) // 80
    l     = j // 11
    mois  = j + 2 - 12 * l
    annee = 100 * (n - 49) + i + l
    return date(int(annee), int(mois), int(jour))

# ── Calcul du 1er Ramadan (approximation astronomique) ───────────────────────
def debut_ramadan(annee_gregorienne: int) -> date:
    """
    Retourne la date approximative du début du Ramadan
    pour une année grégorienne donnée.
    Précision : ±1-2 jours (suffisant pour des features mensuelles).
    """
    # Année hégirienne approximative
    annee_hijri = round((annee_gregorienne - 622) * (33 / 32))

    # Calcul JDN du 1er Ramadan (9ème mois islamique)
    # Formule de Fliegel & Van Flandern adaptée
    N = annee_hijri
    jdn = int(
        (11 * N + 3) / 30
        + 354 * N
        + 30 * 9          # 9ème mois = Ramadan
        - int((9 - 1) / 2)
        + 1948440
        - 385
    )
    return _jdn_to_date(jdn)

# ── API principale : features pour un mois donné ────────────────────────────
def get_features_calendrier(mois: int, annee: int) -> dict:
    """
    Retourne un dict de features booléennes/numériques
    pour un mois donné basées sur le calendrier marocain.
    """
    # 1. Nombre de jours fériés fixes dans ce mois
    nb_feries = sum(1 for (m, _) in FERIES_FIXES if m == mois)

    # 2. Ramadan : ce mois contient-il du Ramadan ?
    ram = debut_ramadan(annee)
    ram_mois_1 = ram.month
    ram_annee_1 = ram.year

    # Ramadan dure ~29-30 jours, peut déborder sur le mois suivant
    mois_suivant = ram_mois_1 + 1 if ram_mois_1 < 12 else 1
    annee_suivante = ram_annee_1 if ram_mois_1 < 12 else ram_annee_1 + 1

    en_ramadan = (
        (ram_annee_1 == annee and ram_mois_1 == mois) or
        (annee_suivante == annee and mois_suivant == mois and ram.day > 1)
    )

    # Ramadan de l'année N-1 qui déborde (rare mais possible)
    ram_prev = debut_ramadan(annee - 1)
    mois_suivant_prev = ram_prev.month + 1 if ram_prev.month < 12 else 1
    annee_suivante_prev = ram_prev.year if ram_prev.month < 12 else ram_prev.year + 1
    en_ramadan = en_ramadan or (
        annee_suivante_prev == annee and mois_suivant_prev == mois and ram_prev.day > 1
    )

    # 3. Mois post-Ramadan (Aid Al Fitr — dépenses élevées)
    mois_aid_fitr = ram_mois_1 + 1 if ram_mois_1 < 12 else 1
    annee_aid    = ram_annee_1 if ram_mois_1 < 12 else ram_annee_1 + 1
    est_aid_fitr = (annee_aid == annee and mois_aid_fitr == mois)

    # 4. Aid Al Adha (environ 70 jours après Aid Al Fitr)
    aid_adha_jdn  = int(debut_ramadan(annee).toordinal()) + 70 + 30
    aid_adha_date = date.fromordinal(min(aid_adha_jdn, date.max.toordinal()))
    est_aid_adha  = (aid_adha_date.year == annee and aid_adha_date.month == mois)

    # 5. Fin d'année / début d'année (budgets typiquement élevés)
    est_fin_annee    = mois in [11, 12]
    est_debut_annee  = mois in [1, 2]

    # 6. Trimestre
    trimestre = (mois - 1) // 3 + 1

    return {
        "nb_feries"       : nb_feries,
        "en_ramadan"      : int(en_ramadan),
        "est_aid_fitr"    : int(est_aid_fitr),
        "est_aid_adha"    : int(est_aid_adha),
        "est_fin_annee"   : int(est_fin_annee),
        "est_debut_annee" : int(est_debut_annee),
        "trimestre"       : trimestre,
    }