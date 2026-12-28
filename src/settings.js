// La roue de l'accueil ouvre la boîte « Réglages » : la musique, puis la progression à sauvegarder ou à restaurer.
import { backupRows } from './backup-ui.js';
import { CHOICES, choiceOf, setMusic, withChoice } from './music.js';
import { store } from './store.js';
import { h, icon, sheet } from './ui.js';

function musicRows() {
  const musics = h('div', { class: 'seg deux', role: 'group', 'aria-label': 'Musique' });
  const draw = () => musics.replaceChildren(...CHOICES.map(({ id, name }) => h('button', { 'aria-pressed': String(choiceOf(store.settings) === id), onclick: () => {
    store.changeSettings((s) => withChoice(s, id)); setMusic(store.settings); draw();
  } }, name)));
  draw();
  return musics;
}
export const openSettings = () => sheet('Réglages', [['Fermer', null, 'go']], [], [h('h3', {}, 'Musique'), musicRows(), h('h3', {}, 'Ma progression'), ...backupRows()]);
export const settingsButton = () => h('button', { class: 'icon roue', 'aria-label': 'Réglages : musique et progression', html: icon('gear'), onclick: openSettings });
