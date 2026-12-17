// ============================================================
//  Tab ④ – Kiến thức nâng cao: tầng-tầng đầy đủ + CFOP (F2L 41, OLL 57, PLL 21)
// ============================================================
import { Cube, ALGS, invertAlg, tokenize, randomScramble } from './cube.js';
import { isoSVG, topSVG, moveIconSVG, moveDesc, viewFor, permArrows } from './render2d.js';
import { F2L, F2L_GROUPS } from './algs_f2l.js';
import { OLL, OLL_GROUPS, OCLL_NAMES, EO_2LOOK, PLL, PLL_GROUPS, PLL_2LOOK } from './algs_ll.js';
import { solveCFOP } from './cfop.js';
import { ic } from './icons.js';

const LS_KEY = 'rubik-learned-v1';
let learned = new Set();
try { learned = new Set(JSON.parse(localStorage.getItem(LS_KEY) || '[]')); } catch { /* bỏ qua */ }
const saveLearned = () => { try { localStorage.setItem(LS_KEY, JSON.stringify([...learned])); } catch { /* bỏ qua */ } };

let ctx = null;          // { runDemo, chip, getCube }
const cards = new Map(); // id → dữ liệu minh hoạ
const filters = { oll: 'all', pll: 'all', f2l: 'all' };

const caseState = (alg) => new Cube().apply(invertAlg(alg));
const icons = (alg, size = 26) => `<div class="icons">${tokenize(alg).map((m) => `<span title="${moveDesc(m)}">${moveIconSVG(m, size)}</span>`).join('')}</div>`;

function caseCard({ id, name, alg, pic, tags = [], demo }) {
  cards.set(id, { ...demo, alg, title: name });
  const on = learned.has(id);
  return `<div class="case ${on ? 'learned' : ''}" data-id="${id}">
    <div class="pic">${pic}</div>
    <div>
      <div class="cname">${name}${tags.map((t) => `<span class="tag ${t.alt ? 'alt' : ''}">${t.text}</span>`).join('')}</div>
      <div class="calg">${alg}</div>
      <div class="cbtns"><button class="ghost" data-play="${id}">${ic('play', 'solid')}Xem 3D</button><button class="lrn ${on ? 'on' : ''}" data-learn="${id}">${ic(on ? 'check-square' : 'square')}Đã thuộc</button></div>
    </div></div>`;
}
const progress = (prefix, total) => {
  const n = [...learned].filter((x) => x.startsWith(prefix)).length;
  return `<span class="prog" data-prog="${prefix}">Đã thuộc <b>${n}</b>/${total}</span>`;
};

// ---------------- các phần nội dung ----------------
function secOverview() {
  return `<div class="adv">
  <h2>Hai phương pháp phổ biến nhất</h2>
  <p>Gần như mọi người bắt đầu bằng <b>tầng-tầng</b> (Layer by Layer – LBL): giải lần lượt tầng dưới, tầng giữa, tầng trên với rất ít công thức. Khi đã giải được ổn định, bước tiếp theo là <b>CFOP</b> (còn gọi là phương pháp Fridrich) – phương pháp mà đa số người chơi tốc độ dùng.</p>
  <table>
    <tr><th></th><th>Tầng-tầng (LBL)</th><th>CFOP</th></tr>
    <tr><td>Các giai đoạn</td><td>7 bước: dấu cộng → góc tầng 1 → tầng 2 → dấu cộng vàng → mặt vàng → góc → cạnh</td><td>4 bước: Cross → F2L → OLL → PLL</td></tr>
    <tr><td>Số công thức</td><td>khoảng 8</td><td>4LLL: ~16 · đầy đủ: 41 F2L + 57 OLL + 21 PLL = 119</td></tr>
    <tr><td>Số nước (trong app này)</td><td>khoảng 150–160</td><td>khoảng 70–75 (người giỏi: 50–60)</td></tr>
    <tr><td>Phù hợp</td><td>Người mới, học trong 1–2 buổi</td><td>Muốn giải nhanh, chơi lâu dài</td></tr>
  </table>
  <h3>4 bước của CFOP</h3>
  <ol>
    <li><b>C – Cross</b>: dấu cộng ở mặt dưới (giống bước 1 tầng-tầng), nhưng làm thẳng ở mặt dưới và cố gắng trong ≤ 8 nước.</li>
    <li><b>F – F2L</b> (First 2 Layers): thay vì lắp góc rồi mới lắp cạnh tầng giữa, ta ghép <i>góc + cạnh</i> thành một cặp và lắp cả cặp vào "khe" cùng lúc. 4 khe = xong 2 tầng.</li>
    <li><b>O – OLL</b> (Orientation of the Last Layer): một công thức làm cả mặt trên cùng màu.</li>
    <li><b>P – PLL</b> (Permutation of the Last Layer): một công thức đưa mọi mảnh tầng trên về đúng chỗ.</li>
  </ol>
  <div class="callout">💡 Liên hệ với tầng-tầng: bước 4–5 trong tầng-tầng chính là phiên bản đơn giản của <b>OLL</b>, bước 6–7 là phiên bản đơn giản của <b>PLL</b> (A-perm, U-perm). Bạn đã biết sẵn 4 công thức CFOP mà không hề hay biết!</div>
  <div class="callout warm">👉 Muốn xem CFOP trên chính khối của bạn: chọn <b>Giải bằng: CFOP</b> ở thanh công cụ rồi bấm <b>✨ Giải</b>. Mỗi bước sẽ ghi rõ "F2L #…", "OLL …", "PLL …" để bạn tra lại ở tab này.</div>
  </div>`;
}

