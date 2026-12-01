import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import { ChipLive, Logo } from '../composants';
import {
  CLIENTS,
  CONTINENTS,
  NOMS_PAYS,
  RYTHMES,
  SECTEURS,
  type Client,
  type Rythme,
  type Secteur,
} from '../donnees/base';
import { Lien, naviguer, useBody, useFeuilles } from '../lib/router';
import {
  client,
  config,
  connecte,
  connecter,
  deconnecter,
  enregistrerConfig,
  type Config,
} from '../lib/tp';
import da from '../styles/da.css?inline';

const DOMAINES: Record<Secteur, string> = {
  food: 'Boissons, confiserie, produits laitiers, snacking',
  fragrance: 'Parfum fin, soins parfumés',
  beauty: 'Soin du visage, soin du corps',
};
const ETAPES = ['Vous', 'Domaine et marchés', 'Portefeuille', 'Rythme'];
const VIDE: Config = {
  prenom: '',
  fonction: 'Commercial',
  domaines: [],
  continents: [],
  marches: [],
  clients: [],
  importes: [],
  rythme: 'quinzaine',
};

const Coche = () => (
  <span className="coche">
    <svg
      width="10"
      height="10"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  </span>
);

function Carte(p: {
  type: 'radio' | 'checkbox';
  name: string;
  valeur: string;
  nom: string;
  desc?: string;
  coche: boolean;
  onChange: () => void;
  extra?: ReactNode;
}) {
  return (
    <label className="carte-choix">
      <input
        type={p.type}
        name={p.name}
        value={p.valeur}
        checked={p.coche}
        onChange={p.onChange}
      />
      <Coche />
      {p.extra}
      <span className="nom">{p.nom}</span>
      {p.desc && <span className="desc">{p.desc}</span>}
    </label>
  );
}

function Puce(p: {
  name: string;
  valeur: string;
  texte: string;
  coche: boolean;
  onChange: () => void;
}) {
  return (
    <label className="puce">
      <input
        type="checkbox"
        name={p.name}
        value={p.valeur}
        checked={p.coche}
        onChange={p.onChange}
      />
      <span>{p.texte}</span>
    </label>
  );
}

const basculer = <T,>(liste: T[], v: T) =>
  liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v];

// Les pays suivis : ceux choisis, sinon tous les pays des continents choisis.
function paysSuivis(e: Config) {
  return e.continents.flatMap((k) => {
    const ici = e.marches.filter((p) => p in CONTINENTS[k].pays);
    return ici.length ? ici : Object.keys(CONTINENTS[k].pays);
  });
}
// Le portefeuille proposé : clients du CRM du bon domaine, actifs sur au moins un pays suivi.
function propositions(e: Config) {
  const pays = paysSuivis(e);
  return CLIENTS.filter(
    (c) =>
      c.secteur &&
      e.domaines.includes(c.secteur) &&
      c.marches.some((m) => pays.includes(m)),
  ).map((c) => c.id);
}

