import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Aide,
  BadgeConfiance,
  Coque,
  Courbe,
  ICONES,
  Pastille,
  PiedMaquette,
} from '../composants';
import {
  CLIENTS,
  NOMS_PAYS,
  photo,
  SECTEURS,
  TENDANCES,
  V3,
  type Client,
  type Match,
} from '../donnees/base';
import { dans, type Marche } from '../lib/marches';
import { Lien, useBody, useFeuilles } from '../lib/router';
import {
  aujourdhui,
  client,
  clientsImportes,
  cycle,
  config,
  ecrireRendezVous,
  fenetre,
  fmtDate,
  fmtMarge,
  rendezVous,
  signe,
  toutes,
  useTP,
} from '../lib/tp';
import { modeReelActif, seuilConfiance } from '../lib/modeReel';
import da from '../styles/da.css?inline';
import fiche from '../styles/fiche.css?inline';
import MarchesTemps from './MarchesTemps';

type Zone =
  | { etat: 'form' }
  | { etat: 'ok'; prevu: string | null }
  | { etat: 'deja'; declare: string };

// Compatibilité client × tendance, d'après les seuils du moteur de la v3 :
// compatible si Opportunity ≥ 70 et Client Fit ≥ 65, à étudier si ≥ 55 et ≥ 50.
function niveau(opp: number, fit: number) {
  if (opp >= 70 && fit >= 65)
    return { cle: 'forte', label: 'Compatible', n: 3 };
  if (opp >= 55 && fit >= 50)
    return { cle: 'moyenne', label: 'À étudier', n: 2 };
  return { cle: 'faible', label: 'Peu compatible', n: 1 };
}
function Jauge({ opp, fit }: { opp: number; fit: number }) {
  const n = niveau(opp, fit);
  return (
    <span
      className={`tb-compat c-${n.cle}`}
      title={`Opportunity ${opp}, Client Fit ${fit}`}
    >
      <span className="barres" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <i key={i} className={i <= n.n ? 'plein' : undefined} />
        ))}
      </span>
      {n.label}
    </span>
  );
}

