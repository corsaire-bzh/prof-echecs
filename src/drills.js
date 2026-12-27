// Entraînement court pour les premiers niveaux : pièces en prise, sécurité, mats en un coup, développement.
import { opening } from './opening.js';

const pos = (fen, step, extra = {}) => opening('w', { fen, steps: [step], ...extra });
const line = (start, step, extra = {}) => opening('w', { start, steps: [step], ...extra });

export const DRILLS = [
  { id: 'gratuit', phase: 'entrainement', title: 'Gratuit ou piège ?', steps: [
    ...line('e4 e5 Nf3 Nf6 Nc3 Qe7 Bc4 Nxe4', { text: 'Le noir vient de prendre ton pion e4. Que réponds-tu ?', play: 'Nxe4', hint: 'Son cavalier est arrivé là où ton cavalier c3 regarde.', done: 'Un cavalier contre un pion : excellente affaire.' },
      { intro: 'Beaucoup de parties se gagnent simplement en prenant ce que l\'autre oublie. Mais il faut vérifier que ce n\'est pas un piège ! Six positions, une seule question : que peux-tu prendre ?' }),
    ...line('e4 e5 d3 Qg5', { text: 'La dame noire est sortie très tôt. Regarde bien toutes tes pièces.', play: 'Bxg5', hint: 'Ton pion d3 a ouvert la diagonale d\'un fou.', done: 'La dame ! Regarde toujours les longues diagonales, on les oublie facilement.' }),
    ...pos('r2q1rk1/ppp2ppp/2np1n2/4p3/4P1b1/2NP1N1P/PPP2PP1/R1BQ1RK1 w - - 0 1', { text: 'Le fou g4 est défendu par un cavalier. Peut-on le prendre quand même ?', play: 'hxg4', hint: 'Avec quelle pièce ? Un pion ne vaut qu\'un point.', done: 'Oui : même si le cavalier reprend, tu as échangé un pion contre un fou.' }),
    ...pos('r5k1/5ppp/8/3b4/8/7P/5PP1/3R2K1 w - - 0 1', { text: 'Le fou d5 n\'est pas défendu. Ton roi a une case de fuite en h2. Alors ?', play: 'Rxd5', hint: 'Vérifie : si la tour noire vient en a1, ton roi peut-il s\'échapper ?', done: 'Gratuit pour de vrai : après l\'échec en a1, ton roi va en h2.' }),
    ...pos('r5k1/5ppp/8/3b4/8/8/5PPP/3R2K1 w - - 0 1', { text: 'Presque la même position, mais ton roi est enfermé par ses pions. Si ta tour prend le fou, le noir joue Ta1 et te mate ! Prépare d\'abord une sortie à ton roi.', arrows: ['a8a1'], play: 'h3', also: ['h4', 'g3', 'f3'], hint: 'Avance un pion devant ton roi, par exemple h3.', done: 'Tu as évité le piège. Une seule petite différence change tout.' }),
    ...line('e4 e5 Nf3 d6 Bc4 Nc6 d4 Nxd4 Nxd4 exd4', { text: 'Les cavaliers ont été échangés et le noir a pris ton pion. Récupère-le.', play: 'Qxd4', hint: 'Ta dame est derrière, sur la même colonne.', done: 'Le compte est bon : une pièce et un pion chacun, et ta dame est active au centre.' },
      { end: 'La question à te poser à chaque coup : « Qu\'est-ce que je peux prendre, et qu\'est-ce qu\'il me répondra ? »' }),
  ] },
  { id: 'sauver', phase: 'entrainement', title: 'Attention, danger !', steps: [
    ...line('d4 d5 Nc3 c5 dxc5 d4', { text: 'Un pion attaque ton cavalier c3. Mets-le sur une bonne case.', arrows: ['d4c3'], play: 'Ne4', hint: 'Une case au centre, où rien ne l\'attaque.', done: 'Il est sauvé, et mieux placé qu\'avant.' },
      { intro: 'Cette fois, c\'est toi qui es menacé. À chaque position, trouve ce que le noir veut faire, puis réponds.' }),
    ...line('e4 e5 Bc4 b5', { text: 'Un pion attaque ton fou. La meilleure défense n\'est pas toujours la fuite…', arrows: ['b5c4'], play: 'Bxb5', hint: 'Ce pion est-il défendu ?', done: 'Quand une pièce est attaquée, regarde d\'abord si elle peut prendre l\'attaquant.' }),
    ...line('e4 e5 Qh5 Nc6 Bc4 g6', { text: 'Ta dame est attaquée par un pion. Mets-la à l\'abri, tout en gardant une menace sur f7.', arrows: ['g6h5'], play: 'Qf3', hint: 'Une case de la colonne f.', done: 'La dame est sauvée et vise encore f7. Mais remarque : la sortir trop tôt t\'a fait perdre un coup.' }),
    ...pos('r1bqkb1r/ppp2ppp/2n2n2/3pp3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 1', { text: 'Le pion d5 attaque ton fou et ton pion e4. Prends-le avec la pièce la moins chère.', arrows: ['d5c4', 'd5e4'], play: 'exd5', hint: 'Un pion vaut moins qu\'un fou ou un cavalier.', done: 'Ton fou est sauvé, et c\'est maintenant ton pion qui attaque un cavalier.' }),
    ...pos('3r2k1/5ppp/8/8/8/8/2R2PPP/6K1 w - - 0 1', { text: 'Le noir menace Td1, échec. Ta tour pourrait bloquer en c1, mais il la prendrait et ce serait mat. Pare le danger.', arrows: ['d8d1'], play: 'h3', also: ['h4', 'g3', 'g4', 'f3', 'Rc1', 'Kf1'], hint: 'Donne une case de fuite à ton roi, ou garde ta première rangée.', done: 'Bien. Dès que les tours sont dehors, pense à cette petite sortie pour ton roi.' },
      { end: 'Le réflexe : après chaque coup adverse, demande-toi « Pourquoi a-t-il joué ça ? » avant de penser à ton propre coup.' }),
  ] },
  { id: 'mat-un', phase: 'entrainement', title: 'Six mats en un coup', steps: [
    ...line('e4 e5 Bc4 Bc5 Qh5 Nf6', { text: 'Mat 1. Le noir a oublié une case très faible.', play: 'Qxf7#', hint: 'Ta dame et ton fou visent la même case.', done: 'Échec et mat.' },
      { intro: 'Le roi noir est perdu en un coup, six fois de suite. Cherche d\'abord tous les échecs possibles.' }),
    ...pos('3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1', { text: 'Mat 2. Le roi noir n\'a pas de case de fuite.', play: 'Rxd8#', hint: 'Une de tes tours peut prendre avec échec.', done: 'Échec et mat du couloir.' }),
    ...pos('6k1/R7/1R6/8/8/8/8/6K1 w - - 0 1', { text: 'Mat 3. Une tour garde déjà la septième rangée.', play: 'Rb8#', hint: 'L\'autre tour monte tout en haut.', done: 'Échec et mat avec l\'escalier.' }),
    ...pos('6k1/8/6K1/8/8/8/8/3Q4 w - - 0 1', { text: 'Mat 4. Ton roi garde trois cases à lui tout seul.', play: 'Qd8#', hint: 'Ta dame suit sa colonne jusqu\'au bout.', done: 'Échec et mat.' }),
    ...pos('r1bq1rk1/ppp2ppp/8/6N1/8/3Q4/PPP2PPP/6K1 w - - 0 1', { text: 'Mat 5. Attention, ta dame est attaquée. Mais tu as mieux que de fuir.', play: 'Qxh7#', hint: 'Ton cavalier g5 protège une case près du roi.', done: 'Échec et mat. Avant de fuir, cherche toujours s\'il y a un mat.' }),
    ...pos('6bk/7p/8/8/8/8/5PPP/2B3K1 w - - 0 1', { text: 'Mat 6. Le plus difficile : le roi noir est enfermé par ses propres pièces.', play: 'Bb2#', hint: 'Ton fou peut prendre la grande diagonale.', done: 'Échec et mat avec un seul fou !' }),
  ] },
  { id: 'demarrer', phase: 'entrainement', title: 'Bien démarrer, coup par coup', steps: [
    ...line('e4 e5 Nf3 Nc6', { text: 'Ton pion et un cavalier sont sortis. Sors maintenant une nouvelle pièce, qui pourra t\'aider à roquer vite.', play: 'Bc4', also: ['Bb5', 'Be2'], hint: 'Pour roquer, il faut libérer la case du fou f1.', done: 'Il ne reste plus rien entre ton roi et ta tour.' },
      { intro: 'Dans les parties analysées, l\'erreur la plus fréquente du début est de se développer trop lentement. Une nouvelle pièce à chaque coup : c\'est tout le secret.' }),
    ...line('e4 e5 Nf3 Nc6 Bc4 Bc5', { text: 'Mets ton roi en sécurité avec le petit roque.', play: 'O-O', hint: 'Déplace ton roi de deux cases vers la droite.', done: 'Roi à l\'abri dès le quatrième coup.' }),
    ...line('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6', { text: 'Ton pion e4 est attaqué. Protège-le en rendant une nouvelle pièce utile.', arrows: ['f6e4'], play: 'd3', also: ['Nc3', 'Re1'], hint: 'Un cavalier, une tour ou un petit pion peuvent le faire.', done: 'Le pion est défendu sans perdre de temps.' }),
    ...line('e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6', { text: 'Un de tes cavaliers dort encore sur sa case de départ. Réveille-le.', play: 'Nbd2', also: ['Nc3'], hint: 'Le cavalier b1.', done: 'Presque toutes tes pièces jouent. L\'ouverture est réussie.' },
      { end: 'Avant d\'attaquer, vérifie : cavaliers sortis, fous sortis, roi roqué. S\'il en manque un, fais-le d\'abord.' }),
  ] },
];
