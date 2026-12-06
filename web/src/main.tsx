import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { BoutonMode } from './composants';
import { chargerDonneesData, etatDonnees } from './donnees/data-api';
import { recharger } from './lib/compte';
import { modeReelActif } from './lib/modeReel';

// Un compte est déjà ouvert : on relit ses clients, secteurs et rendez-vous
void recharger();

const racine = ReactDOM.createRoot(document.getElementById('root')!);
const afficher = (version: string) =>
  racine.render(
    <React.StrictMode>
      <App key={version} />
      <BoutonMode />
    </React.StrictMode>,
  );

// Mode réel : rien du jeu de démonstration avant l'arrivée des données du modèle
if (modeReelActif())
  racine.render(
    <>
      <p style={{ font: '14px monospace', padding: 24 }}>
        Chargement des données du modèle data…
      </p>
      <BoutonMode />
    </>,
  );
// Sinon, affichage immédiat avec le jeu de démonstration, puis les données du modèle data dès qu'elles arrivent
else afficher('demo');
void chargerDonneesData().then((ok) => {
  // Re-rendu aussi quand le modèle a calculé sans preuves suffisantes, pour mettre à jour la pastille
  if (ok) afficher('data');
  else if (etatDonnees.calculees) afficher('data-sans-preuves');
  else if (modeReelActif()) afficher('echec');
});
