// Pilote UCI de Stockfish (mono-thread). `worker` : Web Worker, ou équivalent dans les tests.
export class Cancelled extends Error {}

export const MATE = 10000;
const INFO = /\bdepth (\d+)\b.*?(?:\bmultipv (\d+)\b.*?)?\bscore (cp|mate) (-?\d+)\b(?! (?:lower|upper)bound).*? pv (.+)$/;

export function parseInfo(line) {
  const m = INFO.exec(line);
  if (!m) return null;
  const value = +m[4];
  const cp = m[3] === 'cp' ? value : Math.sign(value) * (MATE - Math.abs(value) * 10);
  return { depth: +m[1], rank: +(m[2] || 1), mate: m[3] === 'mate' ? value : null, cp, pv: m[5].trim().split(' ') };
}

export class Engine {
  constructor(worker) {
    this.worker = worker;
    this.waiters = [];
    this.lines = [];
    this.failed = null;
    this.generation = 0;
    this.searching = false;
    this.queue = Promise.resolve();
    worker.onmessage = (e) => String(e.data).split('\n').forEach((l) => this.onLine(l.trim()));
    worker.onerror = (e) => {
      this.failed = new Error(`Moteur : ${e.message || 'chargement impossible'}`);
      this.waiters.splice(0).forEach((w) => w.reject(this.failed));
    };
    const ok = this.wait('uciok');
    this.send('uci');
    this.queue = ok;
    ok.catch(() => {});
  }
  onLine(line) {
    if (line.startsWith('info')) {
      const info = parseInfo(line);
      if (info) this.lines[info.rank - 1] = info;
    }
    const i = this.waiters.findIndex((w) => line.startsWith(w.prefix));
    if (i >= 0) this.waiters.splice(i, 1)[0].resolve(line);
  }
  send(cmd) { this.worker.postMessage(cmd); }
  wait(prefix) {
    if (this.failed) return Promise.reject(this.failed);
    return new Promise((resolve, reject) => this.waiters.push({ prefix, resolve, reject }));
  }
  // Abandonne la recherche en cours et celles qui attendent.
  cancel() {
    this.generation++;
    if (this.searching) this.send('stop');
  }
  // elo = null : pleine force. Les recherches passent une par une.
  search(fen, { elo = null, movetime = 1000, depth = null, multipv = 1 } = {}) {
    const generation = this.generation;
    const check = () => { if (generation !== this.generation) throw new Cancelled(); };
    const run = async () => {
      check();
      this.send(`setoption name UCI_LimitStrength value ${elo !== null}`);
      if (elo !== null) this.send(`setoption name UCI_Elo value ${elo}`);
      this.send(`setoption name MultiPV value ${multipv}`);
      const ready = this.wait('readyok');
      this.send('isready');
      await ready;
      check();
      this.lines = [];
      const best = this.wait('bestmove');
      this.send(`position fen ${fen}`);
      this.send(depth ? `go depth ${depth}` : `go movetime ${movetime}`);
      this.searching = true;
      const line = await best;
      this.searching = false;
      check();
      const lines = this.lines.filter(Boolean);
      return { move: line.split(' ')[1], lines, ...lines[0] };
    };
    const result = this.queue.then(run);
    this.queue = result.catch(() => {});
    return result;
  }
}
