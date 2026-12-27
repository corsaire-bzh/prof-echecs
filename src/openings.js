// Ouvertures de base et pièges.
import { opening } from './opening.js';

export const OPENINGS = [
  // Principes et pièges
  { id: 'erreurs', phase: 'ouverture', title: 'Les erreurs du début de partie', steps: [
    ...opening('b', {
      intro: 'Au début, chaque coup doit servir à quelque chose. Les erreurs les plus courantes : jouer trop de pions, bouger deux fois la même pièce, sortir la dame trop tôt et oublier son roi au centre.',
      steps: [{ before: 'e4 e5 Nf3', text: 'Tu as les noirs. Le cavalier blanc attaque ton pion e5. Protège-le en sortant une pièce : tu fais deux choses en un seul coup.', arrows: ['f3e5'], play: 'Nc6', hint: 'Un cavalier peut défendre e5 depuis c6.', done: 'Oui. Protéger et développer en même temps, c\'est toujours un bon réflexe.' }],
    }),
    ...opening('w', {
      start: 'e4 e5 Nf3 Nf6 Nxe5 Nxe4',
      intro: 'Voyons pourquoi un roi resté au centre est en danger. Tu as les blancs. Le noir vient de prendre ton pion e4, mais la colonne e est ouverte et son roi est au bout.',
      steps: [
        { text: 'Attaque le cavalier e4 avec ta dame, sur la colonne du roi.', play: 'Qe2', hint: 'Avance ta dame d\'une case, juste devant ton roi.', done: 'Le cavalier est attaqué, et le roi noir est sur la même colonne que ta dame.' },
        { before: 'Nf6', text: 'Le cavalier noir s\'est sauvé, mais c\'est une grosse erreur. Si ton cavalier quitte la colonne, ta dame donne échec. Choisis la case où il attaque aussi la dame noire.', arrows: ['e5c6'], play: 'Nc6+', hint: 'Depuis c6, ton cavalier vise d8.', done: 'Échec à la découverte : le noir doit s\'occuper de son roi, puis tu prends sa dame.' },
      ],
      end: 'Retiens la liste avant de passer à l\'attaque : un pion au centre, les cavaliers et les fous sortis, le roi roqué.',
    }),
  ] },
  { id: 'pieges', phase: 'ouverture', title: 'Deux mats éclair', steps: [
    ...opening('b', {
      intro: 'Le mat du sot est le mat le plus rapide des échecs. Tu as les noirs, et les blancs ouvrent la porte de leur roi.',
      steps: [
        { before: 'f3', text: 'Les blancs ont joué f3, un mauvais premier coup. Prends le centre et ouvre la route de ta dame.', play: 'e5', hint: 'Avance de deux cases le pion devant ton roi.', done: 'Ta dame peut maintenant sortir en diagonale.' },
        { before: 'g4', text: 'Deuxième erreur : g4. Échec et mat en un coup !', play: 'Qh4#', hint: 'Ta dame va au bord, sur la diagonale du roi blanc.', done: 'Échec et mat ! La leçon : n\'avance pas les pions f et g au début.' },
      ],
    }),
    ...opening('w', {
      start: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6',
      intro: 'Voici le mat de Légal. Tu as les blancs. Ton cavalier f3 semble cloué : s\'il bouge, le fou noir peut prendre ta dame. Et pourtant…',
      steps: [
        { text: 'Prends le pion e5 avec ton cavalier, même si ta dame reste en prise.', play: 'Nxe5', hint: 'Ton cavalier f3 prend en e5.', done: 'Si le noir reprend le cavalier avec son pion, ta dame prend le fou g4 et tu as gagné un pion.' },
        { before: 'Bxd1', text: 'Le noir est gourmand : il a pris ta dame. Donne échec avec ton fou.', play: 'Bxf7+', hint: 'Le fou c4 vise f7.', done: 'Le roi noir n\'a qu\'une seule case.' },
        { before: 'Ke7', text: 'Termine : échec et mat en un coup.', play: 'Nd5#', hint: 'Ton cavalier c3 saute au centre.', done: 'Échec et mat avec trois petites pièces !' },
      ],
      end: 'Retiens surtout l\'idée : avant de prendre une pièce offerte, demande-toi toujours pourquoi l\'adversaire te la laisse.',
    }),
  ] },
  { id: 'cavalier-g5', phase: 'ouverture', title: 'Parer l\'attaque sur f7', steps: opening('b', {
    intro: 'Une attaque que tu verras souvent : un cavalier et un fou visent ensemble ton pion f7. Tu as les noirs, voyons comment répondre.',
    steps: [
      { before: 'e4', text: 'Prends ta part du centre.', play: 'e5', hint: 'Avance de deux cases le pion devant ton roi.', done: 'Bien.' },
      { before: 'Nf3', text: 'Protège ton pion e5 en sortant un cavalier.', play: 'Nc6', hint: 'Ton cavalier b8 va en c6.', done: 'Le pion est défendu.' },
      { before: 'Bc4', text: 'Sors l\'autre cavalier, en attaquant le pion e4.', play: 'Nf6', hint: 'La case f6.', done: 'Tu développes et tu menaces.' },
      { before: 'Ng5', text: 'Voilà l\'attaque : f7 est visé deux fois. Coupe la diagonale du fou avec un pion.', arrows: ['c4f7', 'g5f7'], play: 'd5', hint: 'Avance de deux cases le pion devant ta dame.', done: 'Le fou ne voit plus f7.' },
      { before: 'exd5', text: 'Reprendre en d5 avec le cavalier est dangereux : le cavalier blanc peut sacrifier en f7. Attaque plutôt le fou.', play: 'Na5', hint: 'Ton cavalier c6 va au bord, d\'où il vise c4.', done: 'Exception à la règle « pas de cavalier au bord » : ici, il attaque le fou.' },
      { before: 'Bb5+', text: 'Échec. Pare-le avec un pion qui attaque aussi le fou.', play: 'c6', hint: 'Avance le pion c d\'une case.', done: 'L\'échec est paré.' },
      { before: 'dxc6', text: 'Reprends le pion.', play: 'bxc6', hint: 'Ton pion b prend en c6.', done: 'Le fou blanc est encore attaqué.' },
    ],
    end: 'Tu as un pion de moins, mais tes pièces sortent vite et les blancs doivent reculer. Ton roi ne risque plus rien sur f7.',
    replay: 'Très bien : cette attaque ne te fera plus peur.',
  }) },

  // Avec les blancs
  { id: 'italienne', phase: 'blancs', title: 'La partie italienne', steps: opening('w', {
    intro: 'La meilleure ouverture pour débuter : chaque coup suit une règle simple. Idée : viser f7, roquer vite, puis pousser d4.',
    steps: [
      { text: 'Occupe le centre avec le pion du roi.', play: 'e4', hint: 'Le pion devant ton roi, de deux cases.', done: 'Le centre est pris, ta dame et ton fou peuvent sortir.' },
      { before: 'e5', text: 'Sors un cavalier en attaquant e5.', play: 'Nf3', hint: 'Le cavalier de droite.', done: 'Le noir doit défendre son pion.' },
      { before: 'Nc6', text: 'Sors ton fou vers f7, le point faible.', play: 'Bc4', hint: 'La case c4.', done: 'C\'est ce coup qui donne son nom à la partie italienne.' },
      { before: 'Bc5', text: 'Prépare la poussée d4 avec un petit pion.', play: 'c3', hint: 'Le pion c avance d\'une case.', done: 'Si tu pousses d4 plus tard et que le noir prend, tu pourras reprendre avec ce pion.' },
      { before: 'Nf6', text: 'Le cavalier noir attaque ton pion e4. Protège-le avec un pion.', arrows: ['f6e4'], play: 'd3', hint: 'Le pion d avance d\'une case.', done: 'Le centre est solide et ton autre fou a de la place.' },
      { before: 'd6', text: 'Mets ton roi à l\'abri.', play: 'O-O', hint: 'Ton roi va de e1 à g1.', done: 'Ouverture réussie !' },
    ],
    end: 'La suite : amène ta tour en e1, ton cavalier b1 en d2, puis pousse d4 quand tout est prêt.',
    endArrows: ['f1e1', 'b1d2'],
    replay: 'Bravo, tu connais la partie italienne. Essaie-la dans ta prochaine partie avec les blancs.',
  }) },
  { id: 'londres', phase: 'blancs', title: 'Le système de Londres', steps: opening('w', {
    intro: 'Une ouverture très pratique : tu joues presque les mêmes coups quoi que fasse l\'adversaire. Idée : une pyramide de pions solide et un fou actif.',
    steps: [
      { text: 'Commence par le pion de la dame.', play: 'd4', hint: 'Le pion devant ta dame, de deux cases.', done: 'Ce pion est déjà protégé par ta dame.' },
      { before: 'd5', text: 'Sors tout de suite ton fou de gauche, avant de fermer sa route avec un pion.', play: 'Bf4', hint: 'Le fou c1 va en f4.', done: 'C\'est le coup clé du système de Londres.' },
      { before: 'Nf6', text: 'Soutiens ton pion d4 et ouvre la route de l\'autre fou.', play: 'e3', hint: 'Le pion e avance d\'une case.', done: 'Le fou f4 est déjà dehors, donc ce pion ne l\'enferme pas.' },
      { before: 'c5', text: 'Le noir attaque ton centre. Renforce-le avec un autre pion.', arrows: ['c5d4'], play: 'c3', hint: 'Le pion c avance d\'une case.', done: 'Ta pyramide est complète : c3, d4, e3.' },
      { before: 'Nc6', text: 'Sors ton cavalier de gauche. La case c3 est occupée, trouve l\'autre.', play: 'Nd2', hint: 'La case d2.', done: 'Depuis d2, il soutient le centre.' },
      { before: 'e6', text: 'Sors l\'autre cavalier, celui de droite.', play: 'Ngf3', hint: 'La case f3, comme d\'habitude.', done: 'Il pourra s\'installer en e5 plus tard.' },
      { before: 'Bd6', text: 'Le noir propose un échange de fous. Recule le tien : si le noir prend, tu reprends avec le pion h et ta tour a une colonne ouverte.', arrows: ['d6f4'], play: 'Bg3', hint: 'Recule d\'une case en diagonale.', done: 'Le fou reste sur sa belle diagonale.' },
      { before: 'O-O', text: 'Sors ton dernier fou, vers le roi noir.', play: 'Bd3', hint: 'La case d3 vise h7.', done: 'Tout est sorti : il ne reste qu\'à roquer.' },
    ],
    end: 'La suite : roque, puis installe ton cavalier en e5 et attaque du côté du roi.',
    endArrows: ['f3e5', 'd3h7'],
    replay: 'Tu as un système complet pour jouer avec les blancs.',
  }) },
  { id: 'ecossaise', phase: 'blancs', title: 'La partie écossaise', steps: opening('w', {
    intro: 'Tu aimes les positions ouvertes ? Ici, on ouvre le centre dès le troisième coup pour que les pièces sortent vite.',
    steps: [
      { text: 'Occupe le centre avec le pion du roi.', play: 'e4', hint: 'Le pion devant ton roi, de deux cases.', done: 'Bien.' },
      { before: 'e5', text: 'Sors un cavalier en attaquant e5.', play: 'Nf3', hint: 'Le cavalier de droite.', done: 'Comme dans l\'italienne.' },
      { before: 'Nc6', text: 'Ouvre le centre tout de suite.', play: 'd4', hint: 'Le pion devant ta dame, de deux cases.', done: 'C\'est la partie écossaise.' },
      { before: 'exd4', text: 'Reprends le pion avec ton cavalier.', play: 'Nxd4', hint: 'Ton cavalier f3 prend en d4.', done: 'Ton cavalier est très fort au centre.' },
      { before: 'Nf6', text: 'Le noir attaque ton pion e4. Protège-le en sortant une pièce.', arrows: ['f6e4'], play: 'Nc3', hint: 'L\'autre cavalier peut défendre e4.', done: 'Protéger et développer en un seul coup.' },
      { before: 'Bb4', text: 'Le fou noir cloue ton cavalier c3 : il ne protège plus vraiment e4. Avant de sortir ton fou, échange les cavaliers.', arrows: ['b4c3'], play: 'Nxc6', hint: 'Ton cavalier d4 prend en c6.', done: 'Le noir doit reprendre avec un pion.' },
      { before: 'bxc6', text: 'Protège maintenant ton pion e4 avec ton fou.', play: 'Bd3', hint: 'La case d3.', done: 'Le pion est défendu et tu peux roquer.' },
      { before: 'd5', text: 'Le noir attaque ton pion au centre. Échange-le.', arrows: ['d5e4'], play: 'exd5', hint: 'Ton pion e4 prend en d5.', done: 'Le centre s\'ouvre.' },
      { before: 'cxd5', text: 'La colonne e est ouverte : mets vite ton roi à l\'abri.', play: 'O-O', hint: 'Ton roi va de e1 à g1.', done: 'Ton roi est en sécurité.' },
    ],
    end: 'La suite : ton fou c1 peut aller en g5 pour clouer le cavalier noir, et ta tour sur la colonne e ouverte.',
    endArrows: ['c1g5', 'f1e1'],
    replay: 'Bravo, c\'est une ouverture de grand joueur : Garry Kasparov l\'a jouée en championnat du monde.',
  }) },
  { id: 'gambit-dame', phase: 'blancs', title: 'Le gambit de la dame', steps: [
    ...opening('w', {
      intro: 'Un gambit, c\'est un pion offert pour obtenir autre chose. Ici, tu proposes ton pion c pour détourner le pion central noir.',
      steps: [
        { text: 'Commence par le pion de la dame.', play: 'd4', hint: 'Le pion devant ta dame, de deux cases.', done: 'Bien.' },
        { before: 'd5', text: 'Attaque le pion d5 avec ton pion c.', play: 'c4', hint: 'Le pion c avance de deux cases.', done: 'C\'est le gambit de la dame.' },
        { before: 'e6', text: 'Le noir protège son pion. Attaque-le une deuxième fois en sortant une pièce.', play: 'Nc3', hint: 'Le cavalier de gauche vise d5.', done: 'La pression monte sur d5.' },
        { before: 'Nf6', text: 'Cloue le cavalier noir sur sa dame.', play: 'Bg5', hint: 'Ton fou c1 va jusqu\'en g5.', done: 'Le cavalier défend d5, et il est maintenant gêné.' },
        { before: 'Be7', text: 'Ouvre la route de ton autre fou.', play: 'e3', hint: 'Le pion e avance d\'une case.', done: 'Ton pion c4 est aussi protégé par le fou f1.' },
        { before: 'O-O', text: 'Sors ton dernier cavalier.', play: 'Nf3', hint: 'La case f3.', done: 'Il ne reste que le fou f1 à sortir avant de roquer.' },
      ],
      end: 'La suite : sors ton fou en d3, roque, puis place une tour sur la colonne c.',
      endArrows: ['f1d3', 'a1c1'],
      replay: 'Très bien. Voyons maintenant ce qui se passe si le noir prend le pion.',
    }),
    ...opening('w', {
      start: 'd4 d5 c4 dxc4',
      intro: 'Le noir a pris ton pion c4. Pas de panique : s\'il essaie de le garder, il perd bien plus.',
      steps: [
        { text: 'Ouvre la route de ton fou f1 : il vise déjà le pion c4.', play: 'e3', hint: 'Le pion e avance d\'une case.', done: 'Tu menaces de reprendre le pion.' },
        { before: 'b5', text: 'Le noir s\'accroche à son pion. Attaque sa chaîne par le côté.', play: 'a4', hint: 'Le pion a avance de deux cases.', done: 'Le pion b5 est attaqué.' },
        { before: 'c6', text: 'Échange les pions en b5.', play: 'axb5', hint: 'Ton pion a4 prend en b5.', done: 'La diagonale vers la tour a8 va s\'ouvrir.' },
        { before: 'cxb5', text: 'Regarde la grande diagonale : la tour a8 n\'est pas protégée. Attaque-la !', play: 'Qf3', hint: 'Ta dame va en f3.', done: 'Le noir ne peut pas tout sauver : il perd au moins une pièce.' },
      ],
      end: 'Retiens l\'idée : si l\'adversaire prend c4, joue e3 et reprends le pion tranquillement avec ton fou.',
    }),
  ] },

  // Avec les noirs
  { id: 'noirs-e5', phase: 'noirs', title: 'Contre e4 : répondre e5', steps: opening('b', {
    intro: 'Tu as les noirs et les blancs jouent e4, le coup le plus fréquent chez les débutants. La réponse la plus naturelle : occuper le centre toi aussi.',
    steps: [
      { before: 'e4', text: 'Prends ta part du centre.', play: 'e5', hint: 'Le pion devant ton roi, de deux cases.', done: 'Tu es à égalité au centre.' },
      { before: 'Nf3', text: 'Ton pion e5 est attaqué. Protège-le en sortant un cavalier.', arrows: ['f3e5'], play: 'Nc6', hint: 'La case c6.', done: 'Protégé et développé.' },
      { before: 'Bc4', text: 'Sors ton fou sur une diagonale active.', play: 'Bc5', hint: 'La case c5, en face du fou blanc.', done: 'Ton fou vise f2, le point faible des blancs.' },
      { before: 'c3', text: 'Sors ton autre cavalier en attaquant le pion e4.', play: 'Nf6', hint: 'La case f6.', done: 'Les blancs doivent défendre.' },
      { before: 'd3', text: 'Renforce ton pion e5 et ouvre la route de ton dernier fou.', play: 'd6', hint: 'Le pion d avance d\'une case.', done: 'Ton centre est solide.' },
      { before: 'O-O', text: 'Mets ton roi à l\'abri.', play: 'O-O', hint: 'Ton roi va de e8 à g8.', done: 'Position équilibrée : c\'est tout ce qu\'on demande aux noirs.' },
    ],
    end: 'La suite : joue a6 pour garder une case de repli à ton fou c5, puis sors ton fou c8.',
    replay: 'Bravo, tu sais répondre au coup e4.',
  }) },
  { id: 'caro-kann', phase: 'noirs', title: 'Contre e4 : la Caro-Kann', steps: opening('b', {
    intro: 'Une défense très solide contre e4. Idée : attaquer le centre avec d5 en le soutenant d\'abord, sans enfermer le fou c8.',
    steps: [
      { before: 'e4', text: 'Prépare la poussée d5 avec un petit pion.', play: 'c6', hint: 'Le pion c avance d\'une case.', done: 'C\'est la défense Caro-Kann.' },
      { before: 'd4', text: 'Attaque maintenant le centre blanc.', play: 'd5', hint: 'Le pion devant ta dame, de deux cases.', done: 'Le pion c6 le soutient.' },
      { before: 'Nc3', text: 'Échange le pion central.', play: 'dxe4', hint: 'Ton pion d5 prend en e4.', done: 'Le centre blanc a perdu un pion.' },
      { before: 'Nxe4', text: 'Sors ton fou en attaquant le cavalier.', play: 'Bf5', hint: 'Le fou c8 va en f5.', done: 'Tout l\'intérêt de cette défense : ton fou est dehors.' },
      { before: 'Ng3', text: 'Ton fou est attaqué. Mets-le à l\'abri sans quitter sa diagonale.', arrows: ['g3f5'], play: 'Bg6', hint: 'Recule d\'une case.', done: 'Il reste très bien placé.' },
      { before: 'h4', text: 'Attention : les blancs veulent jouer h5 et enfermer ton fou. Prépare-lui une case de fuite.', arrows: ['h4h5'], play: 'h6', hint: 'Le pion h avance d\'une case.', done: 'Ton fou pourra reculer en h7.' },
      { before: 'Nf3', text: 'Sors un cavalier et empêche le cavalier blanc de s\'installer en e5.', play: 'Nd7', hint: 'La case d7.', done: 'La case e5 est contrôlée.' },
    ],
    end: 'La suite : joue e6, sors ton cavalier en f6 et ton fou f8, puis roque.',
    replay: 'Tu as une défense solide contre e4.',
  }) },
  { id: 'francaise', phase: 'noirs', title: 'Contre e4 : la défense française', steps: opening('b', {
    intro: 'Dans la défense française, tu laisses les blancs avancer leurs pions, puis tu attaques cette chaîne de pions par la base.',
    steps: [
      { before: 'e4', text: 'Prépare la poussée d5.', play: 'e6', hint: 'Le pion devant ton roi, d\'une seule case.', done: 'C\'est la défense française.' },
      { before: 'd4', text: 'Attaque le pion e4.', play: 'd5', hint: 'Le pion devant ta dame, de deux cases.', done: 'Les blancs doivent choisir : échanger, protéger ou avancer.' },
      { before: 'e5', text: 'Les blancs ont avancé. Leur chaîne de pions s\'appuie sur d4 : attaque-la.', play: 'c5', hint: 'Le pion c avance de deux cases.', done: 'On attaque toujours une chaîne de pions par sa base.' },
      { before: 'c3', text: 'Ajoute un attaquant sur d4 en sortant une pièce.', play: 'Nc6', hint: 'Ton cavalier va en c6.', done: 'Deux pièces visent d4.' },
      { before: 'Nf3', text: 'Ajoute un troisième attaquant : ta dame. Elle visera aussi le pion b2.', play: 'Qb6', hint: 'Ta dame va en b6.', done: 'Exception à la règle : ici, aucune pièce blanche ne peut la chasser facilement.' },
    ],
    end: 'Point faible à connaître : ton fou c8 est enfermé derrière le pion e6. Tu peux le sortir plus tard par d7.',
    endArrows: ['b6b2', 'c6d4'],
    replay: 'Bravo. Retiens l\'idée : attaquer d4 avec toutes tes pièces.',
  }) },
  { id: 'noirs-d4', phase: 'noirs', title: 'Contre d4 : la défense classique', steps: opening('b', {
    intro: 'Quand les blancs commencent par le pion de la dame, réponds de la même façon, puis construis une position solide.',
    steps: [
      { before: 'd4', text: 'Prends ta part du centre.', play: 'd5', hint: 'Le pion devant ta dame, de deux cases.', done: 'Le pion blanc ne peut plus avancer.' },
      { before: 'c4', text: 'Les blancs offrent un pion pour casser ton centre. Ne le prends pas : protège d5.', arrows: ['c4d5'], play: 'e6', hint: 'Le pion e avance d\'une case.', done: 'Si les blancs prennent en d5, tu reprends avec ce pion.' },
      { before: 'Nc3', text: 'Protège encore d5 en sortant une pièce.', play: 'Nf6', hint: 'La case f6.', done: 'Ton centre tient bon.' },
      { before: 'Bg5', text: 'Ton cavalier est cloué sur ta dame. Libère-le en plaçant ton fou entre les deux.', arrows: ['g5f6'], play: 'Be7', hint: 'Le fou f8 avance d\'une case.', done: 'Le clouage a disparu et tu peux roquer.' },
      { before: 'e3', text: 'Mets ton roi à l\'abri.', play: 'O-O', hint: 'Ton roi va de e8 à g8.', done: 'Tu es en sécurité.' },
      { before: 'Nf3', text: 'Sors ton dernier cavalier sans bloquer ton pion c.', play: 'Nbd7', hint: 'La case d7.', done: 'Ton pion c reste libre d\'avancer.' },
    ],
    end: 'La suite : pousse c5 quand tu es prêt pour attaquer le centre blanc. Si les blancs jouent un autre coup, garde le même plan : d5, e6, Cf6, Fe7 et roque.',
    replay: 'Tu sais maintenant répondre à e4 et à d4.',
  }) },
];
