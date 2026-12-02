// Newsletter : une édition et un thème par domaine. L'édition suit le domaine choisi à la
// configuration ; le sélecteur, hors du mail, permet de montrer les autres.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Logo } from '../composants';
import {
  RYTHMES,
  SECTEURS,
  TENDANCES,
  V3,
  VERDICTS,
  type Rythme,
  type Secteur,
  type Verdict,
} from '../donnees/base';
import { Lien, useBody, useFeuilles } from '../lib/router';
import { client, config, fenetre, marquerLu, useTP } from '../lib/tp';
import feuille from '../styles/newsletter.css?inline';

// ---------- Les objets illustrés, un par domaine ----------
const ObjetFood = () => (
  <svg viewBox="0 0 220 240" role="img" aria-label="Yuzu coupé et feuilles">
    <defs>
      <radialGradient id="g-yuzu">
        <stop offset="0" stopColor="#f7ed9a" />
        <stop offset=".68" stopColor="#d9d35f" />
        <stop offset="1" stopColor="#8a9a3c" />
      </radialGradient>
      <linearGradient id="g-feuille" x2="1" y2="1">
        <stop stopColor="#b1d682" />
        <stop offset="1" stopColor="#315b37" />
      </linearGradient>
    </defs>
    <circle cx="111" cy="137" r="65" fill="url(#g-yuzu)" />
    <circle
      cx="111"
      cy="137"
      r="53"
      fill="none"
      stroke="#fcf1b7"
      strokeWidth="2"
      opacity=".65"
    />
    {Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5;
      return (
        <line
          key={i}
          x1="111"
          y1="137"
          x2={(111 + 50 * Math.cos(a)).toFixed(1)}
          y2={(137 + 50 * Math.sin(a)).toFixed(1)}
          stroke="#fff3bd"
          strokeWidth="1.5"
          opacity=".55"
        />
      );
    })}
    <path
      d="M111 90C50 95 23 56 31 31C83 27 115 51 111 90Z"
      fill="url(#g-feuille)"
    />
    <path
      d="M117 87C115 36 147 15 183 23C178 66 152 92 117 87Z"
      fill="url(#g-feuille)"
    />
    <path
      d="M42 40L111 89M171 33L117 87"
      stroke="#d9e9ae"
      fill="none"
      opacity=".55"
    />
    <circle cx="48" cy="180" r="6" fill="#cfe78b" />
    <circle cx="176" cy="103" r="4" fill="#e9e7a1" />
  </svg>
);

const FleurOsmanthus = ({
  x,
  y,
  s = 1,
}: {
  x: number;
  y: number;
  s?: number;
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[0, 90, 180, 270].map((a) => (
      <ellipse
        key={a}
        rx="3.2"
        ry="5"
        transform={`rotate(${a}) translate(0 -4.2)`}
        fill="url(#g-osm)"
      />
    ))}
    <circle r="1.7" fill="#b8631f" />
  </g>
);

const ObjetFragrance = () => (
  <svg
    viewBox="0 0 220 240"
    role="img"
    aria-label="Flacon de parfum et brin d'osmanthus"
  >
    <defs>
      <linearGradient id="g-flacon" x2="1" y2="1">
        <stop stopColor="#efe3fb" stopOpacity=".75" />
        <stop offset=".5" stopColor="#9a7fd0" stopOpacity=".35" />
        <stop offset="1" stopColor="#e6d8f7" stopOpacity=".85" />
      </linearGradient>
      <radialGradient id="g-osm">
        <stop stopColor="#ffd59a" />
        <stop offset="1" stopColor="#e98f3e" />
      </radialGradient>
    </defs>
    <rect
      x="50"
      y="76"
      width="100"
      height="128"
      rx="14"
      fill="url(#g-flacon)"
      stroke="#efe3fb"
      strokeWidth="1.2"
    />
    <rect
      x="68"
      y="50"
      width="64"
      height="28"
      rx="5"
      fill="#c9b3e8"
      stroke="#f1e8fb"
    />
    <rect
      x="72"
      y="120"
      width="56"
      height="40"
      rx="2"
      fill="#f7f1fb"
      opacity=".92"
    />
    <text
      x="100"
      y="138"
      textAnchor="middle"
      fontFamily="Georgia"
      fontSize="6.6"
      letterSpacing=".4"
      fill="#4f3d6b"
    >
      OSMANTHUS
    </text>
    <text
      x="100"
      y="150"
      textAnchor="middle"
      fontFamily="Georgia"
      fontSize="6"
      fill="#6b5a86"
    >
      eau de parfum
    </text>
    <path d="M64 90V184" stroke="#fff" strokeWidth="3" opacity=".4" />
    <path
      d="M190 214C178 178 166 146 154 116"
      stroke="#7d8f62"
      strokeWidth="2.2"
      fill="none"
    />
    <path
      d="M176 176C194 168 206 152 206 134C190 138 178 154 176 176Z"
      fill="#6f8a5c"
      opacity=".92"
    />
    <path
      d="M162 142C146 134 138 120 138 104C154 108 162 122 162 142Z"
      fill="#7f9a6a"
      opacity=".88"
    />
    {[
      [154, 112],
      [162, 122],
      [150, 126],
      [170, 156],
      [178, 164],
      [166, 168],
      [185, 192],
    ].map(([x, y], i) => (
      <FleurOsmanthus key={i} x={x} y={y} s={i % 3 ? 1 : 1.15} />
    ))}
    <circle cx="34" cy="104" r="5" fill="#d9c4f5" />
  </svg>
);

