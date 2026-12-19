/* ===== v9.624: second wave of key-free OSINT tools =====
   Email header analyzer, DoH comparison, GLEIF ownership chain, PDF
   metadata, perceptual image hashes, favicon hash and image redaction.
   Everything that can run locally runs locally; network lookups use
   CORS-enabled key-free endpoints only. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function out(id, text) { var e = $(id); if (e) e.textContent = text == null ? '' : text; }
  function loading(id) { out(id, 'Working…'); }
  function fail(id, e) { out(id, 'Lookup failed: ' + ((e && e.message) || e || 'unknown error')); }
  function fetchJson(url, opts) {
    var fn = (typeof window.odFetch === 'function') ? window.odFetch : fetch;
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    var o = Object.assign({}, opts || {});
    if (o.timeout == null) o.timeout = 12000;
    if (ctrl && !o.signal) o.signal = ctrl.signal;
    return fn(url, o).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).finally(function () { if (timer) clearTimeout(timer); });
  }
  function bytesToHex(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return s;
  }
  function sha256(buf) {
    if (!window.crypto || !crypto.subtle) return Promise.resolve('(Web Crypto unavailable)');
    return crypto.subtle.digest('SHA-256', buf).then(bytesToHex);
  }
  function isIp(v) {
    return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(v) || (v.indexOf(':') > 0 && /^[0-9a-fA-F:.]+$/.test(v));
  }
  function domainOf(mail) {
    var m = String(mail || '').match(/@([^>\s,;]+)/);
    return m ? m[1].replace(/[)>]+$/, '').toLowerCase() : '';
  }

  /* ---------------- Email header analyzer ---------------- */
  function parseHeaderBlock(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    var headers = [], cur = null;
    lines.forEach(function (line) {
      if (/^[ \t]/.test(line) && cur) { cur.value += ' ' + line.trim(); return; }
      var m = line.match(/^([A-Za-z0-9!#$%&'*+.^_`|~-]+):[ \t]*(.*)$/);
      if (m) { cur = { name: m[1], value: m[2] }; headers.push(cur); }
    });
    return headers;
  }
  function headerValues(headers, name) {
    var n = name.toLowerCase();
    return headers.filter(function (h) { return h.name.toLowerCase() === n; }).map(function (h) { return h.value; });
  }
  function headerOne(headers, name) { var v = headerValues(headers, name); return v.length ? v[0] : ''; }
  function authResults(headers) {
    var text = headerValues(headers, 'authentication-results').join('; ') + '; ' + headerValues(headers, 'received-spf').join('; ');
    var res = {}, re = /\b(spf|dkim|dmarc)\s*=\s*([a-z]+)/gi, m;
    while ((m = re.exec(text))) {
      var k = m[1].toLowerCase();
      if (!res[k]) res[k] = m[2].toLowerCase();
    }
    return res;
  }
  function receivedIp(value) {
    var m = String(value).match(/\[?((?:\d{1,3}\.){3}\d{1,3})\]?/);
    return m ? m[1] : '';
  }
  function dateAfterSemicolon(value) {
    var i = String(value).lastIndexOf(';');
    var raw = i >= 0 ? value.slice(i + 1) : value;
    raw = raw.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    var t = Date.parse(raw);
    return isNaN(t) ? null : t;
  }
  function dkimInfo(headers) {
    return headerValues(headers, 'dkim-signature').map(function (v) {
      var d = (v.match(/\bd\s*=\s*([^;\s]+)/i) || [])[1] || '?';
      var s = (v.match(/\bs\s*=\s*([^;\s]+)/i) || [])[1] || '?';
      var a = (v.match(/\ba\s*=\s*([^;\s]+)/i) || [])[1] || '';
      return { d: d, s: s, a: a };
    });
  }
  function analyzeEmailHeaders() {
    var input = $('od-emlhdr-input');
    if (!input) return;
    var text = input.value.trim();
    if (!text) { out('od-emlhdr-out', 'Paste the raw message headers first.'); return; }
    var headers = parseHeaderBlock(text);
    if (!headers.length) { out('od-emlhdr-out', 'No RFC 5322 headers found. Paste the full header block, including lines such as From: and Received:.'); return; }
    var from = headerOne(headers, 'from');
    var replyTo = headerOne(headers, 'reply-to');
    var returnPath = headerOne(headers, 'return-path');
    var to = headerOne(headers, 'to');
    var subject = headerOne(headers, 'subject');
    var date = headerOne(headers, 'date');
    var msgId = headerOne(headers, 'message-id');
    var auth = authResults(headers);
    var dkims = dkimInfo(headers);
    var received = headerValues(headers, 'received');
    var lines = [];
    lines.push('From: ' + (from || '—'));
    lines.push('To: ' + (to || '—'));
    lines.push('Subject: ' + (subject || '—'));
    lines.push('Date: ' + (date || '—'));
    if (msgId) lines.push('Message-ID: ' + msgId);
    if (returnPath) lines.push('Return-Path: ' + returnPath);
    if (replyTo) lines.push('Reply-To: ' + replyTo);
    lines.push('');
    lines.push('Authentication');
    ['spf', 'dkim', 'dmarc'].forEach(function (k) {
      lines.push('  ' + k.toUpperCase() + ': ' + (auth[k] || 'not present'));
    });
    if (dkims.length) {
      lines.push('  DKIM signatures: ' + dkims.length);
      dkims.forEach(function (d, i) {
        lines.push('    ' + (i + 1) + '. d=' + d.d + ' · s=' + d.s + (d.a ? ' · ' + d.a : ''));
      });
    }
    lines.push('');
    lines.push('Received path (' + received.length + ' hop' + (received.length === 1 ? '' : 's') + ')');
    var stamps = [];
    received.forEach(function (r, i) {
      var ip = receivedIp(r);
      var t = dateAfterSemicolon(r);
      if (t != null) stamps.push(t);
      var short = r.replace(/\s+/g, ' ').slice(0, 220);
      lines.push('  ' + (i + 1) + '. ' + short + (ip ? '  [IP ' + ip + ']' : ''));
    });
    if (stamps.length > 1) {
      var delays = [], chrono = stamps.slice().reverse();
      for (var i = 1; i < chrono.length; i++) delays.push(Math.round((chrono[i] - chrono[i - 1]) / 1000));
      var maxDelay = Math.max.apply(null, delays.map(function (x) { return Math.abs(x); }));
      lines.push('');
      lines.push('Hop delays (seconds, oldest→newest): ' + delays.join(', ') + ' · largest ' + maxDelay + ' s');
    }
    var allIps = [];
    received.forEach(function (r) {
      var re = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, m;
      while ((m = re.exec(r))) if (allIps.indexOf(m[0]) < 0) allIps.push(m[0]);
    });
    if (allIps.length) { lines.push(''); lines.push('IP addresses: ' + allIps.join(', ')); }
    var warn = [];
    var fromDom = domainOf(from), retDom = domainOf(returnPath), repDom = domainOf(replyTo);
    if (fromDom && retDom && fromDom !== retDom) warn.push('From domain (' + fromDom + ') differs from Return-Path domain (' + retDom + ').');
    if (fromDom && repDom && fromDom !== repDom) warn.push('Reply-To points to a different domain (' + repDom + ').');
    if (auth.spf === 'fail' || auth.spf === 'softfail') warn.push('SPF reports ' + auth.spf + '.');
    if (auth.dkim === 'fail') warn.push('DKIM reports fail.');
    if (auth.dmarc === 'fail') warn.push('DMARC reports fail.');
    if (!received.length) warn.push('No Received headers — the routing history is missing.');
    if (!msgId) warn.push('No Message-ID header.');
    if (warn.length) { lines.push(''); lines.push('Findings'); warn.forEach(function (w) { lines.push('  • ' + w); }); }
    out('od-emlhdr-out', lines.join('\n'));
  }
  window.odEmailHeaderAnalyze = analyzeEmailHeaders;

  /* ---------------- DNS-over-HTTPS resolver comparison ---------------- */
  function reversePtr(name) {
    if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(name)) return name;
    return name.split('.').reverse().join('.') + '.in-addr.arpa';
  }
  function dohAnswerSummary(json) {
    if (!json) return { status: '—', flags: '', rows: [], keys: [], rcode: -1 };
    var rows = (json.Answer || []).map(function (a) {
      return 'type ' + a.type + ' · ttl ' + a.TTL + ' · ' + a.data;
    });
    var keys = (json.Answer || []).map(function (a) { return a.type + '|' + String(a.data).toLowerCase(); });
    return { status: json.Status === 0 ? 'NOERROR' : String(json.Status), flags: json.AD ? 'AD (DNSSEC validated)' : 'AD not set', rows: rows, keys: keys, rcode: json.Status };
  }
  async function dohCompare() {
    var input = $('od-doh-input'), typeEl = $('od-doh-type');
    if (!input) return;
    var raw = input.value.trim();
    if (!raw) { out('od-doh-out', 'Enter a domain or IP first.'); return; }
    var type = (typeEl && typeEl.value) || 'A';
    var name = raw;
    if (type === 'PTR') name = reversePtr(raw);
    if (type !== 'PTR' && isIp(name) && type !== 'A' && type !== 'AAAA') { out('od-doh-out', 'Use a domain name for ' + type + ' lookups.'); return; }
    loading('od-doh-out');
    var q = 'name=' + encodeURIComponent(name) + '&type=' + encodeURIComponent(type);
    var sources = [
      { name: 'Google Public DNS', url: 'https://dns.google/resolve?' + q },
      { name: 'Cloudflare 1.1.1.1', url: 'https://cloudflare-dns.com/dns-query?' + q }
    ];
    try {
      var results = await Promise.all(sources.map(async function (s) {
        var started = Date.now();
        try {
          var json = await fetchJson(s.url, { headers: { Accept: 'application/dns-json' }, cache: 'no-store' });
          return Object.assign({ name: s.name, ms: Date.now() - started, ok: true }, dohAnswerSummary(json));
        } catch (e) {
          return { name: s.name, ms: Date.now() - started, ok: false, error: (e && e.message) || String(e), rows: [] };
        }
      }));
      var lines = ['Query: ' + name + '  (' + type + ')', ''];
      results.forEach(function (r) {
        lines.push(r.name + ' — ' + (r.ok ? r.status + (r.flags ? ' · ' + r.flags : '') : 'unavailable: ' + r.error) + ' · ' + r.ms + ' ms');
        if (r.rows.length) r.rows.forEach(function (row) { lines.push('    ' + row); });
        else if (r.ok) lines.push('    (no answer records)');
        lines.push('');
      });
      var live = results.filter(function (r) { return r.ok; });
      var sets = live.map(function (r) { return (r.keys || []).slice().sort().join('\n'); });
      if (live.length > 1) {
        var same = sets.every(function (s) { return s === sets[0]; });
        lines.push(same ? 'Result: reachable resolvers agree on the answer records.' : 'Result: resolvers disagree — review the answer sets above.');
      }
      out('od-doh-out', lines.join('\n'));
    } catch (e) { fail('od-doh-out', e); }
  }
  window.odDohCompare = dohCompare;

  /* ---------------- GLEIF ownership chain ---------------- */
  function gleifName(rec) {
    var a = rec && rec.attributes, e = a && a.entity;
    return (e && e.legalName && e.legalName.name) || rec.id;
  }
  async function gleifRecord(lei) {
    var r = await fetchJson('https://api.gleif.org/api/v1/lei-records/' + encodeURIComponent(lei));
    return r && r.data;
  }
  async function gleifRel(lei, kind) {
    try {
      var r = await fetchJson('https://api.gleif.org/api/v1/lei-records/' + encodeURIComponent(lei) + '/' + kind);
      var rel = r && r.data && r.data.attributes && r.data.attributes.relationship;
      return rel && rel.endNode && rel.endNode.id ? rel.endNode.id : null;
    } catch (e) { return null; }
  }
  async function gleifResolve(query) {
    if (/^[0-9A-Z]{20}$/i.test(query)) return query.toUpperCase();
    var r = await fetchJson('https://api.gleif.org/api/v1/lei-records?filter%5Bentity.legalName%5D=' + encodeURIComponent(query) + '&page%5Bsize%5D=5');
    var list = (r && r.data) || [];
    if (!list.length) return null;
    var want = query.toLowerCase().trim();
    var exact = list.filter(function (rec) { return String(gleifName(rec)).toLowerCase().trim() === want; })[0];
    return (exact || list[0]).id;
  }
  async function ownershipChain() {
    var input = $('od-own-input');
    if (!input) return;
    var q = input.value.trim();
    if (!q) { out('od-own-out', 'Enter a company name or LEI first.'); return; }
    loading('od-own-out');
    try {
      var lei = await gleifResolve(q);
      if (!lei) { out('od-own-out', 'No LEI record found for "' + q + '".'); return; }
      var lines = ['Ownership chain', ''], seen = {};
      var chainNodes = [], chainEdges = [];
      var current = lei;
      for (var depth = 0; depth < 8; depth++) {
        if (!current || seen[current]) break;
        seen[current] = true;
        var rec = await gleifRecord(current);
        if (!rec) break;
        var a = rec.attributes || {}, ent = a.entity || {};
        var meta = [ent.status, ent.jurisdiction, ent.legalAddress && ent.legalAddress.country].filter(Boolean).join(' · ');
        var cname = gleifName(rec);
        chainNodes.push({ lei: current, name: cname });
        lines.push((depth === 0 ? 'Entity: ' : 'Parent: ') + cname + '  [' + current + ']' + (meta ? '  (' + meta + ')' : ''));
        var parent = await gleifRel(current, 'ultimate-parent-relationship');
        var direct = await gleifRel(current, 'direct-parent-relationship');
        var next = parent || direct;
        if (!next) { lines.push('  → no parent relationship in GLEIF'); break; }
        chainEdges.push({ from: cname, to: next });
        lines.push('  → ' + (parent ? 'ultimate' : 'direct') + ' parent'); 
        current = next;
      }
      lines.push('');
      var childResp = await fetchJson('https://api.gleif.org/api/v1/lei-records/' + encodeURIComponent(lei) + '/direct-children?page%5Bsize%5D=15');
      var children = (childResp && childResp.data) || [];
      lines.push('Direct children in GLEIF: ' + children.length + (childResp && childResp.meta && childResp.meta.pagination ? ' of ' + childResp.meta.pagination.total : ''));
      children.slice(0, 15).forEach(function (c) { lines.push('  • ' + gleifName(c) + '  [' + c.id + ']'); chainNodes.push({ lei: c.id, name: gleifName(c) }); });
      chainNodes = chainNodes.filter(function (n, i, arr) { return arr.map(function (x) { return x.lei; }).indexOf(n.lei) === i; });
      window.__odOwnLastChain = { nodes: chainNodes, edges: chainEdges, children: children.map(function (c) { return c.id; }) };
      out('od-own-out', lines.join('\n'));
    } catch (e) { fail('od-own-out', e); }
  }
  window.odOwnershipChain = ownershipChain;
  /* v9.704: send the GLEIF ownership chain to the entity graph (org nodes + parent relations) */
  window.odOwnershipToGraph = function () {
    var data = window.__odOwnLastChain;
    if (!data || !data.nodes || !data.nodes.length) { out('od-own-out', 'Run the ownership lookup first.'); return null; }
    var g = {}; try { g = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{}') || {}; } catch (e) { g = {}; }
    g.nodes = Array.isArray(g.nodes) ? g.nodes : []; g.edges = Array.isArray(g.edges) ? g.edges : [];
    function byName(name) {
      var want = String(name || '').toLowerCase();
      var ex = g.nodes.filter(function (n) { return String(n.name || '').toLowerCase() === want; })[0];
      if (ex) return ex;
      var n = { id: 'er_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), name: String(name || '').slice(0, 180), type: 'org', notes: 'GLEIF ownership chain', createdAt: new Date().toISOString() };
      g.nodes.push(n); return n;
    }
    var ids = {};
    data.nodes.forEach(function (x) { ids[x.lei] = byName(x.name); });
    var added = 0;
    data.edges.forEach(function (e) {
      var from = ids[e.from] || byName(e.from), to = ids[e.to];
      if (!to) to = g.nodes.filter(function (n) { return n.name && String(n.name).toLowerCase() === String(e.to).toLowerCase(); })[0] || { id: 'er_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), name: 'LEI ' + e.to, type: 'org', notes: 'GLEIF parent', createdAt: new Date().toISOString() };
      if (!g.nodes.some(function (n) { return n.id === to.id; })) g.nodes.push(to);
      if (!g.edges.some(function (z) { return z.from === from.id && z.to === to.id; })) {
        g.edges.push({ id: 'rel_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5), from: from.id, to: to.id, label: 'parent', createdAt: new Date().toISOString() });
        added++;
      }
    });
    try { localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: g.nodes, edges: g.edges, updatedAt: new Date().toISOString() })); } catch (e) { }
    if (typeof window.huginERRender === 'function') { try { window.huginERRender(); } catch (e) { } }
    out('od-own-out', 'Ownership chain sent to the graph: ' + data.nodes.length + ' entity node(s), ' + added + ' new parent relation(s).');
    return { nodes: data.nodes.length, edges: added };
  };

  /* ---------------- PDF metadata (local) ---------------- */
  function decodePdfString(raw) {
    if (!raw) return '';
    if (raw[0] === '<') {
      var hex = raw.slice(1, -1).replace(/\s+/g, '');
      if (hex.length % 2) hex += '0';
      var bytes = [];
      for (var i = 0; i < hex.length; i += 2) bytes.push(parseInt(hex.substr(i, 2), 16) || 0);
      if (bytes[0] === 0xFE && bytes[1] === 0xFF) {
        var s = '';
        for (var j = 2; j + 1 < bytes.length; j += 2) s += String.fromCharCode((bytes[j] << 8) | bytes[j + 1]);
        return s;
      }
      return bytes.map(function (b) { return String.fromCharCode(b); }).join('');
    }
    var v = raw.slice(1, -1);
    v = v.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, function (m, x) {
      if (/^[0-7]+$/.test(x)) return String.fromCharCode(parseInt(x, 8));
      return ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' })[x] || x;
    });
    return v;
  }
  function pdfDate(s) {
    var m = String(s || '').match(/D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?/);
    if (!m) return s || '';
    return [m[1], m[2] || '01', m[3] || '01'].join('-') + (m[4] ? ' ' + [m[4], m[5] || '00', m[6] || '00'].join(':') : '');
  }
  function pdfInfoValue(text, key) {
    var re = new RegExp('/' + key + '\\s*(\\((?:\\\\.|[^\\\\)])*\\)|<[0-9A-Fa-f\\s]+>)');
    var m = text.match(re);
    return m ? decodePdfString(m[1]).trim() : '';
  }
  function xmpValue(text, tag) {
    var re = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>', 'i');
    var m = text.match(re);
    if (!m) return '';
    var inner = m[1].replace(/<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/gi, ' $1 ');
    return inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  async function pdfMetadata(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    out('od-pdfmeta-out', 'Reading ' + f.name + '…');
    try {
      var buf = await f.arrayBuffer();
      var text = new TextDecoder('latin1').decode(new Uint8Array(buf));
      var version = (text.match(/%PDF-(\d\.\d)/) || [])[1] || 'unknown';
      var lines = ['File: ' + f.name, 'Size: ' + (f.size / 1024).toFixed(1) + ' KB', 'PDF version: ' + version, 'SHA-256: ' + (await sha256(buf)), ''];
      lines.push('Document info');
      [['Title', 'Title'], ['Author', 'Author'], ['Subject', 'Subject'], ['Keywords', 'Keywords'], ['Creator', 'Creator'], ['Producer', 'Producer']].forEach(function (p) {
        var v = pdfInfoValue(text, p[1]);
        if (v) lines.push('  ' + p[0] + ': ' + v);
      });
      var created = pdfInfoValue(text, 'CreationDate'), modified = pdfInfoValue(text, 'ModDate');
      if (created) lines.push('  Created: ' + pdfDate(created));
      if (modified) lines.push('  Modified: ' + pdfDate(modified));
      if (!/\/Title|\/Author|\/Producer/.test(text)) lines.push('  (no uncompressed Info dictionary found — it may be stored in an object stream)');
      lines.push('');
      var xmp = '';
      var x1 = text.indexOf('<x:xmpmeta'), x2 = text.indexOf('</x:xmpmeta>');
      if (x1 >= 0 && x2 > x1) xmp = text.slice(x1, x2 + 12);
      if (xmp) {
        lines.push('XMP');
        [['dc:title', 'Title'], ['dc:creator', 'Creator'], ['xmp:CreateDate', 'Created'], ['xmp:ModifyDate', 'Modified'], ['xmp:CreatorTool', 'Creator tool'], ['pdf:Producer', 'Producer'], ['photoshop:City', 'City'], ['photoshop:Country', 'Country'], ['exif:GPSLatitude', 'GPS latitude'], ['exif:GPSLongitude', 'GPS longitude']].forEach(function (p) {
          var v = xmpValue(xmp, p[0]);
          if (v) lines.push('  ' + p[1] + ': ' + v);
        });
      } else lines.push('XMP: no uncompressed XMP packet found.');
      lines.push('');
      var pages = (text.match(/\/Type\s*\/Page(?![s])/g) || []).length;
      lines.push('Structure');
      lines.push('  Page objects found: ' + pages);
      var flags = [
        ['Encryption', /\/Encrypt\b/], ['AcroForm', /\/AcroForm\b/], ['JavaScript', /\/JavaScript\b|\/JS\b/],
        ['Embedded files', /\/EmbeddedFile\b/], ['Digital signature', /\/ByteRange\b/], ['Launch action', /\/Launch\b/],
        ['Rich media', /\/RichMedia\b/], ['Linearized', /\/Linearized\b/]
      ];
      flags.forEach(function (fl) { if (fl[1].test(text)) lines.push('  ' + fl[0] + ': yes'); });
      out('od-pdfmeta-out', lines.join('\n'));
    } catch (e) { fail('od-pdfmeta-out', e); }
  }
  window.odPdfMeta = pdfMetadata;

  /* ---------------- Perceptual image hashes (local) ---------------- */
  function loadBitmap(file) {
    if (window.createImageBitmap) return createImageBitmap(file);
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Unsupported image')); };
      img.src = url;
    });
  }
  function grayMatrix(src, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'); ctx.drawImage(src, 0, 0, w, h);
    var d = ctx.getImageData(0, 0, w, h).data, g = [];
    for (var i = 0; i < w * h; i++) g.push(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
    return g;
  }
  function bitsToHex(bits) {
    var hex = '', v = 0;
    for (var i = 0; i < bits.length; i++) {
      v = (v << 1) | (bits[i] ? 1 : 0);
      if ((i + 1) % 4 === 0) { hex += v.toString(16); v = 0; }
    }
    if (bits.length % 4) hex += v.toString(16);
    return hex;
  }
  function aHash(src) {
    var g = grayMatrix(src, 8, 8), avg = g.reduce(function (a, b) { return a + b; }, 0) / g.length;
    return bitsToHex(g.map(function (x) { return x > avg; }));
  }
  function dHash(src) {
    var g = grayMatrix(src, 9, 8), bits = [];
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) bits.push(g[y * 9 + x] > g[y * 9 + x + 1]);
    return bitsToHex(bits);
  }
  function dctMatrix(g, n) {
    var cos = [], out = [];
    for (var u = 0; u < n; u++) { cos[u] = []; for (var x = 0; x < n; x++) cos[u][x] = Math.cos(((2 * x + 1) * u * Math.PI) / (2 * n)); }
    for (var v = 0; v < n; v++) {
      out[v] = [];
      for (var w = 0; w < n; w++) {
        var sum = 0;
        for (var y = 0; y < n; y++) for (var xx = 0; xx < n; xx++) sum += g[y * n + xx] * cos[w][xx] * cos[v][y];
        var cu = w === 0 ? 1 / Math.sqrt(2) : 1, cv = v === 0 ? 1 / Math.sqrt(2) : 1;
        out[v][w] = 0.25 * cu * cv * sum;
      }
    }
    return out;
  }
  function pHash(src) {
    var g = grayMatrix(src, 32, 32), d = dctMatrix(g, 32), vals = [];
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) if (!(x === 0 && y === 0)) vals.push(d[y][x]);
    var sorted = vals.slice().sort(function (a, b) { return a - b; });
    var med = sorted[Math.floor(sorted.length / 2)];
    var bits = [];
    for (var yy = 0; yy < 8; yy++) for (var xx = 0; xx < 8; xx++) if (!(xx === 0 && yy === 0)) bits.push(d[yy][xx] > med);
    return bitsToHex(bits);
  }
  function hamming(a, b) {
    if (!a || !b) return null;
    var n1 = BigInt('0x' + a), n2 = BigInt('0x' + b), x = n1 ^ n2, c = 0;
    while (x) { c += Number(x & 1n); x >>= 1n; }
    return c;
  }
  async function imageHashes(input) {
    var files = Array.prototype.slice.call(input.files || []);
    if (!files.length) return;
    var lines = [], first = null;
    out('od-imghash-out', 'Analysing ' + files.length + ' image' + (files.length === 1 ? '' : 's') + '…');
    try {
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        var src = await loadBitmap(f);
        var a = aHash(src), d = dHash(src), p = pHash(src);
        var buf = await f.arrayBuffer();
        if (i === 0) first = d;
        lines.push(f.name + (f.size ? '  (' + (f.size / 1024).toFixed(1) + ' KB)' : ''));
        lines.push('  aHash: ' + a);
        lines.push('  dHash: ' + d);
        lines.push('  pHash: ' + p);
        lines.push('  SHA-256: ' + (await sha256(buf)));
        if (first && i > 0) lines.push('  dHash distance to first: ' + hamming(first, d) + ' / 64');
        lines.push('');
      }
      lines.push('Distances close to 0–8 indicate near-duplicates or re-encoded copies; above ~20 is usually a different image.');
      out('od-imghash-out', lines.join('\n'));
    } catch (e) { fail('od-imghash-out', e); }
  }
  window.odImageHash = imageHashes;

  /* ---------------- Favicon hash ---------------- */
  function murmur3(str, seed) {
    var h1 = seed | 0, c1 = 0xcc9e2d51, c2 = 0x1b873593, i = 0, len = str.length, k1;
    function rotl(x, r) { return (x << r) | (x >>> (32 - r)); }
    for (; i + 4 <= len; i += 4) {
      k1 = (str.charCodeAt(i) & 0xff) | ((str.charCodeAt(i + 1) & 0xff) << 8) | ((str.charCodeAt(i + 2) & 0xff) << 16) | ((str.charCodeAt(i + 3) & 0xff) << 24);
      k1 = Math.imul(k1, c1); k1 = rotl(k1, 15); k1 = Math.imul(k1, c2);
      h1 ^= k1; h1 = rotl(h1, 13); h1 = (Math.imul(h1, 5) + 0xe6546b64) | 0;
    }
    k1 = 0;
    switch (len & 3) {
      case 3: k1 ^= (str.charCodeAt(i + 2) & 0xff) << 16;
      case 2: k1 ^= (str.charCodeAt(i + 1) & 0xff) << 8;
      case 1: k1 ^= (str.charCodeAt(i) & 0xff); k1 = Math.imul(k1, c1); k1 = rotl(k1, 15); k1 = Math.imul(k1, c2); h1 ^= k1;
    }
    h1 ^= len; h1 ^= h1 >>> 16; h1 = Math.imul(h1, 0x85ebca6b); h1 ^= h1 >>> 13; h1 = Math.imul(h1, 0xc2b2ae35); h1 ^= h1 >>> 16;
    return h1 | 0;
  }
  function b64Lines(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/(.{76})/g, '$1\n') + '\n';
  }
  function faviconTargets(raw) {
    var u = raw.trim();
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    var url = new URL(u);
    var base = url.origin + '/';
    if (/\.(ico|png|svg|jpg|jpeg|gif|webp)$/i.test(url.pathname)) return [url.href];
    return [new URL('/favicon.ico', base).href];
  }
  async function fetchProxied(url) {
    var fn = (typeof window.odFetch === 'function') ? window.odFetch : fetch;
    try { return await fn(url, { cache: 'no-store' }); } catch (e) { /* try proxy below */ }
    var p = ($('api-proxy-url') || {}).value || '';
    p = String(p).trim();
    if (!p) throw new Error('The site blocks direct browser access. Add a CORS proxy in API & Proxy and try again.');
    return fn(p + encodeURIComponent(url), { cache: 'no-store' });
  }
  async function faviconHash() {
    var input = $('od-favicon-input');
    if (!input) return;
    var raw = input.value.trim();
    if (!raw) { out('od-favicon-out', 'Enter a domain or favicon URL first.'); return; }
    loading('od-favicon-out');
    try {
      var urls = faviconTargets(raw), lines = [], done = false;
      for (var i = 0; i < urls.length && !done; i++) {
        try {
          var r = await fetchProxied(urls[i]);
          if (!r.ok) { lines.push(urls[i] + ' → HTTP ' + r.status); continue; }
          var buf = await r.arrayBuffer();
          var ct = r.headers.get('content-type') || 'unknown';
          var b64 = b64Lines(buf);
          var mmh3 = murmur3(b64, 0);
          lines.push('Favicon: ' + urls[i]);
          lines.push('Content-Type: ' + ct);
          lines.push('Size: ' + buf.byteLength + ' bytes');
          lines.push('MMH3 (Shodan): ' + mmh3);
          lines.push('SHA-256: ' + (await sha256(buf)));
          lines.push('Base64 (first 120 chars): ' + b64.replace(/\n/g, '').slice(0, 120));
          done = true;
        } catch (e) { lines.push(urls[i] + ' → ' + ((e && e.message) || e)); }
      }
      if (!done && !lines.length) lines.push('Could not read a favicon. Try the direct image URL or configure the CORS proxy.');
      out('od-favicon-out', lines.join('\n'));
    } catch (e) { fail('od-favicon-out', e); }
  }
  window.odFaviconHash = faviconHash;

  /* ---------------- Image redaction (local) ---------------- */
  var RED = { img: null, boxes: [], drag: null, canvas: null, ctx: null, url: '' };
  function redraw() {
    if (!RED.canvas || !RED.img) return;
    var c = RED.canvas, ctx = RED.ctx;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(RED.img, 0, 0, c.width, c.height);
    ctx.fillStyle = '#000';
    RED.boxes.forEach(function (b) { ctx.fillRect(b.x, b.y, b.w, b.h); });
    if (RED.drag) {
      ctx.strokeStyle = '#f87171'; ctx.lineWidth = 2;
      ctx.strokeRect(RED.drag.x, RED.drag.y, RED.drag.w, RED.drag.h);
    }
  }
  function redactPoint(ev) {
    var c = RED.canvas, rect = c.getBoundingClientRect();
    var x = (ev.clientX - rect.left) * (c.width / rect.width);
    var y = (ev.clientY - rect.top) * (c.height / rect.height);
    return { x: Math.max(0, Math.min(c.width, x)), y: Math.max(0, Math.min(c.height, y)) };
  }
  async function redactLoad(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    var canvas = $('od-redact-canvas'), wrap = $('od-redact-wrap');
    if (!canvas) return;
    try {
      var src = await loadBitmap(f);
      var max = 900, scale = Math.min(1, max / src.width);
      canvas.width = Math.max(1, Math.round(src.width * scale));
      canvas.height = Math.max(1, Math.round(src.height * scale));
      RED.img = src; RED.boxes = []; RED.drag = null; RED.canvas = canvas; RED.ctx = canvas.getContext('2d');
      if (wrap) wrap.hidden = false;
      redraw();
      out('od-redact-status', 'Loaded ' + f.name + ' · ' + src.width + '×' + src.height + ' px. Drag to draw black boxes, then save.');
      canvas.onpointerdown = function (ev) {
        ev.preventDefault(); canvas.setPointerCapture(ev.pointerId);
        var p = redactPoint(ev); RED.drag = { x: p.x, y: p.y, w: 0, h: 0, sx: p.x, sy: p.y }; redraw();
      };
      canvas.onpointermove = function (ev) {
        if (!RED.drag) return;
        var p = redactPoint(ev), d = RED.drag;
        d.x = Math.min(d.sx, p.x); d.y = Math.min(d.sy, p.y); d.w = Math.abs(p.x - d.sx); d.h = Math.abs(p.y - d.sy);
        redraw();
      };
      canvas.onpointerup = function () {
        if (!RED.drag) return;
        var d = RED.drag; RED.drag = null;
        if (d.w > 3 && d.h > 3) RED.boxes.push({ x: d.x, y: d.y, w: d.w, h: d.h });
        redraw();
        out('od-redact-status', RED.boxes.length + ' redaction box' + (RED.boxes.length === 1 ? '' : 'es') + '. Save when ready — the export is re-encoded and metadata is stripped.');
      };
    } catch (e) { out('od-redact-status', 'Could not load the image: ' + ((e && e.message) || e)); }
  }
  function redactUndo() { RED.boxes.pop(); redraw(); out('od-redact-status', RED.boxes.length + ' box(es) left.'); }
  function redactClear() { RED.boxes = []; RED.drag = null; redraw(); out('od-redact-status', 'All boxes cleared.'); }
  function redactSave() {
    if (!RED.img) { out('od-redact-status', 'Load an image first.'); return; }
    var o = document.createElement('canvas'); o.width = RED.img.width; o.height = RED.img.height;
    var ctx = o.getContext('2d'); ctx.drawImage(RED.img, 0, 0);
    var sx = o.width / RED.canvas.width, sy = o.height / RED.canvas.height;
    ctx.fillStyle = '#000';
    RED.boxes.forEach(function (b) { ctx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy); });
    o.toBlob(function (blob) {
      if (!blob) { out('od-redact-status', 'Export failed.'); return; }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'hugin-redacted.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      out('od-redact-status', 'Saved hugin-redacted.png at full resolution.');
    }, 'image/png');
  }
  window.odRedactLoad = redactLoad;
  window.odRedactUndo = redactUndo;
  window.odRedactClear = redactClear;
  window.odRedactSave = redactSave;

  /* ---------------- Optional OCR via the browser's native detector ---------------- */
  async function ocrImage(input) {
    var f = input.files && input.files[0];
    if (!f) return;
    out('od-ocr-out', 'Reading ' + f.name + '…');
    try {
      var src = await loadBitmap(f);
      var c = document.createElement('canvas');
      c.width = src.width; c.height = src.height;
      c.getContext('2d').drawImage(src, 0, 0);
      var TD = window.TextDetector || (typeof TextDetector !== 'undefined' ? TextDetector : null);
      if (!TD) {
        out('od-ocr-out', 'This browser does not expose the native TextDetector API, so no OCR engine is available.\n\nHugin ships as a single offline HTML file with no bundled OCR model. The feature activates automatically in browsers that provide TextDetector (mainly ChromeOS and some Android builds).');
        return;
      }
      var found = await new TD().detect(c);
      if (!found.length) { out('od-ocr-out', 'No text detected in ' + f.name + '.'); return; }
      var lines = ['OCR: ' + f.name, 'Blocks: ' + found.length, ''];
      found.forEach(function (b, i) {
        var box = b.boundingBox || {};
        lines.push((i + 1) + '. "' + String(b.rawValue || '').trim() + '"' + (box.width ? '  (' + Math.round(box.width) + '×' + Math.round(box.height) + ' px)' : ''));
      });
      out('od-ocr-out', lines.join('\n'));
    } catch (e) { fail('od-ocr-out', e); }
  }
  window.odOcrImage = ocrImage;

  /* ---------------- English labels for the new presets ---------------- */
  var OD2_I18N_EN = {
    'grp-patents': 'Patents & IP',
    'grp-parliament': 'Parliaments & politics',
    'grp-supply': 'Supply chain & packages',
    'opt-patent-google': 'Google Patents',
    'opt-patent-uspto': 'USPTO patent search',
    'opt-patent-epo': 'Espacenet (EPO)',
    'opt-patent-wipo': 'WIPO PATENTSCOPE',
    'opt-patent-lens': 'Lens.org',
    'opt-patent-fpo': 'FreePatentsOnline',
    'opt-patent-claims': 'Patent claims text',
    'opt-patent-pdf': 'Patent PDF documents',
    'opt-patent-assignee': 'Assignee / applicant fields',
    'opt-patent-trademark-us': 'USPTO trademarks',
    'opt-patent-trademark-eu': 'EUIPO trademarks',
    'opt-patent-copyright': 'US Copyright Office',
    'opt-patent-dmca': 'Lumen DMCA notices',
    'opt-patent-infringement': 'Patent infringement filings',
    'opt-pol-hansard': 'UK Hansard',
    'opt-pol-uk-parliament': 'UK Parliament papers',
    'opt-pol-us-congress': 'US Congress bills',
    'opt-pol-us-govinfo': 'US GovInfo records',
    'opt-pol-eu-parliament': 'European Parliament',
    'opt-pol-oireachtas': 'Oireachtas (Ireland)',
    'opt-pol-bundestag': 'Bundestag (Germany)',
    'opt-pol-assemblee': 'Assemblée nationale (France)',
    'opt-pol-congreso': 'Congreso de los Diputados (Spain)',
    'opt-pol-folketing': 'Folketinget (Denmark)',
    'opt-pol-storting': 'Stortinget (Norway)',
    'opt-pol-riksdag': 'Riksdagen (Sweden)',
    'opt-pol-australia': 'Australian Parliament',
    'opt-pol-canada': 'House of Commons (Canada)',
    'opt-pol-lobby': 'Lobby registers',
    'opt-pol-pecuniary': 'MP interests & donations',
    'opt-supply-npm': 'npm packages',
    'opt-supply-pypi': 'PyPI packages',
    'opt-supply-crates': 'Rust crates',
    'opt-supply-maven': 'Maven artifacts',
    'opt-supply-nuget': 'NuGet packages',
    'opt-supply-rubygems': 'RubyGems',
    'opt-supply-packagist': 'Packagist (PHP)',
    'opt-supply-go': 'Go modules',
    'opt-supply-osv': 'OSV advisories',
    'opt-supply-sbom': 'SBOM files',
    'opt-supply-lockfile': 'Dependency lockfiles',
    'opt-supply-requirements': 'requirements.txt',
    'opt-supply-dockerfile': 'Dockerfiles',
    'opt-supply-dependabot': 'Dependabot configs',
    'opt-supply-ghsa': 'GitHub advisories',
    'opt-supply-slsa': 'SLSA provenance',
    'opt-ac-nasa-ads': 'NASA ADS (astrophysics)',
    'opt-ac-pmc': 'PubMed Central full text',
    'opt-ac-datacite': 'DataCite metadata API',
    'opt-ac-software-heritage': 'Software Heritage archive',
    'opt-ac-retraction-watch': 'Retraction Watch',
    'opt-he-vaers': 'VAERS vaccine reports',
    'opt-he-faers': 'FDA adverse event reports',
    'opt-he-gho': 'WHO Global Health Observatory',
    'opt-he-nice': 'NICE guidance (UK)',
    'opt-he-tga': 'TGA (Australia)',
    'opt-env-eea': 'European Environment Agency',
    'opt-env-unep': 'UN Environment Programme',
    'opt-env-wri': 'World Resources Institute',
    'opt-env-ipcc': 'IPCC reports',
    'opt-env-ramsar': 'Ramsar wetlands',
    'opt-trans-icao': 'ICAO documents',
    'opt-trans-iata': 'IATA publications',
    'opt-trans-gisis': 'IMO GISIS registry',
    'opt-trans-mpa': 'Singapore MPA notices',
    'opt-trans-uscg': 'USCG PSIX vessels',
    'opt-sanc-uk-psc': 'UK PSC register',
    'opt-sanc-sec-13f': 'SEC 13F holdings',
    'opt-sanc-sec-proxy': 'SEC proxy statements',
    'opt-sanc-annualreports': 'AnnualReports.com'
  };
  try {
    if (typeof translations !== 'undefined' && translations.en) Object.assign(translations.en, OD2_I18N_EN);
  } catch (e) { /* dictionary unavailable – markup already carries English text */ }

  /* ---------------- Curated quick packs ---------------- */
  var OD2_PACKS = {
    corporate: {
      label: 'Corporate due diligence',
      fields: { 'dork-keywords': '"beneficial owner" OR "annual report" OR "registration number"', 'dork-filetype': 'pdf' }
    },
    breach: {
      label: 'Breach & leak triage',
      fields: { 'dork-keywords': '"combolist" OR "data breach" OR "leaked database"', 'dork-filetype': 'txt' }
    },
    media: {
      label: 'Media verification',
      fields: { 'dork-keywords': '"geolocation" OR "chronolocation" OR "image verification"', 'dork-filetype': 'pdf' }
    },
    supply: {
      label: 'Supply-chain audit',
      fields: { 'dork-keywords': '"package-lock.json" OR "requirements.txt" OR "go.sum"', 'dork-intext': 'dependencies' }
    },
    politics: {
      label: 'Political finance',
      fields: { 'dork-keywords': '"register of interests" OR "political donations" OR lobbying', 'dork-filetype': 'pdf' }
    },
    patents: {
      label: 'Patent landscape',
      fields: { 'dork-site': 'patents.google.com', 'dork-intext': 'Assignee', 'dork-keywords': 'claims' }
    }
  };
  var OD2_PACK_CLEAR = ['dork-filetype', 'dork-inurl', 'dork-intitle', 'dork-intext', 'dork-keywords', 'dork-inanchor',
    'dork-numrange', 'dork-after', 'dork-before', 'dork-allintitle', 'dork-allinurl', 'dork-allintext',
    'dork-exclude-intitle', 'dork-exclude-intext', 'dork-exclude-filetype', 'dork-exclude-words', 'dork-imgsize', 'dork-or', 'dork-site'];
  function applyPackFields(fields) {
    if (!fields) return;
    var additive = document.getElementById('preset-additive');
    var add = !!(additive && additive.checked);
    if (!add) {
      OD2_PACK_CLEAR.forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
      var lic = document.getElementById('dork-license'); if (lic) lic.selectedIndex = 0;
      var sub = document.getElementById('dork-subdomains'); if (sub) sub.checked = false;
    }
    Object.keys(fields).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var val = String(fields[id]);
      if (add && el.value && el.value.trim()) {
        if (el.value.indexOf(val) < 0) el.value = el.value.trim() + ' ' + val;
      } else {
        el.value = val;
      }
    });
  }
  function odCuratedPackApply(sel) {
    var key = sel && sel.value;
    if (!key) return;
    var pack = OD2_PACKS[key];
    if (!pack) return;
    applyPackFields(pack.fields);
    if (typeof updateDork === 'function') updateDork();
    if (typeof odToast === 'function') odToast('Applied pack: ' + pack.label, 'ok');
    sel.value = '';
  }
  window.odCuratedPackApply = odCuratedPackApply;

})();