// ---------- Import d'un fichier CSV ou Markdown, lu dans le navigateur ----------
function secteurDe(txt: string | undefined): Secteur | '' {
  const t = (txt || '').toLowerCase();
  if (/parf|fragr/.test(t)) return 'fragrance';
  if (/food|bev|alim|boisson|th[ée]|confis|laiti/.test(t)) return 'food';
  if (/beaut|cosm|soin/.test(t)) return 'beauty';
  return '';
}
const normal = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function paysDe(txt: string | undefined) {
  return (txt || '')
    .split(/[,;/]|\s+et\s+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      if (/^[A-Za-z]{2}$/.test(x)) return x.toUpperCase();
      const trouve = Object.entries(NOMS_PAYS).find(
        ([, nom]) => normal(nom) === normal(x),
      );
      return trouve ? trouve[0] : x;
    });
}
function lireFichier(texte: string): Client[] {
  const lignes = texte
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lignes.length) return [];
  let tableau: string[][];
  if (lignes.some((l) => l.startsWith('|'))) {
    tableau = lignes
      .filter((l) => l.startsWith('|') && !/^\|[\s:|-]+\|?$/.test(l))
      .map((l) =>
        l
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim()),
      );
  } else if (lignes.some((l) => /^[-*]\s+/.test(l))) {
    tableau = lignes
      .filter((l) => /^[-*]\s+/.test(l))
      .map((l) =>
        l
          .replace(/^[-*]\s+/, '')
          .split(/\s+[—–]\s+|\s+-\s+|\s*;\s*/)
          .map((c) => c.trim()),
      );
  } else {
    const sep =
      (lignes[0].match(/;/g) || []).length >=
      (lignes[0].match(/,/g) || []).length
        ? ';'
        : ',';
    tableau = lignes.map((l) =>
      l.split(sep).map((c) => c.trim().replace(/^"|"$/g, '')),
    );
  }
  const tete = tableau[0].map(normal);
  const col = (noms: string[]) =>
    tete.findIndex((h) => noms.some((n) => h.includes(n)));
  let iNom = col(['nom', 'client', 'name']);
  let iType = col(['type', 'categorie', 'activite']);
  let iSect = col(['secteur', 'domaine', 'sector']);
  let iPays = col(['pays', 'marche', 'country']);
  let donnees = tableau;
  if (iNom >= 0) donnees = tableau.slice(1);
  else {
    iNom = 0;
    iType = 1;
    iSect = 2;
    iPays = 3;
  }
  return donnees
    .slice(0, 200)
    .map((r, k) => ({
      id: `IMP${k + 1}`,
      nom: (r[iNom] || '').slice(0, 80),
      type: (r[iType] || '').slice(0, 80),
      secteur: secteurDe(r[iSect]),
      marches: paysDe(r[iPays]),
      importe: true,
    }))
    .filter((c) => c.nom);
}

type Import =
  | { ok: true; n: number; fichier: string }
  | { ok: false; texte: string }
  | null;

