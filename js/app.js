import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  Cube, COLORS, COLOR_NAMES, FACES, FACE_DIR, FACE_VI, ALGS, PHASES, MOVE_DEF, solve, validate, randomScramble,
  tokenize, invertAlg, invertMove, parseMove, SolveError,
} from './cube.js';
import { solveCFOP, CFOP_PHASES } from './cfop.js';
import { isoSVG, topSVG, moveIconSVG, moveDesc, viewFor, NET_LAYOUT, permArrows } from './render2d.js';
import { renderAdvanced } from './adv.js';
import { ic } from './icons.js';

const $ = (s) => document.querySelector(s);
const METHOD = {
  lbl: { name: 'Tầng-tầng', phases: PHASES, colors: [null, '#f4f4f2', '#9fb3c8', '#5aa9ff', '#ffd31a', '#ffb02e', '#ff7a1a', '#3ccf8e'] },
  cfop: { name: 'CFOP', phases: CFOP_PHASES, colors: [null, '#f4f4f2', '#5aa9ff', '#ffd31a', '#3ccf8e'] },
};
const AXN = ['x', 'y', 'z'];

// ================= TRẠNG THÁI =================
let cube = new Cube();
let sol = null;          // { start, steps, flat, stepStart, before, after, phases, colors, method }
let pos = 0;
let playing = false;
let busy = null;
let speed = 1;
let paintColor = 'w';
let activeTab = 'solve';
let method = 'lbl';

// ================= 3D =================
const viewport = $('#viewport');
const canvasWrap = $('#canvasWrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.setAttribute('role', 'img');
renderer.domElement.setAttribute('aria-label', 'Khối Rubik 3D. Kéo chuột để xoay góc nhìn; dùng các nút bên dưới hoặc phím U R F D L B để xoay lớp.');
canvasWrap.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const HOME_TARGET = new THREE.Vector3(0, 0.45, 0);
const HOME_DIR = new THREE.Vector3(5.6, 4.1, 7.4).sub(HOME_TARGET).normalize(); // hướng nhìn mặc định
const HOME_CAM = new THREE.Vector3(5.6, 4.1, 7.4); // vị trí camera mặc định, được fitHome() cập nhật theo kích thước khung
camera.position.copy(HOME_CAM);
let userMoved = false; // người dùng đã tự xoay/phóng → không tự đặt lại camera khi đổi kích thước
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME_TARGET);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 6;
controls.maxDistance = 18;
controls.addEventListener('start', () => { userMoved = true; });

scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.6));
const dl = new THREE.DirectionalLight(0xffffff, 1.6);
dl.position.set(4, 8, 6);
scene.add(dl);
const dl2 = new THREE.DirectionalLight(0xbcd2ff, 0.6);
dl2.position.set(-6, -3, -5);
scene.add(dl2);

const root = new THREE.Group();
scene.add(root);
const bodyGeo = new RoundedBoxGeometry(0.97, 0.97, 0.97, 3, 0.09);
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0d0f13, roughness: 0.55, metalness: 0.1 });
function roundedSquare(size, r) {
  const s = size / 2, sh = new THREE.Shape();
  sh.moveTo(-s + r, -s); sh.lineTo(s - r, -s); sh.quadraticCurveTo(s, -s, s, -s + r);
  sh.lineTo(s, s - r); sh.quadraticCurveTo(s, s, s - r, s); sh.lineTo(-s + r, s);
  sh.quadraticCurveTo(-s, s, -s, s - r); sh.lineTo(-s, -s + r); sh.quadraticCurveTo(-s, -s, -s + r, -s);
  return new THREE.ShapeGeometry(sh, 6);
}
const stickerGeo = roundedSquare(0.84, 0.13);
const cubies = [];
const stickerMeshes = new Map();
const kk = (p, n) => p.join(',') + '|' + n.join(',');
for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
  if (!x && !y && !z) continue;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(new THREE.Mesh(bodyGeo, bodyMat));
  const home = [x, y, z];
  for (const f of Object.keys(FACE_DIR)) {
    const n = FACE_DIR[f];
    const a = n.findIndex((v) => v !== 0);
    if (home[a] !== n[a]) continue;
    const m = new THREE.Mesh(stickerGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.02 }));
    m.position.set(n[0] * 0.488, n[1] * 0.488, n[2] * 0.488);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n));
    m.userData = { p: home, n };
    g.add(m);
    stickerMeshes.set(kk(home, n), m);
  }
  root.add(g);
  cubies.push({ g, home });
}

const labels = [];
for (const f of Object.keys(FACE_DIR)) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(14,17,22,0.78)';
  ctx.beginPath(); ctx.roundRect(8, 20, 240, 88, 24); ctx.fill();
  ctx.fillStyle = '#ffcf3d'; ctx.font = 'bold 56px Segoe UI, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(f, 62, 66);
  ctx.fillStyle = '#e9edf3'; ctx.font = '40px Segoe UI, Arial'; ctx.fillText(FACE_VI[f], 166, 66);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  const n = FACE_DIR[f];
  sp.position.set(n[0] * 2.35, n[1] * 2.35, n[2] * 2.35);
  sp.scale.set(0.95, 0.475, 1);
  scene.add(sp);
  labels.push(sp);
}

function recolor() {
  for (const s of cube.st) stickerMeshes.get(kk(s.p, s.n)).material.color.set(COLORS[s.c]);
}
// Đặt khoảng cách camera để cả khối (kể cả nhãn mặt) nằm trọn trong khung ở mọi tỉ lệ khung hình.
function fitHome(w, h) {
  const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
  const need = Math.max(2.9 / tanHalf, 2.55 / (tanHalf * (w / h)));
  const dist = Math.min(controls.maxDistance - 0.5, Math.max(9, need));
  HOME_CAM.copy(HOME_TARGET).addScaledVector(HOME_DIR, dist);
  if (!userMoved) camera.position.copy(HOME_CAM);
}
let fitW = 0, fitH = 0;
function resize() {
  const w = canvasWrap.clientWidth, h = canvasWrap.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  // chỉ đặt lại khoảng cách khi khung đổi đáng kể, tránh khối "nhích" mỗi lần HUD đổi số dòng
  if (Math.abs(w - fitW) > 24 || Math.abs(h - fitH) > 24) { fitW = w; fitH = h; fitHome(w, h); }
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvasWrap);
resize();
(function loop() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
})();

