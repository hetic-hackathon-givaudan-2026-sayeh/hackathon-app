// Compte léger : nom + e-mail, sans mot de passe. Les clients, secteurs suivis et rendez-vous sont
// enregistrés côté API et retrouvés à la reconnexion. Ce n'est PAS une vraie authentification :
// quiconque connaît l'e-mail retrouve les données (à ne jamais présenter comme sécurisé).
import { CLIENTS, type Client, type Secteur } from '../donnees/base';
import type { Config, RendezVous } from './tp';

const CLE_SESSION = 'tp_session';
const CLE_SYNC = 'tp_sync';
const DONNEES = ['tp-config', 'tp-rdv', 'tp-cycle', 'tp-lu'];
const SECTEURS: string[] = ['food', 'fragrance', 'beauty'];

export type Session = { user_id: number; nom: string; email: string };

type LigneClient = {
  id: number;
  nom: string;
  type: string | null;
  secteur: string | null;
  pays: string | null;
};
type LigneRdv = {
  id: number;
  client: string | null;
  tendance: string | null;
  date_rdv: string | null;
  notes: string | null;
};
type Reponse = Session & {
  clients: LigneClient[];
  secteurs: string[];
  rdv: LigneRdv[];
};
// Ce que l'API connaît déjà, pour n'envoyer que la différence (clés : nom du client, « tendance|client »)
type Sync = {
  user_id: number;
  clients: Record<string, number>;
  secteurs: string[];
  rdv: Record<string, number>;
};

const signaler = () => window.dispatchEvent(new Event('tp-change'));

