import { useState, type FormEvent } from 'react';
import { LogoPulse } from '../composants';
import { ouvrirSession } from '../lib/compte';
import { naviguer, useBody, useFeuilles } from '../lib/router';
import da from '../styles/da.css?inline';

export default function Connexion({ suite }: { suite: string | null }) {
  useFeuilles([da]);
  useBody('', 'Connexion · TrendPulse');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  async function continuer(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      await ouvrirSession(nom.trim(), email.trim());
      // Seules les pages de l'application sont acceptées comme destination.
      const sure =
        suite && /^\/[a-z-]+(\?[a-z]=[a-z-]+)?$/.test(suite)
          ? suite
          : '/tableau';
      naviguer(sure, true);
    } catch (err) {
      setErreur(
        err instanceof Error && err.message
          ? err.message
          : 'Connexion impossible pour le moment.',
      );
      setEnvoi(false);
    }
  }

  return (
    <main className="centre connexion-page">
      <section className="connexion">
        <form className="carte-blanche" onSubmit={continuer}>
          <span id="logo">
            <LogoPulse taille={48} />
          </span>
          <span className="kicker">TrendPulse</span>
          <h1 className="h2" style={{ fontSize: 26 }}>
            Connectez-vous pour continuer
          </h1>
          <p className="muted">
            Votre nom et votre e-mail suffisent : vos clients, vos secteurs et
            vos propositions sont retrouvées à chaque connexion.
          </p>
          <div className="champ">
            <label htmlFor="cx-nom">Votre nom</label>
            <input
              className="saisie"
              id="cx-nom"
              type="text"
              autoComplete="name"
              required
              maxLength={100}
              value={nom}
              onChange={(e) => setNom(e.target.value)}
            />
          </div>
          <div className="champ">
            <label htmlFor="cx-email">Votre e-mail</label>
            <input
              className="saisie"
              id="cx-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {erreur && (
            <p role="alert" className="small" style={{ color: '#b3261e' }}>
              {erreur}
            </p>
          )}
          <button
            className="btn"
            type="submit"
            id="connexion"
            disabled={envoi}
            style={{ width: '100%', height: 46 }}
          >
            {envoi ? 'Connexion…' : 'Continuer'}
          </button>
          <p className="small muted">
            Version de démonstration : l'identification par nom et e-mail, sans
            mot de passe, n'est pas une connexion sécurisée. Toute personne qui
            connaît votre e-mail peut retrouver vos données.
          </p>
        </form>
      </section>
    </main>
  );
}
