#!/usr/bin/env node
/* Hugin build: reassembles src/ into the single portable Hugin.html.
   Also refreshes hugin-version.json for the GitHub version check.
   node build.js          write Hugin.html (only if content differs)
   node build.js --check  verify Hugin.html matches src/ byte-for-byte */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
let CleanCSS;
try { CleanCSS = require('clean-css'); }
catch (e) {
  console.error('build: missing dependency "clean-css" - run "npm install" first');
  process.exit(1);
}

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'Hugin.html');
const OUT_STUDIO = path.join(ROOT, 'Hugin_Studio.html');
const OUT_FOCUS = path.join(ROOT, 'Hugin_Focus.html');
const OUT_NODES = path.join(ROOT, 'Hugin_Nodes.html');
const STUDIO_CSS = path.join(SRC, 'styles', '33-hugin-studio.css');
const STUDIO_JS = path.join(SRC, 'js', 'main', '101-hugin-studio.js');
const FOCUS_CSS = path.join(SRC, 'styles', '34-hugin-focus.css');
const FOCUS_JS = path.join(SRC, 'js', 'main', '102-hugin-focus.js');
const NODES_CSS = path.join(SRC, 'styles', '35-hugin-nodes.css');
const NODES_JS = path.join(SRC, 'js', 'main', '103-hugin-nodes.js');
const VERSION_FILE = path.join(ROOT, 'hugin-version.json');
const VERSION_URL = 'https://raw.githubusercontent.com/swedelandster/Hugin_Osint/main/Hugin.html';

