#!/bin/sh
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then
  node server.js
else
  echo "Khong tim thay Node.js - dung Python..."
  (sleep 1; (open http://localhost:5173 || xdg-open http://localhost:5173) >/dev/null 2>&1) &
  python3 -m http.server 5173
fi
