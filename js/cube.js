// ============================================================
//  Mô hình khối Rubik 3x3 + bộ giải theo phương pháp tầng-tầng
//  (Layer by Layer – phương pháp cho người mới bắt đầu)
// ============================================================
//  Hệ toạ độ: x → phải (R), y → lên (U), z → về phía người xem (F)
//  Mỗi ô màu (sticker) có vị trí p (toạ độ khối con, -1..1) và
//  pháp tuyến n (hướng mặt mà ô màu đang nhìn ra).
// ============================================================

export const COLORS = {
  w: '#f4f4f2', y: '#ffd31a', g: '#14a05a', b: '#1f5fd1', r: '#d62839', o: '#ff7a1a', x: '#8b919c',
};
export const COLOR_NAMES = {
  w: 'Trắng', y: 'Vàng', g: 'Xanh lá', b: 'Xanh dương', r: 'Đỏ', o: 'Cam', x: 'Chưa tô',
};
export { SIDES, RIGHT_OF, LEFT_OF, OPP };
export const FACES = ['U', 'L', 'F', 'R', 'B', 'D'];
export const FACE_DIR = {
  U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0],
};
export const FACE_VI = {
  U: 'Trên', D: 'Dưới', F: 'Trước', B: 'Sau', R: 'Phải', L: 'Trái',
};
// Bảng màu mặc định: cầm khối với tâm Vàng ở trên, tâm Xanh lá ở trước
export const DEFAULT_SCHEME = { U: 'y', D: 'w', F: 'g', B: 'b', R: 'o', L: 'r' };

const SIDES = ['F', 'R', 'B', 'L'];
const RIGHT_OF = { F: 'R', R: 'B', B: 'L', L: 'F' };
const LEFT_OF = { F: 'L', L: 'B', B: 'R', R: 'F' };
const OPP = { F: 'B', B: 'F', R: 'L', L: 'R', U: 'D', D: 'U' };

// ---------- tiện ích vector ----------
const eq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const key = (p) => p.join(',');

// quay vector q lần 90° (ngược chiều kim đồng hồ khi nhìn từ phía dương của trục)
function rotVec(v, axis, q) {
  q = ((q % 4) + 4) % 4;
  let [x, y, z] = v;
  for (let i = 0; i < q; i++) {
    if (axis === 0) [y, z] = [-z, y];
    else if (axis === 1) [x, z] = [z, -x];
    else [x, y] = [-y, x];
  }
  return [x, y, z];
}

