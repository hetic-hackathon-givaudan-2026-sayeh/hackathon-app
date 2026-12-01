"""Évalue V1 (scoring à règles) et V2 (régression logistique) sur data/cases.csv.

    python -m cli.evaluate                 # jeu de référence par défaut
    python -m cli.evaluate autre.csv       # un autre jeu, mêmes colonnes
"""
import sys

import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from app.scoring import DURABLE_THRESHOLD, PILLARS, durability_score

DEFAULT_PATH = "data/cases.csv"


def metrics(y, pred) -> dict:
    """Matrice de confusion et métriques d'une série de prédictions (1 = durable)."""
    tn, fp, fn, tp = confusion_matrix(y, pred, labels=[0, 1]).ravel()
    return {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp),
            "accuracy": round(accuracy_score(y, pred), 2),
            "precision": round(precision_score(y, pred, zero_division=0), 2),
            "recall": round(recall_score(y, pred, zero_division=0), 2),
            "f1": round(f1_score(y, pred, zero_division=0), 2)}


def evaluate(path: str = DEFAULT_PATH) -> dict:
    """Calcule les métriques de V1 et V2 et la liste des cas mal classés par V1."""
    df = pd.read_csv(path)
    y = (df["label"] == "durable").astype(int)

    # V1 : scoring à règles
    df["durability"] = [durability_score(r[PILLARS].to_dict(), r["viral_spike"])
                        for _, r in df.iterrows()]
    pred_v1 = (df["durability"] >= DURABLE_THRESHOLD).astype(int)

    # V2 : régression logistique, validation croisée (évite le surapprentissage sur 30 cas)
    X = df[PILLARS + ["viral_spike"]]
    model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
    cv = StratifiedKFold(5, shuffle=True, random_state=42)
    pred_v2 = cross_val_predict(model, X, y, cv=cv)

    return {"v1": metrics(y, pred_v1), "v2": metrics(y, pred_v2),
            "v1_errors": df.loc[pred_v1 != y, ["trend", "durability", "label"]]}


def print_report(name: str, m: dict) -> None:
    print(f"\n== {name} ==")
    print(f"matrice de confusion  [[TN={m['tn']} FP={m['fp']}] [FN={m['fn']} TP={m['tp']}]]")
    print(f"accuracy={m['accuracy']:.2f}  precision={m['precision']:.2f}  "
          f"recall={m['recall']:.2f}  F1={m['f1']:.2f}")


def main() -> None:
    result = evaluate(sys.argv[1] if len(sys.argv) > 1 else DEFAULT_PATH)
    print_report(f"V1 scoring (seuil {DURABLE_THRESHOLD})", result["v1"])
    print_report("V2 régression logistique (CV 5 plis)", result["v2"])
    errors = result["v1_errors"]
    print("\nCas mal classés par V1 :")
    print(errors.to_string(index=False) if len(errors) else "aucun")


if __name__ == "__main__":
    main()
