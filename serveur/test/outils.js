// Vrai serveur lancé en local (wrangler dev), avec deux joueurs simulés qui passent par la connexion de l'appli.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join as path } from 'node:path';
import { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Link, createGame, joinGame, newToken } from '../../src/online.js';

export const LEO = 'Dame du gambit', TOM = 'Tour majestueuse', MAX = 'Fou de première classe';
const root = fileURLToPath(new URL('..', import.meta.url));
const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
export const until = async (what, cond, ms = 15000) => { const end = Date.now() + ms; for (;;) { const v = await cond(); if (v) return v; if (Date.now() > end) throw new Error(`Trop long : ${what}`); await new Promise((r) => setTimeout(r, 25)); } };
const servers = [];
export async function serve(vars = {}) {
  const port = await freePort(), dir = mkdtempSync(path(tmpdir(), 'echecs-')), inspector = await freePort();
  const args = ['node_modules/wrangler/bin/wrangler.js', 'dev', '--port', port, '--inspector-port', inspector, '--ip', '127.0.0.1', '--persist-to', dir, ...Object.entries({ EUROPE: 'non', ...vars }).flatMap(([k, v]) => ['--var', `${k}:${v}`])].map(String);
  const child = spawn(process.execPath, args, { cwd: root, detached: process.platform !== 'win32', stdio: 'ignore', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
  servers.push({ child, dir });
  const url = `http://127.0.0.1:${port}`;
  await until('démarrage du serveur', () => fetch(url).then((r) => r.status === 404, () => false), 60000);
  return { url, port };
}
// Réseau du téléphone : peut être coupé net, ou muet (paquets perdus sans que personne ne soit prévenu).
export async function network(target) {
  const socks = new Set(); let mode = 'ok';
  const srv = net.createServer((a) => {
    if (mode === 'coupe') return a.destroy();
    const b = net.connect(target, '127.0.0.1');
    for (const [x, y] of [[a, b], [b, a]]) { socks.add(x); x.on('data', (d) => { if (mode !== 'muet') y.write(d); }); x.on('close', () => { socks.delete(x); y.destroy(); }); x.on('error', () => {}); }
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}`, set(m) { mode = m; if (m === 'coupe') for (const s of socks) s.destroy(); }, close() { mode = 'coupe'; for (const s of socks) s.destroy(); srv.close(); } };
}
const links = [];
export function open(code, token, server) {
  const l = new Link({ code, token, server, onState: (s, r) => { if (r) l.refusals.push(r); }, onLink: (ok) => { l.up = ok; }, onGone: (e) => { l.gone = e ? 'ailleurs' : 'finie'; } });
  l.refusals = []; links.push(l); return l;
}
after(() => {
  links.forEach((l) => l.close());
  for (const { child, dir } of servers) { try { if (process.platform === 'win32') child.kill(); else process.kill(-child.pid); } catch { /* déjà arrêté */ } rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
});
// Deux joueurs reliés, invitation acceptée.
export async function pair(url, urlA = url, urlB = url) {
  const ta = newToken(), tb = newToken(), { code } = await createGame(LEO, 'w', ta, url);
  const a = open(code, ta, urlA); await until('attente', () => a.state); assert.equal(a.state.foe, null);
  const joined = await joinGame(code, TOM, tb, url); assert.equal(joined.foe, LEO); assert.equal(joined.color, 'b'); assert.equal(joined.ok, false);
  const b = open(code, tb, urlB);
  await until('demande vue', () => a.state.foe === TOM && b.state); a.act('accept');
  await until('les deux en ligne', () => a.state.ok && a.state.foeOnline && b.state.ok && b.state.foeOnline);
  return { a, b, code, ta, tb };
}
export const play = async (l, foe, u) => { const n = l.state.moves.length; l.move(u); await until(u, () => l.state.moves.length === n + 1 && foe.state.moves.length === n + 1 && !l.pending); };
