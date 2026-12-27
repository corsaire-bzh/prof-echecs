import { Chess } from 'chess.js';
import { split } from './game.js';
import { describeError, frSan, phaseOf, reasons } from './coach.js';

export const win = (cp) => 100 / (1 + Math.exp(-0.00368208 * cp));
const accuracy = (loss) => Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
export const kindOf = (loss) => (loss >= 20 ? 'gaffe' : loss >= 12 ? 'erreur' : loss >= 6 ? 'imprecision' : null);
export const KINDS = { gaffe: 'Gaffe', erreur: 'Erreur', imprecision: 'Imprécision' };

export const THEMES = {
  prise: { name: 'Pièces laissées en prise', lesson: 'reflexe', advice: 'Avant de jouer, vérifie que chacune de tes pièces est protégée ou hors d\'atteinte.' },
  mat_subi: { name: 'Mats non vus venir', lesson: 'couloir', advice: 'Regarde tous les échecs que l\'adversaire peut te donner après ton coup, et garde une case de fuite à ton roi.' },
  mat_rate: { name: 'Mats manqués', lesson: 'mats-dame', advice: 'Quand le roi adverse est exposé, examine d\'abord tous tes échecs, un par un.' },
  fourchette: { name: 'Fourchettes subies', lesson: 'fourchette', advice: 'Méfie-toi des cavaliers adverses : repère les cases d\'où ils attaquent deux pièces.' },
  gain_rate: { name: 'Prises gagnantes manquées', lesson: 'prise', advice: 'À chaque coup, cherche les pièces adverses mal protégées : il y a souvent quelque chose à prendre.' },
  tactique_ratee: { name: 'Fourchettes manquées', lesson: 'fourchette', advice: 'Cherche les coups qui créent deux menaces à la fois.' },
  developpement: { name: 'Développement trop lent', lesson: 'developper', advice: 'Dans l\'ouverture, sors une nouvelle pièce à chaque coup et garde ta dame pour plus tard.' },
  roi: { name: 'Roi mal protégé', lesson: 'roque', advice: 'Roque tôt et évite d\'avancer les pions devant ton roi.' },
  finale: { name: 'Technique de finale', lesson: 'opposition', advice: 'En finale, avance ton roi vers le centre et pousse tes pions passés.' },
  nulle: { name: 'Gains transformés en nulle', lesson: 'dame', advice: 'Quand tu gagnes largement, vérifie que l\'adversaire a encore un coup légal.' },
  plan: { name: 'Manque de plan', lesson: 'ameliorer', advice: 'Sans menace à traiter, améliore ta pièce la moins active.' },
};

const terminal = (chess) => (chess.isCheckmate() ? { cp: -10000, mate: 0, pv: [] } : chess.isDraw() ? { cp: 0, mate: null, pv: [], draw: true } : null);

export async function analyse(game, engine, { onProgress = () => {}, fast = 220, deep = 700 } = {}) {
  const chess = new Chess();
  const nodes = [{ fen: chess.fen(), end: terminal(chess) }];
  for (const u of game.moves) {
    const m = chess.move(split(u));
    nodes.at(-1).san = m.san;
    nodes.push({ fen: chess.fen(), end: terminal(chess) });
  }
  const evals = [];
  for (let i = 0; i < nodes.length; i++) {
    evals[i] = nodes[i].end || await engine.search(nodes[i].fen, { movetime: fast });
    onProgress((i + 1) / nodes.length * 0.85);
  }
  const mine = game.moves.map((_, i) => i).filter((i) => (i % 2 === 0 ? 'w' : 'b') === game.color);
  const lossAt = (i) => (evals[i].pv[0] === game.moves[i] ? 0 : Math.max(0, win(evals[i].cp) - (100 - win(evals[i + 1].cp))));
  const suspects = mine.filter((i) => lossAt(i) >= 6);
  const deeper = new Set(suspects.flatMap((i) => [i, i + 1]).filter((i) => !nodes[i].end));
  let done = 0;
  for (const i of deeper) {
    evals[i] = await engine.search(nodes[i].fen, { movetime: deep });
    onProgress(0.85 + (++done / deeper.size) * 0.15);
  }
  const order = ['ouverture', 'milieu', 'finale'];
  let reached = 0;
  const phaseAt = nodes.map((n) => order[(reached = Math.max(reached, order.indexOf(phaseOf(n.fen))))]);
  const phases = Object.fromEntries(order.map((p) => [p, { moves: 0, accuracy: 0, errors: 0 }]));
  const moments = [];
  for (const i of mine) {
    const loss = lossAt(i);
    const p = phases[phaseAt[i]];
    p.moves++; p.accuracy += accuracy(loss);
    const kind = kindOf(loss);
    if (!kind) continue;
    p.errors++;
    const best = evals[i];
    const reply = evals[i + 1].pv.length ? evals[i + 1] : null;
    const { theme, text } = describeError(nodes[i].fen, game.moves[i], best, reply, phaseAt[i]);
    moments.push({ ply: i, fen: nodes[i].fen, phase: phaseAt[i], kind, loss: Math.round(loss), theme, text,
      played: game.moves[i], playedSan: frSan(nodes[i].san), best: best.pv[0],
      bestSan: frSan(new Chess(nodes[i].fen).move(split(best.pv[0])).san), why: reasons(nodes[i].fen, best) });
  }
  const total = order.reduce((a, k) => a + phases[k].accuracy, 0);
  for (const k of order) phases[k].accuracy = phases[k].moves ? Math.round(phases[k].accuracy / phases[k].moves) : null;
  return { accuracy: mine.length ? Math.round(total / mine.length) : null, phases, moments, advice: advise(phases, moments) };
}

export function rank(moments) {
  const t = {};
  for (const m of moments) { const x = (t[m.theme] ||= { theme: m.theme, count: 0, loss: 0 }); x.count++; x.loss += m.loss; }
  return Object.values(t).sort((a, b) => b.loss - a.loss);
}
function advise(phases, moments) {
  const list = rank(moments).slice(0, 3).map(({ theme }) => ({ text: THEMES[theme].advice, lesson: THEMES[theme].lesson }));
  const weak = Object.entries(phases).filter(([, p]) => p.moves >= 4).sort((a, b) => a[1].accuracy - b[1].accuracy)[0];
  const general = {
    ouverture: { text: 'Ton ouverture est la phase à travailler en premier : centre, développement, roque.', lesson: 'centre' },
    milieu: { text: 'Ton milieu de jeu est la phase à travailler en premier : cherche les échecs, les prises et les menaces à chaque coup.', lesson: 'fourchette' },
    finale: { text: 'Ta finale est la phase à travailler en premier : entraîne-toi aux mats et aux pions.', lesson: 'dame' },
  };
  if (!moments.length) list.push({ text: 'Aucune erreur notable : essaie le niveau au-dessus.' });
  else if (list.length < 3 && weak && weak[1].accuracy < 85) list.push(general[weak[0]]);
  return list;
}
