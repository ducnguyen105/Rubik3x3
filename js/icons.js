// Bộ icon SVG nội tuyến (thay cho emoji/ký tự). Sprite <symbol id="i-…"> nằm ở đầu <body> trong index.html.
// Dùng: ic('play', 'solid') trả về chuỗi HTML để ghép vào template. 'solid' = icon đặc (nút điều khiển), mặc định là nét viền.
export const ic = (name, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
