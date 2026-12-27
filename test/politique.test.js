import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { policy } from '../vite.config.js';

test('politique de contenu : seulement l\'appli et son serveur', () => {
  const p = policy('https://exemple.workers.dev/');
  assert.match(p, /connect-src 'self' https:\/\/exemple\.workers\.dev wss:\/\/exemple\.workers\.dev;/);
  assert.match(p, /script-src 'self' 'wasm-unsafe-eval';/); assert.match(p, /object-src 'none'; base-uri 'none'/); assert.ok(!p.includes("'unsafe-eval'") && !p.includes('*'));
  assert.match(policy(''), /connect-src 'self';/);
});
test('la politique suit la balise <head>, où Capacitor glisse son script', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.indexOf('<head>') >= 0 && html.indexOf('<head>') < html.indexOf('%CSP%') && html.indexOf('%CSP%') < html.indexOf('<script'));
});
