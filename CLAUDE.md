# CLAUDE.md – Giải Rubik 3x3 (localhost)

## Mục tiêu
Ứng dụng web **chạy offline trên localhost** giúp người dùng (chủ yếu là người mới) **giải và học giải Rubik 3x3**:
- Nhập trạng thái khối thật (tô màu trên sơ đồ trải phẳng hoặc bấm lên khối 3D), xáo trộn ngẫu nhiên, hoặc nhập chuỗi nước đi.
- Giải bằng **2 phương pháp**: **Tầng-tầng** (LBL, 7 bước, mặc định) và **CFOP** (Cross → F2L → OLL → PLL).
- Mỗi bước có lời giải thích, công thức, cách cầm khối, hình minh hoạ trước/sau và **hoạt ảnh 3D xoay từng lớp**.
- Thư viện kiến thức: tab ③ Cơ bản (tầng-tầng) và tab ④ Nâng cao (đủ **41 F2L, 57 OLL, 21 PLL**, ký hiệu nâng cao, lộ trình học).
- Toàn bộ giao diện và nội dung bằng **tiếng Việt**.

Chi tiết kiến trúc, cấu trúc dữ liệu, việc còn dở: xem `docs/spec.md`.

## Tech stack
- HTML + CSS + **JavaScript ES modules thuần**: không framework, không bundler, không bước build.
- **Three.js 0.187.0** đã **vendored** trong `lib/`: `three.module.js`, `three.core.js`, `addons/controls/OrbitControls.js`, `addons/geometries/RoundedBoxGeometry.js`. Nạp qua `<script type="importmap">` trong `index.html`.
- `server.js`: máy chủ tĩnh Node chỉ dùng module có sẵn (CommonJS, không cần thư viện).
- Test: `node:test` + `node:assert` có sẵn trong Node (không phụ thuộc gì).
- Không có database, không có backend API.

## Lệnh
```bash
# Không cần cài gì (không có dependency). Yêu cầu Node >= 18.
npm start            # = node server.js → http://localhost:5173 (đổi cổng: PORT=8080 npm start)
npm test             # chạy 3 bộ test trong tests/ (~20 giây)
npm run gen:f2l      # tìm lại 41 công thức F2L bằng máy → tools/f2l.json (chỉ cần khi đổi chiến lược tìm)

# Cách khác để chạy:
python -m http.server 5173          # nếu không có Node
./start-mac-linux.sh | start-windows.bat
```
- **Phải mở qua http://localhost**: mở thẳng file `index.html` (file://) thì trình duyệt sẽ chặn ES modules và importmap.
- Muốn kiểm tra giao diện thì dùng trình duyệt có WebGL (Playwright/Chrome headless với `--use-gl=swiftshader` vẫn chạy được). Trong trang có `window.__rubik` (các trường `cube`, `sol`, `pos`, `switchTab`) để kiểm tra từ console hoặc test.

## Cấu trúc thư mục
```
index.html            giao diện (4 tab, toolbar, player)
css/style.css         toàn bộ style (theme tối, biến CSS ở :root)
css/fonts.css         @font-face cho Be Vietnam Pro (chữ giao diện) và JetBrains Mono (công thức) – file woff2 ở lib/fonts/, giấy phép SIL OFL
js/package.json       { "type": "module" } – để Node chạy js/*.js dạng ESM mà không cảnh báo (server.js ở gốc vẫn là CommonJS)
js/cube.js            mô hình khối + ký hiệu nước đi + kiểm tra hợp lệ + bộ giải tầng-tầng
js/cfop.js            bộ giải CFOP (dùng bảng công thức)
js/algs_f2l.js        41 trường hợp F2L (máy tạo – xem tools/gen_f2l.mjs)
js/algs_ll.js         57 OLL, 21 PLL, nhóm, OLL/PLL "2 lần"
js/icons.js           ic('tên') → chuỗi <svg><use> lấy từ sprite <symbol id="i-…"> ở đầu <body> của index.html (KHÔNG dùng emoji làm icon điều khiển)
js/render2d.js        hình SVG: khối isometric, mặt trên (OLL/PLL + mũi tên), biểu tượng nước đi, mô tả nước đi
js/app.js             entry: Three.js, hoạt ảnh, player, tab ①②③, nhập màu
js/adv.js             tab ④ Nâng cao (render khi mở tab lần đầu)
tests/*.test.mjs      test mô hình, 2 bộ giải, bảng công thức
tools/gen_f2l.mjs     tìm công thức F2L (IDA* với bảng heuristic)
lib/                  Three.js vendored – KHÔNG sửa; lib/fonts/ là font vendored (kèm LICENSE-*.txt)
server.js, start-*.{bat,sh}, README.md, package.json
.claude/skills/       skill bên thứ ba cho Claude Code (impeccable – Apache 2.0; ui-ux-pro-max – MIT), mỗi skill kèm LICENSE; không thuộc ứng dụng
```

