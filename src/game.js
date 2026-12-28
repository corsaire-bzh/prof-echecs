import { Chess } from 'chess.js';

// Fin de partie, telle qu'elle est dite au joueur. Le texte court reste celui de l'historique et des listes.
const PAT = 'Pat : partie nulle.';
export const explained = (text) => (text === PAT ? `${PAT} Le roi n'est pas en échec, mais son camp n'a plus aucun coup possible.` : text);

export const LEVELS = [
  { id: 'premiers', name: 'Premiers pas', note: 'Joue presque au hasard', random: 400, depth: 3 },
  { id: 'debutant', name: 'Débutant', note: 'Fait souvent des erreurs', random: 130 },
  { id: 'facile', name: 'Facile', note: 'Laisse passer des occasions', random: 55 },
  { id: 'moyen', name: 'Moyen', note: 'Environ 1400 Elo', elo: 1400 },
  { id: 'confirme', name: 'Confirmé', note: 'Environ 1700 Elo', elo: 1700 },
  { id: 'fort', name: 'Fort', note: 'Environ 2000 Elo', elo: 2000 },
  { id: 'expert', name: 'Expert', note: 'Environ 2300 Elo', elo: 2300 },
  { id: 'prof', name: 'Professeur', note: 'Environ 2500 Elo', elo: 2500 },
];
export const levelOf = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];

