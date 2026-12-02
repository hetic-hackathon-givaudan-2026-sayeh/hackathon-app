-- Portefeuille clients (Givaudan) et matching tendance ↔ client.
-- Colonnes alignées sur ClientData et MatchData du front (web/src/apiData.ts).

CREATE TABLE clients (
  id                      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  label                   TEXT NOT NULL,
  sector                  TEXT NOT NULL,
  brand_positioning       TEXT,
  active_markets          TEXT[] NOT NULL DEFAULT '{}',
  innovation_cycle_months INTEGER CHECK (innovation_cycle_months > 0),
  client_data_source      TEXT NOT NULL DEFAULT 'demo'
);

CREATE TABLE matchs (
  id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trend_id           INTEGER NOT NULL REFERENCES tendances (id) ON DELETE CASCADE,
  client_id          INTEGER NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  market             TEXT,
  fit_score          INTEGER CHECK (fit_score BETWEEN 0 AND 100),
  fit_level          TEXT,
  fit_criteria       JSONB NOT NULL DEFAULT '{}',
  opportunity_score  INTEGER CHECK (opportunity_score BETWEEN 0 AND 100),
  client_data_source TEXT,
  UNIQUE (trend_id, client_id)
);

-- Clients de démo (secteurs nourriture ; parfum/beaute prêts dès que le data fournit les tendances)
INSERT INTO clients (label, sector, brand_positioning, active_markets, innovation_cycle_months) VALUES
  ('Maison Arôme',    'boissons',   'Boissons premium d''inspiration japonaise', '{FR, JP}', 9),
  ('Confiserie Lune', 'confiserie', 'Confiserie artisanale haut de gamme',       '{FR}',     12),
  ('LactéoFrais',     'laitier',    'Produits laitiers frais et desserts',       '{FR, EU}', 8),
  ('SnackUp',         'snacking',   'Snacks sains nouvelle génération',          '{FR, JP}', 6);

-- Matching : un match par secteur commun entre une tendance et un client
INSERT INTO matchs (trend_id, client_id, market, fit_score, fit_level, fit_criteria, opportunity_score, client_data_source)
SELECT t.id, c.id, 'FR',
       LEAST(100, round((t.score_opportunite + 100) / 2.0))::int,
       CASE WHEN t.score_opportunite >= 60 THEN 'fort'
            WHEN t.score_opportunite >= 40 THEN 'moyen'
            ELSE 'faible' END,
       jsonb_build_object(
         'secteur_commun', jsonb_build_object('value', 100),
         'marche',         jsonb_build_object('value', CASE WHEN 'FR' = ANY (c.active_markets) THEN 100 ELSE 50 END)
       ),
       t.score_opportunite,
       'demo'
FROM tendances t
JOIN clients c ON c.sector = ANY (t.secteurs);
