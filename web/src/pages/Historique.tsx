import { Coque, ICONES, Pastille, PiedMaquette } from '../composants';
import { photo, TENDANCES } from '../donnees/base';
import { Lien, useBody, useFeuilles } from '../lib/router';
import { client, rendezVous, useTP, type RendezVous } from '../lib/tp';
import da from '../styles/da.css?inline';

function carte(r: RendezVous) {
  const t = TENDANCES[r.t];
  const cl = client(r.client);
  const m = t.matching.find((x) => x.client === r.client);
  return (
    <article className="rdv-card" key={`${r.t}-${r.client}`}>
      <div className="haut">
        <div className="row" style={{ gap: 14 }}>
          <div
            className="photo"
            style={{ width: 56, height: 56, borderRadius: 14 }}
          >
            <img src={photo(t)} alt="" style={{ objectPosition: t.pos }} />
          </div>
          <div className="stack" style={{ gap: 2 }}>
            <span className="h3">
              {t.nom} · {cl.nom}
            </span>
            <span className="small muted">{cl.type}</span>
          </div>
        </div>
        <Pastille cle={r.verdict} />
      </div>
      <p className="small" style={{ color: 'var(--ink-2)' }}>
        Déclaré le {r.declare}
        {r.prevu ? ` · rendez-vous prévu le ${r.prevu}` : ''} · marge de{' '}
        {r.marge} au moment de la déclaration (cycle de {r.cycle} mois)
      </p>
      <details>
        <summary>Préparer ce rendez-vous</summary>
        <div className="prep">
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="kicker">Ce que vous pouvez lui dire</span>
            <p>
              {t.quoi} {t.pourquoi}
            </p>
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="kicker">Pourquoi {cl.nom}</span>
            <ul className="raisons">
              {m?.raisons.map((x) => (
                <li key={x}>
                  {ICONES.check}
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="kicker">Les sources</span>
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
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="kicker">Le temps</span>
            <p className="small">
              Arrivée estimée en {t.cible} dans {t.fenetre.min} à{' '}
              {t.fenetre.max} mois, d'après {t.fenetre.cas} cas comparables
              (confiance {t.fenetre.confiance}).
            </p>
          </div>
          <Lien className="lien-fleche small" href={`/tendance?t=${t.id}`}>
            Voir la fiche complète
          </Lien>
        </div>
      </details>
    </article>
  );
}

export default function Historique() {
  useTP();
  useFeuilles([da]);
  useBody('', 'Mes rendez-vous · TrendPulse (maquette de test)');
  const liste = rendezVous().filter((r) => TENDANCES[r.t]);

  return (
    <Coque actif="historique" kicker="Mes rendez-vous">
      <section className="hero">
        <div style={{ display: 'grid', gap: 14 }}>
          <span className="kicker">Mes rendez-vous</span>
          <h1 className="display">Les pistes que vous portez.</h1>
          <p className="lead">
            Les rendez-vous déclarés depuis TrendPulse. Chacun ne compte qu'une
            fois. Ouvrez-en un pour le préparer.
          </p>
        </div>
        <div className="aura aura-pulse hero-carte">
          <div className="stat">
            <span className="score-big num" id="nb">
              {liste.length}
            </span>
            <span className="kicker" id="txt">
              {liste.length > 1
                ? 'rendez-vous déclarés ce mois-ci'
                : 'rendez-vous déclaré ce mois-ci'}
            </span>
          </div>
        </div>
      </section>
      <section id="liste" style={{ display: 'grid', gap: 12 }}>
        {liste.length ? (
          liste.slice().reverse().map(carte)
        ) : (
          <div className="banner">
            <span>{ICONES.info}</span>
            <div>
              <b>Aucun rendez-vous déclaré pour l'instant.</b> Ouvrez une
              tendance à proposer, puis « Prendre rendez-vous » à côté du client
              choisi.{' '}
              <Lien className="lien-fleche" href="/tableau">
                Aller au tableau de bord
              </Lien>
            </div>
          </div>
        )}
      </section>
      <PiedMaquette />
    </Coque>
  );
}
