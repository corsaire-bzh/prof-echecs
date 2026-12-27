// Partagé par l'appli et le serveur : pseudos et codes d'invitation.

// Sans 0, O, 1, I ni L, faciles à confondre. 31^8 codes possibles, soit environ 850 milliards.
export const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE = new RegExp(`^[${ALPHABET}]{8}$`);

export function newCode(random = (a) => crypto.getRandomValues(a)) {
  let code = '';
  // On écarte 248 à 255 pour que chaque lettre ait exactement la même chance.
  while (code.length < 8) for (const x of random(new Uint8Array(16))) if (x < 248 && code.length < 8) code += ALPHABET[x % 31];
  return code;
}
export const showCode = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;
// Retrouve le code dans ce que le joueur a tapé, ou dans l'invitation entière collée.
export function readCode(text) {
  const up = String(text).toUpperCase();
  const bare = up.replace(/[\s-]/g, '');
  if (CODE.test(bare)) return bare;
  const m = up.match(new RegExp(`(?<![A-Z0-9])([${ALPHABET}]{4})-([${ALPHABET}]{4})(?![A-Z0-9])`));
  return m ? m[1] + m[2] : null;
}
// Pseudos : un début et une fin pris dans ces listes, ou un surnom spécial. Rien de libre, pour qu'un pseudo ne puisse porter ni message, ni nom, ni contact.
// Dans les phrases, ne pas supposer de genre ni d'article : « As du clouage doit jouer », pas « au tour de… ».
export const STARTS = ['Pion', 'Tour', 'Fou', 'Cavalier', 'Dame', 'Reine', 'Roi', 'Grand maître', 'Maître', 'Champion', 'Championne', 'Stratège', 'Génie', 'As', 'Virtuose', 'Prodige',
  'Héros', 'Héroïne', 'Gardien', 'Gardienne', 'Capitaine', 'Chevalier', 'Tacticien', 'Tacticienne'];
// Jamais « SS » seul, ni nom de personnage ou d'œuvre existante.
export const ENDS = [
  ['Style manga', ['de rang S', 'de rang SSS', 'niveau max', 'forme finale', 'mode ultime', 'évolution ultime', 'puissance infinie', 'technique secrète', 'aura dorée']],
  ['Style échecs', ['de l\'échiquier', 'des 64 cases', 'du gambit', 'du roque', 'des finales', 'des ouvertures', 'du centre', 'du grand tournoi', 'à la défense de fer', 'à l\'attaque éclair', 'au plan parfait']],
  ['Style légende', ['de légende', 'de première classe', 'd\'exception', 'd\'élite', 'hors pair', 'au grand cœur', 'au cœur de lion', 'sans peur', 'au regard d\'aigle', 'à l\'esprit vif', 'au sang-froid', 'qui voit loin',
    'aux mille victoires', 'aux mille idées', 'de la victoire', 'en or', 'de diamant', 'de platine', 'de cristal', 'de feu', 'de lumière', 'du tonnerre', 'des étoiles', 'de haut vol']],
];
export const SPECIALS = [
  'Tour majestueuse', 'Tour imprenable', 'Tour infatigable', 'Tour étincelante', 'Fou de génie', 'Fou des diagonales', 'Fou aux grandes idées', 'Fou magnifique',
  'Cavalier intrépide', 'Cavalier étoilé', 'Cavalier au grand galop', 'Cavalier bondissant', 'Dame invincible', 'Dame étincelante', 'Dame stratège', 'Roi courageux', 'Roi de la tactique', 'Pion héroïque', 'Pion conquérant',
  'Grand maître en herbe', 'Maître de l\'ouverture', 'Maître de la tactique', 'Génie de la tactique', 'As de la fourchette', 'As du clouage', 'Étoile de l\'échiquier', 'Étoile du gambit', 'Légende des échecs', 'Légende du roque',
  'Virtuose de l\'attaque', 'Défense de fer', 'Attaque éclair', 'Coup de maître', 'Coup brillant', 'Tour bouclier absolu', 'Cavalier légendaire', 'Roi éveillé', 'Élu du gambit', 'Élue du gambit', 'Maître du roque secret', 'Boss final de l\'échiquier',
];
export const NAMES = [...STARTS.flatMap((x) => ENDS.flatMap(([, list]) => list).map((y) => `${x} ${y}`)), ...SPECIALS];
const KNOWN = new Set(NAMES);
export const isName = (x) => KNOWN.has(x);
export const FRIEND = 'Copain';
// Ce que voit l'adversaire : un ancien pseudo libre devient « Copain ».
export const shownName = (x) => (isName(x) ? x : FRIEND);
export function newName(not = '', random = Math.random) {
  const list = NAMES.filter((x) => x !== not);
  return list[Math.floor(random() * list.length)];
}
