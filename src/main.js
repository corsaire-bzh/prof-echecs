import { aboutScreen } from './about.js';
import { repair } from './backup.js';
import { backupRows, rescueScreen, unfinishedScreen } from './backup-ui.js';
import { Board, pieceSvg } from './board.js';
import { dailyRow, dailyScreen } from './daily-screen.js';
import { dayOf } from './daily.js';
import { Engine } from './engine.js';
import { Game, LEVELS } from './game.js';
import { playIntro } from './intro.js';
import { analysisScreen, lessonScreen, lessonsScreen, momentScreen, nextLesson, progressOf, progressScreen, reviewScreen, reviewsDue } from './learn.js';
import { CHOICES, choiceOf, setMusic, withChoice } from './music.js';
import { friendScreen, friendsScreen, onlineRow } from './online-screen.js';
import { playScreen } from './play.js';
import { suggestLevel } from './progress.js';
import { store } from './store.js';
import { back, btn, h, head, sheet } from './ui.js';
import { yoursRow, yoursScreen } from './yours.js';

let engine;
const getEngine = () => {
  if (!engine || engine.failed) engine = new Engine(new Worker('engine/stockfish-19-lite-single.js'));
  return engine;
};
// Chaque page retient d'où elle vient (history.state.from). Une page remplacée garde l'origine de la précédente.
let here = null, kept = null;
const go = (route, replace) => {
  if (!replace) location.hash = route;
  else if (route !== location.hash.slice(1)) { kept = history.state; location.replace(`#${route}`); }
};
// Remonte à une page : en arrière si on en vient, pour ne pas l'empiler deux fois, sinon en remplaçant la page actuelle.
go.up = (route) => { if (history.state?.from === route) history.back(); else go(route, true); };

