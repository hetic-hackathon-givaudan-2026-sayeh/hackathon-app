// Navigation sans rechargement entre les pages (/, /tableau, /tendance?t=…).
// Les anciennes adresses de la maquette en « .html » restent acceptées.
import {
  useLayoutEffect,
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type MouseEvent,
} from 'react';

const EVT = 'tp-route';

export function naviguer(href: string, remplacer = false) {
  const avant = location.pathname + location.search;
  if (remplacer) history.replaceState(null, '', href);
  else history.pushState(null, '', href);
  window.dispatchEvent(new Event(EVT));
  const apres = location.pathname + location.search;
  if (location.hash) {
    requestAnimationFrame(() =>
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ block: 'start' }),
    );
  } else if (avant !== apres) window.scrollTo(0, 0);
}

const lireUrl = () => location.pathname + location.search + location.hash;

export function useRoute() {
  const url = useSyncExternalStore((cb) => {
    window.addEventListener(EVT, cb);
    window.addEventListener('popstate', cb);
    return () => {
      window.removeEventListener(EVT, cb);
      window.removeEventListener('popstate', cb);
    };
  }, lireUrl);
  const u = new URL(url, location.origin);
  const page =
    u.pathname.replace(/^\//, '').replace(/\.html$/, '') || 'accueil';
  return { page: page === 'index' ? 'accueil' : page, params: u.searchParams };
}

type LienProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export function Lien({ href, onClick, ...reste }: LienProps) {
  const clic = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      reste.target ||
      reste.download !== undefined
    )
      return;
    e.preventDefault();
    naviguer(href);
  };
  return <a href={href} onClick={clic} {...reste} />;
}

// Chaque page charge ses propres feuilles, comme dans la maquette : la newsletter
// a son thème sombre autonome, l'outil a sa DA claire.
export function useFeuilles(feuilles: string[]) {
  const cle = feuilles.join('\u0000');
  useLayoutEffect(() => {
    const els = cle.split('\u0000').map((css) => {
      const el = document.createElement('style');
      el.textContent = css;
      document.head.appendChild(el);
      return el;
    });
    return () => els.forEach((el) => el.remove());
  }, [cle]);
}

export function useBody(classes: string, titre: string) {
  useLayoutEffect(() => {
    document.body.className = classes;
    document.title = titre;
  }, [classes, titre]);
}
