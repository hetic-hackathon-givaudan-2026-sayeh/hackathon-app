// « Reste-t-il le temps ? » : le globe, l'arrivée pays par pays, puis le détail du pays choisi
// (frise, cycle, marge, verdict). Composant de la maquette, alimenté par les marchés du modèle data.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pastille, Reglage } from '../composants';
import type { Tendance } from '../donnees/base';
import {
  casTexte,
  dans,
  marcheParDefaut,
  marchesDe,
  tonDe,
  verdictVu,
  type Marche,
} from '../lib/marches';
import { cycle, signe } from '../lib/tp';

type Globe = {
  dessiner: (
    el: HTMLElement,
    opts: {
      origine: string | null;
      nomOrigine: string;
      cibles: { code: string; nom: string; ton: string; choisi: boolean }[];
      rotation: number[] | null;
      surChoix: (code: string) => void;
      surRotation: (r: number[]) => void;
    },
  ) => void;
};
declare global {
  interface Window {
    TPGlobe?: Globe;
  }
}

// d3 et le dessin du globe sont des scripts de la maquette, chargés une seule fois à la demande
let chargement: Promise<Globe | null> | null = null;
function chargerGlobe(): Promise<Globe | null> {
  chargement ??= (async () => {
    const base = `${import.meta.env.BASE_URL}globe/`;
    for (const f of [
      'd3-array.min.js',
      'd3-geo.min.js',
      'globe-terres.js',
      'globe.js',
    ]) {
      await new Promise<void>((ok, ko) => {
        const s = document.createElement('script');
        s.src = base + f;
        s.onload = () => ok();
        s.onerror = () => ko(new Error(f));
        document.head.appendChild(s);
      });
    }
    return window.TPGlobe ?? null;
  })().catch(() => null);
  return chargement;
}

const PHRASE = {
  go: 'Le temps de créer avant le pic',
  urgence: 'Marge courte : lancer le brief maintenant',
  trop_tard: 'Le cycle dépasse le délai estimé',
  surveiller: 'Délai non estimé',
} as const;

