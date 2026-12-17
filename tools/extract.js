#!/usr/bin/env node
/* Hugin source extractor: splits Hugin.html losslessly into src/.
   Run after editing Hugin.html directly (npm run sync) to refresh src/.
   The reverse operation is build.js (npm run build).

   Block names and multi-file boundaries come from src/manifest.json and the
   HUGIN-FILE markers build.js emits. Everything is staged first and only
   swapped into src/ once the whole extraction has succeeded. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const HTML_FILE = path.join(ROOT, 'Hugin.html');
const STAGE = path.join(SRC, '.extract-tmp');
const FILE_MARKER = /\/\*!HUGIN-FILE:([^*]+)\*\//g;

function findBlocks(html) {
  /* Sequential scan: a <style> or <script> literal inside another block's
     body is NOT a real block. */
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
    out.push({ tag, idx: counts[tag], start: a, open: html.slice(a, gt + 1), close: '</' + tag + '>', body: html.slice(gt + 1, b), end: b + tag.length + 3 });
    counts[tag]++;
    pos = b + tag.length + 3;
  }
  return out;
}

function parseShell(shell) {
  /* Document-order list of the literal theme blocks and the build slot tokens. */
  const items = [];
  let pos = 0;
  for (;;) {
    const tok = shell.indexOf('<!--HUGIN-BUILD:', pos);
    const aS = shell.indexOf('<style', pos);
    const aJ = shell.indexOf('<script', pos);
    const tagPos = aS < 0 ? aJ : (aJ < 0 ? aS : Math.min(aS, aJ));
    let kind = null, next = -1;
    if (tok >= 0) { kind = 'slot'; next = tok; }
    if (tagPos >= 0 && (next < 0 || tagPos < next)) { kind = 'literal'; next = tagPos; }
    if (next < 0) break;
    if (kind === 'slot') {
      const m = shell.slice(next).match(/^<!--HUGIN-BUILD:(\d+)-->/);
      if (!m) throw new Error('bad build slot at ' + next);
      items.push({ kind: 'slot', slot: Number(m[1]) });
      pos = next + m[0].length;
    } else {
      const tag = shell.startsWith('<style', next) ? 'style' : 'script';
      const gt = shell.indexOf('>', next);
      const b = shell.indexOf('</' + tag + '>', gt);
      if (gt < 0 || b < 0) throw new Error('unclosed literal ' + tag + ' in shell.html at ' + next);
      const end = b + tag.length + 3;
      items.push({ kind: 'literal', html: shell.slice(next, end) });
      pos = end;
    }
  }
  return items;
}

function splitByMarkers(body, files, slot) {
  const marks = [];
  FILE_MARKER.lastIndex = 0;
  let m;
  while ((m = FILE_MARKER.exec(body))) marks.push({ rel: m[1], start: m.index, end: FILE_MARKER.lastIndex });
  if (!marks.length) throw new Error('slot ' + slot + ' has ' + files.length + ' files but no HUGIN-FILE markers — run npm run build first');
  if (marks[0].start !== 0) throw new Error('slot ' + slot + ' has content before the first file marker');
  const names = marks.map((x) => x.rel);
  if (names.join('|') !== files.join('|')) throw new Error('slot ' + slot + ' markers [' + names.join(', ') + '] do not match manifest files [' + files.join(', ') + ']');
  const chunks = {};
  for (let i = 0; i < marks.length; i++) {
    const start = marks[i].end;
    const end = i + 1 < marks.length ? marks[i + 1].start : body.length;
    chunks[marks[i].rel] = body.slice(start, end);
  }
  return chunks;
}

function main() {
  const html = fs.readFileSync(HTML_FILE, 'utf8');
  const shellBefore = fs.readFileSync(path.join(SRC, 'shell.html'), 'utf8');
  const oldManifest = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  const oldFiles = new Set(oldManifest.flatMap((e) => e.files));
  const manifest = oldManifest;
  const bySlot = new Map(manifest.map((e) => [e.slot, e]));
  const blocks = findBlocks(html);
  const items = parseShell(shellBefore);
  if (blocks.length !== items.length) {
    throw new Error('Hugin.html has ' + blocks.length + ' blocks but shell.html describes ' + items.length + ' — run npm run build first');
  }

  const files = new Map();
  const replacements = [];
  let literals = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i], b = blocks[i];
    if (it.kind === 'literal') {
      if (html.slice(b.start, b.end) !== it.html) throw new Error('literal block ' + i + ' in Hugin.html differs from shell.html');
      literals++;
      continue;
    }
    const entry = bySlot.get(it.slot);
    if (!entry) throw new Error('shell slot ' + it.slot + ' is missing from manifest.json');
    if (b.tag !== entry.type || b.open !== entry.open || b.close !== entry.close) {
      throw new Error('slot ' + it.slot + ' block does not match manifest open/close tags');
    }
    if (entry.files.length === 1) {
      files.set(entry.files[0], b.body);
    } else {
      const chunks = splitByMarkers(b.body, entry.files, it.slot);
      for (const f of entry.files) files.set(f, chunks[f]);
    }
    replacements.push({ start: b.start, end: b.end, token: '<!--HUGIN-BUILD:' + it.slot + '-->' });
  }

  let shell = html;
  replacements.sort((a, b) => b.start - a.start).forEach((r) => {
    shell = shell.slice(0, r.start) + r.token + shell.slice(r.end);
  });
  if (shell !== shellBefore) throw new Error('reconstructed shell.html differs from src/shell.html — refusing to write');

  fs.rmSync(STAGE, { recursive: true, force: true });
  fs.mkdirSync(STAGE, { recursive: true });
  const written = [];
  try {
    for (const [rel, text] of files) {
      const p = path.join(STAGE, rel);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, text);
      written.push(rel);
    }
    fs.writeFileSync(path.join(STAGE, 'shell.html'), shell);
    fs.writeFileSync(path.join(STAGE, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
    /* Keep files that were never part of the manifest (e.g. binary assets). */
    const walk = (dir, prefix) => {
      if (!fs.existsSync(dir)) return;
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const rel = prefix ? prefix + '/' + ent.name : ent.name;
        if (ent.isDirectory()) walk(path.join(dir, ent.name), rel);
        else if (!oldFiles.has(rel) && !files.has(rel)) {
          const dst = path.join(STAGE, rel);
          fs.mkdirSync(path.dirname(dst), { recursive: true });
          fs.copyFileSync(path.join(dir, ent.name), dst);
        }
      }
    };
    for (const dir of ['styles', 'js', 'vendor']) walk(path.join(SRC, dir), dir);
    for (const dir of ['styles', 'js', 'vendor']) {
      const oldDir = path.join(SRC, dir), staged = path.join(STAGE, dir);
      if (fs.existsSync(oldDir)) fs.rmSync(oldDir, { recursive: true, force: true });
      if (fs.existsSync(staged)) fs.renameSync(staged, oldDir);
      else fs.mkdirSync(oldDir, { recursive: true });
    }
    fs.renameSync(path.join(STAGE, 'shell.html'), path.join(SRC, 'shell.html'));
    fs.renameSync(path.join(STAGE, 'manifest.json'), path.join(SRC, 'manifest.json'));
  } finally {
    fs.rmSync(STAGE, { recursive: true, force: true });
  }
  console.log('extracted ' + blocks.length + ' blocks (' + literals + ' literal kept in shell) -> ' + written.length + ' source files + shell.html + manifest.json');
}

main();
