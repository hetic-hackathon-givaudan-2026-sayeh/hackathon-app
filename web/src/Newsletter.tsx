import { useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { CLIENTS, fitExemple, useDonnees, type Tendance } from './donnees';
import type { ClientData, MatchData } from './apiData';
import './newsletter.css';

type Etape = 'config' | 'lecture' | 'rdv';
type Config = {
  prenom: string;
  domaine: string;
  marches: string[];
  rythme: 'hebdo' | 'bimensuel' | 'mensuel';
};

const NICHES: Record<string, string> = {
  boissons: 'Boissons',
  snacking: 'Snacking',
  confiserie: 'Confiserie',
  laitier: 'Laitier',
  food: 'Arômes',
  parfum: 'Parfumerie',
  beaute: 'Beauté',
  hygiene: 'Hygiène',
};
const nomNiche = (n: string) =>
  NICHES[n] ?? n.charAt(0).toUpperCase() + n.slice(1);

const MARCHES = ['FR', 'EU', 'JP', 'US', 'KR'];
const HORIZON = 24;

const PARCOURS: { id: Etape; num: string; titre: string; texte: string }[] = [
  {
    id: 'config',
    num: '01',
    titre: 'Configurer',
    texte: 'Domaine, marchés, portefeuille, rythme.',
  },
  {
    id: 'lecture',
    num: '02',
    titre: 'Lire la newsletter',
    texte: 'Une tendance, ses scores et la fenêtre de tir.',
  },
  {
    id: 'rdv',
    num: '03',
    titre: 'Prendre rendez-vous',
    texte: 'Le client à appeler et quoi lui proposer.',
  },
];

type Rdv = {
  nom: string;
  positionnement: string;
  marches: string;
  cycle: number | null;
  fit: number | null;
  niveau: string;
  raisons: string[];
  exemple: boolean;
};

function rdvDepuisMatch(
  { client, match }: { client: ClientData; match: MatchData },
  niche: string,
): Rdv {
  const raisons: string[] = [];
  if (client.sector)
    raisons.push(`Secteur commun : ${nomNiche(client.sector)}`);
  if (match.market && client.active_markets.includes(match.market))
    raisons.push(`Déjà actif sur le marché ${match.market}`);
  else if (client.active_markets.length)
    raisons.push(`Marchés actifs : ${client.active_markets.join(', ')}`);
  if (match.fit_level) raisons.push(`Niveau de fit : ${match.fit_level}`);
  if (!raisons.length) raisons.push(`Positionné sur ${nomNiche(niche)}`);
  return {
    nom: client.label,
    positionnement: client.brand_positioning ?? nomNiche(client.sector),
    marches: client.active_markets.join(', ') || '—',
    cycle: client.innovation_cycle_months ?? null,
    fit: match.fit_score === null ? null : Math.round(Number(match.fit_score)),
    niveau: match.fit_level ?? '—',
    raisons,
    exemple: match.client_data_source !== 'reel',
  };
}

function rdvExemple(t: Tendance): Rdv {
  const [client] = [...CLIENTS].sort(
    (a, b) => fitExemple(t.name, b.id) - fitExemple(t.name, a.id),
  );
  const fit = fitExemple(t.name, client.id);
  return {
    nom: client.name,
    positionnement: client.type,
    marches: client.country,
    cycle: null,
    fit,
    niveau: fit >= 80 ? 'fort' : fit >= 65 ? 'moyen' : 'faible',
    raisons: [`Positionnement ${client.type.toLowerCase()}`],
    exemple: true,
  };
}

function Fenetre({
  t,
  cycleClient,
}: {
  t: Tendance;
  cycleClient: number | null;
}) {
  const f = t.api.fenetre_tir;
  const arrivee = f?.mois_avant_arrivee ?? null;
  const cycle = f?.cycle_givaudan_mois ?? cycleClient;
  const verdict = f?.verdict ?? null;
  const marge = arrivee !== null && cycle !== null ? arrivee - cycle : null;
  const pct = (m: number) =>
    `${(Math.min(Math.max(m, 0), HORIZON) / HORIZON) * 100}%`;
  const debut = arrivee !== null ? Math.max(arrivee - 2, 0) : 0;
  const fin = arrivee !== null ? Math.min(arrivee + 2, HORIZON) : 0;
  const libelleVerdict =
    verdict === 'urgence'
      ? 'Urgence'
      : verdict === 'go'
        ? 'Go'
        : verdict === 'no_go'
          ? 'No go'
          : 'À estimer';

  return (
    <div className="nl-fenetre">
      <div className="nl-fenetre-tete">
        <span className={`nl-badge nl-badge-${verdict ?? 'na'}`}>
          {libelleVerdict}
        </span>
        <span className="nl-muted">
          {arrivee !== null
            ? `Arrivée estimée sur le marché cible : ${debut} à ${fin} mois`
            : (f?.libelle ?? 'Données comparables insuffisantes')}
        </span>
      </div>
      {arrivee !== null && (
        <>
          <div className="nl-timeline">
            <div className="nl-track" />
            <div
              className={`nl-arrivee nl-arrivee-${verdict ?? 'na'}`}
              style={{
                left: pct(debut),
                width: `calc(${pct(fin)} - ${pct(debut)})`,
              }}
            />
            {cycle !== null && (
              <div className="nl-cycle" style={{ left: pct(cycle) }}>
                <span>Cycle de dev · {cycle} mois</span>
              </div>
            )}
          </div>
          <div className="nl-graduations">
            {[0, 6, 12, 18, 24].map((m) => (
              <span key={m} style={{ left: pct(m) }}>
                {m}
              </span>
            ))}
          </div>
        </>
      )}
      <p className="nl-marge">
        {marge === null
          ? 'Marge non calculable : il manque l’arrivée estimée ou le cycle de développement.'
          : marge > 0
            ? `Arrivée ~${arrivee} mois − cycle ${cycle} mois = ${marge} mois de marge. Lancer le développement maintenant.`
            : marge === 0
              ? `Arrivée ~${arrivee} mois = cycle ${cycle} mois : aucune marge, c’est maintenant ou jamais.`
              : `Le cycle (${cycle} mois) dépasse l’arrivée (~${arrivee} mois) de ${-marge} mois : la fenêtre est passée pour un lancement en premier.`}
      </p>
    </div>
  );
}

export function Newsletter({
  allerPitch,
  notify,
}: {
  allerPitch: () => void;
  notify: (message: string) => void;
}) {
  const {
    trends,
    choisir,
    simulees,
    demo,
    source,
    clientsData,
    meilleurMatch,
  } = useDonnees();
  const [etape, setEtape] = useState<Etape>('lecture');
  const [pas, setPas] = useState(0);

  const parNiche = useMemo(() => {
    const m = new Map<string, Tendance[]>();
    for (const t of trends)
      for (const s of t.api.secteurs) m.set(s, [...(m.get(s) ?? []), t]);
    for (const liste of m.values())
      liste.sort((a, b) => b.api.score_opportunite - a.api.score_opportunite);
    return m;
  }, [trends]);
  const niches = [...parNiche.keys()];

  const [config, setConfig] = useState<Config>({
    prenom: '',
    domaine: niches[0] ?? '',
    marches: ['FR'],
    rythme: 'hebdo',
  });
  const [niche, setNiche] = useState(niches[0] ?? '');

  const t = parNiche.get(niche)?.[0] ?? trends[0];
  const mm = t ? meilleurMatch(t, niche) : null;
  const rdv = t ? (mm ? rdvDepuisMatch(mm, niche) : rdvExemple(t)) : null;

  const inspiration = useMemo(() => {
    if (!t) return null;
    return (
      [...trends]
        .filter((x) => x.id !== t.id && !x.api.secteurs.includes(niche))
        .sort((a, b) => b.api.score_durabilite - a.api.score_durabilite)[0] ??
      null
    );
  }, [trends, t, niche]);

  const notes = t?.api.criteres ?? [];
  const confiance = notes.length
    ? Math.round(
        (notes.filter((c) => c.disponible && c.note !== null).length /
          notes.length) *
          100,
      )
    : null;
  const tuiles = t
    ? [
        { nom: 'Durabilité', val: t.api.score_durabilite },
        { nom: 'Client Fit', val: rdv?.fit ?? null },
        { nom: 'Opportunité', val: t.api.score_opportunite },
        { nom: 'Confiance', val: confiance },
      ]
    : [];

  const objet = t
    ? t.api.fenetre_tir?.verdict === 'urgence'
      ? `${t.name} : la fenêtre se referme, ${rdv?.nom ?? 'un client'} à appeler`
      : t.api.fenetre_tir?.verdict === 'no_go'
        ? `${t.name} : on observe, on ne fonce pas`
        : `${t.name} : le bon moment pour ${rdv?.nom ?? 'votre portefeuille'}`
    : '';
  const preview =
    t?.api.explication?.split(/(?<=\.)\s/)[0] ??
    `Votre briefing ${nomNiche(niche)} de la semaine.`;

  const preparerPitch = () => {
    if (!t) return;
    choisir(t.id);
    allerPitch();
  };

  const pastilleSimulee = simulees || demo || source === 'demo';

  return (
    <div className="nl page">
      <div className="nl-aurora" aria-hidden>
        <span className="a1" />
        <span className="a2" />
        <span className="a3" />
      </div>
      <div className="nl-inner">
        <header className="nl-head">
          <div className="nl-wordmark">
            <i />
            TrendPulse
          </div>
          <span className="nl-pill">
            {pastilleSimulee
              ? 'Données simulées'
              : `Données ${source === 'data' ? 'modèle data' : 'API'}`}
          </span>
        </header>

        <nav className="nl-parcours" aria-label="Parcours newsletter">
          {PARCOURS.map((p) => (
            <button
              key={p.id}
              className={`nl-card nl-etape ${etape === p.id ? 'is-active' : ''}`}
              onClick={() => setEtape(p.id)}
            >
              <span className="nl-num">{p.num}</span>
              <strong>{p.titre}</strong>
              <small>{p.texte}</small>
            </button>
          ))}
        </nav>

        {etape === 'config' && (
          <section className="nl-card nl-config">
            <div className="nl-wizard">
              {['Vous', 'Domaine et marchés', 'Portefeuille', 'Rythme'].map(
                (l, i) => (
                  <button
                    key={l}
                    className={
                      i === pas ? 'is-active' : i < pas ? 'is-done' : ''
                    }
                    onClick={() => setPas(i)}
                  >
                    <span>{i < pas ? <Check size={12} /> : i + 1}</span>
                    {l}
                  </button>
                ),
              )}
            </div>

            {pas === 0 && (
              <div className="nl-form">
                <label>
                  Prénom
                  <input
                    value={config.prenom}
                    onChange={(e) =>
                      setConfig({ ...config, prenom: e.target.value })
                    }
                    placeholder="Camille"
                  />
                </label>
                <label>
                  Domaine
                  <select
                    value={config.domaine}
                    onChange={(e) =>
                      setConfig({ ...config, domaine: e.target.value })
                    }
                  >
                    {niches.map((n) => (
                      <option key={n} value={n}>
                        {nomNiche(n)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {pas === 1 && (
              <div className="nl-form">
                <p className="nl-label">Marchés suivis</p>
                <div className="nl-chips">
                  {MARCHES.map((m) => (
                    <button
                      key={m}
                      className={config.marches.includes(m) ? 'is-active' : ''}
                      onClick={() =>
                        setConfig({
                          ...config,
                          marches: config.marches.includes(m)
                            ? config.marches.filter((x) => x !== m)
                            : [...config.marches, m],
                        })
                      }
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {pas === 2 && (
              <div className="nl-form">
                <p className="nl-label">
                  Portefeuille{' '}
                  {clientsData.length
                    ? `(${clientsData.length} clients, /api/clients)`
                    : '(clients de démonstration)'}
                </p>
                <ul className="nl-portefeuille">
                  {(clientsData.length
                    ? clientsData.map((c) => ({
                        id: String(c.id),
                        nom: c.label,
                        info: nomNiche(c.sector),
                      }))
                    : CLIENTS.map((c) => ({
                        id: c.id,
                        nom: c.name,
                        info: c.type,
                      }))
                  ).map((c) => (
                    <li key={c.id}>
                      <strong>{c.nom}</strong>
                      <span>{c.info}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {pas === 3 && (
              <div className="nl-form">
                <p className="nl-label">Rythme d’envoi</p>
                <div className="nl-chips">
                  {(['hebdo', 'bimensuel', 'mensuel'] as const).map((r) => (
                    <button
                      key={r}
                      className={config.rythme === r ? 'is-active' : ''}
                      onClick={() => setConfig({ ...config, rythme: r })}
                    >
                      {r === 'hebdo'
                        ? 'Chaque semaine'
                        : r === 'bimensuel'
                          ? 'Toutes les 2 semaines'
                          : 'Chaque mois'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="nl-actions">
              {pas > 0 && (
                <button
                  className="nl-btn ghost"
                  onClick={() => setPas(pas - 1)}
                >
                  Retour
                </button>
              )}
              <button
                className="nl-btn"
                onClick={() => {
                  if (pas < 3) return setPas(pas + 1);
                  if (config.domaine) setNiche(config.domaine);
                  setEtape('lecture');
                  notify('Newsletter configurée');
                }}
              >
                {pas < 3 ? 'Continuer' : 'Voir ma newsletter'}{' '}
                <ArrowRight size={15} />
              </button>
            </div>
          </section>
        )}

        {etape !== 'config' && t && (
          <>
            <div
              className="nl-editions"
              role="tablist"
              aria-label="Éditions par niche"
            >
              {niches.map((n) => (
                <button
                  key={n}
                  role="tab"
                  aria-selected={n === niche}
                  className={n === niche ? 'is-active' : ''}
                  onClick={() => setNiche(n)}
                >
                  {nomNiche(n)}
                </button>
              ))}
            </div>

            {etape === 'lecture' && (
              <article className="nl-card nl-mail">
                <header className="nl-mail-head">
                  <span className="nl-label">
                    De : TrendPulse · Édition {nomNiche(niche)} ·{' '}
                    {new Date(t.api.maj_le).toLocaleDateString('fr-FR')}
                  </span>
                  <h1>{objet}</h1>
                  <p className="nl-muted">
                    {config.prenom ? `Bonjour ${config.prenom}, ` : ''}
                    {preview}
                  </p>
                </header>

                <section className="nl-section">
                  <h2>
                    <span>01</span> La tendance et ses scores
                  </h2>
                  <p className="nl-tendance">
                    <strong>{t.name}</strong>
                    {t.api.profil_aromatique.length > 0 && (
                      <span>{t.api.profil_aromatique.join(' · ')}</span>
                    )}
                  </p>
                  <div className="nl-tuiles">
                    {tuiles.map((x) => (
                      <div key={x.nom} className="nl-tuile">
                        <small>{x.nom}</small>
                        <strong>{x.val ?? '—'}</strong>
                        <div className="nl-jauge">
                          <i style={{ width: `${x.val ?? 0}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="nl-note">
                    {pastilleSimulee || rdv?.exemple ? 'Scores simulés, ' : ''}
                    indices sur 100.
                  </p>
                </section>

                <section className="nl-section">
                  <h2>
                    <span>02</span> Est-il encore temps ?
                  </h2>
                  <Fenetre t={t} cycleClient={rdv?.cycle ?? null} />
                </section>

                <section className="nl-section">
                  <h2>
                    <span>03</span> Votre prochain rendez-vous
                  </h2>
                  {rdv && <CarteRdv rdv={rdv} t={t} onPitch={preparerPitch} />}
                </section>

                <section className="nl-section">
                  <h2>
                    <span>04</span> L’inspiration inattendue
                  </h2>
                  {inspiration ? (
                    <p className="nl-inspi">
                      <strong>{inspiration.name}</strong> monte en{' '}
                      {inspiration.api.secteurs.map(nomNiche).join(' / ')}
                      {inspiration.api.profil_aromatique.length
                        ? ` (${inspiration.api.profil_aromatique.slice(0, 3).join(', ')})`
                        : ''}
                      . Piste à transposer en {nomNiche(niche)} : associer ce
                      profil à {t.name} pour une édition limitée.
                    </p>
                  ) : (
                    <p className="nl-muted">
                      Pas encore de tendance hors {nomNiche(niche)} à croiser.
                    </p>
                  )}
                </section>
              </article>
            )}

            {etape === 'rdv' && rdv && (
              <section className="nl-card nl-mail">
                <header className="nl-mail-head">
                  <span className="nl-label">
                    Édition {nomNiche(niche)} · {t.name}
                  </span>
                  <h1>Rendez-vous à prendre</h1>
                </header>
                <CarteRdv rdv={rdv} t={t} onPitch={preparerPitch} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function CarteRdv({
  rdv,
  t,
  onPitch,
}: {
  rdv: Rdv;
  t: Tendance;
  onPitch: () => void;
}) {
  const verdict = t.api.fenetre_tir?.verdict;
  return (
    <div className="nl-rdv">
      <div className="nl-rdv-client">
        <small>Client à appeler{rdv.exemple ? ' · données démo' : ''}</small>
        <strong>{rdv.nom}</strong>
        <span>{rdv.positionnement}</span>
        <span>
          Marchés {rdv.marches}
          {rdv.cycle ? ` · cycle ${rdv.cycle} mois` : ''}
        </span>
        <b>
          Fit {rdv.fit ?? '—'}/100 · {rdv.niveau}
        </b>
      </div>
      <div className="nl-rdv-pourquoi">
        <p className="nl-label">Pourquoi ce match</p>
        <ul>
          {rdv.raisons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="nl-label">Action proposée</p>
        <p>
          {verdict === 'no_go'
            ? `Partager la veille ${t.name} avec ${rdv.nom} sans pousser de brief pour l’instant.`
            : `Appeler ${rdv.nom} ${verdict === 'urgence' ? 'cette semaine' : 'ce mois-ci'} et proposer un brief ${t.name}${rdv.cycle ? ` calé sur leur cycle de ${rdv.cycle} mois` : ''}.`}
        </p>
        <button className="nl-btn" onClick={onPitch}>
          Préparer le pitch <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
