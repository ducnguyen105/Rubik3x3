// Hình minh hoạ 2D (SVG): sơ đồ trải phẳng, hình khối isometric, biểu tượng nước đi
import { COLORS, FACE_DIR, facePos, parseMove, RIGHT_OF, MOVE_DEF } from './cube.js';

const NS = 'http://www.w3.org/2000/svg';

// ---------- Hình khối nhìn nghiêng (isometric) ----------
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const VIEWS = {
  top: [1, 1.15, 1.35],     // thấy U, F, R
  bottom: [1, -1.15, 1.35], // thấy D, F, R
  back: [-1, 1.15, -1.35],  // thấy U, B, L
};

export function isoSVG(cube, { view = 'top', size = 120, mask = null, highlight = null } = {}) {
  const v = norm(VIEWS[view] || view);
  const e1 = norm(cross([0, 1, 0], v));
  const e2 = norm(cross(v, e1));
  const proj = (p) => [dot(p, e1), -dot(p, e2)];
  const polys = [];
  for (const f of Object.keys(FACE_DIR)) {
    const n = FACE_DIR[f];
    if (dot(n, v) <= 0.01) continue;
    const ax = n.map((x) => (x ? 0 : 1));
    const t1 = ax[0] ? [1, 0, 0] : [0, 1, 0];
    const t2 = ax[2] ? [0, 0, 1] : [0, 1, 0];
    const corner = (c, a, b) => proj([c[0] + t1[0] * a + t2[0] * b, c[1] + t1[1] * a + t2[1] * b, c[2] + t1[2] * a + t2[2] * b]);
    // nền đen của mặt
    const fc = n.map((x) => x * 1.5);
    polys.push({ pts: [corner(fc, -1.5, -1.5), corner(fc, 1.5, -1.5), corner(fc, 1.5, 1.5), corner(fc, -1.5, 1.5)], fill: '#16181d', bg: true });
    for (let i = 0; i < 9; i++) {
      const p = facePos(f, i);
      const s = cube.sticker(p, n);
      const c = [p[0] + n[0] * 0.5, p[1] + n[1] * 0.5, p[2] + n[2] * 0.5];
      const h = 0.43;
      let col = s.c;
      if (mask && !mask(s)) col = 'x';
      const hl = highlight && highlight(s);
      polys.push({ pts: [corner(c, -h, -h), corner(c, h, -h), corner(c, h, h), corner(c, -h, h)], fill: col === 'x' ? '#3a3f48' : COLORS[col], hl });
    }
  }
  const all = polys.flatMap((p) => p.pts);
  const minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
  const pad = 0.15;
  const vb = `${(minX - pad).toFixed(3)} ${(minY - pad).toFixed(3)} ${(maxX - minX + 2 * pad).toFixed(3)} ${(maxY - minY + 2 * pad).toFixed(3)}`;
  let body = '';
  for (const p of polys) {
    const d = p.pts.map((q) => q.map((x) => x.toFixed(3)).join(',')).join(' ');
    body += `<polygon points="${d}" fill="${p.fill}" ${p.bg ? 'stroke="#16181d" stroke-width="0.12" stroke-linejoin="round"' : `stroke="${p.hl ? '#ff3df2' : 'none'}" stroke-width="${p.hl ? 0.14 : 0}"`}/>`;
  }
  return `<svg xmlns="${NS}" viewBox="${vb}" width="${size}" height="${size}" class="iso">${body}</svg>`;
}

// ---------- Sơ đồ trải phẳng ----------
export const NET_LAYOUT = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };
export function netSVG(cube, { cell = 12, gap = 1.5 } = {}) {
  const fs = cell * 3 + gap * 2;
  const W = fs * 4 + 6, H = fs * 3 + 4;
  const fl = cube.getFacelets();
  let body = '';
  for (const [f, [gx, gy]] of Object.entries(NET_LAYOUT)) {
    const ox = gx * (fs + 2), oy = gy * (fs + 2);
    body += `<rect x="${ox - 1}" y="${oy - 1}" width="${fs + 2}" height="${fs + 2}" rx="2" fill="#16181d"/>`;
    fl[f].forEach((c, i) => {
      const x = ox + (i % 3) * (cell + gap), y = oy + Math.floor(i / 3) * (cell + gap);
      body += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.5" fill="${COLORS[c]}"/>`;
    });
  }
  return `<svg xmlns="${NS}" viewBox="-1 -1 ${W} ${H}" width="${W}" height="${H}" class="net">${body}</svg>`;
}

