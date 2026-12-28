// Vidéo de démarrage (public/intro-prof-echecs.mp4), posée par-dessus l'accueil déjà prêt.
// Un toucher, le bouton Retour, la fin, une erreur ou une lecture trop lente : dans tous les cas, elle s'en va et le jeu commence.
export const FILE = 'intro-prof-echecs.mp4';
const SLOW = 2500, LONGEST = 22000, HELD = 1500; // millisecondes : attente sans image, durée totale, puis doigt resté posé, avant d'abandonner

// Le voile est parti avant que le doigt se lève : l'appui que donnerait cette levée est ignoré. Le toucher suivant marche.
function ignoreLift() {
  const c = new AbortController(), o = { capture: true, signal: c.signal };
  addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); c.abort(); }, o);
  addEventListener('pointerdown', () => c.abort(), o); addEventListener('keydown', () => c.abort(), o);
}
// Renvoie { done, skip } : `done` est tenue quand la vidéo est partie, `skip` la coupe.
export function playIntro({ muted = false, src = FILE } = {}) {
  let finish, stop = () => {};
  const done = new Promise((resolve) => { finish = resolve; });
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { finish('mouvement réduit'); return { done, skip: stop }; }
  const box = document.createElement('div'), v = document.createElement('video'), app = document.getElementById('app');
  box.setAttribute('role', 'button'); box.setAttribute('aria-label', 'Passer la vidéo'); box.tabIndex = 0;
  box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#000;touch-action:none;outline:0';
  v.style.cssText = 'width:100%;height:100%;object-fit:cover;pointer-events:none;display:block';
  v.playsInline = true; v.muted = muted; v.preload = 'auto'; v.src = src;
  box.append(v); document.body.append(box); app.inert = true; box.focus();
  let over = false, late, lift = null;
  const cap = setTimeout(() => stop('trop long'), LONGEST);
  const watch = () => { clearTimeout(late); late = setTimeout(() => stop('trop lent'), SLOW); };
  const hide = () => { if (document.hidden) stop('appli quittée'); };
  const leave = (why) => { box.remove(); app.inert = false; finish(why); };
  stop = (why) => {
    if (over) { if (why === 'retour') lift?.(true); return; }
    over = true; clearTimeout(late); clearTimeout(cap); document.removeEventListener('visibilitychange', hide);
    v.pause(); v.removeAttribute('src'); v.load(); // coupe le son et libère la mémoire
    if (why !== 'toucher') { leave(why); return; }
    // Le voile reste jusqu'à ce que le doigt se lève : ce toucher ne doit appuyer sur aucun bouton du jeu.
    // Si le téléphone n'annonce jamais que le doigt s'est levé, le bouton Retour ou un court délai l'enlève.
    const held = setTimeout(() => lift(true), HELD), up = () => setTimeout(() => lift?.(), 150);
    lift = (early) => { lift = null; clearTimeout(held); if (early) ignoreLift(); leave(why); };
    addEventListener('pointerup', up, { once: true }); addEventListener('pointercancel', up, { once: true });
  };
  watch();
  box.addEventListener('pointerdown', () => stop('toucher'));
  box.addEventListener('click', () => stop('clavier')); // lecteur d'écran
  box.addEventListener('keydown', () => stop('clavier'));
  document.addEventListener('visibilitychange', hide);
  v.addEventListener('waiting', () => { if (!over) watch(); });
  v.addEventListener('playing', () => clearTimeout(late));
  v.addEventListener('ended', () => stop('fin')); v.addEventListener('error', () => stop('erreur'));
  v.play().catch(() => { if (over) return; v.muted = true; v.play().catch(() => stop('erreur')); }); // son refusé : lecture muette
  return { done, skip: () => stop('retour') };
}