// Người dùng bật "giảm chuyển động" trong hệ điều hành → xoay tức thì (vẫn đi từng nước một).
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function animateMove(m) {
  const run = new Promise((resolve) => {
    const { face, turns } = parseMove(m);
    const { ax, layers, dir } = MOVE_DEF[face];
    const angle = (dir * (turns === 3 ? -1 : turns) * Math.PI) / 2;
    const pivot = new THREE.Group();
    root.add(pivot);
    const layer = cubies.filter((c) => layers.includes(c.home[ax]));
    layer.forEach((c) => pivot.attach(c.g));
    const dur = reduceMotion.matches ? 1 : ((turns === 2 ? 520 : 360) * (layers.length === 3 ? 1.15 : 1)) / speed;
    const t0 = performance.now();
    function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      pivot.rotation[AXN[ax]] = angle * ease(t);
      if (t < 1) { requestAnimationFrame(step); return; }
      layer.forEach((c) => { root.attach(c.g); c.g.position.set(...c.home); c.g.rotation.set(0, 0, 0); });
      root.remove(pivot);
      cube.move(m);
      recolor();
      resolve();
    }
    requestAnimationFrame(step);
  });
  busy = run.then(() => { busy = null; });
  return run;
}

// ================= TIỆN ÍCH =================
let toastTimer;
function toast(msg, action) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('has-action', !!action);
  if (action) {
    const b = document.createElement('button');
    b.className = 'sm';
    b.textContent = action.label;
    b.onclick = () => { t.classList.remove('show'); action.fn(); };
    t.append(' ', b);
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), action ? 7000 : 2600); // có nút thì giữ lâu hơn để kịp bấm
}
const cn = (c) => COLOR_NAMES[c];
function setMsg(el, html, kind = '') { el.innerHTML = html; el.className = 'msg ' + kind; }
export function chip(m, gi, size = 34) {
  return `<span class="mv" ${gi != null ? `data-gi="${gi}" tabindex="0" role="button"` : ''} title="${moveDesc(m)}">${moveIconSVG(m, size)}<b>${m}</b></span>`;
}

// ================= HÌNH MINH HOẠ BƯỚC =================
function stepPics(step, before0, after) {
  const front = step.front || 'F';
  const pre = step.pre && step.pre.length ? step.pre : null;
  const before = pre ? before0.clone().apply(pre) : before0;
  let a, b;
  if (step.pic === 'iso-bottom' || step.pic === 'iso-top') {
    const v = viewFor(front, step.pic === 'iso-bottom');
    const hlf = (cc) => {
      if (!step.piece) return null;
      const sets = [step.piece.slice().sort().join('')];
      if (step.piece.length === 3) sets.push(step.piece.slice(1).sort().join('')); // F2L: góc + cạnh
      return (s) => sets.includes(cc.pieceAt(s.p).map((q) => q.c).sort().join(''));
    };
    a = isoSVG(before, { view: v, size: 92, highlight: hlf(before) });
    b = isoSVG(after, { view: v, size: 92, highlight: hlf(after) });
  } else if (step.pic === 'oll') {
    a = topSVG(before, { front, size: 84, ollMask: true });
    b = topSVG(after, { front, size: 84, ollMask: true });
  } else {
    a = topSVG(before, { front, size: 84, arrows: permArrows(before, step.core || step.moves) });
    b = topSVG(after, { front, size: 84 });
  }
  return `<div class="pair">${a}<span class="arrow">➜</span>${b}</div><div class="cap"><span>${pre ? 'Sau khi xoay ' + pre[0] : 'Trước'}</span><span>Sau</span></div>`;
}

function phaseGoal(m, ph, s) {
  const Uc = cn(s.centerColor('U')), Dc = cn(s.centerColor('D'));
  if (m === 'lbl') return [null,
    `Tạo dấu cộng màu ${Dc} ở mặt dưới; mỗi cạnh phải khớp màu với tâm bên cạnh.`,
    `Lắp 4 góc màu ${Dc} để hoàn thành trọn tầng thứ nhất.`,
    `Lắp 4 cạnh tầng giữa (các cạnh không chứa màu ${Uc}).`,
    `Tạo dấu cộng màu ${Uc} trên mặt trên (chưa cần khớp màu cạnh bên).`,
    `Lật các góc để cả mặt trên đều là màu ${Uc}.`,
    'Đưa 4 góc tầng trên về đúng vị trí.',
    'Đưa 4 cạnh tầng trên về đúng vị trí – hoàn thành khối Rubik!'][ph];
  if (m === 'cfop') return [null,
    `Dấu cộng màu ${Dc} ở mặt dưới, khớp màu tâm bên cạnh (giống bước 1 tầng-tầng).`,
    'Ghép từng góc với cạnh tương ứng thành "cặp" rồi lắp cả cặp vào khe – mỗi khe là 1 trong 41 trường hợp.',
    `Một công thức (1 trong 57 trường hợp) làm cả mặt trên thành màu ${Uc}.`,
    'Một công thức (1 trong 21 trường hợp) đưa mọi mảnh tầng trên về đúng chỗ.'][ph];
  return '';
}

