// Lecture de l'historique : regroupe les reprises d'une même partie et conseille un niveau.
import { LEVELS } from './game.js';

const HELPED = 3; // au-delà de ce nombre d'aides et de retours, une victoire ne prouve pas le niveau
const common = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
function sameGame(old, next) {
  if (old.level !== next.level || old.color !== next.color) return false;
  if (next.series || old.series) return (next.series || next.id) === (old.series || old.id);
  // Anciennes sauvegardes, sans `series` : même début de partie et compteurs qui continuent.
  return next.takebacks > old.takebacks && next.hints >= old.hints && common(old.moves, next.moves) >= Math.min(old.moves.length, next.moves.length) / 2;
}
// Une entrée par partie, la plus récente d'abord : la dernière fin de partie, plus le nombre de reprises.
export function gamesOf(history) {
  const groups = [];
  for (const r of [...history].sort((a, b) => a.date - b.date)) {
    const g = groups.at(-1);
    if (g && sameGame(g.at(-1), r)) g.push(r); else groups.push([r]);
  }
  return groups.reverse().map((g) => ({ last: g.at(-1), tries: g.length, analysed: g.findLast((r) => r.analysis) || null }));
}
const solid = (r) => r.win === true && (r.hints || 0) + (r.takebacks || 0) <= HELPED;
// { id, why } : niveau conseillé pour la prochaine partie.
export function suggestLevel(history) {
  // Les parties contre un copain ne disent rien du niveau du professeur à choisir.
  const games = gamesOf(history).map((g) => g.last).filter((r) => !r.friend);
  if (!games.length) return { id: LEVELS[0].id, why: 'Pour commencer en douceur.' };
  const i = Math.max(0, LEVELS.findIndex((l) => l.id === games[0].level)), at = [];
  for (const r of games) { if (r.level !== games[0].level) break; at.push(r); }
  const wins = at.slice(0, 3).filter(solid).length;
  if (wins >= 2 && i < LEVELS.length - 1) return { id: LEVELS[i + 1].id, why: 'Tu gagnes sans aide : essaie un cran au-dessus.' };
  const losses = (n) => at.length >= n && !at.slice(0, n).some(solid);
  if (losses(5) && i > 1) return { id: LEVELS[i - 2].id, why: `Le niveau ${LEVELS[i].name} est encore trop dur. Descends pour gagner et prendre confiance.` };
  if (losses(3) && i > 0) return { id: LEVELS[i - 1].id, why: `Le niveau ${LEVELS[i].name} est un peu dur en ce moment. Un cran plus bas, tu progresseras plus vite.` };
  return { id: LEVELS[i].id, why: 'Continue à ce niveau : gagne deux parties sans aide pour monter.' };
}
