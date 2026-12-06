// Newsletter : une édition et un thème par domaine. L'édition suit le domaine choisi à la
// configuration ; le sélecteur, hors du mail, permet de montrer les autres.
import { useEffect, useState, type CSSProperties } from 'react';
import { BadgeConfiance, Logo } from '../composants';
import { modeReelActif } from '../lib/modeReel';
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
import { client, config, fenetre, fmtDelai, marquerLu, useTP } from '../lib/tp';
import { session } from '../lib/compte';
import { choixReel, domaineVedette } from '../lib/tb';
import feuille from '../styles/newsletter.css?inline';

// ---------- Les photos, une par domaine (Wikimedia Commons) ----------
const PHOTOS: Record<Secteur, { src: string; pos: string; credit: string }> = {
  food: {
    src: '/assets/newsletter/food.jpg',
    pos: '50% 62%',
    credit: 'Photo : Nagarazoku, CC BY-SA 2.0, Wikimedia Commons',
  },
  fragrance: {
    src: '/assets/newsletter/fragrance.jpg',
    pos: '62% 40%',
    credit: 'Photo : Love Krittaya, domaine public, Wikimedia Commons',
  },
  beauty: {
    src: '/assets/newsletter/beauty.jpg',
    pos: '50% 40%',
    credit: 'Photo : Nativeplants garden, CC BY-SA 4.0, Wikimedia Commons',
  },
};

function Courbe({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const w = 220;
  const h = 64;
  const xy = points.map(
    (v, i) =>
      [(i / (points.length - 1)) * w, h - 4 - (v / 100) * (h - 12)] as const,
  );
  const ligne = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="courbe" aria-hidden="true">
      <polygon
        points={`0,${h} ${ligne} ${w},${h}`}
        fill="var(--accent)"
        opacity=".1"
      />
      <polyline
        points={ligne}
        fill="none"
        stroke="#f3f1ea"
        strokeWidth="1.2"
        strokeDasharray="3 2"
      />
      <line
        x1={lx}
        y1={ly}
        x2={lx}
        y2={h}
        stroke="var(--accent)"
        strokeWidth="1"
      />
      <rect x={lx - 3} y={ly - 3} width="6" height="6" fill="#fff" />
    </svg>
  );
}

