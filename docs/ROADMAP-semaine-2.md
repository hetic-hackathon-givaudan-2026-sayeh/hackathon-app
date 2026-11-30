# TrendPulse — Roadmap Semaine 2

> Objectif du jury : **un lien public cliquable**. Tout se juge à partir de là.
> Règle d'or : on garde **toujours un lien qui marche**. On déploie tôt, on améliore dessus.

## Deadlines

- [ ] **Jeudi 3 déc.** — Démo finale (~20 min, en personne)
- [ ] **Dimanche 6 déc. 23h50** — Tag `m3` (lien + ADR + 2 rétros)
- [ ] Le lien public reste en ligne **jusqu'au 31 déc.**

## Qui fait quoi

- **Toi (tech-lead)** — déploiement, API, intégration, arbitrage
- **Data 1** — données réelles écrites en base (tendances/criteres/signaux)
- **Data 2 (maths/stats)** — modèle, fenêtre de tir, backtest (preuve de valeur)
- **PM** — périmètre démo, script, feuille des groupes

---

## Étape 0 — Socle en ligne (AUJOURD'HUI, priorité absolue)

- [ ] Neon : créer la base, récupérer `DATABASE_URL`
- [ ] Charger les tendances de démo (`db/init/004-tendances-demo.sql`) dans Neon
- [ ] Render : déployer `api` (`DATABASE_URL` en variable d'env, pas dans l'image)
- [ ] Vercel : déployer `web`, rewrite `/api` → URL Render
- [ ] **Lien public en ligne**, collé dans le `README.md` + la feuille des groupes
- [ ] Vérifier : HTTPS actif, aucun `.env` poussé (OK à ce jour)

## Étape 1 — Vraies données (Data 1)

- [ ] Produire 6–10 tendances réelles au format `db/init/003-tendances.sql`
- [ ] Secteurs limités à : boissons, snacking, confiserie, laitier, parfum, beaute
- [ ] Chaque tendance : 3–4 critères + ~12 semaines de signaux
- [ ] Remplacer les données démo par les vraies dans Neon

## Étape 2 — Matching + Front

- [ ] Muscler le matching tendance ↔ secteur/client (`models/matching.py`)
- [ ] Front : Opportunity Feed (liste triée par score d'opportunité) + écran détail
- [ ] Afficher la fenêtre de tir (quand agir) — c'est le différenciateur Givaudan

## Étape 3 — Preuve de valeur (Data 2)

- [ ] Backtest sur 3–5 tendances réelles (données d'avant le pic)
- [ ] Sortir 2 chiffres : délai d'avance (mois) + précision du top 5
- [ ] Anti-bot : validation seulement si confirmé multi-sources (Google Trends + produits réels)

## Étape 4 — Bonus chatbot (MERCREDI, seulement si le socle tient)

- [ ] `AI_BASE_URL` → Groq (gratuit, format OpenAI), clé en variable d'env
- [ ] Petite page chat (lecture seule) branchée sur `/api/ai`
- [ ] Rien d'agentique, pas de droits sur le site

## Étape 5 — Livrables m3 (au fil de l'eau, pas à la fin)

- [ ] `docs/adr/NNNN-deploiement.md` (hébergeur, secrets, IA en cache)
- [ ] `docs/retrospectives/collaboration.md`
- [ ] `docs/retrospectives/ia.md`
- [ ] Lien public dans README + feuille des groupes
- [ ] Tag `m3` posé avant dimanche 23h50

---

## Coupé / V2 (assumé, à écrire dans l'ADR)

- Génération de speech commercial par LLM (remplacé par explication template)
- Notifications Gmail/Slack
- Login / comptes utilisateurs
- IA avec droits sur le site (risque sécurité)
