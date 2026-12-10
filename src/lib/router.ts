import { useEffect, useState } from 'react';

export type Route =
  | { name: 'landing' }
  | { name: 'login' }
  | { name: 'register' }
  | { name: 'dashboard' }
  | { name: 'upload' }
  | { name: 'evidence'; id: string }
  | { name: 'verify'; id: string }
  | { name: 'investigator' }
  | { name: 'audit' }
  | { name: 'audit-evidence'; id: string }
  | { name: 'profile' };

function parseHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [path, ...rest] = h.split('/');
  switch (path) {
    case '':
    case 'landing':
      return { name: 'landing' };
    case 'login':
      return { name: 'login' };
    case 'register':
      return { name: 'register' };
    case 'dashboard':
      return { name: 'dashboard' };
    case 'upload':
      return { name: 'upload' };
    case 'evidence':
      return rest[0] ? { name: 'evidence', id: rest[0] } : { name: 'dashboard' };
    case 'verify':
      return rest[0] ? { name: 'verify', id: rest[0] } : { name: 'dashboard' };
    case 'investigator':
      return { name: 'investigator' };
    case 'audit':
      return rest[0] ? { name: 'audit-evidence', id: rest[0] } : { name: 'audit' };
    case 'profile':
      return { name: 'profile' };
    default:
      return { name: 'landing' };
  }
}

export function navigate(route: Route) {
  let hash = '#/';
  switch (route.name) {
    case 'landing':
      hash = '#/';
      break;
    case 'evidence':
    case 'verify':
    case 'audit-evidence':
      hash = `#/${route.name}/${route.id}`;
      break;
    default:
      hash = `#/${route.name}`;
  }
  window.location.hash = hash;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parseHash());
  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
