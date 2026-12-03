// Mode réel complet, réservé à l'équipe : ?reel=1 l'active, ?reel=0 le coupe, localStorage le garde.
const CLE = 'tp_mode_reel';

function lire(): boolean {
  try {
    const p = new URLSearchParams(location.search).get('reel');
    if (p === '1') localStorage.setItem(CLE, '1');
    if (p === '0') localStorage.removeItem(CLE);
    return localStorage.getItem(CLE) === '1';
  } catch {
    return new URLSearchParams(location.search).get('reel') === '1';
  }
}

const actif = lire();

export const modeReelActif = (): boolean => actif;
