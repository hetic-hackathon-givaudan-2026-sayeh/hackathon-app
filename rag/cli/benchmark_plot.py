"""Génère benchmark_trendpulse.png (V1 vs V2) à partir de data/cases.csv."""
import sys
import numpy as np, pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import confusion_matrix, precision_score, recall_score, f1_score, accuracy_score
from app.scoring import durability_score, PILLARS, DURABLE_THRESHOLD

path = sys.argv[1] if len(sys.argv) > 1 else "data/cases.csv"
out = sys.argv[2] if len(sys.argv) > 2 else "benchmark_trendpulse.png"
df = pd.read_csv(path)
y = (df["label"] == "durable").astype(int)

df["durability"] = [durability_score(r[PILLARS].to_dict(), r["viral_spike"]) for _, r in df.iterrows()]
p1 = (df["durability"] >= DURABLE_THRESHOLD).astype(int)
X = df[PILLARS + ["viral_spike"]]
model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
p2 = cross_val_predict(model, X, y, cv=StratifiedKFold(5, shuffle=True, random_state=42))

def metrics(p):
    return [accuracy_score(y, p), precision_score(y, p), recall_score(y, p), f1_score(y, p)]

v1, v2 = metrics(p1), metrics(p2)
m1, m2 = confusion_matrix(y, p1), confusion_matrix(y, p2)
errs = df[p1 != y]

fig = plt.figure(figsize=(14, 6.2), dpi=150)
gs = fig.add_gridspec(2, 3, width_ratios=[2.1, 1, 1], hspace=0.55, wspace=0.35)
c1, c2 = "#4C72B0", "#DD8452"

ax = fig.add_subplot(gs[:, 0])
x = np.arange(4); w = 0.36
b1 = ax.bar(x - w/2, v1, w, label=f"V1 règles (seuil {DURABLE_THRESHOLD})", color=c1)
b2 = ax.bar(x + w/2, v2, w, label="V2 régression logistique (CV 5 plis)", color=c2)
for b in list(b1) + list(b2):
    ax.text(b.get_x() + b.get_width()/2, b.get_height() + 0.01, f"{b.get_height():.2f}", ha="center", fontsize=10)
ax.set_xticks(x); ax.set_xticklabels(["Accuracy", "Précision", "Rappel", "F1"], fontsize=11)
ax.set_ylim(0, 1.15); ax.set_ylabel("Score")
ax.set_title(f"Métriques sur les {len(df)} cas de référence", fontsize=13, fontweight="bold")
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.09), fontsize=9, frameon=False)
for s in ("top", "right"): ax.spines[s].set_visible(False)

def cm(pos, mat, title, cmap):
    a = fig.add_subplot(pos)
    a.imshow(mat, cmap=cmap, vmin=0, vmax=mat.max() + 1)
    for i in range(2):
        for j in range(2):
            a.text(j, i, int(mat[i][j]), ha="center", va="center", fontsize=16, fontweight="bold",
                   color="white" if mat[i][j] > mat.max() * 0.6 else "black")
    a.set_xticks([0, 1]); a.set_xticklabels(["Prédit buzz", "Prédit durable"], fontsize=8)
    a.set_yticks([0, 1]); a.set_yticklabels(["Vrai buzz", "Vrai durable"], fontsize=8)
    a.set_title(title, fontsize=10, fontweight="bold")

cm(gs[0, 1], m1, "V1 : matrice de confusion", "Blues")
cm(gs[0, 2], m2, "V2 : matrice de confusion", "Oranges")

t = fig.add_subplot(gs[1, 1:]); t.axis("off")
t.text(0, 0.95, "Cas mal classés par V1 :", fontsize=10, fontweight="bold", va="top")
lines = "\n".join(f"• {r.trend} : durabilité {r.durability:.1f} (vrai : {r.label})" for r in errs.itertuples()) or "• aucun"
t.text(0, 0.72, lines, fontsize=10, va="top")
t.text(0, 0.22, "Limites : peu de cas, notes estimées, labels rétrospectifs.\nUn score parfait de V2 est probablement du sur-apprentissage.",
       fontsize=9, va="top", style="italic", color="#444")

fig.suptitle("TrendPulse : benchmark V1 vs V2", fontsize=15, fontweight="bold", y=0.99)
fig.savefig(out, bbox_inches="tight", facecolor="white")
print("Image créée :", out)
