import { useEffect, type CSSProperties } from 'react';
import { Coque, ICONES, PiedMaquette } from '../composants';
import { photo, TENDANCES } from '../donnees/base';
import { Lien, useBody, useFeuilles } from '../lib/router';
import * as TB from '../lib/tb';
import {
  aujourdhui,
  client,
  ecrireRendezVous,
  fmtDelai,
  rendezVous,
  useTP,
  type RendezVous,
  type StatutProp,
} from '../lib/tp';
import da from '../styles/da.css?inline';
import bento from '../styles/tableau-maquette.css?inline';

const COLONNES: {
  statut: StatutProp;
  titre: string;
  cls: string;
  note?: string;
}[] = [
  {
    statut: 'envoyee',
    titre: 'Envoyées',
    cls: 'p-envoyee',
    note: 'Sans réponse du commercial pour le moment.',
  },
  { statut: 'validee', titre: 'Validées', cls: 'p-validee' },
  { statut: 'refusee', titre: 'Refusées', cls: 'p-refusee' },
];

const statutDe = (r: RendezVous): StatutProp => r.statut ?? 'envoyee';

function ligneQuand(r: RendezVous): string {
  const envoye = `Envoyée le ${r.declare}`;
  const st = statutDe(r);
  if (st === 'validee') return `${envoye}, validée le ${r.reponseLe ?? '—'}`;
  if (st === 'refusee') return `${envoye}, refusée le ${r.reponseLe ?? '—'}`;
  return `${envoye}, en attente de réponse`;
}

const btnStyle: CSSProperties = {
  font: 'inherit',
  fontSize: 12.5,
  fontWeight: 700,
  padding: '6px 12px',
  borderRadius: 999,
  border: '1px solid var(--trait, #e6e6ec)',
  background: 'transparent',
  color: 'var(--ink-2, #5b5b6b)',
  cursor: 'pointer',
};

function carte(r: RendezVous, changer: (r: RendezVous, s: StatutProp) => void) {
  const t = TENDANCES[r.t];
  const cl = client(r.client);
  const m = t.matching.find((x) => x.client === r.client);
  const st = statutDe(r);
  return (
    <article className="prop-carte" key={`${r.t}-${r.client}`}>
      <div className="haut">
        <div className="photo">
          <img src={photo(t)} alt="" style={{ objectPosition: t.pos }} />
        </div>
        <div className="ident">
          <Lien className="nom" href={`/tendance?t=${t.id}`}>
            {t.nom}
          </Lien>
          <span className="small muted">
            {cl.nom} · {cl.type}
          </span>
        </div>
      </div>
      <p className="small quand">{ligneQuand(r)}</p>
      <details>
        <summary>Ce que vous avez proposé</summary>
        <div className="prep">
          <div style={{ display: 'grid', gap: 6 }}>
            <span className="kicker">La piste</span>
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
              Arrivée estimée en {t.cible} : {fmtDelai(t.fenetre)}, d'après{' '}
              {t.fenetre.cas} cas comparables (confiance {t.fenetre.confiance}).
            </p>
          </div>
          <Lien className="lien-fleche small" href={`/tendance?t=${t.id}`}>
            Voir la fiche complète
          </Lien>
        </div>
      </details>
      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        {st !== 'validee' && (
          <button
            type="button"
            style={btnStyle}
            onClick={() => changer(r, 'validee')}
          >
            Marquer validée
          </button>
        )}
        {st !== 'refusee' && (
          <button
            type="button"
            style={btnStyle}
            onClick={() => changer(r, 'refusee')}
          >
            Refusée
          </button>
        )}
        {st !== 'envoyee' && (
          <button
            type="button"
            style={btnStyle}
            onClick={() => changer(r, 'envoyee')}
          >
            Remettre en attente
          </button>
        )}
      </div>
    </article>
  );
}

export default function Historique() {
  useTP();
  const ctx = TB.contexte();
  useFeuilles([da, bento]);
  useBody(
    `page-verre page-tableau theme-${ctx.edition}`,
    'Mes propositions · TrendPulse',
  );

  // Fond de verre à défilement lent, comme le tableau de bord (même famille page-tableau).
  useEffect(() => {
    const fond = document.createElement('div');
    fond.className = 'verre-fond';
    fond.setAttribute('aria-hidden', 'true');
    document.body.prepend(fond);
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    let attente = false;
    let hauteur = 0;
    const placer = () => {
      attente = false;
      const k = calme.matches ? 1 : 0.5;
      const h = Math.ceil(
        innerHeight +
          k * Math.max(0, document.documentElement.scrollHeight - innerHeight) +
          40,
      );
      if (h !== hauteur) {
        hauteur = h;
        fond.style.height = `${h}px`;
      }
      fond.style.transform = `translate3d(0, ${(-k * scrollY).toFixed(1)}px, 0)`;
    };
    const demander = () => {
      if (!attente) {
        attente = true;
        requestAnimationFrame(placer);
      }
    };
    addEventListener('scroll', demander, { passive: true });
    addEventListener('resize', demander);
    const ro = new ResizeObserver(demander);
    ro.observe(document.body);
    demander();
    return () => {
      removeEventListener('scroll', demander);
      removeEventListener('resize', demander);
      ro.disconnect();
      fond.remove();
    };
  }, []);

  const liste = rendezVous().filter((r) => TENDANCES[r.t]);
  const nbValidees = liste.filter((r) => statutDe(r) === 'validee').length;

  function changer(r: RendezVous, statut: StatutProp) {
    const maj = rendezVous().map((x) =>
      x.t === r.t && x.client === r.client
        ? {
            ...x,
            statut,
            reponseLe: statut === 'envoyee' ? null : aujourdhui(),
          }
        : x,
    );
    ecrireRendezVous(maj);
  }

  return (
    <Coque actif="historique" kicker="Mes propositions">
      <section className="hero">
        <div style={{ display: 'grid', gap: 14 }}>
          <h1 className="display">Les pistes que vous portez.</h1>
          <p className="lead">
            Les tendances que vous avez proposées aux commerciaux, et leur
            réponse. Chaque proposition ne compte qu'une fois.
          </p>
        </div>
        <div className="hero-carte tb-verre">
          <div className="stat">
            <span className="score-big num">{nbValidees}</span>
            <span className="kicker">
              {nbValidees > 1 ? 'propositions validées' : 'proposition validée'}
            </span>
          </div>
        </div>
      </section>

      {liste.length ? (
        <section
          className="prop-tableau"
          aria-label="Mes propositions, selon la réponse du commercial"
        >
          {COLONNES.map((col) => {
            const cartes = liste.filter((r) => statutDe(r) === col.statut);
            return (
              <section className="prop-colonne tb-verre" key={col.statut}>
                <h2 className={`prop-titre ${col.cls}`}>
                  <i aria-hidden="true" />
                  {col.titre}
                  <span className="num">{cartes.length}</span>
                </h2>
                {col.note ? <p className="prop-note">{col.note}</p> : null}
                {cartes.map((r) => carte(r, changer))}
              </section>
            );
          })}
        </section>
      ) : (
        <div className="banner">
          <span>{ICONES.info}</span>
          <div>
            <b>Aucune proposition pour l'instant.</b> Ouvrez une tendance à
            proposer, puis « Prendre rendez-vous » à côté du client choisi.{' '}
            <Lien className="lien-fleche" href="/tableau">
              Aller au tableau de bord
            </Lien>
          </div>
        </div>
      )}
      <PiedMaquette />
    </Coque>
  );
}
