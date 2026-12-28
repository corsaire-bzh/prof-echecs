// « À propos et licences » : les logiciels et les sons embarqués, avec le texte de leur licence.
import { h, head } from './ui.js';

// Le code source exact du moteur embarqué : l'étiquette v19.0.2, celle du paquet npm d'où viennent les fichiers de public/engine.
const SOURCE = 'https://github.com/nmrugg/stockfish.js/tree/v19.0.2';
const PARTS = [
  ['Stockfish.js 19.0.2', 'Moteur d\'échecs, version « lite » à un seul fil. Stockfish est un logiciel libre des développeurs de Stockfish, adapté par Nathan Rugg et Chess.com. Licence GNU GPL version 3.', 'engine/LICENSE-stockfish.txt', SOURCE],
  ['chess.js 1.4', 'Règles du jeu. Jeff Hlywa, licence BSD à deux clauses.', 'licences/chess.js.txt'],
  ['Capacitor 9', 'Fait tourner le jeu sur Android. Drifty Co., licence MIT.', 'licences/capacitor.txt'],
  ['AndroidX et Kotlin', 'Bibliothèques Android utilisées par Capacitor. Google et JetBrains, licence Apache 2.0.', 'licences/apache-2.0.txt'],
  ['Baloo 2', 'Lettres des titres et des boutons. The Baloo 2 Project Authors, licence SIL Open Font License 1.1.', 'licences/baloo2.txt'],
  ['Nunito', 'Lettres des textes. The Nunito Project Authors, licence SIL Open Font License 1.1.', 'licences/nunito.txt'],
  ['Sons FluidR3', 'Instruments des musiques du jeu. Frank Wen, licence MIT.', 'licences/fluidr3.txt'],
];
export function aboutScreen(root) {
  root.append(head('À propos et licences'), h('p', {}, 'Prof d\'échecs utilise ces logiciels, ces lettres et ces sons. Merci à leurs auteurs !'), ...PARTS.flatMap(([name, text, file, source]) => {
    const body = h('pre', { class: 'licence' }, 'Chargement…');
    let read = false;
    const box = h('details', { ontoggle: async () => {
      if (!box.open || read) return;
      try { const r = await fetch(file); if (!r.ok) throw new Error(r.status); body.textContent = await r.text(); read = true; } catch (e) { console.error(e); body.textContent = 'Le texte n\'a pas pu être lu.'; }
    } }, h('summary', {}, 'Lire la licence'), body);
    return [h('h2', {}, name), h('p', { class: 'soft' }, text), source && h('p', {}, 'Son code source : ', h('a', { href: source, target: '_blank', rel: 'noopener' }, source.replace('https://', ''))), box].filter(Boolean);
  }));
}
