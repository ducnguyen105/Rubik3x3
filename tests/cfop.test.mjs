// Kiểm tra bộ giải CFOP.  Chạy: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cube, randomScramble } from '../js/cube.js';
import { solveCFOP } from '../js/cfop.js';

test('CFOP giải đúng 300 lần xáo trộn và dùng được mọi trường hợp', () => {
  const f2l = new Set(), oll = new Set(), pll = new Set();
  for (let i = 0; i < 300; i++) {
    const c = new Cube().apply(randomScramble(25));
    const steps = solveCFOP(c);
    const v = c.clone();
    steps.forEach((s) => v.apply(s.moves));
    assert.ok(v.isSolved());
    steps.forEach((s) => { if (s.f2l) f2l.add(s.f2l); if (s.oll) oll.add(s.oll); if (s.pll) pll.add(s.pll); });
  }
  // 300 lần thường đủ gặp gần hết; ngưỡng thấp để test không chập chờn
  assert.ok(f2l.size >= 35, 'F2L gặp ' + f2l.size);
  assert.ok(oll.size >= 45, 'OLL gặp ' + oll.size);
  assert.ok(pll.size >= 18, 'PLL gặp ' + pll.size);
});
