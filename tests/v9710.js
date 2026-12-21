/* v9.710: final Danish cleanup and single latest PDF check. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'Hugin.html'), 'utf8');

/* 1. No Danish letters remain in app source or encoded-guard test sources. */
const scanFiles = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, name.name);
    if (name.isDirectory()) walk(full);
    else if (/\.(js|css|html)$/i.test(name.name)) scanFiles.push(full);
  }
})(path.join(ROOT, 'src'));
for (const rel of ['tests/static.js', 'tests/v9708.js', 'tools/features-pdf.js', 'desktop/main.js']) {
  scanFiles.push(path.join(ROOT, rel));
}
const danishLetters = /[\u00e6\u00f8\u00e5\u00c6\u00d8\u00c5]/;
const badLetters = scanFiles.filter((f) => danishLetters.test(fs.readFileSync(f, 'utf8')));
assert.deepStrictEqual(badLetters.map((f) => path.relative(ROOT, f)), [], 'Danish letters remain in source');
assert.ok(!danishLetters.test(html), 'Danish letters remain in built Hugin.html');

/* 2. Renamed Danish identifiers and data fields are gone everywhere. */
const retired = Buffer.from('a3J5cHRlcmV0IG5vZWdsZXIgZWduZUFwaSBza2lmdFNwcm9nIGh1Z2luLWZhdm9yaXR0ZXItdjEgaHVnaW4tc2Vzc2lvbmVyLWJhY2t1cCBhYWJuT21Nb2RhbCBvZENhc2VTZWx2dGVzdCBkYXRhLWdhbW1lbCBodWdpbi10aWQtIGh1Z2luLXVuZGVyc29lZ2Vsc2UgT1BEQVRFUkVUX0kxOE4gVGl0ZWxPcGRhdGVyZXQgaHVnaW4tbm9lZ2xlYm9rcw==', 'base64').toString('utf8').split(' ');
const sourceTexts = scanFiles.map((f) => fs.readFileSync(f, 'utf8')).concat([html]).join('\n');
const leftovers = retired.filter((s) => sourceTexts.indexOf(s) >= 0);
assert.deepStrictEqual(leftovers, [], 'retired Danish identifiers still present: ' + leftovers.join(', '));
assert.ok(!/\bE_ORD\b/.test(sourceTexts), 'old entity-map order identifier present');
assert.ok(html.indexOf('hugin-sessions-backup.json') >= 0, 'English history backup filename present');
assert.ok(/encrypted:\s*true/.test(html) && /filename:\s*name/.test(html), 'English encryption envelope fields present');
assert.ok(/window\.odCaseActivate/.test(html) && /window\.odCaseSelfTest/.test(html), 'renamed case functions present');

/* 3. Only the latest feature PDF is kept; old versioned copies are gone. */
const rootFiles = fs.readdirSync(ROOT);
const oldPdfs = rootFiles.filter((f) => /^Hugin_features_EN_v.*\.pdf$/i.test(f));
assert.deepStrictEqual(oldPdfs, [], 'old versioned PDFs still in repo root');
const pdf = path.join(ROOT, 'Hugin_features_EN.pdf');
assert.ok(fs.existsSync(pdf) && fs.statSync(pdf).size > 100000, 'current Hugin_features_EN.pdf present');
const pdfTool = fs.readFileSync(path.join(ROOT, 'tools/features-pdf.js'), 'utf8');
assert.ok(pdfTool.indexOf('Hugin_features_EN_v') < 0, 'PDF tool no longer emits versioned copies');
assert.ok(pdfTool.indexOf('STABLE') < 0 && pdfTool.indexOf("'Featureliste'") < 0 && pdfTool.indexOf("'Side'") < 0, 'PDF tool is English-only and writes one stable file');
const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
assert.ok(/^Hugin_features_EN_v\*\.pdf$/m.test(gitignore), '.gitignore blocks future versioned PDF copies');

/* 4. New release markers exist in the built app and docs. */
assert.ok(html.indexOf('"id":"v9710"') >= 0, 'in-app documentation section v9710 present');
const clVer = ((html.match(/<meta name="version" content="([\d.]+)">/) || [])[1] || '');
assert.ok(!!clVer && html.indexOf('"v":"' + clVer + '"') >= 0, 'changelog top entry matches the app version (older entries are capped)');
const features = fs.readFileSync(path.join(ROOT, 'Hugin_features_EN.txt'), 'utf8');
assert.ok(/Complete feature list \(v9\.\d+\)/.test(features) && /40\. Final Danish Cleanup and Single Latest PDF \(v9\.710\)/.test(features), 'feature list includes the v9.710 section');

console.log('ok    v9710: Danish cleanup, renamed fields and single latest PDF');