function secNotation() {
  const groups = [
    ['Xoay 2 lớp (chữ thường hoặc thêm "w")', ['r', 'l', 'u', 'd', 'f', 'b'], 'Ví dụ <code>r</code> = <code>Rw</code> = xoay mặt R cùng lớp giữa bên cạnh. Hay gặp trong OLL.'],
    ['Lớp giữa (slice)', ['M', 'E', 'S'], '<code>M</code> theo chiều L, <code>E</code> theo chiều D, <code>S</code> theo chiều F. Hay gặp trong PLL (H, Z, U-perm).'],
    ['Xoay cả khối', ['x', 'y', 'z'], 'Không đổi trạng thái khối, chỉ đổi cách cầm: <code>x</code> theo chiều R, <code>y</code> theo chiều U, <code>z</code> theo chiều F.'],
  ];
  let h = `<div class="adv"><h2>Ký hiệu nâng cao</h2><p>Ngoài 6 mặt U D L R F B (xem tab <b>Cơ bản</b>), công thức CFOP còn dùng thêm các ký hiệu dưới đây. Dấu <code>'</code> và số <code>2</code> có ý nghĩa giống hệt. Ô tím = xoay cả khối.</p>`;
  for (const [t, ms, note] of groups) {
    h += `<h3>${t}</h3><p>${note}</p><div class="notation-adv">${ms.map((m) => `<div class="note-item">${moveIconSVG(m, 46)}<b>${m}</b><span>${moveDesc(m)}</span></div>`).join('')}</div>`;
  }
  h += `<h3>Thử ngay</h3><p>Gõ ký hiệu bất kỳ (ví dụ <code>r U R' U' M</code> hoặc <code>x y2</code>) vào ô "chuỗi xáo trộn" ở tab <b>Lời giải</b> rồi bấm Áp dụng – hoặc bấm vào một thẻ công thức bên dưới để xem hoạt ảnh.</p>
  <div class="case-grid">${['r', 'M', 'x', 'y', 'd', 'S'].map((m) => caseCard({ id: 'nt-' + m, name: m, alg: m, pic: moveIconSVG(m, 80), demo: { state: new Cube(), moves: m, desc: moveDesc(m), pic: 'iso-top' } }).replace(/<button class="lrn[^]*?<\/button>/, '')).join('')}</div></div>`;
  return h;
}

