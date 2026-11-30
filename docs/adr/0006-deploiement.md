# 0006. Héberger TrendPulse en ligne pour la semaine 2

- Statut : proposée
- Date : 2026-11-30
- Décideurs : Sayeh (tech-lead) — à valider avec l'équipe

## Contexte

Le jury de la semaine 2 attend un **lien public cliquable**, en ligne jusqu'au
31 décembre, à 0 €, sans secret dans l'image. Démo jeudi 3 déc., tag `m3`
dimanche 6 déc. 23h50. L'équipe est petite (tech-lead, PM, 2 data dont un
arrivé en semaine 2). Contrainte forte : **minimiser le risque**, pas viser la
perfection. Le facteur décisif est qu'un outil déployé doit encore marcher le
jour de la démo.

Architecture à héberger : un front statique (Vite + React, `web/`), une API
Node/Express (`api/`, port 3000) qui lit Postgres, et Postgres lui-même. Le
front appelle l'API en same-origin (`/api/...`), sans URL codée en dur.
Ollama, le RAG et ngrok restent **en local** (hors périmètre en ligne).

## Options

### Base de données (Postgres)

- **Neon** (retenu) — Postgres 16, gratuit permanent, scale-to-zero, réveil
  ~1 s. C'est aussi ce que Vercel Postgres utilise désormais.
- **Supabase** — gratuit, mais **se met en pause après 1 semaine d'inactivité**
  (réactivation manuelle) : risque pour un lien qui doit rester en ligne.
  Intérêt seulement si on bâtit le login/notifs dessus (V2, auth incluse).
- **Aiven** — gratuit, managé classique, sans intérêt spécifique ici.
- **Render Postgres** — écarté : expire au bout de 90 jours.
- **Railway Postgres** — écarté : crédit d'essai puis payant.

### Backend (API Express)

- **Render** (retenu) — gratuit, déploie un Dockerfile depuis GitHub, déjà
  maîtrisé par l'équipe (Shiftly). Défaut : cold start (~45 s après 15 min
  d'inactivité), corrigé par un pinger gratuit (cron-job.org) toutes les 10 min.
- **Railway** — pas de cold start, mais payant après le crédit d'essai.
- **Fly.io** — gratuit et sans cold start, mais inconnu de l'équipe : temps
  d'apprentissage = risque à 3 jours de la démo.

### Front

- **Vercel** (retenu) — gratuit, rapide, déjà utilisé (Oposita). Le front
  étant statique, une règle `vercel.json` renvoie `/api/*` vers l'API Render.

## Décision

**Neon (DB) + Render (API) + Vercel (front).**

Raison principale : ce sont trois outils que l'équipe maîtrise déjà (Render,
Vercel) ou qui sont le standard gratuit sans piège (Neon). À 3 jours de la
démo, utiliser du connu réduit le risque plus sûrement qu'un outil
techniquement un peu meilleur mais nouveau.

Décision liée : l'IA (narration/chatbot) dépend d'Ollama, absent en prod.
Pour que le lien marche seul, les tendances et scores sont **pré-calculés et
écrits en base** (cache). Les routes `/api/ai` et `/api/data/ask` deviennent
un bonus montré en local, pas une dépendance du lien public.

## Conséquences

- Positives :
  - Lien public autonome : il ne dépend que de l'API + Neon, ni Ollama ni ngrok.
  - Secrets (`DATABASE_URL`, clés) en variables d'environnement côté hébergeur,
    jamais dans l'image.
  - Outils connus → mise en ligne en quelques heures.
- Négatives acceptées :
  - Cold start Render sur le plan gratuit, atténué par un pinger.
  - `/api/ai` dégradé en ligne (pas d'Ollama) : assumé, c'est un bonus local.
  - Trois fournisseurs à gérer au lieu d'un.
- Condition de révision : si Render devient payant, si le cold start gêne la
  démo malgré le pinger, ou si on décide de bâtir le login/notifs (alors
  reconsidérer Supabase pour son auth intégrée).
