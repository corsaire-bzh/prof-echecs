// Fabrique une leçon d'ouverture. Les positions sont calculées à partir des coups (notation anglaise), jamais recopiées à la main.
import { Chess } from 'chess.js';

const list = (s) => (s ? s.split(' ') : []);

// Déroule une ouverture : `intro`, puis des étapes { before, text, play, hint, done }, puis `end`.
// `risky` : ouverture jouable mais objectivement moins bonne, le test accepte une perte un peu plus grande.
// `fen` : position de départ autre que le début de partie. `also` : autres bons coups acceptés.
// `before` = coups joués tout seuls avant l'étape. `replay` ajoute une étape finale où l'on rejoue tout de mémoire.
export function opening(me, { intro, fen: base, start = '', steps, end, endArrows, replay, risky }) {
  const c = new Chess(base), out = [], line = [];
  list(start).forEach((m) => c.move(m));
  const from = c.fen();
  if (intro) out.push({ fen: from, orientation: me, text: intro });
  let last = null;
  const auto = (moves) => list(moves).forEach((s) => { const m = c.move(s); last = [m.from, m.to]; line.push({ move: m.lan }); });
  for (const s of steps) {
    auto(s.before);
    const fen = c.fen(), also = (s.also || []).map((x) => new Chess(fen).move(x).lan), m = c.move(s.play);
    if (s.play.endsWith('#') !== c.isCheckmate() || s.play.includes('+') !== (c.isCheck() && !c.isCheckmate())) throw new Error(`Échec ou mat mal noté : ${s.play} dans ${fen}`);
    out.push({ fen, last, orientation: me, text: s.text, answer: [m.lan, ...also], hint: s.hint, done: s.done, arrows: s.arrows, risky });
    line.push({ move: m.lan, hint: s.hint, mine: true });
    last = [m.from, m.to];
  }
  if (end) out.push({ fen: c.fen(), last, orientation: me, text: end, arrows: endArrows });
  if (replay) out.push({ fen: from, orientation: me, line, text: 'À toi, de mémoire : rejoue toute l\'ouverture. Je joue les coups adverses. « Aide » te montre le coup si tu l\'as oublié.', done: replay });
  return out;
}