export default function Tendance({ id }: { id: string | null }) {
  useTP();
  useFeuilles([da, fiche]);
  const t = (id && TENDANCES[id]) || TENDANCES.osmanthus || toutes()[0];
  const v3 = V3.tendances[t.id];
  useBody('', `${t.nom} · TrendPulse (maquette de test)`);
  const [zones, setZones] = useState<Record<string, Zone>>({});
  const [marche, setMarche] = useState<Marche>();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [cherche, setCherche] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [tous, setTous] = useState(false);
  const ailleurs = t.rubrique === 'ailleurs';
  const c = config();
  const f = fenetre(t);
  const cle = t.rubrique === 'proposer' ? f.verdict : t.rubrique;

  // ---------- Hero ----------
  const hero = (
    <>
      <Lien className="retour" href="/tableau">
        {ICONES.back} Tableau de bord
      </Lien>
      <section className="hero">
        <div style={{ display: 'grid', gap: 14 }}>
          <span className="kicker">
            {SECTEURS[t.secteur]} · {t.origine} → {t.cible} · {t.stade}
          </span>
          <h1 className="display">{t.nom}</h1>
          <p className="lead">{t.phrase}</p>
          <div className="row gap8" style={{ flexWrap: 'wrap' }}>
            <Pastille cle={cle} lg />
            <span className="tag outline">{SECTEURS[t.secteur]}</span>
            {t.notes && <span className="tag">Notes : {t.notes}</span>}
            {modeReelActif() && <BadgeConfiance t={t} />}
          </div>
        </div>
        <div className={`aura aura-${t.secteur} fiche-visuel`}>
          <div className="photo">
            <img src={photo(t)} alt="" style={{ objectPosition: t.pos }} />
            <span className="photo-legende">Photo d'illustration</span>
          </div>
        </div>
      </section>
    </>
  );

  // ---------- Est-ce plus qu'un buzz ? ----------
  const buzz = (
    <section>
      <div className="section-head">
        <h2 className="h2">Est-ce plus qu'un buzz ?</h2>
      </div>
      <div className="grille-2">
        <div className="card pad" style={{ display: 'grid', gap: 16 }}>
          <div
            className="row"
            style={{
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <span className="kicker">Signal hebdomadaire, 3 ans</span>
            <span className="legende-courbe">
              <span>
                <i />
                {t.nom}
              </span>
              <span>
                <i className="buzz" />
                Profil type d'un buzz
              </span>
            </span>
          </div>
          <Courbe id={t.id} nom={t.nom} />
          <p className="small" style={{ color: 'var(--ink-2)' }}>
            Croissance sur un an, mêmes semaines d'une année sur l'autre :{' '}
            <b className="num">
              {v3.croissance > 0 ? '+' : ''}
              {v3.croissance} %
            </b>
            .{' '}
            {v3.tds.score >= 60
              ? "La courbe monte sans retomber, à l'inverse d'un buzz."
              : 'Les preuves restent à consolider.'}
          </p>
          <div style={{ display: 'grid', gap: 10 }}>
            <span className="kicker">Sources récentes</span>
            <ul className="sources">
              {t.sources.map((s) => (
                <li key={s.texte}>
                  {s.texte}
                  <span>
                    {s.type} · {s.marche} · {s.date}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="card pad" style={{ display: 'grid', gap: 14 }}>
          <div
            className="row"
            style={{
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 12,
            }}
          >
            <div className="stack" style={{ gap: 6 }}>
              <span className="score-big num">
                {v3.tds.score}
                <small>/100</small>
              </span>
              <span className="kicker">
                Trend Durability Score{' '}
                <Aide
                  tip="Moyenne pondérée de cinq critères, ramenée sur 100, moins une pénalité si la courbe a fait un pic suivi d'une retombée."
                  label="Calcul du score"
                />
              </span>
            </div>
            <span className="tag">{v3.tds.lecture}</span>
          </div>
          <div>
            {v3.tds.criteres.map((cr) => {
              const w = cr.penalite ? (Math.abs(cr.note) / 15) * 100 : cr.note;
              return (
                <div className="crit" key={cr.nom}>
                  <div className="row gap8">
                    <span style={{ fontWeight: 500 }}>{cr.nom}</span>
                    <span className="tag" style={{ height: 22 }}>
                      {cr.poids}
                    </span>
                  </div>
                  <div className="val num">{cr.note}</div>
                  <div className={`bar ${cr.penalite ? 'neg' : ''}`}>
                    <i
                      style={{
                        width: `${Math.max(cr.penalite && cr.note === 0 ? 0 : 2, w)}%`,
                      }}
                    />
                  </div>
                  <div className="src">Source · {cr.source}</div>
                </div>
              );
            })}
          </div>
          {t.confiance.score >= seuilConfiance() ? (
            <div className="banner">
              <span>{ICONES.info}</span>
              <div>
                <b>Confiance dans les données : {t.confiance.score} sur 100.</b>{' '}
                {t.confiance.details.join(' · ')}
              </div>
            </div>
          ) : (
            <div className="insuff">
              <span style={{ flex: 'none', marginTop: 1 }}>{ICONES.info}</span>
              <span>
                <b>
                  Preuves insuffisantes : confiance de {t.confiance.score} sur
                  100, pour un seuil de {seuilConfiance()}.
                </b>{' '}
                {t.confiance.details.join(' · ')}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );

  // ---------- Pour quels clients ? ----------
  function declarer(e: FormEvent<HTMLFormElement>, idClient: string) {
    e.preventDefault();
    const liste = rendezVous();
    const deja = liste.find((r) => r.t === t.id && r.client === idClient);
    if (deja) {
      setZones((z) => ({
        ...z,
        [idClient]: { etat: 'deja', declare: deja.declare },
      }));
      return;
    }
    const date = (
      e.currentTarget.elements.namedItem('date') as HTMLInputElement
    ).value;
    const prevu = date ? fmtDate(new Date(date + 'T12:00')) : null;
    setZones((z) => ({ ...z, [idClient]: { etat: 'ok', prevu } }));
    ecrireRendezVous([
      ...liste,
      {
        t: t.id,
        client: idClient,
        declare: aujourdhui(),
        prevu,
        prevuIso: date || null,
        marge: fmtMarge(f),
        verdict: f.verdict,
        cycle: f.cycle,
      },
    ]);
  }

  // ---------- Tableau des clients ----------
  const ids = c ? c.clients : ['E', 'G', 'H'];
  const rapprochement = (id: string) => t.matching.find((m) => m.client === id);
  const rang = (m?: Match) => (m ? niveau(m.opp, m.fit).n : 0);
  const lignes = ids
    .map((id) => ({ cl: client(id), m: rapprochement(id) }))
    .sort(
      (x, y) =>
        rang(y.m) - rang(x.m) ||
        (y.m?.opp ?? -1) - (x.m?.opp ?? -1) ||
        x.cl.nom.localeCompare(y.cl.nom, 'fr'),
    );
  const visibles = tous ? lignes : lignes.slice(0, 5);
  const horsPortefeuille = [...CLIENTS, ...clientsImportes()].filter(
    (cl) => !ids.includes(cl.id),
  );
  const trouves = q.trim()
    ? horsPortefeuille.filter((cl) =>
        `${cl.nom} ${cl.type}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .includes(
            q
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase()
              .trim(),
          ),
      )
    : [];
  const sousTitre = (cl: Client) =>
    `${cl.type || 'Client importé'}${cl.marches.length ? ` · ${cl.marches.map((p) => NOMS_PAYS[p] ?? p).join(', ')}` : ''}`;
  const ref = marche;
  const timing = !ref
    ? null
    : ref.origine
      ? `Déjà présente ${dans(ref.code)}, pays d'origine`
      : !ref.estimee
        ? `Arrivée non estimée ${dans(ref.code)}`
        : `Marge ${signe(ref.margeMin ?? 0)} à ${signe(ref.margeMax ?? 0)} mois ${dans(ref.code)}`;
  const tropTard = Boolean(ref?.estimee && ref.verdict === 'trop_tard');

  function zoneRdv(idClient: string, cl: Client) {
    const deja = rendezVous().find(
      (r) => r.t === t.id && r.client === idClient,
    );
    const zone = zones[idClient];
    return (
      <>
        <div className="cl-action">
          {tropTard ? (
            <span className="cl-etat">Trop tard : pas de rendez-vous</span>
          ) : (
            <button
              className="btn"
              type="button"
              data-rdv={idClient}
              onClick={() =>
                setZones((z) => ({ ...z, [idClient]: { etat: 'form' } }))
              }
            >
              Prendre rendez-vous
            </button>
          )}
          {deja && zone?.etat !== 'ok' && (
            <span className="small muted">
              Rendez-vous déjà déclaré le {deja.declare}
            </span>
          )}
        </div>
        <div className="zone-rdv" aria-live="polite">
          {zone?.etat === 'form' && (
            <FormRdv
              onSubmit={(e) => declarer(e, idClient)}
              onAnnuler={() =>
                setZones((z) => {
                  const reste = { ...z };
                  delete reste[idClient];
                  return reste;
                })
              }
            />
          )}
          {zone?.etat === 'ok' && (
            <div className="retour-ok">
              <b>
                Rendez-vous déclaré avec {cl.nom}
                {zone.prevu ? `, prévu le ${zone.prevu}` : ''}.
              </b>
              <span>
                Il est dans vos rendez-vous, avec de quoi le préparer.{' '}
                <Lien className="lien-fleche" href="/historique">
                  Voir mes rendez-vous
                </Lien>
              </span>
            </div>
          )}
          {zone?.etat === 'deja' && (
            <div className="retour-alerte">
              <b>
                Vous avez déjà déclaré un rendez-vous avec {cl.nom} sur cette
                tendance, le {zone.declare}.
              </b>
              <span>
                Il n'est compté qu'une fois.{' '}
                <Lien className="lien-fleche" href="/historique">
                  Voir mes rendez-vous
                </Lien>
              </span>
            </div>
          )}
        </div>
      </>
    );
  }

  function detailClient(cl: Client, m?: Match, avecEntete = false) {
    return (
      <>
        {avecEntete && (
          <div className="cl-res-tete">
            <div className="stack" style={{ gap: 3 }}>
              <span className="nom">{cl.nom}</span>
              <span className="small muted">
                {sousTitre(cl)}
                {!ids.includes(cl.id) ? ' · hors de votre portefeuille' : ''}
              </span>
            </div>
            {m && (
              <div className="cl-indics">
                <span className="cl-indic">
                  <span className="kicker">Compatibilité</span>
                  <Jauge opp={m.opp} fit={m.fit} />
                </span>
              </div>
            )}
          </div>
        )}
        {m ? (
          <>
            <div className="fc-bloc">
              <span className="kicker">Pourquoi</span>
              <ul className="raisons">
                {m.raisons.map((r) => (
                  <li key={r}>
                    {ICONES.check}
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
            {avecEntete && (
              <div className="cl-scores">
                <span>
                  <b className="num">{m.opp}</b>
                  <span className="kicker">Opportunity</span>
                </span>
                <span>
                  <b className="num">{m.fit}</b>
                  <span className="kicker">Client Fit</span>
                </span>
              </div>
            )}
          </>
        ) : (
          <div className="banner">
            <div>
              <b>Compatibilité non calculée.</b> Le modèle data ne connaît pas
              encore le profil de ce client (positionnement, cible, catégories)
              : il ne peut pas la calculer.
            </div>
          </div>
        )}
        {zoneRdv(cl.id, cl)}
      </>
    );
  }

  let note = null;
  if (t.rubrique === 'surveiller') {
    note = (
      <div className="insuff" style={{ maxWidth: 'none' }}>
        <span style={{ flex: 'none', marginTop: 1 }}>{ICONES.info}</span>
        <span>
          <b>
            Opportunité détectée — preuves insuffisantes avant contact client.
          </b>{' '}
          Elle n'est pas encore proposée à vos clients et reviendra dans votre
          newsletter si les preuves se renforcent. Vous pouvez tout de même
          tester sa compatibilité et la proposer à un client.
        </span>
      </div>
    );
  } else if (t.rubrique === 'ailleurs') {
    note = (
      <div className="banner">
        <span>{ICONES.info}</span>
        <div>
          <b>
            Une trouvaille hors de votre domaine ({SECTEURS[t.secteur]}), à
            prendre comme source d'inspiration :
          </b>{' '}
          {t.pourquoi.charAt(0).toLowerCase() + t.pourquoi.slice(1)} Vous pouvez
          tester la compatibilité de vos clients ci-dessous.
        </div>
      </div>
    );
  } else if (tropTard) {
    note = (
      <div className="banner attention">
        <div>
          <b>
            Avec un cycle de {cycle()} mois, il est trop tard{' '}
            {dans(ref?.code ?? 'FR')}.
          </b>{' '}
          Le cycle dépasse le délai estimé : pas de rendez-vous sur cette
          tendance. La compatibilité de vos clients reste consultable.
        </div>
      </div>
    );
  }
  const clientCherche = cherche
    ? [...CLIENTS, ...clientsImportes()].find((cl) => cl.id === cherche)
    : undefined;

  return (
    <Coque
      actif="tableau"
      idContenu="page"
      kicker={`Tendance · ${c ? c.domaines.map((d) => SECTEURS[d]).join(', ') : 'Fragrance'}`}
    >
      {hero}
      {buzz}
      <MarchesTemps t={t} onChoix={setMarche} />
      <section id="clients">
        <div className="section-head">
          <h2 className="h2">Pour quels clients ?</h2>
        </div>
        <div className="fc">
          {note}
          <div className="card tb-verre pad fc-carte">
            <div className="fc-tete">
              <div className="stack" style={{ gap: 4 }}>
                <h3 className="kicker">Vos clients les plus compatibles</h3>
                <span className="small muted">
                  Votre portefeuille, du plus compatible au moins compatible. Un
                  clic ouvre le détail.
                </span>
              </div>
              {ids.length > 0 && (
                <span className="small muted fc-compte">
                  {ids.length} client{ids.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
            {ids.length === 0 ? (
              <div className="banner attention">
                <div>
                  <b>Votre portefeuille est vide.</b> Ajoutez vos clients pour
                  les voir classés ici ; vous pouvez déjà tester un client
                  ci-dessous.{' '}
                  <Lien className="lien-fleche" href="/configuration">
                    Ajouter mes clients
                  </Lien>
                </div>
              </div>
            ) : (
              <div className="fc-liste">
                <div className="fc-colonnes" aria-hidden="true">
                  <span className="fc-entetes">
                    <span className="kicker">Client</span>
                    <span className="kicker">Compatibilité</span>
                    <span className="kicker">Opportunity</span>
                    <span className="kicker">Client Fit</span>
                  </span>
                </div>
                {visibles.map(({ cl, m }) => {
                  const o = ouvert === cl.id;
                  return (
                    <div key={cl.id}>
                      <div className={`fc-ligne${o ? ' ouvert' : ''}`}>
                        <button
                          type="button"
                          className="fc-ouvrir"
                          aria-expanded={o}
                          onClick={() => setOuvert(o ? null : cl.id)}
                        >
                          <span className="fc-client">
                            <span className="nom">{cl.nom}</span>
                            <span className="type">{sousTitre(cl)}</span>
                            {timing && !ailleurs && (
                              <span className="fc-timing">{timing}</span>
                            )}
                          </span>
                          <span className="fc-compat">
                            {m ? (
                              <Jauge opp={m.opp} fit={m.fit} />
                            ) : (
                              <span className="cl-etat">Non calculée</span>
                            )}
                          </span>
                          <b className="num" data-label="Opportunity">
                            {m ? m.opp : '—'}
                          </b>
                          <b className="num" data-label="Client Fit">
                            {m ? m.fit : '—'}
                          </b>
                        </button>
                        <span className="fc-etat">
                          {tropTard ? (
                            <span className="cl-etat">Trop tard</span>
                          ) : (
                            <button
                              className="btn ghost sm"
                              type="button"
                              onClick={() => {
                                setOuvert(cl.id);
                                setZones((z) => ({
                                  ...z,
                                  [cl.id]: { etat: 'form' },
                                }));
                              }}
                            >
                              Prendre rendez-vous
                            </button>
                          )}
                        </span>
                        <span className="fc-chevron" aria-hidden="true">
                          ▾
                        </span>
                      </div>
                      <div className="fc-detail" hidden={!o}>
                        {o && detailClient(cl, m)}
                      </div>
                    </div>
                  );
                })}
                {lignes.length > 5 && (
                  <button
                    type="button"
                    className="btn lien fc-plus"
                    onClick={() => setTous(!tous)}
                  >
                    {tous
                      ? 'Afficher moins'
                      : `Afficher les ${lignes.length - 5} autres`}
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="card tb-verre pad fc-carte">
            <div className="stack" style={{ gap: 4 }}>
              <h3 className="kicker">Tester un autre client</h3>
              <span className="small muted">
                Un client de votre CRM ou un client importé : TrendPulse calcule
                sa compatibilité avec cette tendance quand le modèle connaît son
                profil.
              </span>
            </div>
            <form
              className="fc-recherche"
              role="search"
              autoComplete="off"
              onSubmit={(e) => e.preventDefault()}
            >
              <div className="fc-combo">
                <span className="fc-champ">
                  <input
                    type="text"
                    name="q"
                    aria-label="Rechercher un client"
                    placeholder="Nom ou activité d'un client"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </span>
                {trouves.length > 0 && (
                  <ul
                    className="fc-suggestions"
                    role="listbox"
                    aria-label="Clients"
                  >
                    {trouves.map((cl) => (
                      <li key={cl.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setCherche(cl.id);
                            setQ('');
                          }}
                        >
                          {cl.nom} <span className="muted">{cl.type}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </form>
            {horsPortefeuille.length > 0 && (
              <p className="small muted fc-autres">
                Hors de votre portefeuille :{' '}
                {horsPortefeuille.map((cl, k) => (
                  <span key={cl.id}>
                    <button
                      type="button"
                      className="fc-pioche"
                      aria-pressed={cherche === cl.id}
                      onClick={() => setCherche(cl.id)}
                    >
                      {cl.nom}
                    </button>
                    {k < horsPortefeuille.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </p>
            )}
            {clientCherche && (
              <div className="cl-res fc-res" aria-live="polite">
                {detailClient(
                  clientCherche,
                  rapprochement(clientCherche.id),
                  true,
                )}
              </div>
            )}
          </div>
        </div>
      </section>
      <PiedMaquette />
    </Coque>
  );
}

function FormRdv({
  onSubmit,
  onAnnuler,
}: {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onAnnuler: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <form className="rdv-form" onSubmit={onSubmit}>
      <label>
        Date prévue (facultatif)
        <input ref={ref} type="date" name="date" />
      </label>
      <button className="btn" type="submit">
        Déclarer le rendez-vous
      </button>
      <button className="btn ghost" type="button" onClick={onAnnuler}>
        Annuler
      </button>
    </form>
  );
}
