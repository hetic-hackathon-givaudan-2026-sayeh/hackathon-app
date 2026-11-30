# Intégration clients / matching + évolution vers le modèle data (B)

> Préparé le 2026-11-30. A (modèle simple) est en ligne et sert de filet.
> B (modèle data riche) est la cible une fois le projet poursuivi.

## 1. État actuel (ce qui est en ligne)

- **Base Neon** `trendpulse` (org ahmed.sayeh67) : tables `tendances`, `criteres`,
  `signaux`, et désormais `clients` + `matchs` (migration `db/init/005-clients.sql`).
  - 5 tendances démo, 4 clients démo, matching par secteur commun.
- **API Render** `trendpulse-api` : https://trendpulse-api-7d7e.onrender.com
  - `GET /api/health` et `GET /api/trends` fonctionnent.
  - ⚠️ `GET /api/clients` et `GET /api/matches` **n'existent pas encore** → à ajouter (section 2).
- **Front** : déployé sur Vercel une fois la PR `vercel.json` mergée (rewrite /api → Render).

## 2. Pont A pour la démo — routes à ajouter dans `api/src/index.ts`

Les tables `clients` et `matchs` sont alignées 1:1 sur `ClientData` et `MatchData`
du front (`web/src/apiData.ts`). Ajouter ces deux routes suffit à alimenter l'écran
« Portefeuille clients » :

```ts
server.get('/api/clients', async (_req, res) => {
  const result = await pool.query(
    `select id, label, sector, brand_positioning, active_markets,
            innovation_cycle_months, client_data_source
     from clients order by label`,
  );
  res.json(result.rows);
});

server.get('/api/matches', async (req, res) => {
  const limit = req.query.limit === undefined ? 100 : Number(req.query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
    res
      .status(400)
      .json({ error: 'limit doit être un entier entre 1 et 1000' });
    return;
  }
  const result = await pool.query(
    `select id, trend_id, client_id, market, fit_score, fit_level,
            fit_criteria, opportunity_score, client_data_source
     from matchs order by fit_score desc nulls last limit $1`,
    [limit],
  );
  res.json(result.rows);
});
```

### ⚠️ Point de vigilance : type de `trend_id`

Dans `chargerDepuisData()`, le front filtre `matches.filter(m => m.trend_id === item.trend.id)`.

- Côté A, `trend_id` est un **entier** (table `matchs`), et `item.trend.id` vient de `/trends`.
- Vérifier que les deux sont comparés dans le **même type** (tout en string ou tout en number),
  sinon le filtre renvoie vide et l'écran matching reste vide **malgré des données correctes**.
- Correctif simple : caster en string des deux côtés au moment de la comparaison.

## 3. Évolution vers B (modèle data riche) — cible

### Pourquoi B

Séparer le cerveau (service data/IA : scoring, signaux, narration, provenance) de la
livraison (API relais + front). Permet de faire évoluer la data science sans toucher
l'API ni le front, et d'encaisser plusieurs runs de scoring, l'historique et la traçabilité.

Le front est **déjà** écrit pour B (`chargerDepuisData` attend `/trends`, `/trends/:id`,
`/clients`, `/matches`, `/pitch` avec `trend.id` string, `latest_score`, `weekly_signals`,
`narrative`, `timing`). Le chantier B est donc surtout côté **service data + hébergement**.

### Ce qu'il reste à faire pour B

1. **Héberger le service data (FastAPI)** — aujourd'hui en local + ngrok, instable.
   - Option : Render (Docker), comme l'API. Variables : accès à sa source de données.
   - Lui donner une URL stable (fini le tunnel ngrok qui change à chaque redémarrage).
2. **Brancher l'API relais** : `DATA_API_URL` + `DATA_API_KEY` pointent vers cette URL
   stable au lieu du tunnel. Les routes `/api/data/ask` et le relais existent déjà.
3. **Aligner les ids** : stabiliser `trend.id` (string/UUID venant du pipeline data),
   et faire correspondre `matchs.trend_id` à cet id.
4. **Migration douce** : A reste en ligne pendant que B monte ; on bascule le front
   sur les endpoints B une fois le service data hébergé et testé.

### Checklist d'exécution (à faire à deux avec le data)

- [ ] Récupérer le repo du service data (FastAPI) — accès à confirmer
- [ ] Dockeriser + déployer sur Render, obtenir une URL stable
- [ ] Mettre `DATA_API_URL`/`DATA_API_KEY` dans l'API Render (secrets, par Sayeh)
- [ ] Vérifier `trend.id` cohérent entre `/trends`, `/matches`, `/clients`
- [ ] Tester `chargerDepuisData()` de bout en bout
- [ ] Basculer, garder A comme fallback une version

## 4. Décision

- **Démo jeudi → A** (en ligne, simple, conforme au « faites simple » du prof).
- **Après → B**, avec cette checklist. A ne bloque pas B : migration progressive.
