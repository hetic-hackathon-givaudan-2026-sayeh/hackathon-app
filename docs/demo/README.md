# Démonstration du prototype (Mission 1, 3 décembre 2026)

Auteur de la démonstration : Mouhamed Sow (Data), groupe 20, Givaudan AI Challenge, sujet « Détecteur de tendances ».

## Vidéo

[demo_trendpulse_api.mp4](demo_trendpulse_api.mp4) (3 min 32) : démonstration du Swagger de l'API de l'IA avec de vraies entrées et de vrais résultats, puis le pitch généré par le LLM local (Ollama).

## Architecture

![Architecture TrendPulse](architecture_trendpulse.png)

Trajet d'une demande : interface web → API produit → API de l'IA (HTTPS + clé `X-API-Key`) → lecture des scores en base → réponse JSON. La collecte des sources tourne à part, chaque semaine (sources → collecte → scoring → base).

## Reproduire la démo

```bash
python3.12 -m venv .venv-ia && source .venv-ia/bin/activate
pip install -r requirements.txt
export API_KEY=demo
uvicorn api:app --port 8001          # terminal 1, Swagger sur http://localhost:8001/docs
python run.py worker                 # terminal 2, exécute les collectes
ollama pull qwen2.5:1.5b             # optionnel, pour le pitch LLM
```

Puis, dans le Swagger, `POST /api/runs` avec :

```json
{
  "requested_by": "demo",
  "trend_ids": ["food_yuzu", "food_matcha"],
  "sources": ["wikipedia_pageviews", "open_food_facts", "gdelt", "openalex", "rss_trade_press"]
}
```

Tests : `python -m pytest` à la racine (170 réussis, 4 ignorés sans PostgreSQL) et `cd rag && python -m pytest` pour le service RAG et le scoring V1.

## Fonctionnalités démontrées

| # | Route | Résultat obtenu |
|---|---|---|
| 1 | `GET /api/health` | API et base opérationnelles |
| 2 | `GET /api/trends` sans clé | 401, l'API est protégée |
| 3 | `GET /api/trends` | 8 tendances suivies sur 3 secteurs |
| 4 | `GET /api/dashboard` | indicateurs, dernier run en SUCCESS |
| 5 | `POST /api/runs` | 202, collecte exécutée en tâche de fond |
| 6 | `GET /api/runs/5` | collecte réelle en SUCCESS, statut par source |
| 7 | `GET /api/trend/food_yuzu/explain` | score 5,3 (Noise/Buzz), contribution de chaque critère, donnée absente = null |
| 8 | `GET /api/trends/food_yuzu` | détail et signaux hebdomadaires avec source et date |
| 9 | `GET /api/matches` | Yuzu × Client Food & Beverage A (JP) : fit 79, Strong |
| 10 | `GET /api/alerts` | liste vide, aucun seuil atteint |
| 11 | `POST /api/whatif` | opportunité 54,6 (Low Priority), sans enregistrement |
| 12 | `GET /api/predict/food_yuzu` | projection 8 semaines avec intervalle |
| 13 | `GET /api/pitch/food_yuzu/CLI-FB-01` | pitch généré par Ollama (`"origin": "llm"`, qwen2.5:1.5b) |

## Limites constatées

- Google Trends bloqué (429), exclu de la démo ; Open Food Facts indisponible (503) ; GDELT partiel (429).
- OpenAlex sans clé et aucun flux RSS configuré : sources marquées « indisponible », jamais comptées comme zéro.
- Une seule source complète (Wikipedia) : scores bas et aucune alerte.
- Le pitch LLM peut exagérer une tendance au score bas : la validation humaine reste obligatoire.
- Un run interrompu reste à l'état RUNNING pendant 3 heures et bloque les suivants.
- Clients simulés.

## Ma contribution (Data)

- Service **RAG** et **scoring V1/V2** des tendances : dossier [`rag/`](../../rag/) (FastAPI, ChromaDB, Ollama), avec la route `POST /score`.
- **Évaluation** du scoring : matrice de confusion, précision, rappel, F1 sur 30 cas ([`rag/README_scoring.md`](../../rag/README_scoring.md), `python -m cli.evaluate`).
- **Tests** automatiques du scoring et de l'évaluation ([`rag/tests/`](../../rag/tests/)).
- **Reproductibilité** : versions figées dans `requirements.txt` (testées sur Python 3.12), correction de la configuration pytest.
- **Démonstration** : collecte réelle, vidéo et schéma d'architecture de ce dossier.
