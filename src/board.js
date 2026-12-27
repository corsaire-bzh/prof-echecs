import { Chess } from 'chess.js';

const BASE = '<path d="M11 38.5h23V35c0-1.7-1-2.7-2.7-2.7H13.700C12 32.300 11 33.300 11 35z"/>';
const SHAPES = {
  p: `<path d="M17.500 20.500h10l-1 2.500c.5 4 2.500 6.500 4.500 9.300H14c2-2.800 4-5.300 4.500-9.300z"/><circle cx="22.500" cy="14.500" r="5.800"/>${BASE}`,
  r: `<path d="M12 8h5v3.500h3.300V8h4.400v3.500H28V8h5v8l-3 3v10l2 3.300H13L15 29V19l-3-3z"/>${BASE}`,
  b: `<path d="M22.500 10.500c5 3.500 7.500 7 7.500 11 0 3-1.500 5-3.500 6.500l1.500 4.300H17l1.500-4.300c-2-1.500-3.500-3.500-3.500-6.500 0-4 2.500-7.500 7.500-11z"/><circle cx="22.500" cy="8" r="2.700"/><path class="d" d="M22.500 16v7M19 19.500h7"/>${BASE}`,
  n: `<path d="M14 32.300c0-6 4-8.800 6.500-12.300-2.500 0-4.500 1.500-6 3.500-1 1.200-3 1-3.800-.3-.8-1.200-.5-2.500.3-3.700 2-3 3-6 6-8.500L17.500 6.500l4 3c7.500.5 11.500 7 11.500 14.500 0 3-.5 5.500-1 8.300z"/><circle class="e" cx="18.500" cy="14.500" r="1.300"/>${BASE}`,
  q: `<path d="M9 14l5.500 8.500L16 10l6.500 11L29 10l1.500 12.500L36 14l-4.500 18.300h-18z"/><circle cx="9" cy="12.500" r="2.200"/><circle cx="16" cy="8.500" r="2.200"/><circle cx="29" cy="8.500" r="2.200"/><circle cx="36" cy="12.500" r="2.200"/>${BASE}`,
  k: `<path class="x" d="M22.500 4.500v9M18.800 8h7.400"/><path d="M22.500 13c-3 0-4 3-2.500 6-4-4-11-2-10.500 3.500.3 4 3.500 6.500 5 9.800h16c1.500-3.300 4.700-5.800 5-9.800C36 17 29 15 25 19c1.500-3 .5-6-2.500-6z"/>${BASE}`,
};
export const pieceSvg = (color, type) => `<svg class="pc ${color}" viewBox="0 0 45 45" aria-hidden="true">${SHAPES[type]}</svg>`;