const ObjetBeauty = () => (
  <svg
    viewBox="0 0 220 240"
    role="img"
    aria-label="Flacon de sérum et tremella"
  >
    <defs>
      <linearGradient id="g-serum" x2="0" y2="1">
        <stop stopColor="#ffe9df" stopOpacity=".85" />
        <stop offset=".55" stopColor="#f3a99a" stopOpacity=".45" />
        <stop offset="1" stopColor="#ffd9c9" stopOpacity=".9" />
      </linearGradient>
      <radialGradient id="g-gelee" cx=".5" cy=".4">
        <stop stopColor="#fff7ef" stopOpacity=".95" />
        <stop offset=".7" stopColor="#ffd8b8" stopOpacity=".6" />
        <stop offset="1" stopColor="#f4b48f" stopOpacity=".35" />
      </radialGradient>
    </defs>
    <rect
      x="52"
      y="98"
      width="80"
      height="112"
      rx="20"
      fill="url(#g-serum)"
      stroke="#ffe3d8"
      strokeWidth="1.2"
    />
    <rect
      x="71"
      y="72"
      width="42"
      height="28"
      rx="4"
      fill="#e9b9ad"
      stroke="#ffe8df"
    />
    <path
      d="M79 72V54C79 41 105 41 105 54V72Z"
      fill="#f2c7bb"
      stroke="#ffe8df"
    />
    <rect
      x="65"
      y="140"
      width="54"
      height="34"
      rx="3"
      fill="#fff6f2"
      opacity=".92"
    />
    <text
      x="92"
      y="155"
      textAnchor="middle"
      fontFamily="Georgia"
      fontSize="6.8"
      letterSpacing=".5"
      fill="#7a4a42"
    >
      TREMELLA
    </text>
    <text
      x="92"
      y="166"
      textAnchor="middle"
      fontFamily="Georgia"
      fontSize="6"
      fill="#9a6a60"
    >
      sérum hydratant
    </text>
    <path d="M64 112V196" stroke="#fff" strokeWidth="3" opacity=".4" />
    <g transform="translate(160 190)">
      <path
        d="M-44 6C-50 -20 -30 -40 -8 -34C-2 -52 26 -52 32 -32C52 -34 60 -10 46 6C40 22 -36 24 -44 6Z"
        fill="url(#g-gelee)"
        stroke="#ffe6d6"
        strokeWidth="1.2"
      />
      <path
        d="M-30 0C-28 -16 -14 -24 0 -20C10 -30 24 -26 26 -14C36 -12 38 0 30 6"
        fill="none"
        stroke="#fff"
        strokeOpacity=".7"
        strokeWidth="1.4"
      />
      <path
        d="M-20 6C-14 -4 -2 -8 8 -4C16 -8 24 -4 22 4"
        fill="none"
        stroke="#fff"
        strokeOpacity=".5"
        strokeWidth="1.2"
      />
    </g>
    <path
      d="M30 118c0-6 6-12 6-12s6 6 6 12a6 6 0 0 1-12 0z"
      fill="#ffd2c2"
      opacity=".9"
    />
    <path
      d="M170 98c0-4 4-8 4-8s4 4 4 8a4 4 0 0 1-8 0z"
      fill="#ffe1d4"
      opacity=".8"
    />
  </svg>
);

