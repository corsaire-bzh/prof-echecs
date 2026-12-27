// Sauvegarde de la progression dans un fichier, et restauration.
import { registerPlugin, Capacitor } from '@capacitor/core';
import { Chess } from 'chess.js';
import { KINDS } from './daily.js';
import { Game } from './game.js';
import { suggestLevel } from './progress.js';
import { collect, dueNow } from './review.js';

const APP = 'prof-echecs', VERSION = 1;
export const MAX = 3e6; // octets : une vraie progression en fait dix fois moins
const ONLINE = 'distance', BEFORE = 'avant-restauration';
// Jamais dans un fichier : les clés des parties à distance ouvrent ces parties, et la copie de secours doublerait la taille.
const PRIVATE = [ONLINE, BEFORE];

const OBJECT = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const TEXT = (v) => typeof v === 'string', NUMBER = (v) => Number.isFinite(v), YES_NO = (v) => typeof v === 'boolean', COUNT = (v) => Number.isInteger(v) && v >= 0;
const listOf = (ok) => (v) => Array.isArray(v) && v.every(ok), oneOf = (...list) => (v) => list.includes(v), orNull = (ok) => (v) => v === null || ok(v);
const UCI = (v) => TEXT(v) && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(v), COLUMN = (v) => TEXT(v) && /^[a-h]$/.test(v), COLOR = oneOf('w', 'b');
const FEN = (v) => { try { return TEXT(v) && !!new Chess(v); } catch { return false; } };
// Un objet dont chaque champ connu, s'il est là, a la bonne forme. `must` : champs obligatoires. Un champ inconnu est accepté : il vient d'une autre version.
const shape = (fields, must = []) => (v) => OBJECT(v) && must.every((k) => v[k] !== undefined) && Object.entries(fields).every(([k, ok]) => v[k] === undefined || ok(v[k]));

const HIDDEN = shape({ w: COLUMN, b: COLUMN }, ['w', 'b']);
const PLAYED = { id: TEXT, date: NUMBER, level: TEXT, color: COLOR, moves: listOf(UCI), ply: COUNT, resigned: YES_NO, takebacks: COUNT, hints: COUNT, series: orNull(TEXT), secret: orNull(HIDDEN), exposed: shape({ w: COUNT, b: COUNT }) };
const MOMENT = { ply: COUNT, fen: FEN, phase: TEXT, kind: TEXT, loss: NUMBER, theme: TEXT, text: TEXT, played: UCI, playedSan: TEXT, best: UCI, bestSan: TEXT, why: listOf(TEXT) };
const ANALYSIS = shape({
  accuracy: orNull(NUMBER), moments: listOf(shape(MOMENT, ['fen', 'loss'])), advice: listOf(shape({ text: TEXT, lesson: TEXT }, ['text'])),
  phases: (v) => OBJECT(v) && Object.values(v).every(shape({ moves: COUNT, accuracy: orNull(NUMBER), errors: COUNT })),
}, ['moments', 'phases', 'advice']);
const REVIEW = { m: shape(MOMENT, ['fen', 'loss']), color: COLOR, date: NUMBER, wins: COUNT, due: NUMBER, lesson: TEXT, step: TEXT };
// L'écran de jeu rejoue tous les coups, y compris ceux qu'on a annulés.
const playable = (v) => !!new Game(v) && !!new Game({ ...v, ply: v.moves?.length });
// Forme attendue des données connues. Les autres clés sont gardées telles quelles : une nouveauté est sauvegardée sans toucher à ce fichier.
const SHAPES = {
  partie: (v) => v === null || (shape(PLAYED)(v) && (v.ply === undefined || v.ply <= (v.moves?.length ?? 0)) && playable(v)),
  historique: listOf((r) => shape({ ...PLAYED, win: orNull(YES_NO), text: TEXT, friend: TEXT, analysis: orNull(ANALYSIS) }, ['id', 'moves'])(r) && r.id !== ''),
  revisions: listOf((x) => shape(REVIEW, ['m'])(x) && (x.lesson === undefined || x.step !== undefined)),
  lecons: listOf(TEXT),
  reglages: shape({ help: YES_NO, music: YES_NO, track: TEXT, level: TEXT, color: oneOf('w', 'b', 'r'), mode: TEXT, file: COLUMN }),
  etapes: (v) => OBJECT(v) && Object.values(v).every(shape({ i: COUNT, key: TEXT }, ['i', 'key'])),
  defi: (v) => shape({ day: COUNT, results: (r) => listOf(YES_NO)(r) && r.length <= KINDS.length, last: COUNT, streak: COUNT, best: COUNT })(v) && (v.day === undefined) === (v.results === undefined),
};
const snapshot = (storage) => Object.fromEntries(Array.from({ length: storage.length }, (_, i) => storage.key(i)).sort().map((k) => [k, storage.getItem(k)]));
const shared = (data) => Object.fromEntries(Object.entries(data).filter(([k]) => !PRIVATE.includes(k)));
const replaceAll = (storage, data) => { storage.clear(); for (const [k, v] of Object.entries(data)) storage.setItem(k, v); };

