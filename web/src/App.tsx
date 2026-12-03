import { useEffect, useLayoutEffect } from 'react';
import { naviguer, useRoute } from './lib/router';
import { connecte, useTP } from './lib/tp';
import Accueil from './pages/Accueil';
import Configuration from './pages/Configuration';
import Connexion from './pages/Connexion';
import Historique from './pages/Historique';
import Newsletter from './pages/Newsletter';
import PriseEnMain from './pages/PriseEnMain';
import Portefeuille from './pages/Portefeuille';
import Radar from './pages/Radar';
import Tableau from './pages/Tableau';
import Tendance from './pages/Tendance';

// Pages de l'outil : on n'y entre qu'une fois connecté.
const PROTEGEES = new Set([
  'configuration',
  'tableau',
  'tendance',
  'radar',
  'portefeuille',
  'historique',
]);

function VersConnexion() {
  useLayoutEffect(() => {
    const suite = location.pathname.replace(/\.html$/, '') + location.search;
    naviguer(`/connexion?suite=${encodeURIComponent(suite)}`, true);
  }, []);
  return null;
}

export default function App() {
  useTP();
  const { page, params } = useRoute();

  // Reflet du verre : suit la souris sur la case survolée.
  useEffect(() => {
    const suivre = (e: PointerEvent) => {
      const v = (e.target as Element | null)?.closest?.(
        '.tb-verre',
      ) as HTMLElement | null;
      if (!v) return;
      const r = v.getBoundingClientRect();
      v.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
      v.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
    };
    document.addEventListener('pointermove', suivre, { passive: true });
    return () => document.removeEventListener('pointermove', suivre);
  }, []);

  if (PROTEGEES.has(page) && !connecte()) return <VersConnexion />;

  switch (page) {
    case 'connexion':
      return <Connexion suite={params.get('suite')} />;
    case 'configuration':
      return <Configuration />;
    case 'newsletter':
      return <Newsletter d={params.get('d')} />;
    case 'tableau':
      return <Tableau />;
    case 'tendance':
      return <Tendance key={params.get('t') ?? ''} id={params.get('t')} />;
    case 'radar':
      return <Radar />;
    case 'portefeuille':
      return <Portefeuille />;
    case 'prise-en-main':
      return <PriseEnMain />;
    case 'historique':
      return <Historique />;
    default:
      return <Accueil />;
  }
}
