# Đặc tả kỹ thuật – Giải Rubik 3x3 (v2)

Trạng thái tính đến 2026-12-16. Quy ước code và các lệnh xem trong `CLAUDE.md`.

## 1. Bối cảnh & lịch sử yêu cầu
| Phiên bản | Người dùng yêu cầu | Đã làm |
|---|---|---|
| v1 | "Làm localhost giải Rubik 3x3, có công thức chi tiết, hình minh hoạ, có chuyển động khi xoay" | Bộ giải tầng-tầng, khối 3D có hoạt ảnh, nhập màu, tab ký hiệu & công thức, server localhost |
| v1 → hỏi | "Sao không thấy F2L, OLL, PLL?" | Giải thích: app dùng tầng-tầng; bước 4–7 là bản đơn giản của OLL/PLL |
| v2 | "Giữ tab ③, thêm tab ④ kiến thức nâng cao đầy đủ CFOP + tầng-tầng; sửa UI dễ thao tác; thêm chọn nhanh tốc độ" | Tab ④ (41 F2L / 57 OLL / 21 PLL), giải bằng CFOP, toolbar mới, accordion, nút tốc độ nhanh, ký hiệu mở rộng |
| bàn giao | Tạo CLAUDE.md + docs/spec.md | Thêm bộ test chính thức (`npm test`), sửa lỗi tô màu góc F2L do test phát hiện |

## 2. Kiến trúc tổng thể
```
┌──────────────── index.html (importmap → lib/three) ────────────────┐
│  app.js  (entry)                                                    │
│   ├─ Three.js scene: 26 khối con + 54 sticker mesh, OrbitControls   │
│   ├─ Player: pos / play / next / prev / jumpTo, tốc độ, tự dừng     │
│   ├─ Tab ① Lời giải  ← buildSolution(steps) + stepPics()            │
│   ├─ Tab ② Nhập màu  (sơ đồ trải phẳng + bấm lên khối 3D)           │
│   ├─ Tab ③ Cơ bản    (GUIDE tầng-tầng + harvestExamples)            │
│   └─ Tab ④ Nâng cao → adv.js renderAdvanced(root, context)          │
│                                                                     │
│  cube.js   Cube model · parseMove/tokenize/translate · validate     │
│            · solve() (tầng-tầng)                                    │
│  cfop.js   solveCFOP() ── dùng ── algs_f2l.js, algs_ll.js           │
│  render2d.js  isoSVG · topSVG · permArrows · moveIconSVG · moveDesc │
└─────────────────────────────────────────────────────────────────────┘
server.js: phục vụ file tĩnh ở cổng 5173, tự mở trình duyệt.
```
Mọi việc tính toán (giải, kiểm tra, vẽ hình) đều chạy ở trình duyệt; server chỉ phục vụ file.

## 3. "Schema" dữ liệu
**Không có database.** Trạng thái nằm trong bộ nhớ trình duyệt, cộng thêm một khoá `localStorage`.

### 3.1 Cube (`js/cube.js`)
```ts
type Color = 'w'|'y'|'g'|'b'|'r'|'o'|'x';
type Vec = [number, number, number];          // mỗi thành phần ∈ {-1,0,1}
interface Sticker { p: Vec; n: Vec; c: Color } // p = vị trí khối con, n = hướng mặt nhìn ra
class Cube {
  st: Sticker[54];                             // thứ tự = danh tính vật lý (không sắp xếp lại)
  move(m), apply(alg), clone(), sticker(p,n), centerColor(face), pieceAt(p), findPiece(colors),
  getFacelets(): Record<Face, Color[9]>, setFacelet(face,i,c), setFacelets(obj), isSolved()
}
```
- Ô thứ `i` (0..8, đọc theo hàng) của mỗi mặt trên sơ đồ trải phẳng có toạ độ cho bởi `facePos(face,i)`. U nhìn từ trên (F ở cạnh dưới); D nhìn từ dưới (F ở cạnh trên); F/R/B/L có U ở trên.
- `MOVE_DEF[face] = { ax, layers, dir }` định nghĩa mọi nước đi: `U D R L F B`, `u d r l f b` (2 lớp), `M E S` (lớp giữa), `x y z` (cả khối). `dir = -1` nghĩa là theo chiều kim đồng hồ khi nhìn từ phía dương của trục.