// ================= LỜI GIẢI =================
function buildSolution(start, steps, meta) {
  const flat = [], stepStart = [], before = [], after = [];
  const s = start.clone();
  steps.forEach((st, i) => {
    stepStart.push(flat.length);
    before.push(s.clone());
    st.moves.forEach((m) => flat.push({ m, step: i }));
    s.apply(st.moves);
    after.push(s.clone());
  });
  return { start: start.clone(), steps, flat, stepStart, before, after, ...meta };
}

function renderSolution() {
  const wrap = $('#solutionWrap');
  $('#emptyState').classList.toggle('hidden', !!sol);
  if (!sol) { wrap.classList.add('hidden'); $('#phaseBar').innerHTML = ''; updatePlayer(); return; }
  wrap.classList.remove('hidden');
  const { steps, flat, phases, colors } = sol;
  const perPhase = {};
  steps.forEach((s) => { perPhase[s.phase] = (perPhase[s.phase] || 0) + s.moves.length; });
  const phasesUsed = Object.keys(perPhase).map(Number);
  $('#summary').innerHTML = `
    <div class="stats">
      <div class="stat"><b>${flat.length}</b><span>nước xoay</span></div>
      <div class="stat"><b>${steps.length}</b><span>bước nhỏ</span></div>
      <div class="stat"><b>${sol.label}</b><span>phương pháp</span></div>
    </div>
    <div class="phase-links">${phasesUsed.map((p) => `<button data-phase="${p}"><span class="dot" style="background:${colors[p]}"></span>${p}. ${phases[p].short} · ${perPhase[p]}</button>`).join('')}</div>`;
  let html = '', lastPhase = 0;
  steps.forEach((st, i) => {
    if (st.phase !== lastPhase) {
      if (lastPhase) html += '</details>';
      lastPhase = st.phase;
      html += `<details class="phase" id="phase-${st.phase}" data-phase="${st.phase}" ${st.phase === steps[0].phase ? 'open' : ''}>
        <summary><span class="pn" style="background:${colors[st.phase]}">Bước ${st.phase}</span><h3>${phases[st.phase].name}</h3><span class="pdone"></span><span class="cnt">${perPhase[st.phase]} nước</span></summary>
        ${sol.method !== 'demo' ? `<div class="phase-goal muted">${phaseGoal(sol.method, st.phase, sol.start)}</div>` : ''}`;
    }
    const g0 = sol.stepStart[i];
    const showAbs = st.formula && st.front && st.front !== 'F';
    html += `<div class="step" id="step-${i}" data-step="${i}">
      <div class="step-head"><span class="num">${i + 1}</span><h4>${st.title}</h4><button class="sm ghost" data-jump="${i}">${ic('play', 'solid')}Xem</button></div>
      <div class="step-body">
        <div class="pics">${stepPics(st, sol.before[i], sol.after[i])}</div>
        <div class="step-text">
          <p>${st.desc}</p>
          ${st.formula ? `<div class="formula"><div class="lbl">Công thức</div><div class="alg">${st.formula}</div>
            ${showAbs ? `<div class="front-tag">Nếu vẫn giữ Xanh lá phía trước (như hình 3D) thì là: <code>${st.moves.join(' ')}</code></div>` : ''}</div>` : ''}
          <div class="moves"><span class="lbl">Các nước xoay (đúng như hoạt ảnh 3D)</span>${st.moves.map((m, j) => chip(m, g0 + j)).join('')}</div>
        </div>
      </div></div>`;
  });
  html += '</details>';
  $('#steps').innerHTML = html;
  $('#phaseBar').innerHTML = phasesUsed.map((p) => `<span style="flex:${perPhase[p]};background:${colors[p]}" title="Bước ${p}: ${phases[p].name}"></span>`).join('');
  updatePlayer();
}

