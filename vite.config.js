import { loadEnv } from 'vite';

// Politique de contenu : l'appli ne charge que ses propres fichiers, et ne parle qu'à son serveur de jeu.
// Garder la balise <head> telle quelle dans index.html : sur les vieilles WebView, Capacitor glisse son script juste après, donc avant cette politique.
export function policy(server, dev = false) {
  const net = ["'self'"];
  if (server) { const { origin } = new URL(server); net.push(origin, origin.replace(/^http/, 'ws')); }
  if (dev) net.push('ws://localhost:*'); // rechargement automatique de Vite
  return ["default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'", `connect-src ${net.join(' ')}`, "object-src 'none'", "base-uri 'none'", "form-action 'none'"].join('; ');
}
export default ({ mode, command }) => {
  const content = policy(loadEnv(mode, import.meta.dirname).VITE_SERVEUR, command === 'serve' && mode === 'development');
  return { base: './', plugins: [{ name: 'politique-de-contenu', transformIndexHtml: { order: 'pre', handler: (html) => html.replace('%CSP%', content) } }] };
};
