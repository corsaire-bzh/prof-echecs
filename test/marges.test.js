// Les barres d'Android (heure en haut, touches en bas) ne doivent rien recouvrir : la page réserve la place que Capacitor mesure.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const text = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), css = text('src/style.css');
test('Capacitor donne sa mesure à la page', () => assert.equal(JSON.parse(text('capacitor.config.json')).plugins.SystemBars.insetsHandling, 'css'));
test('la mesure de Capacitor passe avant env(), et nulle part les deux ne s\'ajoutent', () => {
  const all = [css, ...readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => text(`src/${f}`))].join('\n');
  for (const [name, side] of [['haut', 'top'], ['bas', 'bottom']]) assert.ok(css.includes(`--${name}:var(--safe-area-inset-${side},env(safe-area-inset-${side},0px))`));
  assert.equal(all.match(/env\(safe-area/g).length, 2);
});
// Marge simulée : les calculs du style, avec 24 px en haut et 48 en bas, puis sans rien.
const px = (rule, haut, bas) => Function('max', `return ${rule.replace(/var\(--haut\)/g, haut).replace(/var\(--bas\)/g, bas).replace(/calc/g, '').replace(/px/g, '')}`)(Math.max);
test('avec les barres, chaque marge grandit exactement de leur hauteur', () => {
  const page = css.match(/#app\{[^}]*padding:(calc\([^)]*\)[^)]*\)) 14px (calc\([^)]*\)[^)]*\))/), bars = [...css.matchAll(/\.bar\{[^}]*?padding:\d+px 0 (calc\(var\(--bas\) \+ \d+px\))/g)].map((m) => m[1]);
  assert.equal(px(page[1], 24, 48) - px(page[1], 0, 0), 24); assert.equal(px(page[2], 24, 48) - px(page[2], 0, 0), 48);
  assert.equal(bars.length, 3); for (const b of bars) assert.equal(px(b, 24, 48) - px(b, 0, 0), 48, b);
  assert.equal(px(text('src/main.js').match(/calc\(var\(--bas\) \+ 12px\)/)[0], 24, 48), 60);
  assert.match(css, /dialog\{[^}]*max-height:calc\(100% - 40px - 2\*max\(var\(--haut\),var\(--bas\)\)\)/);
});