let lastStepShown = -1;
function updatePlayer(scroll = false) {
  const N = sol ? sol.flat.length : 0;
  const prog = $('#progress');
  prog.max = N; prog.value = pos;
  $('#progText').textContent = `${pos} / ${N}`;
  $('#playIcon').innerHTML = ic(playing ? 'pause' : 'play', 'solid');
  $('#playText').textContent = playing ? 'Dừng' : 'Chạy';
  const hudStep = $('#hudStep'), hudMove = $('#hudMove');
  if (!sol) {
    hudMove.innerHTML = '';
    hudMove.classList.remove('done');
    hudStep.innerHTML = cube.isSolved()
      ? 'Khối đang ở trạng thái <b>đã giải</b>.'
      : 'Đã có khối cần giải – chọn phương pháp rồi bấm <b>Giải</b>.';
    return;
  }
  if (pos >= N) {
    const solvedNow = cube.isSolved();
    hudStep.innerHTML = solvedNow
      ? `<span class="ph">Hoàn thành!</span> Khối Rubik đã được giải trong <b>${N}</b> nước.`
      : `<span class="ph">Đã làm xong công thức</span> (${N} nước).`;
    hudMove.classList.add('done');
    hudMove.innerHTML = solvedNow ? `<span class="big">${ic('check-circle')}Đã giải xong</span>` : `<span class="big">${ic('check-circle')}Xong công thức</span>`;
  } else {
    const cur = sol.flat[pos], st = sol.steps[cur.step];
    const k = pos - sol.stepStart[cur.step];
    hudStep.innerHTML = `<span class="ph">Bước ${st.phase} · ${sol.phases[st.phase].name}</span><br><b>${st.title}</b>${st.formula ? ` — <b>${st.formula}</b>` : ''} <span>(nước ${k + 1}/${st.moves.length})</span>`;
    hudMove.classList.remove('done');
    hudMove.innerHTML = `<span class="big">${cur.m}</span>${moveIconSVG(cur.m, 54)}<span class="desc">${moveDesc(cur.m)}</span>`;
  }
  document.querySelectorAll('.mv[data-gi]').forEach((el) => {
    const gi = +el.dataset.gi;
    el.classList.toggle('done', gi < pos);
    el.classList.toggle('next', gi === pos);
  });
  const curStep = pos < N ? sol.flat[pos].step : sol.steps.length;
  document.querySelectorAll('.step').forEach((el) => {
    const i = +el.dataset.step;
    el.classList.toggle('current', i === curStep);
    el.classList.toggle('finished', i < curStep);
  });
  const curPhase = pos < N ? sol.steps[curStep].phase : null;
  document.querySelectorAll('#steps details.phase').forEach((d) => {
    const p = +d.dataset.phase;
    d.classList.toggle('cur', p === curPhase);
    const stepsOf = sol.steps.map((s, i) => [s, i]).filter(([s]) => s.phase === p);
    const done = stepsOf.every(([, i]) => i < curStep);
    d.querySelector('.pdone').innerHTML = done ? ic('check') + 'xong' : '';
  });
  if (curStep !== lastStepShown) {
    const el = document.getElementById('step-' + curStep);
    if (el) {
      const d = el.closest('details');
      if (d && !d.open) d.open = true;
      if (scroll && activeTab === 'solve') el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
  lastStepShown = curStep;
}

async function waitIdle() { while (busy) await busy; }
async function stopPlaying() { playing = false; await waitIdle(); updatePlayer(); }
async function next() {
  if (!sol || pos >= sol.flat.length || busy) return false;
  await animateMove(sol.flat[pos].m);
  pos++;
  updatePlayer(true);
  return true;
}
async function prev() {
  if (!sol || pos <= 0 || busy) return;
  pos--;
  updatePlayer(true);
  await animateMove(invertMove(sol.flat[pos].m));
}
async function jumpTo(i) {
  await stopPlaying();
  if (!sol) return;
  pos = Math.max(0, Math.min(sol.flat.length, i));
  cube = sol.start.clone();
  for (let k = 0; k < pos; k++) cube.move(sol.flat[k].m);
  recolor();
  updatePlayer(true);
}
async function play(untilStepEnd = false) {
  if (!sol) { toast('Chưa có lời giải – bấm Giải trước.'); return; }
  if (playing) { await stopPlaying(); return; }
  if (pos >= sol.flat.length) await jumpTo(0);
  playing = true;
  updatePlayer();
  const startStep = sol.flat[pos].step;
  const pauseEach = $('#optPauseStep').checked;
  while (playing && pos < sol.flat.length) {
    await next();
    if (pos < sol.flat.length && sol.flat[pos].step !== startStep && (untilStepEnd || pauseEach)) { playing = false; break; }
    if (playing) await new Promise((r) => setTimeout(r, 70 / speed));
  }
  playing = false;
  updatePlayer();
}

function setSolution(steps, start, meta) {
  sol = buildSolution(start, steps, meta);
  pos = 0;
  lastStepShown = -1;
  renderSolution();
}
function clearSolution() { sol = null; pos = 0; renderSolution(); }

async function doSolve(fromInputTab = false) {
  await stopPlaying();
  const msgEl = fromInputTab ? $('#inputMsg') : $('#solveMsg');
  const err = validate(cube);
  if (err) { setMsg(msgEl, ic('warning') + err, 'err'); if (!fromInputTab) switchTab('solve'); return; }
  if (cube.isSolved()) { setMsg(msgEl, 'Khối đã ở trạng thái giải xong – hãy xáo trộn trước nhé.', 'ok'); switchTab(fromInputTab ? 'input' : 'solve'); return; }
  try {
    const steps = method === 'cfop' ? solveCFOP(cube) : solve(cube);
    const M = METHOD[method];
    setSolution(steps, cube, { method, label: M.name, phases: M.phases, colors: M.colors });
    setMsg($('#solveMsg'), `${ic('check')}Lời giải ${M.name}: <b>${sol.flat.length} nước</b>, ${M.phases.length - 1} giai đoạn. Bấm <b>Chạy</b> để xem hoạt ảnh.`, 'ok');
    setMsg($('#inputMsg'), '');
    switchTab('solve');
    $('#tab-solve').scrollTop = 0;
  } catch (e) {
    if (e instanceof SolveError) setMsg(msgEl, ic('warning') + e.message, 'err');
    else { console.error(e); setMsg(msgEl, ic('warning') + 'Lỗi không mong muốn: ' + e.message, 'err'); }
    switchTab(fromInputTab ? 'input' : 'solve');
  }
}

// Minh hoạ một công thức: dùng chung cho tab ③ và ④
export async function runDemo({ state, moves, title, desc, formula, pic = 'iso-top', front = 'F', piece = null, steps = null }) {
  await stopPlaying();
  cube = state.clone();
  recolor(); refreshEditor();
  setSolution(steps || [{ phase: 1, title, desc, moves: tokenize(moves), formula, front, pic, piece }], cube,
    { method: 'demo', label: 'Minh hoạ', phases: [null, { name: 'Minh hoạ công thức', short: 'Minh hoạ' }], colors: [null, '#8f7bff'] });
  setMsg($('#solveMsg'), 'Đã nạp công thức để minh hoạ. Bấm <b>Chạy</b> để xem khối xoay. Bấm <b>Xáo trộn</b> hoặc <b>Đặt lại</b> để quay lại.', 'ok');
  toast('Đã nạp: ' + title + ' – bấm Chạy để xem');
  if (window.innerWidth < 1100) viewport.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // Không tự chạy: dừng ở trạng thái ban đầu để người dùng nhìn khối trước, rồi tự bấm ▶ Chạy.
}

// ================= ĐIỀU KHIỂN =================
$('#btnPlay').onclick = () => play();
$('#btnNext').onclick = async () => { await stopPlaying(); next(); };
$('#btnPrev').onclick = async () => { await stopPlaying(); prev(); };
$('#btnStart').onclick = () => jumpTo(0);
$('#btnEnd').onclick = () => sol && jumpTo(sol.flat.length);
$('#btnPrevStep').onclick = () => {
  if (!sol) return;
  const cur = pos < sol.flat.length ? sol.flat[pos].step : sol.steps.length;
  const st = cur < sol.steps.length && pos > sol.stepStart[cur] ? cur : cur - 1;
  jumpTo(sol.stepStart[Math.max(0, st)] ?? 0);
};
$('#btnNextStep').onclick = async () => { if (playing) await stopPlaying(); play(true); };
$('#progress').oninput = (e) => jumpTo(+e.target.value);
function setSpeed(v) {
  speed = v;
  $('#speed').value = v;
  $('#speedVal').textContent = v + '×';
}
$('#speed').oninput = (e) => setSpeed(+e.target.value);
$('#optLabels').onchange = (e) => labels.forEach((l) => { l.visible = e.target.checked; });
$('#btnResetView').onclick = () => { userMoved = false; camera.position.copy(HOME_CAM); controls.target.copy(HOME_TARGET); };

$('#methodSeg').addEventListener('click', (e) => {
  const b = e.target.closest('[data-method]');
  if (!b || b.dataset.method === method) return;
  method = b.dataset.method;
  document.querySelectorAll('#methodSeg button').forEach((x) => x.classList.toggle('on', x === b));
  if (sol && sol.method !== 'demo' && sol.method !== method) {
    const start = sol.start;
    stopPlaying().then(() => { cube = start.clone(); recolor(); doSolve(false); });
  } else toast(`Đã chọn phương pháp ${METHOD[method].name}`);
});

$('#steps').addEventListener('click', (e) => {
  const j = e.target.closest('[data-jump]');
  if (j) { e.preventDefault(); const i = +j.dataset.jump; jumpTo(sol.stepStart[i]).then(() => play(true)); return; }
  const mv = e.target.closest('.mv[data-gi]');
  if (mv) jumpTo(+mv.dataset.gi);
});
$('#summary').addEventListener('click', (e) => {
  const b = e.target.closest('[data-phase]');
  if (!b) return;
  const p = +b.dataset.phase;
  const d = document.getElementById('phase-' + p);
  if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  jumpTo(sol.stepStart[sol.steps.findIndex((s) => s.phase === p)]);
});
$('#btnExpandAll').onclick = () => document.querySelectorAll('#steps details.phase').forEach((d) => { d.open = true; });
$('#btnCollapseAll').onclick = () => document.querySelectorAll('#steps details.phase').forEach((d) => { d.open = false; });

// xoay tay
$('#manualGrid').innerHTML = ['U', 'D', 'R', 'L', 'F', 'B'].map((f) => `<div class="mg-col" data-face="${f}">
  <span class="fh"><span class="dot"></span>${f} · ${FACE_VI[f]}</span>
  ${[f, f + "'", f + '2'].map((m) => `<button data-m="${m}" title="${moveDesc(m)}">${m}</button>`).join('')}</div>`).join('');
function refreshManualDots() {
  document.querySelectorAll('.mg-col').forEach((c) => { c.querySelector('.dot').style.background = COLORS[cube.centerColor(c.dataset.face)]; });
}
async function manualMove(m) {
  if (playing) await stopPlaying();
  if (busy) return;
  if (sol && pos < sol.flat.length && sol.flat[pos].m === m) { await next(); return; }
  if (sol) { clearSolution(); toast('Khối đã thay đổi – bấm "Giải" để tính lại lời giải.'); }
  await animateMove(m);
  refreshEditor();
  updatePlayer();
}
$('#manualGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) manualMove(b.dataset.m); });

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && e.target.tagName !== 'INPUT') { e.preventDefault(); undo(); return; }
  if (e.key === 'Enter' && e.target.matches?.('.mv[data-gi]')) { e.preventDefault(); e.target.click(); return; }
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === ' ') { e.preventDefault(); play(); }
  else if (k === 'ArrowRight') { e.preventDefault(); $('#btnNext').click(); }
  else if (k === 'ArrowLeft') { e.preventDefault(); $('#btnPrev').click(); }
  else if (/^[udrlfb]$/i.test(k)) manualMove(k.toUpperCase() + (e.shiftKey ? "'" : ''));
});

