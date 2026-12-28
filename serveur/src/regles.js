// Règles d'une partie à distance. Aucun réseau ici : tout est testable directement.
import { Chess } from 'chess.js';
import { shownName } from './commun.js';

const HOUR = 3600e3;
export const INVITE = 24 * HOUR, IDLE = 7 * 24 * HOUR;
const MAX_PLIES = 1000;
export const other = (c) => (c === 'w' ? 'b' : 'w');

// Champs ajoutés à l'arrivée de l'invité : `host`, la couleur de celui qui a invité, et `ok`, faux tant qu'il n'a pas accepté.
export const newParty = (color, player, now) => ({ n: 1, moves: [], players: { [color]: player }, result: null, draw: null, asked: {}, again: null, at: now });
export const isFull = (p) => !!(p.players.w && p.players.b);
// Une partie complète sans `ok` date d'avant cette question : elle compte comme acceptée.
export const accepted = (p) => isFull(p) && p.ok !== false;
export const hostOf = (p) => p.host || (p.players.w ? 'w' : 'b');
export const expiry = (p) => p.at + (accepted(p) ? IDLE : INVITE);
export const colorOf = (p, hash) => (hash && ['w', 'b'].find((c) => p.players[c]?.hash === hash)) || null;
// `at` ne bouge pas : une invitation non acceptée expire 24 heures après sa création.
export function join(p, player) {
  const free = ['w', 'b'].find((c) => !p.players[c]);
  p.players[free] = player; p.host = other(free); p.ok = false;
  return free;
}
// Un joueur s'en va pour de bon : sa clé disparaît, son nom reste. Renvoie vrai si plus personne n'est là.
export function quit(p, color, now) {
  if (!p.result) { p.result = { winner: other(color), why: 'abandon' }; p.at = now; }
  p.players[color] = { name: p.players[color].name, left: true };
  p.draw = p.again = null;
  return !!p.players[other(color)].left;
}
// Ce qu'un joueur voyait en décidant de partir : numéro de la partie, accord donné, partie finie. Rien de plus, rien de moins.
export const isSeen = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'n,ok,over'
  && Number.isSafeInteger(v.n) && v.n > 0 && typeof v.ok === 'boolean' && typeof v.over === 'boolean';
export const sameView = (p, v) => v.n === p.n && v.ok === accepted(p) && v.over === !!p.result;
export function replay(moves) {
  const chess = new Chess();
  for (const u of moves) chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  return chess;
}
function outcome(chess) {
  if (chess.isCheckmate()) return { winner: other(chess.turn()), why: 'mat' };
  if (chess.isStalemate()) return { winner: null, why: 'pat' };
  if (chess.isInsufficientMaterial()) return { winner: null, why: 'materiel' };
  if (chess.isThreefoldRepetition()) return { winner: null, why: 'repetition' };
  if (chess.isDrawByFiftyMoves()) return { winner: null, why: 'cinquante' };
  return null;
}

// Applique le message d'un joueur. Renvoie null si c'est fait, sinon la raison du refus (la partie n'a alors pas changé).
// `at` n'avance que pour un coup, l'acceptation, la fin de partie et la revanche : le reste ne prolonge pas la partie.
export function apply(p, color, msg, now) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return 'message';
  if (!isFull(p)) return 'attente';
  // Message d'une partie précédente, arrivé après la revanche.
  if (msg.n !== p.n) return 'ancien';
  if (msg.t === 'accept') {
    if (color !== hostOf(p)) return 'attente';
    if (!accepted(p)) { p.ok = true; p.at = now; }
    return null;
  }
  if (!accepted(p)) return 'attente';
  if (msg.t === 'again') {
    if (!p.result) return 'en-cours';
    if (p.players[other(color)].left) return 'parti';
    if (p.again === other(color)) {
      const { w, b } = p.players;
      Object.assign(p, { n: p.n + 1, moves: [], players: { w: b, b: w }, result: null, draw: null, asked: {}, again: null, host: other(hostOf(p)), at: now });
    } else p.again = color;
    return null;
  }
  if (p.result) return 'finie';
  switch (msg.t) {
    case 'move': {
      if (msg.ply !== p.moves.length) return 'decale';
      if (typeof msg.u !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(msg.u)) return 'message';
      const chess = replay(p.moves);
      if (chess.turn() !== color) return 'tour';
      if (!chess.moves({ verbose: true }).some((m) => m.lan === msg.u)) return 'illegal';
      chess.move({ from: msg.u.slice(0, 2), to: msg.u.slice(2, 4), promotion: msg.u[4] });
      p.moves.push(msg.u);
      p.result = outcome(chess) || (p.moves.length >= MAX_PLIES ? { winner: null, why: 'longue' } : null);
      // Jouer un coup, c'est refuser la nulle que l'autre proposait.
      if (p.result || p.draw === other(color)) p.draw = null;
      p.at = now;
      break;
    }
    case 'resign': p.result = { winner: other(color), why: 'abandon' }; p.draw = null; p.at = now; break;
    case 'draw':
      if (p.draw === color) return null;
      if (p.draw) { p.result = { winner: null, why: 'accord' }; p.draw = null; p.at = now; break; }
      // Une seule proposition par tour, pour ne pas harceler l'autre joueur.
      if (p.asked[color] !== undefined && p.moves.length < p.asked[color] + 2) return 'deja';
      p.draw = color; p.asked[color] = p.moves.length;
      break;
    case 'refuse':
      if (p.draw !== other(color)) return 'message';
      p.draw = null;
      break;
    default: return 'message';
  }
  return null;
}

// Ce qu'un joueur a le droit de voir : jamais les empreintes des clés.
export const view = (p, color, foeOnline = false) => ({
  n: p.n, color, foe: isFull(p) ? shownName(p.players[other(color)].name) : null, foeOnline, foeLeft: !!p.players[other(color)]?.left,
  ok: accepted(p), host: hostOf(p) === color,
  moves: p.moves, result: p.result, draw: p.draw, again: p.again, expires: expiry(p),
});
