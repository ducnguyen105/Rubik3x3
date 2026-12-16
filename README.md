# Giải Rubik 3x3 – chạy trên localhost (v2: thêm CFOP)

Ứng dụng web giải khối Rubik 3x3 theo **phương pháp tầng-tầng (Layer by Layer)** – phương pháp dễ học nhất cho người mới:
khối Rubik 3D có hoạt ảnh xoay từng nước, công thức chi tiết cho từng bước và hình minh hoạ trước/sau.
Chạy hoàn toàn offline (thư viện Three.js đã nằm sẵn trong thư mục `lib/`).

## Cách chạy

**Windows:** bấm đúp `start-windows.bat`
**macOS / Linux:** chạy `./start-mac-linux.sh`

Hoặc tự chạy trong terminal tại thư mục này:

```
node server.js            # mở http://localhost:5173
# hoặc, nếu không có Node.js:
python -m http.server 5173
```

Sau đó mở trình duyệt tới **http://localhost:5173**.
(Không mở trực tiếp file `index.html` bằng cách bấm đúp – trình duyệt sẽ chặn các module JavaScript.)

## Cách dùng

1. **Nhập khối của bạn** (tab ② Nhập màu): cầm khối với tâm Vàng ở trên, tâm Xanh lá phía trước,
   chọn màu và tô từng ô trên sơ đồ (hoặc bấm thẳng lên khối 3D). Hoặc bấm **Xáo trộn ngẫu nhiên** / nhập chuỗi xáo trộn.
2. Bấm **✨ Giải khối Rubik**.
3. Bấm ▶ để xem hoạt ảnh. Mặc định sẽ tự dừng sau mỗi bước nhỏ để bạn làm theo trên khối thật.
   Bấm vào một nước đi bất kỳ trong danh sách để nhảy tới đó.
4. Tab ③ **Cơ bản**: ký hiệu nước đi và toàn bộ công thức tầng-tầng, mỗi công thức có nút **Xem hoạt ảnh 3D** (nạp công thức lên khối, bấm **▶ Chạy** mới xoay).
5. Tab ④ **Nâng cao**: tổng quan tầng-tầng vs CFOP, ký hiệu nâng cao (r, M, x, y…), Cross, **41 F2L, 57 OLL, 21 PLL**
   (lọc riêng bộ "2 lần" / 4LLL), lộ trình học và mẹo. Nút **✓ Đã thuộc** lưu tiến độ trên trình duyệt.
6. Thanh công cụ **Giải bằng: Tầng-tầng / CFOP** – chọn CFOP để xem lời giải ghi rõ "F2L #…", "OLL …", "PLL …".
7. Tốc độ: kéo thanh trượt hoặc bấm nhanh 0.5× · 1× · 1.5× · 2× · 3× · 5×.

Phím tắt: `Space` chạy/dừng · `←` `→` từng nước · `U R F D L B` xoay mặt (giữ `Shift` = ngược chiều).

## 7 bước của phương pháp

| Bước | Mục tiêu | Công thức chính |
|---|---|---|
| 1 | Dấu cộng trắng ở mặt dưới | `F2`, `U' R' F R` |
| 2 | Góc trắng – xong tầng 1 | `R U R' U'` (lặp) |
| 3 | Cạnh tầng giữa | phải `U R U' R' U' F' U F` · trái `U' L' U L U F U' F'` |
| 4 | Dấu cộng vàng | `F R U R' U' F'` |
| 5 | Mặt vàng | `R U R' U R U2 R'` (Sune) |
| 6 | Hoán vị góc tầng 3 | `R' F R' B2 R F' R' B2 R2` |
| 7 | Hoán vị cạnh tầng 3 | `R U' R U R U R U' R' U' R2` / `R2 U R U R' U' R' U' R' U R'` |

## Cấu trúc

- `index.html`, `css/style.css` – giao diện
- `js/cube.js` – mô hình khối Rubik (mọi ký hiệu: mặt, 2 lớp, lớp giữa, xoay khối) + bộ giải tầng-tầng
- `js/cfop.js` – bộ giải CFOP
- `js/algs_f2l.js`, `js/algs_ll.js` – 41 F2L, 57 OLL, 21 PLL (đều đã được kiểm tra bằng máy)
- `js/adv.js` – tab Nâng cao
- `js/render2d.js` – hình minh hoạ SVG (khối nghiêng, mặt trên, biểu tượng nước đi)
- `js/app.js` – hoạt ảnh 3D (Three.js) và điều khiển
- `server.js` – máy chủ localhost không cần cài gói