// ================= HOÀN TÁC (chỉ trong bộ nhớ, không ghi ra đĩa) =================
const undoStack = [];
const UNDO_LIMIT = 40;
function updateUndoBtn() { $('#btnUndo').disabled = !undoStack.length; }
function pushUndo() {
  undoStack.push({ cube: cube.clone(), scrambleOut: $('#scrambleOut').textContent, scrambleIn: $('#scrambleInput').value });
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  updateUndoBtn();
}
async function undo() {
  if (!undoStack.length) return;
  await stopPlaying();
  const s = undoStack.pop();
  clearSolution();
  cube = s.cube;
  $('#scrambleOut').textContent = s.scrambleOut;
  $('#scrambleInput').value = s.scrambleIn;
  afterCubeChange();
  updateUndoBtn();
  toast('Đã hoàn tác');
}
// Ghi đè khối: luôn lưu bản trước để Ctrl+Z; chỉ hiện toast "Hoàn tác" khi khối trước chưa ở trạng thái đã giải (tức là có thứ có thể mất).
function beforeOverwrite(msg) {
  const hadWork = !cube.isSolved();
  pushUndo();
  if (hadWork) toast(msg, { label: 'Hoàn tác', fn: undo });
}
$('#btnUndo').onclick = undo;

// trạng thái khối
function afterCubeChange() { recolor(); refreshEditor(); updatePlayer(); }
$('#btnScramble').onclick = async () => {
  await stopPlaying();
  beforeOverwrite('Đã xáo trộn khối');
  clearSolution();
  const sc = randomScramble(22);
  cube = new Cube().apply(sc);
  afterCubeChange();
  $('#scrambleOut').textContent = 'Xáo trộn: ' + sc.join(' ');
  $('#scrambleInput').value = sc.join(' ');
  setMsg($('#solveMsg'), 'Đã xáo trộn. Bấm <b>Giải</b> để xem lời giải.');
  switchTab('solve');
};
$('#btnReset').onclick = async () => {
  await stopPlaying();
  if (!cube.isSolved()) beforeOverwrite('Đã đưa khối về trạng thái đã giải');
  clearSolution();
  cube = new Cube();
  afterCubeChange();
  $('#scrambleOut').textContent = '';
  setMsg($('#solveMsg'), '');
};
$('#btnApplyScramble').onclick = async () => {
  await stopPlaying();
  let moves;
  try { moves = tokenize($('#scrambleInput').value); } catch (e) { setMsg($('#solveMsg'), ic('warning') + e.message + ' (dùng U D L R F B, M E S, x y z… kèm \' hoặc 2)', 'err'); return; }
  beforeOverwrite('Đã áp dụng chuỗi xáo trộn');
  clearSolution();
  cube = new Cube().apply(moves);
  afterCubeChange();
  $('#scrambleOut').textContent = 'Xáo trộn: ' + moves.join(' ');
  setMsg($('#solveMsg'), '');
};
$('#scrambleInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btnApplyScramble').click(); });
$('#btnSolve').onclick = () => doSolve(false);
$('#btnGoInput').onclick = () => switchTab('input');
$('#emptyState').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) $(b.dataset.act === 'scramble' ? '#btnScramble' : '#btnGoInput').click();
});

