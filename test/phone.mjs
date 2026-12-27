// Pilote l'appli installée sur le téléphone (APK debug) : adb forward + protocole DevTools.
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const sh = (c) => execSync(c, { encoding: 'utf8' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function connect() {
  const pid = sh('adb shell pidof com.profechecs.app').trim();
  sh(`adb forward tcp:9333 localabstract:webview_devtools_remote_${pid}`);
  const page = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((p) => p.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let n = 0; const wait4 = new Map(), errors = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) wait4.get(m.id)(m); else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(JSON.stringify(m.params.args.map((a) => a.description || a.value))); };
  const send = (method, params = {}) => new Promise((r) => { wait4.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Runtime.enable');
  const js = async (x) => { const r = (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
  const touch = async (x, y) => { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(90); };
  const sq = (s) => js(`(()=>{const b=document.querySelector('.board').getBoundingClientRect(),f=document.querySelector('.rk').textContent==='1';let x=${s.charCodeAt(0) - 97},y=8-${s[1]};if(f){x=7-x;y=7-y}return [b.left+(x+.5)*b.width/8,b.top+(y+.5)*b.height/8]})()`);
  const move = async (a, b) => { await touch(...await sq(a)); await touch(...await sq(b)); };
  const click = async (t) => { const p = await js(`(()=>{const l=[...document.querySelectorAll('dialog[open] button')];const b=(l.length?l:[...document.querySelectorAll('button')]).find(b=>!b.disabled&&(b.innerText.trim().startsWith(${JSON.stringify(t)})||b.ariaLabel===${JSON.stringify(t)}));if(!b)return null;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); if (!p) throw new Error('bouton absent : ' + t); await wait(60); await touch(...p); await wait(200); };
  const until = async (x, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await js(x)) return; await wait(100); } throw new Error('délai dépassé : ' + x + ' | ' + await coach()); };
  const coach = () => js(`document.querySelector('.coach')?.innerText.replace(/\\n+/g,' ')||''`);
  mkdirSync('captures', { recursive: true });
  const shot = (name) => writeFileSync(`captures/${name}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 3e7 }));
  return { js, move, click, until, coach, shot, wait, touch, sq, send, errors, close: () => ws.close() };
}
