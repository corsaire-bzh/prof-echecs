// Valide la partie et exporte chaque demi-coup avec des identifiants de pièces stables.
import { Chess } from '../node_modules/chess.js/dist/esm/chess.js';
import fs from 'fs';
const pgn='1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#';
const v=new Chess(); v.loadPgn(pgn); if(!v.isCheckmate()) throw Error('pas de mat');
const c=new Chess(), at={}, start=[];
for(const r of c.board()) for(const p of r) if(p){const id=p.color+p.type+'_'+p.square; at[p.square]=id; start.push({id,color:p.color,type:p.type,sq:p.square})}
const plies=[];
for(const m of v.history({verbose:true})){
  c.move(m.san); const o={san:m.san,color:m.color,type:m.piece,moves:[[at[m.from],m.from,m.to]]};
  if(m.captured){const s=m.isEnPassant()?m.to[0]+m.from[1]:m.to; o.captured=at[s]; delete at[s]}
  at[m.to]=at[m.from]; delete at[m.from];
  if(m.isKingsideCastle()||m.isQueensideCastle()){const k=m.isKingsideCastle(),r=m.from[1],a=(k?'h':'a')+r,b=(k?'f':'d')+r;o.moves.push([at[a],a,b]);at[b]=at[a];delete at[a]}
  o.fen=c.fen(); o.after={}; for(const r of c.board()) for(const p of r) if(p){o.after[p.square]=at[p.square]; if(at[p.square].slice(0,2)!==p.color+p.type) throw Error('incohérence '+m.san)}
  plies.push(o)}
fs.writeFileSync('partie.json',JSON.stringify({start,plies},null,1)); console.log(plies.length,'demi-coups, mat :',c.isCheckmate(),c.fen()); console.log(plies.filter(p=>p.captured).map(p=>p.san).join(' '));