// Partie commencée et pas finie, ou null.
const current = () => { const saved = store.game, game = saved && new Game(saved); return game && !game.result && game.moves.length > 0 ? game : null; };
const moveNo = (game) => Math.floor(game.ply / 2) + 1;
function home(root) {
  root.className = 'home';
  const active = current(), next = nextLesson();
  root.append(h('h1', {}, 'Prof d\'échecs'), h('p', { class: 'soft' }, 'Joue, comprends tes erreurs, progresse.'), h('div', { class: 'stack', style: 'margin-top:18px' },
    active && btn('Reprendre la partie', () => go('play'), 'go'),
    btn('Nouvelle partie', () => go('new'), active ? '' : 'go'), dailyRow(go), onlineRow(go)));
  if (next) root.append(h('h2', {}, store.lessons.length ? 'Ta prochaine leçon' : 'Tu débutes ? Commence ici'), h('button', { class: 'row i-pion', onclick: () => go(`lesson/${next.id}`) }, h('span', {}, next.title, progressOf(next) && h('small', {}, progressOf(next))), h('em', {}, progressOf(next) ? 'Reprendre' : 'Ouvrir')));
  const { due } = reviewsDue();
  if (due) root.append(h('div', { class: 'stack', style: 'margin-top:10px' }, h('button', { class: 'row i-refaire', onclick: () => go('review') }, h('span', {}, 'Revois tes erreurs', h('small', {}, `${due} position${due > 1 ? 's' : ''} à rejouer`)), h('em', {}, 'Jouer'))));
  root.append(h('h2', {}, 'Apprendre'), h('div', { class: 'stack' }, [['lessons', 'Leçons', 'Bases, ouverture, milieu de jeu, finale, défis', 'livre'], ['progress', 'Mes progrès', 'Parties, analyses, erreurs fréquentes', 'marches'], ['words', 'Lexique', 'Les mots des échecs, expliqués simplement', 'bulle']]
    .map(([r, t, s, i]) => h('button', { class: `row i-${i}`, onclick: () => go(r) }, h('span', {}, t, h('small', {}, s))))));
  root.append(h('h2', {}, 'Inventer'), yoursRow(go));
  const musics = h('div', { class: 'seg', style: 'grid-template-columns:1fr 1fr', role: 'group', 'aria-label': 'Musique' });
  const drawMusics = () => musics.replaceChildren(...CHOICES.map(({ id, name }) => h('button', { style: 'min-height:52px', 'aria-pressed': String(choiceOf(store.settings) === id), onclick: () => {
    store.changeSettings((s) => withChoice(s, id)); setMusic(store.settings); drawMusics();
  } }, name)));
  drawMusics();
  root.append(h('h2', {}, 'Réglages'), h('p', { class: 'soft' }, 'Musique'), musics, ...backupRows());
}
function newGame(root) {
  const advice = suggestLevel(store.history), opened = store.settings, s = { ...opened, level: advice.id };
  const modes = h('div', { class: 'seg' }), secret = h('div'), pick = h('div'), colors = h('div', { class: 'seg' });
  s.file ||= 'd';
  const board = new Board(pick, () => {});
  pick.addEventListener('click', (e) => { const sq = board.at(e); if (sq?.[1] === '2') { s.file = sq[0]; draw(); } });
  secret.append(h('p', { class: 'soft' }, 'Un de tes pions est en secret une dame, et le professeur n\'y voit qu\'un pion. Lui aussi en cache une ! Touche le pion de ton choix.'), pick);
  const levels = h('div', { class: 'stack' });
  const draw = () => {
    modes.replaceChildren(...[['normal', 'Classique'], ['cachee', 'Dame cachée']].map(([m, n]) => h('button', { 'aria-pressed': String((s.mode || 'normal') === m), onclick: () => { s.mode = m; draw(); } }, n)));
    secret.hidden = s.mode !== 'cachee';
    const g = new Game({ secret: { w: s.file, b: 'a' } });
    board.set({ fen: g.view('w'), last: [`${s.file}2`] });
    colors.replaceChildren(...[['w', 'Blancs', pieceSvg('w', 'k')], ['b', 'Noirs', pieceSvg('b', 'k')], ['r', 'Au hasard', pieceSvg('w', 'n')]].map(([c, n, svg]) => h('button', { 'aria-pressed': String(s.color === c), html: `${svg}${n}`, onclick: () => { s.color = c; draw(); } })));
    levels.replaceChildren(...LEVELS.map((l) => h('button', { class: 'row', 'aria-pressed': String(s.level === l.id), onclick: () => { s.level = l.id; draw(); } }, h('span', {}, l.name, h('small', {}, l.note)), l.id === advice.id ? h('em', {}, 'Conseillé') : '')));
  };
  draw();
  const start = () => {
    // Seulement ce qui a changé ici : les autres réglages ont pu être mal lus à l'ouverture.
    store.changeSettings((now) => ({ ...now, ...Object.fromEntries(Object.entries(s).filter(([k, v]) => v !== opened[k])) }));
    const color = s.color === 'r' ? 'wb'[Math.floor(Math.random() * 2)] : s.color, hers = 'abcdefgh'[Math.floor(Math.random() * 8)];
    const game = new Game({ level: s.level, color, secret: s.mode === 'cachee' ? (color === 'w' ? { w: s.file, b: hers } : { w: hers, b: s.file }) : null });
    // Relie ses reprises, et elles seules : deux parties qui commencent pareil restent deux parties.
    game.series = game.id;
    store.game = game.toJSON();
    go('play', true);
  };
  const ask = () => {
    let game = null;
    try { game = current(); } catch (e) { console.error(e); } // abîmée : rien à reprendre
    if (!game) return start();
    sheet('Remplacer ta partie ?', [['Garder ma partie', () => go.up('play'), 'go'], ['Commencer une nouvelle partie', start]], [`Tu as une partie en cours, au coup ${moveNo(game)}. Si tu en commences une nouvelle, tu ne pourras plus la reprendre.`]);
  };
  root.append(head('Nouvelle partie'), h('h2', {}, 'Mode de jeu'), modes, secret, h('h2', {}, 'Tu joues les'), colors, h('h2', {}, 'Niveau du professeur'), h('p', { class: 'soft' }, advice.why), levels,
    h('div', { style: 'position:sticky;bottom:0;padding:12px 0 calc(env(safe-area-inset-bottom) + 12px);background:var(--bg);margin-bottom:-14px' }, btn('Commencer', ask, 'go')));
}
const WORDS = [
  ['Échec', 'Ton roi est attaqué. Tu dois réagir tout de suite.'], ['Échec et mat', 'Le roi est attaqué et ne peut pas s\'en sortir : la partie est finie.'], ['Pat', 'Le joueur n\'est pas en échec mais n\'a aucun coup légal. La partie est nulle.'],
  ['Roque', 'Le roi avance de deux cases vers une tour, et la tour passe de l\'autre côté. Possible si aucun des deux n\'a bougé, si la voie est libre, et si le roi n\'est pas en échec et ne traverse pas de case attaquée.'],
  ['Prise en passant', 'Un pion vient d\'avancer de deux cases et se retrouve à côté du tien : tu peux le prendre comme s\'il n\'avait avancé que d\'une. Seulement au coup suivant.'], ['Promotion', 'Un pion arrivé au bout devient une dame, une tour, un fou ou un cavalier.'],
  ['En prise', 'Une pièce que l\'adversaire peut prendre en y gagnant.'], ['Fourchette', 'Une pièce en attaque deux en même temps.'], ['Clouage', 'Une pièce ne peut pas bouger sans exposer une pièce plus importante derrière elle.'], ['Développer', 'Sortir ses cavaliers et ses fous de leur case de départ.'],
  ['Pion passé', 'Un pion qu\'aucun pion adverse ne peut plus arrêter.'], ['Opposition', 'Les deux rois se font face, une case entre eux. Celui qui doit jouer est gêné.'], ['Elo', 'Un nombre qui mesure le niveau d\'un joueur. Un joueur de club tourne souvent entre 1200 et 1800, un maître dépasse 2200.'],
];
function words(root) {
  root.append(head('Lexique'), h('dl', {}, WORDS.flatMap(([t, d]) => [h('dt', {}, t), h('dd', {}, d)])),
    h('div', { class: 'stack', style: 'margin-top:28px' }, h('button', { class: 'row', onclick: () => go('about') }, h('span', {}, 'À propos et licences', h('small', {}, 'Stockfish, chess.js, Capacitor, lettres, sons')), h('em', {}, 'Ouvrir'))));
}