function secLBL() {
  const rows = [
    ['1. Dấu cộng mặt dưới', 'Trực giác', "F2 · U' R' F R", 'Đưa từng cạnh trắng lên trên, xoay U cho trùng tâm, rồi hạ xuống.'],
    ['2. Góc tầng 1', 'R U R\' U\' (lặp)', "R U R' U' · R U R'", 'Đặt góc ở trên khe, lặp lại công thức này 1, 3 hoặc 5 lần.'],
    ['3. Cạnh tầng 2', 'Chèn trái/phải', "U R U' R' U' F' U F · U' L' U L U F U' F'", 'Tạo hình chữ T ngược, chèn về phía tâm cùng màu.'],
    ['4. Dấu cộng vàng', 'OLL đơn giản', "F R U R' U' F'", 'Chấm → chữ L → đường thẳng → dấu cộng.'],
    ['5. Mặt vàng', 'Sune', "R U R' U R U2 R'", 'Đặt góc theo quy tắc, lặp Sune.'],
    ['6. Hoán vị góc', 'A-perm', "R' F R' B2 R F' R' B2 R2", '"Đôi mắt" ở phía sau.'],
    ['7. Hoán vị cạnh', 'U-perm', "R U' R U R U R U' R' U' R2 · R2 U R U R' U' R' U' R' U R'", 'Mặt hoàn chỉnh ở phía sau.'],
  ];
  return `<div class="adv"><h2>Tầng-tầng – tóm tắt đầy đủ</h2>
  <p>Bảng tóm tắt toàn bộ phương pháp tầng-tầng. Giải thích chi tiết từng trường hợp kèm hình và hoạt ảnh có trong tab <b>Cơ bản</b>.</p>
  <table><tr><th>Bước</th><th>Kỹ thuật</th><th>Công thức</th><th>Ghi nhớ</th></tr>
  ${rows.map((r) => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join('')}</table>
  <h3>Mẹo để tầng-tầng nhanh hơn</h3>
  <ul>
    <li><b>Bước 4–5:</b> nếu thấy đúng hình chữ L hoặc đường thẳng thì làm ngay, không cần làm lại từ dấu chấm.</li>
    <li><b>Bước 5:</b> khi chỉ có 1 góc vàng hướng lên (hình con cá), thử nhìn kỹ – đó là trường hợp Sune hoặc Anti-Sune (OLL 26/27). Học thêm Anti-Sune <code>R U2 R' U' R U' R'</code> sẽ bớt được một lần lặp.</li>
    <li><b>Bước 2 + 3:</b> đây là chỗ tốn nhiều nước nhất. Khi đã quen, chuyển sang <b>F2L</b> (lắp góc + cạnh cùng lúc) – đó là bước tiến lớn nhất từ tầng-tầng lên CFOP.</li>
    <li>Giải dấu cộng ở <b>mặt dưới</b> ngay từ đầu (thay vì làm ở trên rồi lật xuống) để quen với cách làm của CFOP.</li>
  </ul></div>`;
}

function secCross() {
  return `<div class="adv"><h2>Cross – dấu cộng</h2>
  <p>Cross trong CFOP giống bước 1 tầng-tầng, nhưng người chơi giỏi luôn làm <b>ngay ở mặt dưới</b> (không lật khối) và lên kế hoạch toàn bộ trong 15 giây quan sát trước khi giải.</p>
  <h3>Nguyên tắc</h3>
  <ul>
    <li><b>Lập kế hoạch trước:</b> tìm 4 cạnh trắng, nghĩ xem cạnh nào đưa về trước. Mục tiêu: ≤ 8 nước cho cả dấu cộng.</li>
    <li><b>Đặt đúng tương đối:</b> các cạnh chỉ cần đúng <i>thứ tự</i> với nhau; có thể xoay D để khớp tâm sau.</li>
    <li><b>Cạnh ở tầng giữa:</b> xoay 1 nước (R, R', F…) là xuống thẳng mặt dưới – chú ý không phá cạnh đã đặt (có thể xoay D để tránh).</li>
    <li><b>Cạnh lật ngược ở mặt dưới:</b> dùng <code>F' D R'</code> hoặc tương tự để lật tại chỗ.</li>
    <li>Tập dần <b>"trung lập màu"</b> (color neutral): giải cross bằng nhiều màu khác nhau để luôn chọn được cross ngắn nhất.</li>
  </ul>
  <div class="callout">Ví dụ thực tế: bấm nút bên dưới để app xáo trộn ngẫu nhiên và chỉ minh hoạ phần Cross.</div>
  <button class="primary" data-cross-demo="1">${ic('play', 'solid')}Xem một ví dụ Cross</button></div>`;
}