function lire<T>(cle: string): T | null {
  try {
    const v = localStorage.getItem(cle);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function ecrire(cle: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(cle);
    else localStorage.setItem(cle, JSON.stringify(v));
  } catch {
    /* stockage indisponible : le compte reste côté API */
  }
}

export const session = () => lire<Session>(CLE_SESSION);

async function appeler<T>(
  methode: string,
  chemin: string,
  corps?: unknown,
): Promise<T> {
  const r = await fetch(`/api${chemin}`, {
    method: methode,
    headers: corps ? { 'content-type': 'application/json' } : undefined,
    body: corps ? JSON.stringify(corps) : undefined,
    signal: AbortSignal.timeout(60_000),
  });
  if (r.status === 204) return undefined as T;
  const json = r.headers.get('content-type')?.includes('json')
    ? await r.json()
    : null;
  if (!r.ok) throw new Error(json?.error ?? `Erreur ${r.status}`);
  return json as T;
}

const lireSync = (userId: number): Sync => {
  const s = lire<Sync>(CLE_SYNC);
  return s && s.user_id === userId
    ? s
    : { user_id: userId, clients: {}, secteurs: [], rdv: {} };
};

// Remplace l'état local par celui du compte
function hydrater(rep: Reponse) {
  const meme = lire<Sync>(CLE_SYNC)?.user_id === rep.user_id;
  // Un autre compte repart d'un espace vierge : rien du précédent ne reste dans le navigateur
  if (!meme) for (const cle of DONNEES) ecrire(cle, null);
  const ancien = meme ? lire<Config>('tp-config') : null;

  const sync: Sync = {
    user_id: rep.user_id,
    clients: {},
    secteurs: rep.secteurs,
    rdv: {},
  };
  const ids: string[] = [];
  const importes: Client[] = [];
  for (const l of rep.clients) {
    const crm = CLIENTS.find((c) => c.nom === l.nom);
    const id = crm ? crm.id : `IMP${importes.length + 1}`;
    sync.clients[l.nom] = l.id;
    ids.push(id);
    if (!crm)
      importes.push({
        id,
        nom: l.nom,
        type: l.type ?? '',
        secteur: (SECTEURS.includes(l.secteur ?? '') ? l.secteur : '') as
          Secteur | '',
        marches: l.pays ? l.pays.split(',').filter(Boolean) : [],
        importe: true,
      });
  }
  const domaines = rep.secteurs.filter((s) =>
    SECTEURS.includes(s),
  ) as Secteur[];
  const config: Config | null =
    ids.length || domaines.length
      ? {
          prenom: ancien?.prenom || rep.nom.split(' ')[0],
          fonction: ancien?.fonction ?? '',
          domaines,
          continents: ancien?.continents ?? [],
          marches: ancien?.marches ?? [],
          clients: ids,
          importes,
          rythme: ancien?.rythme ?? 'quinzaine',
        }
      : null;
  ecrire('tp-config', config);

  const tous = [...CLIENTS, ...importes];
  const rdv: RendezVous[] = [];
  for (const r of rep.rdv) {
    let extra: Partial<RendezVous> = {};
    try {
      extra = r.notes ? JSON.parse(r.notes) : {};
    } catch {
      /* notes libres : on garde les valeurs par défaut */
    }
    const cl = tous.find((c) => c.nom === r.client);
    sync.rdv[`${r.tendance}|${r.client}`] = r.id;
    rdv.push({
      t: r.tendance ?? '',
      client: cl ? cl.id : (r.client ?? ''),
      declare: extra.declare ?? '',
      prevu: extra.prevu ?? null,
      prevuIso: r.date_rdv,
      marge: extra.marge ?? '',
      verdict: extra.verdict ?? 'surveiller',
      cycle: extra.cycle ?? 9,
    });
  }
  ecrire('tp-rdv', rdv);
  ecrire(CLE_SYNC, sync);
  signaler();
}

export async function ouvrirSession(nom: string, email: string) {
  const rep = await appeler<Reponse>('POST', '/session', { nom, email });
  ecrire(CLE_SESSION, {
    user_id: rep.user_id,
    nom: rep.nom,
    email: rep.email,
  } satisfies Session);
  hydrater(rep);
}

// Au chargement de l'app : on relit le compte (silencieux si l'API ne répond pas, le cache local sert)
export async function recharger() {
  const s = session();
  if (!s) return;
  try {
    hydrater(
      await appeler<Reponse>('POST', '/session', {
        nom: s.nom,
        email: s.email,
      }),
    );
  } catch {
    /* hors ligne : on garde l'état local */
  }
}

export function quitter() {
  ecrire(CLE_SESSION, null);
  ecrire(CLE_SYNC, null);
  for (const cle of DONNEES) ecrire(cle, null);
  signaler();
}

// Les envois partent l'un après l'autre : deux enregistrements rapprochés ne se doublent pas
let file: Promise<void> = Promise.resolve();
const enchainer = (tache: () => Promise<void>) => {
  file = file.then(tache).catch((e: Error) => {
    console.error('compte : enregistrement impossible,', e.message);
  });
};

export function pousserConfig(c: Config) {
  const s = session();
  if (!s) return;
  enchainer(async () => {
    const base = `/users/${s.user_id}`;
    const sync = lireSync(s.user_id);
    const sauver = () => ecrire(CLE_SYNC, sync);
    const voulus = c.clients
      .map(
        (id) =>
          CLIENTS.find((x) => x.id === id) ??
          c.importes.find((x) => x.id === id),
      )
      .filter((x): x is Client => Boolean(x));
    const noms = new Set(voulus.map((x) => x.nom));
    for (const cl of voulus) {
      if (cl.nom in sync.clients) continue;
      const r = await appeler<LigneClient>('POST', `${base}/clients`, {
        nom: cl.nom,
        type: cl.type,
        secteur: cl.secteur,
        pays: cl.marches.join(','),
      });
      sync.clients[cl.nom] = r.id;
      sauver();
    }
    for (const [nom, id] of Object.entries(sync.clients)) {
      if (noms.has(nom)) continue;
      await appeler('DELETE', `${base}/clients/${id}`);
      delete sync.clients[nom];
      sauver();
    }
    for (const sect of c.domaines) {
      if (sync.secteurs.includes(sect)) continue;
      await appeler('POST', `${base}/sectors`, { secteur: sect });
      sync.secteurs.push(sect);
      sauver();
    }
    for (const sect of [...sync.secteurs]) {
      if (c.domaines.includes(sect as Secteur)) continue;
      await appeler('DELETE', `${base}/sectors/${encodeURIComponent(sect)}`);
      sync.secteurs = sync.secteurs.filter((x) => x !== sect);
      sauver();
    }
    // Le rythme du compte tient à jour l'abonnement newsletter de la même adresse
    await appeler('POST', `${base}/newsletter`, { rythme: c.rythme });
  });
}

export function pousserRdv(liste: RendezVous[]) {
  const s = session();
  if (!s) return;
  enchainer(async () => {
    const base = `/users/${s.user_id}`;
    const sync = lireSync(s.user_id);
    const sauver = () => ecrire(CLE_SYNC, sync);
    const importes = lire<Config>('tp-config')?.importes ?? [];
    const nomDe = (id: string) =>
      [...CLIENTS, ...importes].find((c) => c.id === id)?.nom ?? id;
    const voulus = new Map(liste.map((r) => [`${r.t}|${nomDe(r.client)}`, r]));
    for (const [cle, r] of voulus) {
      if (cle in sync.rdv) continue;
      const row = await appeler<LigneRdv>('POST', `${base}/rdv`, {
        client: nomDe(r.client),
        tendance: r.t,
        date_rdv: r.prevuIso ?? null,
        notes: JSON.stringify({
          declare: r.declare,
          prevu: r.prevu,
          marge: r.marge,
          verdict: r.verdict,
          cycle: r.cycle,
        }),
      });
      sync.rdv[cle] = row.id;
      sauver();
    }
    for (const [cle, id] of Object.entries(sync.rdv)) {
      if (voulus.has(cle)) continue;
      await appeler('DELETE', `${base}/rdv/${id}`);
      delete sync.rdv[cle];
      sauver();
    }
  });
}
