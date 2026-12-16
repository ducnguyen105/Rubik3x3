// ============================================================
//  Bộ giải CFOP: Cross → F2L (41 trường hợp) → OLL (57) → PLL (21)
// ============================================================
import { Cube, COLOR_NAMES, FACE_DIR, SIDES, RIGHT_OF, OPP, solve, translate, tokenize, SolveError } from './cube.js';
import { F2L, F2L_GROUPS } from './algs_f2l.js';
import { OLL, OLL_GROUPS, OCLL_NAMES, PLL, PLL_GROUPS } from './algs_ll.js';

export const CFOP_PHASES = [
  null,
  { id: 1, name: 'Cross – dấu cộng mặt dưới', short: 'Cross' },
  { id: 2, name: 'F2L – lắp 4 cặp góc + cạnh', short: 'F2L' },
  { id: 3, name: 'OLL – mặt trên một màu', short: 'OLL' },
  { id: 4, name: 'PLL – hoán vị tầng cuối', short: 'PLL' },
];
const AUF = [[], ['U'], ['U2'], ["U'"]];
const eq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const ollGroupOf = (n) => OLL_GROUPS.find((g) => g.cases.includes(+n));
export const pllGroupOf = (n) => PLL_GROUPS.find((g) => g.cases.includes(n));