### 3.2 Step – một bước nhỏ của lời giải (đầu ra của `solve` / `solveCFOP`)
```ts
interface Step {
  phase: number;          // LBL 1..7, CFOP 1..4, demo 1
  title: string;          // tiếng Việt
  desc: string;           // tiếng Việt, được phép chứa HTML (<b>)
  moves: string[];        // nước đi TUYỆT ĐỐI (giữ Xanh lá trước, Vàng trên) – dùng cho hoạt ảnh
  formula?: string|null;  // công thức theo hướng cầm `front`
  front?: 'F'|'R'|'B'|'L'|null;
  piece?: Color[]|null;   // màu của mảnh đang xử lý (để viền hồng trong hình)
  pic: 'iso-bottom'|'iso-top'|'oll'|'pll';
  pre?: string[];         // CFOP: AUF trước công thức (hình "trước" vẽ sau khi xoay pre)
  core?: string[];        // CFOP PLL: chỉ phần công thức (để tính mũi tên)
  f2l?: number; oll?: number; pll?: string; // mã trường hợp CFOP
}
```

### 3.3 Solution (trạng thái player trong `app.js`)
```ts
sol = { start: Cube, steps: Step[], flat: {m, step}[], stepStart: number[],
        before: Cube[], after: Cube[], method: 'lbl'|'cfop'|'demo', label, phases, colors }
pos: number  // số nước đã thực hiện; trạng thái hiển thị = start + flat[0..pos)
```

### 3.4 Bảng công thức
- `algs_f2l.js`: `F2L_GROUPS[5]`, `F2L[41] = { n, group, alg }`. Tất cả viết cho khe trước-phải, chỉ dùng R/U/F.
- `algs_ll.js`: `OLL{1..57}`, `OLL_GROUPS[14]`, `OCLL_NAMES`, `EO_2LOOK[3]`, `PLL{21 tên}`, `PLL_GROUPS[5]`, `PLL_2LOOK`.
- `cube.js` `ALGS`: 10 công thức của tầng-tầng.

### 3.5 localStorage
`rubik-learned-v1` = mảng JSON các id đã đánh dấu "Đã thuộc": `f2l-<n>`, `oll-<n>`, `pll-<tên>`, `eo-<i>`.

## 4. API nội bộ & luồng chính
Không có HTTP API. Các hàm chính:

| Module | Hàm | Mô tả |
|---|---|---|
| cube.js | `validate(cube) → string|null` | Kiểm tra số ô mỗi màu, 6 tâm khác nhau, đủ 12 cạnh + 8 góc |
| cube.js | `solve(cube) → Step[]` | Tầng-tầng; ném `SolveError` nếu khối lắp sai (lật cạnh / xoắn góc / tráo mảnh) |
| cfop.js | `solveCFOP(cube) → Step[]` | Gọi `solve()` để kiểm tra và lấy Cross; F2L chọn tham lam (khe + trường hợp + AUF ngắn nhất); OLL/PLL dò 57×4 và 21×4×4 |
| cube.js | `translate(alg, front)` | Đổi công thức viết cho F sang mặt trước khác (chỉ dùng cho URFDLB) |
| render2d.js | `isoSVG`, `topSVG`, `permArrows`, `moveIconSVG`, `moveDesc`, `viewFor` | Vẽ hình |
| app.js | `runDemo({state, moves|steps, …})` | Nạp lời giải "minh hoạ" và dừng ở trạng thái ban đầu, người dùng bấm ▶ Chạy mới xoay (dùng ở tab ③ ④) |
| adv.js | `renderAdvanced(root, {runDemo, chip, getCube})` | Dựng tab ④ |

**Luồng giải:** Xáo trộn / nhập màu / nhập chuỗi → `✨ Giải` → `validate` → `solve` hoặc `solveCFOP` → `buildSolution` (tính sẵn trạng thái trước/sau từng bước) → `renderSolution` (accordion theo giai đoạn) → player.
**Luồng phát:** `play()` lặp `next()` → `animateMove` (pivot Three.js, easing) → `cube.move` → `recolor` → `updatePlayer` (HUD, đánh dấu nước tiếp theo, tự mở giai đoạn, tự cuộn). Nếu bật "tự dừng" thì dừng khi sang bước nhỏ mới.
**Xoay tay:** nếu nước bấm trùng nước tiếp theo của lời giải thì coi như "tiến 1 nước"; nếu khác thì xoá lời giải.
**Đổi phương pháp** khi đang có lời giải: tự giải lại từ `sol.start`.
**Tab ④:** render khi mở lần đầu. Mỗi mục con (`overview, notation, lbl, cross, f2l, oll, pll, tips`) được dựng lại khi bấm hoặc đổi bộ lọc. Hình trường hợp = khối đã giải áp dụng công thức nghịch đảo.

