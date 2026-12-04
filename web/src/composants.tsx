import { useEffect, useState, type ReactNode } from 'react';
import { V3, type Tendance } from './donnees/base';
import { etatDonnees } from './donnees/data-api';
import { basculerMode, modeReelActif, seuilConfiance } from './lib/modeReel';
import { quitter, session } from './lib/compte';
import { Lien, naviguer } from './lib/router';
import { cycle, reglerCycle } from './lib/tp';

// Fleur des sources de la v3 : huit pétales, un par type de source.
export function Fleur({ taille = 25, couleur = '#fff' }) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="-20 -20 40 40"
      aria-hidden="true"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse
          key={i}
          cx="0"
          cy="-11"
          rx="5"
          ry="7.6"
          transform={`rotate(${i * 45})`}
          fill={couleur}
        />
      ))}
    </svg>
  );
}

export function Logo({ taille = 40 }: { taille?: number }) {
  return <LogoPulse taille={taille} />;
}

export function LogoPulse({ taille = 40 }: { taille?: number }) {
  return (
    <span
      className="logo-pulse"
      style={{
        width: taille,
        height: taille,
        borderRadius: Math.round(taille / 3),
      }}
    >
      <svg
        width={Math.round(taille * 0.7)}
        height={Math.round(taille * 0.7)}
        viewBox="200 200 184 184"
        fill="none"
        stroke="currentColor"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M214 302h36c9 0 14-4 17-10" />
        <path d="M259 330l55-110" />
        <path d="M370 302h-36c-9 0-14 4-17 10" />
        <path d="M285 362l38-76" />
      </svg>
    </span>
  );
}

