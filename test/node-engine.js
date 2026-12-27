import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Engine } from '../src/engine.js';
export function nodeEngine() {
  const p = spawn(process.execPath, [fileURLToPath(new URL('../node_modules/stockfish/bin/stockfish-19-lite-single.js', import.meta.url))]);
  const w = { postMessage: (s) => p.stdin.write(s + '\n') };
  let rest = '';
  p.stdout.on('data', (d) => { const l = (rest + d).split(/\r?\n/); rest = l.pop(); l.forEach((x) => w.onmessage({ data: x })); });
  const e = new Engine(w); e.close = () => p.kill(); return e;
}
