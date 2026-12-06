-- Comptes légers : identification par nom + e-mail, sans mot de passe (démo, pas une vraie authentification).
-- L'API crée aussi ces tables au démarrage si elles manquent (api/src/comptes.ts) : ce fichier sert au dev local.
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom        TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un client ajouté = une ligne liée à l'utilisateur
CREATE TABLE IF NOT EXISTS user_clients (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  nom        TEXT NOT NULL,
  type       TEXT,
  secteur    TEXT,
  pays       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un secteur suivi = une ligne
CREATE TABLE IF NOT EXISTS user_sectors (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  secteur    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, secteur)
);

-- Un rendez-vous = une ligne (cloisonné par utilisateur)
CREATE TABLE IF NOT EXISTS user_rdv (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  client     TEXT,
  tendance   TEXT,
  date_rdv   DATE,
  notes      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
