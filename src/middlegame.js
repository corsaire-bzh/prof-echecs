// Leçons de milieu de jeu : les combinaisons, puis les plans, puis des défis mélangés.
import { opening } from './opening.js';

const suite = (fen, steps, extra = {}) => opening('w', { fen, steps, ...extra });

export const MIDDLEGAME = [
  // Combinaisons
  { id: 'reflexe', phase: 'milieu', title: 'Le réflexe avant chaque coup', steps: [
    ...suite('r1bqkbnr/2pp1ppp/p1n5/1p2p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 0 5', [
      { text: 'Le noir vient d\'avancer son pion en b5. Que menace-t-il ? Mets ta pièce attaquée à l\'abri, sur une case utile.', arrows: ['b5c4'], play: 'Bb3', also: ['Bd5'], hint: 'Ton fou est attaqué par un pion. La case b3 est sûre.', done: 'Bien vu. Ton fou est sauvé et vise toujours f7.' },
    ], { intro: 'La plupart des parties entre débutants se perdent sur une pièce donnée. Avant chaque coup, pose-toi deux questions : que menace son dernier coup ? Et ma pièce sera-t-elle en sécurité là où je la mets ?' }),
    ...suite('6k1/1p3ppp/2n5/4p3/8/1Q6/5PPP/4R1K1 w - - 0 1', [
      { text: 'Deux pions noirs sont attaqués : b7 et e5. Un seul est vraiment gratuit. Prends le bon.', arrows: ['b3b7', 'e1e5'], play: 'Qxb7', hint: 'Regarde qui défend chaque pion : le cavalier c6 protège e5.', done: 'Exact. En prenant e5 avec la tour, tu l\'aurais perdue contre un pion.' },
    ]),
    ...suite('r4rk1/ppp2ppp/3b4/8/7q/2P1B3/PP3PPP/RN1Q1RK1 w - - 0 1', [
      { text: 'La dame et le fou noirs visent la même case : h2. Le noir menace mat en un coup ! Pare la menace.', arrows: ['h4h2', 'd6h2'], play: 'g3', also: ['h3'], hint: 'Avance un pion devant ton roi, par exemple celui qui attaque aussi la dame.', done: 'La menace est parée. Cherche toujours ce que veut l\'adversaire avant de penser à ton plan.' },
    ]),
  ] },
  { id: 'echanges', phase: 'milieu', title: 'Compter avant de prendre', steps: [
    ...suite('3r2k1/pp3ppp/5n2/3p4/8/2N2B2/PPP2PPP/3R2K1 w - - 0 1', [
      { text: 'Compte sur la case d5. Tu as trois attaquants : cavalier, fou et tour. Le noir a deux défenseurs : cavalier et tour. Prends !', arrows: ['c3d5', 'f3d5', 'd1d5'], play: 'Nxd5', also: ['Bxd5'], hint: 'Commence par une pièce qui vaut peu, comme le cavalier.', done: 'Après tous les échanges, tu as gagné un pion.' },
    ], { intro: 'Quand plusieurs pièces visent la même case, compte : combien d\'attaquants, combien de défenseurs ? Si tu as plus d\'attaquants, et que tes pièces ne valent pas plus cher, tu peux prendre.' }),
    ...suite('2r3k1/pp3ppp/4p3/3r4/8/1B5P/PP3PP1/3R2K1 w - - 0 1', [
      { text: 'La tour d5 est défendue par un pion, mais tu peux la prendre avec ton fou ou avec ta tour. Quelle pièce choisir ?', arrows: ['b3d5', 'd1d5'], play: 'Bxd5', hint: 'Prends avec la pièce qui vaut le moins.', done: 'Tu donnes 3 points pour en prendre 5.' },
      { before: 'exd5', text: 'Le pion a repris. Il n\'est plus défendu : continue.', play: 'Rxd5', hint: 'Ta tour prend en d5.', done: 'Tu as gagné une tour et un pion contre un fou.' },
    ], { end: 'Retiens l\'ordre : on prend d\'abord avec la pièce la moins chère. Et si le compte n\'est pas bon, on ajoute un attaquant avant de prendre.' }),
  ] },
  { id: 'decouverte', phase: 'milieu', title: 'L\'attaque à la découverte', steps: [
    ...suite('r1b1kb1r/pp3ppp/4p3/3p4/3q4/3B4/PP3PPP/R1BQ1RK1 w kq - 0 1', [
      { text: 'Ta dame regarde la dame noire, mais ton fou d3 est entre les deux. Déplace-le avec échec !', play: 'Bb5+', hint: 'Cherche la case d\'où ton fou attaque le roi e8.', done: 'Le noir doit s\'occuper de l\'échec, il n\'a pas le temps de sauver sa dame.' },
      { before: 'Bd7', text: 'Prends la dame.', play: 'Qxd4', also: ['Bxd7+'], hint: 'La colonne d est ouverte.', done: 'La dame noire est perdue.' },
    ], { intro: 'Attaque à la découverte : une pièce s\'écarte et libère l\'attaque de celle qui est derrière. Tu fais deux menaces en un seul coup.' }),
    ...suite('rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9', [
      { text: 'Commence par le plus surprenant : donne ta dame pour attirer le roi.', play: 'Qd8+', hint: 'Ta dame descend la colonne d jusqu\'au bout.', done: 'Le roi est obligé de prendre.' },
      { before: 'Kxd8', text: 'Écarte ton fou : le roi sera en échec par deux pièces à la fois.', play: 'Bg5+', hint: 'Ton fou va en g5, et ta tour attaque sur la colonne d.', done: 'C\'est un échec double : la seule défense est de bouger le roi.' },
      { before: 'Kc7', text: 'Termine : échec et mat.', play: 'Bd8#', hint: 'Ton fou va en d8, protégé par ta tour.', done: 'Échec et mat ! C\'est une partie célèbre, gagnée par Réti contre Tartakower en 1910.' },
    ], { intro: 'La version la plus forte est l\'échec double : les deux pièces attaquent le roi en même temps.' }),
  ] },
  { id: 'defenseur', phase: 'milieu', title: 'Éliminer le défenseur', steps: [
    ...suite('6k1/pp3ppp/2n5/1B6/3b4/8/PP3PPP/3R2K1 w - - 0 1', [
      { text: 'Ta tour attaque le fou d4, mais le cavalier c6 le protège. Fais disparaître ce défenseur.', arrows: ['d1d4', 'c6d4'], play: 'Bxc6', hint: 'Ton fou b5 peut prendre le cavalier.', done: 'Le fou d4 n\'est plus protégé.' },
      { before: 'bxc6', text: 'Ramasse la pièce.', play: 'Rxd4', hint: 'Ta tour prend en d4.', done: 'Tu as gagné un fou.' },
    ], { intro: 'Quand une pièce est protégée, ne renonce pas : regarde qui la protège, et attaque ce gardien.' }),
    ...suite('5rk1/ppp2ppp/5n2/6B1/8/3B3Q/PPP2PPP/6K1 w - - 0 1', [
      { text: 'Ta dame et ton fou visent h7 : ce serait mat, mais le cavalier f6 défend. Que faire ?', arrows: ['h3h7', 'f6h7'], play: 'Bxf6', hint: 'Prends le cavalier avec ton autre fou.', done: 'Tu gagnes une pièce et tu menaces mat.' },
      { before: 'gxf6', text: 'Le noir a repris sans réfléchir. Échec et mat en un coup !', play: 'Qxh7#', hint: 'Ta dame prend en h7, protégée par le fou d3.', done: 'Échec et mat.' },
    ]),
  ] },
  { id: 'surcharge', phase: 'milieu', title: 'La pièce qui a trop de travail', steps: [
    ...suite('3r2k1/5ppp/8/8/3n4/4B3/5PPP/2R3K1 w - - 0 1', [
      { text: 'La tour noire protège le cavalier d4 et aussi la dernière rangée. Elle ne peut pas tout faire. Profites-en.', arrows: ['d8d4'], play: 'Bxd4', hint: 'Prends le cavalier avec ton fou.', done: 'Si la tour reprend, elle abandonne la dernière rangée.' },
      { before: 'Rxd4', text: 'Le noir a repris. Punis-le.', play: 'Rc8+', hint: 'Ta tour va tout au fond.', done: 'Le roi est enfermé par ses pions.' },
      { before: 'Rd8', text: 'Termine.', play: 'Rxd8#', hint: 'Ta tour prend la tour noire.', done: 'Échec et mat.' },
    ], { intro: 'Une pièce chargée de deux missions finit souvent par en abandonner une. On dit qu\'elle est surchargée.' }),
    ...suite('r4r1k/6pp/7N/8/8/1Q6/5PPP/6K1 w - - 0 1', [
      { text: 'Autre idée proche : attirer une pièce là où elle gêne son propre roi. Donne ta dame !', play: 'Qg8+', hint: 'Ta dame suit la diagonale jusqu\'à g8.', done: 'Le roi ne peut pas prendre, car ton cavalier protège la dame. La tour est obligée.' },
      { before: 'Rxg8', text: 'Le roi est entouré de ses propres pièces. Mate en un coup.', play: 'Nf7#', hint: 'Seul le cavalier peut l\'atteindre.', done: 'Mat à l\'étouffée, une des plus belles combinaisons des échecs.' },
    ]),
  ] },
  { id: 'mats-dame', phase: 'milieu', title: 'Mater avec la dame et une amie', steps: [
    ...suite('r4rk1/ppp2ppp/4p3/8/8/3B3Q/PPP2PPP/6K1 w - - 0 1', [
      { text: 'Dame et fou : ils visent tous les deux h7. Mate en un coup.', play: 'Qxh7#', hint: 'Ta dame prend en h7.', done: 'Échec et mat. Le roi ne peut pas prendre la dame, le fou la protège.' },
    ], { intro: 'La dame seule mate rarement. Avec une pièce qui la soutient, elle est terrible. Voici les trois duos à reconnaître.' }),
    ...suite('r4rk1/pppq1pp1/8/6N1/8/3Q4/PPP2PPP/6K1 w - - 0 1', [
      { text: 'Dame et cavalier : même idée. Mate en un coup.', play: 'Qh7#', hint: 'Le cavalier g5 protège la case h7.', done: 'Échec et mat. Un cavalier en g5 près du roi doit toujours t\'alerter.' },
    ]),
    ...suite('r4rk1/p4p1p/5Pp1/8/7Q/8/5PPP/6K1 w - - 0 1', [
      { text: 'Dame et pion : ton pion f6 contrôle g7. Prépare un mat que le noir ne pourra pas empêcher.', play: 'Qh6', hint: 'Approche ta dame de la case g7.', done: 'Tu menaces mat en g7, et rien ne peut l\'arrêter.' },
      { before: 'Rfe8', text: 'Termine.', play: 'Qg7#', hint: 'Ta dame va en g7, protégée par le pion.', done: 'Échec et mat.' },
    ]),
  ] },
  { id: 'mats-tour', phase: 'milieu', title: 'Mater avec la tour et une amie', steps: [
    ...suite('3r3k/pR6/5N2/8/8/8/5PPP/6K1 w - - 0 1', [
      { text: 'Tour et cavalier, dans le coin. Mate en un coup.', play: 'Rh7#', hint: 'Le cavalier f6 protège h7 et contrôle g8.', done: 'Échec et mat : c\'est le mat des Arabes, vieux de plus de mille ans.' },
    ], { intro: 'La tour aime les lignes ouvertes près du roi. Une pièce amie lui ferme les cases de fuite.' }),
    ...suite('5r2/4Nppk/8/3R4/8/8/5PPP/6K1 w - - 0 1', [
      { text: 'Le cavalier e7 contrôle g8 et g6. Mate en un coup.', arrows: ['e7g8', 'e7g6'], play: 'Rh5#', hint: 'Amène ta tour sur la colonne h.', done: 'Échec et mat : c\'est le mat d\'Anastasie.' },
    ]),
    ...suite('4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16', [
      { text: 'Une fin de partie célèbre. Ton fou contrôle d8 et ta tour attend sur la colonne d. Débarrasse-toi du cavalier d7 en offrant ta dame.', arrows: ['d7b8'], play: 'Qb8+', hint: 'Ta dame va en b8.', done: 'Le cavalier est obligé de prendre.' },
      { before: 'Nxb8', text: 'La colonne d est ouverte. Mate !', play: 'Rd8#', hint: 'Ta tour va en d8, protégée par le fou.', done: 'Échec et mat ! Paul Morphy a joué cela à l\'Opéra de Paris en 1858.' },
    ]),
  ] },
  { id: 'cadeau-grec', phase: 'milieu', title: 'Le sacrifice en h7', steps: suite('rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1', [
    { text: 'Le roi noir a roqué, mais aucune pièce ne défend h7. Ton fou, ton cavalier et ta dame sont prêts. Lance l\'attaque !', arrows: ['d3h7'], play: 'Bxh7+', hint: 'Ton fou d3 prend en h7.', done: 'Tu donnes un fou pour ouvrir la maison du roi.' },
    { before: 'Kxh7', text: 'Amène ton cavalier avec échec.', play: 'Ng5+', hint: 'Le cavalier f3 va en g5.', done: 'La route de ta dame est maintenant libre.' },
    { before: 'Kg8', text: 'Amène la dame : elle menace mat en h7.', play: 'Qh5', hint: 'Ta dame va en h5.', done: 'Le noir ne peut plus se défendre correctement.' },
  ], { intro: 'Certains sacrifices reviennent si souvent qu\'ils ont un nom. Celui-ci s\'appelle le « cadeau grec ». Il faut trois acteurs : le fou, le cavalier et la dame.', end: 'Avant de te lancer, vérifie trois choses : ton fou vise h7, ton cavalier peut aller en g5 sans être pris, ta dame peut aller en h5. S\'il en manque une, attends.', endArrows: ['h5h7', 'g5h7'] }) },
  { id: 'piegee', phase: 'milieu', title: 'Enfermer une pièce', steps: [
    ...suite('6k1/p4ppp/8/8/8/4P3/P2N1PPb/5K2 w - - 0 1', [
      { text: 'Le fou noir a été gourmand : il a pris un pion en h2. Ferme-lui la porte.', play: 'g3', hint: 'Le pion g avance d\'une case.', done: 'Le fou ne peut plus sortir.' },
      { before: 'a5', text: 'Va le chercher avec ton roi.', play: 'Kg2', hint: 'Ton roi va en g2.', done: 'Le fou est attaqué et n\'a aucune fuite.' },
    ], { intro: 'Une pièce qui n\'a plus de case de fuite est perdue, même si elle vaut cher. C\'est vrai pour ton adversaire… et pour toi.', end: 'Avant de prendre un pion loin de tes autres pièces, demande-toi toujours : « Est-ce que je pourrai ressortir ? »' }),
  ] },
  { id: 'defendre', phase: 'milieu', title: 'Sauver une partie perdue', steps: suite('6k1/6p1/4pp2/7Q/8/1r6/1q3PPP/6K1 w - - 0 1', [
    { text: 'Tu as une tour de moins et le noir menace mat en b1. Mais son roi est mal protégé. Donne échec !', arrows: ['b2b1'], play: 'Qe8+', hint: 'Ta dame va en e8.', done: 'Le roi n\'a qu\'une case : h7.' },
    { before: 'Kh7', text: 'Encore échec.', play: 'Qh5+', hint: 'Ta dame revient en h5.', done: 'Le roi doit retourner en g8… et tu recommences.' },
  ], { intro: 'Même perdu, on peut souvent se sauver. L\'arme la plus utile est l\'échec perpétuel : des échecs sans fin que l\'adversaire ne peut pas arrêter.', end: 'Quand la même position revient trois fois, la partie est nulle. Un demi-point sauvé ! Ne te décourage donc jamais trop vite.' }) },

  // Plans
  { id: 'ameliorer', phase: 'plans', title: 'Que faire quand il n\'y a rien à faire ?', steps: suite('r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BPP1N1P/PP3PP1/RNBQR1K1 w - - 0 10', [
    { text: 'Ici, rien à prendre et aucune menace. Quelle pièce n\'a encore rien fait ? Sors-la.', play: 'Nbd2', hint: 'Le cavalier b1 dort encore.', done: 'Il commence un long voyage.' },
    { before: 'Bb7', text: 'Continue vers le roi noir, en passant derrière tes pièces.', play: 'Nf1', hint: 'La tour a libéré la case f1.', done: 'Un pas en arrière pour mieux sauter.' },
    { before: 'Re8', text: 'Amène-le sur sa meilleure case.', play: 'Ng3', also: ['Ne3'], hint: 'De g3, il surveille f5 et h5.', done: 'Le cavalier inutile est devenu une pièce d\'attaque.' },
  ], { intro: 'C\'est la question la plus difficile du milieu de jeu. Une méthode simple marche presque toujours : trouve ta pièce la moins utile, et améliore-la.', end: 'La méthode : 1. Y a-t-il un danger ? 2. Y a-t-il quelque chose à prendre ? 3. Sinon, améliore ta plus mauvaise pièce.', endArrows: ['g3f5', 'g3h5'] }) },
  { id: 'colonnes', phase: 'plans', title: 'Donner du travail aux tours', steps: [
    ...suite('r4rk1/pp2bppp/2n2n2/8/8/2N1BN2/PP3PPP/R4RK1 w - - 0 1', [
      { text: 'La colonne d n\'a plus aucun pion. Prends-la avec une tour.', play: 'Rfd1', also: ['Rad1'], hint: 'La tour f1 peut aller en d1.', done: 'Ta tour voit maintenant jusqu\'au bout de l\'échiquier.' },
    ], { intro: 'Une tour derrière ses pions ne sert à rien. Elle a besoin d\'une colonne ouverte, c\'est-à-dire sans aucun pion.' }),
    ...suite('r4rk1/pp3ppp/4p3/8/8/4P3/PP1R1PPP/5RK1 w - - 0 1', [
      { text: 'Une tour sur la colonne, c\'est bien. Deux, c\'est mieux. Double tes tours.', play: 'Rfd1', hint: 'Place la deuxième tour derrière la première.', done: 'Le noir ne pourra pas te disputer la colonne.' },
    ]),
    ...suite('5rk1/pp3ppp/8/8/8/8/PP3PPP/3R2K1 w - - 0 1', [
      { text: 'Le rêve d\'une tour : la septième rangée, là où sont les pions adverses. Installe-la.', play: 'Rd7', hint: 'Ta tour monte jusqu\'en d7.', done: 'Elle attaque b7 et gêne tout le camp noir.' },
    ]),
  ] },
  { id: 'avant-poste', phase: 'plans', title: 'Une belle case pour le cavalier', steps: suite('r2q1rk1/pp2bpp1/3p3p/4p3/4P3/2N4P/PPP2PP1/R2Q1RK1 w - - 0 1', [
    { text: 'Regarde la case d5 : plus aucun pion noir ne peut la défendre. Installe-toi.', arrows: ['c3d5'], play: 'Nd5', hint: 'Le cavalier c3 va en d5.', done: 'Au centre, un cavalier contrôle jusqu\'à huit cases.' },
    { before: 'Bg5', text: 'Soutiens ton cavalier avec un pion, pour qu\'il reste là longtemps.', arrows: ['c2c4'], play: 'c4', also: ['c3'], hint: 'Le pion c avance de deux cases.', done: 'Ton cavalier est solide comme un roc. Le fou noir, lui, ne peut pas l\'attaquer : il est sur l\'autre couleur de cases.' },
  ], { intro: 'Un cavalier est très fort sur une case avancée d\'où aucun pion ne peut le chasser. On appelle cette case un avant-poste.', end: 'Le même conseil vaut pour toi : avant d\'avancer un pion, regarde quelle case il ne pourra plus jamais défendre.' }) },
  { id: 'pions', phase: 'plans', title: 'Pions forts et pions faibles', steps: [
    ...suite('r4rk1/pp3ppp/2n5/3p4/8/4PN2/PP3PPP/R4RK1 w - - 0 1', [
      { text: 'Le pion d5 est isolé : aucun pion voisin ne peut le défendre. Bloque-le en plaçant ton cavalier juste devant.', play: 'Nd4', hint: 'Le cavalier f3 va en d4.', done: 'Un pion bloqué devient une cible facile. Tes tours pourront l\'attaquer.' },
    ], { intro: 'Les pions sont le squelette de ta position. Un pion est faible quand aucun autre pion ne peut le défendre : on dit qu\'il est isolé. Il est fort quand plus rien ne lui barre la route : on dit qu\'il est passé.' }),
    ...suite('5rk1/5ppp/8/3P4/8/8/5PPP/3R2K1 w - - 0 1', [
      { text: 'Ton pion d5 est passé : aucun pion noir ne peut l\'arrêter. Et ta tour le pousse par derrière. Avance !', play: 'd6', hint: 'Le pion d avance d\'une case.', done: 'Chaque pas le rapproche de la dame. Le noir doit utiliser une pièce pour le surveiller.' },
      { before: 'Rd8', text: 'Continue.', play: 'd7', hint: 'Encore une case.', done: 'La tour noire est coincée devant ton pion.' },
    ], { end: 'Deux règles : place ta tour derrière ton pion passé, et pousse-le tant que tu ne risques pas de le perdre.' }),
  ] },
  { id: 'simplifier', phase: 'plans', title: 'Gagner quand on a une pièce de plus', steps: suite('3q1rk1/pp3pp1/7p/8/8/3Q1N2/PP3PPP/3R2K1 w - - 0 1', [
    { text: 'Tu as un cavalier de plus. Échange les dames.', arrows: ['d3d8'], play: 'Qxd8', hint: 'Ta dame prend en d8.', done: 'Sans sa dame, le noir ne peut presque plus t\'attaquer.' },
    { before: 'Rxd8', text: 'Échange aussi les tours.', play: 'Rxd8+', hint: 'Ta tour prend en d8.', done: 'Il ne reste que ton cavalier contre rien du tout.' },
  ], { intro: 'Tu as pris une pièce : comment gagner ensuite ? Échange les pièces, mais garde tes pions. Moins il y a de pièces, plus ton avantage compte.', end: 'À l\'inverse, si tu as une pièce de moins, évite les échanges et cherche des complications.' }) },
  { id: 'attaque-roi', phase: 'plans', title: 'Attaquer le roi roqué', steps: suite('r2q1rk1/pp1bppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/2KR1B1R w - - 0 10', [
    { text: 'Ton roi est à gauche, celui du noir à droite. Tu peux donc lancer tes pions vers lui sans danger pour toi. Avance le pion h.', play: 'h4', also: ['g4'], hint: 'Le pion h avance de deux cases.', done: 'But : ouvrir la colonne h pour ta tour.' },
  ], { intro: 'Pour attaquer un roi, il faut plus d\'attaquants que de défenseurs, et une ligne ouverte pour les amener.', end: 'La suite de l\'attaque : pousse h5, échange les pions en g6, puis viens en h6 avec ton fou et ta dame. Attention : si les deux rois ont roqué du même côté, avancer ces pions découvre aussi ton propre roi.', endArrows: ['h4h5', 'e3h6'] }) },
  { id: 'defis', phase: 'plans', title: 'Défis mélangés', steps: [
    ...suite('4k3/ppp2ppp/8/8/7b/8/PP3PPP/3Q2K1 w - - 0 1', [
      { text: 'Défi 1.', play: 'Qa4+', hint: 'Cherche un échec qui attaque aussi le fou.', done: 'Fourchette de la dame : le roi doit parer l\'échec, et tu prends le fou.' },
    ], { intro: 'Dans une vraie partie, personne ne te dit quelle idée chercher. Ici non plus ! Regarde les échecs, puis les prises, puis les menaces.' }),
    ...suite('4k3/ppp2ppp/3p4/4n3/8/8/PPP2PPP/4R1K1 w - - 0 1', [
      { text: 'Défi 2.', play: 'f4', hint: 'Le cavalier est cloué devant son roi. Attaque-le avec un pion.', done: 'Une pièce clouée ne peut pas fuir : le cavalier est perdu.' },
    ]),
    ...suite('2r1r1k1/5ppp/8/8/8/8/2Q2PPP/2R3K1 w - - 0 1', [
      { text: 'Défi 3. Il y a un mat en deux coups.', play: 'Qxc8', hint: 'Le roi noir est enfermé par ses pions. Un sacrifice ouvre la dernière rangée.', done: 'La dame n\'est pas perdue pour rien.' },
      { before: 'Rxc8', text: 'Termine.', play: 'Rxc8#', hint: 'Ta tour prend en c8.', done: 'Échec et mat du couloir.' },
    ]),
    ...suite('r2qkbnr/ppp2ppp/2np4/4p2b/2B1P3/2N2N1P/PPPP1PP1/R1BQK2R w KQkq - 1 6', [
      { text: 'Défi 4. Le fou h5 cloue ton cavalier. Vraiment ?', play: 'Nxe5', hint: 'Rappelle-toi le mat de Légal.', done: 'Si le noir prend ta dame, tu mates avec le fou en f7 puis le cavalier en d5. S\'il prend le cavalier, tu prends le fou h5 et tu gardes un pion de plus.' },
    ], { end: 'Bravo ! Refais cette leçon dans quelques jours : reconnaître ces images rapidement, c\'est cela, progresser aux échecs.' }),
  ] },
];
