import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Aide,
  BadgeConfiance,
  Coque,
  Courbe,
  ICONES,
  Pastille,
  PiedMaquette,
  Reglage,
} from '../composants';
import {
  photo,
  SECTEURS,
  TENDANCES,
  V3,
  type Match,
  type Verdict,
} from '../donnees/base';
import { Lien, useBody, useFeuilles } from '../lib/router';
import {
  aujourdhui,
  client,
  clientsConcernes,
  config,
  ecrireRendezVous,
  fenetre,
  fmtDate,
  fmtDelai,
  fmtMarge,
  rendezVous,
  toutes,
  useTP,
} from '../lib/tp';
import { modeReelActif, seuilConfiance } from '../lib/modeReel';
import da from '../styles/da.css?inline';

type Zone =
  | { etat: 'form' }
  | { etat: 'ok'; prevu: string | null }
  | { etat: 'deja'; declare: string };

export default function Tendance({ id }: { id: string | null }) {
  useTP();
  useFeuilles([da]);
  const t = (id && TENDANCES[id]) || TENDANCES.osmanthus || toutes()[0];
  const v3 = V3.tendances[t.id];
  useBody('', `${t.nom} · TrendPulse (maquette de test)`);
  const [zones, setZones] = useState<Record<string, Zone>>({});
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

  // ---------- Reste-t-il le temps ? ----------
  const arrivee = (
    <div className="stack" style={{ gap: 8 }}>
      <span className="kicker">Arrivée estimée en {t.cible}</span>
      <span className="score-md num">{fmtDelai(f)}</span>
      <span className="small muted">
        D'après {f.cas} cas comparables · confiance {f.confiance}. Une
        estimation, jamais une date précise.
      </span>
      {t.projection && (
        <span className="small muted">
          Projection statistique du modèle, 13 semaines, tous marchés :{' '}
          <b>
            {t.projection.direction
              ? {
                  hausse: 'en hausse',
                  declin: 'en déclin',
                  plateau: 'stable',
                }[t.projection.direction]
              : 'non estimable'}
          </b>{' '}
          · fiabilité {t.projection.fiabilite}.
        </span>
      )}
    </div>
  );
  const V: Record<Verdict, string> = {
    go: 'Le temps de créer avant le pic',
    urgence: 'Marge courte : lancer le brief maintenant',
    trop_tard: 'Le cycle dépasse le délai estimé',
    surveiller: 'Délai non estimé : le modèle data manque de cas comparables',
  };
  const temps =
    t.rubrique === 'ailleurs' ? (
      <section>
        <div className="section-head">
          <h2 className="h2">Reste-t-il le temps ?</h2>
        </div>
        <div className="card pad" style={{ display: 'grid', gap: 16 }}>
          {arrivee}
          <p className="small muted">
            Le cycle et la marge ne s'appliquent pas : aucun de vos clients
            n'est rapproché de cette trouvaille.
          </p>
        </div>
      </section>
    ) : (
      <section>
        <div className="section-head">
          <h2 className="h2">Reste-t-il le temps ?</h2>
        </div>
        <div className="card pad grille-2" style={{ gap: 32 }}>
          {arrivee}
          <div>
            <div className="temps-ligne">
              <span>Cycle de développement</span>
              <Reglage />
            </div>
            <div className="temps-ligne">
              <span>Marge restante</span>
              <b className="num">{fmtMarge(f)}</b>
            </div>
            <div className="temps-ligne">
              <span>Verdict</span>
              <span
                className="row gap8"
                style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}
              >
                <Pastille cle={f.verdict} />
                <b>{V[f.verdict]}</b>
              </span>
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>
              Marge = délai estimé − cycle. Le cycle est un paramètre à régler
              selon le projet, pas une donnée de l'entreprise.
            </p>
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
        marge: fmtMarge(f),
        verdict: f.verdict,
        cycle: f.cycle,
      },
    ]);
  }

  function carteClient(m: Match) {
    const cl = client(m.client);
    const deja = rendezVous().find(
      (r) => r.t === t.id && r.client === m.client,
    );
    const zone = zones[m.client];
    return (
      <article className="client-card" data-client={m.client} key={m.client}>
        <div className="haut">
          <div className="stack" style={{ gap: 2 }}>
            <span className="h3">{cl.nom}</span>
            <span className="small muted">{cl.type}</span>
          </div>
          <div className="row" style={{ gap: 20, alignItems: 'flex-end' }}>
            <div className="stack" style={{ gap: 6, alignItems: 'flex-end' }}>
              <span className="score-md num">
                {m.opp}
                <small
                  style={{
                    fontSize: 13,
                    color: 'var(--muted)',
                    letterSpacing: 0,
                  }}
                >
                  /100
                </small>
              </span>
              <span className="kicker">Opportunity Score</span>
            </div>
            <div className="stack" style={{ gap: 6, alignItems: 'flex-end' }}>
              <span className="score-md num" style={{ fontSize: 22 }}>
                {m.fit}
              </span>
              <span className="kicker">Client Fit</span>
            </div>
          </div>
        </div>
        <ul className="raisons">
          {m.raisons.map((r) => (
            <li key={r}>
              {ICONES.check}
              <span>{r}</span>
            </li>
          ))}
        </ul>
        <div className="bas">
          <button
            className="btn"
            type="button"
            data-rdv={m.client}
            onClick={() =>
              setZones((z) => ({ ...z, [m.client]: { etat: 'form' } }))
            }
          >
            Prendre rendez-vous
          </button>
          {deja && zone?.etat !== 'ok' && (
            <span className="small muted">
              Rendez-vous déjà déclaré le {deja.declare}
            </span>
          )}
        </div>
        <div className="zone-rdv" aria-live="polite">
          {zone?.etat === 'form' && (
            <FormRdv
              onSubmit={(e) => declarer(e, m.client)}
              onAnnuler={() =>
                setZones((z) => {
                  const reste = { ...z };
                  delete reste[m.client];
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
      </article>
    );
  }

  let corps;
  if (t.rubrique === 'surveiller') {
    corps = (
      <div className="insuff" style={{ maxWidth: 'none' }}>
        <span style={{ flex: 'none', marginTop: 1 }}>{ICONES.info}</span>
        <span>
          <b>
            Opportunité détectée — preuves insuffisantes avant contact client.
          </b>{' '}
          Elle n'est pas encore proposée à vos clients et reviendra dans votre
          newsletter si les preuves se renforcent.
        </span>
      </div>
    );
  } else if (t.rubrique === 'ailleurs') {
    corps = (
      <div className="banner">
        <span>{ICONES.info}</span>
        <div>
          <b>Aucun de vos clients n'est rapproché de cette tendance.</b> C'est
          une trouvaille hors de votre domaine ({SECTEURS[t.secteur]}), à
          prendre comme source d'inspiration :{' '}
          {t.pourquoi.charAt(0).toLowerCase() + t.pourquoi.slice(1)}
        </div>
      </div>
    );
  } else if (c && !c.clients.length) {
    corps = (
      <div className="banner attention">
        <div>
          <b>Votre portefeuille est vide.</b> Ajoutez vos clients pour savoir à
          qui proposer cette tendance.{' '}
          <Lien className="lien-fleche" href="/configuration">
            Ajouter mes clients
          </Lien>
        </div>
      </div>
    );
  } else if (f.verdict === 'trop_tard') {
    corps = (
      <div className="banner attention">
        <div>
          <b>Avec un cycle de {f.cycle} mois, il est trop tard.</b> Le cycle
          dépasse le délai estimé : cette tendance ne vous serait plus proposée.
        </div>
      </div>
    );
  } else {
    const liste = clientsConcernes(t);
    corps = liste.length ? (
      <div style={{ display: 'grid', gap: 12 }}>{liste.map(carteClient)}</div>
    ) : (
      <div className="banner">
        <div>
          <b>
            Aucun client de votre portefeuille n'est rapproché de cette
            tendance.
          </b>
        </div>
      </div>
    );
  }

  return (
    <Coque
      actif="tableau"
      idContenu="page"
      kicker={`Tendance · ${c ? c.domaines.map((d) => SECTEURS[d]).join(', ') : 'Fragrance'}`}
    >
      {hero}
      {buzz}
      {temps}
      <section id="clients">
        <div className="section-head">
          <h2 className="h2">Pour quels clients ?</h2>
        </div>
        {corps}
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
