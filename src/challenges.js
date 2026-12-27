// Défis : miniatures, erreurs fréquentes, sacrifices et gaffes de parties connues.
import { opening } from './opening.js';

export const CHALLENGES = [
  { id: 'six-coups', phase: 'defis', title: 'Perdu en six coups !', steps: [
    ...opening('w', {
      start: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2',
      intro: 'Des parties peuvent finir avant même d\'avoir commencé. Premier piège : tu as les blancs, dans une Caro-Kann. Ta dame en e2 a l\'air mal placée, mais elle prépare quelque chose.',
      steps: [{ before: 'Ngf6', text: 'Le noir a sorti son cavalier sans se méfier. Échec et mat en un coup !', play: 'Nd6#', hint: 'Le pion e7 est cloué par ta dame. Ton cavalier peut sauter en d6.', done: 'Mat au sixième coup ! Le pion e7 ne peut pas prendre, car il ouvrirait la colonne à ta dame.' }],
    }),
    ...opening('b', {
      start: 'd4 Nf6 Nd2 e5 dxe5 Ng4',
      intro: 'Deuxième piège, avec les noirs. Ton cavalier est en g4. Les blancs veulent le chasser avec un pion.',
      steps: [{ before: 'h3', text: 'Ton cavalier est attaqué. Au lieu de reculer, fais un coup qui a l\'air impossible !', play: 'Ne3', hint: 'Saute là où ton cavalier attaque la dame blanche.', done: 'La dame est attaquée et n\'a aucune case. Si le pion f2 prend ton cavalier, Dh4+ mène au mat.' }],
    }),
    ...opening('b', {
      start: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5',
      intro: 'Troisième piège, encore avec les noirs. Les blancs ont pris un pion qui avait l\'air gratuit en e5.',
      steps: [
        { text: 'Attaque deux choses à la fois avec ta dame.', play: 'Qg5', hint: 'Cherche une case d\'où ta dame voit le cavalier e5 et le pion g2.', done: 'Le cavalier et le pion g2 sont attaqués.' },
        { before: 'Nxf7', text: 'Les blancs sont gourmands : ils attaquent ta dame et ta tour. Ignore-les !', play: 'Qxg2', hint: 'Ta dame prend en g2.', done: 'Tu attaques la tour h1, et bien plus encore.' },
        { before: 'Rf1', text: 'Donne échec.', play: 'Qxe4+', hint: 'Ta dame prend en e4.', done: 'Le roi blanc est presque enfermé.' },
        { before: 'Be2', text: 'Termine.', play: 'Nf3#', hint: 'Ton cavalier saute en f3.', done: 'Mat à l\'étouffée !' },
      ],
      end: 'Attention, ce dernier piège ne marche que si l\'adversaire est trop gourmand. S\'il joue simplement, tu es un peu moins bien. À retenir surtout pour ne pas tomber dedans.',
    }),
  ] },
  { id: 'erreurs-classiques', phase: 'defis', title: 'Les erreurs qu\'on voit toujours', steps: [
    ...opening('w', {
      start: 'e4 e5 Nf3 f6',
      intro: 'À ton niveau et bien au-dessus, les mêmes erreurs reviennent sans cesse. Apprends à les punir. Première erreur : protéger e5 avec le pion f.',
      steps: [
        { text: 'Le pion f6 affaiblit le roi noir. Punis-le, même en donnant une pièce.', play: 'Nxe5', hint: 'Prends le pion e5 avec ton cavalier.', done: 'Tu offres un cavalier contre une attaque terrible.' },
        { before: 'fxe5', text: 'Le noir a accepté. Donne échec.', play: 'Qh5+', hint: 'La diagonale vers le roi est ouverte.', done: 'Le pion f6 n\'est plus là pour protéger le roi.' },
        { before: 'Ke7', text: 'Le roi est sorti. Continue avec échec.', play: 'Qxe5+', hint: 'Ta dame prend en e5.', done: 'Le roi doit encore fuir.' },
        { before: 'Kf7', text: 'Amène un attaquant de plus, avec échec.', play: 'Bc4+', hint: 'Ton fou f1 va en c4.', done: 'Le roi noir est perdu au milieu de l\'échiquier.' },
      ],
    }),
    ...opening('w', {
      start: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6',
      intro: 'Deuxième erreur : ne voir qu\'une menace sur deux. Le noir vient de protéger f7 contre ta dame et ton fou. Tout va bien, croit-il.',
      steps: [{ text: 'Trouve un coup qui attaque deux pions en même temps.', play: 'Qb3', hint: 'Une case d\'où ta dame voit à la fois f7 et b7.', done: 'Double attaque : le noir ne peut pas tout défendre. Paul Morphy a joué ce coup en 1858.' }],
    }),
    ...opening('w', {
      start: 'e4 e5 Bc4 Nc6 Qh5',
      intro: 'Troisième erreur : attaquer la dame sans regarder ce qu\'elle menace.',
      steps: [{ before: 'Nf6', text: 'Le noir est content d\'attaquer ta dame. Que n\'a-t-il pas vu ?', play: 'Qxf7#', hint: 'Regarde la case f7 : qui l\'attaque, qui la défend ?', done: 'Échec et mat. Avant d\'attaquer, regarde toujours ce que l\'autre menace.' }],
    }),
  ] },
  { id: 'sacrifices-fous', phase: 'defis', title: 'Les sacrifices les plus fous', steps: [
    ...opening('w', {
      start: 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6',
      intro: 'L\'Immortelle, Londres, 1851. Anderssen a les blancs. Il a déjà donné ses deux tours et un fou ! À toi de finir la partie la plus célèbre du monde.',
      steps: [
        { text: 'Commence par un échec du cavalier.', play: 'Nxg7+', hint: 'Ton cavalier f5 prend en g7.', done: 'Le roi noir n\'a qu\'une seule case.' },
        { before: 'Kd8', text: 'Et maintenant, donne aussi ta dame !', play: 'Qf6+', hint: 'Ta dame descend en f6. Elle force le cavalier g8 à bouger.', done: 'Le cavalier doit prendre, et la case e7 n\'est plus gardée.' },
        { before: 'Nxf6', text: 'Mate avec ce qu\'il te reste.', play: 'Be7#', hint: 'Ton fou d6 va en e7.', done: 'Échec et mat avec trois petites pièces, contre une armée presque complète.' },
      ],
    }),
    ...opening('b', {
      start: 'd4 d5 Nf3 e6 e3 c5 c4 Nc6 Nc3 Nf6 dxc5 Bxc5 a3 a6 b4 Bd6 Bb2 O-O Qd2 Qe7 Bd3 dxc4 Bxc4 b5 Bd3 Rd8 Qe2 Bb7 O-O Ne5 Nxe5 Bxe5 f4 Bc7 e4 Rac8 e5 Bb6+ Kh1 Ng4 Be4',
      intro: 'L\'Immortelle de Rubinstein, Łódź, 1907. Tu as les noirs. Toutes tes pièces regardent le roi blanc : c\'est le moment.',
      steps: [
        { text: 'Amène ta dame tout près du roi. Elle menace mat en h2.', play: 'Qh4', hint: 'Ta dame va en h4.', done: 'Les blancs doivent réagir tout de suite.' },
        { before: 'g3', text: 'Ta dame est attaquée. Ne la sauve pas : prends le cavalier qui protège e4 !', play: 'Rxc3', hint: 'La tour c8 prend en c3.', done: 'Un premier sacrifice : ta dame reste en prise.' },
        { before: 'gxh4', text: 'Les blancs ont pris ta dame. Donne encore une tour !', play: 'Rd2', hint: 'La tour d8 va en d2 et attaque la dame.', done: 'La dame blanche protégeait e4. Tu la détournes.' },
        { before: 'Qxd2', text: 'La grande diagonale est à toi.', play: 'Bxe4+', hint: 'Ton fou b7 prend en e4 avec échec.', done: 'Le roi blanc est piégé dans son coin.' },
        { before: 'Qg2', text: 'Le coup final, tranquille et terrible.', play: 'Rh3', hint: 'Ta tour c3 va en h3 et vise h2.', done: 'Le mat en h2 ne peut plus être évité. Les blancs ont abandonné.' },
      ],
      end: 'Tu n\'as pas besoin de trouver ça tout seul en partie ! Retiens l\'idée : quand toutes tes pièces visent le roi, cherche les coups forcés, même les plus surprenants.',
    }),
  ] },
  { id: 'gaffes-celebres', phase: 'defis', title: 'Même les champions gaffent', steps: [
    ...opening('w', {
      start: 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 Nc3',
      intro: 'En 1988, Anand, futur champion du monde, a perdu une partie en six coups contre Zapata. Tu joues les blancs.',
      steps: [
        { before: 'Bf5', text: 'Anand protège son cavalier avec le fou. C\'est la gaffe ! Trouve le coup qui gagne une pièce.', play: 'Qe2', hint: 'Attaque le cavalier e4 une fois de plus, sur la colonne du roi.', done: 'Le cavalier est cloué devant son roi. Anand a abandonné ici.' },
        { before: 'd5', text: 'S\'il avait continué en protégeant encore son cavalier, qu\'aurais-tu joué ?', play: 'd3', hint: 'Attaque la pièce clouée avec un pion.', done: 'Le cavalier ne peut pas bouger : il est perdu.' },
      ],
    }),
    ...opening('w', {
      start: 'd4 Nf6 c4 e6 Nf3 b6 a3 Ba6 Qc2 Bb7 Nc3 c5 e4 cxd4 Nxd4 Nc6 Nxc6 Bxc6 Bf4 Nh5 Be3',
      intro: 'En 1993, le grand Karpov, ancien champion du monde, joue avec les noirs contre Christiansen. Il développe tranquillement son fou…',
      steps: [{ before: 'Bd6', text: 'Un coup de dame gagne une pièce sur-le-champ. Lequel ?', play: 'Qd1', hint: 'Deux pièces noires ne sont pas protégées : d6 et h5. Une seule case les voit toutes les deux. Et si tu reculais ?', done: 'Double attaque en reculant ! Karpov a abandonné aussitôt.' }],
      end: 'Si de tels champions font ces erreurs, tu as le droit d\'en faire aussi. L\'important est de vérifier, à chaque coup, quelles pièces ne sont pas protégées.',
    }),
  ] },
];