function secF2L() {
  const total = F2L.length;
  let h = `<div class="adv"><h2>F2L – 41 trường hợp</h2>
  <p>F2L lắp từng cặp <b>góc trắng + cạnh tầng giữa</b> vào 1 trong 4 khe. Mọi trường hợp dưới đây đều viết cho <b>khe trước-phải</b>: cầm khối sao cho khe cần lắp ở trước-phải, xoay U để cặp vào đúng vị trí như hình, rồi làm công thức.</p>
  <div class="callout">🧠 Nên học F2L bằng <b>trực giác</b> trước: (1) <i>tách</i> góc và cạnh ra tầng trên, (2) <i>ghép</i> chúng thành cặp đứng cạnh nhau, (3) <i>chèn</i> cả cặp bằng <code>R U R'</code> hoặc <code>F' U' F</code>. 4 trường hợp đầu tiên chính là bước "chèn". Các trường hợp còn lại đều quy về 4 trường hợp này.</div>
  <p class="muted">Hình: chỉ cặp cần lắp được tô màu ở tầng trên (các mảnh khác tô xám). Số thứ tự trong app xếp theo nhóm vị trí; mỗi nguồn tài liệu đánh số F2L hơi khác nhau. Công thức được máy tìm ra (ngắn nhất, chỉ dùng R, U, F) và đã kiểm tra.</p>
  <div class="filters" data-filter="f2l"><button data-f="all" class="${filters.f2l === 'all' ? 'on' : ''}">Tất cả</button>${F2L_GROUPS.map((g) => `<button data-f="${g.id}" class="${filters.f2l === g.id ? 'on' : ''}">${g.name.replace('Cả hai ở tầng trên – ', '')}</button>`).join('')}${progress('f2l-', total)}</div>`;
  for (const g of F2L_GROUPS) {
    if (filters.f2l !== 'all' && filters.f2l !== g.id) continue;
    const list = F2L.filter((f) => f.group === g.id);
    h += `<div class="grp-title"><h3>${g.name}</h3><span>${list.length} trường hợp</span></div><div class="case-grid">`;
    for (const f of list) {
      const state = caseState(f.alg);
      const pairCols = ['gow', 'go'];
      const mask = (s) => s.p[1] !== 1 || (s.p[0] === 0 && s.p[2] === 0) || pairCols.includes(state.pieceAt(s.p).map((q) => q.c).sort().join(''));
      const hl = (s) => pairCols.includes(state.pieceAt(s.p).map((q) => q.c).sort().join(''));
      const pic = isoSVG(state, { view: viewFor('F'), size: 88, mask, highlight: hl });
      const tags = f.n <= 4 ? [{ text: 'cơ bản' }] : [];
      h += caseCard({ id: 'f2l-' + f.n, name: `F2L #${f.n}`, alg: f.alg, pic, tags,
        demo: { state, moves: f.alg, desc: `Trường hợp F2L #${f.n} – ${g.name.toLowerCase()}. Cặp Trắng–Xanh lá–Cam được lắp vào khe trước-phải.`, pic: 'iso-top', piece: ['w', 'g', 'o'] } });
    }
    h += '</div>';
  }
  return h + '</div>';
}