const ROUTES = { '': home, new: newGame, play: (r, ...a) => (store.game ? playScreen(r, ...a) : go('new', true)), lessons: lessonsScreen, lesson: lessonScreen, progress: progressScreen, analysis: analysisScreen, moment: momentScreen, review: reviewScreen, daily: dailyScreen, friends: friendsScreen, friend: friendScreen, words, about: aboutScreen, yours: yoursScreen };
let leave, unfinished = false;
function render() {
  if (!history.state) history.replaceState(kept || { from: here }, '');
  kept = null; here = location.hash.slice(1);
  leave?.(); document.querySelectorAll('dialog').forEach((d) => d.close());
  const [name, ...args] = location.hash.slice(1).split('/');
  const root = document.getElementById('app');
  root.replaceChildren(); root.className = ''; scrollTo(0, 0);
  leave = null;
  if (unfinished) { unfinishedScreen(root); return; }
  try {
    const l = (ROUTES[name] || home)(root, getEngine, go, ...args);
    leave = typeof l === 'function' ? l : null;
  } catch (e) {
    console.error(e);
    if (!ROUTES[name] || !name) return rescueScreen(root);
    root.replaceChildren(head('Prof d\'échecs'), h('p', {}, 'Cet écran n\'a pas pu s\'ouvrir. Rien n\'a été effacé.'), btn('Accueil', () => go('', true), 'go'));
  }
}
addEventListener('hashchange', render);
// L'appli peut rester ouverte la nuit : au retour, l'accueil montre le défi du nouveau jour.
let shownDay = dayOf();
addEventListener('visibilitychange', () => {
  if (document.hidden || shownDay === dayOf()) return;
  shownDay = dayOf();
  if (!location.hash.slice(1)) render();
});
try { unfinished = !repair(localStorage); } catch (e) { console.error(e); unfinished = true; }
render();
// Vidéo de démarrage : une seule fois par ouverture de l'appli, pas quand la page se recharge. La musique du jeu attend sa fin.
let intro = null;
const startMusic = () => { intro = null; setMusic(store.settings); };
let seen = true;
try { seen = !!sessionStorage.getItem('intro'); sessionStorage.setItem('intro', '1'); } catch (e) { console.error(e); }
if (seen || unfinished) startMusic();
else {
  try { intro = playIntro({ muted: choiceOf(store.settings) === 'aucune' }); intro.done.then(startMusic); } catch (e) { console.error(e); startMusic(); }
}

// Appelé par le bouton Retour d'Android (MainActivity). Renvoie false sur l'accueil.
window.appBack = () => {
  if (intro) { intro.skip(); return true; }
  const d = document.querySelector('dialog[open]');
  if (d) { d.close(''); return true; }
  if (!location.hash.slice(1)) return false;
  back();
  return true;
};
