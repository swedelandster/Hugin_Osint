'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
for (const f of ['Hugin.html', 'icon-192.png', 'icon-512.png']) {
  const src = path.join(root, f), dst = path.join(__dirname, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, dst);
}
console.log('desktop app files copied');
