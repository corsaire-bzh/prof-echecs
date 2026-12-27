import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { connect } from './phone.mjs';
const p = await connect(); const { js, move, click, until, coach, shot, wait } = p;
const ok = (n, extra = '') => console.log('OK', n, extra);
const mine = `document.querySelector('.who .soft').textContent==='attend ton coup'`;
const plies = () => js(`document.querySelectorAll('.strip button').length`);
if (await js('localStorage.length') && !process.argv.includes('--reset')) throw new Error('données utilisateur présentes');
await js(`localStorage.clear(); location.hash=''; location.reload()`); await wait(1200);
try {
  if (!process.argv.includes('--suite')) {
  shot('accueil');
  await click('Nouvelle partie'); shot('nouvelle'); await click('Commencer'); await until(mine);
  await move('e2', 'e4'); await until(`${mine}&&document.querySelectorAll('.strip button').length===2`); ok('coup + réponse', await coach()); shot('partie');
  for (const m of [['g1', 'f3'], ['b1', 'c3']]) { const n = await plies(); await move(...m); await wait(300); await until(`(${mine}&&document.querySelectorAll('.strip button').length===${n + 2})||document.querySelector('.coach.warn .btn')`); if (await js(`!!document.querySelector('.coach.warn .btn')`)) { ok('alerte', await coach()); await click('Le garder'); await until(`${mine}&&document.querySelectorAll('.strip button').length===${n + 2}`); } }
  await click('Reculer'); await click('Reculer'); await click('Reculer');
  assert.equal(await js(`document.querySelectorAll('.strip .off').length`), 6); ok('recule de 3 coups'); shot('recul');
  await click('Avancer'); await click('Avancer'); assert.equal(await js(`document.querySelectorAll('.strip .off').length`), 2); ok('avance de 2 coups');
  await click('Indice'); await until(`/La pièce à jouer/.test(document.querySelector('.coach').innerText)`); ok('indice', await coach());
  await click('Meilleur coup'); await until(`document.querySelectorAll('.arrows polygon').length===1`); ok('meilleur coup', await coach()); shot('conseil');
  await js(`location.reload()`); await wait(1200); assert.equal(await js(`document.querySelectorAll('.strip .off').length`), 2); ok('partie retrouvée après fermeture');
  // Erreurs volontaires : mat du sot, avec le professeur réglé par des coups imposés dans la sauvegarde.
  await js(`localStorage.setItem('partie',JSON.stringify({id:'test',date:Date.now(),level:'prof',color:'w',moves:['e2e4','e7e5','d1h5','b8c6','f1c4','g7g6'],ply:6}));location.reload()`); await wait(1200);
  await move('h5', 'g6'); await until(`document.querySelector('.coach.warn .btn')`); ok('alerte grosse erreur', await coach()); shot('alerte');
  await click('Reprendre'); await until(`${mine}`); assert.equal(await js(`document.querySelectorAll('.strip .on').length&&[...document.querySelectorAll('.strip button')].findIndex(b=>b.className==='on')`), 5); ok('coup repris');
  await move('h5', 'g6'); await until(`document.querySelector('.coach.warn .btn')`); await click('Le garder'); await until(`${mine}&&document.querySelectorAll('.strip button').length===8`); ok('le professeur répond', await js(`document.querySelector('.strip').innerText.replace(/\\n/g,' ')`));
  await click('Menu'); await click('Abandonner'); await wait(400); await click('Analyser'); await until(`document.querySelector('.big')`, 40000); ok('analyse', await js(`document.querySelector('#app').innerText.replace(/\\n+/g,' / ')`)); shot('analyse');
  await click('Gaffe'); await wait(300); shot('moment'); await move('h5', 'g6'); await until(`/partie/.test(document.querySelector('.coach').innerText)`); await wait(1000); await click('Solution'); ok('solution', await coach());
  await js(`location.hash='progress'`); await wait(300); shot('progres');
  }
  await js(`location.hash='lesson/pieces'`); await wait(300); await move('a1', 'a4'); await wait(150); assert.match(await coach(), /réessaie/); await wait(1100); await move('a1', 'a5'); assert.match(await coach(), /^Oui/); shot('lecon'); ok('leçon : essai raté puis réussi');
  await js(`location.hash='lesson/carre'`); await wait(300); await click('Suite');
  for (const [a, b] of [['a5', 'a6'], ['a6', 'a7'], ['a7', 'a8']]) { await wait(1100); await move(a, b); }
  await wait(500); shot('promotion'); await click('Dame'); await until(`document.querySelector('.coach.good')`); await click('Suite'); assert.match(await coach(), /terminée/); ok('leçon jouée jusqu\'à la promotion');
  await js(`localStorage.setItem('partie',JSON.stringify({id:'n',date:Date.now(),level:'premiers',color:'b',moves:[],ply:0}));location.hash='play'`); await until(`${mine}&&document.querySelectorAll('.strip button').length===1`); ok('avec les noirs, le professeur commence', await coach()); shot('noirs');
  // Glisser-déposer, mat, bouton Retour, longue partie.
  await js(`localStorage.setItem('partie',JSON.stringify({id:'mat',date:Date.now(),level:'prof',color:'w',moves:['e2e4','e7e5','d1h5','b8c6','f1c4','g8f6'],ply:6}));location.reload()`); await wait(1200);
  const [a, b] = [await p.sq('h5'), await p.sq('f7')];
  await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a[0], y: a[1] }] });
  for (let i = 1; i <= 8; i++) await p.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a[0] + (b[0] - a[0]) * i / 8, y: a[1] + (b[1] - a[1]) * i / 8 }] });
  await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await until(`/tu as gagné/.test(document.querySelector('.coach').innerText)`); ok('glisser-déposer et échec et mat', await coach()); shot('mat'); await js(`window.__c=[];for(const t of ['pointerdown','pointerup','pointercancel','click'])addEventListener(t,e=>__c.push(t+':'+e.target.outerHTML.slice(0,40)),true)`);
  await click('Reculer'); await wait(300); console.log('   evenements', await js('JSON.stringify(window.__c)')); await until(mine, 4000); ok('retour en arrière après la fin');
  await js(`location.hash=''`); await wait(200); await js(`location.hash='lessons'`); await wait(300); shot('lecons');
  execSync('adb shell input keyevent KEYCODE_BACK'); await wait(700); assert.equal(await js('location.hash'), ''); await click('Nouvelle partie'); await click('Commencer'); await wait(300); await click('Menu'); execSync('adb shell input keyevent KEYCODE_BACK'); await wait(500);
  assert.equal(await js(`location.hash+document.querySelectorAll('dialog').length`), '#play0'); execSync('adb shell input keyevent KEYCODE_BACK'); await wait(500); assert.equal(await js('location.hash'), ''); ok('bouton Retour Android : menu, puis accueil');
  const long = 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7 c3c4 c7c6 c4b5 a6b5 b1c3 c8b7 c1g5 b5b4 c3b1 h7h6 g5h4 c6c5 d4e5 f6e4 h4e7 d8e7 e5d6 e7f6 b1d2 e4d6'.split(' ');
  await js(`localStorage.setItem('historique',JSON.stringify([{id:'long',date:Date.now(),level:'prof',color:'w',moves:${JSON.stringify(long)},win:null,text:'Test'}]));location.hash='analysis/long'`);
  const t = Date.now(); await until(`document.querySelector('.big')`, 40000); ok('analyse de 20 coups', `${Math.round((Date.now() - t) / 1000)} s, ${await js(`document.querySelector('.big').innerText`)}`);
  shot('longue');
  await p.js(`location.hash=''`); await wait(200);
  assert.equal(await js(`document.documentElement.scrollWidth<=innerWidth`), true);
} finally { console.log('erreurs JS :', p.errors); await js(`localStorage.clear(); location.hash=''; location.reload()`); p.close(); }
