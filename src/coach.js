// Explications du professeur : des règles simples appliquées aux coups de Stockfish.
import { Chess } from 'chess.js';
import { split } from './game.js';

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const LE = { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' };
const TON = { p: 'ton pion', n: 'ton cavalier', b: 'ton fou', r: 'ta tour', q: 'ta dame', k: 'ton roi' };
const UN = { p: 'un pion', n: 'un cavalier', b: 'un fou', r: 'une tour', q: 'une dame' };
const FR = { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' };
export const frSan = (san) => san.replace(/[KQRBN]/g, (c) => FR[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const other = (c) => (c === 'w' ? 'b' : 'w');
const pieces = (chess, color) => chess.board().flat().filter((p) => p && p.color === color);

export function line(fen, pv, max = 4) {
  const c = new Chess(fen);
  const out = [];
  for (const u of pv.slice(0, max)) {
    const n = c.moveNumber();
    const white = c.turn() === 'w';
    const san = frSan(c.move(split(u)).san);
    out.push(white ? `${n}. ${san}` : out.length ? san : `${n}… ${san}`);
  }
  return out.join(' ');
}

export function phaseOf(fen) {
  const [board, , , , , num] = fen.split(' ');
  const n = (board.match(/[nbrq]/gi) || []).length;
  if (n <= 6) return 'finale';
  const home = (board.split('/')[7].match(/[NBQ]/g) || []).length + (board.split('/')[0].match(/[nbq]/g) || []).length;
  return n <= 10 || +num > 14 || (+num > 8 && home <= 3) ? 'milieu' : 'ouverture';
}

// Gain du camp au trait en capturant sur `sq`, échanges compris.
export function exchange(chess, sq) {
  const caps = chess.moves({ verbose: true }).filter((m) => m.to === sq && m.captured);
  if (!caps.length) return 0;
  caps.sort((a, b) => VAL[a.piece] - VAL[b.piece]);
  chess.move(caps[0]);
  const gain = VAL[caps[0].captured] - exchange(chess, sq);
  chess.undo();
  return Math.max(0, gain);
}
export function see(chess, move) {
  const m = chess.move(move);
  const gain = (m.captured ? VAL[m.captured] : 0) + (m.promotion ? VAL[m.promotion] - 1 : 0) - exchange(chess, m.to);
  chess.undo();
  return gain;
}
function withTurn(fen, color) {
  const f = fen.split(' ');
  if (f[1] !== color) { f[1] = color; f[3] = '-'; }
  return new Chess(f.join(' '));
}
// Pièces de `color` que l'adversaire peut gagner.
export function hanging(fen, color) {
  const c = new Chess(fen);
  if (c.turn() === color && c.isCheck()) return [];
  const o = withTurn(fen, other(color));
  return pieces(o, color).filter((p) => p.type !== 'k')
    .map((p) => ({ ...p, gain: exchange(o, p.square) })).filter((p) => p.gain > 0).sort((a, b) => b.gain - a.gain);
}
// Cibles d'une fourchette, `chess` étant la position juste après le coup.
export function fork(chess, m) {
  if (exchange(chess, m.to) > 0) return [];
  const foe = other(m.color);
  const t = pieces(chess, foe).filter((p) => chess.attackers(p.square, m.color).includes(m.to)
    && (p.type === 'k' || VAL[p.type] > VAL[m.piece] || (VAL[p.type] >= 3 && !chess.attackers(p.square, foe).length)));
  return t.length >= 2 ? t.sort((a, b) => VAL[b.type] - VAL[a.type]) : [];
}
export function pin(chess, m) {
  const type = m.promotion || m.piece;
  if (!'brq'.includes(type) || exchange(chess, m.to) > 0) return null;
  const x = m.to.charCodeAt(0) - 97, y = +m.to[1] - 1;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    if ((dx && dy) ? type === 'r' : type === 'b') continue;
    let first = null;
    for (let i = x + dx, j = y + dy; i >= 0 && i < 8 && j >= 0 && j < 8; i += dx, j += dy) {
      const p = chess.get(String.fromCharCode(97 + i) + (j + 1));
      if (!p) continue;
      if (p.color === m.color) break;
      if (!first) { if (p.type === 'k' || VAL[p.type] < 3) break; first = p; continue; }
      if (p.type === 'k' || (p.type === 'q' && VAL[first.type] < 9)) return { pinned: first.type, behind: p.type };
      break;
    }
  }
  return null;
}
const passed = (chess, sq, color) => {
  const f = sq.charCodeAt(0), r = +sq[1];
  return !pieces(chess, other(color)).some((p) => p.type === 'p' && Math.abs(p.square.charCodeAt(0) - f) <= 1
    && (color === 'w' ? +p.square[1] > r : +p.square[1] < r));
};
const openFile = (chess, sq) => !chess.board().flat().some((p) => p && p.type === 'p' && p.square[0] === sq[0]);

// Pourquoi ce coup est bon : une à deux raisons, la plus importante d'abord.
export function reasons(fen, best) {
  const before = new Chess(fen);
  const inCheck = before.isCheck();
  const gain = see(before, split(best.pv[0]));
  const after = new Chess(fen);
  const m = after.move(split(best.pv[0]));
  const phase = phaseOf(fen);
  const out = [];
  if (after.isCheckmate()) return ["C'est échec et mat !"];
  if (best.mate > 0) out.push(`Ce coup mène à un mat forcé en ${best.mate} coups.`);
  if (m.promotion) out.push(`${cap(TON.p)} devient ${UN[m.promotion]}.`);
  else if (m.captured && gain > 0) out.push(gain >= VAL[m.captured] ? `Tu gagnes ${UN[m.captured]}.` : `Tu prends ${UN[m.captured]} et tu gagnes du matériel dans l'échange.`);
  else if (m.captured && gain === 0) out.push(`Tu échanges ${TON[m.piece]} contre ${UN[m.captured]}.`);
  else if (gain < -1 && best.cp > -100) out.push(`C'est un sacrifice : tu donnes du matériel, mais la suite ${line(fen, best.pv)} le justifie.`);
  const targets = fork(after, m);
  if (targets.length) out.push(`Fourchette : ${TON[m.piece]} attaque ${targets.slice(0, 2).map((t) => LE[t.type]).join(' et ')} en même temps.`);
  const pinned = !targets.length && pin(after, m);
  if (pinned) out.push(`Clouage : si ${LE[pinned.pinned]} bouge, ${LE[pinned.behind]} est attaqué${pinned.behind === 'q' ? 'e' : ''} derrière.`);
  if (inCheck) out.push('Il faut répondre à l\'échec, et c\'est la meilleure façon.');
  else {
    const was = hanging(fen, m.color).filter((p) => p.gain >= 2 || VAL[p.type] >= 3);
    const still = hanging(after.fen(), m.color).map((p) => p.square);
    const saved = was.find((p) => !still.includes(p.square === m.from ? m.to : p.square));
    if (saved && !(m.captured && saved.square === m.from)) out.push(`${cap(TON[saved.type])} était en danger, ce coup règle le problème.`);
  }
  if (m.isKingsideCastle() || m.isQueensideCastle()) out.push('Le roque met ton roi à l\'abri et fait entrer ta tour en jeu.');
  if (!out.length && !after.isCheck()) {
    const prev = new Set(hanging(fen, other(m.color)).map((p) => p.square));
    const threat = hanging(after.fen(), other(m.color)).find((p) => !prev.has(p.square) && VAL[p.type] >= 3);
    if (threat) out.push(`Ce coup menace de prendre ${LE[threat.type]} en ${threat.square}.`);
  }
  if (after.isCheck() && !targets.length) out.push('L\'échec oblige l\'adversaire à réagir tout de suite.');
  const homeRank = m.color === 'w' ? '1' : '8';
  if (out.length < 2 && phase === 'ouverture') {
    if ('nb'.includes(m.piece) && m.from[1] === homeRank) out.push(`Tu développes ${TON[m.piece]} : dans l'ouverture, chaque pièce doit vite entrer en jeu.`);
    else if (m.piece === 'p' && 'cdef'.includes(m.to[0]) && '45'.includes(m.to[1])) out.push('Ce pion prend de la place au centre et ouvre le chemin à tes pièces.');
  }
  if (out.length < 2 && phase === 'finale') {
    if (m.piece === 'k') out.push('En finale, le roi est une pièce forte : il doit se rapprocher de l\'action.');
    else if (m.piece === 'p' && passed(after, m.to, m.color)) out.push('Ton pion est passé : aucun pion adverse ne peut plus l\'arrêter, il faut l\'avancer.');
  }
  if (out.length < 2 && m.piece === 'r' && openFile(after, m.to) && !openFile(before, m.from)) out.push('Ta tour prend une colonne ouverte, là où elle est la plus active.');
  if (!out.length) out.push(`Ce coup améliore ta position. Suite prévue : ${line(fen, best.pv)}.`);
  return out.slice(0, 2);
}

export function verdict(best) {
  if (best.mate) return best.mate > 0 ? 'Tu as un mat forcé.' : 'Tu es menacé de mat : résiste au mieux.';
  const c = best.cp;
  if (c > 300) return 'Tu es nettement gagnant.';
  if (c > 80) return 'Tu as l\'avantage.';
  if (c >= -80) return 'La position est équilibrée.';
  if (c >= -300) return 'Tu es un peu moins bien.';
  return 'Tu es en difficulté, cherche les complications.';
}

// Explique une erreur : `best` = meilleur coup avant, `reply` = meilleure réponse adverse après (ou null).
export function describeError(fen, played, best, reply, phase) {
  const c = new Chess(fen);
  const bestGain = see(c, split(best.pv[0]));
  const bestMove = c.move(split(best.pv[0]));
  const bestFork = fork(c, bestMove);
  c.undo();
  const m = c.move(split(played));
  if (best.mate > 0 && best.mate <= 6) return { theme: 'mat_rate', text: `Tu avais un mat en ${best.mate}.` };
  if (c.isDraw()) return { theme: 'nulle', text: c.isStalemate() ? 'Ce coup fait pat : la partie est nulle alors que tu pouvais continuer.' : 'Ce coup laisse la partie nulle alors que tu avais mieux.' };
  if (reply) {
    const r = new Chess(c.fen());
    const gain = see(r, split(reply.pv[0]));
    const rm = r.move(split(reply.pv[0]));
    const san = frSan(rm.san);
    if (reply.mate > 0 && reply.mate <= 6) return { theme: 'mat_subi', text: reply.mate === 1 ? `Ce coup permet ${san}, échec et mat.` : `Ce coup permet un mat en ${reply.mate}, en commençant par ${san}.` };
    if (rm.captured && gain >= 2) return { theme: 'prise', text: `L'adversaire peut prendre ${TON[rm.captured]} (${san}).` };
    const f = fork(r, rm);
    if (f.length) return { theme: 'fourchette', text: `Ce coup permet la fourchette ${san}, qui attaque ${f.slice(0, 2).map((t) => TON[t.type]).join(' et ')}.` };
    if (bestMove.captured && bestGain >= 2) return { theme: 'gain_rate', text: `Tu pouvais gagner ${UN[bestMove.captured]}.` };
    if (bestFork.length) return { theme: 'tactique_ratee', text: 'Tu avais une fourchette à jouer.' };
    const kingSide = m.color === 'w' ? '1' : '8';
    if (phase !== 'finale' && m.piece === 'k' && m.from === `e${kingSide}` && !m.isKingsideCastle() && !m.isQueensideCastle()) return { theme: 'roi', text: 'En bougeant ton roi, tu perds le droit de roquer.' };
    if (phase === 'ouverture' && m.piece === 'q') return { theme: 'developpement', text: `Ta dame sort trop tôt : après ${san}, l'adversaire en profite pour se développer.` };
    if (phase === 'ouverture' && 'nb'.includes(m.piece) && m.from[1] !== kingSide) return { theme: 'developpement', text: `Tu rejoues la même pièce au lieu d'en sortir une nouvelle. L'adversaire répond ${san}.` };
    const king = pieces(c, m.color).find((p) => p.type === 'k').square;
    if (phase !== 'finale' && m.piece === 'p' && king[1] === kingSide && king[0] !== 'e' && Math.abs(king.charCodeAt(0) - m.from.charCodeAt(0)) <= 1) return { theme: 'roi', text: `Ce coup de pion ouvre la position de ton roi. L'adversaire répond ${san}.` };
    if (phase === 'finale') return { theme: 'finale', text: `Ce coup te coûte cher en finale : l'adversaire répond ${san}.` };
    return { theme: phase === 'ouverture' ? 'developpement' : 'plan', text: `Ce coup laisse l'initiative à l'adversaire, qui répond ${san}.` };
  }
  return { theme: 'plan', text: 'Il y avait nettement mieux.' };
}

export const PHASES = {
  ouverture: { name: 'Ouverture', tip: 'Ouverture : prends le centre, sors tes cavaliers et tes fous, puis roque vite.' },
  milieu: { name: 'Milieu de jeu', tip: 'Milieu de jeu : avant chaque coup, regarde les échecs, les prises et les menaces, pour toi et pour l\'adversaire.' },
  finale: { name: 'Finale', tip: 'Finale : ton roi devient actif, et chaque pion passé peut devenir une dame.' },
};

// Le coup en toutes lettres, pour qui ne lit pas encore la notation.
export function inWords(fen, uci) {
  const m = new Chess(fen).move(split(uci));
  if (m.isKingsideCastle()) return 'Fais le petit roque : ton roi avance de deux cases vers la tour proche';
  if (m.isQueensideCastle()) return 'Fais le grand roque : ton roi avance de deux cases vers la tour éloignée';
  return m.captured ? `Avec ${TON[m.piece]} en ${m.from}, prends ${LE[m.captured]} en ${m.to}` : `Joue ${TON[m.piece]} de ${m.from} à ${m.to}`;
}
export const pieceName = (type) => TON[type];
