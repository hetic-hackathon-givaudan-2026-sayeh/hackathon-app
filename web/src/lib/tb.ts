// Règles communes au tableau de bord, au Live Trend Radar et à Mon portefeuille.
import {
  RYTHMES,
  type Rythme,
  type Secteur,
  type Tendance,
} from '../donnees/base';
import { modeReelActif, seuilConfiance, seuilValidee } from './modeReel';
import { config, fenetre, rendezVous, toutes, type Config } from './tp';

// Tendance principale et trouvaille de chaque édition de la newsletter.
export const EDITION: Record<Secteur, [string, string]> = {
  food: ['yuzu', 'osmanthus'],
  fragrance: ['osmanthus', 'hojicha'],
  beauty: ['tremella', 'yuzu'],
};
// Mode réel : classement des tendances du modèle data par score, celles qui passent le seuil de confiance d'abord
const classees = () =>
  toutes().sort(
    (x, y) =>
      Number(y.confiance.score >= seuilConfiance()) -
        Number(x.confiance.score >= seuilConfiance()) ||
      y.tds.score - x.tds.score,
  );
// Domaine de la tendance la mieux notée : c'est lui que la newsletter met en avant
export const domaineVedette = (parmi?: Secteur[]): Secteur | undefined =>
  classees().find((t) => !parmi?.length || parmi.includes(t.secteur))?.secteur;
// Mode réel : la tendance du domaine la mieux notée par le modèle data, et en trouvaille la meilleure d'un autre domaine
export function choixReel(d: Secteur): [string, string] {
  const tri = classees();
  const t = tri.find((x) => x.secteur === d) ?? tri[0];
  const b = tri.find((x) => x.secteur !== t?.secteur) ?? t;
  return [t?.id ?? '', b?.id ?? ''];
}
export const PERIODE: Record<Rythme, [string, string]> = {
  hebdo: ['cette semaine', 'de la semaine'],
  quinzaine: ['cette quinzaine', 'de la quinzaine'],
  mois: ['ce mois-ci', 'du mois'],
};
const RANG = { urgence: 0, go: 1, trop_tard: 2, surveiller: 3 };
export const COURT: Record<Secteur, string> = {
  food: 'Food',
  fragrance: 'Fragrance',
  beauty: 'Beauty',
};

export type Contexte = {
  c: Config | null;
  domaines: Secteur[];
  edition: Secteur;
  rythme: Rythme;
  periode: [string, string];
  portefeuille: string[];
  newsletter: [string, string];
};

// Ce que donne la configuration du commercial, avec les valeurs par défaut de la démo.
export function contexte(): Contexte {
  const c = config();
  const domaines: Secteur[] = c ? c.domaines : ['fragrance'];
  // Mode réel : l'édition suit la tendance la mieux notée, quel que soit le domaine du profil
  const edition =
    (modeReelActif() ? domaineVedette(c?.domaines) : undefined) ??
    domaines.find((d) => EDITION[d]) ??
    'fragrance';
  const rythme: Rythme = c && RYTHMES[c.rythme] ? c.rythme : 'quinzaine';
  return {
    c,
    domaines,
    edition,
    rythme,
    periode: PERIODE[rythme],
    portefeuille: c ? c.clients : ['E', 'G', 'H'],
    newsletter: modeReelActif() ? choixReel(edition) : EDITION[edition],
  };
}

const monDomaine = (ctx: Contexte, t: Tendance) =>
  Number(ctx.domaines.includes(t.secteur));

// Validées : score de durabilité d'au moins 75 (« Tendance validée » du moteur de la v3), 50 en mode réel.
// Le domaine du commercial d'abord (en mode réel, le meilleur score d'abord), puis l'urgence du verdict, puis le score.
export const validees = (ctx: Contexte) =>
  toutes()
    .filter((t) => t.tds.score >= seuilValidee())
    .sort(
      (a, b) =>
        (modeReelActif() ? 0 : monDomaine(ctx, b) - monDomaine(ctx, a)) ||
        RANG[fenetre(a).verdict] - RANG[fenetre(b).verdict] ||
        b.tds.score - a.tds.score,
    );
// Émergentes, à surveiller : score de 60 à 74. Le domaine d'abord, puis le score.
// Mode réel : tout ce qui n'est pas validé, pour montrer chaque tendance du modèle avec sa confiance.
export const emergentes = (ctx: Contexte) =>
  toutes()
    .filter(
      (t) =>
        (modeReelActif() || t.tds.score >= 60) && t.tds.score < seuilValidee(),
    )
    .sort(
      (a, b) =>
        monDomaine(ctx, b) - monDomaine(ctx, a) || b.tds.score - a.tds.score,
    );

// Proposable : à proposer, avec assez de preuves (confiance d'au moins 70, 50 en mode réel), et pas trop tard.
export const proposable = (t: Tendance) =>
  t.rubrique === 'proposer' &&
  t.confiance.score >= seuilConfiance() &&
  fenetre(t).verdict !== 'trop_tard';

// Tous les rapprochements d'un client : les proposables d'abord, puis par Opportunity Score.
export const rapprochements = (idClient: string) =>
  toutes()
    .flatMap((t) =>
      t.matching
        .filter((m) => m.client === idClient)
        .map((m) => ({ t, m, proposable: proposable(t) })),
    )
    .sort(
      (x, y) =>
        Number(y.proposable) - Number(x.proposable) || y.m.opp - x.m.opp,
    );
export const pistes = (idClient: string) =>
  rapprochements(idClient).filter((r) => r.proposable);
export const rendezVousDe = (idT: string, idClient: string) =>
  rendezVous().find((r) => r.t === idT && r.client === idClient);

// Nom court pour les cases étroites : « Hojicha, le thé vert torréfié » devient « Hojicha ».
export const nomCourt = (t: Tendance) => t.nom.split(',')[0];