const trait = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const ICONES = {
  feed: (
    <svg width="20" height="20" viewBox="0 0 24 24" {...trait}>
      <path d="M4 5h16M4 12h16M4 19h10" />
    </svg>
  ),
  agenda: (
    <svg width="20" height="20" viewBox="0 0 24 24" {...trait}>
      <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </svg>
  ),
  mail: (
    <svg width="20" height="20" viewBox="0 0 24 24" {...trait}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="M4.5 7l7.5 6 7.5-6" />
    </svg>
  ),
  sliders: (
    <svg width="20" height="20" viewBox="0 0 24 24" {...trait}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  ),
  radar: (
    <svg width="20" height="20" viewBox="0 0 24 24" {...trait}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 12l6-6" />
    </svg>
  ),
  portefeuille: (
    <svg width="20" height="20" viewBox="0 0 24 24" {...trait}>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2.5" />
      <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" />
    </svg>
  ),
  back: (
    <svg width="16" height="16" viewBox="0 0 24 24" {...trait}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  ),
  arrow: (
    <svg width="16" height="16" viewBox="0 0 24 24" {...trait}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  guide: (
    <svg width="20" height="20" viewBox="0 0 24 24" {...trait}>
      <path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" />
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 24 24" {...trait}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  ),
  check: (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
};

export function ChipLive({ court = true }: { court?: boolean }) {
  const reel = modeReelActif() && etatDonnees.source === 'data';
  const horsLigne = modeReelActif() && etatDonnees.source !== 'data';
  // Scores du modèle data pour une partie des tendances, le reste vient du jeu de démonstration
  const long = reel
    ? 'Toutes les tendances du modèle data · confiance affichée'
    : horsLigne
      ? 'Modèle data injoignable · jeu de démonstration affiché'
      : etatDonnees.source === 'data'
        ? `Scores du modèle data (${etatDonnees.reelles.length} tendances), reste simulé`
        : etatDonnees.calculees
          ? `Modèle data : ${etatDonnees.calculees} tendances calculées, preuves encore insuffisantes (confiance sous 70) : scores de démonstration affichés`
          : 'Données simulées (jeu de démonstration)';
  const brefs = reel
    ? 'Modèle data'
    : horsLigne
      ? 'Démonstration'
      : etatDonnees.source === 'data'
        ? 'Modèle data'
        : 'Données simulées';
  return (
    <span className="chip-live">
      <span className="pip" />
      {court ? (
        <>
          <span className="lbl-long">{long}</span>
          <span className="lbl-court">{brefs}</span>
        </>
      ) : (
        long
      )}
    </span>
  );
}

// Confiance du modèle data, toujours accompagnée de son étiquette quand elle est sous le seuil
export function BadgeConfiance({ t }: { t: Tendance }) {
  const faible = t.confiance.score < seuilConfiance();
  return (
    <span className={`badge-confiance${faible ? ' faible' : ''}`}>
      confiance {t.confiance.score} sur 100
      {faible && <b> · confiance faible · à valider</b>}
    </span>
  );
}

// Bouton discret, en coin : bascule entre les données du modèle et la maquette d'origine
export function BoutonMode() {
  const reel = modeReelActif();
  return (
    <button
      type="button"
      onClick={basculerMode}
      title={reel ? 'Passer à la maquette' : 'Passer aux données du modèle'}
      aria-label={
        reel ? 'Passer à la maquette' : 'Passer aux données du modèle'
      }
      style={{
        position: 'fixed',
        right: 8,
        bottom: 'calc(8px + env(safe-area-inset-bottom, 0px))',
        zIndex: 999,
        padding: '4px 6px',
        border: 0,
        background: 'transparent',
        font: '10px/1 monospace',
        color: '#888',
        opacity: 0.35,
        cursor: 'pointer',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
      onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.35')}
    >
      {reel ? '● réel' : '○ maquette'}
    </button>
  );
}

const VERDICT_PASTILLE = {
  go: ['v-go', 'GO'],
  urgence: ['v-urgence', 'URGENCE'],
  trop_tard: ['v-trop_tard', 'TROP TARD'],
  surveiller: ['v-aucun', 'À SURVEILLER'],
  ailleurs: ['v-ailleurs', 'HORS DOMAINE'],
} as const;
export type ClePastille = keyof typeof VERDICT_PASTILLE;

export function Pastille({
  cle,
  lg = false,
}: {
  cle: ClePastille;
  lg?: boolean;
}) {
  const [classe, texte] = VERDICT_PASTILLE[cle];
  return (
    <span className={`verdict ${classe}${lg ? ' lg' : ''}`}>
      <span className="pip" />
      {texte}
    </span>
  );
}

export function Aide({ tip, label }: { tip: string; label: string }) {
  return (
    <span
      className="help"
      tabIndex={0}
      role="note"
      data-tip={tip}
      aria-label={label}
    >
      ?
    </span>
  );
}

type Actif =
  | 'tableau'
  | 'radar'
  | 'portefeuille'
  | 'historique'
  | 'newsletter'
  | 'configuration';

const NAV: [string, keyof typeof ICONES, string, Actif][] = [
  ['/tableau', 'feed', 'Tableau de bord', 'tableau'],
  ['/radar', 'radar', 'Live Trend Radar', 'radar'],
  ['/portefeuille', 'portefeuille', 'Mon portefeuille', 'portefeuille'],
  ['/historique', 'agenda', 'Mes propositions', 'historique'],
  ['/newsletter', 'mail', 'Ma newsletter', 'newsletter'],
];

function BoutonNav({
  href,
  icone,
  nom,
  actif,
}: {
  href: string;
  icone: keyof typeof ICONES;
  nom: string;
  actif: boolean;
}) {
  return (
    <Lien
      className={`nav-btn${actif ? ' active' : ''}`}
      href={href}
      aria-label={nom}
      aria-current={actif ? 'page' : undefined}
    >
      {ICONES[icone]}
      <span className="tip">{nom}</span>
    </Lien>
  );
}

// Coque de l'application : barre latérale d'icônes, barre du haut, contenu.
export function Coque({
  actif,
  kicker,
  classeContenu = 'contenu',
  idContenu,
  children,
}: {
  actif: Actif;
  kicker: string;
  classeContenu?: string;
  idContenu?: string;
  children: ReactNode;
}) {
  return (
    <div className="app">
      <nav className="sidebar" id="sidebar" aria-label="Navigation principale">
        <Lien
          className="brand"
          href="/tableau"
          aria-label="TrendPulse, tableau de bord"
        >
          <Logo taille={40} />
        </Lien>
        {NAV.map(([href, icone, nom, cle]) => (
          <BoutonNav
            key={cle}
            href={href}
            icone={icone}
            nom={nom}
            actif={actif === cle}
          />
        ))}
        <span className="spacer" />
        <BoutonNav
          href="/configuration"
          icone="sliders"
          nom="Mon profil"
          actif={actif === 'configuration'}
        />
      </nav>
      <div className="main">
        <header className="topbar" id="topbar">
          <span className="kicker">{kicker}</span>
          <CompteCourant />
        </header>
        <main className={classeContenu} id={idContenu}>
          {children}
        </main>
      </div>
    </div>
  );
}

// Compte ouvert dans ce navigateur, et de quoi en changer (vide les données locales)
function CompteCourant() {
  const s = session();
  if (!s) return null;
  return (
    <span
      className="small muted"
      style={{ marginLeft: 'auto', display: 'inline-flex', gap: 10 }}
    >
      <span title={s.email}>{s.nom}</span>
      <button
        type="button"
        className="btn lien"
        style={{ padding: 0, height: 'auto' }}
        onClick={() => {
          quitter();
          naviguer('/connexion', true);
        }}
      >
        Changer d'utilisateur
      </button>
    </span>
  );
}

export function PiedMaquette() {
  return null;
}

// Réglage du cycle de développement (− et +) : les verdicts se recalculent partout.
export function Reglage({ id }: { id?: string }) {
  const c = cycle();
  return (
    <span className="reglage">
      <button
        type="button"
        data-cycle="-1"
        aria-label="Réduire le cycle d'un mois"
        onClick={() => reglerCycle(c - 1)}
      >
        −
      </button>
      <b className="num" id={id} aria-live={id ? 'polite' : undefined}>
        {c} mois
      </b>
      <button
        type="button"
        data-cycle="1"
        aria-label="Allonger le cycle d'un mois"
        onClick={() => reglerCycle(c + 1)}
      >
        +
      </button>
    </span>
  );
}

export function CycleCase() {
  return (
    <div className="tb-cycle tb-verre">
      <span className="small muted">
        Cycle de développement{' '}
        <Aide
          tip="Le temps qu'il faut pour développer le produit, du brief au lancement. Un paramètre à régler selon le projet, pas une donnée de l'entreprise. Les verdicts se recalculent."
          label="Ce qu'est le cycle de développement"
        />
      </span>
      <Reglage id="cycle" />
    </div>
  );
}

// Les animations d'entrée ne jouent qu'au premier affichage, pas quand on règle le cycle.
export function usePret() {
  const [pret, setPret] = useState(false);
  useEffect(() => {
    let t = 0;
    const r = requestAnimationFrame(() => {
      t = window.setTimeout(() => setPret(true), 700);
    });
    return () => {
      cancelAnimationFrame(r);
      clearTimeout(t);
    };
  }, []);
  return pret;
}

// Courbes du signal (données exportées de la v3)
export function Sparkline({
  id,
  w = 96,
  h = 28,
}: {
  id: string;
  w?: number;
  h?: number;
}) {
  const pts = V3.tendances[id].serie;
  const n = V3.semaines;
  const d = pts
    .map((v, i) => (v === null ? null : ([i, v] as const)))
    .filter((x) => x !== null)
    .map(
      ([i, v], k) =>
        `${k ? 'L' : 'M'}${((i / (n - 1)) * w).toFixed(1)},${(h - (v / 100) * h).toFixed(1)}`,
    )
    .join('');
  return (
    <svg width={w} height={h} aria-hidden="true" style={{ display: 'block' }}>
      <path d={d} fill="none" stroke="var(--ink)" strokeWidth="1.4" />
    </svg>
  );
}

export function Courbe({
  id,
  nom,
  h = 220,
}: {
  id: string;
  nom: string;
  h?: number;
}) {
  const W = 760;
  const H = h;
  const pad = { l: 8, r: 8, t: 12, b: 26 };
  const n = V3.semaines;
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (i / (n - 1)) * iw;
  const y = (v: number) => pad.t + ih - (v / 100) * ih;
  const pts = V3.tendances[id].serie;
  const chemin = (arr: (number | null)[]) =>
    arr
      .map((v, i) => (v === null ? null : ([i, v] as const)))
      .filter((p) => p !== null)
      .map(
        ([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`,
      )
      .join('');
  const premier = pts.findIndex((v) => v !== null);
  const aire = `${chemin(pts)}L${x(n - 1)},${y(0)}L${x(premier)},${y(0)}Z`;
  const ancres: ('start' | 'middle' | 'end')[] = ['start', 'middle', 'end'];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      style={{ display: 'block' }}
      role="img"
      aria-label={`Courbe du signal ${nom} comparée au profil type d'un buzz`}
    >
      <defs>
        <linearGradient id="fillg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--g2)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--g2)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[25, 50, 75].map((g) => (
        <line
          key={g}
          x1={pad.l}
          x2={W - pad.r}
          y1={y(g)}
          y2={y(g)}
          stroke="var(--line)"
        />
      ))}
      <line
        x1={pad.l}
        x2={W - pad.r}
        y1={y(0)}
        y2={y(0)}
        stroke="var(--line-strong)"
      />
      <path
        d={chemin(V3.buzz)}
        fill="none"
        stroke="var(--faint)"
        strokeWidth="1.6"
        strokeDasharray="5 5"
      />
      <path d={aire} fill="url(#fillg)" />
      <path
        d={chemin(pts)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {V3.etiquettes.map((txt, k) => (
        <text
          key={txt}
          x={x([0, 78, 155][k])}
          y={H - 6}
          fontSize="11"
          fill="var(--muted)"
          fontFamily="var(--mono)"
          textAnchor={ancres[k]}
        >
          {txt}
        </text>
      ))}
    </svg>
  );
}
