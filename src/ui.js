export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el[k.toLowerCase()] = v;
    else if (k === 'class') el.className = v; else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}
const P = {
  back: 'M15 5l-7 7 7 7', menu: 'M5 7h14M5 12h14M5 17h14', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-4', redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 000 10h4',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.5 1 1.300 1 2.100h5c0-.8.4-1.600 1-2.100A6 6 0 0012 3z', best: 'M5 19L19 5M10 5h9v9', next: 'M9 5l7 7-7 7', again: 'M20 12a8 8 0 11-2.500-5.800M20 4v5h-5',
};
export const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
export const btn = (text, onclick, cls = '') => h('button', { class: `btn ${cls}`, onclick }, text);
export const tool = (name, text, onclick, cls = '') => h('button', { class: cls, onclick, html: `${icon(name)}<span>${text}</span>` });
// Un écran peut retenir le départ : `fn(partir)` renvoie vrai s'il pose d'abord une question. Il remet null en se fermant.
let hold = null;
export const holdBack = (fn) => { hold = fn; };
export const back = () => { const out = () => (history.length > 1 ? history.back() : (location.hash = '')); if (!hold?.(out)) out(); };
export const head = (title, extra) => h('div', { class: 'head' }, h('button', { class: 'icon', 'aria-label': 'Retour', html: icon('back'), onclick: back }), h('b', {}, title), extra);
export function coach() {
  const el = h('div', { class: 'coach', 'aria-live': 'polite' });
  el.say = (text, { kind = '', actions = [] } = {}) => {
    el.className = `coach ${kind}`;
    el.replaceChildren(...[text].flat().map((t) => h('p', {}, t)));
    if (actions.length) el.append(h('div', { class: actions.length > 1 ? 'pair' : 'stack' }, actions.map(([t, f], i) => btn(t, f, i ? '' : 'go'))));
  };
  return el;
}
export function sheet(title, items, text = []) {
  const d = h('dialog', {}, h('h2', {}, title), text.map((t) => h('p', {}, t)), h('div', { class: 'stack', style: text.length > 0 && 'margin-top:14px' }, items.map(([t, f, cls]) => btn(t, () => { d.close(); f?.(); }, cls))));
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.onclose = () => d.remove();
  document.body.append(d); d.showModal();
  return d;
}
