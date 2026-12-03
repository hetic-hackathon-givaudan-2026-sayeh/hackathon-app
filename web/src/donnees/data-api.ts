// Branchement sur l'API de l'équipe data (service trendpulse-data), via notre API (/data-api).
// Le front démarre sur le jeu de démonstration, puis remplace les scores, courbes, critères
// et fenêtres par ceux du modèle data dès qu'ils arrivent. Si l'API ne répond pas, rien ne change.
// Règle RG05 : une valeur absente reste absente, jamais 0.
import { modeReelActif } from '../lib/modeReel';
import {
  NOMS_PAYS,
  TENDANCES,
  V3,
  type CritereV3,
  type Secteur,
  type Tendance,
} from './base';

// --- Schémas de l'API data (sous-ensemble utile, noms identiques à models.py) ---
type CritereData = {
  value?: number | null;
  weight?: number | null;
  available?: boolean;
  source?: string | null;
};
type ScoreData = {
  durability: number | null;
  confidence: number | null;
  classification: string | null;
  criteria: Record<string, unknown>;
  missing_criteria: string[];
};
type TrendData = {
  id: string;
  label: string;
  sector: string;
  category: string;
  profile: Record<string, unknown>;
  first_seen_market?: string | null;
};
type ListItem = { trend: TrendData; latest_score: ScoreData | null };
type Estimation = {
  market: string;
  analog_delay_low: number | null;
  analog_delay_high: number | null;
  analog_case_count: number;
  confidence_level: string;
  window_message: string | null;
};
type Projection = {
  status: string;
  direction: 'hausse' | 'declin' | 'plateau' | null;
  reliability: string | null;
};
type Detail = {
  weekly_signals: {
    week: string;
    market: string;
    source_type: string;
    source_name: string;
    signal_volume: number;
  }[];
  timing: { estimate: Estimation }[];
  narrative: { origin?: string; content: Record<string, unknown> } | null;
  data_origins: Record<string, number>;
};

// Tendances de la maquette qui existent aussi dans le modèle data
const CORRESPONDANCE: Record<string, string> = {
  food_yuzu: 'yuzu',
  food_hojicha: 'hojicha',
  beauty_centella: 'centella',
};
const SECTEURS: Record<string, Secteur> = {
  food_beverage: 'food',
  fragrance: 'fragrance',
  beauty: 'beauty',
};
const LECTURES: Record<string, string> = {
  'Noise/Buzz': 'Buzz',
  'Weak Signal': 'Signal faible',
  'Emerging Trend': 'Tendance émergente',
  'Validated Trend': 'Tendance validée',
  'Accelerating Trend': 'Tendance en accélération',
};
const CRITERES: Record<string, string> = {
  persistance: 'Persistance dans le temps',
  regularite: 'Régularité de croissance',
  diversite: 'Diversité des sources',
  diffusion: 'Diffusion géographique et catégorielle',
  adoption_precoce: 'Adoption précoce crédible',
};

export const etatDonnees = {
  source: 'demo' as 'demo' | 'data',
  reelles: [] as string[],
  // Tendances notées par le modèle data, y compris celles écartées faute de preuves
  calculees: 0,
};

// Preuves suffisantes : confiance d'au moins 70 sur 100 (même seuil que l'écran et le contrat d'API).
// En dessous, le score du modèle n'écrase pas la fiche : il n'est pas encore assez étayé.
const CONFIANCE_MIN = 70;

