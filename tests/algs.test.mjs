// Kiểm tra bảng công thức F2L / OLL / PLL.  Chạy: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cube, FACE_DIR, invertAlg } from '../js/cube.js';
import { F2L } from '../js/algs_f2l.js';
import { OLL, OLL_GROUPS, PLL, PLL_GROUPS, EO_2LOOK } from '../js/algs_ll.js';

const faceOf = (n) => Object.keys(FACE_DIR).find((f) => FACE_DIR[f].every((v, i) => v === n[i]));
const centersHome = (c) => c.centerColor('U') === 'y' && c.centerColor('F') === 'g' && c.centerColor('R') === 'o';
const f2lIntact = (c) => c.st.every((s) => s.p[1] === 1 || s.c === c.centerColor(faceOf(s.n)));
const topSig = (c, full) => c.st.filter((s) => s.p[1] === 1).map((s) => `${s.p}|${s.n}|${full ? s.c : s.c === 'y'}`).sort().join(';');
const AUF = ['', 'U', 'U2', "U'"];

test('OLL: 57 công thức, giữ nguyên 2 tầng dưới, không trùng, đúng nhóm', () => {
  assert.equal(Object.keys(OLL).length, 57);
  assert.equal(OLL_GROUPS.flatMap((g) => g.cases).length, 57);
  const seen = new Set();
  for (const [n, alg] of Object.entries(OLL)) {
    const t = new Cube().apply(alg);
    assert.ok(centersHome(t) && f2lIntact(t), `OLL ${n} phá F2L`);
    const cs = new Cube().apply(invertAlg(alg));
    const sig = AUF.map((u) => topSig(cs.clone().apply(u ? u.replace('U', 'y') : []), false)).sort()[0];
    assert.ok(!seen.has(sig), `OLL ${n} trùng`); seen.add(sig);
    const edgesUp = cs.st.filter((s) => s.n[1] === 1 && s.c === 'y' && s.p.filter((v) => v).length === 2).length;
    const g = OLL_GROUPS.find((x) => x.cases.includes(+n)).id;
    assert.equal(edgesUp, g === 'dot' ? 0 : g === 'ocll' ? 4 : 2, `OLL ${n} sai nhóm`);
  }
});

test('OLL 2 lần (bước 1) chỉ ảnh hưởng tầng trên', () => {
  for (const e of EO_2LOOK) { const t = new Cube().apply(e.alg); assert.ok(centersHome(t) && f2lIntact(t), e.name); }
});

test('PLL: 21 công thức, giữ hướng tầng trên, không trùng', () => {
  assert.equal(Object.keys(PLL).length, 21);
  assert.equal(PLL_GROUPS.flatMap((g) => g.cases).length, 21);
  const seen = new Set();
  for (const [n, alg] of Object.entries(PLL)) {
    const t = new Cube().apply(alg);
    assert.ok(centersHome(t) && f2lIntact(t) && t.st.filter((s) => s.n[1] === 1).every((s) => s.c === 'y'), `PLL ${n}`);
    let best = null;
    for (const b of AUF) for (const a of AUF) {
      const c = new Cube(); if (b) c.apply(b); c.apply(invertAlg(alg)); if (a) c.apply(a);
      const s = topSig(c, true); if (!best || s < best) best = s;
    }
    assert.ok(!seen.has(best), `PLL ${n} trùng`); seen.add(best);
  }
});

test('F2L: 41 công thức, mỗi cái lắp đúng khe FR từ trường hợp riêng', () => {
  assert.equal(F2L.length, 41);
  const seen = new Set();
  for (const f of F2L) {
    const cs = new Cube().apply(invertAlg(f.alg));
    // trạng thái trường hợp: chỉ tầng trên + khe FR bị xáo
    const bad = cs.st.filter((s) => s.p[1] !== 1 && s.c !== cs.centerColor(faceOf(s.n)));
    assert.ok(bad.every((s) => s.p[0] === 1 && s.p[2] === 1), `F2L #${f.n} phá phần khác`);
    const k = AUF.map((u) => { const d = cs.clone(); if (u) d.apply(u);
      return d.st.filter((s) => ['gow', 'go'].includes(d.pieceAt(s.p).map((q) => q.c).sort().join(''))).map((s) => `${s.p}|${s.n}|${s.c}`).sort().join(';'); }).sort()[0];
    assert.ok(!seen.has(k), `F2L #${f.n} trùng`); seen.add(k);
  }
});
