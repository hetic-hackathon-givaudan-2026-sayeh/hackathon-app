import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { chargerDonneesData, etatDonnees } from './donnees/data-api';

const racine = ReactDOM.createRoot(document.getElementById('root')!);
const afficher = (version: string) =>
  racine.render(
    <React.StrictMode>
      <App key={version} />
    </React.StrictMode>,
  );

// Affichage immédiat avec le jeu de démonstration, puis les données du modèle data dès qu'elles arrivent
afficher('demo');
void chargerDonneesData().then((ok) => {
  // Re-rendu aussi quand le modèle a calculé sans preuves suffisantes, pour mettre à jour la pastille
  if (ok) afficher('data');
  else if (etatDonnees.calculees) afficher('data-sans-preuves');
});
