// Défi du jour : trois positions par jour, les mêmes pour toute la journée, et une série de jours d'affilée.
import { PUZZLES } from './daily-puzzles.js';

export const KINDS = [
  { id: 'mat1', name: 'Mat en un coup', text: 'Trouve l\'échec et mat en un coup.', retry: 'Ce n\'est pas mat. Regarde tous les échecs possibles, un par un.' },
  { id: 'gain', name: 'Gagne du matériel', text: 'Un seul coup gagne du matériel. Lequel ?', retry: 'Il y a mieux. Quelle pièce adverse est mal protégée ?' },
  { id: 'mat2', name: 'Mat en deux coups', text: 'Trouve le mat en deux coups : le premier force la réponse, le deuxième termine.', retry: 'Ce coup laisse le roi s\'en sortir. Cherche un coup qui ne lui laisse pas le choix.' },
];
// Numéro du jour, à l'heure du téléphone : change à minuit, sans se tromper au changement d'heure.
export const dayOf = (now = Date.now()) => { const d = new Date(now); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
export function challengeOf(day) {
  return KINDS.map((kind) => {
    const list = PUZZLES[kind.id], [fen, last, line] = list[day % list.length].split('|');
    return { kind, fen, last: [last.slice(0, 2), last.slice(2, 4)], line: line.split(' '), color: fen.split(' ')[1] };
  });
}

// État enregistré : { day, results, last, streak, best }. `results` : trouvé du premier coup ou non, position par position.
export const resultsOf = (state, day) => (state.day === day ? state.results : []);
export const isDone = (state, day) => resultsOf(state, day).length >= KINDS.length;
// Série en cours : elle tient encore si le dernier défi terminé date d'hier.
export const streakOf = (state, day) => (state.last === day || state.last === day - 1 ? state.streak : 0);
export function record(state, day, ok) {
  if (isDone(state, day)) return state;
  const next = { ...state, day, results: [...resultsOf(state, day), ok] };
  if (!isDone(next, day)) return next;
  const streak = streakOf(state, day) + 1;
  return { ...next, last: day, streak, best: Math.max(streak, state.best || 0) };
}