export class Board {
  constructor(root, onMove) {
    this.root = root; this.onMove = onMove;
    this.orientation = 'w'; this.els = new Map(); this.moves = []; this.selected = null; this.turn = null;
    root.className = 'board';
    root.innerHTML = '<div class="sq-layer"></div><div class="pc-layer"></div><svg class="arrows" viewBox="0 0 8 8"></svg>';
    [this.squares, this.pieces, this.arrows] = root.children;
    root.addEventListener('pointerdown', (e) => this.down(e));
    root.addEventListener('pointermove', (e) => this.moveDrag(e));
    root.addEventListener('pointerup', (e) => this.up(e));
    root.addEventListener('pointercancel', () => this.endDrag(true));
  }
  xy(sq) {
    const x = sq.charCodeAt(0) - 97, y = 8 - +sq[1];
    return this.orientation === 'w' ? [x, y] : [7 - x, 7 - y];
  }
  at(e) {
    const r = this.root.getBoundingClientRect();
    let x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    if (this.orientation === 'b') { x = 7 - x; y = 7 - y; }
    return String.fromCharCode(97 + x) + (8 - y);
  }
  // movable : couleur que l'on peut jouer (null = échiquier en lecture seule).
  set({ fen, orientation = this.orientation, last = null, movable = null, arrows = [] }) {
    const chess = new Chess(fen);
    const flipped = orientation !== this.orientation;
    this.orientation = orientation; this.last = last; this.selected = null;
    this.moves = movable && chess.turn() === movable ? chess.moves({ verbose: true }) : [];
    this.turn = movable;
    this.checked = chess.isCheck() ? chess.board().flat().find((p) => p?.type === 'k' && p.color === chess.turn()).square : null;
    const next = new Map(chess.board().flat().filter(Boolean).map((p) => [p.square, p.color + p.type]));
    const free = [], keep = new Map();
    for (const [sq, el] of this.els) next.get(sq) === el.dataset.p ? keep.set(sq, el) : free.push(el);
    for (const [sq, p] of next) {
      if (keep.has(sq)) continue;
      const i = free.findIndex((el) => el.dataset.p === p);
      let el;
      if (i >= 0) [el] = free.splice(i, 1);
      else {
        el = document.createElement('div'); el.className = 'piece'; el.dataset.p = p;
        el.innerHTML = pieceSvg(p[0], p[1]); this.pieces.append(el);
      }
      keep.set(sq, el);
    }
    free.forEach((el) => el.remove());
    this.els = keep;
    this.root.classList.toggle('still', flipped);
    for (const [sq, el] of keep) this.place(el, sq);
    this.setArrows(arrows);
    this.paint();
  }
  place(el, sq) { const [x, y] = this.xy(sq); el.style.transform = `translate(${x * 100}%, ${y * 100}%)`; }
  paint() {
    const targets = new Map(this.moves.filter((m) => m.from === this.selected).map((m) => [m.to, m.captured]));
    let html = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const f = this.orientation === 'w' ? x : 7 - x, r = this.orientation === 'w' ? 8 - y : y + 1;
      const sq = String.fromCharCode(97 + f) + r;
      const c = ['sq', (x + y) % 2 ? 'dark' : 'light'];
      if (this.last?.includes(sq)) c.push('last');
      if (sq === this.selected) c.push('sel');
      if (sq === this.checked) c.push('check');
      if (targets.has(sq)) c.push(targets.get(sq) ? 'cap' : 'dot');
      html += `<div class="${c.join(' ')}">${x === 0 ? `<i class="rk">${r}</i>` : ''}${y === 7 ? `<i class="fl">${sq[0]}</i>` : ''}</div>`;
    }
    this.squares.innerHTML = html;
  }
  setArrows(list) {
    this.arrows.innerHTML = list.map((u) => {
      const [x1, y1] = this.xy(u.slice(0, 2)).map((v) => v + 0.5), [x2, y2] = this.xy(u.slice(2, 4)).map((v) => v + 0.5);
      const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      const bx = x2 - ux * 0.42, by = y2 - uy * 0.42, w = 0.24;
      return `<path d="M${x1 + ux * 0.25} ${y1 + uy * 0.25}L${bx} ${by}"/><polygon points="${x2},${y2} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}"/>`;
    }).join('');
  }
  down(e) {
    if (!this.moves.length || this.drag) return;
    const sq = this.at(e);
    if (this.moves.some((m) => m.from === sq)) {
      this.drag = { sq, x: e.clientX, y: e.clientY, was: this.selected === sq, moving: false, id: e.pointerId };
      this.root.setPointerCapture(e.pointerId);
      this.selected = sq; this.paint();
    } else if (this.selected) this.tryMove(this.selected, sq);
  }
  moveDrag(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.moving && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
    d.moving = true;
    const r = this.root.getBoundingClientRect(), s = r.width / 8, el = this.els.get(d.sq);
    el.classList.add('drag');
    el.style.transform = `translate(${e.clientX - r.left - s / 2}px, ${e.clientY - r.top - s * 0.8}px) scale(1.3)`;
  }
  endDrag(back) {
    const d = this.drag; this.drag = null;
    if (!d) return;
    const el = this.els.get(d.sq); el.classList.remove('drag');
    if (back) this.place(el, d.sq);
  }
  up(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const to = this.at(e);
    this.endDrag(true);
    if (d.moving) { if (to !== d.sq) this.tryMove(d.sq, to); } else if (d.was) { this.selected = null; this.paint(); }
  }
  async tryMove(from, to) {
    const options = this.moves.filter((m) => m.from === from && m.to === to);
    this.selected = null; this.paint();
    if (!options.length) return;
    let promotion;
    if (options[0].promotion && !(promotion = await this.askPromotion())) return;
    this.onMove({ from, to, promotion });
  }
  askPromotion() {
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.innerHTML = `<h2>Transformer le pion en</h2><div class="promo">${[['q', 'Dame'], ['r', 'Tour'], ['b', 'Fou'], ['n', 'Cavalier']].map(([t, n]) => `<button value="${t}" aria-label="${n}">${pieceSvg(this.turn, t)}<span>${n}</span></button>`).join('')}</div>`;
      // Le toucher qui a posé le pion produit aussi un clic : on l'ignore.
      const opened = performance.now();
      d.addEventListener('click', (e) => { if (performance.now() - opened < 400) return; const b = e.target.closest('button'); if (b) d.close(b.value); else if (e.target === d) d.close(''); });
      d.addEventListener('close', () => { d.remove(); resolve(d.returnValue || null); });
      document.body.append(d); d.showModal();
    });
  }
}
