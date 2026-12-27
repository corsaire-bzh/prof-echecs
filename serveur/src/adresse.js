// Clé du limiteur. En IPv6, un abonné dispose de tout un préfixe /64 : on compte le préfixe, pas l'adresse.
export function ipKey(ip) {
  const text = String(ip || 'local').toLowerCase().split('%')[0];
  if (!text.includes(':')) return text;
  // Fin écrite comme une IPv4 (::ffff:1.2.3.4) : deux groupes hexadécimaux.
  const hex = text.replace(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/, (_, a, b, c, d) => `${(a * 256 + +b).toString(16)}:${(c * 256 + +d).toString(16)}`);
  const [left, right] = hex.split('::').map((s) => (s ? s.split(':') : []));
  const groups = right ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left;
  if (groups.length !== 8 || !groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return text;
  const n = groups.map((g) => parseInt(g, 16));
  if (n.slice(0, 5).every((x) => !x) && n[5] === 0xffff) return [n[6] >> 8, n[6] & 255, n[7] >> 8, n[7] & 255].join('.');
  return `${n.slice(0, 4).map((x) => x.toString(16)).join(':')}::/64`;
}
