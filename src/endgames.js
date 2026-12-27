// Leçons de finale : les mats, les pions, les tours, puis des défis.
import { opening } from './opening.js';

const suite = (fen, steps, extra = {}) => opening(fen.split(' ')[1], { fen, steps, ...extra });

export const ENDGAMES = [
  { id: 'mat-tour', phase: 'finale', title: 'Mater avec une seule tour', steps: [
    ...suite('4k3/8/4K3/8/8/8/8/R7 w - - 0 1', [
      { text: 'Commence par la fin. Les deux rois sont face à face et le roi noir est au bord. Mate en un coup.', play: 'Ra8#', hint: 'Ta tour monte tout en haut.', done: 'Ton roi ferme les cases de devant, ta tour attaque la rangée. C\'est l\'image à retenir.' },
    ], { intro: 'Roi et tour contre roi seul : cette finale est gagnante, et elle arrive souvent. La tour ne peut pas mater seule, ton roi doit l\'aider.' }),
    ...suite('5k2/8/4K3/8/8/8/8/R7 w - - 0 1', [
      { text: 'Ici, les rois ne sont pas face à face. Enferme le roi noir sur la dernière rangée.', play: 'Ra7', hint: 'Ta tour va sur la septième rangée.', done: 'Le roi noir est coincé au bord.' },
      { before: 'Kg8', text: 'Suis-le avec ton roi.', play: 'Kf6', hint: 'Ton roi va en f6.', done: 'Tu le pousses vers le coin.' },
      { before: 'Kh8', text: 'Continue.', play: 'Kg6', hint: 'Ton roi va en g6.', done: 'Il va devoir revenir face à ton roi.' },
      { before: 'Kg8', text: 'Les rois sont face à face. Mate !', play: 'Ra8#', hint: 'Ta tour monte d\'une case.', done: 'Échec et mat.' },
    ]),
    { fen: '8/8/8/8/3k4/8/8/R3K3 w - - 0 1', goal: 'mate', text: 'À toi, depuis le centre. Méthode : ta tour coupe une rangée, ton roi s\'approche, et tu donnes échec quand les rois sont face à face. Attention à ne pas laisser ta tour en prise.', done: 'Bravo ! Cette technique te fera gagner beaucoup de parties.' },
  ] },
  { id: 'deux-fous', phase: 'finale', title: 'Mater avec les deux fous', steps: [
    { fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', text: 'Deux fous côte à côte forment un mur que le roi ne peut pas franchir. Avance ce mur, approche ton roi, et pousse le roi noir dans un coin. C\'est plus rare et plus difficile : tu peux garder cette leçon pour plus tard.' },
    ...suite('6k1/8/6K1/2B5/8/8/4B3/8 w - - 0 1', [
      { text: 'La fin : ton fou c5 garde déjà la case f8. Donne échec avec l\'autre fou.', arrows: ['c5f8'], play: 'Bc4+', hint: 'Ton fou e2 va en c4.', done: 'Le roi noir n\'a plus que le coin.' },
      { before: 'Kh8', text: 'Mate avec le fou des cases foncées.', play: 'Bd4#', hint: 'Ton fou c5 va en d4, sur la grande diagonale.', done: 'Échec et mat : un fou attaque, l\'autre ferme la sortie.' },
    ]),
    { fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', goal: 'mate', text: 'À toi, depuis le début. Prends ton temps et touche « Aide » dès que tu hésites.', done: 'Bravo, peu de débutants savent le faire !' },
  ] },
  { id: 'roi-actif', phase: 'finale', title: 'En finale, le roi attaque', steps: [
    ...suite('8/5kpp/8/8/8/8/5PPP/6K1 w - - 0 1', [
      { text: 'Les dames ont disparu : ton roi ne craint plus rien. Mets-le en route vers le centre.', play: 'Kf1', hint: 'Ton roi va en f1, puis il montera vers le centre.', done: 'Le roi vaut à peu près une petite pièce en finale. Utilise-le !' },
      { before: 'Ke6', text: 'Continue.', play: 'Ke2', hint: 'Ton roi va en e2.', done: 'Encore un pas.' },
      { before: 'Ke5', text: 'Barre la route du roi noir.', play: 'Ke3', hint: 'Mets ton roi en face du sien.', done: 'Les rois sont face à face : le noir ne peut plus avancer.' },
    ], { intro: 'Au début de la partie, on cache le roi. En finale, c\'est l\'inverse : il doit courir au centre pour aider ses pions et prendre ceux de l\'adversaire.', end: 'Réflexe à prendre : dès que les dames sont échangées et qu\'il reste peu de pièces, demande-toi si ton roi peut avancer.' }),
  ] },
  { id: 'cases-cles', phase: 'finale', title: 'Le roi devant son pion', steps: [
    ...suite('4k3/8/8/8/8/4K3/4P3/8 w - - 0 1', [
      { text: 'Ne pousse pas ton pion ! Fais d\'abord monter ton roi, il doit ouvrir la route.', play: 'Ke4', hint: 'Ton roi avance tout droit.', done: 'Le roi devant, le pion derrière : c\'est la règle.' },
      { before: 'Ke7', text: 'Place ton roi juste en face du roi noir.', play: 'Ke5', hint: 'Une case doit rester entre les deux rois.', done: 'Tu as l\'opposition : c\'est au noir de céder.' },
      { before: 'Kd7', text: 'Il s\'est écarté. Avance de l\'autre côté.', play: 'Kf6', hint: 'Ton roi avance en diagonale, vers f6.', done: 'Ton roi contrôle maintenant la route de ton pion.' },
    ], { intro: 'Un roi et un pion contre un roi : gagné ou nul ? Tout dépend de la place de ton roi. S\'il passe devant son pion, tu gagnes presque toujours.' }),
    { fen: '4k3/8/4K3/8/8/8/4P3/8 w - - 0 1', goal: 'promote', text: 'Ton roi est bien placé, devant son pion. Termine le travail : amène ton pion à dame.', hint: 'Garde ton roi devant le pion le plus longtemps possible.', done: 'Parfait. C\'est la finale la plus importante de toutes.' },
  ] },
  { id: 'defense-pion', phase: 'finale', title: 'Faire nulle avec un pion de moins', steps: suite('8/4k3/8/3KP3/8/8/8/8 b - - 0 1', [
    { text: 'Reste devant le pion, le plus près possible.', play: 'Kd7', hint: 'Mets ton roi en face du roi blanc, en d7.', done: 'Le roi blanc ne peut pas passer.' },
    { before: 'e6+', text: 'Échec. Reviens devant le pion.', play: 'Ke7', hint: 'Ton roi va en e7.', done: 'Tu bloques le pion.' },
    { before: 'Ke5', text: 'Le moment clé ! Recule tout droit, surtout pas en diagonale.', play: 'Ke8', hint: 'Ton roi va en e8, sur la même colonne que le pion.', done: 'C\'était le seul coup. Tu attends que le roi blanc choisisse un côté.' },
    { before: 'Kd6', text: 'Il a choisi. Mets-toi en face de lui.', play: 'Kd8', hint: 'Ton roi va en d8.', done: 'Opposition ! Le pion ne passera pas.' },
    { before: 'e7+', text: 'Échec. Une dernière précision.', play: 'Ke8', hint: 'Reviens devant le pion.', done: 'Si le roi blanc protège son pion en e6, tu n\'as plus aucun coup : c\'est le pat, donc la nulle.' },
  ], { intro: 'Tu as les noirs et un pion de moins. Pas de panique : si ton roi est devant le pion, tu peux souvent sauver la partie.', end: 'La règle : recule tout droit devant le pion, puis place-toi en face du roi adverse dès qu\'il avance.' }) },
  { id: 'pion-bord', phase: 'finale', title: 'Le pion du bord', steps: [
    ...suite('8/8/3k4/PK6/8/8/8/8 b - - 0 1', [
      { text: 'Tu as les noirs. Un pion du bord ne gagne pas si ton roi atteint le coin. Dépêche-toi !', play: 'Kc7', hint: 'Ton roi doit filer vers a8, en passant par c7.', done: 'Le chemin du coin est ouvert.' },
      { before: 'Ka6', text: 'Rapproche-toi du coin.', play: 'Kb8', hint: 'Ton roi va en b8.', done: 'Le roi blanc ne pourra jamais te déloger.' },
    ], { intro: 'Les pions des colonnes a et h sont les plus difficiles à faire gagner. Le bord de l\'échiquier protège le roi qui défend.' }),
    { fen: 'k7/P7/K7/8/8/8/8/8 b - - 0 1', orientation: 'b', text: 'Voilà comment cela finit : c\'est aux noirs de jouer, ils ne sont pas en échec, mais ils n\'ont aucun coup. Pat, partie nulle ! Si c\'est toi qui as le pion, évite donc de ne garder qu\'un pion du bord.' },
    { fen: 'k7/8/1K6/P7/8/4B3/8/8 w - - 0 1', arrows: ['a5a6'], text: 'Encore plus étonnant : même avec un fou de plus, les blancs ne gagnent pas ici ! Le coin a8 est une case claire, et ce fou ne va que sur les cases foncées. Avec l\'autre fou, ce serait gagné.' },
  ] },
  { id: 'pion-eloigne', phase: 'finale', title: 'Le pion qui attire le roi', steps: suite('8/6pp/8/2k5/P3K3/8/6PP/8 w - - 0 1', [
    { text: 'Ton pion a est loin des autres. Avance-le pour attirer le roi noir.', play: 'a5', hint: 'Le pion a avance d\'une case.', done: 'Le roi noir est obligé de s\'en occuper.' },
    { before: 'Kb5', text: 'Pendant qu\'il va le prendre, cours vers ses pions de l\'autre côté.', play: 'Ke5', hint: 'Ton roi avance vers la droite et vers le haut.', done: 'Tu abandonnes ton pion, mais tu arrives le premier de l\'autre côté.' },
    { before: 'Kxa5', text: 'Continue ta course vers les pions noirs.', play: 'Ke6', hint: 'Ton roi continue vers g7.', done: 'Le roi noir est bien trop loin pour les défendre.' },
  ], { intro: 'Un pion passé loin des autres est une arme redoutable, même si tu finis par le perdre. Il sert d\'appât.', end: 'Tu vas prendre les pions noirs, puis faire une dame avec les tiens.' }) },
  { id: 'percee', phase: 'finale', title: 'La percée de pions', steps: suite('6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1', [
    { text: 'Trois pions contre trois, et ton roi est loin. Pourtant tu gagnes ! Avance le pion du milieu.', play: 'b6', hint: 'Le pion b avance d\'une case.', done: 'Le noir est obligé de prendre, sinon tu prends toi-même.' },
    { before: 'axb6', text: 'Offre un deuxième pion.', play: 'c6', hint: 'Le pion c avance d\'une case.', done: 'Tu détournes le pion b7, qui gardait la route.' },
    { before: 'bxc6', text: 'La route est libre.', play: 'a6', hint: 'Le pion a avance d\'une case.', done: 'Plus aucun pion ne peut l\'arrêter, et le roi noir est trop loin.' },
  ], { intro: 'Parfois, on donne des pions pour qu\'un seul passe. C\'est la percée, une des idées les plus spectaculaires des finales.', end: 'Si le noir avait pris avec l\'autre pion (cxb6), tu aurais joué a6, la même idée de l\'autre côté. Pour toi en défense : ne laisse pas trois pions s\'approcher ainsi.' }) },
  { id: 'dame-pion', phase: 'finale', title: 'La dame contre un pion', steps: suite('K7/8/8/8/3Q4/8/3pk3/8 w - - 0 1', [
    { text: 'Le pion noir va devenir une dame. Donne échec pour gagner du temps.', play: 'Qe4+', hint: 'Ta dame va en e4.', done: 'Le but : forcer le roi noir à se mettre devant son propre pion.' },
    { before: 'Kf2', text: 'Attaque le pion.', play: 'Qd3', hint: 'Ta dame va en d3.', done: 'Le roi doit revenir le défendre.' },
    { before: 'Ke1', text: 'Encore échec.', play: 'Qe3+', hint: 'Ta dame va en e3.', done: 'Le roi noir n\'a plus le choix.' },
    { before: 'Kd1', text: 'Le roi bloque son pion ! Tu as un coup de libre : approche ton roi.', play: 'Kb7', hint: 'Ton roi quitte le coin.', done: 'Recommence la même suite : ton roi gagne une case à chaque fois, puis tu gagnes le pion.' },
  ], { intro: 'Tu as une dame, mais un pion noir est à une case de la promotion. La méthode : des échecs, et ton roi qui s\'approche petit à petit.', end: 'Exception à connaître : contre un pion des colonnes a, c, f ou h, c\'est souvent nul si ton roi est loin, à cause d\'une astuce de pat.' }) },
  { id: 'philidor', phase: 'finale', title: 'Tours : la défense de Philidor', steps: suite('4k3/7R/8/3KP3/8/8/r7/8 b - - 0 1', [
    { text: 'Tu as les noirs. Place ta tour sur la sixième rangée : le roi blanc ne pourra pas avancer.', play: 'Ra6', hint: 'Ta tour monte en a6.', done: 'Le roi blanc est bloqué derrière cette ligne.' },
    { before: 'e6', text: 'Le pion a avancé : le roi blanc n\'a plus d\'abri devant lui. Va tout au fond pour donner des échecs par derrière.', play: 'Ra1', hint: 'Ta tour descend en a1.', done: 'De loin, ta tour donnera échec sans se faire attaquer.' },
    { before: 'Kd6', text: 'Donne échec.', play: 'Rd1+', hint: 'Ta tour va en d1.', done: 'Le roi blanc ne peut se cacher nulle part : c\'est nul.' },
  ], { intro: 'Les finales de tours sont les plus fréquentes. Voici comment faire nulle avec un pion de moins, une méthode connue depuis plus de deux cents ans.', end: 'En deux phrases : ta tour attend sur la sixième rangée. Dès que le pion avance, elle part au fond et donne des échecs.' }) },
  { id: 'tour-derriere', phase: 'finale', title: 'Tours : derrière le pion', steps: [
    ...suite('1r4k1/5ppp/8/8/P7/8/5PPP/3R2K1 w - - 0 1', [
      { text: 'Tu as un pion passé en a4. Où placer ta tour pour l\'aider à avancer ?', play: 'Ra1', hint: 'Mets-la derrière ton pion, tout en bas.', done: 'À chaque pas du pion, ta tour a plus de place. Et la tour noire, devant, en a de moins en moins.' },
    ], { intro: 'La règle d\'or des finales de tours : la tour se place derrière le pion passé. Derrière le tien pour le pousser, derrière celui de l\'adversaire pour le freiner.' }),
    ...suite('1r6/4k3/8/1PK5/8/8/8/7R w - - 0 1', [
      { text: 'Deuxième idée : empêcher le roi noir d\'approcher de ton pion. Ferme-lui une colonne entière.', play: 'Rd1', hint: 'Ta tour va en d1, entre le roi noir et ton pion.', done: 'Le roi noir ne peut plus traverser la colonne d.' },
    ], { end: 'Derrière le pion, et le roi adverse coupé : avec ces deux idées, tu joues déjà bien les finales de tours.' }),
  ] },
  { id: 'promotion', phase: 'finale', title: 'Pas toujours une dame !', steps: [
    ...suite('8/5P1k/5K2/8/8/8/8/8 w - - 0 1', [
      { text: 'Attention : si tu fais une dame, le roi noir n\'a plus aucun coup, et c\'est pat. Choisis une autre pièce !', play: 'f8=R', hint: 'Avance ton pion et choisis la tour.', done: 'Le roi noir a encore une case, donc la partie continue.' },
      { before: 'Kh6', text: 'Mate en un coup.', play: 'Rh8#', hint: 'Ta tour va en h8.', done: 'Échec et mat. Avec une dame, c\'était nul.' },
    ], { intro: 'Quand un pion arrive au bout, on prend presque toujours une dame. Presque ! Voici deux cas où il faut réfléchir.' }),
    ...suite('8/3q1P1k/8/8/8/8/PP6/6K1 w - - 0 1', [
      { text: 'Quelle pièce permet d\'attaquer le roi et la dame en même temps ?', play: 'f8=N+', hint: 'Avance ton pion et choisis le cavalier.', done: 'Fourchette !' },
      { before: 'Kg7', text: 'Prends la dame.', play: 'Nxd7', hint: 'Ton cavalier prend en d7.', done: 'Le noir n\'a plus rien, et tes deux pions vont finir le travail.' },
    ]),
  ] },
  { id: 'defis-finale', phase: 'finale', title: 'Défis de finale', steps: [
    ...suite('8/8/8/8/k7/8/2K4P/8 w - - 0 1', [
      { text: 'Défi 1.', play: 'h4', hint: 'Compte les pas : le roi noir peut-il rattraper le pion ?', done: 'Le roi noir est hors du carré : ton pion ira à dame tout seul.' },
    ], { intro: 'Comme pour le milieu de jeu, je ne te dis pas quelle idée utiliser. Prends ton temps.' }),
    ...suite('8/4k3/8/8/4K3/4P3/8/8 w - - 0 1', [
      { text: 'Défi 2. Certains coups gagnent, les autres font nulle.', play: 'Ke5', also: ['Kf5', 'Kd5'], hint: 'Ton roi doit monter devant son pion. Reculer ou attendre laisse filer la victoire.', done: 'Le roi devant, le pion derrière : c\'est gagné.' },
    ]),
    ...suite('7k/8/4K3/6Q1/8/8/8/8 w - - 0 1', [
      { text: 'Défi 3. Attention : Dg6 ferait pat ! Trouve un coup qui prépare le mat.', play: 'Kf7', also: ['Kf6'], hint: 'Approche ton roi pour soutenir ta dame.', done: 'Le roi noir garde un coup, donc pas de pat.' },
      { before: 'Kh7', text: 'Mate en un coup.', play: 'Qg7#', hint: 'Ta dame va en g7, protégée par ton roi.', done: 'Échec et mat.' },
    ]),
    ...suite('R7/P3k3/8/8/8/8/r7/6K1 w - - 0 1', [
      { text: 'Défi 4. Ta tour gêne ton propre pion. Libère-lui la route avec un piège.', play: 'Rh8', also: ['Rg8'], hint: 'Déplace ta tour loin sur la même rangée. Si le noir prend ton pion…', done: 'Tu menaces de faire une dame.' },
      { before: 'Rxa7', text: 'Le noir a pris ton pion. Punis-le !', play: 'Rh7+', hint: 'Donne échec sur la septième rangée.', done: 'Enfilade : le roi doit bouger, et tu prends la tour.' },
    ], { end: 'Bravo, tu as fait le tour des trois phases du jeu : ouverture, milieu et finale !' }),
  ] },
];
