# 0007. Servir l'IA via un cache pré-calculé en production

- Statut : acceptée
- Date : 2026-12-06
- Décideurs : Sayeh (tech-lead), avec l'équipe Data/IA
- Lié à : ADR 0006 (déploiement), ADR 0002 (fournisseur d'IA local)

## Contexte

Le sujet impose que, en ligne à 0 €, **l'IA soit derrière un cache** : une IA en
direct n'est pas viable (GPU trop cher, quota d'une API commerciale épuisable par
les visiteurs, tunnel ngrok fragile), et un mock n'est pas accepté. Le jury
teste le cache, y compris **une entrée absente** ouverte depuis un téléphone.

Notre « IA » recouvre deux choses distinctes :

1. **Le scoring des tendances** (durabilité, confiance, prévision d'arrivée) —
   **statistique**, pas un LLM : ETS, CUSUM, bootstrap, Theil-Sen, calculé par le
   pipeline Data/IA.
2. **La génération de texte** (explication d'une tendance, argumentaire) — un
   petit modèle local via Ollama (ADR 0002), **absent de la prod**.

## Décision

**La production ne calcule rien en direct : elle sert des résultats pré-calculés
par le vrai pipeline, stockés dans Postgres (Neon).**

- Le **batch** (GitHub Actions, `calcul-data.yml`) exécute le vrai pipeline sur
  les sources, puis écrit tendances, scores et prévisions dans la base
  `trendpulse_data` (Neon). C'est le peuplement du cache — **jamais rempli à la
  main**.
- La **data-api** (FastAPI) lit uniquement ces tables et les sert au front
  (`/data-api/trends/*`, `/predict/*`). Aucun appel modèle en ligne.
- Les textes générés par le LLM, quand ils existent, sont eux aussi pré-calculés
  et stockés ; sinon le front affiche la donnée factuelle sans génération.

### Forme du cache

- **Clé** : identifiant normalisé de la tendance (casse et espaces normalisés),
  - version du modèle + version du prompt.
- **Valeur** : la réponse, le modèle, la version de prompt, la date de génération.
- **Stockage** : tables Postgres du pipeline (`trend_scores`, `forecasts`,
  `narratives`…) dans `trendpulse_data`.
- **Source** : chaque réponse expose son origine — `cache` (pré-calculé) ou
  `direct` — pour que le front l'affiche au lieu de deviner.
- **Miss** : une entrée absente renvoie un **message clair** (et non une erreur),
  et propose les entrées connues.
- **Mise à jour du modèle** : un changement de version de modèle ou de prompt
  change la clé → les réponses sont régénérées par le batch.
- **Contrat** : l'OpenAPI de la data-api inclut le champ `source`.
- La réponse ne contient aucune donnée personnelle et n'est pas un secret.

## Conséquences

- **Positives** : lien autonome et reproductible (mêmes résultats à chaque démo) ;
  0 € ; aucune clé ni quota en ligne ; les données internes ne sortent jamais.
- **Négatives acceptées** : le cache ne couvre que les parcours démo ; une saisie
  libre hors cache ne renvoie pas de génération, seulement un message clair + des
  suggestions ; il faut relancer le batch à chaque changement de modèle/prompt.
- **À revoir si** : on veut de la génération en ligne (→ API commerciale avec
  quota, ou modèle hébergé maîtrisé).

> ⚠️ À CONFIRMER / FINIR AVEC LE BINÔME DATA avant le tag (sinon incohérence —
> le jury teste le miss) :
>
> - [ ] La data-api renvoie-t-elle bien un champ `source` (`cache`/`direct`) ? Si
>       non, c'est un petit ajout FastAPI.
> - [ ] Une tendance absente renvoie-t-elle un **message clair** (pas un 500) ?
> - [ ] Le front **affiche-t-il** la source et oriente-t-il vers les entrées démo ?
> - [ ] L'OpenAPI mentionne-t-il `source` ?
>       Mettre à jour cet ADR pour qu'il décrive **exactement** ce qui tourne.
