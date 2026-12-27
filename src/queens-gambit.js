// Série « Le Jeu de la dame » : parties rejouées par Beth Harmon dans la série Netflix, une leçon puis un défi pour chacune.
import { opening } from './opening.js';

const RETI = 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O';
const OPERA = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6';
const OPERA_END = `${OPERA} Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+`;

export const QUEENS_GAMBIT = [
  { id: 'beth-berger', phase: 'beth', title: 'Leçon : le mat du berger', steps: [
    ...opening('w', {
      start: 'e4 e5',
      intro: 'À l\'orphelinat, Beth apprend les échecs avec M. Shaibel, le gardien. Il la bat en quatre coups : c\'est le mat du berger. Joue-le d\'abord avec les blancs, pour bien comprendre l\'idée.',
      steps: [
        { text: 'La case f7 n\'est protégée que par le roi noir. Vise-la avec ton fou.', play: 'Bc4', hint: 'Ton fou f1 va en c4.', done: 'Un premier attaquant regarde f7.' },
        { before: 'Nc6', text: 'Ajoute un deuxième attaquant : ta dame.', play: 'Qh5', hint: 'Ta dame va en h5.', done: 'La dame et le fou visent f7. La dame attaque aussi le pion e5.' },
        { before: 'Nf6', text: 'Le noir attaque ta dame et oublie f7. Termine !', play: 'Qxf7#', hint: 'Ta dame prend en f7.', done: 'Échec et mat au quatrième coup. Le roi ne peut pas prendre la dame, car ton fou la protège.' },
      ],
      replay: 'Tu connais le piège par cœur. Voyons maintenant comment ne plus jamais tomber dedans.',
    }),
    ...opening('b', {
      start: 'e4 e5 Bc4 Nc6 Qh5',
      intro: 'Tu as maintenant les noirs, à la place de Beth. Quand la dame et le fou visent f7, cherche tout de suite une parade.',
      steps: [
        { text: 'Pare le mat. Le plus simple est de chasser la dame.', arrows: ['h5f7', 'c4f7'], play: 'g6', also: ['Qe7'], hint: 'Le pion g avance d\'une case.', done: 'Le mat est paré.' },
      ],
      end: 'Contre un joueur qui sait se défendre, ce piège ne donne rien, et la dame sortie trop tôt perd du temps. Connais-le surtout pour le parer.',
    }),
  ] },
  { id: 'beth-berger-defi', phase: 'beth', title: 'Défi : la revanche de Beth', steps: [
    ...opening('b', {
      start: 'e4 e5 Bc4 Bc5 Qf3',
      intro: 'Cette fois, tu es prévenu. Tu as les noirs, et le mat du berger arrive sous une autre forme.',
      steps: [{ text: 'La dame est en f3 cette fois. Pare la menace en sortant une pièce.', play: 'Nf6', also: ['Qe7', 'Qf6'], hint: 'Mets une pièce entre la dame et f7, ou protège f7.', done: 'Le mat est paré et une de tes pièces est sortie.' }],
    }),
    ...opening('b', {
      start: 'e4 e5 Bc4 Nc6 Qh5 g6 Qf3',
      intro: 'Nouvelle partie. Tu as chassé la dame de h5, mais elle insiste. À toi de la punir !',
      steps: [
        { text: 'Encore la même menace en f7. Pare-la.', play: 'Nf6', also: ['Qe7'], hint: 'Ton cavalier g8 peut fermer la colonne f.', done: 'Le mat est paré. Dans la suite, c\'est le cavalier qui est sorti.' },
        { before: 'Qb3', text: 'La dame change de diagonale et vise encore f7. Ne défends pas : attaque-la !', play: 'Nd4', hint: 'Ton cavalier c6 saute au centre.', done: 'La dame est attaquée, et ton cavalier vise aussi le pion c2.' },
        { before: 'Bxf7+', text: 'Tu es en échec. Reste calme.', play: 'Ke7', hint: 'Ton roi avance d\'une case, à côté du fou.', done: 'Le fou et la dame sont attaqués tous les deux.' },
        { before: 'Qc4', text: 'La dame protège son fou et attaque ton cavalier. Chasse-la encore.', play: 'b5', hint: 'Un pion peut attaquer la case c4.', done: 'Les blancs ne peuvent plus tout sauver.' },
      ],
      end: 'La dame blanche a joué quatre fois, et ses autres pièces dorment encore. Voilà comment on punit une attaque lancée trop tôt.',
    }),
  ] },
  { id: 'beth-reti', phase: 'beth', title: 'Leçon : la dame offerte de Réti', steps: opening('w', {
    start: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6',
    intro: 'Dans la série, Beth rejoue cette partie contre M. Ganz, sans regarder l\'échiquier. La vraie date de 1910, à Vienne : Réti a les blancs contre Tartakower. Tout se joue en onze coups.',
    steps: [
      { text: 'Ton cavalier e4 est attaqué. Protège-le avec ta dame, pour libérer vite la colonne d.', play: 'Qd3', hint: 'Ta dame avance de deux cases.', done: 'Réti veut faire le grand roque : sa tour arrivera d\'un coup sur la colonne d.' },
      { before: 'e5', text: 'Le noir ouvre le centre alors que son roi y est encore. Accepte.', play: 'dxe5', hint: 'Ton pion d4 prend en e5.', done: 'La colonne d est ouverte.' },
      { before: 'Qa5+', text: 'Pare l\'échec en sortant une pièce.', play: 'Bd2', hint: 'Ton fou c1 peut se placer devant ton roi.', done: 'Tu développes et tu attaques la dame en même temps.' },
      { before: 'Qxe5', text: 'Le noir a repris son pion. Mets ton roi à l\'abri et ta tour sur la colonne d.', play: 'O-O-O', hint: 'Déplace ton roi de deux cases vers la gauche.', done: 'Regarde la colonne d : ta tour, ton fou, ta dame, et tout au bout la case d8.' },
      { before: 'Nxe4', text: 'Le noir a pris ton cavalier. C\'est l\'erreur ! Donne ta dame.', play: 'Qd8+', hint: 'Ta dame descend la colonne d jusqu\'au bout.', done: 'Le roi est obligé de prendre.' },
      { before: 'Kxd8', text: 'Écarte ton fou pour donner deux échecs à la fois. Choisis bien sa case.', play: 'Bg5+', hint: 'Depuis g5, ton fou interdit aussi la case e7.', done: 'Échec double : le roi doit bouger. En a5, ton fou aurait laissé la fuite en e7.' },
      { before: 'Kc7', text: 'Termine.', play: 'Bd8#', hint: 'Ton fou va en d8, protégé par ta tour.', done: 'Échec et mat !' },
    ],
    end: 'À retenir : contre un échec double, prendre une pièce ou en bloquer une ne suffit pas, car l\'autre donne encore échec. Le roi doit bouger. C\'est ce qui rend ce sacrifice si fort.',
    replay: 'Bravo, tu as rejoué la partie de mémoire, comme Beth.',
  }) },
  { id: 'beth-reti-defi', phase: 'beth', title: 'Défi : deux chemins vers le mat', steps: [
    ...opening('w', {
      start: `${RETI} Nxe4`,
      intro: 'La partie de Réti, mais ton adversaire se défend autrement. Les blancs jouent et font mat en trois coups.',
      steps: [
        { text: 'Trouve le premier coup.', play: 'Qd8+', hint: 'Le coup le plus cher de l\'échiquier.', done: 'Le roi doit prendre.' },
        { before: 'Kxd8', text: 'Le deuxième coup ?', play: 'Bg5+', hint: 'Un échec double, sans laisser la case e7.', done: 'Il reste deux cases au roi : c7 et e8.' },
        { before: 'Ke8', text: 'Cette fois, le roi recule en e8. Mate en un coup.', play: 'Rd8#', hint: 'Ton fou protège la case d8.', done: 'Échec et mat. En c7, c\'est le fou qui mate. En e8, c\'est la tour.' },
      ],
    }),
    ...opening('b', {
      start: RETI,
      intro: 'Change de côté : tu as les noirs, juste avant l\'erreur. Prendre le cavalier e4 perd tout de suite.',
      steps: [{ text: 'Trouve un coup qui sort une pièce et protège ton roi du piège.', arrows: ['d3d8'], play: 'Be7', also: ['Be6'], hint: 'Un de tes fous peut fermer la colonne e, devant ton roi.', done: 'Le sacrifice en d8 ne marche plus. Les blancs restent mieux, mais la partie continue.' }],
      end: 'Avant de prendre une pièce, demande-toi toujours pourquoi l\'adversaire te la laisse.',
    }),
  ] },
  { id: 'beth-opera', phase: 'beth', title: 'Leçon : la partie de l\'Opéra', steps: [
    ...opening('w', {
      start: 'e4 e5 Nf3 d6',
      intro: 'Beth rejoue cette partie en blitz, chez Benny. La vraie date de 1858 : Paul Morphy joue dans une loge de l\'Opéra de Paris, contre le duc de Brunswick et le comte Isouard, qui jouent ensemble. Tu as les blancs.',
      steps: [
        { text: 'Attaque le centre tout de suite.', play: 'd4', hint: 'Avance ton pion d de deux cases.', done: 'Le pion e5 est attaqué deux fois.' },
        { before: 'Bg4', text: 'Le noir cloue ton cavalier. Prends au centre.', play: 'dxe5', hint: 'Ton pion d4 prend en e5.', done: 'Si le pion d6 reprend tout de suite, les dames s\'échangent et ton cavalier prend e5.' },
        { before: 'Bxf3', text: 'Reprends en sortant une pièce.', play: 'Qxf3', hint: 'Ta dame prend en f3.', done: 'Le noir a échangé son seul fou sorti.' },
        { before: 'dxe5', text: 'Vise le point faible f7.', play: 'Bc4', hint: 'Ton fou f1 va en c4.', done: 'Tu menaces déjà mat en f7.' },
        { before: 'Nf6', text: 'La menace est parée. Trouve une double attaque.', play: 'Qb3', hint: 'Une case d\'où ta dame voit f7 et b7.', done: 'Le noir ne peut pas tout défendre.' },
      ],
    }),
    ...opening('w', {
      start: OPERA,
      intro: 'Le noir a protégé f7 avec sa dame. Morphy pouvait gagner le pion b7. Il a préféré sortir son cavalier : pour lui, le temps valait plus qu\'un pion. Regarde le fou f8, enfermé derrière sa dame.',
      steps: [
        { text: 'Sors ta dernière pièce légère.', play: 'Bg5', hint: 'Ton fou c1 va en g5.', done: 'Le cavalier f6 est cloué devant la dame.' },
        { before: 'b5', text: 'Le noir chasse ton fou. Ne recule pas : ouvre la route vers son roi.', play: 'Nxb5', hint: 'Ton cavalier prend en b5.', done: 'Tu donnes un cavalier pour deux pions et une attaque.' },
        { before: 'cxb5', text: 'Continue avec échec.', play: 'Bxb5+', hint: 'Ton fou c4 prend en b5.', done: 'Le roi noir est coincé au centre.' },
        { before: 'Nbd7', text: 'Le cavalier d7 est cloué. Amène une tour contre lui, en un seul coup.', play: 'O-O-O', hint: 'Le grand roque met ta tour en d1.', done: 'Ton roi est à l\'abri et ta tour attaque d7.' },
        { before: 'Rd8', text: 'Le noir défend d7. Casse cette défense.', play: 'Rxd7', hint: 'Ta tour prend en d7.', done: 'Tu donnes la tour, mais l\'autre arrive.' },
        { before: 'Rxd7', text: 'Fais entrer ta dernière pièce.', play: 'Rd1', hint: 'La tour h1 va en d1.', done: 'Toutes tes pièces attaquent. Le fou f8 et la tour h8 du noir n\'ont pas bougé.' },
        { before: 'Qe6', text: 'Prends en d7 avec échec.', play: 'Bxd7+', hint: 'Ton fou b5 prend en d7.', done: 'Le noir peut reprendre avec sa dame ou son cavalier. Il choisit le cavalier, et c\'est perdu tout de suite.' },
        { before: 'Nxd7', text: 'Offre ta dame pour l\'éloigner.', play: 'Qb8+', hint: 'Ta dame va en b8.', done: 'Le cavalier est obligé de prendre.' },
        { before: 'Nxb8', text: 'Termine.', play: 'Rd8#', hint: 'Ta tour va en d8, protégée par le fou.', done: 'Échec et mat !' },
      ],
      end: 'Il te restait une tour et un fou, et ils suffisent. La leçon de Morphy : sors toutes tes pièces, mets ton roi à l\'abri, puis ouvre le centre.',
      replay: 'Magnifique ! Tu as rejoué de mémoire une des plus belles fins de partie du monde.',
    }),
  ] },
  { id: 'beth-opera-defi', phase: 'beth', title: 'Défi : une nuit à l\'Opéra', steps: [
    ...opening('w', {
      fen: '4k2r/p4ppp/4p3/6B1/8/8/PP3PPP/3R2K1 w k - 0 1',
      intro: 'Trois positions inspirées de la partie de Morphy. D\'abord, l\'image finale à reconnaître : une tour et un fou contre un roi resté au centre.',
      steps: [{ text: 'Mate en un coup.', play: 'Rd8#', hint: 'Ton fou protège d8 et interdit e7.', done: 'Échec et mat. On l\'appelle le mat de l\'Opéra.' }],
    }),
    ...opening('w', {
      start: OPERA_END,
      intro: 'Et si le duc et le comte avaient fui avec leur roi, au lieu de reprendre le fou ?',
      steps: [
        { before: 'Kd8', text: 'Le roi s\'enfuit en d8. Donne échec sur la dernière rangée.', play: 'Qb8+', hint: 'Ta dame b3 suit la colonne b jusqu\'au bout.', done: 'Le roi n\'a plus qu\'une case : e7.' },
        { before: 'Ke7', text: 'Mate en un coup.', play: 'Qe8#', hint: 'Ton fou d7 protège une case près du roi.', done: 'Échec et mat. Fuir en d8 perdait donc encore plus vite.' },
      ],
    }),
    ...opening('w', {
      start: OPERA_END,
      intro: 'Même position, mais cette fois le roi fuit de l\'autre côté, en e7.',
      steps: [
        { before: 'Ke7', text: 'Garde l\'initiative : donne échec avec ta dame.', play: 'Qb4+', hint: 'La diagonale de b4 mène au roi.', done: 'Le noir n\'a qu\'une bonne réponse : mettre sa dame devant.' },
        { before: 'Qd6', text: 'La dame noire s\'est mise devant son roi. Prends-la.', play: 'Qxd6+', hint: 'Ta dame prend en d6, protégée par la tour d1.', done: 'Le roi doit reculer.' },
        { before: 'Kd8', text: 'Tu connais la suite. Échec sur la dernière rangée.', play: 'Qb8+', hint: 'Ta dame va en b8.', done: 'Le roi revient en e7.' },
        { before: 'Ke7', text: 'Termine.', play: 'Qe8#', hint: 'Ton fou d7 protège la case e8.', done: 'Échec et mat ! Aucune fuite ne sauvait les noirs.' },
      ],
      end: 'Fuir par la gauche ou par la droite, reprendre avec le cavalier : le mat arrive à chaque fois. Quand toutes tes pièces attaquent, l\'adversaire n\'a plus de bon choix.',
    }),
  ] },
];
