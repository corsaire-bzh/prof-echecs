import { CHALLENGES } from './challenges.js';
import { DRILLS } from './drills.js';
import { ENDGAMES } from './endgames.js';
import { MIDDLEGAME } from './middlegame.js';
import { MORE_OPENINGS } from './openings-more.js';
import { OPENINGS } from './openings.js';
import { QUEENS_GAMBIT } from './queens-gambit.js';
import { SPECIAL } from './special.js';

// Types d'étape : texte seul, `answer` (coups acceptés en UCI), `line` (suite de coups à rejouer de mémoire), `goal` ('mate' | 'promote') à jouer contre le moteur.
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const LESSONS = [
  { id: 'pieces', phase: 'bases', title: 'Comment bougent les pièces', steps: [
    { fen: '7k/8/8/p7/8/8/8/R3K3 w - - 0 1', text: 'Tu joues les blancs. La tour avance en ligne droite, aussi loin que la route est libre. Pour prendre une pièce, on va sur sa case. Prends le pion avec ta tour.', answer: ['a1a5'], hint: 'Touche la tour en bas à gauche, puis le pion.', done: 'Oui. La tour va tout droit, dans les quatre directions.' },
    { fen: '7k/8/8/6p1/8/8/8/2B1K3 w - - 0 1', text: 'Le fou se déplace en diagonale. Il reste toujours sur la même couleur de case. Prends le pion.', answer: ['c1g5'], hint: 'Suis la diagonale vers la droite.', done: 'Bien. Tu as un fou pour les cases claires et un pour les cases foncées.' },
    { fen: 'k7/8/8/8/3Q3p/8/8/4K3 w - - 0 1', text: 'La dame combine la tour et le fou : c\'est la pièce la plus forte. Prends le pion.', answer: ['d4h4'], hint: 'Le pion est sur la même ligne que ta dame.', done: 'Parfait.' },
    { fen: 'k7/8/8/8/8/5p2/8/4K1N1 w - - 0 1', text: 'Le cavalier bouge en L : deux cases dans un sens, puis une sur le côté. C\'est le seul qui saute par-dessus les autres. Prends le pion.', answer: ['g1f3'], hint: 'Deux cases vers le haut, une vers la gauche.', done: 'Bravo, c\'est la pièce la plus difficile à apprivoiser.' },
    { fen: 'k7/8/8/3p4/4P3/8/8/4K3 w - - 0 1', text: 'Le pion avance d\'une case, ou de deux à son premier coup. Mais il prend en diagonale, une case devant lui. Prends le pion noir.', answer: ['e4d5'], hint: 'Une case en diagonale, vers la gauche.', done: 'Oui. Un pion qui arrive tout au bout devient une dame !' },
    { fen: 'k7/8/8/8/8/8/3p4/4K3 w - - 0 1', text: 'Le roi avance d\'une case, dans tous les sens. Il n\'a pas le droit d\'aller sur une case attaquée. Ici le pion noir l\'attaque : prends-le.', answer: ['e1d2'], hint: 'Le pion est juste à côté, en diagonale.', done: 'Tu connais maintenant toutes les pièces.' },
  ] },
  { id: 'valeurs', phase: 'bases', title: 'Combien vaut chaque pièce', steps: [
    { fen: START, text: 'Compte en points : pion 1, cavalier 3, fou 3, tour 5, dame 9. Le roi n\'a pas de prix, le perdre c\'est perdre la partie. Un échange est bon si tu prends plus de points que tu n\'en donnes.' },
    { fen: 'k7/8/5p2/r7/8/2B5/8/4K3 w - - 0 1', text: 'Ton fou peut prendre deux pièces. Choisis celle qui vaut le plus.', answer: ['c3a5'], hint: 'La tour vaut 5, le pion vaut 1.', done: 'Exact : 5 points plutôt qu\'un.' },
  ] },
  { id: 'echec', phase: 'bases', title: 'Échec, mat et pat', steps: [
    { fen: 'k3r3/8/8/1B6/8/8/3P1P2/3RKR2 w - - 0 1', arrows: ['e8e1'], text: 'Ton roi est attaqué par la tour : c\'est un échec, tu dois réagir tout de suite. Trois solutions : déplacer le roi, mettre une pièce entre les deux, ou prendre l\'attaquant.' },
    { fen: 'k3r3/8/8/1B6/8/8/3P1P2/3RKR2 w - - 0 1', text: 'Choisis la meilleure : prends la tour qui attaque ton roi.', answer: ['b5e8'], hint: 'Ton fou voit la tour en diagonale.', done: 'L\'échec est paré et tu gagnes une tour.' },
    { fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', text: 'Échec et mat : le roi est attaqué et n\'a aucune solution. C\'est la victoire. Trouve-le en un coup.', answer: ['h1h8'], hint: 'Amène ta tour tout en haut.', done: 'Échec et mat !' },
    { fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', text: 'Piège : ici, c\'est aux noirs de jouer. Leur roi n\'est pas attaqué, mais il n\'a aucun coup possible. C\'est le pat : partie nulle ! Quand tu gagnes, laisse toujours un coup à l\'adversaire.' },
  ] },
  { id: 'notation', phase: 'bases', title: 'Lire les coups', steps: [
    { fen: START, text: 'Chaque case a un nom : une lettre (a à h) et un chiffre (1 à 8). Chaque pièce a une lettre : R roi, D dame, T tour, F fou, C cavalier. Le pion n\'en a pas. « Cf3 » veut dire : cavalier en f3.' },
    { fen: START, text: 'Joue Cf3.', answer: ['g1f3'], hint: 'Le cavalier de droite, en g1.', done: 'Bien lu. Le signe x veut dire « prend », + veut dire échec et # échec et mat.' },
  ] },
  ...SPECIAL,
  ...DRILLS,
  { id: 'centre', phase: 'ouverture', title: 'Prendre le centre', steps: [
    { fen: START, arrows: ['e2e4', 'd2d4'], text: 'Les cases e4, d4, e5 et d5 forment le centre. Une pièce placée au centre contrôle plus de cases, et tes pions y ouvrent la route aux fous et à la dame.' },
    { fen: START, text: 'À toi : avance de deux cases un pion central.', answer: ['e2e4', 'd2d4'], hint: 'Le pion devant ton roi ou devant ta dame.', done: 'Bien. Ce pion contrôle le centre et libère un fou.' },
    { fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3', text: 'La dame noire est sortie trop tôt. Développe une pièce en l\'attaquant.', answer: ['b1c3'], hint: 'Un cavalier peut attaquer la case d5.', done: 'Parfait : la dame doit fuir et tu as gagné un temps. Voilà pourquoi on garde sa dame pour plus tard.' },
  ] },
  { id: 'developper', phase: 'ouverture', title: 'Développer et roquer', steps: [
    { fen: START, text: 'Trois règles pour bien commencer : un pion au centre, les cavaliers et les fous sortis, puis le roque. Jouons ensemble une partie italienne.' },
    { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', text: 'Sors un cavalier en attaquant le pion e5.', answer: ['g1f3'], hint: 'Le cavalier du côté de ton roi.', done: 'Oui : tu développes et tu menaces en même temps.' },
    { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', text: 'Sors ton fou vers le point faible f7.', answer: ['f1c4'], hint: 'La case c4 vise f7 en diagonale.', done: 'Bien. f7 n\'est protégé que par le roi noir.' },
    { fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', text: 'Mets ton roi à l\'abri : roque. Déplace ton roi de deux cases vers la tour.', answer: ['e1g1'], hint: 'Le roi va de e1 à g1.', done: 'Ton roi est en sécurité et ta tour entre en jeu. L\'ouverture est réussie.' },
  ] },
  { id: 'berger', phase: 'ouverture', title: 'Parer le mat du berger', steps: [
    { fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', orientation: 'b', arrows: ['h5f7', 'c4f7'], text: 'Tu as les noirs. La dame et le fou blancs visent f7 : la menace est Dxf7, échec et mat. C\'est le piège le plus courant chez les débutants.' },
    { fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', orientation: 'b', text: 'Pare le mat en chassant la dame.', answer: ['g7g6'], hint: 'Un coup de pion attaque la dame et coupe la diagonale.', done: 'Exact : la menace est parée et la dame doit bouger.' },
    { fen: 'r1bqkbnr/pppp1p1p/2n3p1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 1 4', orientation: 'b', text: 'La dame menace encore f7. Bloque la colonne en développant une pièce.', answer: ['g8f6'], hint: 'Ton cavalier peut se placer devant f7.', done: 'Très bien. L\'attaque est finie et la dame blanche est mal placée.' },
  ] },
  ...OPENINGS,
  { id: 'prise', phase: 'milieu', title: 'Repérer les pièces en prise', steps: [
    { fen: 'r2qk2r/ppp2ppp/2np1n2/2b1p3/2B1P1b1/2NP1N2/PPP2PPP/R1BQK2R w KQkq - 0 7', text: 'Avant chaque coup, pose-toi trois questions : quels sont les échecs, les prises et les menaces ? Fais-le pour toi, puis pour l\'adversaire.' },
    { fen: '4r1k1/ppp2ppp/8/3n4/8/1B5P/PPP2PP1/6K1 w - - 0 1', text: 'Une pièce est « en prise » quand on peut la prendre sans rien perdre en échange. Une pièce noire est dans ce cas : prends-la.', answer: ['b3d5'], hint: 'Suis la diagonale de ton fou.', done: 'Tu gagnes un cavalier gratuitement.' },
    { fen: '6k1/5ppp/2p5/3p4/8/2N2Q2/5PPP/3q2K1 w - - 0 1', text: 'Tu es en échec, mais la dame noire est attaquée deux fois. Quelle est la meilleure prise ?', answer: ['f3d1', 'c3d1'], hint: 'Ta dame et ton cavalier visent tous les deux d1.', done: 'La dame est gagnée. Une prise peut aussi parer un échec.' },
  ] },
  { id: 'fourchette', phase: 'milieu', title: 'La fourchette', steps: [
    { fen: 'r3k3/8/8/1N6/8/8/5PPP/6K1 w q - 0 1', text: 'Une fourchette, c\'est une seule pièce qui en attaque deux. L\'adversaire ne peut en sauver qu\'une. Le cavalier est le spécialiste.' },
    { fen: 'r3k3/8/8/1N6/8/8/5PPP/6K1 w q - 0 1', text: 'Attaque le roi et la tour en même temps.', answer: ['b5c7'], hint: 'Cherche une case d\'où ton cavalier voit e8 et a8.', done: 'Le roi doit bouger, puis tu prends la tour.' },
    { fen: '4k3/8/8/2r1b3/8/4P1P1/3P1PKP/8 w - - 0 1', text: 'Même un pion peut faire une fourchette. Trouve-la.', answer: ['d2d4'], hint: 'Avance ton pion d de deux cases.', done: 'Le pion attaque la tour et le fou : tu gagnes une pièce.' },
  ] },
  { id: 'clouage', phase: 'milieu', title: 'Clouage et enfilade', steps: [
    { fen: '4k3/8/2n5/8/8/8/5PPP/4KB2 w - - 0 1', text: 'Une pièce est clouée quand elle ne peut pas bouger sans exposer une pièce plus importante derrière elle.' },
    { fen: '4k3/8/2n5/8/8/8/5PPP/4KB2 w - - 0 1', text: 'Cloue le cavalier sur le roi.', answer: ['f1b5'], hint: 'Aligne ton fou, le cavalier et le roi.', done: 'Le cavalier ne peut plus bouger : le roi serait en échec.' },
    { fen: '4q3/8/8/4k3/8/8/5PPP/R5K1 w - - 0 1', text: 'L\'enfilade est l\'inverse : la pièce importante est devant et doit fuir. Gagne la dame.', answer: ['a1e1'], hint: 'Donne échec sur la colonne e.', done: 'Le roi doit quitter la colonne, et ta tour prend la dame.' },
  ] },
  { id: 'couloir', phase: 'milieu', title: 'Deux mats à connaître', steps: [
    { fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', text: 'Mat du couloir : le roi noir est enfermé par ses propres pions. Mate en un coup.', answer: ['a1a8'], hint: 'Ta tour peut atteindre la dernière rangée.', done: 'Échec et mat. Pour l\'éviter chez toi, avance un pion devant ton roi au bon moment.' },
    { fen: '6rk/6pp/8/6N1/8/8/6PP/6K1 w - - 0 1', text: 'Mat à l\'étouffée : le roi est bloqué par ses pièces. Mate en un coup.', answer: ['g5f7'], hint: 'Seul le cavalier saute par-dessus les pièces.', done: 'Échec et mat à l\'étouffée.' },
  ] },
  ...MIDDLEGAME,
  { id: 'dame', phase: 'finale', title: 'Mater avec la dame', steps: [
    { fen: '8/8/8/4k3/8/8/3Q4/4K3 w - - 0 1', text: 'Méthode : la dame réduit l\'espace du roi noir jusqu\'au bord, ton roi s\'approche, puis tu mates. Attention au pat : le roi noir doit toujours avoir un coup, sauf s\'il est mat.' },
    { fen: '8/8/8/4k3/8/8/3Q4/4K3 w - - 0 1', goal: 'mate', text: 'À toi : mate le roi noir.', done: 'Bravo, tu sais mater avec la dame.' },
  ] },
  { id: 'tours', phase: 'finale', title: 'L\'escalier avec deux tours', steps: [
    { fen: '8/8/8/4k3/8/8/R7/1R4K1 w - - 0 1', text: 'Une tour garde une rangée, l\'autre donne échec sur la suivante. Le roi recule jusqu\'au bord, comme dans un escalier.' },
    { fen: '8/8/8/4k3/8/8/R7/1R4K1 w - - 0 1', goal: 'mate', text: 'Mate avec tes deux tours. Si le roi s\'approche d\'une tour, éloigne-la sur la même rangée.', done: 'L\'escalier est maîtrisé.' },
  ] },
  { id: 'opposition', phase: 'finale', title: 'Roi, pion et opposition', steps: [
    { fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', text: 'Quand les deux rois se font face avec une case entre eux, celui qui doit jouer perd du terrain. C\'est l\'opposition. Laisse le trait à l\'adversaire !' },
    { fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', text: 'Trouve le seul coup gagnant : un coup d\'attente.', answer: ['e2e3'], hint: 'Ne bouge pas ton roi.', done: 'Le roi noir doit céder le passage.' },
    { fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'promote', text: 'Ton roi est devant son pion : transforme-le en dame.', hint: 'Avance d\'abord ton roi en diagonale pour contrôler la case e8.', done: 'Ton roi a ouvert la route au pion.' },
  ] },
  { id: 'carre', phase: 'finale', title: 'La règle du carré', steps: [
    { fen: '8/8/8/P6k/8/8/8/K7 w - - 0 1', text: 'Imagine un carré dont un côté va du pion à la dernière rangée. Si le roi adverse ne peut pas entrer dedans, le pion file seul à dame.' },
    { fen: '8/8/8/P6k/8/8/8/K7 w - - 0 1', goal: 'promote', text: 'Le roi noir est hors du carré. À toi de jouer.', done: 'Le roi noir est arrivé trop tard.' },
  ] },
  { id: 'lucena', phase: 'finale', title: 'Le pont de Lucena', steps: [
    { fen: '3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 0 1', text: 'La finale de tours la plus utile. Ton pion est à une case de la dame, mais ton roi gêne. Si tu sors tout de suite, la tour noire te donne des échecs sans fin.' },
    { fen: '3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 0 1', text: 'Prépare un pont : place ta tour sur la quatrième rangée pour bloquer les futurs échecs.', answer: ['f1f4'], hint: 'Ta tour avance de trois cases.', done: 'La tour pourra s\'interposer : c\'est le pont.' },
    { fen: '3K4/3P2k1/8/8/5R2/8/2r5/8 w - - 2 2', goal: 'promote', text: 'Termine : sors ton roi, réponds aux échecs en t\'approchant, puis interpose ta tour.', done: 'Tu maîtrises une technique de joueur confirmé.' },
  ] },
  ...ENDGAMES,
  ...CHALLENGES,
  ...QUEENS_GAMBIT,
  ...MORE_OPENINGS,
];
export const lessonOf = (id) => LESSONS.find((l) => l.id === id);