// ---------- ký hiệu nước đi ----------
// Mỗi nước: trục quay, các lớp bị quay (toạ độ -1/0/1), chiều (dir = -1: theo chiều kim
// đồng hồ khi nhìn từ phía dương của trục).
export const MOVE_DEF = {
  U: { ax: 1, layers: [1], dir: -1 }, D: { ax: 1, layers: [-1], dir: 1 }, E: { ax: 1, layers: [0], dir: 1 },
  u: { ax: 1, layers: [1, 0], dir: -1 }, d: { ax: 1, layers: [-1, 0], dir: 1 }, y: { ax: 1, layers: [-1, 0, 1], dir: -1 },
  R: { ax: 0, layers: [1], dir: -1 }, L: { ax: 0, layers: [-1], dir: 1 }, M: { ax: 0, layers: [0], dir: 1 },
  r: { ax: 0, layers: [1, 0], dir: -1 }, l: { ax: 0, layers: [-1, 0], dir: 1 }, x: { ax: 0, layers: [-1, 0, 1], dir: -1 },
  F: { ax: 2, layers: [1], dir: -1 }, B: { ax: 2, layers: [-1], dir: 1 }, S: { ax: 2, layers: [0], dir: -1 },
  f: { ax: 2, layers: [1, 0], dir: -1 }, b: { ax: 2, layers: [-1, 0], dir: 1 }, z: { ax: 2, layers: [-1, 0, 1], dir: -1 },
};
export function parseMove(m) {
  let face = m[0], rest = m.slice(1);
  if (rest[0] === 'w' && 'URFDLB'.includes(face)) { face = face.toLowerCase(); rest = rest.slice(1); }
  if (!MOVE_DEF[face]) throw new Error('Nước đi không hợp lệ: ' + m);
  const turns = rest === '' ? 1 : rest === '2' || rest === "2'" ? 2 : (rest === "'" || rest === '’') ? 3 : NaN;
  if (Number.isNaN(turns)) throw new Error('Nước đi không hợp lệ: ' + m);
  return { face, turns };
}
export function moveStr(face, turns) {
  turns = ((turns % 4) + 4) % 4;
  return turns === 0 ? '' : turns === 1 ? face : turns === 2 ? face + '2' : face + "'";
}
export function tokenize(alg) {
  if (Array.isArray(alg)) return alg.slice();
  return alg.replace(/[’`]/g, "'").replace(/[()]/g, ' ').trim().split(/\s+/).filter(Boolean)
    .map((t) => { const { face, turns } = parseMove(t); return moveStr(face, turns); });
}
export function invertMove(m) {
  const { face, turns } = parseMove(m);
  return moveStr(face, 4 - turns);
}
export function invertAlg(alg) {
  return tokenize(alg).reverse().map(invertMove);
}
export function simplify(moves) {
  const out = [];
  for (const m of moves) {
    const { face, turns } = parseMove(m);
    const last = out[out.length - 1];
    if (last && last[0] === face) {
      const t = (parseMove(last).turns + turns) % 4;
      out.pop();
      if (t) out.push(moveStr(face, t));
    } else out.push(m);
  }
  return out;
}

// Chuyển công thức viết cho "mặt trước = F" sang khi cầm mặt `front` hướng về mình.
const REMAP = {
  F: { F: 'F', R: 'R', B: 'B', L: 'L' },
  R: { F: 'R', R: 'B', B: 'L', L: 'F' },
  B: { F: 'B', R: 'L', B: 'F', L: 'R' },
  L: { F: 'L', R: 'F', B: 'R', L: 'B' },
};
export function translate(alg, front) {
  return tokenize(alg).map((m) => (REMAP[front][m[0]] || m[0]) + m.slice(1));
}

// toạ độ ô thứ i (0..8, đọc theo hàng) của mặt `face` trên sơ đồ trải phẳng
export function facePos(face, i) {
  const r = Math.floor(i / 3), c = i % 3;
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'F': return [c - 1, 1 - r, 1];
    case 'B': return [1 - c, 1 - r, -1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'L': return [-1, 1 - r, c - 1];
  }
}

// ============================================================
export class Cube {
  constructor(scheme = DEFAULT_SCHEME) {
    this.st = [];
    for (const f of FACES) for (let i = 0; i < 9; i++) {
      this.st.push({ p: facePos(f, i), n: FACE_DIR[f].slice(), c: scheme[f] });
    }
  }
  clone() {
    const c = Object.create(Cube.prototype);
    c.st = this.st.map((s) => ({ p: s.p.slice(), n: s.n.slice(), c: s.c }));
    return c;
  }
  move(m) {
    const { face, turns } = parseMove(m);
    const { ax, layers, dir } = MOVE_DEF[face];
    const q = dir * turns;
    for (const s of this.st) {
      if (layers.includes(s.p[ax])) { s.p = rotVec(s.p, ax, q); s.n = rotVec(s.n, ax, q); }
    }
    return this;
  }
  apply(alg) { for (const m of tokenize(alg)) this.move(m); return this; }

  sticker(p, n) { return this.st.find((s) => eq(s.p, p) && eq(s.n, n)); }
  centerColor(f) { return this.sticker(FACE_DIR[f], FACE_DIR[f]).c; }
  pieceAt(p) { return this.st.filter((s) => eq(s.p, p)); }
  findPiece(colors) {
    const want = colors.slice().sort().join('');
    const groups = new Map();
    for (const s of this.st) {
      const k = key(s.p);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(s);
    }
    for (const g of groups.values()) {
      if (g.length === colors.length && g.map((s) => s.c).sort().join('') === want) return g;
    }
    return null;
  }
  getFacelets() {
    const out = {};
    for (const f of FACES) {
      out[f] = [];
      for (let i = 0; i < 9; i++) out[f].push(this.sticker(facePos(f, i), FACE_DIR[f]).c);
    }
    return out;
  }
  setFacelet(face, i, color) { this.sticker(facePos(face, i), FACE_DIR[face]).c = color; }
  setFacelets(obj) {
    for (const f of FACES) for (let i = 0; i < 9; i++) this.setFacelet(f, i, obj[f][i]);
    return this;
  }
  isSolved() {
    return FACES.every((f) => {
      const n = FACE_DIR[f], c = this.centerColor(f);
      return this.st.every((s) => !eq(s.n, n) || s.c === c);
    });
  }
}

export function randomScramble(len = 22) {
  const faces = ['U', 'D', 'F', 'B', 'R', 'L'];
  const out = [];
  let last = null, prev = null;
  while (out.length < len) {
    const f = faces[Math.floor(Math.random() * 6)];
    if (f === last) continue;
    if (prev && f === prev && OPP[f] === last) continue; // tránh kiểu R L R
    out.push(f + ['', "'", '2'][Math.floor(Math.random() * 3)]);
    prev = last; last = f;
  }
  return out;
}

// ============================================================
//  KIỂM TRA ĐẦU VÀO
// ============================================================
export function validate(cube) {
  const counts = {};
  for (const s of cube.st) counts[s.c] = (counts[s.c] || 0) + 1;
  if (counts.x) return `Còn ${counts.x} ô chưa tô màu.`;
  const centers = FACES.map((f) => cube.centerColor(f));
  if (new Set(centers).size !== 6) return 'Sáu ô tâm phải có 6 màu khác nhau.';
  for (const c of centers) {
    if (counts[c] !== 9) return `Màu ${COLOR_NAMES[c]} đang có ${counts[c] || 0} ô (cần đúng 9 ô).`;
  }
  // mỗi mảnh cạnh/góc phải tồn tại đúng một lần
  const C = (f) => cube.centerColor(f);
  const pairs = [['U', 'F'], ['U', 'R'], ['U', 'B'], ['U', 'L'], ['D', 'F'], ['D', 'R'], ['D', 'B'], ['D', 'L'], ['F', 'R'], ['F', 'L'], ['B', 'R'], ['B', 'L']];
  for (const [a, b] of pairs) {
    if (!cube.findPiece([C(a), C(b)])) return `Không tìm thấy mảnh cạnh ${COLOR_NAMES[C(a)]}–${COLOR_NAMES[C(b)]}. Hãy kiểm tra lại màu đã nhập.`;
  }
  const tri = [['U', 'F', 'R'], ['U', 'R', 'B'], ['U', 'B', 'L'], ['U', 'L', 'F'], ['D', 'F', 'R'], ['D', 'R', 'B'], ['D', 'B', 'L'], ['D', 'L', 'F']];
  for (const t of tri) {
    if (!cube.findPiece(t.map(C))) return `Không tìm thấy mảnh góc ${t.map((f) => COLOR_NAMES[C(f)]).join('–')}. Hãy kiểm tra lại màu đã nhập.`;
  }
  return null;
}

// ============================================================
//  CÔNG THỨC DÙNG TRONG PHƯƠNG PHÁP TẦNG-TẦNG
// ============================================================
export const ALGS = {
  crossFlip: "U' R' F R",
  cornerOut: "R U R'",
  sexy: "R U R' U'",
  midRight: "U R U' R' U' F' U F",
  midLeft: "U' L' U L U F U' F'",
  yellowCross: "F R U R' U' F'",
  sune: "R U R' U R U2 R'",
  aPerm: "R' F R' B2 R F' R' B2 R2",
  uPermA: "R U' R U R U R U' R' U' R2",
  uPermB: "R2 U R U R' U' R' U' R' U R'",
};

export const PHASES = [
  null,
  { id: 1, name: 'Dấu cộng mặt dưới', short: 'Cross' },
  { id: 2, name: 'Hoàn thành tầng 1', short: 'Góc tầng 1' },
  { id: 3, name: 'Hoàn thành tầng 2', short: 'Cạnh tầng 2' },
  { id: 4, name: 'Dấu cộng mặt trên', short: 'Dấu cộng vàng' },
  { id: 5, name: 'Hoàn thành mặt trên', short: 'Mặt vàng' },
  { id: 6, name: 'Đưa góc tầng 3 về chỗ', short: 'Hoán vị góc' },
  { id: 7, name: 'Đưa cạnh tầng 3 về chỗ', short: 'Hoán vị cạnh' },
];

export class SolveError extends Error {}

// ============================================================
//  BỘ GIẢI
// ============================================================
export function solve(input) {
  const c = input.clone();
  const steps = [];
  const C = (f) => c.centerColor(f);
  const Uc = C('U'), Dc = C('D');
  const cn = (col) => COLOR_NAMES[col];
  const D = FACE_DIR;
  const sideOf = (v) => SIDES.find((s) => D[s][0] === Math.sign(v[0]) && D[s][2] === Math.sign(v[2]) && (v[0] === 0 || v[2] === 0));
  const cornerFrame = (x, z) => SIDES.find((s) => { const v = add(D[s], D[RIGHT_OF[s]]); return v[0] === x && v[2] === z; });
  const hold = (X) => `Cầm khối với tâm ${cn(C(X))} hướng về phía bạn, tâm ${cn(Uc)} ở trên.`;
  const fail = (msg) => { throw new SolveError(msg); };
  const INVALID = 'Khối Rubik này không thể giải được – có thể đã nhập sai màu, hoặc khối từng bị tháo lắp sai (một cạnh bị lật / một góc bị xoắn / hai mảnh bị đổi chỗ).';

  let curPiece = null;
  function exec(phase, title, desc, moves, formula = null, front = null) {
    moves = simplify(moves);
    if (!moves.length) return;
    c.apply(moves);
    steps.push({ phase, title, desc, moves, formula, front, piece: curPiece });
  }
  const U_TURNS = [[], ['U'], ['U2'], ["U'"]];
  function alignU(pred) {
    for (const u of U_TURNS) { const s = c.clone().apply(u); if (pred(s)) return u; }
    return null;
  }
  const uText = (u) => (u[0] === 'U' ? 'theo chiều kim đồng hồ' : u[0] === "U'" ? 'ngược chiều kim đồng hồ' : 'nửa vòng');

  // ---------------- BƯỚC 1: DẤU CỘNG ----------------
  for (const S of SIDES) {
    const sc = C(S), sd = D[S];
    const target = [sd[0], -1, sd[2]];
    const name = `${cn(Dc)}–${cn(sc)}`;
    curPiece = [Dc, sc];
    const dSt = (cc) => cc.findPiece([Dc, sc]).find((s) => s.c === Dc);
    const solved = (cc) => { const d = dSt(cc); return eq(d.p, target) && d.n[1] === -1; };
    let g = 0;
    while (!solved(c)) {
      if (++g > 8) fail(INVALID);
      const p = dSt(c).p;
      if (p[1] === -1) {
        const X = sideOf([p[0], 0, p[2]]);
        exec(1, `Đưa cạnh ${name} lên tầng trên`,
          `Cạnh ${name} đang nằm sai chỗ ở mặt dưới (dưới tâm ${cn(C(X))}). Xoay mặt ${X} nửa vòng để đưa nó lên tầng trên, rồi lắp lại cho đúng.`,
          [X + '2'], X + '2', null);
      } else if (p[1] === 0) {
        let done = false;
        for (const A of [sideOf([p[0], 0, 0]), sideOf([0, 0, p[2]])]) {
          for (const m of [A, A + "'"]) {
            const s1 = c.clone().move(m);
            if (dSt(s1).p[1] !== 1) continue;
            for (const u of ['U', "U'", 'U2']) {
              const s2 = s1.clone().move(u).move(invertMove(m));
              if (dSt(s2).p[1] === 1) {
                exec(1, `Đưa cạnh ${name} từ tầng giữa lên tầng trên`,
                  `Cạnh ${name} đang kẹt ở tầng giữa. Xoay ${m} để đưa nó lên trên, xoay ${u} để dời nó ra chỗ khác, rồi xoay ${invertMove(m)} để trả lại phần dấu cộng vừa bị xáo.`,
                  [m, u, invertMove(m)], `${m} ${u} ${invertMove(m)}`, null);
                done = true; break;
              }
            }
            if (done) break;
          }
          if (done) break;
        }
        if (!done) fail(INVALID);
      } else {
        const u = alignU((s) => { const q = dSt(s).p; return q[0] === sd[0] && q[2] === sd[2]; });
        if (u === null) fail(INVALID);
        if (u.length) exec(1, `Xoay tầng trên để đưa cạnh ${name} lên trên tâm ${cn(sc)}`,
          `Xoay mặt U (${u[0]} – ${uText(u)}) cho đến khi cạnh ${name} nằm ngay phía trên tâm ${cn(sc)}.`, u, u[0], null);
        if (dSt(c).n[1] === 1) {
          exec(1, `Lắp cạnh ${name} xuống mặt dưới`,
            `Màu ${cn(Dc)} của cạnh đang hướng lên trên. ${hold(S)} Xoay mặt trước nửa vòng (F2) để đưa cạnh thẳng xuống dưới.`,
            translate('F2', S), 'F2', S);
        } else {
          exec(1, `Lật và lắp cạnh ${name}`,
            `Màu ${cn(Dc)} của cạnh đang hướng ra phía trước (bị ngược). ${hold(S)} Làm công thức U' R' F R để vừa lật vừa đưa cạnh xuống đúng chỗ.`,
            translate(ALGS.crossFlip, S), ALGS.crossFlip, S);
        }
      }
    }
  }

  // ---------------- BƯỚC 2: GÓC TẦNG 1 ----------------
  for (const S of SIDES) {
    const T = RIGHT_OF[S];
    const cols = [Dc, C(S), C(T)];
    const t = add(D[S], D[T]);
    const target = [t[0], -1, t[2]];
    const name = cols.map(cn).join('–');
    curPiece = cols;
    const dSt = (cc) => cc.findPiece(cols).find((s) => s.c === Dc);
    const solved = (cc) => { const d = dSt(cc); return eq(d.p, target) && d.n[1] === -1; };
    let g = 0;
    while (!solved(c)) {
      if (++g > 6) fail(INVALID);
      const p = dSt(c).p;
      if (p[1] === -1) {
        const fr = cornerFrame(p[0], p[2]);
        exec(2, `Đưa góc ${name} ra khỏi tầng dưới`,
          `Góc ${name} đang nằm sai chỗ (hoặc sai chiều) ở tầng dưới. ${hold(fr)} Góc đang ở vị trí dưới-phải-trước; làm R U R' để đẩy nó lên tầng trên.`,
          translate(ALGS.cornerOut, fr), ALGS.cornerOut, fr);
      } else if (p[1] === 1) {
        const u = alignU((s) => { const q = dSt(s).p; return q[0] === t[0] && q[2] === t[2]; });
        if (u === null) fail(INVALID);
        if (u.length) exec(2, `Xoay tầng trên để đưa góc ${name} lên trên vị trí của nó`,
          `Xoay mặt U (${u[0]}) để góc ${name} nằm ngay phía trên chỗ của nó – giữa tâm ${cn(C(S))} và tâm ${cn(C(T))}.`, u, u[0], null);
        const sexy = translate(ALGS.sexy, S);
        const sim = c.clone();
        let k = 0;
        while (!solved(sim)) { sim.apply(sexy); if (++k > 6) fail(INVALID); }
        const moves = [];
        for (let i = 0; i < k; i++) moves.push(...sexy);
        exec(2, `Lắp góc ${name}`,
          `${hold(S)} Góc đang ở trên-phải-trước. Lặp lại công thức R U R' U' ${k} lần cho đến khi góc vào đúng chỗ và màu ${cn(Dc)} quay xuống dưới.`,
          moves, k > 1 ? `(R U R' U') × ${k}` : ALGS.sexy, S);
      } else fail(INVALID);
    }
  }

  // ---------------- BƯỚC 3: CẠNH TẦNG 2 ----------------
  for (const S of SIDES) {
    const T = RIGHT_OF[S];
    const cols = [C(S), C(T)];
    const t = add(D[S], D[T]);
    const target = [t[0], 0, t[2]];
    const name = cols.map(cn).join('–');
    curPiece = cols;
    const sSt = (cc) => cc.findPiece(cols).find((s) => s.c === C(S));
    const solved = (cc) => { const s = sSt(cc); return eq(s.p, target) && eq(s.n, D[S]); };
    let g = 0;
    while (!solved(c)) {
      if (++g > 6) fail(INVALID);
      const p = sSt(c).p;
      if (p[1] === 0) {
        const fr = cornerFrame(p[0], p[2]);
        exec(3, `Đẩy cạnh ${name} ra khỏi tầng giữa`,
          `Cạnh ${name} đang nằm sai chỗ hoặc bị ngược ở tầng giữa. ${hold(fr)} Cạnh đang ở bên phải; làm công thức chèn phải để đẩy nó lên tầng trên.`,
          translate(ALGS.midRight, fr), ALGS.midRight, fr);
      } else if (p[1] === 1) {
        const piece = c.findPiece(cols);
        const side = piece.find((s) => s.n[1] === 0);
        const X = SIDES.find((f) => C(f) === side.c);
        const u = alignU((s) => {
          const pc = s.findPiece(cols).find((q) => q.n[1] === 0);
          return eq(pc.n, D[X]);
        });
        if (u === null) fail(INVALID);
        if (u.length) exec(3, `Xoay tầng trên để ghép cạnh ${name} với tâm ${cn(C(X))}`,
          `Xoay mặt U (${u[0]}) để màu ${cn(side.c)} của cạnh nằm ngay trên tâm ${cn(C(X))}, tạo thành hình chữ "T" ngược.`, u, u[0], null);
        const upCol = c.findPiece(cols).find((s) => s.n[1] === 1).c;
        if (upCol === C(RIGHT_OF[X])) {
          exec(3, `Chèn cạnh ${name} sang phải`,
            `${hold(X)} Màu phía trên của cạnh là ${cn(upCol)} – trùng tâm bên phải, nên chèn cạnh sang phải bằng công thức: U R U' R' U' F' U F.`,
            translate(ALGS.midRight, X), ALGS.midRight, X);
        } else {
          exec(3, `Chèn cạnh ${name} sang trái`,
            `${hold(X)} Màu phía trên của cạnh là ${cn(upCol)} – trùng tâm bên trái, nên chèn cạnh sang trái bằng công thức: U' L' U L U F U' F'.`,
            translate(ALGS.midLeft, X), ALGS.midLeft, X);
        }
      } else fail(INVALID);
    }
  }

  // ---------------- BƯỚC 4: DẤU CỘNG MẶT TRÊN ----------------
  curPiece = null;
  {
    let g = 0;
    for (;;) {
      const o = {};
      for (const X of SIDES) o[X] = c.sticker([D[X][0], 1, D[X][2]], [0, 1, 0]).c === Uc;
      const cnt = SIDES.filter((X) => o[X]).length;
      if (cnt === 4) break;
      if (++g > 5 || cnt % 2) fail(INVALID);
      let front, shape;
      if (cnt === 0) { front = 'F'; shape = `chỉ có chấm ${cn(Uc)} ở giữa`; }
      else if (o.L && o.R) { front = 'F'; shape = 'đường thẳng nằm ngang'; }
      else if (o.F && o.B) { front = 'R'; shape = 'đường thẳng nằm ngang'; }
      else { front = SIDES.find((X) => o[OPP[X]] && o[LEFT_OF[X]]); shape = 'chữ L (ở góc trái-sau)'; }
      exec(4, `Tạo dấu cộng ${cn(Uc)} – trường hợp ${cnt === 0 ? 'dấu chấm' : shape.startsWith('đường') ? 'đường thẳng' : 'chữ L'}`,
        `Mặt trên đang có ${shape}. ${hold(front)} Làm công thức F R U R' U' F'. ${cnt === 0 ? 'Sau đó mặt trên sẽ thành chữ L, làm tiếp.' : cnt === 2 && shape.startsWith('chữ') ? 'Sau đó sẽ thành đường thẳng, làm tiếp.' : 'Sau đó sẽ có dấu cộng.'}`,
        translate(ALGS.yellowCross, front), ALGS.yellowCross, front);
    }
  }

  // ---------------- BƯỚC 5: MẶT TRÊN ĐỦ MÀU ----------------
  {
    const cornerN = (X) => {
      const v = add(D[X], D[LEFT_OF[X]]);
      return c.pieceAt([v[0], 1, v[2]]).find((s) => s.c === Uc).n;
    };
    let g = 0;
    for (;;) {
      const ups = SIDES.filter((X) => cornerN(X)[1] === 1).length;
      if (ups === 4) break;
      if (++g > 8) fail(INVALID);
      let front, why;
      if (ups === 1) {
        front = SIDES.find((X) => cornerN(X)[1] === 1);
        why = `Có 1 góc ${cn(Uc)} hướng lên (hình "con cá"): đặt góc đó ở trên-trái-trước.`;
      } else if (ups === 0) {
        front = SIDES.find((X) => eq(cornerN(X), D[LEFT_OF[X]]));
        why = `Chưa có góc nào hướng màu ${cn(Uc)} lên: xoay sao cho góc trên-trái-trước có màu ${cn(Uc)} quay sang mặt trái.`;
      } else {
        front = SIDES.find((X) => eq(cornerN(X), D[X]));
        why = `Có 2 góc ${cn(Uc)} hướng lên: xoay sao cho góc trên-trái-trước có màu ${cn(Uc)} quay ra phía trước.`;
      }
      if (!front) fail(INVALID);
      exec(5, `Lật góc ${cn(Uc)} (${ups} góc đã đúng)`,
        `${why} ${hold(front)} Làm công thức "Sune": R U R' U R U2 R'. Lặp lại cho đến khi cả mặt trên là màu ${cn(Uc)}.`,
        translate(ALGS.sune, front), ALGS.sune, front);
    }
  }

  // ---------------- BƯỚC 6: HOÁN VỊ GÓC ----------------
  {
    const headlights = (cc, X) => {
      const a = add(D[X], D[LEFT_OF[X]]), b = add(D[X], D[RIGHT_OF[X]]);
      const s1 = cc.sticker([a[0], 1, a[2]], D[X]), s2 = cc.sticker([b[0], 1, b[2]], D[X]);
      return s1.c === s2.c;
    };
    let g = 0;
    while (!SIDES.every((X) => headlights(c, X))) {
      if (++g > 4) fail(INVALID);
      const X = SIDES.find((f) => headlights(c, f));
      const front = X ? OPP[X] : 'F';
      exec(6, X ? `Đổi chỗ 3 góc (cặp góc cùng màu ở phía sau)` : `Đổi chỗ góc (chưa có cặp góc cùng màu)`,
        X ? `Ở mặt ${cn(C(X))} có 2 góc trên cùng màu ("đôi mắt"). ${hold(front)} – đôi mắt nằm ở mặt sau. Làm công thức: R' F R' B2 R F' R' B2 R2.`
          : `Chưa có mặt nào có 2 góc trên cùng màu. ${hold(front)} Làm công thức R' F R' B2 R F' R' B2 R2 một lần, sau đó sẽ xuất hiện "đôi mắt".`,
        translate(ALGS.aPerm, front), ALGS.aPerm, front);
    }
    const ok = (s) => SIDES.every((X) => {
      const b = add(D[X], D[RIGHT_OF[X]]);
      return s.sticker([b[0], 1, b[2]], D[X]).c === C(X);
    });
    const u = alignU(ok);
    if (u === null) fail(INVALID);
    if (u.length) exec(6, 'Xoay tầng trên để các góc khớp với tâm',
      `Các góc đã đúng thứ tự với nhau. Xoay mặt U (${u[0]}) để mọi góc khớp màu với tâm bên cạnh.`, u, u[0], null);
  }

  // ---------------- BƯỚC 7: HOÁN VỊ CẠNH ----------------
  {
    const edgeOk = (cc, X) => cc.sticker([D[X][0], 1, D[X][2]], D[X]).c === C(X);
    let g = 0;
    while (!SIDES.every((X) => edgeOk(c, X))) {
      if (++g > 4) fail(INVALID);
      const X = SIDES.find((f) => edgeOk(c, f));
      const front = X ? OPP[X] : 'F';
      let alg = ALGS.uPermA, nm = 'Ua';
      if (X) {
        const sa = c.clone().apply(translate(ALGS.uPermA, front));
        if (!SIDES.every((f) => edgeOk(sa, f))) { alg = ALGS.uPermB; nm = 'Ub'; }
      }
      exec(7, X ? `Đổi chỗ 3 cạnh – công thức ${nm}` : 'Đổi chỗ cạnh (chưa có mặt nào hoàn chỉnh)',
        X ? `Mặt ${cn(C(X))} đã hoàn chỉnh – đặt nó ở phía sau. ${hold(front)} 3 cạnh còn lại cần xoay vòng ${nm === 'Ua' ? 'ngược' : 'theo'} chiều kim đồng hồ: làm công thức ${nm}: ${alg}.`
          : `Chưa có mặt nào hoàn chỉnh. ${hold(front)} Làm công thức Ua một lần: ${alg}, sau đó sẽ có một mặt hoàn chỉnh.`,
        translate(alg, front), alg, front);
    }
  }

  if (!c.isSolved()) fail(INVALID);
  const PIC = [null, 'iso-bottom', 'iso-bottom', 'iso-top', 'oll', 'oll', 'pll', 'pll'];
  steps.forEach((st) => { st.pic = PIC[st.phase]; });
  return steps;
}