export function solveCFOP(input) {
  const lbl = solve(input); // kiểm tra khối hợp lệ + lấy bước Cross
  const c = input.clone();
  const steps = [];
  const C = (f) => c.centerColor(f);
  const Uc = C('U'), Dc = C('D');
  const cn = (x) => COLOR_NAMES[x];
  const hold = (X) => `Cầm khối với tâm ${cn(C(X))} hướng về phía bạn, tâm ${cn(Uc)} ở trên.`;
  function exec(st) { c.apply(st.moves); steps.push(st); }

  // ---------- 1. CROSS ----------
  for (const st of lbl.filter((s) => s.phase === 1)) exec({ ...st, phase: 1, pic: 'iso-bottom' });

  // ---------- 2. F2L ----------
  const slotCols = (X) => [Dc, C(X), C(RIGHT_OF[X])];
  const slotSolved = (cc, X) => {
    const v = add(FACE_DIR[X], FACE_DIR[RIGHT_OF[X]]);
    const k = cc.sticker([v[0], -1, v[2]], [0, -1, 0]);
    const a = cc.sticker([v[0], -1, v[2]], FACE_DIR[X]);
    const e = cc.sticker([v[0], 0, v[2]], FACE_DIR[X]);
    const e2 = cc.sticker([v[0], 0, v[2]], FACE_DIR[RIGHT_OF[X]]);
    return k.c === Dc && a.c === C(X) && e.c === C(X) && e2.c === C(RIGHT_OF[X]);
  };
  const crossOk = (cc) => SIDES.every((X) => {
    const d = FACE_DIR[X];
    return cc.sticker([d[0], -1, d[2]], [0, -1, 0]).c === Dc && cc.sticker([d[0], -1, d[2]], d).c === C(X);
  });
  const translated = F2L.map((f) => Object.fromEntries(SIDES.map((X) => [X, translate(f.alg, X)])));
  for (let guard = 0; ; guard++) {
    const done = SIDES.filter((X) => slotSolved(c, X));
    if (done.length === 4) break;
    if (guard > 12) throw new SolveError('Không giải được F2L.');
    let best = null;
    for (const X of SIDES) {
      if (done.includes(X)) continue;
      for (let i = 0; i < F2L.length; i++) {
        for (const u of AUF) {
          const moves = [...u, ...translated[i][X]];
          if (best && moves.length >= best.moves.length) continue;
          const sim = c.clone().apply(moves);
          if (slotSolved(sim, X) && done.every((Y) => slotSolved(sim, Y)) && crossOk(sim)) best = { X, i, u, moves };
        }
      }
    }
    const names = (X) => slotCols(X).map(cn).join('–');
    if (best) {
      const f = F2L[best.i];
      const g = F2L_GROUPS.find((x) => x.id === f.group);
      const formula = [...(best.u.length ? [best.u[0]] : []), ...tokenize(f.alg)].join(' ');
      exec({
        phase: 2, pic: 'iso-top', front: best.X, piece: slotCols(best.X), f2l: f.n, pre: best.u,
        title: `F2L #${f.n} – lắp cặp ${names(best.X)}`,
        desc: `${hold(best.X)} Khe cần lắp ở trước-phải. Nhận dạng: <b>trường hợp F2L #${f.n}</b> (${g.name.toLowerCase()}).${best.u.length ? ` Trước tiên xoay ${best.u[0]} để đưa cặp về đúng vị trí nhận dạng, rồi làm` : ' Làm'} công thức ${f.alg}.`,
        moves: best.moves, formula,
      });
      continue;
    }
    // không có trường hợp chuẩn: một mảnh đang kẹt ở khe khác → lấy ra
    let popped = false;
    for (const X of SIDES) {
      if (done.includes(X)) continue;
      const cols = slotCols(X);
      const corner = c.findPiece(cols)[0].p, edge = c.findPiece(cols.slice(1))[0].p;
      for (const p of [corner, edge]) {
        if (p[1] === 1) continue;
        const Y = SIDES.find((s) => { const v = add(FACE_DIR[s], FACE_DIR[RIGHT_OF[s]]); return v[0] === p[0] && v[2] === p[2]; });
        if (Y && Y !== X && !done.includes(Y)) {
          const mv = translate("R U R'", Y);
          exec({ phase: 2, pic: 'iso-top', front: Y, piece: cols, title: `Lấy mảnh của cặp ${names(X)} ra khỏi khe sai`,
            desc: `Một mảnh của cặp ${names(X)} đang kẹt ở khe khác. ${hold(Y)} Làm R U R' để đưa nó lên tầng trên.`, moves: mv, formula: "R U R'" });
          popped = true; break;
        }
      }
      if (popped) break;
    }
    if (!popped) throw new SolveError('Không giải được F2L.');
  }

  // ---------- 3. OLL ----------
  const topDone = (cc) => cc.st.every((s) => s.n[1] !== 1 || s.c === Uc);
  if (!topDone(c)) {
    let best = null;
    for (const [n, alg] of Object.entries(OLL)) for (const u of AUF) {
      const moves = [...u, ...tokenize(alg)];
      if (best && moves.length >= best.moves.length) continue;
      if (topDone(c.clone().apply(moves))) best = { n, u, moves, alg };
    }
    if (!best) throw new SolveError('Không nhận dạng được OLL.');
    const g = ollGroupOf(best.n);
    exec({
      phase: 3, pic: 'oll', front: 'F', oll: +best.n, pre: best.u,
      title: `OLL ${best.n} – nhóm ${g.name}${OCLL_NAMES[best.n] ? ` (${OCLL_NAMES[best.n]})` : ''}`,
      desc: `Chỉ nhìn màu ${cn(Uc)} trên tầng trên (các màu khác tô xám trong hình). Đây là <b>OLL ${best.n}</b>.${best.u.length ? ` Xoay ${best.u[0]} để đặt hình đúng hướng, rồi làm` : ' Làm'} công thức ${best.alg}.`,
      moves: best.moves, formula: (best.u.length ? best.u[0] + ' ' : '') + best.alg,
    });
  }

  // ---------- 4. PLL ----------
  if (!c.isSolved()) {
    let best = null;
    for (const [n, alg] of Object.entries(PLL)) for (const u of AUF) for (const v of AUF) {
      const moves = [...u, ...tokenize(alg), ...v];
      if (best && moves.length >= best.moves.length) continue;
      if (c.clone().apply(moves).isSolved()) best = { n, u, v, moves, alg };
    }
    const only = AUF.find((u) => u.length && c.clone().apply(u).isSolved());
    if (only) {
      exec({ phase: 4, pic: 'pll', front: 'F', title: 'Xoay tầng trên lần cuối', desc: `Tầng trên đã đúng thứ tự, chỉ cần xoay ${only[0]}.`, moves: only, formula: only[0] });
    } else {
      if (!best) throw new SolveError('Không nhận dạng được PLL.');
      const g = pllGroupOf(best.n);
      exec({
        phase: 4, pic: 'pll', front: 'F', pll: best.n, pre: best.u, core: tokenize(best.alg),
        title: `PLL ${best.n}-perm – ${g.name.toLowerCase()}`,
        desc: `Mặt trên đã một màu, giờ đổi chỗ các mảnh tầng trên. Mũi tên trong hình cho biết mảnh nào đi đâu. Đây là <b>${best.n}-perm</b>.${best.u.length ? ` Xoay ${best.u[0]} trước, rồi làm` : ' Làm'} công thức ${best.alg}${best.v.length ? `, cuối cùng xoay ${best.v[0]}` : ''}.`,
        moves: best.moves, formula: [best.u[0], best.alg, best.v[0]].filter(Boolean).join(' '),
      });
    }
  }
  if (!c.isSolved()) throw new SolveError('Không giải được.');
  return steps;
}