function secOLL() {
  const twoLook = new Set([21, 22, 23, 24, 25, 26, 27]);
  let h = `<div class="adv"><h2>OLL – 57 trường hợp</h2>
  <p>OLL làm cả mặt trên thành một màu bằng <b>một</b> công thức. Chỉ cần nhìn màu vàng (các màu khác tô xám trong hình); 4 thanh nhỏ quanh hình cho biết màu vàng của mảnh nào đang quay sang bên. Xoay U cho khớp với hình rồi làm công thức (mặt trước ở cạnh dưới của hình).</p>
  <div class="callout">🎯 <b>Gợi ý học:</b> học <b>OLL 2 lần</b> trước (10 công thức): 3 công thức tạo dấu cộng vàng ngay dưới đây, rồi 7 công thức OCLL (OLL 21–27) để lật góc. Sau đó học dần 47 trường hợp còn lại theo nhóm hình.</div>
  <div class="grp-title"><h3>OLL 2 lần – bước 1: tạo dấu cộng vàng</h3><span>3 công thức</span></div><div class="case-grid">`;
  EO_2LOOK.forEach((e, i) => {
    const state = caseState(e.alg);
    h += caseCard({ id: 'eo-' + i, name: e.name, alg: e.alg, pic: topSVG(state, { size: 88, ollMask: true }), tags: [{ text: '2 lần', alt: true }],
      demo: { state, moves: e.alg, desc: `OLL 2 lần, bước 1 – trường hợp ${e.name.toLowerCase()}.`, pic: 'oll' } });
  });
  h += `</div>
  <div class="filters" data-filter="oll"><button data-f="all" class="${filters.oll === 'all' ? 'on' : ''}">Tất cả 57</button><button data-f="2look" class="${filters.oll === '2look' ? 'on' : ''}">Chỉ OCLL (bước 2 của OLL 2 lần)</button>${progress('oll-', 57)}</div>`;
  for (const g of OLL_GROUPS) {
    if (filters.oll === '2look' && g.id !== 'ocll') continue;
    h += `<div class="grp-title"><h3>${g.name}</h3><span>${g.cases.length} trường hợp${g.note ? ' · ' + g.note : ''}</span></div><div class="case-grid">`;
    for (const n of g.cases) {
      const alg = OLL[n];
      const state = caseState(alg);
      const tags = [];
      if (OCLL_NAMES[n]) tags.push({ text: OCLL_NAMES[n] });
      if (twoLook.has(n)) tags.push({ text: '2 lần', alt: true });
      h += caseCard({ id: 'oll-' + n, name: `OLL ${n}`, alg, pic: topSVG(state, { size: 88, ollMask: true }), tags,
        demo: { state, moves: alg, desc: `OLL ${n} – nhóm ${g.name}.`, pic: 'oll' } });
    }
    h += '</div>';
  }
  return h + '</div>';
}

function secPLL() {
  let h = `<div class="adv"><h2>PLL – 21 trường hợp</h2>
  <p>Khi mặt trên đã một màu, PLL đưa các mảnh tầng trên về đúng chỗ. Mũi tên trong hình cho biết mảnh nào đi đâu (mũi tên 2 đầu = đổi chỗ cho nhau). Nhận dạng bằng cách nhìn các mặt bên: tìm <b>"đôi mắt"</b> (2 góc cùng màu trên một mặt) và các <b>dải 3 ô</b> cùng màu.</p>
  <div class="callout">🎯 <b>PLL 2 lần</b> (6 công thức): đổi góc trước bằng <b>A-perm</b> (có đôi mắt) hoặc <b>Y-perm</b> (không có), rồi đổi cạnh bằng <b>Ua, Ub, H, Z</b>. Cộng với OLL 2 lần là đủ bộ "4LLL" – 16 công thức.</div>
  <div class="filters" data-filter="pll"><button data-f="all" class="${filters.pll === 'all' ? 'on' : ''}">Tất cả 21</button><button data-f="2look" class="${filters.pll === '2look' ? 'on' : ''}">Chỉ PLL 2 lần</button>${progress('pll-', 21)}</div>`;
  for (const g of PLL_GROUPS) {
    const list = g.cases.filter((n) => filters.pll === 'all' || PLL_2LOOK.includes(n));
    if (!list.length) continue;
    h += `<div class="grp-title"><h3>${g.name}</h3><span>${g.note}</span></div><div class="case-grid">`;
    for (const n of list) {
      const alg = PLL[n];
      const state = caseState(alg);
      const tags = PLL_2LOOK.includes(n) ? [{ text: '2 lần', alt: true }] : [];
      h += caseCard({ id: 'pll-' + n, name: `${n}-perm`, alg, pic: topSVG(state, { size: 88, arrows: permArrows(state, alg) }), tags,
        demo: { state, moves: alg, desc: `${n}-perm – ${g.name.toLowerCase()}.`, pic: 'pll' } });
    }
    h += '</div>';
  }
  return h + '</div>';
}