function build(mode) {
  const studio = mode === true || mode === 'studio';
  const focus = mode === 'focus';
  const nodes = mode === 'nodes';
  const manifest = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  let html = fs.readFileSync(path.join(SRC, 'shell.html'), 'utf8');
  for (const entry of manifest) {
    const token = '<!--HUGIN-BUILD:' + entry.slot + '-->';
    if (html.indexOf(token) < 0) throw new Error('missing slot ' + entry.slot + ' in shell.html');
    const readEntry = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
    const entryFiles = entry.files;
    const body = entryFiles.map((f) => (entryFiles.length > 1 ? '/*!HUGIN-FILE:' + f + '*/' : '') + readEntry(f)).join('');
    const replacement = entry.open + body + entry.close;
    html = html.replace(token, () => replacement);
  }
  if (/<!--HUGIN-BUILD:\d+-->/.test(html)) throw new Error('unreplaced build slot remains');
  if (CleanCSS) {
    const cleaner = new CleanCSS({ level: 1 });
    const minifyStyles = (chunk) => chunk.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, function (m, attrs, css) {
      try { return '<style' + attrs + '>' + cleaner.minify(css).styles + '\n </style>'; } catch (e) { return m; }
    });
    html = html.split(/(<script\b[\s\S]*?<\/script>)/i).map(function (part) {
      return /^<script\b/i.test(part) ? part : minifyStyles(part);
    }).join('');
  }
  if (studio) {
    const studioCss = CleanCSS ? new CleanCSS({ level: 1 }).minify(fs.readFileSync(STUDIO_CSS, 'utf8')).styles : fs.readFileSync(STUDIO_CSS, 'utf8');
    const studioJs = fs.readFileSync(STUDIO_JS, 'utf8');
    html = html.replace('<html lang="en">', '<html lang="en" class="hugin-studio">');
    html = html.replace('<body>', '<body class="hugin-studio">');
    html = html.replace('<title>Hugin</title>', '<title>Hugin Studio</title>');
    html = html.replace('<meta name="description" content="Hugin OSINT –', '<meta name="description" content="Hugin Studio –');
    const inject = '<style id="hugin-studio-style">' + studioCss + '\n </style>\n<script id="hugin-studio-script">' + studioJs + '</script>\n';
    const at = html.lastIndexOf('</body>');
    if (at < 0) throw new Error('missing </body> in shell.html');
    html = html.slice(0, at) + inject + html.slice(at);
  }
  if (focus) {
    const minifyCss = (text) => CleanCSS ? new CleanCSS({ level: 1 }).minify(text).styles : text;
    const baseCss = minifyCss(fs.readFileSync(STUDIO_CSS, 'utf8'));
    const focusCss = minifyCss(fs.readFileSync(FOCUS_CSS, 'utf8'));
    const focusJs = fs.readFileSync(FOCUS_JS, 'utf8');
    html = html.replace('<html lang="en">', '<html lang="en" class="hugin-studio hugin-focus">');
    html = html.replace('<body>', '<body class="hugin-studio hugin-focus">');
    html = html.replace('<title>Hugin</title>', '<title>Hugin Focus</title>');
    html = html.replace('<meta name="description" content="Hugin OSINT –', '<meta name="description" content="Hugin Focus –');
    const inject = '<style id="hugin-focus-base">' + baseCss + '\n </style>\n<style id="hugin-focus-style">' + focusCss + '\n </style>\n<script id="hugin-focus-script">' + focusJs + '</script>\n';
    const at = html.lastIndexOf('</body>');
    if (at < 0) throw new Error('missing </body> in shell.html');
    html = html.slice(0, at) + inject + html.slice(at);
  }
  if (nodes) {
    /* Nodes build: a node-graph canvas workspace. Each legacy module becomes
       a draggable node on an infinite canvas. Connections between nodes show
       data flow. It reuses the Studio content styling as a base layer but
       ships its own shell script and stylesheet, and never loads the Studio
       sidebar script or the Focus ribbon. */
    const minifyCss = (text) => CleanCSS ? new CleanCSS({ level: 1 }).minify(text).styles : text;
    const baseCss = minifyCss(fs.readFileSync(STUDIO_CSS, 'utf8'));
    const nodesCss = minifyCss(fs.readFileSync(NODES_CSS, 'utf8'));
    const nodesJs = fs.readFileSync(NODES_JS, 'utf8');
    html = html.replace('<html lang="en">', '<html lang="en" class="hugin-studio hugin-nodes">');
    html = html.replace('<body>', '<body class="hugin-studio hugin-nodes">');
    html = html.replace('<title>Hugin</title>', '<title>Hugin Nodes</title>');
    html = html.replace('<meta name="description" content="Hugin OSINT –', '<meta name="description" content="Hugin Nodes –');
    const nxAppHtmlNodes = '<div class="nx-app" aria-label="Hugin Nodes workspace">\n  <div class="nx-canvas-wrap" tabindex="-1" aria-label="Node canvas">\n    <div class="nx-canvas grid" role="region" aria-label="Node canvas">\n      <svg class="nx-connections" width="100%" height="100%" style="position:absolute;inset:0;"></svg>\n    </div>\n  </div>\n  <aside class="nx-inspector" role="complementary" aria-label="Node inspector">\n    <div class="nx-inspector-header">\n      <div class="nx-inspector-hero">\n        <div class="nx-inspector-hero-icon" id="nx-inspector-hero-icon" aria-hidden="true"></div>\n        <div class="nx-inspector-hero-copy">\n          <span class="nx-inspector-eyebrow" id="nx-inspector-eyebrow">Node</span>\n          <span class="nx-inspector-title" id="nx-inspector-title">No node selected</span>\n          <span class="nx-inspector-hero-sub" id="nx-inspector-hero-sub">Select a node to configure its module</span>\n        </div>\n      </div>\n      <button type="button" class="nx-inspector-close" aria-label="Close inspector">×</button>\n    </div>\n    <div class="nx-inspector-content"></div>\n    <div class="nx-inspector-empty">\n      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">\n        <circle cx="12" cy="12" r="10"/\>\n        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/\>\n      </svg>\n      <div>Select a node to configure</div><p class="nx-inspector-empty-sub">Double-click a node to run · Drag ports to connect · Ctrl+K finds anything</p>\n    </div>\n    <button type="button" class="nx-inspector-handle" aria-label="Collapse inspector" title="Collapse inspector"><span class="nx-inspector-handle-arrow">›</span></button>\n  </aside>\n  <header class="nx-top-bar" aria-label="Node workspace toolbar">\n    <div class="nx-top-brand" aria-label="Hugin: Nodes" title="Hugin: Nodes"><span class="nx-top-brand-dot" aria-hidden="true"></span></div>\n    <div class="nx-desktop-bar" role="group" aria-label="Virtual desktops">\n      <span class="nx-desktop-bar-label">Desktops</span>\n      <div class="nx-desktop-tabs" role="tablist" aria-label="Virtual desktops"></div>\n      <button type="button" class="nx-desktop-remove" aria-label="Remove current desktop" title="Remove current desktop">−</button>\n      <button type="button" class="nx-desktop-add" aria-label="Add virtual desktop" title="Add virtual desktop">+</button>\n    </div>\n    <div class="nx-favorites" data-bar="top" role="group" aria-label="Favorite nodes (top bar)"></div>\n    <div class="nx-top-actions">\n      <button type="button" class="nx-add-btn" aria-label="Add module" title="Add module — open the module library"><svg class="nx-svg-ic nx-svg-add" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg></button>\n      <button type="button" class="nx-view-btn nx-tools-btn" aria-label="Find any module, tool or action" title="Find anything (Ctrl+K)"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></button><button type="button" class="nx-view-btn nx-theme-toggle" aria-label="Switch to dark theme" title="Switch to dark theme"><svg class="nx-svg-ic nx-ic-moon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z"/></svg><svg class="nx-svg-ic nx-ic-sun" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>\n      <button type="button" class="nx-view-btn nx-fullscreen-btn" aria-label="Enter fullscreen (Ctrl+Shift+F)" title="Enter fullscreen (Ctrl+Shift+F)" aria-pressed="false"><svg class="nx-svg-ic nx-fs-enter" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><svg class="nx-svg-ic nx-fs-exit" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg></button><button type="button" class="nx-view-btn nx-profile-btn" aria-label="Workspace profiles" title="Workspace profiles"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 16l9 5 9-5"/></svg></button>\n      <button type="button" class="nx-view-btn nx-global-btn" aria-label="Global Hugin tools" title="Global Hugin tools: snapshot, lock, triage, inbox, collaboration, fullscreen" aria-haspopup="menu" aria-expanded="false"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg></button>\n      <button type="button" class="nx-view-btn nx-help" aria-label="Keyboard shortcuts and help" title="Keyboard shortcuts and help (?)" aria-haspopup="dialog"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.1a2.5 2.5 0 1 1 4.3 1.9c-.9.7-1.9 1.2-1.9 2.4"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/></svg></button>\n    </div>\n  </header>\n  <footer class="nx-bottom-bar" aria-label="Node controls">\n    <span class="nx-session-chip" id="nx-session-chip" aria-live="off">Ready</span>\n    <div class="nx-hint"><b>Add module</b> with + · <b>Tools / Ctrl+K</b> finds every feature · <b>Double-click</b> a node to run · Drag ports to connect</div>\n    <div class="nx-view-controls" role="toolbar" aria-label="Node tools">\n      <button type="button" class="nx-view-btn nx-undo" aria-label="Undo" title="Undo (Ctrl+Z)" disabled><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7H4v5"/><path d="M4 12a8 8 0 1 1 2.4 5.7"/></svg></button>\n      <button type="button" class="nx-view-btn nx-redo" aria-label="Redo" title="Redo (Ctrl+Y)" disabled><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 7h5v5"/><path d="M20 12a8 8 0 1 0-2.4 5.7"/></svg></button>\n      <span class="nx-view-sep" aria-hidden="true"></span>\n      <button type="button" class="nx-view-btn nx-zoom-out" aria-label="Zoom out" title="Zoom out (−)"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg></button>\n      <button type="button" class="nx-view-btn nx-zoom-in" aria-label="Zoom in" title="Zoom in (+)"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg></button>\n      <span class="nx-zoom-label" aria-label="Zoom level 100%">100%</span>\n      <button type="button" class="nx-view-btn nx-fit-view" aria-label="Fit view" title="Fit all nodes (F)"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>\n      <button type="button" class="nx-view-btn nx-arrange" aria-label="Auto arrange nodes" title="Auto arrange nodes (A)"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></button>\n      <button type="button" class="nx-view-btn nx-grid-toggle" aria-label="Snap to grid: On · 20 px" title="Snap to grid: On · 20 px" aria-pressed="true"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16M4 15h16M9 4v16M15 4v16"/></svg></button>\n      <span class="nx-view-sep" aria-hidden="true"></span>\n      <button type="button" class="nx-view-btn nx-run-workflow" aria-label="Run whole workflow" title="Run whole workflow (Ctrl+Shift+Enter from a node)"><svg class="nx-svg-ic nx-ic-play" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/></svg><svg class="nx-svg-ic nx-ic-stop" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none"/></svg></button>\n      <span class="nx-view-sep" aria-hidden="true"></span>\n      <button type="button" class="nx-view-btn nx-reset-graph" aria-label="Reset graph" title="Reset to start nodes"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5"/><path d="M4 9a8 8 0 1 1 1.7 8.1"/></svg></button>\n      \n      <button type="button" class="nx-view-btn nx-mode-btn" aria-label="Switch to Advanced mode" title="Switch to Advanced mode" data-mode="simple"><svg class="nx-svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg></button>\n    </div>\n    <div class="nx-favorites" data-bar="bottom" role="group" aria-label="Favorite nodes (bottom bar)"></div>\n  </footer>\n  <div class="nx-sr-live" id="nx-sr-live" aria-live="polite" aria-atomic="true"></div>\n  <div class="nx-minimap" aria-label="Graph minimap" title="Minimap — click or drag to pan"><svg class="nx-minimap-svg" viewBox="0 0 180 120" preserveAspectRatio="none" aria-hidden="true"></svg></div>\n</div>';
    const nodesStyles = '<style id="hugin-nodes-critical">html.hugin-nodes,html.hugin-nodes body{background:#eef1f6!important}html.hugin-nodes:not(.light-theme),html.hugin-nodes:not(.light-theme) body{background:#0b0f17!important}html.hugin-nodes body>header.topbar,html.hugin-nodes body>main.workspace,html.hugin-nodes body>.site-footer,html.hugin-nodes body>.skip-link,html.hugin-nodes #od-bootscreen,html.hugin-nodes #od-bg-globe{display:none!important}html.hugin-nodes body{overflow:hidden!important}</style>\n' +
      '<style id="hugin-nodes-base">' + baseCss + '\n </style>\n<style id="hugin-nodes-style">' + nodesCss + '\n </style>\n';
    const nodesScript = '<script id="hugin-nodes-script">' + nodesJs + '</script>\n';
    /* Replace the shared shell's legacy Nodes placeholder with the current
       standalone node-graph markup so only one .nx-app exists. */
    if (!/<!-- NODES CANVAS STRUCTURE[\s\S]*?<div class="nx-app">/.test(html)) throw new Error('missing NODES CANVAS STRUCTURE block in shell.html');
    html = html.replace(/<!-- NODES CANVAS STRUCTURE[\s\S]*?<div class="nx-app">[\s\S]*?<\/aside>\s*<\/div>/, nxAppHtmlNodes);
    /* Put the Nodes stylesheet in <head> so the classic shell never flashes
       before the node canvas is styled. */
    const headAt = html.indexOf('</head>');
    if (headAt < 0) throw new Error('missing </head> in shell.html');
    html = html.slice(0, headAt) + nodesStyles + html.slice(headAt);
    const nodesAt = html.lastIndexOf('</body>');
    if (nodesAt < 0) throw new Error('missing </body> in shell.html');
    html = html.slice(0, nodesAt) + nodesScript + html.slice(nodesAt);
  }
  if (!nodes) {
    /* Classic, Studio and Focus never ship the Nodes canvas markup. */
    html = html.replace(/<!-- NODES CANVAS STRUCTURE[\s\S]*?<\/aside>\s*<\/div>\n\n/, '');
  }
  return html;
}

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const html = build(false);
const studioHtml = build('studio');
const focusHtml = build('focus');
const nodesHtml = build('nodes');
const check = process.argv.includes('--check');
const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : null;
const currentStudio = fs.existsSync(OUT_STUDIO) ? fs.readFileSync(OUT_STUDIO, 'utf8') : null;
const currentFocus = fs.existsSync(OUT_FOCUS) ? fs.readFileSync(OUT_FOCUS, 'utf8') : null;
const currentNodes = fs.existsSync(OUT_NODES) ? fs.readFileSync(OUT_NODES, 'utf8') : null;
const versionMatch = html.match(/const HUGIN_VERSION = '([\d.]+)';/);
if (!versionMatch) throw new Error('HUGIN_VERSION not found in built HTML');
const versionJson = JSON.stringify({ v: versionMatch[1], url: VERSION_URL, note: 'Hugin OSINT' }, null, 2) + '\n';
const currentVersionJson = fs.existsSync(VERSION_FILE) ? fs.readFileSync(VERSION_FILE, 'utf8') : null;

