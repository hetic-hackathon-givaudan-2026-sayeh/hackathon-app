"""Tests unitaires du scoring V1 (app/scoring.py)."""
import pytest

from app.scoring import (DURABLE_THRESHOLD, OPP_WEIGHTS, WEIGHTS, durability_score,
                         hype_malus, opportunity_score, score_trend)

ALL_80 = {k: 80 for k in WEIGHTS}
BASE_80 = round(80 * sum(WEIGHTS.values()), 1)   # durabilité sans malus pour des piliers à 80


def test_poids_opportunite_somment_a_1():
    assert sum(OPP_WEIGHTS.values()) == pytest.approx(1)


@pytest.mark.xfail(strict=True, reason="Défaut connu : les poids V1 somment à 0,95 (score max 95). "
                   "À corriger avec Product, puis recalculer les métriques publiées.")
def test_poids_durabilite_somment_a_1():
    assert sum(WEIGHTS.values()) == pytest.approx(1)


def test_sans_pic_viral_pas_de_malus():
    assert hype_malus(0) == 0
    assert durability_score(ALL_80, 0) == BASE_80


@pytest.mark.parametrize("spike, malus", [(0.5, 0.10), (1, 0.15)])
def test_malus_anti_hype(spike, malus):
    assert hype_malus(spike) == pytest.approx(malus)
    assert durability_score(ALL_80, spike) == pytest.approx(BASE_80 * (1 - malus), abs=0.1)


def test_un_pic_viral_fait_baisser_la_durabilite():
    assert durability_score(ALL_80, 0.9) < durability_score(ALL_80, 0)


def test_opportunite_ponderee():
    assert opportunity_score(100, 100, 100) == 100
    assert opportunity_score(60, 50, 40) == pytest.approx(0.45 * 60 + 0.40 * 50 + 0.15 * 40)


@pytest.mark.parametrize("bad", [-1, 101])
def test_refuse_une_note_hors_bornes(bad):
    with pytest.raises(ValueError):
        durability_score({**ALL_80, "growth": bad})


def test_refuse_un_pic_viral_hors_bornes():
    with pytest.raises(ValueError):
        hype_malus(1.5)


def test_score_trend_decision_et_alerte():
    durable = score_trend({k: 90 for k in WEIGHTS}, 0, fit=90, timing=90)
    assert durable["is_durable"] and durable["alert"]
    assert durable["needs_human_validation"] is True

    buzz = score_trend({k: 30 for k in WEIGHTS}, 0.9, fit=60, timing=50)
    assert not buzz["is_durable"] and not buzz["alert"]


def test_seuil_inclusif():
    note = DURABLE_THRESHOLD / sum(WEIGHTS.values())   # piliers qui donnent pile le seuil
    r = score_trend({k: note for k in WEIGHTS}, 0, fit=50, timing=50)
    assert r["durability"] == DURABLE_THRESHOLD and r["is_durable"]