// Trên màn hẹp, mục "Tốc độ & tuỳ chọn" đóng sẵn để thanh điều khiển dính đáy gọn lại.
const narrowMq = window.matchMedia('(max-width: 1100px)');
$('#playerMore').open = !narrowMq.matches;
narrowMq.addEventListener('change', (e) => { $('#playerMore').open = !e.matches; });

// ================= TABS =================
let advRendered = false;
function switchTab(t) {
  activeTab = t;
  document.querySelectorAll('.tab').forEach((b) => { b.classList.toggle('active', b.dataset.tab === t); b.setAttribute('aria-selected', String(b.dataset.tab === t)); });
  document.querySelectorAll('.tab-body').forEach((b) => b.classList.toggle('active', b.id === 'tab-' + t));
  viewport.classList.toggle('painting', t === 'input');
  if (t === 'input') refreshEditor();
  if (t === 'adv' && !advRendered) { advRendered = true; renderAdvanced($('#tab-adv'), { runDemo, chip, getCube: () => cube }); }
}
document.querySelectorAll('.tab').forEach((b) => { b.onclick = () => switchTab(b.dataset.tab); });

// ================= NHẬP MÀU =================
const PAL = ['w', 'y', 'g', 'b', 'r', 'o'];
const CLETTER = { w: 'T', y: 'V', g: 'XL', b: 'XD', r: 'Đ', o: 'C' }; // chữ cái trên ô màu, giúp người khó phân biệt đỏ/cam, xanh lá/xanh dương
function renderPalette() {
  $('#palette').innerHTML = PAL.map((c) => `<div class="swatch-wrap"><button class="swatch ${c === paintColor ? 'active' : ''}" data-c="${c}" style="background:${COLORS[c]}" title="${cn(c)}" aria-label="Màu ${cn(c)}" aria-pressed="${c === paintColor}"></button>${cn(c)}</div>`).join('');
}
$('#optLetters').onchange = (e) => $('#netEditor').classList.toggle('letters', e.target.checked);
$('#palette').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { paintColor = b.dataset.c; renderPalette(); } });
function refreshEditor() {
  refreshManualDots();
  if (activeTab !== 'input') return;
  const fl = cube.getFacelets();
  let html = '';
  for (const f of FACES) {
    const [gx, gy] = NET_LAYOUT[f];
    html += `<div class="net-face" style="grid-column:${gx + 1};grid-row:${gy + 1}"><span class="flabel">${f} · ${FACE_VI[f]}</span>`;
    fl[f].forEach((c, i) => { html += `<button class="cell ${i === 4 ? 'center' : ''}" data-f="${f}" data-i="${i}" data-c="${c}" data-l="${CLETTER[c] || '?'}" style="background:${COLORS[c]}" title="${f}${i + 1}" aria-label="Mặt ${FACE_VI[f]}, ô ${i + 1}: ${i === 4 ? 'tâm ' : ''}${cn(c)}"></button>`; });
    html += '</div>';
  }
  $('#netEditor').innerHTML = html;
  const counts = {};
  cube.st.forEach((s) => { counts[s.c] = (counts[s.c] || 0) + 1; });
  $('#counts').innerHTML = PAL.map((c) => `<span class="${(counts[c] || 0) !== 9 ? 'bad' : ''}"><span class="dot" style="background:${COLORS[c]}"></span> ${cn(c)}: ${counts[c] || 0}/9</span>`).join('')
    + (counts.x ? `<span class="bad">Chưa tô: ${counts.x}</span>` : '');
}
function paintSticker(s) {
  if (busy) return;
  if (s.c !== paintColor) pushUndo();
  if (sol) clearSolution();
  s.c = paintColor;
  afterCubeChange();
  setMsg($('#inputMsg'), '');
}
$('#netEditor').addEventListener('click', (e) => {
  const b = e.target.closest('.cell');
  if (!b) return;
  const f = b.dataset.f, i = +b.dataset.i;
  if (cube.getFacelets()[f][i] !== paintColor) pushUndo();
  if (sol) clearSolution();
  cube.setFacelet(f, i, paintColor);
  afterCubeChange();
  setMsg($('#inputMsg'), '');
});
$('#btnClear').onclick = async () => {
  await stopPlaying();
  beforeOverwrite('Đã xoá màu (trừ ô tâm)');
  clearSolution();
  for (const s of cube.st) if (s.p.filter((v) => v !== 0).length !== 1) s.c = 'x';
  afterCubeChange();
};
$('#btnFillSolved').onclick = async () => {
  await stopPlaying();
  beforeOverwrite('Đã điền trạng thái đã giải');
  clearSolution();
  const sch = {}; FACES.forEach((f) => { sch[f] = cube.centerColor(f); });
  cube = new Cube(sch);
  afterCubeChange();
};
$('#btnCheckSolve').onclick = () => doSolve(true);

