import { ICONES, LogoPulse } from '../composants';
import { Lien, useBody, useFeuilles } from '../lib/router';
import da from '../styles/da.css?inline';

type Tuile = {
  num: number;
  nom: string;
  icone: keyof typeof ICONES;
  href: string;
  action: string;
  active?: boolean;
};

const TUILES: Tuile[] = [
  {
    num: 1,
    nom: 'Commencer',
    icone: 'feed',
    href: '/tableau',
    action: 'Ouvrir mon espace',
    active: true,
  },
  {
    num: 2,
    nom: 'Configurer',
    icone: 'sliders',
    href: '/configuration',
    action: 'Régler ma veille',
  },
  {
    num: 3,
    nom: 'Prendre en main',
    icone: 'guide',
    href: '/prise-en-main',
    action: 'Lire le guide',
  },
];

export default function Accueil() {
  useFeuilles([da]);
  useBody('', 'TrendPulse · Bienvenue');

  return (
    <div className="accueil">
      <div className="aura aura-pulse accueil-fond" aria-hidden="true" />
      <header className="accueil-haut">
        <span className="marque">
          <span id="logo">
            <LogoPulse taille={36} />
          </span>
          TrendPulse
        </span>
      </header>

      <main className="accueil-centre">
        <h1 className="display">Votre veille en trois étapes.</h1>
        <nav className="tuiles" id="tuiles" aria-label="Les trois étapes">
          {TUILES.map((t) => (
            <Lien
              key={t.num}
              className={`tuile ${t.active ? 'active' : ''}`}
              href={t.href}
            >
              <span className="haut">
                <span className="icone">{ICONES[t.icone]}</span>
                <span className="kicker">0{t.num}</span>
              </span>
              <span className="nom">{t.nom}</span>
              <span className="etat">{t.action}</span>
            </Lien>
          ))}
        </nav>
      </main>
    </div>
  );
}
