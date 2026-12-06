import { LogoPulse } from '../composants';
import { Lien, useBody, useFeuilles } from '../lib/router';
import da from '../styles/da.css?inline';

const ETAPES = [
  [
    'Configurer votre veille',
    'Choisissez vos marchés, vos catégories et le rythme de la newsletter.',
  ],
  [
    'Suivre le tableau de bord',
    'Les tendances sont classées par score : les plus fortes remontent en tête.',
  ],
  [
    'Explorer le radar',
    'Le Live Trend Radar montre ce qui émerge maintenant, marché par marché.',
  ],
  [
    'Relier votre portefeuille',
    'Importez vos produits pour voir quelles tendances les concernent.',
  ],
  [
    'Recevoir la newsletter',
    'Chaque semaine, un résumé des signaux utiles arrive dans votre boîte.',
  ],
];

export default function PriseEnMain() {
  useFeuilles([da]);
  useBody('', 'TrendPulse · Prise en main');

  return (
    <div className="accueil">
      <div className="aura aura-pulse accueil-fond" aria-hidden="true" />
      <header className="accueil-haut">
        <Lien
          className="marque"
          href="/"
          style={{ color: 'inherit', textDecoration: 'none' }}
        >
          <LogoPulse taille={36} />
          TrendPulse
        </Lien>
      </header>

      <main className="accueil-centre">
        <h1 className="display">Prise en main.</h1>
        <ol className="guide-etapes">
          {ETAPES.map(([titre, texte], i) => (
            <li key={titre}>
              <span className="kicker">0{i + 1}</span>
              <span>
                <strong>{titre}</strong>
                <p>{texte}</p>
              </span>
            </li>
          ))}
        </ol>
        <Lien className="btn lien small" href="/">
          Retour à l'accueil
        </Lien>
      </main>
    </div>
  );
}
