"""
Test rapide de l'API Flask SGDA ML Service
Lancer après : python ml_service.py
"""
import requests
import json

BASE_URL = "http://localhost:8001"

# 1. Health check
print("=== Health Check ===")
r = requests.get(f"{BASE_URL}/health")
print(json.dumps(r.json(), indent=2, ensure_ascii=False))

# 2. Prédiction budget
print("\n=== Prédiction Budget ===")
payload = {
    "type_chantier"     : "Résidentiel",
    "region"            : "Casablanca",
    "categorie_article" : "Matériaux",
    "quantite"          : 150,
    "prix_unitaire"     : 800,
    "duree_jours"       : 120,
    "nb_articles"       : 15,
    "superficie_m2"     : 350,
}
r = requests.post(f"{BASE_URL}/predict", json=payload)
print(json.dumps(r.json(), indent=2, ensure_ascii=False))