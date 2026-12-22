/* v9.711: fallback and label bug fixes after the Danish cleanup. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'Hugin.html'), 'utf8');
const srcFiles = [];
(function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(js|css|html)$/i.test(ent.name)) srcFiles.push(p);
  }
})(path.join(ROOT, 'src'));
const source = srcFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

/* 1. Old Danish fallback strings and labels are gone from both source and build. */
const oldTexts = ['Gendan backup', 'Esri-fliser', 'Dork-historik', 'Spektrum', 'oversat tooltip paa quickguide-knappen',
  'var besk =', '>Boligsiden listings<', '>Udbud.dk<', '>Folketinget (Denmark)<', '"opt-tender-udbud": "Udbud.dk"',
  '"opt-pol-folketing": "Folketinget (Denmark)"', '"opt-prop-boligsiden": "Boligsiden listings"'];
const leftSrc = oldTexts.filter((s) => source.indexOf(s) >= 0);
const leftHtml = oldTexts.filter((s) => html.indexOf(s) >= 0);
assert.deepStrictEqual(leftSrc, [], 'old fallback strings still in source: ' + leftSrc.join(', '));
assert.deepStrictEqual(leftHtml, [], 'old fallback strings still in build: ' + leftHtml.join(', '));

/* 2. English replacements are present in the built app. */
for (const s of ['Restore backup', 'Esri tiles', 'Dork history', "'Spectrum'", 'Danish property listings',
  'Denmark public tenders', 'Danish Parliament', 'translated tooltip on the quickguide button']) {
  assert.ok(html.indexOf(s) >= 0, 'missing English string in build: ' + s);
}
assert.ok(/coverageDesc|coverDesc/.test(fs.readFileSync(path.join(ROOT, 'src/js/main/04-odCaseRender.js'), 'utf8')), 'case diagnostics helper renamed');

/* 3. Release markers and single latest PDF policy remain intact. */
const bVer = ((html.match(/<meta name="version" content="([\d.]+)">/) || [])[1] || '');
assert.ok(!!bVer && html.indexOf("const HUGIN_VERSION = '" + bVer + "'") >= 0, 'version ' + bVer + ' in build');
assert.ok(html.indexOf('"id":"v9711"') >= 0, 'v9711 docs present');
assert.deepStrictEqual(fs.readdirSync(ROOT).filter((f) => /^Hugin_features_EN_v.*\.pdf$/i.test(f)), [], 'old versioned PDFs present');
assert.ok(fs.existsSync(path.join(ROOT, 'Hugin_features_EN.pdf')), 'current PDF exists');

console.log('ok    v9711: remaining Danish fallbacks and labels fixed');
