// « Faites-en votre jeu » : inviter les joueurs à modifier le code source, seuls, avec un parent ou avec une IA.
import { h, head } from './ui.js';

export const CODE = 'https://github.com/corsaire-bzh/prof-echecs';
export const GUIDE = `${CODE}/blob/main/MODE-D-EMPLOI.md`;
export const SERVER_GUIDE = `${CODE}/blob/main/MODE-D-EMPLOI-SERVEUR.md`;
const IDEAS = [
  ['Facile', 'Change les couleurs de l\'échiquier', 'src/style.css'],
  ['Facile', 'Ajoute un mot au lexique', 'src/main.js'],
  ['Moyen', 'Invente une leçon ou un défi', 'src/challenges.js'],
  ['Costaud', 'Crée un nouveau mode de jeu', 'src/game.js'],
];
const STEPS = [
  ['Trouve ton idée', 'Une seule, et petite pour commencer. Tu en ajouteras d\'autres après.'],
  ['Prends le code source', 'Sur un ordinateur, ouvre l\'adresse ci-dessous. Touche « Code », puis « Download ZIP ».'],
  ['Modifie-le', 'Tout seul, avec un parent, ou avec une IA. L\'IA, c\'est un adulte qui l\'utilise, avec son compte.'],
  ['Essaie ton jeu', 'Lance-le sur l\'ordinateur, puis sur un téléphone Android. Si ça casse, ce n\'est pas grave : reprends le code de départ.'],
];
const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);

export function yoursRow(go) {
  return h('button', { class: 'row i-crayon', onclick: () => go('yours') }, h('span', {}, 'Faites-en votre jeu', h('small', {}, 'Une idée ? Ajoute-la toi-même !')), h('em', {}, 'Créer'));
}
export function yoursScreen(root) {
  root.append(head('Faites-en votre jeu'),
    h('h1', {}, 'Invente la suite !'),
    h('p', {}, 'Il manque quelque chose à ce jeu ? Tu peux l\'ajouter ! Son code source, c\'est-à-dire le texte qui le fait marcher, est ouvert à tous. Prends-le, change-le, et ce jeu devient le tien.'),
    h('h2', {}, 'Comment faire'), h('ol', { class: 'steps' }, STEPS.map(([t, d], i) => h('li', {}, h('b', {}, t), h('span', { class: 'soft' }, d), i === 1 && link(CODE, CODE.replace('https://', ''))))),
    h('p', { class: 'quote' }, 'Le mode d\'emploi illustré te guide pas à pas, de la première couleur changée jusqu\'à ton propre défi. ', link(GUIDE, 'Ouvrir le mode d\'emploi')),
    h('h2', {}, 'Des idées pour commencer'), h('div', { class: 'stack' }, IDEAS.map(([level, t, file]) => h('div', { class: 'row' }, h('span', {}, t, h('small', {}, `À chercher dans ${file}`)), h('em', {}, level)))),
    h('h2', {}, 'Avec une IA'), h('p', {}, 'Un adulte lui donne le fichier à changer et lui dit, par exemple :'),
    h('p', { class: 'quote' }, '« Voici un fichier de mon jeu d\'échecs. Je voudrais ajouter un chronomètre. Fais-le étape par étape, et explique-moi ce que tu changes. »'),
    h('p', { class: 'soft' }, 'Une IA peut se tromper : essaie toujours le résultat. Il ne faut jamais lui donner ton nom, ton adresse, ton école, un mot de passe, une clé, un fichier .env, une sauvegarde ni un code de partie.'),
    h('h2', {}, 'À lire avec un parent'), h('ul', { class: 'steps' },
      h('li', {}, h('b', {}, 'Garde ce jeu-ci sur ton téléphone'), h('span', { class: 'soft' }, 'Ne le désinstalle pas : ta progression serait effacée. Donne à ta version un autre nom et un autre identifiant, et les deux jeux s\'installeront côte à côte. Le mode d\'emploi montre où les changer.')),
      h('li', {}, h('b', {}, 'Ta version peut être partagée'), h('span', { class: 'soft' }, 'La licence GNU GPL le permet. En échange, donne aussi ton code source, sous la même licence.')),
      h('li', {}, h('b', {}, 'Jouer à distance demande un serveur'), h('span', { class: 'soft' }, 'Dans ta version, il faudra installer le tien. Tout le reste marche sans. Pas de panique : c\'est gratuit sur Cloudflare, et le guide t\'explique tout, étape par étape, avec un parent.'), link(SERVER_GUIDE, 'Ouvrir le guide du serveur'))),
    h('p', { class: 'soft', style: 'margin-top:24px;text-align:center;font-size:14px' }, 'Codé par Claude Opus 5.6'));
}