## Quy ước code
- ES modules, thụt lề 2 dấu cách, nháy đơn, có dấu chấm phẩy, ưu tiên arrow function và `const`.
- **Tên biến/hàm bằng tiếng Anh; chú thích và mọi chữ hiển thị cho người dùng bằng tiếng Việt có dấu.**
- Hệ toạ độ: `x` → phải (R), `y` → lên (U), `z` → về phía người xem (F). Toạ độ khối con thuộc {-1,0,1}.
- Mã màu: `w y g b r o` (trắng, vàng, xanh lá, xanh dương, đỏ, cam) và `x` (chưa tô). Bảng màu mặc định: U=y, D=w, F=g, B=b, R=o, L=r.
- Chuỗi nước đi: token cách nhau bởi dấu cách, dạng `R`, `R'`, `R2`; chấp nhận `Rw` (tự đổi thành `r`). Luôn đưa qua `tokenize()` để chuẩn hoá.
- HTML được dựng bằng template string rồi gán `innerHTML`. Sự kiện dùng **event delegation** với thuộc tính `data-*` (`data-play`, `data-jump`, `data-gi`, `data-learn`…).
- Mỗi SVG có `<marker>` phải dùng **id riêng** (đã có bộ đếm `iconSeq` trong render2d.js). Dùng chung id thì mũi tên sẽ mất khi SVG đầu tiên nằm trong tab đang ẩn.
- `app.js` truyền `runDemo`, `chip`, `getCube` cho `adv.js` qua tham số `context`. **Không import ngược từ adv.js vào app.js** (tránh vòng import).

## Ràng buộc quan trọng
1. **Chạy offline hoàn toàn**: không thêm CDN, font web hay request mạng. Nếu cần thư viện mới thì vendored vào `lib/` kèm license.
2. **Không bước build**: code phải chạy trực tiếp trên trình duyệt hiện đại (có importmap: Chrome/Edge ≥ 89, Firefox ≥ 108, Safari ≥ 16.4).
3. **Mọi công thức mới hoặc sửa phải qua `npm test`**: OLL/PLL phải giữ nguyên 2 tầng dưới và các tâm, không trùng trường hợp khác, đúng nhóm hình; F2L chỉ được tác động tầng trên và khe FR. Không đưa công thức "nhớ từ đâu đó" vào nếu chưa kiểm tra.
4. `translate(alg, front)` (cube.js) **chỉ hỗ trợ ký hiệu 6 mặt URFDLB**: nó đổi chữ cái theo mặt đang cầm phía trước. Công thức có `M/E/S`, chữ thường hoặc `x/y/z` thì không được đưa qua `translate`. OLL/PLL vì thế dùng AUF (xoay U) thay cho đổi mặt trước.
5. Công thức OLL/PLL phải **không làm khối bị xoay ròng** (có `x` thì phải có `x'` trả lại). Bộ giải và hình minh hoạ giả định tâm U/F/R về đúng chỗ sau công thức.
6. Hoạt ảnh: trạng thái logic (`cube.move`) chỉ cập nhật **sau khi** hoạt ảnh xong; xong thì đưa các khối con về vị trí gốc và tô lại màu (`recolor`). Không để khối con giữ phép quay tích luỹ (sẽ bị lệch do sai số số thực).
7. Danh tính sticker được giữ qua các nước đi (phần tử thứ i của `cube.st` luôn là cùng một ô màu vật lý). `permArrows()` dựa vào điều này nên không được sắp xếp lại `st`.
8. Bộ giải phải từ chối khối không giải được bằng `SolveError` với thông điệp tiếng Việt, không được treo (mọi vòng lặp đều có giới hạn `guard`).
9. **Nội dung** tab ③ (các công thức tầng-tầng và lời giải thích) giữ nguyên; **giao diện** của nó đã được người dùng yêu cầu đồng bộ với tab ①/④ (accordion `details.phase`, thẻ `.g-alg` + nhãn Công thức / Các nước xoay, nút `Xem 3D`). Tab ④ là phần nâng cao, phải dễ hiểu với cả người mới.
10. `localStorage` chỉ dùng cho tiến độ "Đã thuộc" (khoá `rubik-learned-v1`), luôn bọc `try/catch`.
11. Màu vàng (`--accent`) chỉ dành cho "việc cần làm tiếp" (nút Giải/Chạy, nước hiện tại, bước hiện tại); trạng thái đang chọn dùng `--accent2` (xanh). Cỡ chữ lấy từ thang `--fs-*` trong `:root`, không đặt số lẻ.
