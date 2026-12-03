import { Fragment } from 'react';
import {
  BadgeConfiance,
  Coque,
  CycleCase,
  ICONES,
  Pastille,
  PiedMaquette,
  usePret,
} from '../composants';
import {
  photo,
  RYTHMES,
  SECTEURS,
  TENDANCES,
  type Tendance,
} from '../donnees/base';
import { modeReelActif, seuilConfiance } from '../lib/modeReel';
import { Lien, useBody, useFeuilles } from '../lib/router';
import * as TB from '../lib/tb';
import {
  client,
  clientsConcernes,
  fenetre,
  fmtDelai,
  fmtMarge,
  rendezVous,
  toutes,
  useTP,
} from '../lib/tp';
import bento from '../styles/tableau-bento.css?inline';
import da from '../styles/da.css?inline';

const Env = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
    <path d="M4.5 7l7.5 6 7.5-6" />
  </svg>
);
// Le widget résume : 3 clients au plus, pour tenir dans l'écran. La liste complète est dans Mon portefeuille.
const CLIENTS_VISIBLES = 3;

const Preuves = ({ t }: { t: Tendance }) =>
  modeReelActif() ? (
    <BadgeConfiance t={t} />
  ) : t.confiance.score < seuilConfiance() ? (
    <span className="tb-preuves">
      Preuves insuffisantes · confiance {t.confiance.score} sur 100
    </span>
  ) : null;