// ---------- Une édition par domaine ----------
type Edition = {
  tendance: string;
  bonus: string;
  guide: [string, string];
  objet: () => ReactNode;
  bonusSecteurs: string;
  bonusTitre: [string, string];
  bonusTexte: string;
};
const EDITIONS: Record<Secteur, Edition> = {
  food: {
    tendance: 'yuzu',
    bonus: 'osmanthus',
    guide: ['Basil', '✦'],
    objet: ObjetFood,
    bonusSecteurs: 'Fragrance → Food & Beverage',
    bonusTitre: ["Et si l'osmanthus", 'passait en tasse ?'],
    bonusTexte:
      "une infusion ou un sirop aux notes d'abricot et de thé, comme on en trouve déjà en Chine. À valider avec des données et un aromaticien.",
  },
  fragrance: {
    tendance: 'osmanthus',
    bonus: 'hojicha',
    guide: ['Aura', '◇'],
    objet: ObjetFragrance,
    bonusSecteurs: 'Food & Beverage → Fragrance',
    bonusTitre: ['Le prochain accord', 'se cache dans une tasse.'],
    bonusTexte:
      'le hojicha, thé vert torréfié, pour un accord boisé et gourmand aux notes de noisette. À valider avec des données et un parfumeur.',
  },
  beauty: {
    tendance: 'tremella',
    bonus: 'yuzu',
    guide: ['Glow', '○'],
    objet: ObjetBeauty,
    bonusSecteurs: 'Food & Beverage → Beauty',
    bonusTitre: ['Le yuzu, du verre', 'à la peau ?'],
    bonusTexte:
      'un soin éclat aux notes zestées et fraîches, porté par une tendance déjà installée en boisson. À valider avec des données et un formulateur.',
  },
};
const STATUT: Record<Verdict, string> = {
  go: 'GO · le temps de créer',
  urgence: 'Urgence · marge courte',
  trop_tard: 'Trop tard',
};
const CONSEIL: Record<Verdict, (cl: string) => string> = {
  go: (cl) =>
    `Un match solide pour ${cl}, et le temps de bien préparer la piste.`,
  urgence: (cl) =>
    `Un match fort pour ${cl}, une marge courte : le timing mérite votre attention.`,
  trop_tard: () =>
    'La tendance arrivera avant le produit : à garder pour un cycle plus court.',
};
const PERIODE: Record<Rythme, [string, string]> = {
  hebdo: ['de la semaine', 'cette semaine'],
  quinzaine: ['de la quinzaine', 'cette quinzaine'],
  mois: ['du mois', 'ce mois-ci'],
};
// Objets validés par le PM : la version « opportunité client » passe en priorité,
// avec le même client et la même tendance que dans le mail. Sans client, on garde le prénom.
const PREPARER: Record<Rythme, string> = {
  hebdo: 'la semaine',
  quinzaine: 'la quinzaine',
  mois: 'le mois',
};
const OBJETS: Record<
  Secteur,
  {
    client: (client: string, tendance: string, quand: string) => string;
    seul: (salut: string, rythme: Rythme) => string;
  }
> = {
  food: {
    client: (c, t, quand) => `🍋 ${c} × ${t} : une piste à explorer ${quand}`,
    seul: (s, r) =>
      `🍋 ${s}otre sélection Food & Beverage pour préparer ${PREPARER[r]}`,
  },
  fragrance: {
    client: (c, t) => `🌸 ${c} × ${t} : votre prochain sujet de conversation`,
    seul: (s, r) =>
      `🌸 ${s}otre sélection Fragrance pour préparer ${PREPARER[r]}`,
  },
  beauty: {
    client: (c, t) => `✨ ${c} × ${t} : une tendance Beauty à explorer`,
    seul: (s) =>
      `✨ ${s}otre briefing Beauty : tendances, clients et prochaines actions`,
  },
};

const nb = (v: number) => (v < 0 ? `−${Math.abs(v)}` : `${v}`);

