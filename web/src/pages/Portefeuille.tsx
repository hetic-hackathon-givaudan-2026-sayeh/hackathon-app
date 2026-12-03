import {
  Coque,
  CycleCase,
  ICONES,
  Pastille,
  PiedMaquette,
  usePret,
} from '../composants';
import { NOMS_PAYS, SECTEURS, type Client } from '../donnees/base';
import { Lien, useBody, useFeuilles } from '../lib/router';
import { seuilConfiance } from '../lib/modeReel';
import * as TB from '../lib/tb';
import { client, fenetre, fmtDelai, rendezVous, useTP } from '../lib/tp';
import bento from '../styles/tableau-bento.css?inline';
import da from '../styles/da.css?inline';

type Rapprochement = ReturnType<typeof TB.rapprochements>[number];

// Une piste : la tendance rapprochée, son verdict, les scores du rapprochement, et ce qu'on peut faire.
function piste(cl: Client, { t, m, proposable }: Rapprochement) {
  const f = fenetre(t);
  const fait = TB.rendezVousDe(t.id, cl.id);
  let action;
  if (fait)
    action = (
      <>
        <span className="tb-fait">
          {ICONES.check}
          Rendez-vous déclaré le {fait.declare}
          {fait.prevu ? `, prévu le ${fait.prevu}` : ''}
        </span>
        <Lien className="lien-fleche" href="/historique">
          Le préparer
        </Lien>
      </>
    );
  else if (proposable)
    action = (
      <>
        <Lien className="btn sm" href={`/tendance?t=${t.id}#clients`}>
          Prendre rendez-vous
        </Lien>
        <span className="muted">
          Arrivée en {t.cible} · {fmtDelai(f)} · {f.cas} cas comparables ·
          confiance {f.confiance}
        </span>
      </>
    );
  else if (f.verdict === 'trop_tard')
    action = (
      <span className="muted">
        Trop tard avec un cycle de {f.cycle} mois : le cycle dépasse le délai
        estimé.
      </span>
    );
  else
    action = (
      <span className="tb-preuves">
        Preuves insuffisantes : confiance de {t.confiance.score} sur 100, pour
        un seuil de {seuilConfiance()}.
      </span>
    );
  return (
    <div className="pf-piste" key={t.id}>
      <div className="gauche">
        <Lien className="nom" href={`/tendance?t=${t.id}`}>
          {t.nom}
        </Lien>
        <Pastille cle={f.verdict} />
      </div>
      <div className="pf-scores">
        <span>
          <b className="num">{m.opp}</b>
          <span className="kicker">Opportunity</span>
        </span>
        <span>
          <b className="num">{m.fit}</b>
          <span className="kicker">Client Fit</span>
        </span>
      </div>
      <div className="pf-action">{action}</div>
    </div>
  );
}

function carte({ cl, r }: { cl: Client; r: Rapprochement[] }) {
  const marches = (cl.marches || []).map((m) => NOMS_PAYS[m] || m).join(', ');
  return (
    <article className="tb-case tb-verre pf-carte" key={cl.id}>
      <div className="pf-haut">
        <div className="stack" style={{ gap: 2 }}>
          <h2 className="h3">{cl.nom}</h2>
          <span className="pf-type">{cl.type || 'Client importé'}</span>
        </div>
        {cl.secteur && SECTEURS[cl.secteur] && (
          <span className="tag outline">{SECTEURS[cl.secteur]}</span>
        )}
      </div>
      {marches && <span className="pf-marches">Marchés : {marches}</span>}
      {r.length ? (
        <div className="pf-pistes">{r.map((x) => piste(cl, x))}</div>
      ) : (
        <p className="pf-sans">
          Aucune piste pour l’instant : aucune tendance suivie ne lui est
          rapprochée.
        </p>
      )}
    </article>
  );
}

export default function Portefeuille() {
  useTP();
  const pret = usePret();
  const ctx = TB.contexte();
  useFeuilles([da, bento]);
  useBody(
    `page-verre page-portefeuille theme-${ctx.edition}${pret ? ' tb-pret' : ''}`,
    'Mon portefeuille · TrendPulse (maquette de test)',
  );
  const ids = ctx.portefeuille;
  const domaines = (ctx.c ? ctx.c.domaines : ['fragrance' as const])
    .map((d) => SECTEURS[d])
    .join(', ');

  const meilleure = (x: { r: Rapprochement[] }) =>
    x.r[0] && x.r[0].proposable ? x.r[0].m.opp : -1;
  const fiches = ids
    .map((id) => ({ cl: client(id), r: TB.rapprochements(id) }))
    .sort((a, b) => meilleure(b) - meilleure(a));
  const avecPiste = fiches.filter((x) => x.r.some((r) => r.proposable)).length;
  const rdv = rendezVous().filter((r) => ids.includes(r.client)).length;

  return (
    <Coque
      actif="portefeuille"
      kicker={`Mon portefeuille · ${domaines}`}
      classeContenu="contenu tb"
    >
      <section className="tb-tete">
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="tb-titre">Vos clients</h1>
          <p className="tb-sous-titre" id="sous-titre">
            {ids.length ? (
              <>
                <b>
                  {ids.length} client{ids.length > 1 ? 's' : ''}
                </b>{' '}
                · {avecPiste} avec une piste à proposer · {rdv} rendez-vous
                déclaré{rdv > 1 ? 's' : ''}
              </>
            ) : (
              'Votre portefeuille est vide.'
            )}
          </p>
        </div>
        <div className="pf-actions">
          <CycleCase />
          <Lien className="btn ghost sm" href="/configuration">
            Gérer mes clients
          </Lien>
        </div>
      </section>

      <div className="pf-grille" id="grille">
        {ids.length ? (
          fiches.map(carte)
        ) : (
          <article
            className="tb-case tb-verre pf-carte"
            style={{ gridColumn: '1/-1' }}
          >
            <div className="banner attention">
              <div>
                <b>Pas de portefeuille.</b> Sans vos clients, TrendPulse ne peut
                pas vous dire à qui proposer une tendance.{' '}
                <Lien className="lien-fleche" href="/configuration">
                  Ajouter mes clients
                </Lien>
              </div>
            </div>
          </article>
        )}
      </div>

      <PiedMaquette />
    </Coque>
  );
}