function secTips() {
  return `<div class="adv"><h2>Lộ trình học</h2>
  <ol class="road">
    <li><b>Tầng-tầng thành thạo.</b> Giải được không cần nhìn hướng dẫn, dưới ~2 phút. (tab <b>Cơ bản</b>)</li>
    <li><b>Cross ở mặt dưới.</b> Bỏ thói quen làm dấu cộng ở trên rồi lật xuống.</li>
    <li><b>F2L trực giác.</b> Hiểu tách – ghép – chèn; tra 41 trường hợp khi bí. Đây là bước giúp giảm thời gian nhiều nhất.</li>
    <li><b>OLL 2 lần + PLL 2 lần (4LLL, 16 công thức).</b> Thay cho bước 4–7 của tầng-tầng.</li>
    <li><b>PLL đầy đủ (21).</b> Ít công thức, gặp ở mọi lần giải – nên học trước OLL đầy đủ.</li>
    <li><b>OLL đầy đủ (57).</b> Học dần theo nhóm hình; ưu tiên các trường hợp hay gặp.</li>
    <li><b>Nâng cao:</b> look-ahead, F2L nâng cao (dùng khe sau, dùng <code>d</code>/<code>y</code> ít hơn), trung lập màu.</li>
  </ol>
  <h2>Mẹo luyện tập</h2>
  <ul>
    <li><b>Finger tricks:</b> <code>R U R' U'</code> nên làm bằng cổ tay phải + ngón trỏ đẩy <code>U</code>, không đổi cách cầm. <code>U'</code> dùng ngón trỏ tay trái kéo.</li>
    <li><b>Look-ahead (nhìn trước):</b> trong lúc lắp cặp F2L hiện tại, mắt đã tìm cặp tiếp theo. Giải chậm mà không dừng nhanh hơn giải nhanh mà dừng lâu.</li>
    <li><b>Hạn chế xoay cả khối</b> (<code>y</code>, <code>x</code>) – mỗi lần xoay tốn thời gian và làm mất dấu các mảnh.</li>
    <li><b>Học công thức bằng cơ tay:</b> làm chậm 10 lần đúng, rồi tăng tốc. Dùng nút <b>Đã thuộc</b> trên mỗi thẻ để theo dõi tiến độ (được lưu trên trình duyệt của bạn).</li>
    <li><b>Quan sát 15 giây:</b> theo luật thi đấu WCA, bạn có 15 giây xem khối trước khi giải – tập dùng thời gian này để lên kế hoạch cho toàn bộ cross.</li>
    <li><b>Dùng app này:</b> chọn CFOP và giải khối của bạn để xem các trường hợp xuất hiện trong thực tế; đặt tốc độ 0.5× để quan sát kỹ từng nước.</li>
  </ul></div>`;
}

const SECTIONS = { overview: secOverview, notation: secNotation, lbl: secLBL, cross: secCross, f2l: secF2L, oll: secOLL, pll: secPLL, tips: secTips };
let current = 'overview';

function show(sec, root) {
  current = sec;
  root.querySelectorAll('#advNav button').forEach((b) => b.classList.toggle('on', b.dataset.sec === sec));
  root.querySelector('#advBody').innerHTML = SECTIONS[sec]();
}

export function renderAdvanced(root, context) {
  ctx = context;
  show('overview', root);
  root.querySelector('#advNav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sec]');
    if (!b) return;
    show(b.dataset.sec, root);
    root.scrollTop = 0;
  });
  root.querySelector('#advBody').addEventListener('click', (e) => {
    const play = e.target.closest('[data-play]');
    if (play) {
      const d = cards.get(play.dataset.play);
      ctx.runDemo({ state: d.state, moves: d.moves, title: d.title, desc: d.desc, formula: d.alg, pic: d.pic, front: 'F', piece: d.piece || null });
      return;
    }
    const lb = e.target.closest('[data-learn]');
    if (lb) {
      const id = lb.dataset.learn;
      if (learned.has(id)) learned.delete(id); else learned.add(id);
      saveLearned();
      const on = learned.has(id);
      lb.classList.toggle('on', on);
      lb.innerHTML = ic(on ? 'check-square' : 'square') + 'Đã thuộc';
      lb.closest('.case').classList.toggle('learned', on);
      root.querySelectorAll('[data-prog]').forEach((p) => {
        const pre = p.dataset.prog;
        p.querySelector('b').textContent = [...learned].filter((x) => x.startsWith(pre)).length;
      });
      return;
    }
    const fb = e.target.closest('.filters [data-f]');
    if (fb) {
      filters[fb.closest('.filters').dataset.filter] = fb.dataset.f;
      show(current, root);
      return;
    }
    if (e.target.closest('[data-cross-demo]')) {
      const c = new Cube().apply(randomScramble(22));
      const steps = solveCFOP(c).filter((s) => s.phase === 1);
      ctx.runDemo({ state: c, steps, title: 'Ví dụ Cross' });
    }
  });
}