export default function Configuration() {
  useFeuilles([da]);
  useBody('', 'Configurer ma veille · TrendPulse (maquette de test)');

  const [etat, setEtat] = useState<Config>(() => ({
    ...VIDE,
    ...(config() ?? {}),
  }));
  const [vue, setVue] = useState<'etapes' | 'resume'>(() =>
    config() ? 'resume' : 'etapes',
  );
  const [courante, setCourante] = useState(0);
  const [filtre, setFiltre] = useState('');
  const [propose, setPropose] = useState(false);
  const [messageImport, setMessageImport] = useState<Import>(null);
  const [errDomaine, setErrDomaine] = useState(false);
  const [errContinent, setErrContinent] = useState(false);
  const [sansPortefeuille, setSansPortefeuille] = useState(false);
  const [autresOuverts, setAutresOuverts] = useState(false);
  const prenomRef = useRef<HTMLInputElement>(null);
  const rechercheRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  // Configuration déjà faite mais session fermée : on passe d'abord par la connexion.
  useEffect(() => {
    if (config() && !connecte())
      naviguer('/connexion?suite=/configuration', true);
  }, []);

  useEffect(() => {
    if (vue === 'etapes' && courante === 0)
      prenomRef.current?.focus({ preventScroll: true });
  }, [vue, courante]);

  const maj = (p: Partial<Config>) => setEtat((e) => ({ ...e, ...p }));

  function allerA(n: number, dejaPropose = propose) {
    // En arrivant au portefeuille, on coche d'office la proposition (une seule fois).
    if (n === 2 && !dejaPropose) {
      setEtat((e) => ({
        ...e,
        clients: [...new Set([...e.clients, ...propositions(e)])],
      }));
      setPropose(true);
    } else setPropose(dejaPropose);
    setSansPortefeuille(false);
    setCourante(n);
  }

  function suivant(forcer = false) {
    let dejaPropose = propose;
    if (courante === 1) {
      setErrDomaine(!etat.domaines.length);
      setErrContinent(!etat.continents.length);
      if (!etat.domaines.length || !etat.continents.length) return;
      dejaPropose = false; // domaine ou marchés ont pu changer : nouvelle proposition
    }
    if (courante === 2 && !etat.clients.length && !forcer) {
      setSansPortefeuille(true);
      requestAnimationFrame(() =>
        bannerRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        }),
      );
      return;
    }
    if (courante < ETAPES.length - 1) {
      allerA(courante + 1, dejaPropose);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const final = { ...etat, prenom: etat.prenom.trim() };
    enregistrerConfig(final);
    connecter();
    setEtat(final);
    setVue('resume');
    window.scrollTo({ top: 0 });
  }

  function importer(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 500000) {
      setMessageImport({
        ok: false,
        texte: 'Fichier trop lourd pour la démo (500 Ko au plus).',
      });
      return;
    }
    f.text().then((texte) => {
      const lus = lireFichier(texte);
      setEtat((x) => ({
        ...x,
        importes: lus,
        clients: [
          ...new Set([
            ...x.clients.filter((id) => !id.startsWith('IMP')),
            ...lus.map((c) => c.id),
          ]),
        ],
      }));
      setMessageImport(
        lus.length
          ? { ok: true, n: lus.length, fichier: f.name }
          : {
              ok: false,
              texte:
                'Aucun client lisible dans ce fichier. Vérifiez les colonnes : nom, type, secteur, pays.',
            },
      );
    });
  }

  const fond = `aura aura-${etat.domaines.length === 1 ? etat.domaines[0] : 'pulse'} onb-fond`;

  // ---------- Étapes ----------
  const ligneClient = (c: Client, importe = false) => (
    <label className="client" key={c.id}>
      <input
        type="checkbox"
        name="client"
        value={c.id}
        checked={etat.clients.includes(c.id)}
        onChange={() => {
          maj({ clients: basculer(etat.clients, c.id) });
          setSansPortefeuille(false);
        }}
      />
      <span>
        <span className="nom">{c.nom}</span>
        <br />
        <span className="type">
          {c.type || 'Type non renseigné'}
          {c.marches && c.marches.length
            ? ' · ' + c.marches.map((m) => NOMS_PAYS[m] || m).join(', ')
            : ''}
        </span>
      </span>
      <span className={`tag ${importe ? 'importe' : 'outline'}`}>
        {importe ? 'Importé' : c.secteur ? SECTEURS[c.secteur] : '—'}
      </span>
    </label>
  );

  function vueVous() {
    return (
      <div className="etape">
        <div className="etape-tete">
          <span className="kicker">Bienvenue</span>
          <h1 className="display">
            Votre veille, réglée une fois pour toutes.
          </h1>
          <p className="lead">
            TrendPulse repère les tendances durables de votre domaine, les
            rapproche de vos clients et vous dit s'il reste le temps de
            développer. Il nous faut quatre informations.
          </p>
        </div>
        <div className="champ">
          <label htmlFor="prenom">Votre prénom</label>
          <input
            ref={prenomRef}
            className="saisie"
            id="prenom"
            type="text"
            autoComplete="given-name"
            value={etat.prenom}
            onChange={(e) => maj({ prenom: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                suivant();
              }
            }}
          />
        </div>
        <div className="champ">
          <span className="titre" id="t-fonction">
            Votre fonction
          </span>
          <div
            className="choix-cartes deux"
            role="radiogroup"
            aria-labelledby="t-fonction"
          >
            {[
              ['Commercial', 'Vous suivez un portefeuille de clients.'],
              [
                'Manager commercial',
                'Vous encadrez une équipe de commerciaux.',
              ],
            ].map(([f, desc]) => (
              <Carte
                key={f}
                type="radio"
                name="fonction"
                valeur={f}
                nom={f}
                desc={desc}
                coche={etat.fonction === f}
                onChange={() => maj({ fonction: f })}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  function vueDomaine() {
    return (
      <div className="etape">
        <div className="etape-tete">
          <span className="kicker">Étape 2 · Domaine et marchés</span>
          <h2 className="h2">Sur quoi travaillez-vous ?</h2>
        </div>
        <div className="champ">
          <span className="titre">Votre domaine</span>
          <div
            className="choix-cartes trois"
            role="group"
            aria-label="Domaines"
          >
            {(Object.entries(SECTEURS) as [Secteur, string][]).map(([k, v]) => (
              <Carte
                key={k}
                type="checkbox"
                name="domaine"
                valeur={k}
                nom={v}
                desc={DOMAINES[k]}
                coche={etat.domaines.includes(k)}
                onChange={() => {
                  maj({ domaines: basculer(etat.domaines, k) });
                  setErrDomaine(false);
                }}
                extra={
                  <span
                    className={`aura aura-${k} pastille-aura`}
                    aria-hidden="true"
                  />
                }
              />
            ))}
          </div>
          <p className="erreur" id="err-domaine" hidden={!errDomaine}>
            Choisissez au moins un domaine.
          </p>
        </div>
        <div className="champ">
          <span className="titre">Vos continents</span>
          <div className="puces" role="group" aria-label="Continents">
            {Object.entries(CONTINENTS).map(([k, c]) => (
              <Puce
                key={k}
                name="continent"
                valeur={k}
                texte={c.nom}
                coche={etat.continents.includes(k)}
                onChange={() => {
                  const continents = basculer(etat.continents, k);
                  maj({
                    continents,
                    marches: etat.marches.filter((p) =>
                      continents.some((x) => p in CONTINENTS[x].pays),
                    ),
                  });
                  setErrDomaine(false);
                  setErrContinent(false);
                }}
              />
            ))}
          </div>
          <p className="erreur" id="err-continent" hidden={!errContinent}>
            Choisissez au moins un continent.
          </p>
        </div>
        {etat.continents.length > 0 && (
          <div className="champ">
            <span className="titre">
              Vos pays{' '}
              <span className="aide" style={{ fontWeight: 400 }}>
                · facultatif
              </span>
            </span>
            {etat.continents.map((k) => {
              const c = CONTINENTS[k];
              return (
                <div className="groupe-pays" key={k}>
                  <div className="titre-groupe">
                    <span>{c.nom}</span>
                    <span className="aide">
                      Sans pays choisi, tout le continent est suivi.
                    </span>
                  </div>
                  <div
                    className="puces"
                    role="group"
                    aria-label={`Pays, ${c.nom}`}
                  >
                    {Object.entries(c.pays).map(([code, nom]) => (
                      <Puce
                        key={code}
                        name="pays"
                        valeur={code}
                        texte={nom}
                        coche={etat.marches.includes(code)}
                        onChange={() =>
                          maj({ marches: basculer(etat.marches, code) })
                        }
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function vuePortefeuille() {
    const props = propositions(etat);
    const libDom = etat.domaines.map((d) => SECTEURS[d]).join(' et ');
    const libPays = etat.continents
      .map((k) => {
        const ici = etat.marches.filter((p) => p in CONTINENTS[k].pays);
        return ici.length
          ? ici.map((p) => NOMS_PAYS[p]).join(', ')
          : CONTINENTS[k].nom;
      })
      .join(', ');
    const autres = CLIENTS.filter((c) => !props.includes(c.id)).filter(
      (c) =>
        !filtre ||
        `${c.nom} ${c.type} ${c.secteur ? SECTEURS[c.secteur] : ''}`
          .toLowerCase()
          .includes(filtre.toLowerCase()),
    );
    return (
      <div className="etape">
        <div className="etape-tete">
          <span className="kicker">Étape 3 · Portefeuille</span>
          <h2 className="h2">Votre portefeuille</h2>
          <p className="lead">
            Chaque newsletter met en avant l'opportunité la plus forte pour l'un
            de vos clients.
          </p>
        </div>

        <div className="bloc">
          <div className="tete-bloc">
            <span className="kicker">Proposé pour vous</span>
            <span className="small muted">
              {libDom} · {libPays}
            </span>
          </div>
          {props.length ? (
            <div className="clients">
              {props.map((id) => ligneClient(client(id)))}
            </div>
          ) : (
            <p className="aide">
              Aucun client du CRM (simulé) ne correspond à ce domaine et à ces
              marchés. Importez votre fichier ou choisissez dans la liste
              ci-dessous.
            </p>
          )}
        </div>

        <div className="bloc">
          <div className="tete-bloc">
            <span className="kicker">Importer votre portefeuille</span>
            <a
              className="lien-fleche small"
              href="/exemple-portefeuille.csv"
              download
            >
              Télécharger un exemple
            </a>
          </div>
          <label className="import">
            <input
              type="file"
              id="fichier"
              accept=".csv,.md,.markdown,.txt,text/csv,text/markdown"
              onChange={importer}
            />
            <span className="btn sm ghost" aria-hidden="true">
              Choisir un fichier
            </span>
            <span className="small muted">
              CSV ou Markdown, avec les colonnes nom, type, secteur, pays. Le
              fichier reste dans votre navigateur.
            </span>
          </label>
          <div id="retour-import" aria-live="polite">
            {messageImport?.ok === true && (
              <div className="retour-ok">
                <b>
                  {messageImport.n} client{messageImport.n > 1 ? 's' : ''}{' '}
                  importé{messageImport.n > 1 ? 's' : ''} depuis{' '}
                  {messageImport.fichier}.
                </b>
                <span>
                  Ils sont ajoutés à votre portefeuille. Dans la démo, leur
                  rapprochement avec les tendances reste simulé.
                </span>
              </div>
            )}
            {messageImport?.ok === false && (
              <p className="erreur">{messageImport.texte}</p>
            )}
          </div>
          {etat.importes.length > 0 && (
            <div className="clients">
              {etat.importes.map((c) => ligneClient(c, true))}
            </div>
          )}
        </div>

        <details
          className="autres bloc"
          open={autresOuverts}
          onToggle={(e) =>
            setAutresOuverts((e.target as HTMLDetailsElement).open)
          }
        >
          <summary>Autres clients du CRM ({autres.length})</summary>
          <input
            ref={rechercheRef}
            className="saisie"
            id="recherche"
            type="search"
            placeholder="Rechercher un client"
            aria-label="Rechercher un client"
            value={filtre}
            onChange={(e) => setFiltre(e.target.value)}
            style={{ maxWidth: 'none', marginBottom: 8 }}
          />
          <div className="clients" id="liste-autres">
            {autres.length ? (
              autres.map((c) => ligneClient(c))
            ) : (
              <p className="aide">Aucun client.</p>
            )}
          </div>
        </details>

        <div
          className="banner attention"
          id="sans-portefeuille"
          hidden={!sansPortefeuille}
          ref={bannerRef}
        >
          <div>
            <b>Vous n'avez choisi aucun client.</b> Sans portefeuille, votre
            newsletter ne contiendra que les tendances, sans opportunité client.
            <div className="actions">
              <button
                className="btn sm ghost"
                type="button"
                id="ajouter"
                onClick={() => {
                  setSansPortefeuille(false);
                  setAutresOuverts(true);
                  requestAnimationFrame(() => rechercheRef.current?.focus());
                }}
              >
                Ajouter des clients
              </button>
              <button
                className="btn sm"
                type="button"
                id="sans-clients"
                onClick={() => suivant(true)}
              >
                Continuer sans portefeuille
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function vueRythme() {
    const r = RYTHMES;
    const options: [Rythme, string, string][] = [
      ['hebdo', 'Chaque semaine', `Prochaine : ${r.hebdo.prochaine}`],
      [
        'quinzaine',
        'Toutes les deux semaines',
        `Recommandé · prochaine : ${r.quinzaine.prochaine}`,
      ],
      ['mois', 'Chaque mois', `Prochaine : ${r.mois.prochaine}`],
    ];
    return (
      <div className="etape">
        <div className="etape-tete">
          <span className="kicker">Étape 4 · Rythme</span>
          <h2 className="h2">À quel rythme voulez-vous la recevoir ?</h2>
          <p className="lead">
            Une tendance met des mois à arriver sur votre marché : un rythme
            régulier suffit pour ne rien manquer.
          </p>
        </div>
        <div
          className="choix-cartes trois"
          role="radiogroup"
          aria-label="Rythme"
        >
          {options.map(([v, nom, desc]) => (
            <Carte
              key={v}
              type="radio"
              name="rythme"
              valeur={v}
              nom={nom}
              desc={desc}
              coche={etat.rythme === v}
              onChange={() => maj({ rythme: v })}
            />
          ))}
        </div>
        <p className="aide">
          Votre première newsletter arrive dès aujourd'hui. Vous pourrez changer
          de rythme à tout moment.
        </p>
      </div>
    );
  }

  const VUES = [vueVous, vueDomaine, vuePortefeuille, vueRythme];

  // ---------- Résumé ----------
  function resume() {
    const c = etat;
    const r = RYTHMES[c.rythme];
    const continents = c.continents.map((k) => {
      const ici = c.marches.filter((p) => p in CONTINENTS[k].pays);
      return `${CONTINENTS[k].nom}${ici.length ? ` (${ici.map((p) => NOMS_PAYS[p]).join(', ')})` : ''}`;
    });
    const importes = c.importes.filter((x) => c.clients.includes(x.id)).length;
    const lignes: [string, string][] = [
      ['Vous', [c.prenom, c.fonction].filter(Boolean).join(' · ')],
      ['Domaine', c.domaines.map((d) => SECTEURS[d]).join(', ')],
      ['Marchés', continents.join(' · ') || 'Tous les marchés'],
      [
        'Portefeuille',
        c.clients.length
          ? `${c.clients.length} client${c.clients.length > 1 ? 's' : ''}${importes ? `, dont ${importes} importé${importes > 1 ? 's' : ''}` : ''} : ${c.clients.map((id) => client(id).nom).join(', ')}`
          : 'Aucun client',
      ],
      ['Rythme', r.label],
    ];
    return (
      <section id="vue-resume" className="etape">
        <div className="etape-tete">
          <span className="kicker">Configuration terminée</span>
          <h1 className="display" id="resume-titre">
            {c.prenom
              ? `Votre veille est prête, ${c.prenom}.`
              : 'Votre veille est prête.'}
          </h1>
          <p className="lead" id="resume-prochaine">
            Votre première newsletter arrive aujourd'hui, mardi 1er décembre.
            Ensuite : {r.label.toLowerCase()}, la prochaine le {r.prochaine}.
          </p>
        </div>
        <div className="card pad">
          <div className="resume" id="resume">
            {lignes.map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <span>{v}</span>
              </div>
            ))}
          </div>
        </div>
        <div
          className="banner attention"
          id="resume-sans-portefeuille"
          hidden={c.clients.length > 0}
        >
          <div>
            <b>Pas de portefeuille.</b> Votre newsletter ne contiendra que les
            tendances, sans opportunité client.
          </div>
        </div>
        <div className="onb-pied">
          <button
            className="btn ghost"
            type="button"
            id="modifier"
            onClick={() => {
              setVue('etapes');
              setCourante(0);
              setPropose(true);
            }}
          >
            Modifier
          </button>
          <Lien className="btn ghost" href="/">
            Retour à l'accueil
          </Lien>
          <span className="espace" />
          <button
            className="btn"
            type="button"
            id="recevoir"
            onClick={() => {
              deconnecter();
              naviguer('/newsletter');
            }}
          >
            Ouvrir ma première newsletter
          </button>
        </div>
        <p className="small muted">
          Pour le test : ce bouton simule l'arrivée de l'email. Vous serez
          déconnecté, comme si vous l'ouvriez plus tard depuis votre messagerie.
        </p>
      </section>
    );
  }

  return (
    <>
      <div className={fond} id="fond" aria-hidden="true" />
      <div className="onb seule">
        <div className="onb-gauche">
          <header className="onb-haut">
            <Lien
              className="marque"
              href="/"
              style={{ textDecoration: 'none' }}
            >
              <span id="logo">
                <Logo taille={36} />
              </span>
              TrendPulse
            </Lien>
            <ChipLive />
          </header>

          <main className="onb-corps">
            {vue === 'etapes' ? (
              <section id="vue-etapes">
                <ol
                  className="etapes"
                  id="etapes"
                  aria-label="Étapes de la configuration"
                >
                  {ETAPES.map((nom, i) => {
                    const classe =
                      i < courante ? 'faite' : i === courante ? 'active' : '';
                    const contenu = (
                      <>
                        <span className="trait">
                          <i />
                        </span>
                        <span className="kicker">
                          {i + 1}
                          <span className="nom-etape"> · {nom}</span>
                        </span>
                      </>
                    );
                    return (
                      <li
                        key={nom}
                        className={classe}
                        aria-current={i === courante ? 'step' : undefined}
                      >
                        {i < courante ? (
                          <button
                            type="button"
                            aria-label={`Revenir à l'étape ${i + 1}, ${nom}`}
                            onClick={() => allerA(i)}
                          >
                            {contenu}
                          </button>
                        ) : (
                          contenu
                        )}
                      </li>
                    );
                  })}
                </ol>
                <div id="etape" key={courante}>
                  {VUES[courante]()}
                </div>
                <div className="onb-pied">
                  <button
                    className="btn ghost"
                    type="button"
                    id="retour"
                    hidden={courante === 0}
                    onClick={() => allerA(Math.max(0, courante - 1))}
                  >
                    Retour
                  </button>
                  <span className="espace" />
                  <span className="small muted num" id="compteur">
                    Étape {courante + 1} sur {ETAPES.length}
                  </span>
                  <button
                    className="btn"
                    type="button"
                    id="suivant"
                    onClick={() => suivant()}
                  >
                    {courante === ETAPES.length - 1 ? 'Terminer' : 'Continuer'}
                  </button>
                </div>
              </section>
            ) : (
              resume()
            )}
          </main>
        </div>
      </div>
    </>
  );
}
