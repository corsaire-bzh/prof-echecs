// Les deux boutons de la boîte « Réglages » : sauvegarder la progression, la restaurer.
import { exportText, fileName, pickFile, previous, putBack, readBackup, restore, saveFile } from './backup.js';
import { store } from './store.js';
import { btn, h, sheet } from './ui.js';

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const day = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const content = (games, lessons) => `${plural(games, 'partie')} et ${plural(lessons, 'leçon')} terminée${lessons > 1 ? 's' : ''}`;

const FAMILY = 'Choisis avec un parent une sauvegarde faite par toi ou ta famille.';
export function backupRows() {
  const note = h('p', { class: 'soft', 'aria-live': 'polite' });
  // Sous les boutons, donc souvent hors de l'écran : on y amène le joueur.
  const say = (text) => { note.textContent = text; note.scrollIntoView({ block: 'center' }); };
  const save = async () => {
    try { if (await saveFile(fileName(), exportText(localStorage))) say('Progression sauvegardée. Garde ce fichier en lieu sûr, par exemple sur Google Drive.'); }
    catch (e) { console.error(e); say('La sauvegarde n\'a pas pu être enregistrée. Essaie un autre dossier.'); }
  };
  const load = async () => {
    const file = await pickFile();
    if (!file) return;
    try {
      const backup = await readBackup(file);
      sheet('Remplacer ta progression ?', [
        ['Annuler', null, 'go'],
        ['Remplacer', () => {
          try { restore(localStorage, backup); location.reload(); }
          catch (e) { console.error(e); if (e.partial) location.reload(); else say('La restauration a échoué. Ta progression actuelle n\'a pas changé.'); }
        }],
      ], [`Le fichier du ${day(backup.date)} contient ${content(backup.games, backup.lessons)}.`, `Il remplacera ta progression actuelle : ${content(store.history.length, store.lessons.length)}.`]);
    } catch (e) { say(e.message); }
  };
  return [h('div', { class: 'stack', style: 'margin-top:10px' },
    h('button', { class: 'row i-garder', onclick: save }, h('span', {}, 'Sauvegarder ma progression', h('small', {}, 'Dans un fichier, à garder ou à passer sur un autre téléphone')), h('em', {}, 'Sauver')),
    h('button', { class: 'row i-reprendre', onclick: () => sheet('Restaurer une progression', [['Choisir le fichier', load, 'go'], ['Annuler']], [FAMILY]) }, h('span', {}, 'Restaurer une progression', h('small', {}, 'Depuis un fichier sauvegardé')), h('em', {}, 'Choisir'))), note];
}
// La mémoire est illisible, ou une restauration n'est pas encore défaite : pas d'accueil avant, car ce qui serait joué d'ici là serait perdu.
export function unfinishedScreen(root) {
  root.replaceChildren(h('h1', {}, 'Prof d\'échecs'), h('p', {}, 'Le téléphone n\'arrive pas à lire ta progression, ou à la remettre en place. Je n\'ai rien effacé.'),
    h('p', {}, 'Attends un peu, ou libère de la mémoire sur le téléphone, puis réessaie.'), h('div', { class: 'stack', style: 'margin-top:18px' }, btn('Réessayer', () => location.reload(), 'go')));
}
// Écran de secours, quand la progression enregistrée empêche l'accueil de s'afficher. Il ne lit rien d'autre et n'efface rien de lui-même.
export function rescueScreen(root) {
  const note = h('p', { class: 'soft', role: 'alert' }), old = previous(localStorage);
  const attempt = async (work) => {
    try { if (await work() !== false) { location.hash = ''; location.reload(); } }
    catch (e) { console.error(e); if (e.partial) location.reload(); note.textContent = /sauvegarde/.test(e.message) ? e.message : 'Cela n\'a pas marché. Rien n\'a été effacé.'; }
  };
  const load = async () => { const file = await pickFile(); if (!file) return false; restore(localStorage, await readBackup(file), { rescue: true }); };
  root.replaceChildren(h('h1', {}, 'Prof d\'échecs'), h('p', {}, 'L\'accueil n\'arrive pas à lire ta progression. Rien n\'a été effacé.'), h('p', {}, `Pour restaurer un fichier : ${FAMILY[0].toLowerCase()}${FAMILY.slice(1)}`), h('div', { class: 'stack', style: 'margin-top:18px' },
    old && btn(`Remettre la progression d'avant (${day(old.date)})`, () => attempt(() => putBack(localStorage)), 'go'),
    btn('Restaurer un fichier', () => attempt(load), old ? '' : 'go'), btn('Réessayer', () => location.reload())), note);
}
