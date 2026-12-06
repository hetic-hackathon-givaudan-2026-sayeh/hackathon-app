// Mode réel (par défaut) : tendances et scores du modèle data.
// L'autre mode, « maquette », remet le jeu de démonstration d'origine.
// Choix retenu dans localStorage ; ?reel=0 ou ?reel=1 le force (utile pour partager un lien).
const CLE = 'tp_mode_reel';

function lire(): boolean {
  const param = new URLSearchParams(location.search).get('reel');
  try {
    if (param === '1' || param === '0') localStorage.setItem(CLE, param);
    return localStorage.getItem(CLE) !== '0';
  } catch {
    return param !== '0';
  }
}

const actif = lire();

export const modeReelActif = (): boolean => actif;

// Bascule vers l'autre mode et recharge : tout le site repart sur les bonnes données.
export function basculerMode() {
  try {
    localStorage.setItem(CLE, actif ? '0' : '1');
  } catch {
    /* stockage indisponible : le paramètre d'URL prend le relais */
  }
  const url = new URL(location.href);
  url.searchParams.set('reel', actif ? '0' : '1');
  location.href = url.toString();
}

// Preuves suffisantes : confiance d'au moins 70 sur 100. En mode réel (démo), 50 : on montre le meilleur score disponible.
export const seuilConfiance = (): number => (actif ? 50 : 70);

// Tendance validée : durabilité d'au moins 75. En mode réel (démo), 50 : on montre les produits qui performent le mieux.
export const seuilValidee = (): number => (actif ? 50 : 75);