// ---------- Une édition par domaine ----------
type Edition = {
  tendance: string;
  bonus: string;
  guide: [string, string];
  bonusSecteurs: string;
  bonusTitre: [string, string];
  bonusTexte: string;
};
const EDITIONS: Record<Secteur, Edition> = {
  food: {
    tendance: 'yuzu',
    bonus: 'osmanthus',
    guide: ['Basil', '✦'],
    bonusSecteurs: 'Fragrance → Food & Beverage',
    bonusTitre: ["Et si l'osmanthus", 'passait en tasse ?'],
    bonusTexte:
      "une infusion ou un sirop aux notes d'abricot et de thé, comme on en trouve déjà en Chine. À valider avec des données et un aromaticien.",
  },
  fragrance: {
    tendance: 'osmanthus',
    bonus: 'hojicha',
    guide: ['Aura', '◇'],
    bonusSecteurs: 'Food & Beverage → Fragrance',
    bonusTitre: ['Le prochain accord', 'se cache dans une tasse.'],
    bonusTexte:
      'le hojicha, thé vert torréfié, pour un accord boisé et gourmand aux notes de noisette. À valider avec des données et un parfumeur.',
  },
  beauty: {
    tendance: 'tremella',
    bonus: 'yuzu',
    guide: ['Glow', '○'],
    bonusSecteurs: 'Food & Beverage → Beauty',
    bonusTitre: ['Le yuzu, du verre', 'à la peau ?'],
    bonusTexte:
      'un soin éclat aux notes zestées et fraîches, porté par une tendance déjà installée en boisson. À valider avec des données et un formulateur.',
  },
};
// Mode réel : la tendance du domaine la mieux notée par le modèle data, et la meilleure d'un autre domaine en bonus
function edition(d: Secteur): Edition {
  if (!modeReelActif()) return EDITIONS[d];
  const [it, ib] = choixReel(d);
  const b = TENDANCES[ib];
  return {
    ...EDITIONS[d],
    tendance: it,
    bonus: ib,
    bonusSecteurs: `${SECTEURS[b.secteur]} → ${SECTEURS[d]}`,
    bonusTitre: [b.nom, 'à suivre de près ?'],
    bonusTexte: b.quoi,
  };
}
const STATUT: Record<Verdict, string> = {
  go: 'GO · le temps de créer',
  urgence: 'Urgence · marge courte',
  trop_tard: 'Trop tard',
  surveiller: 'À surveiller · fenêtre non estimée',
};
const CONSEIL: Record<Verdict, (cl: string) => string> = {
  go: (cl) =>
    `Un match solide pour ${cl}, et le temps de bien préparer la piste.`,
  urgence: (cl) =>
    `Un match fort pour ${cl}, une marge courte : le timing mérite votre attention.`,
  trop_tard: () =>
    'La tendance arrivera avant le produit : à garder pour un cycle plus court.',
  surveiller: (cl) =>
    `Une piste pour ${cl}, mais le délai d'arrivée n'est pas encore estimé : à suivre avant de proposer.`,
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
  nom,
  v,
  note,
}: {
  nom: string;
  v: number | null;
  note: string;
}) {
  return (
    <div className="metrique verre">
      <div className="haut">
        <span className="nom">{nom}</span>
        <span className="fleche" aria-hidden="true">
          ↗
        </span>
      </div>
      <div className="valeur">
        {v === null ? (
          '—'
        ) : (
          <>
            {v}
            <small>%</small>
          </>
        )}
      </div>
      <div className="jauge" style={{ '--v': `${v || 0}%` } as CSSProperties}>
        <span />
      </div>
      <div className="note">{note}</div>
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
    reel: boolean;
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
      nonEstimee: boolean;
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
  const [email, setEmail] = useState(() => session()?.email ?? '');
  const [accord, setAccord] = useState(false);
  const [etat, setEtat] = useState<
    | { t: 'repos' }
    | { t: 'envoi' }
    | { t: 'ok'; a: string }
    | { t: 'erreur'; msg: string }
  >({ t: 'repos' });
  const [test, setTest] = useState<'repos' | 'envoi' | 'ok' | 'erreur'>(
    'repos',
  );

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

  // Envoi de test : la maquette (édition Osmanthus figée) vers l'e-mail de connexion
  async function testerMaquette() {
    setTest('envoi');
    try {
      const r = await fetch('/api/newsletter/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
        signal: AbortSignal.timeout(90_000),
      });
      if (!r.ok) throw new Error();
      setTest('ok');
    } catch {
      setTest('erreur');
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
        <button
          type="button"
          onClick={testerMaquette}
          disabled={test === 'envoi' || !email}
          title="Envoyer la maquette telle quelle à cette adresse (test)"
        >
          {test === 'envoi'
            ? 'Envoi…'
            : test === 'ok'
              ? '✓ Maquette envoyée'
              : test === 'erreur'
                ? 'Échec — réessayer'
                : 'Tester la maquette'}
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
  const rythme: Rythme = c && RYTHMES[c.rythme] ? c.rythme : 'quinzaine';
  const periode = PERIODE[rythme];
  const prenom = c?.prenom ?? '';
  const mesDomaines: Secteur[] =
    c && Array.isArray(c.domaines) ? c.domaines : [];
  const [d, setD] = useState<Secteur>(() =>
    estSecteur(param)
      ? param
      : // Les secteurs suivis par le compte d'abord ; en mode réel, celui dont la tendance a le meilleur score
        ((modeReelActif() ? domaineVedette(mesDomaines) : undefined) ??
        mesDomaines.find((x) => EDITIONS[x]) ??
        (modeReelActif() ? domaineVedette() : undefined) ??
        'fragrance'),
  );

  const E = edition(d);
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
  useBody('nlx-page', `${objet} · TrendPulse`);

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
      fenetre: `Arrivée en ${t.cible} · ${fmtDelai(f)}`,
      verdict: VERDICTS[f.verdict].label,
    },
    opportunite:
      m && cl ? { client: cl.nom, score: m.opp, raisons: m.raisons } : null,
    bonus: { titre: E.bonusTitre.join(' '), texte: E.bonusTexte },
    lien: `${location.origin}/tendance?t=${t.id}`,
    riche: {
      theme: d,
      reel: modeReelActif(),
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
        nonEstimee: Boolean(f.nonEstimee),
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
  const courbe = contenuMail.riche.courbe;
  const croissance = contenuMail.riche.croissance;
  const raisons = m ? m.raisons.slice(0, 3) : [];

  return (
    <>
      <div className="nlx-outils">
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
              {mesDomaines.includes(k) && <small> · le vôtre</small>}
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
            TrendPulse · à <span id="destinataire">{prenom || 'vous'}</span> ·{' '}
            <span id="preentete">{preentete}</span>
          </span>
        </div>
        <EnvoiMail contenu={contenuMail} prenom={prenom} rythme={rythme} />
      </div>

      <main id="app">
        <article className={`nlx theme-${d}`}>
          <header className="nlx-tete">
            <div className="barre">
              <span className="marque">
                <Logo taille={26} />
                TrendPulse
              </span>
              <span>
                Briefing {periode[0]} · {t.cible}
              </span>
            </div>
          </header>

          <section
            className="hud"
            aria-label="La tendance en un coup d'œil"
            style={{ '--pos': PHOTOS[d].pos } as CSSProperties}
          >
            <img className="fond" src={PHOTOS[d].src} alt="" />
            <span className="cercle" aria-hidden="true" />
            {[
              ['14%', '46%'],
              ['70%', '93%'],
              ['5%', '93%'],
              ['30%', '96%'],
            ].map(([top, left]) => (
              <span
                key={top + left}
                className="croix"
                style={{ top, left }}
                aria-hidden="true"
              />
            ))}
            <div className="cadre-photo">
              <img src={PHOTOS[d].src} alt={`${t.nom}, photographie`} />
              <i className="tic h" />
              <i className="tic b" />
              <i className="tic g" />
              <i className="tic d" />
            </div>

            <div className="hud-bloc hg">
              <b>Tendance en ligne</b>
              <span>
                &gt;{' '}
                {modeReelActif()
                  ? t.tds.lecture.toLowerCase()
                  : 'signal confirmé'}
              </span>
              <span>
                &gt; statut : <em>{VERDICTS[f.verdict].label}</em>
              </span>
              <b className="inverse">Détails</b>
              <span>
                arrivée :{' '}
                {f.nonEstimee ? 'non estimée' : `${f.min}–${f.max} mois`}
              </span>
              <span>cycle : {f.cycle} mois</span>
              <span>confiance : {f.confiance}</span>
            </div>

            <div className="hud-titre">
              <span className="pastille">{SECTEURS[d]}</span>
              <h1>{t.nom}</h1>
              <p className="desc">
                {prenom ? `${prenom}, ` : ''}
                {t.quoi}
              </p>
              {modeReelActif() && <BadgeConfiance t={t} />}
            </div>

            <div className="hud-bloc droite cadre">
              <b>Intérêt · 24 mois</b>
              <span>
                {croissance !== null
                  ? `${croissance > 0 ? '+' : ''}${croissance} % sur un an`
                  : 'série en cours'}
              </span>
              <Courbe points={courbe} />
            </div>
          </section>

          <section className="nlx-corps">
            <div className="etiquette">
              <span>01</span>Scores
            </div>
            <div className="scores">
              <Metrique
                nom="Durabilité"
                v={t.tds.score}
                note="Solidité de la tendance"
              />
              <Metrique
                nom="Client Fit"
                v={m ? m.fit : null}
                note={
                  m && cl ? `Adéquation à ${cl.nom}` : 'Aucun client concerné'
                }
              />
              <Metrique
                nom="Opportunité"
                v={m ? m.opp : null}
                note="Potentiel à explorer"
              />
              <Metrique
                nom="Confiance"
                v={t.confiance.score}
                note="Solidité des preuves"
              />
            </div>
            <p className="legende">
              Indices sur 100, pas des probabilités de succès.
            </p>
            <div className="guide">
              <span className="symbole" aria-hidden="true">
                {E.guide[1]}
              </span>
              <p>
                <b>{E.guide[0]}</b>{' '}
                {m && cl
                  ? CONSEIL[f.verdict](cl.nom)
                  : 'Aucun client de votre portefeuille pour cette tendance : le timing reste à surveiller.'}
              </p>
            </div>

            <div className="etiquette">
              <span>02</span>Est-il encore temps ?
            </div>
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
                    {f.nonEstimee ? (
                      <small>non estimée</small>
                    ) : (
                      <>
                        {f.min}–{f.max} <small>mois</small>
                      </>
                    )}
                  </strong>
                </span>
                <span>
                  Votre cycle
                  <strong>
                    {f.cycle} <small>mois</small>
                  </strong>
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
                <div className="cycle">
                  <span>cycle</span>
                </div>
              </div>
              <div className="echelle">
                <span>0</span>
                <span>{echelle} mois</span>
              </div>
              <p className="note-temps">
                {f.nonEstimee ? (
                  <>
                    <b>Fenêtre non estimée.</b> {f.nonEstimee} ({f.cas} cas
                    comparables).
                  </>
                ) : (
                  <>
                    <b>Marge de {marge} mois.</b> {VERDICTS[f.verdict].phrase}.
                    Estimation d'après {f.cas} cas comparables.
                  </>
                )}
              </p>
            </div>

            <div className="etiquette">
              <span>03</span>Votre prochaine proposition
            </div>
            {m && cl ? (
              <div className="client verre">
                <div className="tete">
                  <div className="monogramme" aria-hidden="true">
                    {cl.nom.replace('Client ', '')}
                  </div>
                  <div>
                    <div className="nom">{cl.nom}</div>
                    <div className="type">{cl.type}</div>
                  </div>
                  <span className="score">{m.opp}%</span>
                </div>
                <h2>Une piste pour {cl.nom}.</h2>
                <ul className="raisons">
                  {raisons.map((r) => (
                    <li key={r}>
                      <span>{r}</span>
                      <i aria-hidden="true">✓</i>
                    </li>
                  ))}
                </ul>
                <p className="action">
                  Lancer le brief et présenter la piste à {cl.nom} {periode[1]}
                  {f.verdict === 'urgence'
                    ? ', tant que la marge le permet'
                    : ''}
                  .
                </p>
                <Lien className="cta" href={`/tendance?t=${t.id}#clients`}>
                  Voir les preuves et préparer la proposition
                  <span aria-hidden="true">↗</span>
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

            <div className="etiquette">
              <span>04</span>L'inspiration inattendue
            </div>
            <div className="bonus">
              <div className="bonus-trame" aria-hidden="true">
                <i style={{ top: '22%', left: '58%' }} />
                <i style={{ top: '48%', left: '72%' }} />
                <i style={{ top: '70%', left: '64%' }} />
              </div>
              <div className="texte">
                <div className="petit">{E.bonusSecteurs}</div>
                <h2>
                  {E.bonusTitre[0]}
                  <br />
                  {E.bonusTitre[1]}
                </h2>
                <p>{E.bonusTexte}</p>
                <Lien href={`/tendance?t=${b.id}`}>Explorer cette piste ↗</Lien>
              </div>
            </div>
          </section>

          <footer className="nlx-pied">
            <div className="nav">
              <Lien href="/tableau">Mon espace</Lien>
              <Lien href="/configuration">Préférences</Lien>
            </div>
            <span>Prochain briefing le {RYTHMES[rythme].prochaine}</span>
            <span>Vous suivez le domaine {SECTEURS[d]} sur TrendPulse</span>
            <span className="credit">{PHOTOS[d].credit}</span>
          </footer>
        </article>
      </main>
    </>
  );
}