export default function Tableau() {
  useTP();
  const pret = usePret();
  const ctx = TB.contexte();
  const { c, rythme, portefeuille } = ctx;
  useFeuilles([da, bento]);
  useBody(
    `page-verre page-tableau theme-${ctx.edition}${pret ? ' tb-pret' : ''}`,
    'Tableau de bord · TrendPulse (maquette de test)',
  );

  const [idPrincipale, idTrouvaille] = ctx.newsletter;
  const teinte = `tb-teinte theme-${ctx.edition}`;
  const dansNewsletter = (t: Tendance) =>
    t.id === idPrincipale || t.id === idTrouvaille;
  const secteur = (t: Tendance) => SECTEURS[t.secteur];

  const validees = TB.validees(ctx);
  // La grande case revient à la tendance principale de la newsletter reçue, si elle est validée.
  const iv = validees.findIndex((t) => t.id === idPrincipale);
  if (iv > 0) validees.unshift(validees.splice(iv, 1)[0]);
  const emergentes = TB.emergentes(ctx);
  const proposables = toutes().filter(
    (t) => TB.proposable(t) && clientsConcernes(t).length,
  );

  const n = proposables.length;
  const per = ctx.periode;
  const domaines = (c ? c.domaines : ['fragrance' as const])
    .map((d) => SECTEURS[d])
    .join(', ');

  function vedette(t: Tendance) {
    const f = fenetre(t);
    return (
      <Lien className="tb-vedette" href={`/tendance?t=${t.id}`}>
        <div className="photo">
          <img src={photo(t)} alt="" style={{ objectPosition: t.pos }} />
          <span className="photo-legende">Photo d'illustration</span>
        </div>
        <div className="tb-vedette-corps">
          <div className="tb-etiquettes">
            <span className="kicker">{secteur(t)}</span>
            {dansNewsletter(t) && (
              <span className="tb-env">
                <Env />
                Dans votre newsletter
              </span>
            )}
          </div>
          <h3 className="tb-nom">{t.nom}</h3>
          <div className="tb-faits">
            <div className="tb-temps">
              <Pastille cle={f.verdict} />
              <span className="num">
                Arrivée en {t.cible} · {fmtDelai(f)}
              </span>
              <span>
                {f.nonEstimee ? 'Marge non estimée' : `Marge de ${fmtMarge(f)}`}
              </span>
              <span>
                {f.cas} cas comparables · confiance {f.confiance}
              </span>
              <Preuves t={t} />
            </div>
            <div className="tb-score">
              <span className="score-big num">
                {t.tds.score}
                <small>/100</small>
              </span>
              <span className="kicker">Trend Durability Score</span>
            </div>
          </div>
        </div>
      </Lien>
    );
  }

  function mini(t: Tendance) {
    const f = fenetre(t);
    return (
      <Lien className="tb-mini tb-verre" href={`/tendance?t=${t.id}`}>
        <div className="haut">
          <span className="ident">
            <span className="nom">{t.nom}</span>
            <span className="secteur">{secteur(t)}</span>
          </span>
          <span
            className="tb-note score-md num"
            title="Trend Durability Score, sur 100"
          >
            {t.tds.score}
          </span>
        </div>
        <div className="ligne">
          <Pastille cle={f.verdict} />
          <span className="delai" title={`Arrivée estimée en ${t.cible}`}>
            <span className="num">{fmtDelai(f)}</span>
          </span>
        </div>
        <span className="cas">
          {f.cas} cas comparables · confiance {f.confiance}
        </span>
        <Preuves t={t} />
      </Lien>
    );
  }

  // ---------- Widget Mon portefeuille ----------
  function casePortefeuille() {
    if (!portefeuille.length)
      return (
        <section
          className="tb-case tb-verre tb-portefeuille"
          aria-labelledby="h-pf"
        >
          <div className="tb-entete">
            <h2 className="kicker" id="h-pf">
              Mon portefeuille
            </h2>
          </div>
          <div className="banner attention">
            <div>
              <b>Pas de portefeuille.</b> Sans vos clients, TrendPulse ne peut
              pas vous dire à qui proposer une tendance.
            </div>
          </div>
          <Lien className="lien-fleche tb-lien" href="/configuration">
            Ajouter mes clients
          </Lien>
        </section>
      );
    const lignes = portefeuille
      .map((id) => ({ cl: client(id), p: TB.pistes(id)[0] }))
      .sort((a, b) => (b.p ? b.p.m.opp : -1) - (a.p ? a.p.m.opp : -1));
    const avecPiste = lignes.filter((l) => l.p).length;
    const autres = lignes.length - CLIENTS_VISIBLES;
    return (
      <section
        className="tb-case tb-verre tb-portefeuille"
        aria-labelledby="h-pf"
      >
        <div className="tb-entete">
          <h2 className="kicker" id="h-pf">
            Mon portefeuille
          </h2>
          {avecPiste > 0 && <span className="kicker">Opportunity</span>}
        </div>
        <div className="tb-resume">
          <span className="score-md num">{lignes.length}</span>
          <span className="small">
            client{lignes.length > 1 ? 's' : ''} · {avecPiste} avec une piste
          </span>
        </div>
        <div className="tb-clients">
          {lignes.slice(0, CLIENTS_VISIBLES).map(({ cl, p }) => {
            const fait = p && TB.rendezVousDe(p.t.id, cl.id);
            return (
              <div className="tb-client" key={cl.id}>
                <div className="l1">
                  <span className="nom">{cl.nom}</span>
                  {p && <span className="tb-opp num">{p.m.opp}</span>}
                </div>
                <div className="l2">
                  <span className="type">{cl.type || 'Client importé'}</span>
                </div>
                <div className="l3">
                  {!p ? (
                    <span className="muted">Aucune piste pour l’instant</span>
                  ) : fait ? (
                    <>
                      <span className="piste">{p.t.nom}</span>
                      <span className="tb-fait">
                        {ICONES.check}
                        Rendez-vous déclaré
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="piste">{p.t.nom}</span>
                      <Lien
                        className="lien-fleche"
                        href={`/tendance?t=${p.t.id}#clients`}
                      >
                        Prendre rendez-vous
                      </Lien>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <Lien className="lien-fleche tb-lien" href="/portefeuille">
          {autres > 0
            ? `Voir les ${lignes.length} clients`
            : 'Voir mon portefeuille'}
        </Lien>
      </section>
    );
  }

  const tp = TENDANCES[idPrincipale];
  const tt = TENDANCES[idTrouvaille];
  const rdvs = rendezVous();
  const dernier = rdvs[rdvs.length - 1];
  const tDernier = dernier && TENDANCES[dernier.t];

  return (
    <Coque
      actif="tableau"
      kicker={`Tableau de bord · ${domaines}`}
      classeContenu="contenu tb"
    >
      <section className="tb-tete">
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="tb-titre" id="titre">
            {c && c.prenom ? `Bonjour ${c.prenom}` : 'Bonjour'}
          </h1>
          <p className="tb-sous-titre" id="sous-titre">
            {n > 1 ? (
              <>
                <b>{n} pistes</b> à proposer à vos clients {per[0]}
              </>
            ) : n ? (
              <>
                <b>Une piste</b> à proposer à vos clients {per[0]}
              </>
            ) : (
              `Aucune piste à proposer à vos clients ${per[0]}`
            )}
            .
          </p>
        </div>
        <CycleCase />
      </section>

      <div className="tb-grille" id="grille">
        {validees.length ? (
          <section
            className={`tb-case tb-verre tb-validees ${teinte}`}
            aria-labelledby="h-validees"
          >
            <div className="tb-entete">
              <h2 className="kicker" id="h-validees">
                Tendances validées · {validees.length}
              </h2>
            </div>
            <div className="tb-mosaique">
              {vedette(validees[0])}
              {validees.length > 1 && (
                <div className="tb-minis">
                  {validees.slice(1).map((t) => (
                    <Fragment key={t.id}>{mini(t)}</Fragment>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="tb-case tb-verre tb-validees">
            <h2 className="kicker">Tendances validées</h2>
            <p className="small muted">
              Aucune tendance validée pour l'instant.
            </p>
          </section>
        )}

        {casePortefeuille()}

        <section
          className="tb-case tb-verre tb-surveiller"
          aria-labelledby="h-surv"
        >
          <div className="tb-entete">
            <h2 className="kicker" id="h-surv">
              Émergentes, à surveiller · {emergentes.length}
            </h2>
            <Lien className="tb-vers" href="/radar">
              Live Trend Radar{ICONES.arrow}
            </Lien>
          </div>
          {emergentes.length ? (
            <div className="tb-veilles">
              {emergentes.map((t) => (
                <Lien
                  className="tb-veille"
                  href={`/tendance?t=${t.id}`}
                  key={t.id}
                >
                  <span className="nom" title={t.nom}>
                    {TB.nomCourt(t)}
                  </span>
                  <span className="secteur">
                    {TB.COURT[t.secteur]} · <b className="num">{t.tds.score}</b>
                    /100
                  </span>
                  {modeReelActif() ? (
                    <BadgeConfiance t={t} />
                  ) : (
                    t.confiance.score < seuilConfiance() && (
                      <span
                        className="tb-preuves"
                        title={`Confiance de ${t.confiance.score} sur 100, pour un seuil de ${seuilConfiance()}`}
                      >
                        Preuves insuffisantes
                      </span>
                    )
                  )}
                  <Pastille cle={fenetre(t).verdict} />
                </Lien>
              ))}
            </div>
          ) : (
            <p className="small muted">
              Aucune tendance émergente pour l’instant.
            </p>
          )}
        </section>

        <section
          className="tb-case tb-verre tb-newsletter"
          aria-labelledby="h-nl"
        >
          <div className="tb-entete">
            <h2 className="kicker" id="h-nl">
              Votre newsletter
            </h2>
          </div>
          <p className="tb-nl-titre">Votre briefing {per[1]}</p>
          {tp && (
            <Lien className="tb-nl-ligne" href={`/tendance?t=${tp.id}`}>
              <span className="kicker">La tendance</span>
              <span className="nom">{TB.nomCourt(tp)}</span>
            </Lien>
          )}
          {tt && (
            <Lien
              className="tb-nl-ligne"
              href={`/tendance?t=${tt.id}`}
              title={`Trouvaille venue du ${SECTEURS[tt.secteur]}`}
            >
              <span className="kicker">La trouvaille</span>
              <span className="nom">{TB.nomCourt(tt)}</span>
            </Lien>
          )}
          <span className="tb-prochain">
            Prochain briefing le {RYTHMES[rythme].prochaine}
          </span>
          <Lien className="lien-fleche tb-lien" href="/newsletter">
            Relire la newsletter
          </Lien>
        </section>

        <section
          className={`tb-case tb-verre tb-rdv ${teinte}`}
          aria-labelledby="h-rdv"
        >
          <h2 className="kicker" id="h-rdv">
            Rendez-vous
          </h2>
          <span className="score-big num">{rdvs.length}</span>
          <span className="stat-txt">
            {rdvs.length > 1
              ? 'rendez-vous déclarés ce mois-ci'
              : 'rendez-vous déclaré ce mois-ci'}
          </span>
          {tDernier && (
            <span className="dernier">
              Dernier : {tDernier.nom} · {client(dernier.client).nom}
            </span>
          )}
          <Lien className="lien-fleche tb-lien" href="/historique">
            Mes rendez-vous
          </Lien>
        </section>
      </div>

      <PiedMaquette />
    </Coque>
  );
}
