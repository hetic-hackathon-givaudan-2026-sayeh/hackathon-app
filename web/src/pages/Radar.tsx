import { useState } from 'react';
import {
  BadgeConfiance,
  Coque,
  CycleCase,
  ICONES,
  Pastille,
  PiedMaquette,
  Sparkline,
  usePret,
} from '../composants';
import { SECTEURS, V3, type Tendance } from '../donnees/base';
import { Lien, useBody, useFeuilles } from '../lib/router';
import * as TB from '../lib/tb';
import { modeReelActif, seuilConfiance } from '../lib/modeReel';
import { fenetre, fmtDelai, signe, useTP } from '../lib/tp';
import bento from '../styles/tableau-bento.css?inline';
import da from '../styles/da.css?inline';

const FILTRES = {
  secteur: [
    ['tous', 'Tous les secteurs'],
    ['fragrance', 'Fragrance'],
    ['food', 'Food & Beverage'],
    ['beauty', 'Beauty'],
  ],
  verdict: [
    ['tous', 'Tous les verdicts'],
    ['go', 'GO'],
    ['urgence', 'Urgence'],
    ['trop_tard', 'Trop tard'],
  ],
} as const;
type Cle = keyof typeof FILTRES;

function ligne(t: Tendance) {
  const f = fenetre(t);
  const v3 = V3.tendances[t.id];
  return (
    <Lien className="rd-ligne" href={`/tendance?t=${t.id}`} key={t.id}>
      <span className="rd-tendance">
        <span className="nom">{t.nom}</span>
        <span className="secteur">{SECTEURS[t.secteur]}</span>
        {modeReelActif() ? (
          <BadgeConfiance t={t} />
        ) : (
          t.confiance.score < seuilConfiance() && (
            <span className="tb-preuves">
              Preuves insuffisantes · confiance {t.confiance.score} sur 100
            </span>
          )
        )}
      </span>
      <span className="rd-verdict">
        <Pastille cle={f.verdict} />
      </span>
      <span className="rd-arrivee">
        <b className="num">{fmtDelai(f)}</b>
        <span>
          {t.cible} · {f.cas} cas comparables · confiance {f.confiance}
        </span>
      </span>
      <span className="rd-score num" title="Trend Durability Score, sur 100">
        {t.tds.score}
      </span>
      <span className="rd-croissance">
        {v3 && (
          <>
            <Sparkline id={t.id} />
            <b className="num">{signe(v3.croissance)} %</b>
          </>
        )}
      </span>
      <span className="rd-fleche" aria-hidden="true">
        {ICONES.arrow}
      </span>
    </Lien>
  );
}

export default function Radar() {
  useTP();
  const pret = usePret();
  const ctx = TB.contexte();
  useFeuilles([da, bento]);
  useBody(
    `page-verre page-radar theme-${ctx.edition}${pret ? ' tb-pret' : ''}`,
    'Live Trend Radar · TrendPulse (maquette de test)',
  );
  const [filtre, setFiltre] = useState<Record<Cle, string>>({
    secteur: 'tous',
    verdict: 'tous',
  });

  const garde = (t: Tendance) =>
    (filtre.secteur === 'tous' || t.secteur === filtre.secteur) &&
    (filtre.verdict === 'tous' || fenetre(t).verdict === filtre.verdict);
  const validees = TB.validees(ctx).filter(garde);
  const emergentes = TB.emergentes(ctx).filter(garde);
  const n = validees.length + emergentes.length;
  const domaines = (ctx.c ? ctx.c.domaines : ['fragrance' as const])
    .map((d) => SECTEURS[d])
    .join(', ');

  const section = (titre: string, liste: Tendance[]) => (
    <>
      <div className="rd-section">
        <h2 className="kicker">
          {titre} · {liste.length}
        </h2>
      </div>
      {liste.length ? (
        liste.map(ligne)
      ) : (
        <p className="rd-vide">Aucune tendance ne correspond à ces filtres.</p>
      )}
    </>
  );

  return (
    <Coque
      actif="radar"
      kicker={`Live Trend Radar · ${domaines}`}
      classeContenu="contenu tb"
    >
      <section className="tb-tete">
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="tb-titre">Les tendances suivies</h1>
          <p className="tb-sous-titre">
            Les validées d'abord, puis les émergentes à surveiller.
          </p>
        </div>
        <CycleCase />
      </section>

      <div className="rd-filtres">
        {(Object.keys(FILTRES) as Cle[]).map((cle) => (
          <div
            key={cle}
            className="rd-segment tb-verre"
            id={`f-${cle}`}
            role="group"
            aria-label={
              cle === 'secteur' ? 'Filtrer par secteur' : 'Filtrer par verdict'
            }
          >
            {FILTRES[cle].map(([v, l]) => (
              <button
                key={v}
                type="button"
                data-filtre={cle}
                data-valeur={v}
                aria-pressed={filtre[cle] === v}
                onClick={() => setFiltre((x) => ({ ...x, [cle]: v }))}
              >
                {l}
              </button>
            ))}
          </div>
        ))}
        <span className="rd-compte" id="compte" aria-live="polite">
          {n} tendance{n > 1 ? 's' : ''}
        </span>
      </div>

      <section
        className="tb-case tb-verre rd-liste"
        id="liste"
        aria-label="Tendances suivies"
      >
        <div className="rd-colonnes" aria-hidden="true">
          <span className="kicker">Tendance</span>
          <span className="kicker">Verdict</span>
          <span className="kicker">Arrivée estimée</span>
          <span className="kicker">Durabilité</span>
          <span className="kicker">Croissance sur un an</span>
          <span />
        </div>
        {section('Tendances validées', validees)}
        {section('Émergentes, à surveiller', emergentes)}
      </section>

      <PiedMaquette />
    </Coque>
  );
}
