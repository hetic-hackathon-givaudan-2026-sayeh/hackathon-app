// Comptes légers : un utilisateur = un nom + un e-mail, sans mot de passe.
// Ce n'est PAS une authentification : quiconque connaît l'e-mail retrouve les données de la personne,
// et les identifiants d'utilisateur sont devinables. Acceptable pour une démo, jamais à présenter
// comme sécurisé (vraie authentification = chantier suivant).
import type { Express, Request, Response } from 'express';

// Le seul accès à la base : pool.query (un Pool de pg, ou tout objet qui en a la forme)
export type Base = {
  query: (
    texte: string,
    valeurs?: unknown[],
  ) => Promise<{ rows: Record<string, unknown>[]; rowCount?: number | null }>;
};

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom        TEXT NOT NULL,
    email      TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS user_clients (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    nom        TEXT NOT NULL,
    type       TEXT,
    secteur    TEXT,
    pays       TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS user_sectors (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    secteur    TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, secteur)
  );
  CREATE TABLE IF NOT EXISTS user_rdv (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    client     TEXT,
    tendance   TEXT,
    date_rdv   DATE,
    notes      TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

export async function preparerComptes(base: Base) {
  await base.query(SCHEMA);
}

const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;
const texte = (v: unknown, max: number) =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';
const optionnel = (v: unknown, max: number) => texte(v, max) || null;

class Refus extends Error {
  constructor(
    public statut: number,
    message: string,
  ) {
    super(message);
  }
}

function entier(v: unknown, nom: string): number {
  const n = typeof v === 'string' && /^\d{1,9}$/.test(v) ? Number(v) : NaN;
  if (!Number.isSafeInteger(n) || n < 1)
    throw new Refus(400, `${nom} doit être un entier positif`);
  return n;
}

async function etat(base: Base, userId: number) {
  const [clients, secteurs, rdv] = await Promise.all([
    base.query(
      `SELECT id, nom, type, secteur, pays FROM user_clients
       WHERE user_id = $1 ORDER BY id`,
      [userId],
    ),
    base.query(
      'SELECT secteur FROM user_sectors WHERE user_id = $1 ORDER BY id',
      [userId],
    ),
    base.query(
      `SELECT id, client, tendance, to_char(date_rdv, 'YYYY-MM-DD') AS date_rdv, notes
       FROM user_rdv WHERE user_id = $1 ORDER BY id`,
      [userId],
    ),
  ]);
  return {
    clients: clients.rows,
    secteurs: secteurs.rows.map((r) => r.secteur as string),
    rdv: rdv.rows,
  };
}

export function routesComptes(server: Express, base: Base) {
  // Les erreurs de validation sortent en JSON clair ; le reste est une 500 sans détail interne
  const proteger =
    (suite: (req: Request, res: Response) => Promise<void>) =>
    async (req: Request, res: Response) => {
      try {
        await suite(req, res);
      } catch (e) {
        if (e instanceof Refus) {
          res.status(e.statut).json({ error: e.message });
          return;
        }
        // 23503 : l'utilisateur n'existe pas (clé étrangère)
        if ((e as { code?: string }).code === '23503') {
          res.status(404).json({ error: 'Utilisateur inconnu' });
          return;
        }
        console.error('comptes :', (e as Error).message);
        res.status(500).json({ error: 'Erreur serveur' });
      }
    };

  // 1re connexion et retour d'un coup : l'e-mail identifie la personne
  server.post(
    '/api/session',
    proteger(async (req, res) => {
      const nom = texte(req.body?.nom, 100);
      const email = texte(req.body?.email, 254).toLowerCase();
      if (!nom) throw new Refus(400, 'Le nom est requis');
      if (!EMAIL.test(email)) throw new Refus(400, 'Adresse e-mail invalide');
      const { rows } = await base.query(
        `INSERT INTO users (nom, email) VALUES ($1, $2)
         ON CONFLICT (email) DO UPDATE SET nom = EXCLUDED.nom
         RETURNING id, nom, email`,
        [nom, email],
      );
      const u = rows[0];
      res.json({
        user_id: u.id,
        nom: u.nom,
        email: u.email,
        ...(await etat(base, u.id as number)),
      });
    }),
  );

  server.post(
    '/api/users/:id/clients',
    proteger(async (req, res) => {
      const userId = entier(req.params.id, 'id');
      const nom = texte(req.body?.nom, 120);
      if (!nom) throw new Refus(400, 'Le nom du client est requis');
      const { rows } = await base.query(
        `INSERT INTO user_clients (user_id, nom, type, secteur, pays)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, nom, type, secteur, pays`,
        [
          userId,
          nom,
          optionnel(req.body?.type, 120),
          optionnel(req.body?.secteur, 60),
          optionnel(req.body?.pays, 120),
        ],
      );
      res.status(201).json(rows[0]);
    }),
  );

  server.delete(
    '/api/users/:id/clients/:clientId',
    proteger(async (req, res) => {
      const userId = entier(req.params.id, 'id');
      const clientId = entier(req.params.clientId, 'clientId');
      const r = await base.query(
        'DELETE FROM user_clients WHERE id = $1 AND user_id = $2',
        [clientId, userId],
      );
      if (!r.rowCount) throw new Refus(404, 'Client introuvable');
      res.status(204).end();
    }),
  );

  server.post(
    '/api/users/:id/sectors',
    proteger(async (req, res) => {
      const userId = entier(req.params.id, 'id');
      const secteur = texte(req.body?.secteur, 60);
      if (!secteur) throw new Refus(400, 'Le secteur est requis');
      await base.query(
        `INSERT INTO user_sectors (user_id, secteur) VALUES ($1, $2)
         ON CONFLICT (user_id, secteur) DO NOTHING`,
        [userId, secteur],
      );
      res.status(201).json({ secteur });
    }),
  );

  server.delete(
    '/api/users/:id/sectors/:secteur',
    proteger(async (req, res) => {
      const userId = entier(req.params.id, 'id');
      await base.query(
        'DELETE FROM user_sectors WHERE user_id = $1 AND secteur = $2',
        [userId, texte(req.params.secteur, 60)],
      );
      res.status(204).end();
    }),
  );

  server.post(
    '/api/users/:id/rdv',
    proteger(async (req, res) => {
      const userId = entier(req.params.id, 'id');
      const date = optionnel(req.body?.date_rdv, 10);
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))
        throw new Refus(400, 'date_rdv doit être au format AAAA-MM-JJ');
      const { rows } = await base.query(
        `INSERT INTO user_rdv (user_id, client, tendance, date_rdv, notes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, client, tendance, to_char(date_rdv, 'YYYY-MM-DD') AS date_rdv, notes`,
        [
          userId,
          optionnel(req.body?.client, 120),
          optionnel(req.body?.tendance, 120),
          date,
          optionnel(req.body?.notes, 2000),
        ],
      );
      res.status(201).json(rows[0]);
    }),
  );

  // Le rythme du compte alimente la ligne d'abonnement newsletter qui partage son e-mail (table abonnes).
  // L'abonnement lui-même se crée à l'inscription depuis l'écran newsletter : ici on ne fait que le tenir à jour.
  server.post(
    '/api/users/:id/newsletter',
    proteger(async (req, res) => {
      const userId = entier(req.params.id, 'id');
      const rythme = texte(req.body?.rythme, 20);
      if (!['hebdo', 'quinzaine', 'mois'].includes(rythme))
        throw new Refus(400, 'rythme doit valoir hebdo, quinzaine ou mois');
      const u = await base.query('SELECT email FROM users WHERE id = $1', [
        userId,
      ]);
      if (!u.rows.length) throw new Refus(404, 'Utilisateur inconnu');
      let abonne = false;
      try {
        const r = await base.query(
          'UPDATE abonnes SET rythme = $2 WHERE email = $1',
          [u.rows[0].email, rythme],
        );
        abonne = Boolean(r.rowCount);
      } catch (e) {
        // 42P01 : la table abonnes n'existe pas encore, donc pas d'abonné
        if ((e as { code?: string }).code !== '42P01') throw e;
      }
      res.json({ abonne });
    }),
  );

  server.delete(
    '/api/users/:id/rdv/:rdvId',
    proteger(async (req, res) => {
      const userId = entier(req.params.id, 'id');
      const rdvId = entier(req.params.rdvId, 'rdvId');
      const r = await base.query(
        'DELETE FROM user_rdv WHERE id = $1 AND user_id = $2',
        [rdvId, userId],
      );
      if (!r.rowCount) throw new Refus(404, 'Rendez-vous introuvable');
      res.status(204).end();
    }),
  );
}
