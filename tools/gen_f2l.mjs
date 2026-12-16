import { Cube, FACES, FACE_DIR, facePos, invertAlg } from '../js/cube.js';
import fs from 'fs';
// sticker locations
const LOC=[]; for (const f of FACES) for (let i=0;i<9;i++) LOC.push({p:facePos(f,i), n:FACE_DIR[f]});
const key=(p,n)=>p.join()+'|'+n.join();
const IDX=new Map(LOC.map((l,i)=>[key(l.p,l.n),i]));
const locOf=(p,n)=>IDX.get(key(p,n));
// move perms via Cube with tagged colors
function permFor(m){ const c=new Cube(); c.st.forEach((s,i)=>s.c=i); c.move(m); const perm=new Int32Array(54); c.st.forEach((s,i)=>{perm[i]=locOf(s.p,s.n);}); return perm; } // perm[loc]=newLoc (initial index == loc)
const MOVES_RU=['U',"U'",'U2','R',"R'",'R2'], MOVES_RUF=[...MOVES_RU,'F',"F'",'F2'];
const P={}; for(const m of MOVES_RUF) P[m]=permFor(m);
// tracked: DFR corner (D sticker), FR edge (F sticker), DBR corner(D), BR edge(B), DR edge(D), DFL corner(D), FL edge(F), DF edge(D)
const home=[ locOf([1,-1,1],[0,-1,0]), locOf([1,0,1],[0,0,1]), locOf([1,-1,-1],[0,-1,0]), locOf([1,0,-1],[0,0,-1]), locOf([1,-1,0],[0,-1,0]), locOf([-1,-1,1],[0,-1,0]), locOf([-1,0,1],[0,0,1]), locOf([0,-1,1],[0,-1,0]) ];
function bfsTable(idxs, moves){ const T=new Int8Array(54*54).fill(-1); const start=home[idxs[0]]*54+home[idxs[1]]; T[start]=0; let fr=[start];
  for(let d=0;fr.length;d++){ const nx=[]; for(const s of fr){ const a=(s/54)|0,b=s%54; for(const m of moves){ const t=P[m][a]*54+P[m][b]; if(T[t]<0){T[t]=d+1; nx.push(t);} } } fr=nx; } return T; }
function searchAll(start, moves, maxD, extra, limit=4000){
  const tabs=[[0,1],[2,3],[5,6],[4,7]].map(ix=>({ix,T:bfsTable(ix,moves)}));
  const h=(st)=>{let m=0; for(const {ix,T} of tabs){ const v=T[st[ix[0]]*54+st[ix[1]]]; if(v<0) return 99; if(v>m)m=v;} return m;};
  const path=[], sols=[]; let first=null;
  function dfs(st,g,bound,lastFace){ const hv=h(st); if(hv===0){ if(g===bound) sols.push(path.slice()); return; } if(g+hv>bound || sols.length>limit) return;
    for(const m of moves){ if(m[0]===lastFace) continue; const ns=st.map(x=>P[m][x]); path.push(m); dfs(ns,g+1,bound,m[0]); path.pop(); } }
  for(let b=h(start); b<=maxD; b++){ dfs(start,0,b,''); if(sols.length && first===null) first=b; if(first!==null && b>=first+extra) break; }
  return sols;
}
const cost=(a)=>a.length + 0.7*a.filter(m=>m==='R2'||m==='F2').length + 0.35*a.filter(m=>m[0]==='F').length + (a.includes('F')||a.includes("F'")||a.includes('F2')?0.5:0) - 0.2*(a[a.length-1]==="R'"?1:0);
function search(start, moves, maxD){
  const tabs=[[0,1],[2,3],[5,6],[4,7]].map(ix=>({ix,T:bfsTable(ix,moves)}));
  const h=(st)=>{let m=0; for(const {ix,T} of tabs){ const v=T[st[ix[0]]*54+st[ix[1]]]; if(v<0) return 99; if(v>m)m=v;} return m;};
  const path=[];
  function dfs(st,g,bound,lastFace){ const hv=h(st); if(hv===0) return true; if(g+hv>bound) return false;
    for(const m of moves){ if(m[0]===lastFace) continue; const ns=st.map(x=>P[m][x]); path.push(m); if(dfs(ns,g+1,bound,m[0])) return true; path.pop(); } return false; }
  for(let b=h(start); b<=maxD; b++){ path.length=0; if(dfs(start,0,b,'')) return path.slice(); }
  return null;
}
// enumerate cases
const cornerLocs=[], edgeLocs=[];
LOC.forEach((l,i)=>{ const nz=l.p.filter(v=>v!==0).length; if(nz===3 && (l.p[1]===1 || (l.p[0]===1&&l.p[1]===-1&&l.p[2]===1))) cornerLocs.push(i);
  if(nz===2 && (l.p[1]===1 || (l.p[0]===1&&l.p[1]===0&&l.p[2]===1))) edgeLocs.push(i); });
console.log('corner locs', cornerLocs.length, 'edge locs', edgeLocs.length);
const classes=new Map();
for(const c of cornerLocs) for(const e of edgeLocs){ if(c===home[0]&&e===home[1]) continue;
  let variants=[[c,e]]; let cc=c, ee=e; for(let k=0;k<3;k++){ cc=P['U'][cc]; ee=P['U'][ee]; variants.push([cc,ee]); }
  const canon=variants.map(v=>v.join(',')).sort()[0];
  if(!classes.has(canon)) classes.set(canon, variants.filter((v,i,a)=>a.findIndex(w=>w.join()===v.join())===i));
}
console.log('classes', classes.size);
const results=[]; const t0=Date.now();
for(const [canon, variants] of classes){
  let best=null;
  for(const [c,e] of variants){ const st=home.slice(); st[0]=c; st[1]=e;
    const sols=[...searchAll(st, MOVES_RU, 13, 2), ...searchAll(st, MOVES_RUF, 11, 2)].filter(a=>a[0][0]!=='U');
    for(const a of sols){ const k=cost(a); if(!best || k<best.k) best={c,e,alg:a,k}; }
  }
  const L=LOC[best.c], E=LOC[best.e];
  const cornerSlot=L.p[1]===-1, edgeSlot=E.p[1]===0;
  let group = cornerSlot&&edgeSlot?'both': cornerSlot?'cornerSlot': edgeSlot?'edgeSlot': (L.n[1]===1?'whiteUp':'topSide');
  results.push({group, alg:best.alg.join(' '), len:best.alg.length});
}
console.log('time', Date.now()-t0);
const order=['topSide','whiteUp','edgeSlot','cornerSlot','both'];
results.sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group) || a.len-b.len);
for(const r of results) console.log(r.group, r.alg);
// verify
for(const r of results){ const s=new Cube().apply(invertAlg(r.alg)); const t=s.clone().apply(r.alg); if(!t.isSolved()) console.log('FAIL'); }
fs.writeFileSync('tools/f2l.json', JSON.stringify(results));
