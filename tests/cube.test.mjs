// Kiểm tra mô hình nước đi và bộ giải tầng-tầng.  Chạy: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Cube, solve, validate, randomScramble, invertAlg, SolveError } from '../js/cube.js';

const same = (a, b) => JSON.stringify(a.getFacelets()) === JSON.stringify(b.getFacelets());

test('nước đi cơ bản: (R U R\' U\') × 6 = không đổi, thuật toán nghịch đảo', () => {
  const c = new Cube();
  for (let i = 0; i < 6; i++) c.apply("R U R' U'");
  assert.ok(c.isSolved());
  const alg = "R U F' L2 D B' M x y' r2 S E'";
  assert.ok(new Cube().apply(alg).apply(invertAlg(alg)).isSolved());
});

test('ký hiệu mở rộng khớp định nghĩa', () => {
  assert.ok(same(new Cube().apply('r'), new Cube().apply("R M'")));
  assert.ok(same(new Cube().apply('Rw'), new Cube().apply('r')));
  assert.ok(same(new Cube().apply('x'), new Cube().apply("R M' L'")));
  assert.ok(same(new Cube().apply('y'), new Cube().apply("U E' D'")));
  assert.ok(same(new Cube().apply('z'), new Cube().apply("F S B'")));
  assert.equal(new Cube().apply('x').centerColor('U'), 'g'); // x: mặt trước lên trên
  assert.equal(new Cube().apply('y').centerColor('F'), 'o'); // y: mặt phải ra trước
});

test('tầng-tầng giải đúng 500 lần xáo trộn ngẫu nhiên', () => {
  for (let i = 0; i < 500; i++) {
    const c = new Cube().apply(randomScramble(25));
    assert.equal(validate(c), null);
    const steps = solve(c);
    const v = c.clone();
    steps.forEach((s) => v.apply(s.moves));
    assert.ok(v.isSolved());
    assert.ok(steps.every((s) => s.phase >= 1 && s.phase <= 7 && s.pic));
  }
});

test('phát hiện khối không giải được (lật cạnh, xoắn góc, đổi 2 cạnh)', () => {
  const flip = new Cube(); const f = flip.getFacelets(); [f.U[7], f.F[1]] = [f.F[1], f.U[7]]; flip.setFacelets(f);
  const twist = new Cube(); const t = twist.getFacelets(); [t.U[8], t.F[2], t.R[0]] = [t.F[2], t.R[0], t.U[8]]; twist.setFacelets(t);
  const swap = new Cube(); const s = swap.getFacelets(); [s.U[7], s.U[5]] = [s.U[5], s.U[7]]; [s.F[1], s.R[1]] = [s.R[1], s.F[1]]; swap.setFacelets(s);
  for (const c of [flip, twist, swap]) assert.throws(() => solve(c), SolveError);
});

test('validate báo lỗi khi thiếu màu / sai số lượng', () => {
  const c = new Cube(); c.setFacelet('U', 0, 'x');
  assert.match(validate(c), /chưa tô/);
  const d = new Cube(); d.setFacelet('U', 0, 'w');
  assert.match(validate(d), /cần đúng 9 ô/);
});
