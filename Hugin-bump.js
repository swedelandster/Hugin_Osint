#!/usr/bin/env node
/* Hugin-bump.js v1.3 - version bump + changelog entry + verification
   Usage: node Hugin-bump.js <file.html> <newVersion> <text> [en] [de] [es] [zh] [ru]
   - Bumps title/meta/HUGIN_VERSION to newVersion (keeps the app name in <title>)
   - Inserts the changelog entry first per language and trims to exactly 3 entries
   - Runs node --check on all inline <script> blocks and verifies the changelog
   - Languages are detected automatically in OD_CHANGELOG (the app is English-only now).
     Texts are given per language; if a text is missing, the first is reused. */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const [,, file, ver, ...texts] = process.argv;
if (!file || !ver || !/^\d+\.\d+(?:\.\d+)?$/.test(ver)) { console.error('Usage: node Hugin-bump.js <file.html> <X.YYY[.Z]> <text> [en] [de] [es] [zh] [ru]'); process.exit(1); }
let s = fs.readFileSync(file, 'utf8');
const ALL_LANGS = ['en','de','es','zh','ru'];
function detectLangs(str) {
  const a = str.indexOf('const OD_CHANGELOG = {');
  if (a < 0) return ['en'];
  const end = str.indexOf('\n};', a);
  const head = str.slice(a, end < 0 ? str.length : end);
  const found = [];
  const re = /"([a-z]{2})"\s*:\s*\[/g;
  let m;
  while ((m = re.exec(head))) if (found.indexOf(m[1]) < 0) found.push(m[1]);
  return found.length ? found : ['en'];
}
const langs = detectLangs(s);
const CL = {};
langs.forEach((l) => { const i = ALL_LANGS.indexOf(l); CL[l] = texts[i] || texts[0]; });
const primary = langs[0];
if (!CL[primary] || CL[primary].length < 40) { console.error('The changelog text must be at least 40 characters.'); process.exit(1); }
/* 1) version triplet */
const verReps = [
  /* title is optional: the browser tab may intentionally show no version */
  [/<title>([^<]*?)\s+v[\d.]+([^<]*)<\/title>/g, (m, pre, post) => '<title>' + pre + ' v' + ver + post + '</title>', 0],
  [/<meta name="version" content="[\d.]+">/g, '<meta name="version" content="' + ver + '">', 1],
  [/const HUGIN_VERSION = '[\d.]+';/g, "const HUGIN_VERSION = '" + ver + "';", 1]
];
for (const [re, rep, min] of verReps) {
  const n = (s.match(re) || []).length;
  if (n !== 1 && !(n === 0 && min === 0)) { console.error('ERROR: version string found ' + n + ' times for ' + re.source); process.exit(1); }
  s = s.replace(re, typeof rep === 'function' ? rep : () => rep);
}
/* 2) changelog: insert entry first + trim to exactly 3 */
const clA = s.indexOf('const OD_CHANGELOG = {');
if (clA < 0) { console.error('ERROR: OD_CHANGELOG not found.'); process.exit(1); }
function findLangArray(str, lang, from) {
  const key = '"' + lang + '"';
  let i = str.indexOf(key, from);
  while (i >= 0) {
    let j = i + key.length;
    while (j < str.length && /\s/.test(str[j])) j++;
    if (str[j] === ':') {
      j++;
      while (j < str.length && /\s/.test(str[j])) j++;
      if (str[j] === '[') return { keyIdx: i, arrIdx: j };
    }
    i = str.indexOf(key, i + key.length);
  }
  return null;
}
function parseArray(str, arrIdx) {
  let depth = 0, inStr = false, esc = false;
  for (let i = arrIdx; i < str.length; i++) {
    const ch = str[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === '[') depth++;
      else if (ch === ']') { depth--; if (depth === 0) return { start: arrIdx, end: i + 1, body: str.slice(arrIdx + 1, i) }; }
    }
  }
  return null;
}
function splitObjects(body) {
  const objs = [];
  let i = 0;
  while (i < body.length) {
    if (body[i] === '{') {
      let depth = 0, inStr = false, esc = false, start = i;
      for (; i < body.length; i++) {
        const ch = body[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === '\\') esc = true;
          else if (ch === '"') inStr = false;
        } else {
          if (ch === '"') inStr = true;
          else if (ch === '{') depth++;
          else if (ch === '}') { depth--; if (depth === 0) { objs.push(body.slice(start, i + 1)); i++; break; } }
        }
      }
    } else i++;
  }
  return objs;
}
const today = new Date().toISOString().slice(0, 10);
for (const lang of langs) {
  const loc = findLangArray(s, lang, clA);
  if (!loc) { console.error('ERROR: changelog anchor for ' + lang); process.exit(1); }
  const arr = parseArray(s, loc.arrIdx);
  if (!arr) { console.error('ERROR: changelog array end for ' + lang); process.exit(1); }
  const objs = splitObjects(arr.body);
  const entryObj = JSON.stringify({ v: ver, date: today, t: CL[lang] });
  const next = [entryObj].concat(objs).slice(0, 3);
  const formatted = '\n    ' + next.join(',\n    ') + '\n  ';
  s = s.slice(0, arr.start) + '[' + formatted + ']' + s.slice(arr.end);
}
fs.writeFileSync(file, s);
/* 3) verification */
const blocks = [];
const re = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
let m;
while ((m = re.exec(s))) blocks.push(m[1]);
let ok = true;
blocks.forEach((b, j) => {
  const tmp = path.join(os.tmpdir(), 'hugin-bump-' + j + '.js');
  fs.writeFileSync(tmp, b);
  try { execFileSync('node', ['--check', tmp], { stdio: 'pipe' }); }
  catch (e) { ok = false; console.error('SYNTAX ERROR in block ' + (j + 1) + ': ' + String(e.stderr).slice(0, 200)); }
  fs.unlinkSync(tmp);
});
const data = JSON.parse(s.slice(s.indexOf('{', clA), s.indexOf('};', clA) + 1).replace(/,(\s*[\]}])/g, '$1'));
for (const lang of langs) {
  const vs = data[lang].map(e => e.v);
  if (vs[0] !== ver || vs.length !== 3) { ok = false; console.error('CHANGELOG ERROR ' + lang + ': ' + JSON.stringify(vs)); }
}
console.log((ok ? 'OK' : 'ERROR') + ': ' + path.basename(file) + ' is now v' + ver + ' (' + blocks.length + ' blocks checked, changelog 3 entries x ' + langs.length + ' languages)');
process.exit(ok ? 0 : 1);
