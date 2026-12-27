import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { CHOICES, choiceOf, nextChoice, TRACKS, withChoice } from '../src/music.js';

test('chaque musique est embarquée dans l\'appli', () => {
  for (const t of TRACKS) assert.ok(existsSync(new URL(`../public/${t.file}`, import.meta.url)), t.file);
});
test('les anciens réglages restent valables', () => {
  assert.equal(choiceOf({ music: true }), 'guitare');
  assert.equal(choiceOf({ music: false }), 'aucune');
  assert.equal(choiceOf({ music: true, track: 'inconnue' }), 'guitare');
});
test('choisir une musique garde les autres réglages', () => {
  const s = withChoice({ help: false, music: false, level: 'moyen' }, 'foret');
  assert.deepEqual(s, { help: false, music: true, level: 'moyen', track: 'foret' });
  assert.equal(choiceOf(withChoice(s, 'aucune')), 'aucune');
});
test('le menu de partie fait le tour des choix', () => {
  let id = CHOICES[0].id; const seen = [];
  for (let i = 0; i < CHOICES.length; i++) { seen.push(id); id = nextChoice(id); }
  assert.equal(new Set(seen).size, CHOICES.length); assert.equal(id, CHOICES[0].id);
});