function Metrique({
  i,
  nom,
  v,
  note,
}: {
  i: number;
  nom: string;
  v: number | null;
  note: string;
}) {
  return (
    <div className={`metrique verre m${i}`}>
      <div className="nom">{nom}</div>
      <div className="valeur">
        {v === null ? (
          '—'
        ) : (
          <>
            {v}
            <small> /100</small>
          </>
        )}
      </div>
      <div className="note">{note}</div>
      <div className="piste">
        <span style={{ '--v': `${v || 0}%` } as CSSProperties} />
      </div>
    </div>
  );
}

// ---------- Envoi réel par e-mail (API /api/newsletter/inscription, via Brevo) ----------
type ContenuMail = {
  objet: string;
  preentete: string;
  domaine: string;
  tendance: {
    nom: string;
    quoi: string;
    score: number;
    lecture: string;
    fenetre: string;
    verdict: string;
  };
  opportunite: { client: string; score: number; raisons: string[] } | null;
  bonus: { titre: string; texte: string } | null;
  lien: string;
  // Tout ce que l'écran montre, pour que le mail ressemble à l'édition (gabarit de l'API)
  riche: {
    theme: Secteur;
    periode: string;
    cible: string;
    // Courbe de l'intérêt (sur 100, 24 points au plus) et croissance sur un an, pour le visuel du mail
    courbe: number[];
    croissance: number | null;
    scores: {
      durabilite: number;
      fit: number | null;
      opportunite: number | null;
      confiance: number;
    };
    guide: { nom: string; symbole: string; texte: string };
    temps: {
      verdict: Verdict;
      statut: string;
      min: number;
      max: number;
      cycle: number;
      echelle: number;
      cas: number;
      confiance: string;
      marge: string;
      phrase: string;
    };
    client: {
      nom: string;
      type: string;
      pourquoi: string;
      action: string;
      autres: string[];
    } | null;
    bonus: { secteurs: string; lien: string };
  };
};

function EnvoiMail({
  contenu,
  prenom,
  rythme,
}: {
  contenu: ContenuMail;
  prenom: string;
  rythme: Rythme;
}) {
  const [email, setEmail] = useState('');
  const [accord, setAccord] = useState(false);
  const [etat, setEtat] = useState<
    | { t: 'repos' }
    | { t: 'envoi' }
    | { t: 'ok'; a: string }
    | { t: 'erreur'; msg: string }
  >({ t: 'repos' });

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setEtat({ t: 'envoi' });
    try {
      const r = await fetch('/api/newsletter/inscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          prenom,
          rythme,
          contenu,
          consentement: accord,
        }),
        // l'API peut se réveiller (hébergement gratuit) : jusqu'à une minute
        signal: AbortSignal.timeout(90_000),
      });
      const corps = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(corps.error ?? `Erreur ${r.status}`);
      setEtat({ t: 'ok', a: email });
    } catch (err) {
      setEtat({
        t: 'erreur',
        msg:
          err instanceof Error && err.name === 'TimeoutError'
            ? 'Le serveur ne répond pas, réessayez dans une minute.'
            : (err as Error).message,
      });
    }
  }

  return (
    <form className="nlx-envoi" onSubmit={envoyer}>
      <div className="titre">Recevoir ce briefing par e-mail</div>
      <p className="aide">
        Envoi réel, tout de suite, puis selon votre rythme (
        {RYTHMES[rythme].label.toLowerCase()}). Pensez à regarder vos
        indésirables.
      </p>
      <div className="ligne">
        <label htmlFor="nl-email" className="lbl">
          Adresse e-mail
        </label>
        <input
          id="nl-email"
          type="email"
          required
          autoComplete="email"
          placeholder="vous@entreprise.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" disabled={etat.t === 'envoi' || !accord}>
          {etat.t === 'envoi' ? 'Envoi…' : 'Recevoir'}
        </button>
      </div>
      <label className="accord" htmlFor="nl-accord">
        <input
          id="nl-accord"
          type="checkbox"
          checked={accord}
          onChange={(e) => setAccord(e.target.checked)}
        />
        J'accepte de recevoir ce briefing. Désinscription en un clic dans chaque
        e-mail.
      </label>
      {etat.t === 'envoi' && (
        <p className="etat">
          Envoi en cours. Si le serveur dormait (hébergement gratuit), il se
          réveille : environ une minute.
        </p>
      )}
      {etat.t === 'ok' && (
        <p className="etat ok" role="status">
          Briefing envoyé à {etat.a}.
        </p>
      )}
      {etat.t === 'erreur' && (
        <p className="etat erreur" role="alert">
          Envoi impossible : {etat.msg}
        </p>
      )}
    </form>
  );
}