## 5. Những phần đã chốt
- Hai phương pháp, **mặc định tầng-tầng**; CFOP chọn ở toolbar.
- Bố cục: toolbar (Xáo trộn · Nhập màu · Đặt lại · Giải bằng [Tầng-tầng|CFOP] · Giải) → khung 3D có HUD → player (7 nút có nhãn, thanh tiến độ tô màu theo giai đoạn, tốc độ trượt 0.25–5× + nút nhanh 0.5/1/1.5/2/3/5×, tự dừng sau mỗi bước) → bàn phím xoay tay. Bảng phải gồm 4 tab (nhãn chỉ có chữ, không đánh số): Lời giải · Nhập màu · Cơ bản · Nâng cao.
- Tab ③ giữ nguyên nội dung tầng-tầng (người dùng yêu cầu).
- Three.js vendored, chạy offline, không bước build.
- Cầm khối khi nhập màu: Vàng trên, Xanh lá trước.
- Công thức OLL/PLL lấy từ bộ phổ biến, được kiểm chứng bằng test. Công thức F2L do máy tìm (ngắn, ưu tiên R/U, phạt R2/F2), số thứ tự xếp theo nhóm vị trí và **không khớp cách đánh số của nguồn khác** (đã ghi rõ trong app).
- Số liệu đo được: tầng-tầng trung bình ~157 nước (~3 ms/lần giải). CFOP trung bình ~74 nước (Cross ~18, F2L ~30, OLL ~11, PLL ~15; ~45 ms/lần giải).

## 6. Phần còn dang dở / hạn chế đã biết
1. **Cross của CFOP dùng thuật toán tầng-tầng** (~18 nước, trong khi chuẩn CFOP là ≤ 8). Đây là chỗ lệch lớn nhất so với CFOP thực tế.
2. **Tên/số OLL–PLL chưa đối chiếu với nguồn ngoài:** test chỉ đảm bảo công thức đúng, không trùng, đúng nhóm hình, đúng kiểu hoán vị (vd. T đổi 2 góc kề + 2 cạnh đối). Việc "OLL 17 là hình nào", hay nhãn a/b của A, U, J, R, N và chữ cái a–d của G-perm, được viết theo hiểu biết chung và chưa kiểm tra với tài liệu chuẩn (speedsolving wiki / J Perm).
3. **Hình F2L dạng isometric** không thấy màu ở mặt B/L của mảnh nằm phía sau, nên một số trường hợp khó nhận dạng.
4. **Lúc tải trang**, tab ③ chạy `harvestExamples()` (tối đa 400 lần giải ngẫu nhiên) để lấy ví dụ minh hoạ. Hiện vẫn nhanh nhưng là chi phí thừa.
5. Chưa có linter/formatter. Còn vài import thừa (vd. `ALGS`, `Cube`, `isoSVG` không dùng ở một số file).
6. Giao diện điện thoại mới chỉ kiểm tra bằng ảnh chụp ở chiều rộng 420px; chưa thử cảm ứng thật. HUD che một phần nhãn "U Trên" của khối 3D.
7. Hỗ trợ truy cập (aria, điều hướng bàn phím trong các thẻ) còn sơ sài.
8. Bộ giải giả định 6 tâm khác màu, không giới hạn bảng màu. Tab ④ và test giả định bảng màu mặc định (y/w/g/b/o/r).

## 7. Bước tiếp theo (theo thứ tự ưu tiên)
1. **Cross tối ưu cho CFOP**: IDA* trên 4 cạnh cross (bảng heuristic giống `tools/gen_f2l.mjs`), mục tiêu ≤ 8 nước. Thêm test: độ dài cross trung bình < 8.
2. **Đối chiếu tên OLL/PLL/F2L với nguồn chuẩn** (người thật kiểm tra). Có thể thêm trường `altAlgs` cho F2L theo bộ công thức phổ biến, kèm cột "số theo speedsolving wiki".
3. **Hình F2L dạng nhìn từ trên** (giống `topSVG` nhưng thêm ô khe FR) hoặc thêm hình nhìn từ phía sau.
4. **Chế độ luyện tập**: hẹn giờ kiểu WCA (15 giây quan sát), đố nhận dạng OLL/PLL từ hình, lặp lại theo các trường hợp chưa "Đã thuộc".
5. Dọn code: bỏ import thừa, thêm ESLint + Prettier (vendored hoặc devDependency, không ảnh hưởng runtime), tách `app.js` (727 dòng) thành `scene.js` / `player.js` / `tabs/*.js`.
6. Tính sẵn ví dụ cho tab ③ (bỏ `harvestExamples` lúc tải trang).
7. Giao diện điện thoại: chuyển player thành thanh dính đáy màn hình, kiểm tra cảm ứng, sửa chỗ HUD che nhãn.
8. Tuỳ chọn mở rộng: cross màu bất kỳ (trung lập màu), xuất lời giải ra văn bản/in, nhập màu bằng camera.
