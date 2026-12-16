// 41 trường hợp F2L cho khe trước-phải (FR). Công thức được tìm bằng máy (ngắn & dễ bấm với R, U, F),
// đã kiểm tra: chỉ lắp cặp góc–cạnh vào khe, không làm hỏng dấu cộng và 3 khe còn lại.
export const F2L_GROUPS = [
 {
  "id": "topSide",
  "name": "Cả hai ở tầng trên – màu trắng của góc quay sang bên"
 },
 {
  "id": "whiteUp",
  "name": "Cả hai ở tầng trên – màu trắng của góc hướng lên"
 },
 {
  "id": "edgeSlot",
  "name": "Góc ở tầng trên, cạnh nằm trong khe"
 },
 {
  "id": "cornerSlot",
  "name": "Góc nằm trong khe, cạnh ở tầng trên"
 },
 {
  "id": "both",
  "name": "Cả góc và cạnh đều nằm trong khe"
 }
];
export const F2L = [
  { n: 1, group: 'topSide', alg: "R U R'" },
  { n: 2, group: 'topSide', alg: "F' U2 F" },
  { n: 3, group: 'topSide', alg: "R U' R'" },
  { n: 4, group: 'topSide', alg: "F' U' F" },
  { n: 5, group: 'topSide', alg: "F' U2 F U' R U R'" },
  { n: 6, group: 'topSide', alg: "R U' R' U R U R'" },
  { n: 7, group: 'topSide', alg: "R U' R' U' R U R'" },
  { n: 8, group: 'topSide', alg: "R U' R' U2 F' U' F" },
  { n: 9, group: 'topSide', alg: "F' U2 F U F' U2 F" },
  { n: 10, group: 'topSide', alg: "F' U' F U F' U2 F" },
  { n: 11, group: 'topSide', alg: "R U2 R' U' R U2 R'" },
  { n: 12, group: 'topSide', alg: "F' U F U2 R U R'" },
  { n: 13, group: 'topSide', alg: "R U R' U' R U2 R'" },
  { n: 14, group: 'topSide', alg: "F' U F U' F' U' F" },
  { n: 15, group: 'topSide', alg: "R U2 R' U F' U' F" },
  { n: 16, group: 'topSide', alg: "R U R' U2 F' U' F" },
  { n: 17, group: 'whiteUp', alg: "R U R' F' U' F" },
  { n: 18, group: 'whiteUp', alg: "F' U2 F2 R' F' R" },
  { n: 19, group: 'whiteUp', alg: "R2 U2 R' U' R U' R2" },
  { n: 20, group: 'whiteUp', alg: "R U2 R' U' R U R'" },
  { n: 21, group: 'whiteUp', alg: "R U R' U R U' R'" },
  { n: 22, group: 'whiteUp', alg: "R U2 R' U R U' R'" },
  { n: 23, group: 'whiteUp', alg: "F' U2 F U F' U' F" },
  { n: 24, group: 'whiteUp', alg: "R' F R F' U' F' U' F" },
  { n: 25, group: 'edgeSlot', alg: "F' U2 F R U R'" },
  { n: 26, group: 'edgeSlot', alg: "R U2 R' U R U R'" },
  { n: 27, group: 'edgeSlot', alg: "F' U F U R U R'" },
  { n: 28, group: 'edgeSlot', alg: "R U' R' U' R U2 R'" },
  { n: 29, group: 'edgeSlot', alg: "R U R' U' F' U F" },
  { n: 30, group: 'edgeSlot', alg: "F R' F' R U' R U R'" },
  { n: 31, group: 'cornerSlot', alg: "R U' R' F' U' F" },
  { n: 32, group: 'cornerSlot', alg: "R U2 R' F' U2 F" },
  { n: 33, group: 'cornerSlot', alg: "R U' R' U R U' R'" },
  { n: 34, group: 'cornerSlot', alg: "R U2 R' U2 R U R'" },
  { n: 35, group: 'cornerSlot', alg: "R' F R F' R U R'" },
  { n: 36, group: 'cornerSlot', alg: "R U R' U' F' U' F" },
  { n: 37, group: 'both', alg: "R2 U2 R' U' R U' R' U2 R'" },
  { n: 38, group: 'both', alg: "R F U R U' R' F' U' R'" },
  { n: 39, group: 'both', alg: "R U2 R U R' U R U2 R2" },
  { n: 40, group: 'both', alg: "R U F R U R' U' F' R'" },
  { n: 41, group: 'both', alg: "R2 U2 F R2 F' U2 R' U R'" },
];
