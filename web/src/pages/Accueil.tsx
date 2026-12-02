import { ChipLive, ICONES, Logo } from '../composants';
import { Lien, useBody, useFeuilles } from '../lib/router';
import { avancement, deconnecter, reinitialiser, useTP } from '../lib/tp';
import da from '../styles/da.css?inline';

type Etape = {
  num: number;
  nom: string;
  icone: keyof typeof ICONES;
  href: string;
  ouverte: boolean;
  faite: boolean;
  a_faire: string;
  fait: string;
  verrou?: string;
  lecture?: boolean;
};

export default function Accueil() {
  useFeuilles([da]);
  useBody('', 'TrendPulse · Bienvenue (maquette de test)');
  useTP();
  const a = avancement();
  const etapes: Etape[] = [
    {
      num: 1,
      nom: 'Configurer',
      icone: 'sliders',
      href: '/configuration',
      ouverte: true,
      faite: a.config,
      a_faire: 'Commencer',
      fait: 'Fait',
    },
    {
      num: 2,
      nom: 'Lire la newsletter',
      icone: 'mail',
      href: '/newsletter',
      ouverte: a.config,
      faite: a.lu,
      a_faire: 'Ouvrir',
      fait: 'Lue',
      verrou: "Après l'étape 1",
      lecture: true,
    },
    {
      num: 3,
      nom: 'Prendre rendez-vous',
      icone: 'agenda',
      href: '/tableau',
      ouverte: a.lu,
      faite: a.rdv,
      a_faire: 'Ouvrir mon espace',
      fait: 'Rendez-vous pris',
      verrou: "Après l'étape 2",
    },
  ];
  // La tuile mise en avant : la première étape ouverte qui n'est pas encore faite.
  const active = etapes.find((e) => e.ouverte && !e.faite);

  return (
    <div className="accueil">
      <div className="aura aura-pulse accueil-fond" aria-hidden="true" />
      <header className="accueil-haut">
        <span className="marque">
          <span id="logo">
            <Logo taille={36} />
          </span>
          TrendPulse
        </span>
        <ChipLive />
      </header>

      <main className="accueil-centre">
        <h1 className="display">Votre veille en trois étapes.</h1>
        <nav className="tuiles" id="tuiles" aria-label="Les trois étapes">
          {etapes.map((e) => {
            const classe = !e.ouverte
              ? 'verrou'
              : e === active
                ? 'active'
                : e.faite
                  ? 'faite'
                  : '';
            const etat = !e.ouverte ? (
              e.verrou
            ) : e.faite ? (
              <>
                {ICONES.check} {e.fait}
              </>
            ) : (
              e.a_faire
            );
            const contenu = (
              <>
                <span className="haut">
                  <span className="icone">{ICONES[e.icone]}</span>
                  <span className="kicker">0{e.num}</span>
                </span>
                <span className="nom">{e.nom}</span>
                <span className="etat">{etat}</span>
              </>
            );
            if (!e.ouverte)
              return (
                <a
                  key={e.num}
                  className={`tuile ${classe}`}
                  aria-disabled="true"
                  tabIndex={-1}
                >
                  {contenu}
                </a>
              );
            // Ouvrir la newsletter simule l'arrivée de l'email : la session de l'outil se ferme.
            return (
              <Lien
                key={e.num}
                className={`tuile ${classe}`}
                href={e.href}
                onClick={e.lecture ? () => deconnecter() : undefined}
              >
                {contenu}
              </Lien>
            );
          })}
        </nav>
      </main>

      <footer className="accueil-bas">
        <button
          className="btn lien small"
          type="button"
          id="recommencer"
          onClick={() => reinitialiser()}
        >
          Recommencer la démo
        </button>
      </footer>
    </div>
  );
}