export const exportText = (storage, now = Date.now()) => JSON.stringify({ app: APP, version: VERSION, date: now, data: shared(snapshot(storage)) }, null, 1);
export const fileName = (now = new Date()) => `prof-echecs-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`;

const TOO_BIG = 'Ce fichier est trop gros pour être une sauvegarde de Prof d\'échecs.';
// Vérifie la taille avant de lire le contenu.
export async function readBackup(file) {
  if (file.size > MAX) throw new Error(TOO_BIG);
  return parseBackup(await file.text());
}
// Lit et vérifie un fichier sans rien modifier. Lève une erreur dont le message peut être montré au joueur.
export function parseBackup(text) {
  if (text.length > MAX) throw new Error(TOO_BIG);
  let file;
  try { file = JSON.parse(text); } catch { throw new Error('Ce fichier n\'est pas une sauvegarde de Prof d\'échecs, ou il est abîmé.'); }
  if (file?.app !== APP || !OBJECT(file.data)) throw new Error('Ce fichier n\'est pas une sauvegarde de Prof d\'échecs.');
  if (!(file.version <= VERSION)) throw new Error('Cette sauvegarde vient d\'une version plus récente de l\'appli. Mets l\'appli à jour d\'abord.');
  const values = {}, data = shared(file.data);
  try {
    for (const [k, v] of Object.entries(data)) {
      if (typeof v !== 'string') throw new Error(k);
      if (!Object.hasOwn(SHAPES, k)) continue;
      values[k] = JSON.parse(v);
      if (!SHAPES[k](values[k])) throw new Error(k);
    }
    // Ce que l'accueil calcule à l'ouverture : une donnée abîmée ne doit pas l'empêcher de s'afficher.
    const history = values.historique || [];
    suggestLevel(history); dueNow(collect(values.revisions || [], history));
  } catch (e) { console.warn('Sauvegarde refusée', e); throw new Error('Cette sauvegarde est abîmée. Ta progression actuelle n\'a pas changé.'); }
  return { date: file.date, data, games: values.historique?.length || 0, lessons: values.lecons?.length || 0 };
}

// Remplace toute la progression, sauf les parties à distance de ce téléphone. L'ancienne est gardée à part.
// `rescue` : l'accueil ne s'affiche plus. Une copie de secours déjà présente est alors la bonne : on ne la remplace pas.
// En cas d'échec (mémoire pleine), tout redevient exactement comme avant.
export function restore(storage, { data }, { rescue = false, now = Date.now() } = {}) {
  const before = snapshot(storage);
  const copy = rescue && previous(storage) ? before[BEFORE] : JSON.stringify({ date: now, data: shared(before) });
  try {
    storage.setItem(BEFORE, copy); // d'abord : sans place pour la copie, on ne touche à rien d'autre
    replaceAll(storage, { ...shared(data), ...(before[ONLINE] !== undefined && { [ONLINE]: before[ONLINE] }), [BEFORE]: copy });
  } catch (e) { replaceAll(storage, before); throw e; }
}
// La progression d'avant la dernière restauration : { date, data }, ou null.
export function previous(storage) {
  try { const v = JSON.parse(storage.getItem(BEFORE)); return OBJECT(v?.data) && Object.values(v.data).every(TEXT) ? v : null; } catch { return null; }
}
// Échange la progression actuelle et celle d'avant : rien n'est perdu.
export function putBack(storage) {
  const old = previous(storage);
  if (!old) throw new Error('Aucune progression d\'avant');
  restore(storage, old);
}

const Backup = registerPlugin('Backup');
// Renvoie false si le joueur ferme le choix du fichier sans enregistrer.
export async function saveFile(name, text) {
  if (Capacitor.isNativePlatform()) return (await Backup.save({ name, text })).saved;
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
// Sans filtre de type : certains téléphones ne reconnaissent pas les .json et les griseraient.
export const pickFile = () => new Promise((resolve) => {
  const input = document.createElement('input');
  input.type = 'file';
  input.onchange = () => resolve(input.files[0] || null); input.oncancel = () => resolve(null);
  input.click();
});