function Frise({ a, avecCycle }: { a: Marche; avecCycle: boolean }) {
  const c = cycle();
  const min = a.min ?? 0;
  const max = a.max ?? 0;
  const borne = Math.ceil((Math.max(max, avecCycle ? c : 0) + 3) / 6) * 6;
  const pc = (m: number) => `${((m / borne) * 100).toFixed(2)}%`;
  const axe = [];
  for (let m = 0; m <= borne; m += 6) axe.push(m);
  return (
    <div
      className="tf-frise"
      role="img"
      aria-label={`${avecCycle ? `Cycle de ${c} mois depuis aujourd'hui, ` : ''}arrivée estimée entre ${min} et ${max} mois`}
    >
      <div className="tf-piste">
        <div
          className={`tf-arrivee tf-${avecCycle ? a.verdict : 'neutre'}${min / borne > 0.5 ? ' tf-droite' : ''}`}
          style={{ left: pc(min), width: pc(max - min) }}
        >
          <span>
            Arrivée estimée · {min} à {max} mois
          </span>
        </div>
        {avecCycle && (
          <div className="tf-cycle" style={{ width: pc(c) }}>
            <span>Cycle · {c} mois</span>
          </div>
        )}
        <div className="tf-auj" />
      </div>
      <div className="tf-axe">
        {axe.map((m) => (
          <span key={m} style={{ left: pc(m) }}>
            {m === 0 ? "aujourd'hui" : `${m} mois`}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function MarchesTemps({
  t,
  onChoix,
}: {
  t: Tendance;
  onChoix?: (a: Marche | undefined) => void;
}) {
  const c = cycle();
  const ms = useMemo(() => marchesDe(t), [t, c]);
  const [sel, setSel] = useState<string | null>(null);
  const a = ms.find((m) => m.code === sel) ?? marcheParDefaut(t, ms);
  const ailleurs = t.rubrique === 'ailleurs';
  const globe = useRef<HTMLDivElement>(null);
  const rotation = useRef<number[] | null>(null);

  useEffect(() => onChoix?.(a), [a?.code, c]);

  useEffect(() => {
    let vivant = true;
    void chargerGlobe().then((g) => {
      const el = globe.current;
      if (!vivant || !g || !el) return;
      g.dessiner(el, {
        origine: ms.find((m) => m.origine)?.code ?? null,
        nomOrigine: t.origine,
        cibles: ms
          .filter((m) => !m.origine)
          .map((m) => ({
            code: m.code,
            nom: m.nom,
            ton: tonDe(t, m),
            choisi: m.code === a?.code,
          })),
        rotation: rotation.current,
        surRotation: (r) => (rotation.current = r),
        surChoix: setSel,
      });
    });
    return () => {
      vivant = false;
    };
  }, [ms, a?.code, t]);

  const info = (m: Marche) =>
    m.origine
      ? "Pays d'origine : la tendance y est déjà"
      : !m.estimee
        ? `Arrivée non estimée · ${casTexte(m.cas)}`
        : `Arrivée dans ${m.min} à ${m.max} mois${ailleurs ? '' : ` · marge ${signe(m.margeMin ?? 0)} à ${signe(m.margeMax ?? 0)} mois`} · ${m.cas} cas, confiance ${m.confiance}`;

  const gauche = !a ? null : a.estimee ? (
    <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
      <div className="stack" style={{ gap: 8 }}>
        <span className="kicker">Arrivée estimée {dans(a.code)}</span>
        <span className="score-md num">
          {a.min} à {a.max} mois
        </span>
        <span className="small muted">
          D'après {a.cas} cas comparables · confiance {a.confiance}. Une
          estimation, jamais une date précise.
        </span>
        {t.projection && a.code === ms[0]?.code && (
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
      <Frise a={a} avecCycle={!ailleurs} />
    </div>
  ) : (
    <div className="stack" style={{ gap: 8 }}>
      <span className="kicker">Arrivée {dans(a.code)}</span>
      <span className="score-md">{a.origine ? 'Déjà là' : 'Non estimée'}</span>
      <span className="small muted">
        {a.origine
          ? `${a.nom} est le pays d'origine de la tendance : pas de délai d'arrivée à estimer.`
          : `${casTexte(a.cas).charAt(0).toUpperCase()}${casTexte(a.cas).slice(1)}. TrendPulse n'affiche pas de délai plutôt que d'en inventer un.`}
      </span>
      {!a.origine && t.projection && (
        <span className="small muted">
          Projection statistique du modèle, 13 semaines, tous marchés :{' '}
          <b>
            {t.projection.direction
              ? { hausse: 'en hausse', declin: 'en déclin', plateau: 'stable' }[
                  t.projection.direction
                ]
              : 'non estimable'}
          </b>{' '}
          · fiabilité {t.projection.fiabilite}.
        </span>
      )}
    </div>
  );

  return (
    <section id="temps">
      <div className="section-head">
        <h2 className="h2">Reste-t-il le temps ?</h2>
      </div>
      <div className="tm-pile">
        <div className="card tb-verre pad tm-carte">
          <div className="tm-globe" ref={globe} />
          <div className="tm-liste">
            <div className="stack" style={{ gap: 4 }}>
              <h3 className="kicker">Arrivée dans vos marchés</h3>
              <span className="tm-source">
                Origine du signal : {t.origine}. Les pays suivis par le modèle,
                par ordre d'arrivée ; un clic sur un pays, ici ou sur le globe,
                en ouvre le détail.
              </span>
            </div>
            <div className="tm-lignes">
              {ms.map((m) => (
                <button
                  type="button"
                  key={m.code}
                  className="tm-marche"
                  aria-pressed={m.code === a?.code}
                  onClick={() => setSel(m.code)}
                >
                  <span
                    className={`tm-point tv-${tonDe(t, m)}`}
                    aria-hidden="true"
                  />
                  <span className="tm-nom">{m.nom}</span>
                  <span className="tm-verdict">
                    {verdictVu(t, m) && !ailleurs && m.verdict
                      ? m.verdict === 'go'
                        ? 'GO'
                        : m.verdict === 'urgence'
                          ? 'Urgence'
                          : 'Trop tard'
                      : ''}
                  </span>
                  <span className="tm-info">{info(m)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        {a &&
          (ailleurs ? (
            <div
              className="card tb-verre pad"
              style={{ display: 'grid', gap: 16 }}
            >
              {gauche}
              <p className="small muted">
                Le cycle et la marge ne s'appliquent pas : aucun de vos clients
                n'est rapproché de cette trouvaille.
              </p>
            </div>
          ) : (
            <div className="card tb-verre pad grille-2" style={{ gap: 32 }}>
              {gauche}
              <div>
                <div className="temps-ligne">
                  <span>Cycle de développement</span>
                  <Reglage />
                </div>
                <div className="temps-ligne">
                  <span>Marge restante {dans(a.code)}</span>
                  <b className="num">
                    {a.estimee
                      ? `${signe(a.margeMin ?? 0)} à ${signe(a.margeMax ?? 0)} mois`
                      : '—'}
                  </b>
                </div>
                <div className="temps-ligne">
                  <span>Verdict</span>
                  <span
                    className="row gap8"
                    style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}
                  >
                    {a.estimee && a.verdict ? (
                      <>
                        {verdictVu(t, a) && <Pastille cle={a.verdict} />}
                        <b>{PHRASE[a.verdict]}</b>
                      </>
                    ) : (
                      <b>
                        {a.origine
                          ? 'Déjà présente : pas de verdict'
                          : "Sans estimation d'arrivée, pas de verdict"}
                      </b>
                    )}
                  </span>
                </div>
                <p className="small muted" style={{ marginTop: 8 }}>
                  Marge = délai estimé − cycle. Le cycle est propre à cette
                  tendance et à son produit : un paramètre à régler selon le
                  projet, pas une donnée de l'entreprise.
                </p>
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}
