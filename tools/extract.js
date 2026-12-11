#!/usr/bin/env node
/* Hugin source extractor: splits Hugin.html losslessly into src/.
   Run after editing Hugin.html directly (npm run sync) to refresh src/.
   The reverse operation is build.js (npm run build). */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const html = fs.readFileSync(path.join(ROOT, 'Hugin.html'), 'utf8');

const STYLE_NAMES = {
  0: 'vendor/leaflet.css',
  1: 'styles/00-main.css',
  2: 'vendor/fonts.css',
  3: 'styles/02-hugin-skin.css',
  4: 'styles/03-od-wb-chart.css',
  5: 'styles/04-od-tools-compact.css',
  6: 'styles/05-od-skin-cyber.css',
  7: 'styles/06-od-eng-compact.css',
  8: 'styles/07-od-img-fix.css',
  9: 'styles/08-hugin-update-ui.css',
  10: 'styles/09-hugin-boot-visual.css',
  11: 'styles/10-hugin-boot-gradient-fix.css',
  12: 'styles/11-hugin-enc-ui.css',
  13: 'styles/12-deep-osint.css'
};
const SCRIPT_NAMES = {
  0: 'js/00-errorlog.js',
  1: 'vendor/chart.umd.js',
  2: 'vendor/cytoscape.min.js',
  3: 'vendor/layout-base.js',
  4: 'vendor/cose-base.js',
  5: 'vendor/fcose.js',
  6: 'vendor/leaflet.js',
  7: 'js/main',
  8: 'js/07-ext-v9231.js',
  9: 'js/08-tips-i18n.js',
  10: 'js/09-tip-i18n-data.js',
  11: 'js/10-warn-popup.js',
  12: 'js/11-od-tips.js',
  13: 'js/12-od-net.js',
  14: 'js/13-om-stats.js',
  15: 'js/14-om-modal.js',
  16: 'js/15-dashboard-compare.js',
  17: 'js/16-hugin-ui.js',
  18: 'js/17-entity-map.js',
  19: 'js/18-case-management.js',
  20: 'js/19-tooltip-clamp.js',
  21: 'js/20-enc-ui.js',
  22: 'js/21-sysdiag.js',
  23: 'js/22-dataset-search.js',
  24: 'js/main/33-engineHealth.js',
  25: 'js/main/37-presetHealthData.js',
  26: 'js/23-deep-osint.js'
};

function vendorName(body, idx) {
  const m = body.match(/root\["([^"]+)"\]\s*=\s*factory/) || body.match(/root\.(\w+)\s*=\s*factory/);
  const names = { layoutBase: 'vendor/layout-base.js', coseBase: 'vendor/cose-base.js', cytoscapeFcose: 'vendor/fcose.js' };
  if (m && names[m[1]]) return names[m[1]];
  return 'vendor/webpack-' + idx + '.js';
}

function findBlocks() {
  /* Sequential scan: a <style> or <script> literal inside another block's
     body (e.g. the PDF report's HTML template string) is NOT a real block. */
  const out = [];
  const counts = { style: 0, script: 0 };
  let pos = 0;
  for (;;) {
    const aS = html.indexOf('<style', pos);
    const aJ = html.indexOf('<script', pos);
    let a, tag;
    if (aS < 0 && aJ < 0) break;
    if (aS < 0 || (aJ >= 0 && aJ < aS)) { a = aJ; tag = 'script'; } else { a = aS; tag = 'style'; }
    const gt = html.indexOf('>', a);
    const b = html.indexOf('</' + tag + '>', gt);
    if (b < 0) throw new Error('unclosed ' + tag + ' at ' + a);
    out.push({ tag, idx: counts[tag], start: a, bodyStart: gt + 1, bodyEnd: b, end: b + tag.length + 3, open: html.slice(a, gt + 1), body: html.slice(gt + 1, b) });
    counts[tag]++;
    pos = b + tag.length + 3;
  }
  return out;
}

function splitMain(body) {
  const lines = body.split('\n');
  const parts = [];
  let cur = [], curName = 'boot';
  const boundary = /^        (?:function ([A-Za-z_$][\w$]*)|window\.([A-Za-z_$][\w$]*)\s*=|const ([A-Za-z_$][\w$]*)|let ([A-Za-z_$][\w$]*)|\/\* (v[\d.]+))/;
  const flush = () => {
    if (!cur.length) return;
    const n = String(parts.length).padStart(2, '0');
    parts.push({ name: 'js/main/' + n + '-' + curName + '.js', text: cur.join('\n') });
    cur = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(boundary);
    if (m && cur.join('\n').split('\n').length >= 400) {
      flush();
      curName = (m[1] || m[2] || m[3] || m[4] || m[5] || 'part').replace(/[^\w$-]/g, '').slice(0, 40);
    }
    cur.push(lines[i]);
  }
  flush();
  /* parts must concatenate back to the exact original: split('\n') dropped the separators */
  for (let i = 0; i < parts.length - 1; i++) parts[i].text += '\n';
  return parts;
}

function main() {
  const blocks = findBlocks();
  /* Ryd gamle kildefiler, så forældede dele fra tidligere splits ikke efterlades og forvirrer buildet. */
  for (const dir of ['styles', 'js', 'vendor']) {
    const d = path.join(SRC, dir);
    if (fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true });
  }
  const manifest = [];
  let shell = '';
  let pos = 0;
  let slot = 0;
  const written = [];
  const write = (rel, text) => {
    const p = path.join(SRC, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text);
    written.push(rel);
  };
  for (const b of blocks) {
    shell += html.slice(pos, b.start);
    shell += '<!--HUGIN-BUILD:' + slot + '-->';
    pos = b.end;
    let files;
    if (b.tag === 'style') {
      const rel = STYLE_NAMES[b.idx];
      if (!rel) throw new Error('no style name for block ' + b.idx);
      write(rel, b.body);
      files = [rel];
    } else {
      let rel = SCRIPT_NAMES[b.idx];
      if (rel === null) rel = vendorName(b.body, b.idx);
      if (!rel) throw new Error('no script name for block ' + b.idx);
      if (rel === 'js/main') {
        const parts = splitMain(b.body);
        if (parts.map((p) => p.text).join('') !== b.body) throw new Error('main split is not lossless');
        for (const p of parts) write(p.name, p.text);
        files = parts.map((p) => p.name);
      } else {
        write(rel, b.body);
        files = [rel];
      }
    }
    manifest.push({ slot, type: b.tag, open: b.open, close: '</' + b.tag + '>', files });
    slot++;
  }
  shell += html.slice(pos);
  write('shell.html', shell);
  fs.writeFileSync(path.join(SRC, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
  console.log('extracted ' + blocks.length + ' blocks -> ' + written.length + ' source files + shell.html + manifest.json');
}
main();