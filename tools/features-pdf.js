#!/usr/bin/env node
/* Build a styled PDF from Hugin_features_EN.txt (cover, TOC, sections, page numbers). */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const ARGS = process.argv.slice(2);
const EN = ARGS.includes('--en');
const POS = ARGS.filter((a) => !a.startsWith('--'));
const TXT = path.resolve(ROOT, POS[0] || 'Hugin_features_EN.txt');
const OUT = path.resolve(ROOT, POS[1] || 'Hugin_features_EN_v9.554.pdf');
const STABLE = path.join(ROOT, 'Hugin_features_EN.pdf');
const HTML = path.join(ROOT, '.features-pdf.html');

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); }
function slug(s) { return s.toLowerCase().replace(/[^a-z0-9æøå]+/g, '-').replace(/^-|-$/g, '').slice(0, 80); }

const lines = fs.readFileSync(TXT, 'utf8').replace(/\r/g, '').split('\n');
const docVer = (lines[0].match(/v([\d.]+)/) || [])[1] || '9.627';
const sections = [];
let current = null;
lines.forEach((line) => {
  const t = line.trim();
  if (/^\d+\.\s+/.test(line)) {
    current = { title: t.replace(/^(\d+)\.\s+/, '$1. '), id: slug(t), body: [] };
    sections.push(current);
  } else if (current) {
    current.body.push(line);
  }
});

function bodyHtml(lines) {
  let html = '', inList = false;
  const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };
  lines.forEach((raw) => {
    const line = raw.replace(/\s+$/, '');
    if (/^\s*={4,}\s*$/.test(line) || /^\s*-{4,}\s*$/.test(line)) { closeList(); html += '<hr/>'; return; }
    if (!line.trim()) { closeList(); return; }
    if (/^\s*[-•]\s+/.test(line)) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += '<li>' + esc(line.replace(/^\s*[-•]\s+/, '')) + '</li>';
      return;
    }
    closeList();
    html += '<p>' + esc(line.trim()) + '</p>';
  });
  closeList();
  return html;
}

const cover = `<section class="cover">
  <div class="cover-kicker">HUGIN // lokal-first OSINT-workbench</div>
  <div class="cover-logo">HUGIN:OSINT</div>
  <h1>${EN ? 'Complete feature list v' + docVer : 'Komplet featureliste v' + docVer}</h1>
  <p class="cover-sub">${EN ? 'All tabs, tools and features in Hugin OSINT' : 'Alle faner, værktøjer og funktioner i Hugin OSINT'}</p>
  <div class="cover-meta">Version ${docVer} &nbsp;·&nbsp; ${new Date().toISOString().slice(0, 10)} &nbsp;·&nbsp; ${sections.length} ${EN ? 'sections' : 'sektioner'}</div>
  <div class="cover-line"></div>
  <p class="cover-note">${'lokal-first OSINT-workbench · single-file · offline core · 228 engines · 1238 presets / 46 categories · English · 14 AI tools'}</p>
</section>`;

const toc = `<section class="toc"><h2>${EN ? 'Contents' : 'Indhold'}</h2><ol start="0">${sections.map((s) => `<li><a href="#${s.id}">${esc(s.title.replace(/^\d+\.\s*/, ''))}</a></li>`).join('')}</ol></section>`;

const body = sections.map((s) => `<section class="doc-section" id="${s.id}"><h2>${esc(s.title)}</h2>${bodyHtml(s.body)}</section>`).join('');

const html = `<!doctype html><html lang="${EN ? 'en' : 'da'}"><head><meta charset="utf-8"/><title>${EN ? 'Hugin OSINT – Feature List v' + docVer : 'Hugin OSINT – Featureliste v' + docVer}</title>
<style>
@page { size: A4; margin: 18mm 16mm 20mm 16mm; }
* { box-sizing: border-box; }
body { font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 9.6pt; line-height: 1.45; color: #17202a; }
h1, h2 { font-family: 'DejaVu Sans', Arial, sans-serif; }
h2 { color: #0e7490; font-size: 16pt; margin: 0 0 10px; padding-bottom: 6px; border-bottom: 2px solid #22d3ee; page-break-after: avoid; }
p { margin: 4px 0; }
ul { margin: 4px 0 8px 18px; padding: 0; }
li { margin: 2px 0; }
hr { border: 0; border-top: 1px dashed #cbd5e1; margin: 10px 0; }
.cover { height: 245mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always; text-align: left; }
.cover-kicker { font: 500 10pt 'DejaVu Sans Mono', monospace; letter-spacing: .35em; color: #0e7490; }
.cover-logo { margin: 16px 0 10px; font: 700 34pt 'DejaVu Sans Mono', monospace; letter-spacing: .12em; color: #0b5563; border: 1.5px solid #22d3ee; padding: 10px 18px; display: inline-block; }
.cover h1 { font-size: 30pt; margin: 18px 0 6px; color: #0f172a; }
.cover-sub { font-size: 13pt; color: #334155; margin: 0 0 18px; }
.cover-meta { font: 500 10pt 'DejaVu Sans Mono', monospace; color: #475569; }
.cover-line { width: 90px; height: 4px; background: linear-gradient(90deg,#22d3ee,#0e7490); margin: 26px 0 16px; }
.cover-note { font-size: 9.5pt; color: #64748b; max-width: 120mm; }
.toc { page-break-after: always; }
.toc h2 { border-bottom-color: #94a3b8; }
.toc ol { margin: 10px 0 0 20px; font-size: 10.5pt; }
.toc li { margin: 5px 0; }
.toc a { color: #0f172a; text-decoration: none; }
.doc-section { page-break-before: always; }
.doc-section:first-of-type { page-break-before: auto; }
</style></head><body>${cover}${toc}${body}</body></html>`;

fs.writeFileSync(HTML, html);
(async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto('file://' + HTML);
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: OUT, format: 'A4', printBackground: true,
    displayHeaderFooter: true, margin: { top: '18mm', bottom: '20mm', left: '16mm', right: '16mm' },
    headerTemplate: '<div style="font:8px \'DejaVu Sans\';width:100%;padding:0 16mm;color:#94a3b8;display:flex;justify-content:space-between"><span>HUGIN OSINT · ' + (EN ? 'Feature list' : 'Featureliste') + '</span><span>v' + docVer + '</span></div>',
    footerTemplate: '<div style="font:8px \'DejaVu Sans\';width:100%;padding:0 16mm;color:#94a3b8;display:flex;justify-content:space-between"><span>Hugin OSINT</span><span>' + (EN ? 'Page' : 'Side') + ' <span class="pageNumber"></span> ' + (EN ? 'of' : 'af') + ' <span class="totalPages"></span></span></div>'
  });
  await browser.close();
  fs.copyFileSync(OUT, STABLE);
  try { fs.unlinkSync(HTML); } catch (e) { }
  console.log('wrote ' + path.basename(OUT) + ' and ' + path.basename(STABLE));
})();
