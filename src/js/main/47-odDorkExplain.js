/* v9.697: Dork explainer - breaks the generated dork into operators and plain English. */
(function () {
  'use strict';
  var box = document.getElementById('dork-output');
  var wrap = document.getElementById('dork-explain');
  var list = document.getElementById('dork-explain-list');
  var meta = document.getElementById('dork-explain-meta');
  var lintBox = document.getElementById('dork-lint');
  if (!box || !wrap || !list) return;

  var OPS = {
    site: { pos: 'Only results from {v}.', neg: 'Exclude results from {v}.' },
    filetype: { pos: 'Only files of type {v}.', neg: 'Exclude files of type {v}.' },
    inurl: { pos: 'The URL must contain {v}.', neg: 'The URL must not contain {v}.' },
    intitle: { pos: 'The page title must contain {v}.', neg: 'The page title must not contain {v}.' },
    intext: { pos: 'The page text must contain {v}.', neg: 'The page text must not contain {v}.' },
    inanchor: { pos: 'Link text must contain {v}.', neg: 'Link text must not contain {v}.' },
    allintitle: { pos: 'All following words must appear in the title ({v}).', neg: 'Exclude these title words ({v}).' },
    allinurl: { pos: 'All following words must appear in the URL ({v}).', neg: 'Exclude these URL words ({v}).' },
    allintext: { pos: 'All following words must appear in the page text ({v}).', neg: 'Exclude these page-text words ({v}).' },
    numrange: { pos: 'A number on the page must be in the range {v}.', neg: 'Exclude the number range {v}.' },
    after: { pos: 'Only results indexed after {v}.', neg: 'Exclude results after {v}.' },
    before: { pos: 'Only results indexed before {v}.', neg: 'Exclude results before {v}.' },
    imgsize: { pos: 'Only images of size {v}.', neg: 'Exclude images of size {v}.' },
    license: { pos: 'Only content with the usage licence {v}.', neg: 'Exclude the licence {v}.' }
  };

  function tokenize(s) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === '"') { q = !q; cur += ch; }
      else if (/\s/.test(ch) && !q) { if (cur) { out.push(cur); cur = ''; } }
      else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }

  function explain(raw) {
    var tok = raw, neg = false;
    if (tok.charAt(0) === '-') { neg = true; tok = tok.slice(1); }
    if (/^OR$/i.test(tok)) return { label: 'OR', text: 'Either the previous or the next term must match.' };
    if (/^AND$/i.test(tok)) return { label: 'AND', text: 'Both the previous and the next term must match.' };
    var ar = tok.match(/^AROUND\((\d+)\)$/i);
    if (ar) return { label: tok, text: 'The surrounding words must be within ' + ar[1] + ' words of each other.' };
    var m = tok.match(/^([a-z][a-z0-9_-]*):(.*)$/i);
    if (m) {
      var op = m[1].toLowerCase(), val = m[2] || '…';
      var base = OPS[op];
      var label = (neg ? '-' : '') + op + ':';
      if (base) return { label: label, text: (neg ? base.neg : base.pos).replace('{v}', val) };
      return { label: label, text: 'Operator passed through as-is.' };
    }
    if (/^".*"$/.test(tok)) return { label: (neg ? '-' : '') + tok, text: neg ? 'Exclude this exact phrase.' : 'The exact phrase must appear on the page.' };
    if (tok === '*') return { label: tok, text: 'Wildcard – matches any text.' };
    if (neg) return { label: '-' + tok, text: 'Exclude pages containing this word.' };
    return { label: tok, text: 'Pages must contain this word.' };
  }

  /* v9.704: dork linter - operator misuse, conflicts and scope tips */
  function lint(raw) {
    var out = [], s = String(raw || '').trim();
    if (!s) return out;
    var lines = s.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    lines.forEach(function (line, li) {
      var pre = lines.length > 1 ? 'Dork ' + (li + 1) + ': ' : '';
      var toks = tokenize(line);
      var q = (line.match(/"/g) || []).length;
      if (q % 2) out.push(pre + 'Unbalanced double quotes.');
      var ops = {}, after = '', before = '', allin = 0, opCount = 0;
      toks.forEach(function (t, i) {
        var neg = t.charAt(0) === '-', body = neg ? t.slice(1) : t;
        var m = body.match(/^([a-z][a-z0-9_-]*):(.*)$/i);
        if (!m) return;
        var op = m[1].toLowerCase(), val = (m[2] || '').toLowerCase();
        if (['allintitle', 'allinurl', 'allintext'].indexOf(op) >= 0) {
          allin++;
          if (i !== 0) out.push(pre + op + ': must be the first word of a dork.');
        }
        if (['site', 'filetype', 'inurl', 'intitle', 'intext'].indexOf(op) >= 0) {
          var k = (neg ? '-' : '') + op + ':' + val;
          ops[k] = (ops[k] || 0) + 1;
          if (ops[k] === 2) out.push(pre + 'Duplicate operator ' + k + '.');
        }
        if (op === 'after') after = val;
        if (op === 'before') before = val;
        var rawVal = body.slice(body.indexOf(':') + 1);
        if (rawVal && /\s/.test(rawVal) && rawVal.charAt(0) !== '"') out.push(pre + 'Value with spaces after ' + m[1] + ': should be quoted.');
        opCount++;
      });
      if (allin > 1) out.push(pre + 'Only one allin* operator is applied – Google uses the first.');
      if (after && before && after > before) out.push(pre + 'after:' + after + ' is later than before:' + before + ' – no results will match.');
      Object.keys(ops).forEach(function (k) { if (k.charAt(0) !== '-' && ops['-' + k]) out.push(pre + 'Both include and exclude: ' + k + '.'); });
      if (!opCount) out.push(pre + 'Tip: no search operators found – add site:, filetype: or intitle: to narrow the results.');
      else if (opCount > 12) out.push(pre + 'Very long query (' + opCount + ' operators) – Google may truncate it.');
      if (!/(^|\s)-?site:/i.test(line)) out.push(pre + 'Tip: no site: scope – results may be too broad.');
    });
    return out;
  }
  window.odDorkLint = lint;
  /* v9.705: automatic fixes for the lint warnings */
  function autofix(raw) {
    var TRK = { site: 1, filetype: 1, inurl: 1, intitle: 1, intext: 1 };
    var ALLIN = /^all(intitle|inurl|intext):/i;
    return String(raw || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (line) {
      var out = line.trim();
      if (((out.match(/"/g) || []).length % 2)) out += '"';
      var toks = tokenize(out);
      var pos = {};
      toks.forEach(function (t) {
        if (t.charAt(0) === '-') return;
        var m = t.match(/^([a-z][a-z0-9_-]*):(.*)$/i);
        if (m && TRK[m[1].toLowerCase()]) pos[m[1].toLowerCase() + ':' + m[2].toLowerCase()] = 1;
      });
      var seen = {}, kept = [];
      toks.forEach(function (t) {
        var neg = t.charAt(0) === '-', body = neg ? t.slice(1) : t;
        var m = body.match(/^([a-z][a-z0-9_-]*):(.*)$/i);
        if (m) {
          var op = m[1].toLowerCase(), key = op + ':' + m[2].toLowerCase();
          if (TRK[op]) {
            if (neg && pos[key]) return;
            if (seen[key]) return;
            seen[key] = 1;
          }
        }
        kept.push(t);
      });
      /* allin*: keep only the first and move it to the front */
      var seenAll = false;
      kept = kept.filter(function (t) { if (!ALLIN.test(t)) return true; if (seenAll) return false; seenAll = true; return true; });
      var ai = -1; kept.forEach(function (t, i) { if (ALLIN.test(t)) ai = i; });
      if (ai > 0) kept.unshift(kept.splice(ai, 1)[0]);
      /* after/before order */
      var aI = -1, bI = -1, aV = '', bV = '';
      kept.forEach(function (t, i) { var m = t.match(/^after:(.*)$/i); if (m) { aI = i; aV = m[1]; } m = t.match(/^before:(.*)$/i); if (m) { bI = i; bV = m[1]; } });
      if (aI >= 0 && bI >= 0 && aV && bV && aV > bV) { kept[aI] = 'before:' + bV; kept[bI] = 'after:' + aV; }
      return kept.join(' ');
    }).join('\n');
  }
  window.odDorkAutofix = function () {
    var txt = (box.textContent || '').trim();
    if (!txt) return '';
    var fixed = autofix(txt);
    var q = document.getElementById('dork-quick');
    if (q) { q.value = fixed; try { q.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { } }
    return fixed;
  };
  function renderLint(txt) {
    if (!lintBox) return;
    var w = lint(txt);
    var esc2 = function (v) { return String(v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); };
    lintBox.innerHTML = w.length ? w.map(function (x) { return '<li>' + esc2(x) + '</li>'; }).join('') : '<li class="od-lint-ok">No issues found.</li>';
    var fixBtn = document.getElementById('dork-lint-fix'); if (fixBtn) fixBtn.hidden = !w.length;
  }

  function render() {
    var txt = (box.textContent || '').trim();
    if (box.hidden || !txt) { wrap.hidden = true; return; }
    var lines = txt.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) { wrap.hidden = true; return; }
    list.innerHTML = '';
    tokenize(lines[0]).forEach(function (t) {
      var e = explain(t);
      var li = document.createElement('li');
      var code = document.createElement('code'); code.textContent = e.label;
      var span = document.createElement('span'); span.textContent = e.text;
      li.appendChild(code); li.appendChild(span);
      list.appendChild(li);
    });
    if (meta) meta.textContent = lines.length > 1 ? 'Batch mode: explaining the first of ' + lines.length + ' dorks.' : '';
    renderLint(txt);
    wrap.hidden = false;
  }

  try { new MutationObserver(render).observe(box, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); } catch (e) {}
  render();
})();
