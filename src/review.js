// Révision espacée des erreurs du joueur : chaque position revient jusqu'à être réussie trois fois.
const WAIT = [2, 7]; // jours d'attente après la 1re puis la 2e réussite
export const LEARNED = WAIT.length + 1;
export const SESSION = 5;

const day = (t, plus = 0) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + plus); return d.getTime(); };
// À son niveau, seules les erreurs concrètes valent la peine d'être rejouées.
const useful = (m) => m.kind === 'gaffe' || (m.kind === 'erreur' && m.theme !== 'plan');

// Identité d'une étape de leçon : elle reste valable si d'autres étapes sont ajoutées avant elle.
export const stepKey = (s) => [s.fen, s.answer?.[0] || s.goal || s.line?.map((x) => x.move).join(' ') || ''].join('|');
// Rang de l'étape enregistrée `{ i, key }` dans la leçon, ou -1 si elle n'existe plus.
export const stepAt = (steps, at) => (!at ? -1 : steps[at.i] && stepKey(steps[at.i]) === at.key ? at.i : steps.findIndex((s) => stepKey(s) === at.key));
// Une erreur de partie est repérée par sa position, un exercice de leçon par sa leçon et son étape.
export const keyOf = (x) => (x.lesson ? `${x.lesson}#${x.step}` : x.m.fen);

const MISSED = 15; // gravité d'un exercice raté : après les gaffes, avec les erreurs
// Ajoute un exercice raté en leçon, ou le remet à zéro s'il est déjà connu. Il revient demain.
export function miss(list, lesson, step, now = Date.now()) {
  const x = { lesson, step: stepKey(step), m: { fen: step.fen, loss: MISSED }, date: now, wins: 0, due: day(now, 1) };
  return [...list.filter((y) => keyOf(y) !== keyOf(x)), x];
}

// Ajoute les erreurs des parties analysées. `list` : [{ m, color, date, wins, due }], ou { lesson, step, m: { fen, loss }, … } pour un exercice de leçon.
export function collect(list, history) {
  const known = new Set(list.map(keyOf)), out = [...list];
  for (const r of history) for (const m of r.analysis?.moments || []) {
    if (!useful(m) || known.has(m.fen)) continue;
    known.add(m.fen); out.push({ m, color: r.color, date: r.date, wins: 0, due: 0 });
  }
  return out;
}
// Positions à revoir maintenant : celles déjà commencées d'abord, puis les plus grosses erreurs.
export const dueNow = (list, now = Date.now()) => list.filter((x) => x.wins < LEARNED && x.due <= now)
  .sort((a, b) => (b.due > 0) - (a.due > 0) || b.m.loss - a.m.loss);
export const learned = (list) => list.filter((x) => x.wins >= LEARNED).length;
export function grade(list, key, ok, now = Date.now()) {
  return list.map((x) => {
    if (keyOf(x) !== key) return x;
    const wins = ok ? x.wins + 1 : 0;
    return { ...x, wins, due: day(now, ok ? WAIT[wins - 1] ?? 0 : 1) };
  });
}