export const split = (uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

export async function opponentMove(engine, fen, level, { rand = Math.random, reveals = () => false } = {}) {
  // Garde la dame cachée secrète, sauf si la sortir rapporte au moins deux pions.
  const bluff = (lines) => {
    const quiet = lines.filter((l) => !reveals(l.pv[0]));
    return quiet.length ? lines.filter((l) => quiet.includes(l) || l.cp >= quiet[0].cp + 200) : lines;
  };
  if (level.elo) {
    const { move } = await engine.search(fen, { elo: level.elo, movetime: 700 });
    return reveals(move) ? bluff((await engine.search(fen, { depth: 9, multipv: 30 })).lines)[0].pv[0] : move;
  }
  // Sous 1320 Elo, Stockfish ne sait pas se brider : on tire au sort parmi ses meilleurs coups.
  const lines = bluff((await engine.search(fen, { depth: level.depth || 6, multipv: level.depth ? 30 : 10 })).lines);
  const top = lines[0].cp;
  const weights = lines.map((l) => Math.exp(Math.max(-900, l.cp - top) / level.random));
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  const i = weights.findIndex((w) => (r -= w) <= 0);
  return lines[Math.max(0, i)].pv[0];
}

const hiddenStart = ({ w, b }) => {
  const row = (file, p, q) => p.repeat(8).split('').map((c, i) => (i === file.charCodeAt(0) - 97 ? q : c)).join('');
  return `rnbqkbnr/${row(b, 'p', 'q')}/8/8/8/8/${row(w, 'P', 'Q')}/RNBQKBNR w KQkq - 0 1`;
};
function asPawn(fen, square, color) {
  const [board, ...rest] = fen.split(' '), rows = board.split('/').map((r) => r.replace(/\d/g, (d) => '.'.repeat(d)).split(''));
  rows[8 - square[1]][square.charCodeAt(0) - 97] = color === 'w' ? 'P' : 'p';
  return [rows.map((r) => r.join('').replace(/\.+/g, (x) => x.length)).join('/'), ...rest].join(' ');
}
// Ce coup de dame pourrait-il être celui d'un pion ? (la promotion ne compte pas : elle dévoile la dame)
function pawnLike({ color, from, to, captured }) {
  const up = (to[1] - from[1]) * (color === 'w' ? 1 : -1), side = Math.abs(to.charCodeAt(0) - from.charCodeAt(0));
  if (to[1] === '1' || to[1] === '8') return false;
  return captured ? up === 1 && side === 1 : side === 0 && (up === 1 || (up === 2 && from[1] === (color === 'w' ? '2' : '7')));
}

// Une partie = la liste des coups + un curseur. Reculer ne supprime rien :
// les coups suivants ne sont effacés que si l'on joue autre chose.
export class Game {
  constructor({ id = Date.now().toString(36), date = Date.now(), level = 'premiers', color = 'w', moves = [], ply = moves.length, resigned = false, takebacks = 0, hints = 0, series = null, secret = null, exposed = {} } = {}) {
    Object.assign(this, { id, date, level, color, moves: [...moves], ply, resigned, takebacks, hints, series, secret, exposed: { ...exposed } });
    this.load();
  }
  load() {
    // `secret` = { w: 'd', b: 'g' } : mode « Dame cachée », la colonne du pion qui est en réalité une dame.
    this.chess = new Chess(this.secret ? hiddenStart(this.secret) : undefined);
    this.mask = this.secret ? { w: this.secret.w + 2, b: this.secret.b + 7 } : {};
    this.sans = []; this.news = [];
    this.moves.slice(0, this.ply).forEach((m, i) => this.step(split(m), i + 1));
  }
  // Joue un coup sur le vrai échiquier et tient à jour ce que chaque camp ignore encore.
  step(move, ply) {
    const side = this.chess.turn(), foe = side === 'w' ? 'b' : 'w', seen = this.mask[side] && this.view(foe);
    const m = this.chess.move(move);
    this.news = [];
    this.sans.push(m.san);
    if (!this.secret) return m;
    const reveal = (s, why) => { this.news.push({ side: s, why, square: this.mask[s] }); this.mask[s] = null; };
    if (m.to === this.mask[foe]) reveal(foe, 'taken');
    if (m.from === this.mask[side]) {
      if (pawnLike(m)) { this.mask[side] = m.to; if (side !== this.color) this.sans[this.sans.length - 1] = new Chess(seen).move(split(m.lan)).san; } else reveal(side, 'move');
    }
    if (this.mask[side] && this.chess.isCheck() && !new Chess(this.view(foe)).isCheck()) reveal(side, 'check');
    for (const s of 'wb') if (this.mask[s] && this.exposed[s] <= ply) this.mask[s] = null;
    return m;
  }
  // La position telle que la voit un camp : la dame cachée d'en face y est un simple pion.
  view(side, both = false) {
    let fen = this.chess.fen();
    for (const s of 'wb') if (this.mask[s] && (both || s !== side)) fen = asPawn(fen, this.mask[s], s);
    return fen;
  }
  get seen() { return this.view(this.color); }
  // Ce coup dévoilerait-il ma propre dame cachée ?
  reveals(u) {
    const m = this.chess.moves({ verbose: true }).find((x) => x.lan === u);
    return !!m && m.from === this.mask[m.color] && !pawnLike(m);
  }
  // Un coup s'est révélé impossible à cause de la dame cachée de `side` : elle est découverte.
  expose(side) { const square = this.mask[side]; this.exposed[side] = this.ply; this.mask[side] = null; return square; }
  toJSON() {
    const { id, date, level, color, moves, ply, resigned, takebacks, hints, series, secret, exposed } = this;
    return { id, date, level, color, moves, ply, resigned, takebacks, hints, series, ...(secret && { secret, exposed }) };
  }
  get fen() { return this.chess.fen(); }
  get myTurn() { return !this.result && this.chess.turn() === this.color; }
  isMyPly(p) { return (p % 2 === 0 ? 'w' : 'b') === this.color; }
  play(move) {
    for (const s of 'wb') if (this.exposed[s] > this.ply) delete this.exposed[s];
    const m = this.step(move, this.ply + 1);
    this.moves = [...this.moves.slice(0, this.ply), m.from + m.to + (m.promotion || '')];
    this.ply++;
    return m;
  }
  goTo(ply) {
    // Repartir d'une partie finie en crée une nouvelle : l'ancienne reste dans l'historique.
    // `series` relie toutes les reprises d'une même partie.
    if (this.result) { this.series ||= this.id; this.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
    this.resigned = false;
    this.ply = ply;
    this.load();
  }
  get backPly() {
    if (this.resigned && this.isMyPly(this.ply)) return this.ply;
    for (let p = this.ply - 1; p >= 0; p--) if (this.isMyPly(p)) return p;
    return null;
  }
  get forwardPly() {
    if (this.ply >= this.moves.length) return null;
    for (let p = this.ply + 1; p < this.moves.length; p++) if (this.isMyPly(p)) return p;
    return this.moves.length;
  }
  back() { const p = this.backPly; if (p === null) return false; this.goTo(p); this.takebacks++; return true; }
  forward() { const p = this.forwardPly; if (p === null) return false; this.goTo(p); return true; }
  // Revient à la position où c'était à moi de jouer, au plus près du demi-coup choisi.
  jump(ply) {
    let p = ply;
    if (p < this.moves.length && !this.isMyPly(p)) p = p > 0 ? p - 1 : p + 1;
    if (p < this.ply) this.takebacks++;
    this.goTo(p);
  }
  resign() { this.resigned = true; }
  // { win: true | false | null (nulle), text }
  get result() {
    if (this.resigned) return { win: false, text: 'Tu as abandonné.' };
    const c = this.chess;
    if (c.isCheckmate()) {
      const win = c.turn() !== this.color;
      return { win, text: win ? 'Échec et mat, tu as gagné !' : 'Échec et mat, le professeur gagne.' };
    }
    if (c.isStalemate()) return { win: null, text: PAT };
    if (c.isInsufficientMaterial()) return { win: null, text: 'Nulle : plus assez de pièces pour mater.' };
    if (c.isThreefoldRepetition()) return { win: null, text: 'Nulle : la même position est arrivée trois fois.' };
    if (c.isDrawByFiftyMoves()) return { win: null, text: 'Nulle : 50 coups sans prise ni coup de pion.' };
    return null;
  }
}
