// Musiques d'ambiance originales, embarquées dans l'appli (public/musique) : rien à télécharger.
export const TRACKS = [
  { id: 'guitare', name: 'Guitare sombre', file: 'musique/guitare-12-cordes.ogg' },
  { id: 'foret', name: 'Forêt lumineuse', file: 'musique/foret-lumineuse.ogg' },
  { id: 'rock', name: 'Roque et mat', file: 'musique/roque-et-mat.ogg' }, // accords : Fibonacci modulo 7
  { id: 'manouche', name: 'Jazz manouche', file: 'musique/jazz-manouche.ogg' },
];
const VOLUME = 0.6, FADE = 1200; // millisecondes
export const trackOf = (id) => TRACKS.find((t) => t.id === id) || TRACKS[0];
// Les choix proposés au joueur : chaque musique, puis le silence.
export const CHOICES = [...TRACKS.map(({ id, name }) => ({ id, name })), { id: 'aucune', name: 'Aucune' }];
export const choiceOf = (s) => (s.music ? trackOf(s.track).id : 'aucune');
export const withChoice = (s, id) => (id === 'aucune' ? { ...s, music: false } : { ...s, music: true, track: id });
export const nextChoice = (id) => CHOICES[(CHOICES.findIndex((c) => c.id === id) + 1) % CHOICES.length].id;

let audio, fade, wanted = 'aucune';
function update() {
  clearInterval(fade);
  if (wanted === 'aucune' || document.hidden) { audio?.pause(); return; }
  // Le navigateur n'autorise le son qu'après un premier toucher.
  if (!navigator.userActivation?.hasBeenActive) return;
  const { id, file } = trackOf(wanted);
  if (!audio) { audio = new Audio(); audio.loop = true; }
  if (audio.dataset.track !== id) { audio.src = file; audio.dataset.track = id; audio.volume = 0; }
  audio.play().catch((e) => { if (e.name !== 'AbortError') console.warn('Musique impossible', e); });
  fade = setInterval(() => {
    audio.volume = Math.min(VOLUME, audio.volume + VOLUME * 50 / FADE);
    if (audio.volume >= VOLUME) clearInterval(fade);
  }, 50);
}
// Applique les réglages du joueur.
export function setMusic(settings) { wanted = choiceOf(settings); update(); }
export const musicState = () => ({ track: audio?.dataset.track, playing: !!audio && !audio.paused, time: audio?.currentTime || 0, volume: audio?.volume || 0 });
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', update);
  addEventListener('pointerup', () => { if (wanted !== 'aucune' && (!audio || audio.paused)) update(); });
}