// ---------- Biểu tượng nước đi (nhìn mặt trước, mũi tên chỉ hướng xoay) ----------
let iconSeq = 0;
export function moveIconSVG(m, size = 44) {
  const mid_ = 'mh' + (iconSeq++);
  const { face, turns } = parseMove(m);
  const { ax, layers, dir } = MOVE_DEF[face];
  const s = 30, c = s / 3;
  const q = dir * (turns === 3 ? -1 : 1); // hướng (với nước 2 lấy chiều thuận)
  const isRot = layers.length === 3;
  const hl = new Set();
  for (let i = 0; i < 9; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    if (ax === 0 && layers.includes(col - 1)) hl.add(i);
    if (ax === 1 && layers.includes(1 - row)) hl.add(i);
    if (ax === 2 && layers.includes(1)) hl.add(i);
  }
  let cells = '';
  for (let i = 0; i < 9; i++) {
    const x = (i % 3) * c, y = Math.floor(i / 3) * c;
    cells += `<rect x="${x + 0.8}" y="${y + 0.8}" width="${c - 1.6}" height="${c - 1.6}" rx="1.4" class="${hl.has(i) ? (isRot ? 'mi-rot' : 'mi-hl') : 'mi-cell'}"/>`;
  }
  const head = `marker-end="url(#${mid_})"`;
  const line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="mi-arrow" ${head}/>`;
  let arrow = '';
  if (ax === 0) {
    const cx = layers.reduce((a, l) => a + (l + 1) * c + c / 2, 0) / layers.length;
    arrow = q < 0 ? line(cx, s - 3, cx, 3) : line(cx, 3, cx, s - 3); // q<0 (như R): mặt trước đi lên
  } else if (ax === 1) {
    const cy = layers.reduce((a, l) => a + (1 - l) * c + c / 2, 0) / layers.length;
    arrow = q < 0 ? line(s - 3, cy, 3, cy) : line(3, cy, s - 3, cy); // q<0 (như U): đi sang trái
  } else {
    const r = 9.5, cx = s / 2, cy = s / 2;
    const a0 = -150 * Math.PI / 180, a1 = 120 * Math.PI / 180;
    const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
    const dash = layers.includes(1) ? '' : ' mi-dash';
    arrow = q < 0
      ? `<path d="M${p0[0]},${p0[1]} A${r},${r} 0 1 1 ${p1[0]},${p1[1]}" class="mi-arrow${dash}" fill="none" ${head}/>`
      : `<path d="M${p1[0]},${p1[1]} A${r},${r} 0 1 0 ${p0[0]},${p0[1]}" class="mi-arrow${dash}" fill="none" ${head}/>`;
  }
  const back = ax === 2 && !layers.includes(1) ? '<rect x="-2.5" y="-2.5" width="35" height="35" rx="3" class="mi-back"/>' : '';
  const frame = isRot ? '<rect x="-2.5" y="-2.5" width="35" height="35" rx="3" class="mi-frame"/>' : '';
  const badge = turns === 2 ? `<circle cx="${s - 1}" cy="1" r="5.2" class="mi-badge"/><text x="${s - 1}" y="3.3" class="mi-badge-t">2</text>` : '';
  return `<svg xmlns="${NS}" viewBox="-4 -4 ${s + 8} ${s + 8}" width="${size}" height="${size}" class="move-icon">
    <defs><marker id="${mid_}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="mi-head"/></marker></defs>
    ${back}${frame}${cells}${arrow}${badge}</svg>`;
}

const FACE_LONG = { U: 'mặt Trên', D: 'mặt Dưới', R: 'mặt Phải', L: 'mặt Trái', F: 'mặt Trước', B: 'mặt Sau' };
export function moveDesc(m) {
  const { face, turns } = parseMove(m);
  if (MOVE_DESC[m]) return MOVE_DESC[m];
  const suffix = turns === 2 ? ' nửa vòng (180°)' : turns === 3 ? ' ngược chiều kim đồng hồ' : ' theo chiều kim đồng hồ';
  if (FACE_LONG[face]) return `Xoay ${FACE_LONG[face]}${suffix}`;
  const lower = { r: ['R', 'mặt Phải + lớp giữa (xoay 2 lớp)'], l: ['L', 'mặt Trái + lớp giữa (xoay 2 lớp)'], u: ['U', 'mặt Trên + lớp giữa (xoay 2 lớp)'],
    d: ['D', 'mặt Dưới + lớp giữa (xoay 2 lớp)'], f: ['F', 'mặt Trước + lớp giữa (xoay 2 lớp)'], b: ['B', 'mặt Sau + lớp giữa (xoay 2 lớp)'] };
  if (lower[face]) return `${face}: ${lower[face][1]}, cùng chiều với ${lower[face][0]}${turns === 2 ? ', nửa vòng' : turns === 3 ? ', ngược chiều' : ''}`;
  const slice = { M: 'Lớp giữa dọc (giữa L và R), cùng chiều với L', E: 'Lớp giữa ngang (giữa U và D), cùng chiều với D', S: 'Lớp giữa (giữa F và B), cùng chiều với F' };
  if (slice[face]) return `${face}: ${slice[face]}${turns === 2 ? ' – nửa vòng' : turns === 3 ? ' – ngược chiều' : ''}`;
  const rot = { x: 'Lật CẢ KHỐI theo chiều của R (mặt trước lên trên)', y: 'Xoay CẢ KHỐI theo chiều của U (mặt phải ra trước)', z: 'Nghiêng CẢ KHỐI theo chiều của F (mặt trên sang phải)' };
  return `${face}: ${rot[face]}${turns === 2 ? ' – nửa vòng' : turns === 3 ? ' – ngược chiều' : ''}`;
}

// ---------- Sơ đồ mặt trên (nhìn từ trên xuống, mặt `front` ở cạnh dưới) ----------
export function topSVG(cube, { front = 'F', size = 104, ollMask = false, arrows = null } = {}) {
  const right = FACE_DIR[RIGHT_OF[front]], down = FACE_DIR[front];
  const uc = cube.centerColor('U');
  const fill = (c) => (ollMask && c !== uc ? '#3a3f48' : COLORS[c]);
  const P = (r, c) => [right[0] * (c - 1) + down[0] * (r - 1), 1, right[2] * (c - 1) + down[2] * (r - 1)];
  const neg = (v) => v.map((x) => -x);
  const C = 10, O = 7, SW = 4.2;
  let body = `<rect x="${O - 1.2}" y="${O - 1.2}" width="${3 * C + 2.4}" height="${3 * C + 2.4}" rx="2" fill="#16181d"/>`;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const s = cube.sticker(P(r, c), [0, 1, 0]);
    body += `<rect x="${O + c * C + 0.6}" y="${O + r * C + 0.6}" width="${C - 1.2}" height="${C - 1.2}" rx="1.4" fill="${fill(s.c)}"/>`;
  }
  for (let i = 0; i < 3; i++) {
    const f = cube.sticker(P(2, i), down), b = cube.sticker(P(0, i), neg(down));
    const l = cube.sticker(P(i, 0), neg(right)), rr = cube.sticker(P(i, 2), right);
    body += `<rect x="${O + i * C + 1}" y="${O + 3 * C + 1.6}" width="${C - 2}" height="${SW}" rx="1" fill="${fill(f.c)}"/>`;
    body += `<rect x="${O + i * C + 1}" y="${O - 1.6 - SW}" width="${C - 2}" height="${SW}" rx="1" fill="${fill(b.c)}"/>`;
    body += `<rect x="${O - 1.6 - SW}" y="${O + i * C + 1}" width="${SW}" height="${C - 2}" rx="1" fill="${fill(l.c)}"/>`;
    body += `<rect x="${O + 3 * C + 1.6}" y="${O + i * C + 1}" width="${SW}" height="${C - 2}" rx="1" fill="${fill(rr.c)}"/>`;
  }
  const W = O * 2 + 3 * C;
  if (arrows && arrows.length) {
    const cell = (p) => { const cc = p[0] * right[0] + p[2] * right[2] + 1, rr = p[0] * down[0] + p[2] * down[2] + 1; return [O + cc * C + C / 2, O + rr * C + C / 2]; };
    const aid = 'pa' + (iconSeq++);
    body += `<defs><marker id="${aid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#111"/></marker></defs>`;
    const keys = new Set(arrows.map(([a, b]) => a.join() + '>' + b.join()));
    const drawn = new Set();
    for (const [a, b] of arrows) {
      const k = a.join() + '>' + b.join(), rk = b.join() + '>' + a.join();
      if (drawn.has(rk)) continue;
      drawn.add(k);
      const both = keys.has(rk);
      let [x1, y1] = cell(a), [x2, y2] = cell(b);
      const L = Math.hypot(x2 - x1, y2 - y1), sh = 3.2;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      x1 += ux * sh; y1 += uy * sh; x2 -= ux * sh; y2 -= uy * sh;
      body += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111" stroke-width="1.5" stroke-linecap="round" marker-end="url(#${aid})" ${both ? `marker-start="url(#${aid})"` : ''}/>`;
    }
  }
  body += `<text x="${W / 2}" y="${W + 4.5}" class="top-lbl">mặt trước</text>`;
  return `<svg xmlns="${NS}" viewBox="0 0 ${W} ${W + 6}" width="${size}" height="${size * (W + 6) / W}" class="top">${body}</svg>`;
}

