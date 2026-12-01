"""Tests fonctionnels de la route POST /score.

On monte seulement le routeur de scoring : le test ne dépend ni d'Ollama ni de ChromaDB.
"""
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.scoring_routes import ScoreIn, router

app = FastAPI()
app.include_router(router)
client = TestClient(app)
EXEMPLE = ScoreIn.model_config["json_schema_extra"]["example"]


def test_score_exemple_du_swagger():
    r = client.post("/score", json=EXEMPLE)
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"durability", "opportunity", "is_durable", "alert",
                         "needs_human_validation"}
    assert body["durability"] == 73.6   # 0.30*85 + 0.20*78 + 0.20*80 + 0.15*70 + 0.10*60
    assert body["is_durable"] is True


def test_viral_spike_optionnel():
    sans_pic = {k: v for k, v in EXEMPLE.items() if k != "viral_spike"}
    assert client.post("/score", json=sans_pic).status_code == 200


def test_note_hors_bornes_refusee():
    assert client.post("/score", json={**EXEMPLE, "growth": 150}).status_code == 422


def test_champ_manquant_refuse():
    incomplet = {k: v for k, v in EXEMPLE.items() if k != "persistence"}
    assert client.post("/score", json=incomplet).status_code == 422
