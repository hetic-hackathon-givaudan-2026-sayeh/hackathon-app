# 0006. Héberger TrendPulse en ligne pour la semaine 2

- Statut : acceptée
- Date : 2026-11-30 (mise à jour 2026-12-06 pour refléter ce qui tourne réellement)
- Décideurs : Sayeh (tech-lead), avec l'équipe

## Contexte

Le jury de la semaine 2 attend un **lien public cliquable**, en ligne jusqu'au
31 décembre, **à 0 €**, **sans secret dans l'image**, avec l'**IA derrière un
cache**, et le lien doit **marcher sans l'équipe**. Démo jeudi 3 déc., tag `m3`
dimanche 6 déc. 23h50. Équipe petite (1 tech-lead, 2 Product, 2 Data/IA dont un
arrivé en semaine 2). Contrainte dominante : **minimiser le risque** à 3 jours
de la démo — un lien qui marche le jour J vaut mieux qu'une archi parfaite.

Composants à héberger :

- un **front statique** (Vite + React, `web/`) ;
- une **API Node/Express** (`api/`) : comptes légers, clients, secteurs,
  propositions (ex-« rendez-vous »), persistés en base ;
- une **data-api FastAPI** (branche `ia`) : tendances, scores et prévisions du
  modèle, servis au front en « mode réel » (`/data-api/trends/*`, `/predict/*`) ;
- **PostgreSQL** (comptes d'un côté, données du modèle de l'autre).

Ollama / le RAG / ngrok restent **en local** (hors périmètre en ligne).

## Critères (écrits avant le choix)

Éliminatoires : (1) coût réel 0 € ; (2) la base doit survivre jusqu'au 31 déc
(pas d'expiration à 30/90 jours) ; (3) accepte un Dockerfile ou un build
statique ; (4) secrets hors image.
Pondérés : (5) déjà maîtrisé par l'équipe (réduit le risque à 3 jours) ; (6)
pas de carte bancaire exigée ; (7) temps de réveil après veille acceptable.

## Options (offres consultées le 2026-11-30)

**Base de données**

- **Neon** (retenu) — Postgres 16, gratuit permanent, scale-to-zero, réveil ~1 s.
- **Supabase** — gratuit mais **pause après 1 semaine d'inactivité** → risque sur
  un lien qui doit rester joignable. Écarté (sauf si on bâtit l'auth dessus en V2).
- **Render Postgres** — écarté : expire au bout de 90 jours.
- **Railway Postgres** — écarté : crédit d'essai puis payant.

**Back (API Node + data-api FastAPI)**

- **Render** (retenu) — gratuit, déploie un Dockerfile depuis GitHub, déjà
  maîtrisé (Shiftly). Défaut : cold start (~30-60 s après 15 min d'inactivité),
  atténué par un pinger gratuit toutes les ~10 min.
- **Railway** — pas de cold start mais payant après le crédit. Écarté.
- **Fly.io** — gratuit sans cold start mais inconnu de l'équipe → risque
  d'apprentissage à 3 jours. Écarté.

**Front statique**

- **Render Static Site** (retenu) — gratuit, build de `web/`, même plateforme que
  les deux API (un seul fournisseur à gérer), pas de cold start (statique).
- **Vercel** — envisagé au départ (déjà utilisé sur Oposita) mais **écarté** pour
  tout regrouper sur Render et éviter un 2ᵉ fournisseur + la config CORS/proxy
  croisée.

## Décision

**Architecture B : front statique séparé + deux API.** Tout sur **Render**, base
sur **Neon**.

| Composant        | Hébergeur                    | Service               | Branche déployée | Base lue                    |
| ---------------- | ---------------------------- | --------------------- | ---------------- | --------------------------- |
| Front statique   | Render (Static Site)         | `trendpulse-web`      | `develop`        | —                           |
| API Node         | Render (Web Service, Docker) | `trendpulse-api`      | `develop`        | Neon `neondb`               |
| data-api FastAPI | Render (Web Service, Docker) | `trendpulse-data-api` | `ia`             | Neon `trendpulse_data`      |
| PostgreSQL       | Neon                         | projet `trendpulse`   | —                | `neondb`, `trendpulse_data` |

Raison principale : trois outils déjà connus (Render, Neon) → mise en ligne en
quelques heures, risque minimal avant la démo.

Décision liée : **l'IA générative (Ollama) est absente en prod**. Les tendances,
scores et prévisions sont **pré-calculés et écrits en base** (voir
l'**ADR 0007 — cache**). La data-api ne fait que servir ce cache ; les routes de
génération (`/api/ai`) restent un bonus montré en local, pas une dépendance du
lien public.

## Stratégie de déploiement

- **Déclencheur** : auto-deploy Render sur push de la branche (front + API Node :
  `develop` ; data-api : `ia`). **À corriger pour `m3`** : la prod doit tourner
  sur `main` (voir « Conséquences / à revoir »).
- **Secrets** : variables d'environnement dans la console Render (`DATABASE_URL`,
  `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, clé `X-API-Key` de la data-api). Jamais
  dans l'image ni dans un `VITE_` du front. `.dockerignore` exclut `.env`,
  `node_modules`, `db/data`.
- **Schéma de base** : chargé une fois sur Neon via `psql` (SQL d'init de `db/`),
  données de démonstration fictives uniquement.
- **Cache** : pré-calculé par le batch (GitHub Actions) et écrit en base ; détaillé
  dans l'ADR 0007.
- **Vérification** : `/api/health` répond OK, un parcours démo marche, le lien
  répond depuis un téléphone en 4G, machines de l'équipe éteintes.
- **Rollback** : redeploy de la version précédente depuis la console Render.

## Conséquences

- **Positives** : lien public autonome (ne dépend que des services Render + Neon,
  ni Ollama ni ngrok) ; secrets hors image ; mise en ligne rapide car outils
  connus.
- **Négatives acceptées** : cold start Render sur le gratuit (atténué par le
  pinger) ; IA générative dégradée en ligne (assumée, bonus local) ; trois
  services + une base à surveiller.
- **À revoir si** : Render devient payant ; le cold start gêne la démo malgré le
  pinger (→ envisager un plan payant sur la seule data-api) ; on décide de bâtir
  l'auth/notifs (→ reconsidérer Supabase).
- **Écart connu à corriger avant `m3`** : la prod déploie depuis `develop`/`ia`
  alors que le sujet demande le tag `m3` sur `main` = le commit qui tourne en
  prod. Action : fusionner `develop` → `main`, repointer `trendpulse-web` et
  `trendpulse-api` sur `main`, puis taguer `main`.

> L'ADR 0007 (cache) complète celui-ci. L'ADR 0002 (fournisseur d'IA local)
> reste valable : l'IA tourne chez nous, jamais chez un tiers.