// hướng nhìn isometric sao cho mặt `front` ở phía trước-trái
export function viewFor(front = 'F', bottom = false) {
  const f = FACE_DIR[front], r = FACE_DIR[RIGHT_OF[front]];
  return [r[0] * 1 + f[0] * 1.35, bottom ? -1.15 : 1.15, r[2] * 1 + f[2] * 1.35];
}

// Mũi tên hoán vị: mảnh ở tầng trên đi từ đâu tới đâu khi làm `moves` trên `cube`
export function permArrows(cube, moves) {
  const a = cube.clone(), b = cube.clone().apply(moves);
  const out = [], seen = new Set();
  a.st.forEach((s, i) => {
    if (s.p[1] !== 1 || (s.p[0] === 0 && s.p[2] === 0)) return;
    const k = s.p.join();
    if (seen.has(k)) return;
    seen.add(k);
    const t = b.st[i].p;
    if (t[1] === 1 && t.join() !== k) out.push([s.p, t]);
  });
  return out;
}

export const MOVE_DESC = {
  R: 'Mặt Phải xoay theo chiều kim đồng hồ (nhìn từ bên phải) – cột phải đi LÊN',
  "R'": 'Mặt Phải xoay ngược chiều kim đồng hồ – cột phải đi XUỐNG',
  L: 'Mặt Trái xoay theo chiều kim đồng hồ (nhìn từ bên trái) – cột trái đi XUỐNG',
  "L'": 'Mặt Trái xoay ngược chiều kim đồng hồ – cột trái đi LÊN',
  U: 'Mặt Trên xoay theo chiều kim đồng hồ (nhìn từ trên) – hàng trên đi sang TRÁI',
  "U'": 'Mặt Trên xoay ngược chiều kim đồng hồ – hàng trên đi sang PHẢI',
  D: 'Mặt Dưới xoay theo chiều kim đồng hồ (nhìn từ dưới) – hàng dưới đi sang PHẢI',
  "D'": 'Mặt Dưới xoay ngược chiều kim đồng hồ – hàng dưới đi sang TRÁI',
  F: 'Mặt Trước xoay theo chiều kim đồng hồ (nhìn thẳng vào mặt trước)',
  "F'": 'Mặt Trước xoay ngược chiều kim đồng hồ',
  B: 'Mặt Sau xoay theo chiều kim đồng hồ (nhìn từ phía sau) – nhìn từ trước thì thấy ngược chiều',
  "B'": 'Mặt Sau xoay ngược chiều kim đồng hồ (nhìn từ phía sau)',
};