if (check) {
  if (current === null) { console.error('build check: Hugin.html missing'); process.exit(1); }
  if (sha(current) !== sha(html)) {
    console.error('build check: Hugin.html differs from src/ — run "npm run build" (or "npm run sync" if Hugin.html was edited directly)');
    process.exit(1);
  }
  if (currentStudio === null) { console.error('build check: Hugin_Studio.html missing'); process.exit(1); }
  if (sha(currentStudio) !== sha(studioHtml)) {
    console.error('build check: Hugin_Studio.html differs from src/ — run "npm run build"');
    process.exit(1);
  }
  if (currentFocus === null) { console.error('build check: Hugin_Focus.html missing'); process.exit(1); }
  if (sha(currentFocus) !== sha(focusHtml)) {
    console.error('build check: Hugin_Focus.html differs from src/ — run "npm run build"');
    process.exit(1);
  }
  if (currentNodes === null) { console.error('build check: Hugin_Nodes.html missing'); process.exit(1); }
  if (sha(currentNodes) !== sha(nodesHtml)) {
    console.error('build check: Hugin_Nodes.html differs from src/ — run "npm run build"');
    process.exit(1);
  }
  if (currentVersionJson !== versionJson) {
    console.error('build check: hugin-version.json is stale — run "npm run build"');
    process.exit(1);
  }
  console.log('build check: Hugin.html matches src/ (' + sha(html).slice(0, 16) + '…)');
  console.log('build check: Hugin_Studio.html matches src/ (' + sha(studioHtml).slice(0, 16) + '…)');
  console.log('build check: Hugin_Focus.html matches src/ (' + sha(focusHtml).slice(0, 16) + '…)');
  console.log('build check: Hugin_Nodes.html matches src/ (' + sha(nodesHtml).slice(0, 16) + '…)');
} else {
  let wroteHtml = false;
  if (current !== html) {
    fs.writeFileSync(OUT, html);
    wroteHtml = true;
  }
  let wroteStudio = false;
  if (currentStudio !== studioHtml) {
    fs.writeFileSync(OUT_STUDIO, studioHtml);
    wroteStudio = true;
  }
  let wroteFocus = false;
  if (currentFocus !== focusHtml) {
    fs.writeFileSync(OUT_FOCUS, focusHtml);
    wroteFocus = true;
  }
  let wroteNodes = false;
  if (currentNodes !== nodesHtml) {
    fs.writeFileSync(OUT_NODES, nodesHtml);
    wroteNodes = true;
  }
  let wroteVersion = false;
  if (currentVersionJson !== versionJson) {
    fs.writeFileSync(VERSION_FILE, versionJson);
    wroteVersion = true;
  }
  if (!wroteHtml && !wroteStudio && !wroteFocus && !wroteNodes && !wroteVersion) {
    console.log('build: Hugin.html, Hugin_Studio.html, Hugin_Focus.html, Hugin_Nodes.html and hugin-version.json already up to date');
  } else {
    if (wroteHtml) console.log('build: wrote Hugin.html (' + Math.round(Buffer.byteLength(html) / 1024) + ' KB, ' + sha(html).slice(0, 16) + '…)');
    if (wroteStudio) console.log('build: wrote Hugin_Studio.html (' + Math.round(Buffer.byteLength(studioHtml) / 1024) + ' KB, ' + sha(studioHtml).slice(0, 16) + '…)');
    if (wroteFocus) console.log('build: wrote Hugin_Focus.html (' + Math.round(Buffer.byteLength(focusHtml) / 1024) + ' KB, ' + sha(focusHtml).slice(0, 16) + '…)');
    if (wroteNodes) console.log('build: wrote Hugin_Nodes.html (' + Math.round(Buffer.byteLength(nodesHtml) / 1024) + ' KB, ' + sha(nodesHtml).slice(0, 16) + '…)');
    if (wroteVersion) console.log('build: wrote hugin-version.json (v' + versionMatch[1] + ')');
  }
}
