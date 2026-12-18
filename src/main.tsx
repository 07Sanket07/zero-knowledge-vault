
// Sync current page route to <html data-route="..."> for per-page animated themes
function syncRouteTheme() {
  const h = (window.location.hash || "#/").toLowerCase();
  let route = "vault";
  if (h.includes("login") || h.includes("auth")) route = "login";
  else if (h.includes("dashboard") || h.includes("admin")) route = "dashboard";
  else if (h.includes("investigator")) route = "investigator";
  else if (h.includes("audit")) route = "audit";
  document.documentElement.setAttribute("data-route", route);
}
syncRouteTheme();
window.addEventListener("hashchange", syncRouteTheme);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