async function lire<T>(chemin: string): Promise<T> {
  const r = await fetch(`/data-api${chemin}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(70_000),
  });
  if (!r.ok || !r.headers.get('content-type')?.includes('json'))
    throw new Error(`API data : ${r.status} sur ${chemin}`);
  return (await r.json()) as T;
}

const sur100 = (v: number) => Math.round(v <= 1 ? v * 100 : v);

function criteres(score: ScoreData): CritereV3[] {
  return Object.entries(score.criteria)
    .filter(([cle]) => !cle.startsWith('_'))
    .map(([cle, brut]) => {
      const c = brut as CritereData;
      const dispo = c.available !== false && typeof c.value === 'number';
      return {
        nom: CRITERES[cle] ?? cle,
        poids: typeof c.weight === 'number' ? `${sur100(c.weight)} %` : '—',
        note: dispo ? sur100(c.value as number) : NaN,
        source: dispo ? (c.source ?? 'modèle data') : 'Source indisponible',
        penalite: false,
      };
    })
    .filter((c) => !Number.isNaN(c.note));
}

// Volume hebdomadaire toutes sources, ramené sur 100 et calé sur la fin de la frise de la maquette
function serie(d: Detail): { serie: (number | null)[]; croissance: number } {
  const parSemaine = new Map<string, number>();
  for (const p of d.weekly_signals)
    parSemaine.set(p.week, (parSemaine.get(p.week) ?? 0) + p.signal_volume);
  const valeurs = [...parSemaine].sort().map(([, v]) => v);
  const max = Math.max(...valeurs, 1);
  const points = valeurs.slice(-V3.semaines).map((v) => (v / max) * 100);
  const debut = Array(V3.semaines - points.length).fill(null);
  const moyenne = (l: number[]) =>
    l.length ? l.reduce((s, v) => s + v, 0) / l.length : 0;
  const recent = moyenne(points.slice(-4));
  const avant = moyenne(points.slice(-30, -26));
  return {
    serie: [...debut, ...points.map((v) => Math.round(v * 10) / 10)],
    croissance: avant > 0 ? Math.round(((recent - avant) / avant) * 100) : 0,
  };
}

function estimation(d: Detail): Estimation | undefined {
  const avecDelai = d.timing
    .map((t) => t.estimate)
    .filter((e) => e.analog_delay_low !== null && e.analog_delay_high !== null);
  return avecDelai.find((e) => e.market === 'FR') ?? avecDelai[0];
}

function texte(d: Detail): string | null {
  const c = d.narrative?.content ?? {};
  const t = [c.summary, c.durability_explanation]
    .filter((x) => typeof x === 'string')
    .join(' ');
  return t || null;
}

function appliquer(item: ListItem, d: Detail, proj?: Projection | null) {
  const s = item.latest_score!;
  const lecture = LECTURES[s.classification ?? ''] ?? 'Signal faible';
  const crit = criteres(s);
  const courbe = serie(d);
  const e = estimation(d);
  const narration = texte(d);

  const existant = CORRESPONDANCE[item.trend.id];
  const id = existant ?? item.trend.id.replace(/_/g, '-');
  const reel = modeReelActif();
  // Sans fenêtre estimée : la France d'abord, sinon le premier marché calculé par le modèle
  const marche =
    d.timing.find((x) => x.estimate.market === 'FR')?.estimate ??
    d.timing[0]?.estimate;
  // Mode réel : aucune donnée du jeu de démonstration, même pour une tendance connue
  const base = reel ? undefined : TENDANCES[id];
  // Une nouvelle tendance sans fenêtre estimée n'est pas affichée : pas de faux délai (RG10).
  // En mode réel elle l'est, avec « fenêtre non estimée » à la place du délai.
  if (!base && !e && !reel) return;
  const nom = TENDANCES[id]?.nom ?? item.trend.label;

  const secteur = SECTEURS[item.trend.sector] ?? 'food';
  const illustration =
    base ?? Object.values(TENDANCES).find((t) => t.secteur === secteur)!;
  const t: Tendance = {
    ...illustration,
    id,
    nom,
    secteur: base?.secteur ?? secteur,
    // Le verdict du modèle data prime : un buzz ou un signal faible n'est plus « à proposer »
    rubrique: ['Validated Trend', 'Accelerating Trend'].includes(
      s.classification ?? '',
    )
      ? (base?.rubrique ?? 'proposer')
      : 'surveiller',
    quoi: base?.quoi ?? narration ?? `Signal suivi par le modèle data.`,
    pourquoi:
      e?.window_message ?? base?.pourquoi ?? marche?.window_message ?? '',
    phrase: narration ?? base?.phrase ?? '',
    notes: base?.notes ?? '',
    origine: base
      ? base.origine
      : (NOMS_PAYS[item.trend.first_seen_market ?? ''] ?? '—'),
    cible: e
      ? (NOMS_PAYS[e.market] ?? e.market)
      : (base?.cible ??
        (marche ? (NOMS_PAYS[marche.market] ?? marche.market) : '—')),
    etape: base?.etape,
    stade: lecture,
    tds: {
      score: Math.round(s.durability!),
      lecture,
      criteres: crit.map((c) => [c.nom, c.note] as [string, number]),
      penalite: 0,
    },
    confiance: {
      score: s.confidence !== null ? sur100(s.confidence) : 0,
      details: s.missing_criteria.map(
        (m) => `Critère indisponible : ${CRITERES[m] ?? m}`,
      ),
    },
    projection:
      reel && proj?.status === 'ok'
        ? {
            direction: proj.direction,
            fiabilite: proj.reliability ?? '—',
          }
        : undefined,
    marches: reel
      ? d.timing
          .filter((x) => x.estimate.market !== 'ZZ')
          .map((x) => ({
            code: x.estimate.market,
            min: x.estimate.analog_delay_low,
            max: x.estimate.analog_delay_high,
            cas: x.estimate.analog_case_count,
            confiance: x.estimate.confidence_level,
          }))
      : undefined,
    signaux: d.weekly_signals.length,
    sources: base
      ? base.sources
      : [...new Map(d.weekly_signals.map((p) => [p.source_name, p])).values()]
          .slice(0, 6)
          .map((p) => ({
            texte: p.source_name,
            type: p.source_type,
            marche: p.market,
            date: p.week,
          })),
    fenetre: e
      ? {
          min: Math.round(e.analog_delay_low!),
          max: Math.round(e.analog_delay_high!),
          cas: e.analog_case_count,
          confiance: e.confidence_level,
        }
      : base
        ? base.fenetre
        : {
            min: 0,
            max: 0,
            cas: marche?.analog_case_count ?? 0,
            confiance: marche?.confidence_level ?? '—',
            nonEstimee:
              marche?.window_message ?? 'Données comparables insuffisantes',
          },
    // Le matching du modèle data utilise ses propres clients : on garde ceux de la maquette
    // (en mode réel, étiquetés « client fictif » à l'affichage)
    matching: (base ?? (reel ? TENDANCES[id] : undefined))?.matching ?? [],
  };
  TENDANCES[id] = t;
  V3.tendances[id] = {
    ...courbe,
    tds: { score: t.tds.score, lecture, criteres: crit },
  };
  etatDonnees.reelles.push(id);
}

export async function chargerDonneesData(): Promise<boolean> {
  try {
    const liste = await lire<ListItem[]>('/trends');
    const calculees = liste.filter(
      (i) => i.latest_score && typeof i.latest_score.durability === 'number',
    );
    etatDonnees.calculees = calculees.length;
    // Mode réel : toutes les tendances calculées, la confiance est affichée sur chacune
    const seuil = modeReelActif() ? 0 : CONFIANCE_MIN;
    const notees = calculees.filter(
      (i) =>
        typeof i.latest_score!.confidence === 'number' &&
        sur100(i.latest_score!.confidence) >= seuil,
    );
    const details = await Promise.all(
      notees.map((i) =>
        lire<Detail>(`/trends/${encodeURIComponent(i.trend.id)}`).catch(
          () => null,
        ),
      ),
    );
    // Projection statistique du modèle (mode réel seulement)
    const projections = await Promise.all(
      notees.map((i) =>
        modeReelActif()
          ? lire<Projection>(
              `/predict/${encodeURIComponent(i.trend.id)}`,
            ).catch(() => null)
          : null,
      ),
    );
    notees.forEach((item, k) => {
      const d = details[k];
      if (d) appliquer(item, d, projections[k]);
    });
    if (etatDonnees.reelles.length) etatDonnees.source = 'data';
    // Mode réel : on retire du jeu de démonstration tout ce que le modèle data n'a pas fourni
    if (modeReelActif() && etatDonnees.source === 'data')
      for (const id of Object.keys(TENDANCES))
        if (!etatDonnees.reelles.includes(id)) {
          delete TENDANCES[id];
          delete V3.tendances[id];
        }
    return etatDonnees.source === 'data';
  } catch {
    return false;
  }
}
