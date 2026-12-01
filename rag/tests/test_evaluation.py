"""Tests de reproductibilité : jeu de référence et métriques publiées dans README_scoring.md."""
import pandas as pd
import pytest

from app.scoring import PILLARS
from cli.evaluate import DEFAULT_PATH, evaluate


@pytest.fixture(scope="module")
def cases():
    return pd.read_csv(DEFAULT_PATH)


@pytest.fixture(scope="module")
def result():
    return evaluate(DEFAULT_PATH)


def test_jeu_de_reference_equilibre(cases):
    assert len(cases) == 30
    assert cases["label"].value_counts().to_dict() == {"durable": 15, "buzz": 15}
    assert cases["trend"].is_unique


def test_notes_dans_les_bornes(cases):
    assert cases[PILLARS + ["fit", "timing"]].stack().between(0, 100).all()
    assert cases["viral_spike"].between(0, 1).all()
    assert not cases.isna().any().any()


def test_metriques_v1_publiees(result):
    v1 = result["v1"]
    assert (v1["tn"], v1["fp"], v1["fn"], v1["tp"]) == (15, 0, 2, 13)
    assert (v1["accuracy"], v1["precision"], v1["recall"], v1["f1"]) == (0.93, 1.0, 0.87, 0.93)


def test_erreurs_v1_identifiees(result):
    erreurs = result["v1_errors"].set_index("trend")["durability"].to_dict()
    assert erreurs == {"cardamome": 58.5, "kombucha": 55.7}


def test_metriques_v2_publiees(result):
    v2 = result["v2"]
    assert (v2["accuracy"], v2["precision"], v2["recall"], v2["f1"]) == (1.0, 1.0, 1.0, 1.0)


def test_evaluation_deterministe():
    assert evaluate(DEFAULT_PATH)["v2"] == evaluate(DEFAULT_PATH)["v2"]