// Les deux dernières années ramenées à 24 points (moyenne par paquet), puis sur 100
function courbeMail(id: string): number[] {
  const brute = (V3.tendances[id]?.serie ?? []).filter(
    (v): v is number => typeof v === 'number',
  );
  const recente = brute.slice(-104);
  if (recente.length < 8) return [];
  const n = Math.min(24, recente.length);
  const pas = recente.length / n;
  const points = Array.from({ length: n }, (_, i) => {
    const paquet = recente.slice(
      Math.floor(i * pas),
      Math.floor((i + 1) * pas),
    );
    return paquet.reduce((a, v) => a + v, 0) / Math.max(1, paquet.length);
  });
  const max = Math.max(...points, 1);
  return points.map((v) => Math.round((v / max) * 100));
}

const estSecteur = (d: string | null): d is Secteur => !!d && d in EDITIONS;

export default function Newsletter({ d: param }: { d: string | null }) {
  useFeuilles([feuille]);
  useTP();
  useEffect(() => marquerLu(), []); // étape 2 du parcours faite, pour l'accueil

  const c = config();
  const rythme: Rythme = c ? c.rythme : 'quinzaine';
  const periode = PERIODE[rythme];
  const prenom = c?.prenom ?? '';
  const mesDomaines: Secteur[] =
    c && Array.isArray(c.domaines) ? c.domaines : [];
  const [d, setD] = useState<Secteur>(() =>
    estSecteur(param)
      ? param
      : (mesDomaines.find((x) => EDITIONS[x]) ?? 'fragrance'),
  );

  const E = EDITIONS[d];
  const t = TENDANCES[E.tendance];
  const b = TENDANCES[E.bonus];
  const f = fenetre(t);
  const marge = `${nb(f.margeMin)} à ${nb(f.margeMax)}`;
  // Le portefeuille vaut pour le domaine configuré ; pour montrer un autre domaine, on prend les clients du CRM rapprochés.
  const pf =
    c && mesDomaines.includes(d) ? c.clients : t.matching.map((m) => m.client);
  const matches = t.matching
    .filter((m) => pf.includes(m.client))
    .sort((x, y) => y.opp - x.opp);
  const m = matches[0];
  const cl = m ? client(m.client) : null;
  const echelle = Math.ceil((Math.max(f.max, f.cycle) + 2) / 6) * 6;
  const pc = (v: number) => `${((v / echelle) * 100).toFixed(1)}%`;

  const objet = cl
    ? OBJETS[d].client(cl.nom, t.nom, periode[1])
    : OBJETS[d].seul(prenom ? `${prenom}, v` : 'V', rythme);
  const preentete =
    m && cl
      ? `La tendance ${periode[0]}, et une opportunité à ${m.opp}/100 pour ${cl.nom}`
      : `La tendance ${periode[0]} : ${t.nom}`;
  useBody('nlx-page', `${objet} · TrendPulse (maquette de test)`);

  const autres = matches.slice(1).map((x) => client(x.client).nom);
  const contenuMail: ContenuMail = {
    objet,
    preentete,
    domaine: SECTEURS[d],
    tendance: {
      nom: t.nom,
      quoi: t.quoi,
      score: t.tds.score,
      lecture: t.tds.lecture,
      fenetre: `Arrivée en ${t.cible} dans ${f.min} à ${f.max} mois`,
      verdict: VERDICTS[f.verdict].label,
    },
    opportunite:
      m && cl ? { client: cl.nom, score: m.opp, raisons: m.raisons } : null,
    bonus: { titre: E.bonusTitre.join(' '), texte: E.bonusTexte },
    lien: `${location.origin}/tendance?t=${t.id}`,
    riche: {
      theme: d,
      periode: periode[0],
      cible: t.cible,
      courbe: courbeMail(t.id),
      croissance: V3.tendances[t.id]?.croissance ?? null,
      scores: {
        durabilite: t.tds.score,
        fit: m ? m.fit : null,
        opportunite: m ? m.opp : null,
        confiance: t.confiance.score,
      },
      guide: {
        nom: E.guide[0],
        symbole: E.guide[1],
        texte:
          m && cl
            ? CONSEIL[f.verdict](cl.nom)
            : 'Aucun client de votre portefeuille pour cette tendance : le timing reste à surveiller.',
      },
      temps: {
        verdict: f.verdict,
        statut: STATUT[f.verdict],
        min: f.min,
        max: f.max,
        cycle: f.cycle,
        echelle,
        cas: f.cas,
        confiance: f.confiance,
        marge,
        phrase: VERDICTS[f.verdict].phrase,
      },
      client:
        m && cl
          ? {
              nom: cl.nom,
              type: cl.type,
              pourquoi:
                m.raisons
                  .slice(0, 3)
                  .map((r, i) =>
                    i ? r.charAt(0).toLowerCase() + r.slice(1) : r,
                  )
                  .join(' ; ') + '.',
              action: `Action proposée : lancer le brief et présenter la piste à ${cl.nom} ${periode[1]}${f.verdict === 'urgence' ? ', tant que la marge le permet' : ''}.`,
              autres,
            }
          : null,
      bonus: {
        secteurs: E.bonusSecteurs,
        lien: `${location.origin}/tendance?t=${b.id}`,
      },
    },
  };
  const Objet = E.objet;

  return (
    <>
      <nav className="nlx-switch" id="switch" aria-label="Choisir l'édition">
        {(Object.keys(EDITIONS) as Secteur[]).map((k) => (
          <button
            key={k}
            type="button"
            data-d={k}
            aria-pressed={k === d}
            onClick={() => {
              history.replaceState(null, '', `?d=${k}`);
              setD(k);
            }}
          >
            <i />
            {SECTEURS[k]}
            {mesDomaines.includes(k) && (
              <>
                {' '}
                <small>· le vôtre</small>
              </>
            )}
          </button>
        ))}
      </nav>
      <div className="nlx-boite">
        <span className="avatar" id="avatar">
          <Logo taille={36} />
        </span>
        <span className="sujet" id="objet">
          {objet}
        </span>
        <span className="meta">
          TrendPulse · veille tendances · à{' '}
          <span id="destinataire">{prenom || 'vous'}</span> ·{' '}
          <span id="preentete">{preentete}</span>
        </span>
      </div>
      <EnvoiMail contenu={contenuMail} prenom={prenom} rythme={rythme} />
      <main id="app">
        <article className={`nlx theme-${d}`}>
          <header className="nlx-tete">
            <div className="meta">
              <span>
                {SECTEURS[d]} · {t.cible}
              </span>
              <span className="simulation">Données simulées</span>
            </div>
            <div className="marque">
              <Logo taille={34} />
              TRENDPULSE
            </div>
            <div className="salut">
              {prenom ? `${prenom}, votre` : 'Votre'} briefing {periode[0]}.
            </div>
            <h1>{t.nom}.</h1>
            <p className="desc">{t.quoi}</p>
          </header>

          <section className="nlx-corps">
            <div className="etiquette">01 · La tendance et ses scores</div>
            <div className="scene">
              <div className="halo" />
              <div className="orbite">
                <i />
                <i />
              </div>
              <div className="objet">
                <Objet />
              </div>
              <Metrique
                i={1}
                nom="Durabilité"
                v={t.tds.score}
                note="Solidité de la tendance"
              />
              <Metrique
                i={2}
                nom="Client Fit"
                v={m ? m.fit : null}
                note={
                  m && cl ? `Adéquation à ${cl.nom}` : 'Aucun client concerné'
                }
              />
              <Metrique
                i={3}
                nom="Opportunité"
                v={m ? m.opp : null}
                note="Potentiel à explorer"
              />
              <Metrique
                i={4}
                nom="Confiance"
                v={t.confiance.score}
                note="Solidité des preuves"
              />
            </div>
            <div className="legende-scene">
              Scores simulés · indices sur 100, pas des probabilités de succès.
            </div>
            <div className="guide">
              <span className="symbole" aria-hidden="true">
                {E.guide[1]}
              </span>
              <span>
                <strong>{E.guide[0]}</strong> —{' '}
                {m && cl
                  ? CONSEIL[f.verdict](cl.nom)
                  : 'Aucun client de votre portefeuille pour cette tendance : le timing reste à surveiller.'}
              </span>
            </div>

            <div className="etiquette">02 · Est-il encore temps ?</div>
            <div className="temps verre">
              <div className="haut">
                <span className="petit">Fenêtre contre cycle</span>
                <span className={`statut ${f.verdict}`}>
                  {STATUT[f.verdict]}
                </span>
              </div>
              <div className="nombres">
                <span>
                  Arrivée estimée en {t.cible}
                  <strong>
                    {f.min} à {f.max} mois
                  </strong>
                </span>
                <span>
                  Votre cycle<strong>{f.cycle} mois</strong>
                </span>
              </div>
              <div
                className="frise"
                style={
                  {
                    '--debut': pc(f.min),
                    '--longueur': pc(f.max - f.min),
                    '--cycle': pc(f.cycle),
                  } as CSSProperties
                }
                aria-hidden="true"
              >
                <div className="base" />
                <div className="fenetre" />
                <div className="cycle" />
              </div>
              <div className="echelle">
                <span>0 mois</span>
                <span>{echelle} mois</span>
              </div>
              <p className="note-temps">
                Barre colorée : arrivée estimée, d'après {f.cas} cas comparables
                (confiance {f.confiance}). Trait blanc : votre cycle de
                développement, réglable dans l'outil.
                <br />
                <b>Marge de {marge} mois.</b> {VERDICTS[f.verdict].phrase}.
              </p>
            </div>

            <div className="etiquette">03 · Votre prochain rendez-vous</div>
            {m && cl ? (
              <div className="client verre">
                <div className="tete">
                  <div className="monogramme" aria-hidden="true">
                    {cl.nom.replace('Client ', '')}
                  </div>
                  <div>
                    <div className="nom">{cl.nom}</div>
                    <div className="type">{cl.type} · client fictif</div>
                  </div>
                </div>
                <h2>Une piste pour {cl.nom}.</h2>
                <p>
                  <b>Pourquoi ce match ?</b>{' '}
                  {m.raisons
                    .slice(0, 3)
                    .map((r, i) =>
                      i ? r.charAt(0).toLowerCase() + r.slice(1) : r,
                    )
                    .join(' ; ')}
                  .
                </p>
                <div className="action">
                  Action proposée : lancer le brief et présenter la piste à{' '}
                  {cl.nom} {periode[1]}
                  {f.verdict === 'urgence'
                    ? ', tant que la marge le permet'
                    : ''}
                  .
                </div>
                <Lien className="cta" href={`/tendance?t=${t.id}#clients`}>
                  Voir les preuves et préparer le rendez-vous →
                </Lien>
                {autres.length > 0 && (
                  <div className="autres">
                    Aussi concernés : {autres.join(', ')}
                  </div>
                )}
              </div>
            ) : (
              <div className="client verre vide">
                <p>
                  {c && mesDomaines.includes(d) && !c.clients.length
                    ? "Ajoutez votre portefeuille pour recevoir, à chaque briefing, l'opportunité la plus forte pour l'un de vos clients."
                    : "Aucun de vos clients n'est concerné par cette tendance."}{' '}
                  <Lien href="/configuration">Modifier mon profil</Lien>
                </p>
              </div>
            )}

            <div className="etiquette">04 · L'inspiration inattendue</div>
            <div className="bonus">
              <div className="bonus-art" aria-hidden="true" />
              <div className="texte">
                <div className="petit">{E.bonusSecteurs}</div>
                <h2>
                  {E.bonusTitre[0]}
                  <br />
                  {E.bonusTitre[1]}
                </h2>
                <p>
                  <b>Piste à explorer :</b> {E.bonusTexte}
                </p>
                <Lien href={`/tendance?t=${b.id}`}>Explorer cette piste →</Lien>
              </div>
            </div>
          </section>

          <footer className="nlx-pied">
            <div className="nav">
              <Lien href="/tableau">Mon espace TrendPulse</Lien> ·{' '}
              <Lien href="/configuration">Préférences</Lien>
            </div>
            Prochain briefing le {RYTHMES[rythme].prochaine}.<br />
            Données simulées : tendances, clients, scores et fenêtres fictifs.
            Illustrations conceptuelles, pas des preuves. Les animations
            révèlent des valeurs fixes : elles ne montrent pas un calcul en
            direct.
          </footer>
        </article>
      </main>
    </>
  );
}
