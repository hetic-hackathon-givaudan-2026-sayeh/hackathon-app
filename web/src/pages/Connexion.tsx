import { ChipLive, Logo } from '../composants';
import { naviguer, useBody, useFeuilles } from '../lib/router';
import { connecter } from '../lib/tp';
import da from '../styles/da.css?inline';

export default function Connexion({ suite }: { suite: string | null }) {
  useFeuilles([da]);
  useBody('', 'Connexion · TrendPulse (maquette de test)');

  const continuer = () => {
    connecter();
    // Seules les pages de l'application sont acceptées comme destination.
    const sure =
      suite && /^\/[a-z-]+(\?[a-z]=[a-z-]+)?$/.test(suite) ? suite : '/tableau';
    naviguer(sure, true);
  };

  return (
    <main className="centre">
      <section className="aura aura-pulse connexion">
        <div className="carte-blanche">
          <span id="logo">
            <Logo taille={48} />
          </span>
          <span className="kicker">TrendPulse</span>
          <h1 className="h2" style={{ fontSize: 26 }}>
            Connectez-vous pour continuer
          </h1>
          <p className="muted">
            Vos clients et le détail des tendances ne s'affichent qu'une fois
            connecté.
          </p>
          <button
            className="btn"
            type="button"
            id="connexion"
            style={{ width: '100%', height: 46 }}
            onClick={continuer}
          >
            Se connecter avec mon compte d'entreprise
          </button>
          <p className="small muted">
            Connexion simulée pour le test : aucun identifiant n'est demandé ni
            envoyé.
          </p>
        </div>
        <ChipLive court={false} />
      </section>
    </main>
  );
}
