// Arrivée d'une tendance pays par pays : la liste de la fiche, le globe et le détail du pays choisi.
import { ARRIVEES } from '../donnees/arrivees';
import { NOMS_PAYS, type Tendance, type Verdict } from '../donnees/base';
import { modeReelActif, seuilValidee } from './modeReel';
import { cycle, verdictPour } from './tp';

export type Marche = {
  code: string;
  nom: string;
  origine?: boolean;
  estimee: boolean;
  cas: number | null;
  min?: number;
  max?: number;
  confiance?: string;
  margeMin?: number;
  margeMax?: number;
  verdict?: Verdict;
};

const CODES = Object.fromEntries(
  Object.entries(NOMS_PAYS).map(([code, nom]) => [nom, code]),
);
export const codePays = (nom: string): string | null => CODES[nom] ?? null;

// « en France », « au Japon », « aux États-Unis »
const PREPOSITION: Record<string, string> = {
  GB: 'au',
  CA: 'au',
  MX: 'au',
  BR: 'au',
  CL: 'au',
  JP: 'au',
  MA: 'au',
  NG: 'au',
  NL: 'aux',
  US: 'aux',
  AE: 'aux',
  SG: 'à',
};
export const dans = (code: string) =>
  `${PREPOSITION[code] ?? 'en'} ${NOMS_PAYS[code] ?? code}`;

// Sous ce nombre de cas comparables, pas d'intervalle : l'arrivée n'est pas estimée.
export const casMin = () => (modeReelActif() ? 3 : 2);

export const casTexte = (cas: number | null) =>
  cas == null
    ? 'pas assez de cas comparables'
    : cas === 0
      ? 'aucun cas comparable'
      : `${cas} cas comparable${cas > 1 ? 's' : ''}, il en faut au moins ${casMin()}`;

type Source = {
  min?: number | null;
  max?: number | null;
  cas: number;
  confiance?: string;
};

function arrivee(
  t: Tendance,
  code: string,
  source: Source | undefined,
): Marche {
  const nom = NOMS_PAYS[code] ?? code;
  if (code === codePays(t.origine))
    return { code, nom, origine: true, estimee: false, cas: null };
  const d = source;
  if (!d || d.min == null || d.max == null || !(d.cas >= casMin()))
    return { code, nom, estimee: false, cas: d ? d.cas : null };
  const c = cycle();
  return {
    code,
    nom,
    estimee: true,
    cas: d.cas,
    min: d.min,
    max: d.max,
    confiance: d.confiance,
    ...verdictPour(d.min, d.max, c),
  };
}

// Les pays suivis, par ordre d'arrivée : les estimés, puis le pays d'origine, puis les autres.
export function marchesDe(t: Tendance): Marche[] {
  let sources: Record<string, Source>;
  if (t.marches)
    sources = Object.fromEntries(t.marches.map((m) => [m.code, m]));
  else {
    sources = { ...(ARRIVEES[t.id] ?? {}) };
    const cible = codePays(t.cible);
    if (cible) sources[cible] = t.fenetre;
  }
  const origine = codePays(t.origine);
  const codes = Object.keys(sources);
  if (origine && !codes.includes(origine)) codes.push(origine);
  const rang = (a: Marche) => (a.estimee ? 0 : a.origine ? 1 : 2);
  return codes
    .map((c, i) => [arrivee(t, c, sources[c]), i] as const)
    .sort(
      ([x, i], [y, j]) =>
        rang(x) - rang(y) ||
        (x.estimee && y.estimee
          ? (x.min ?? 0) + (x.max ?? 0) - ((y.min ?? 0) + (y.max ?? 0))
          : 0) ||
        i - j,
    )
    .map(([a]) => a);
}

// Pays montré d'abord : celui de la fiche (cible), sinon le premier de la liste
export function marcheParDefaut(t: Tendance, ms: Marche[]): Marche | undefined {
  const cible = codePays(t.cible);
  return (
    ms.find((a) => a.code === cible) ?? ms.find((a) => !a.origine) ?? ms[0]
  );
}

// Pastille de verdict : tendances validées seulement, sauf « trop tard »
export const verdictVu = (t: Tendance, a: Marche) =>
  a.estimee && (t.tds.score >= seuilValidee() || a.verdict === 'trop_tard');

export const tonDe = (t: Tendance, a: Marche) =>
  a.origine
    ? 'origine'
    : !a.estimee
      ? 'inconnu'
      : verdictVu(t, a) && t.rubrique !== 'ailleurs'
        ? (a.verdict ?? 'neutre')
        : 'neutre';
