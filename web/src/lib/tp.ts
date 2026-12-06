// État du commercial (configuration, cycle, rendez-vous, connexion) et règles de calcul.
// Gardé dans le navigateur ; avec un compte ouvert, clients, secteurs et rendez-vous sont aussi enregistrés côté API (compte.ts).
import { useSyncExternalStore } from 'react';
import { pousserConfig, pousserRdv, session } from './compte';
import { modeReelActif } from './modeReel';
import {
  CLIENTS,
  RYTHMES,
  TENDANCES,
  type Client,
  type Rythme,
  type Secteur,
  type Tendance,
  type Verdict,
} from '../donnees/base';

export type Config = {
  prenom: string;
  fonction: string;
  domaines: Secteur[];
  continents: string[];
  marches: string[];
  clients: string[];
  importes: Client[];
  rythme: Rythme;
};

// Réponse du commercial à une proposition
export type StatutProp = 'envoyee' | 'validee' | 'refusee';
export type RendezVous = {
  t: string;
  client: string;
  declare: string;
  prevu: string | null;
  marge: string;
  verdict: Verdict;
  cycle: number;
  // Date prévue au format AAAA-MM-JJ (enregistrée avec le compte)
  prevuIso?: string | null;
  // Statut de la proposition et date de la réponse du commercial
  statut?: StatutProp;
  reponseLe?: string | null;
};

const EVT = 'tp-change';
let version = 0;
const signaler = () => {
  version++;
  window.dispatchEvent(new Event(EVT));
};

function lire<T>(cle: string, defaut: T): T {
  try {
    const v = localStorage.getItem(cle);
    return v ? (JSON.parse(v) as T) : defaut;
  } catch {
    return defaut;
  }
}
function ecrire(cle: string, v: unknown) {
  try {
    localStorage.setItem(cle, JSON.stringify(v));
  } catch {
    /* stockage indisponible : la démo continue sans mémoire */
  }
  signaler();
}

export const config = () => lire<Config | null>('tp-config', null);
export const enregistrerConfig = (c: Config) => {
  ecrire('tp-config', c);
  pousserConfig(c);
};
export const cycle = () => lire('tp-cycle', 9);
export const reglerCycle = (n: number) =>
  ecrire('tp-cycle', Math.max(3, Math.min(24, n)));
export const rendezVous = () => lire<RendezVous[]>('tp-rdv', []);
export const ecrireRendezVous = (l: RendezVous[]) => {
  ecrire('tp-rdv', l);
  pousserRdv(l);
};

// Connecté : un compte (nom + e-mail) est ouvert dans ce navigateur, voir compte.ts
export const connecte = () => session() !== null;

export const marquerLu = () => {
  try {
    if (localStorage.getItem('tp-lu') === 'oui') return;
    localStorage.setItem('tp-lu', 'oui');
  } catch {
    return;
  }
  signaler();
};
export const avancement = () => ({
  config: !!config(),
  lu: litBrut('tp-lu') === 'oui',
  rdv: rendezVous().length > 0,
});
function litBrut(cle: string) {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}

// Redessine le composant quand l'état change (dans cet onglet ou un autre).
export function useTP() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVT, cb);
      window.addEventListener('storage', cb);
      return () => {
        window.removeEventListener(EVT, cb);
        window.removeEventListener('storage', cb);
      };
    },
    () => version,
  );
}

// ---------- Calculs ----------
export type Fenetre = Tendance['fenetre'] & {
  cycle: number;
  margeMin: number;
  margeMax: number;
  verdict: Verdict;
};
// Même règle que la v3 : marge = délai estimé − cycle ; verdict sur la marge centrale.
// Marge et verdict d'une fenêtre d'arrivée pour un cycle donné
export function verdictPour(min: number, max: number, c: number) {
  const centre = (min + max) / 2 - c;
  const verdict: Verdict =
    centre > 6 ? 'go' : centre >= 1 ? 'urgence' : 'trop_tard';
  return { verdict, margeMin: min - c, margeMax: max - c };
}
export function fenetre(t: Tendance): Fenetre {
  const c = cycle();
  const { min, max } = t.fenetre;
  if (t.fenetre.nonEstimee)
    return {
      ...t.fenetre,
      cycle: c,
      margeMin: 0,
      margeMax: 0,
      verdict: 'surveiller',
    };
  const centre = (min + max) / 2 - c;
  let verdict: Verdict = 'trop_tard';
  if (centre > 6) verdict = 'go';
  else if (centre >= 1) verdict = 'urgence';
  return {
    ...t.fenetre,
    cycle: c,
    margeMin: min - c,
    margeMax: max - c,
    verdict,
  };
}

export function signe(v: number) {
  if (v > 0) return `+${v}`;
  if (v < 0) return `−${Math.abs(v)}`;
  return '0';
}
export const fmtMarge = (f: Fenetre) =>
  f.nonEstimee
    ? 'non estimée'
    : `${signe(f.margeMin)} à ${signe(f.margeMax)} mois`;
// « 4 à 8 mois », ou la raison donnée par le modèle data quand il n'a pas pu estimer
export const fmtDelai = (f: Tendance['fenetre']) =>
  f.nonEstimee
    ? `Fenêtre non estimée · ${f.nonEstimee.toLowerCase()}`
    : `${f.min} à ${f.max} mois`;

// Clients du portefeuille rapprochés d'une tendance. Sans configuration : les trois clients Fragrance.
export function clientsConcernes(t: Tendance) {
  const c = config();
  const portefeuille = c ? c.clients : ['E', 'G', 'H'];
  return t.matching.filter((m) => portefeuille.includes(m.client));
}
export const clientsImportes = () => config()?.importes ?? [];
// Mode réel : les clients de la maquette restent, étiquetés comme fictifs
const fictif = (c: Client): Client =>
  modeReelActif() ? { ...c, nom: `${c.nom} (client fictif)` } : c;
export const client = (id: string): Client =>
  ((c) => c && fictif(c))(CLIENTS.find((c) => c.id === id)) ??
  clientsImportes().find((c) => c.id === id) ?? {
    id,
    nom: id,
    type: '',
    secteur: '',
    marches: [],
  };

export const rythmeCourant = (): Rythme => {
  const c = config();
  return c && RYTHMES[c.rythme] ? c.rythme : 'quinzaine';
};

export const toutes = () => Object.values(TENDANCES);

// « 1 décembre » devient « 1er décembre ».
export const fmtDate = (d: Date) =>
  d
    .toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .replace(/^1 /, '1er ');
export const aujourdhui = () => fmtDate(new Date());