const ray = new THREE.Raycaster();
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (activeTab !== 'input' || !downAt || busy) return;
  if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = ray.intersectObjects([...stickerMeshes.values()], false)[0];
  if (!hit) return;
  const { p, n } = hit.object.userData;
  paintSticker(cube.sticker(p, n));
});

// ================= TAB ③ CƠ BẢN (tầng-tầng) =================
function renderNotation() {
  const cell = (m) => `<td><span class="nt-cell" title="${moveDesc(m)}">${moveIconSVG(m, 40)}<b>${m}</b></span></td>`;
  $('#notation').innerHTML = `<table class="ntbl">
    <caption class="sr-only">Ký hiệu nước đi: mỗi mặt có ba kiểu xoay</caption>
    <thead><tr><th scope="col">Mặt</th><th scope="col">Thuận chiều kim đồng hồ</th><th scope="col">Ngược chiều (dấu ')</th><th scope="col">Nửa vòng (số 2)</th></tr></thead>
    <tbody>${['R', 'L', 'U', 'D', 'F', 'B'].map((f) => `<tr><th scope="row">${f}<span>${FACE_VI[f]}</span></th>${cell(f)}${cell(f + "'")}${cell(f + '2')}</tr>`).join('')}</tbody>
  </table>`;
}
function harvestExamples() {
  const want = {
    dot: (s) => s.phase === 4 && s.title.includes('dấu chấm'),
    L: (s) => s.phase === 4 && s.title.includes('chữ L'),
    line: (s) => s.phase === 4 && s.title.includes('đường thẳng'),
    o0: (s) => s.phase === 5 && s.title.includes('(0 góc'),
    o1: (s) => s.phase === 5 && s.title.includes('(1 góc'),
    o2: (s) => s.phase === 5 && s.title.includes('(2 góc'),
    a: (s) => s.phase === 6 && s.title.includes('phía sau'),
    ua: (s) => s.phase === 7 && s.title.includes('Ua'),
    ub: (s) => s.phase === 7 && s.title.includes('Ub'),
  };
  const found = {};
  for (let n = 0; n < 400 && Object.keys(found).length < Object.keys(want).length; n++) {
    const c = new Cube().apply(randomScramble(25));
    const steps = solve(c);
    const s = c.clone();
    for (const st of steps) {
      for (const [k, f] of Object.entries(want)) if (!found[k] && f(st)) found[k] = { state: s.clone(), step: st };
      s.apply(st.moves);
    }
  }
  return found;
}
const GUIDE = [
  { phase: 1, intro: 'Mục tiêu: 4 cạnh trắng nằm ở mặt dưới tạo thành dấu cộng, và màu còn lại của mỗi cạnh trùng với tâm bên cạnh. Với mỗi cạnh: đưa nó lên tầng trên, xoay U cho nó nằm trên đúng tâm, rồi hạ xuống.',
    algs: [
      { name: 'Màu trắng của cạnh hướng lên', alg: 'F2', desc: 'Cạnh nằm ngay trên tâm cùng màu, màu trắng hướng lên trên: xoay mặt trước nửa vòng.', view: 'bottom' },
      { name: 'Màu trắng hướng ra phía trước (bị ngược)', alg: ALGS.crossFlip, desc: 'Cạnh nằm trên tâm cùng màu nhưng màu trắng hướng ra trước: công thức này lật cạnh lại và đưa xuống đúng chỗ.', view: 'bottom' },
    ] },
  { phase: 2, intro: 'Mục tiêu: lắp 4 góc trắng để tầng 1 hoàn chỉnh. Đưa góc lên tầng trên, xoay U cho góc nằm ngay phía trên chỗ của nó (trên-phải-trước), rồi lặp lại R U R\' U\' đến khi góc vào đúng (tối đa 5 lần).',
    algs: [
      { name: "Lắp góc: lặp R U R' U'", alg: ALGS.sexy, desc: 'Góc ở trên-phải-trước. Lặp lại công thức 1, 3 hoặc 5 lần tuỳ hướng của màu trắng.', view: 'bottom' },
      { name: 'Đẩy góc sai ra khỏi tầng dưới', alg: ALGS.cornerOut, desc: 'Nếu góc nằm sai ở tầng dưới (ở vị trí dưới-phải-trước), làm công thức này để đưa nó lên tầng trên.', view: 'bottom', setup: "R U R' U' R U R' U'" },
    ] },
  { phase: 3, intro: 'Mục tiêu: lắp 4 cạnh tầng giữa. Tìm một cạnh ở tầng trên không có màu vàng, xoay U để màu mặt bên của nó trùng tâm (thành hình chữ T ngược), rồi xem màu trên đỉnh trùng tâm bên phải hay bên trái.',
    algs: [
      { name: 'Chèn sang phải', alg: ALGS.midRight, desc: 'Màu trên đỉnh của cạnh trùng với tâm bên PHẢI.', view: 'top' },
      { name: 'Chèn sang trái', alg: ALGS.midLeft, desc: 'Màu trên đỉnh của cạnh trùng với tâm bên TRÁI. (Cũng dùng chèn phải để đẩy một cạnh nằm sai ra ngoài.)', view: 'top' },
    ] },
  { phase: 4, intro: 'Mục tiêu: dấu cộng vàng trên mặt trên. Chỉ quan tâm màu vàng (các màu khác tô xám trong hình). Có 3 trường hợp: dấu chấm → chữ L → đường thẳng → dấu cộng; mỗi lần đều dùng cùng một công thức.',
    algs: [
      { name: 'Đường thẳng (nằm ngang)', alg: ALGS.yellowCross, ex: 'line', desc: 'Đặt đường thẳng nằm ngang rồi làm công thức → ra dấu cộng.' },
      { name: 'Chữ L', alg: ALGS.yellowCross, ex: 'L', desc: 'Đặt chữ L ở góc trái-sau (như hình) rồi làm công thức → ra đường thẳng.' },
      { name: 'Dấu chấm', alg: ALGS.yellowCross, ex: 'dot', desc: 'Làm công thức với hướng bất kỳ → ra chữ L.' },
    ] },
  { phase: 5, intro: 'Mục tiêu: cả mặt trên màu vàng. Dùng công thức "Sune", đặt khối theo số góc đã có màu vàng hướng lên, lặp lại cho đến khi xong.',
    algs: [
      { name: '1 góc vàng hướng lên ("con cá")', alg: ALGS.sune, ex: 'o1', desc: 'Đặt góc vàng đó ở vị trí trên-trái-trước.' },
      { name: 'Không có góc vàng hướng lên', alg: ALGS.sune, ex: 'o0', desc: 'Xoay U để góc trên-trái-trước có màu vàng quay sang mặt TRÁI.' },
      { name: '2 góc vàng hướng lên', alg: ALGS.sune, ex: 'o2', desc: 'Xoay U để góc trên-trái-trước có màu vàng quay ra mặt TRƯỚC.' },
    ] },
  { phase: 6, intro: 'Mục tiêu: đưa 4 góc tầng trên về đúng chỗ. Tìm mặt có 2 góc trên cùng màu ("đôi mắt"), đặt mặt đó ở phía sau rồi làm công thức. Nếu chưa có đôi mắt, làm công thức 1 lần với hướng bất kỳ. Cuối cùng xoay U cho các góc khớp tâm.',
    algs: [{ name: 'Đổi chỗ 3 góc (A-perm)', alg: ALGS.aPerm, ex: 'a', desc: '"Đôi mắt" nằm ở mặt sau.' }] },
  { phase: 7, intro: 'Mục tiêu: đưa 4 cạnh tầng trên về chỗ. Đặt mặt đã hoàn chỉnh ở phía sau, rồi chọn Ua hoặc Ub tuỳ chiều cần xoay vòng 3 cạnh. Nếu chưa có mặt hoàn chỉnh, làm Ua 1 lần rồi làm lại.',
    algs: [
      { name: 'Ua – 3 cạnh xoay vòng ngược chiều kim đồng hồ', alg: ALGS.uPermA, ex: 'ua', desc: 'Mặt hoàn chỉnh ở phía sau.' },
      { name: 'Ub – 3 cạnh xoay vòng theo chiều kim đồng hồ', alg: ALGS.uPermB, ex: 'ub', desc: 'Mặt hoàn chỉnh ở phía sau.' },
    ] },
];
const demos = [];
function renderGuide() {
  const ex = harvestExamples();
  const colors = METHOD.lbl.colors;
  let html = '';
  GUIDE.forEach((g, gi) => {
    html += `<details class="phase" ${gi === 0 ? 'open' : ''}>
      <summary><span class="pn" style="background:${colors[g.phase]}">Bước ${g.phase}</span><h3>${PHASES[g.phase].name}</h3><span class="cnt">${g.algs.length} công thức</span></summary>
      <p class="phase-goal">${g.intro}</p>`;
    for (const a of g.algs) {
      let state, moves, front = 'F', pic, picType;
      if (a.ex && ex[a.ex]) {
        state = ex[a.ex].state; moves = ex[a.ex].step.moves; front = ex[a.ex].step.front || 'F';
        picType = g.phase <= 5 ? 'oll' : 'pll';
        pic = topSVG(state, { front, size: 96, ollMask: g.phase <= 5, arrows: g.phase >= 6 ? permArrows(state, moves) : null });
      } else {
        moves = tokenize(a.alg);
        state = new Cube().apply(a.setup ? a.setup : invertAlg(a.alg));
        picType = a.view === 'bottom' ? 'iso-bottom' : 'iso-top';
        pic = isoSVG(state, { view: viewFor('F', a.view === 'bottom'), size: 96 });
      }
      const id = demos.length;
      demos.push({ state, moves, title: a.name, desc: a.desc, formula: a.alg, front, pic: picType });
      const seq = tokenize(a.alg);
      html += `<div class="g-alg"><div class="gpic" role="img" aria-label="Hình khối trước khi làm: ${a.name}">${pic}</div><div>
        <h4>${a.name}</h4>
        <div class="formula"><div class="lbl">Công thức</div><div class="alg">${a.alg}</div></div>
        ${seq.length > 1 ? `<div class="moves"><div class="lbl">Các nước xoay</div>${seq.map((m) => chip(m)).join('')}</div>` : ''}
        <p>${a.desc}</p>
        <div class="cbtns"><button class="ghost" data-demo="${id}">${ic('play', 'solid')}Xem 3D</button></div></div></div>`;
    }
    html += '</details>';
  });
  $('#guidePhases').innerHTML = html;
}
$('#btnGuideExpand').onclick = () => document.querySelectorAll('#tab-guide details.phase').forEach((d) => { d.open = true; });
$('#btnGuideCollapse').onclick = () => document.querySelectorAll('#tab-guide details.phase').forEach((d) => { d.open = false; });
$('#guidePhases').addEventListener('click', (e) => {
  const b = e.target.closest('[data-demo]');
  if (b) runDemo(demos[+b.dataset.demo]);
});

// ================= KHỞI ĐỘNG =================
renderPalette();
renderNotation();
renderGuide();
recolor();
refreshEditor();
renderSolution();
window.__rubik = { get cube() { return cube; }, get sol() { return sol; }, get pos() { return pos; }, switchTab };
