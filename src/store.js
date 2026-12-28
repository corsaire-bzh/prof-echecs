import { isName } from '../serveur/src/commun.js';

const parse = (text, d) => { try { return JSON.parse(text) ?? d; } catch { return d; } };
const read = (k, d) => { try { return parse(localStorage.getItem(k), d); } catch { return d; } };
export const ENTRY_LIFE = 8 * 24 * 3600e3; // 24 heures d'invitation, puis 7 jours de partie
const array = (v) => (Array.isArray(v) ? v : []);
// Renvoie vrai si c'est enregistré.
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { console.error('Sauvegarde impossible', e); return false; } };
// Modifie une rubrique en une seule lecture. Si elle échoue, rien n'est écrit : une rubrique vide remplacerait la vraie.
// Tout ce qui est écrit à partir de ce qui était enregistré passe par ici, jamais par une lecture puis une écriture séparées.
const change = (k, d, fn) => { let text; try { text = localStorage.getItem(k); } catch (e) { console.error('Mémoire illisible', e); return false; } return write(k, fn(parse(text, d))); };
const recent = (list) => list.sort((a, b) => b.date - a.date).slice(0, 60);
const withDefaults = (v) => ({ help: true, music: true, track: 'guitare', level: 'premiers', color: 'w', ...v });
const cleanOnline = (v) => ({ ...v, name: isName(v?.name) ? v.name : '', games: array(v?.games).filter((g) => g && typeof g.code === 'string' && typeof g.token === 'string') });
// Une date dans le futur vient d'une horloge remise à l'heure : la clé reste bonne.
const cleanEntries = (v) => { const now = Date.now(); return array(v).filter((x) => x && typeof x.code === 'string' && typeof x.token === 'string' && Number.isFinite(x.at) && now - x.at < ENTRY_LIFE); };
export const store = {
  get game() { return read('partie', null); }, set game(v) { write('partie', v); },
  get history() { return read('historique', []); },
  // Une partie déjà enregistrée garde ce que `r` ne dit pas, comme son analyse.
  saveRecord(r) { return change('historique', [], (list) => recent([{ ...list.find((x) => x.id === r.id), ...r }, ...list.filter((x) => x.id !== r.id)])); },
  // Une partie déjà enregistrée ne change pas.
  addRecord(r) { return !!this.record(r.id) || change('historique', [], (list) => (list.some((x) => x.id === r.id) ? list : recent([r, ...list]))); },
  record(id) { return this.history.find((r) => r.id === id); },
  get reviews() { return read('revisions', []); }, changeReviews(fn) { change('revisions', [], fn); },
  get daily() { return read('defi', {}); }, changeDaily(fn) { return change('defi', {}, fn); },
  get lessons() { return read('lecons', []); }, finishLesson(id) { return change('lecons', [], (list) => [...new Set([...list, id])]) || this.lessons.includes(id); },
  // Jeu à distance : { name, games: [{ code, token, color, foe, count, over, mine, wait, ask, refused, recorded, no, since }] }.
  // `no` et `since` : le numéro de la partie dans la liste et son début, pour distinguer deux parties contre le même copain.
  // `recorded` : la dernière manche rangée dans l'historique. Elle n'y revient plus, même sortie des 60 dernières.
  get online() { return cleanOnline(read('distance', null)); }, set online(v) { write('distance', v); }, changeOnline(fn) { change('distance', null, (v) => fn(cleanOnline(v))); },
  // Codes envoyés dont la réponse n'est pas encore arrivée : [{ code, token, at }], `at` : dernier envoi. Avec la même clé, le serveur reconnaît le joueur.
  get entries() { return cleanEntries(read('entree', null)); }, set entries(v) { write('entree', v); }, changeEntries(fn) { change('entree', null, (v) => fn(cleanEntries(v))); },
  // Étape où chaque leçon a été quittée : { [leçon]: { i, key } }.
  // `d` : ce qui est rendu si la lecture échoue.
  readSteps(d = {}) { try { return parse(localStorage.getItem('etapes'), {}); } catch { return d; } },
  saveStep(id, at) { change('etapes', {}, (all) => { if (at) all[id] = at; else delete all[id]; return all; }); },
  get settings() { return withDefaults(read('reglages', {})); }, changeSettings(fn) { change('reglages', {}, (v) => fn(withDefaults(v))); },
};
