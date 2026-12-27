import { isName } from '../serveur/src/commun.js';

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const array = (v) => (Array.isArray(v) ? v : []);
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.error('Sauvegarde impossible', e); } };
export const store = {
  get game() { return read('partie', null); }, set game(v) { write('partie', v); },
  get history() { return read('historique', []); },
  saveRecord(r) { write('historique', [r, ...this.history.filter((x) => x.id !== r.id)].sort((a, b) => b.date - a.date).slice(0, 60)); },
  record(id) { return this.history.find((r) => r.id === id); },
  get reviews() { return read('revisions', []); }, set reviews(v) { write('revisions', v); },
  get daily() { return read('defi', {}); }, set daily(v) { write('defi', v); },
  get lessons() { return read('lecons', []); }, finishLesson(id) { write('lecons', [...new Set([...this.lessons, id])]); },
  // Jeu à distance : { name, games: [{ code, token, color, foe, count, over, mine, wait, ask, refused }] }.
  get online() { const v = read('distance', {}); return { ...v, name: isName(v.name) ? v.name : '', games: array(v.games).filter((g) => g && typeof g.code === 'string' && typeof g.token === 'string') }; }, set online(v) { write('distance', v); },
  // Étape où chaque leçon a été quittée : { [leçon]: { i, key } }.
  get steps() { return read('etapes', {}); },
  saveStep(id, at) { const all = this.steps; if (at) all[id] = at; else delete all[id]; write('etapes', all); },
  get settings() { return { help: true, music: true, track: 'guitare', level: 'premiers', color: 'w', ...read('reglages', {}) }; }, set settings(v) { write('reglages', v); },
};
