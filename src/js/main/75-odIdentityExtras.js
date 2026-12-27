/* v9.722: Identity extras - crypto multi-address clustering, alias/transliteration screening helper, person profile timeline. */
(function () {
  'use strict';
  var CK = 'hugin_case_management_v1', LK = 'hugin_invest_link_v1', EVK = 'hugin_evidence_library_v1';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function cut(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function fmt(ts) { try { var d = new Date(ts); if (isNaN(d.getTime())) return ''; return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; } catch (e) { return ''; } }

  /* ================= 1. Crypto multi-address ================= */
  function parseCryptoInput(raw) {
    var out = [], seen = {};
    String(raw || '').replace(/\b(btc|bitcoin|eth|ethereum)\s*:\s*/gi, '$1:').split(/[\s,;]+/).forEach(function (tok) {
      var t = tok.trim(); if (!t) return;
      var chain = '', addr = t;
      var m = t.match(/^(btc|bitcoin|eth|ethereum):(.+)$/i);
      if (m) { chain = /btc|bitcoin/i.test(m[1]) ? 'btc' : 'eth'; addr = m[2]; }
      else if (/^0x[a-fA-F0-9]{40}$/.test(t)) chain = 'eth';
      else if (/^(?:bc1[a-zA-HJ-NP-Z0-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(t)) chain = 'btc';
      if (!chain) return;
      if (chain === 'eth' && !/^0x[a-fA-F0-9]{40}$/.test(addr)) return;
      var key = chain + ':' + addr.toLowerCase(); if (seen[key]) return; seen[key] = 1;
      out.push({ chain: chain, address: addr });
    });
    return out;
  }
  function amountText(chain, v) {
    var n = Number(v) || 0;
    if (chain === 'btc') return (n / 1e8).toFixed(8) + ' BTC';
    return (n / 1e18).toFixed(6) + ' ETH';
  }
  function parseDashboard(chain, addr, j) {
    var data = (j && j.data && typeof j.data === 'object') ? j.data : j || {};
    var entry = null, keyFound = '';
    if (data[addr]) { entry = data[addr]; keyFound = addr; }
    else { var keys = Object.keys(data); for (var i = 0; i < keys.length; i++) { var e = data[keys[i]]; if (e && typeof e === 'object' && (e.address || e.transactions || e.calls)) { entry = e; keyFound = keys[i]; break; } } }
    if (!entry) throw new Error('No dashboard data for address');
    var a = entry.address && typeof entry.address === 'object' ? entry.address : {};
    var txsRaw = Array.isArray(entry.transactions) ? entry.transactions : (Array.isArray(j && j.transactions) ? j.transactions : []);
    var txs = txsRaw.map(function (t) { return typeof t === 'string' ? { hash: t } : { hash: String((t && (t.hash || t.transaction_hash || t.id)) || ''), time: t && (t.time || t.block_time) || '', value: t && (t.balance_change != null ? t.balance_change : t.value) }; }).filter(function (t) { return t.hash; });
    var txCount = Number(a.transaction_count != null ? a.transaction_count : (a.tx_count != null ? a.tx_count : txs.length)) || 0;
    return { chain: chain, address: addr, balance: Number(a.balance) || 0, received: Number(a.received) || 0, spent: Number(a.spent) || 0, txCount: txCount, txs: txs };
  }
  async function fetchAddress(chain, addr) {
    var apiChain = chain === 'btc' ? 'bitcoin' : 'ethereum';
    var url = 'https://api.blockchair.com/' + apiChain + '/dashboards/address/' + encodeURIComponent(addr) + '?transaction_details=true';
    var res = await fetch(url, { cache: 'no-store' });
    if (!res || !res.ok) throw new Error('Blockchair HTTP ' + (res ? res.status : '?'));
    return parseDashboard(chain, addr, await res.json());
  }
  function clusterAddresses(rows) {
    var parent = rows.map(function (_, i) { return i; });
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function union(a, b) { var ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; }
    var byTx = {}, links = [];
    rows.forEach(function (r, i) { (r.txs || []).forEach(function (t) { var h = String(t.hash || '').toLowerCase(); if (!h) return; if (byTx[h] == null) byTx[h] = i; else if (byTx[h] !== i) { union(i, byTx[h]); links.push({ hash: t.hash, a: rows[byTx[h]].address, b: r.address, chain: r.chain }); } }); });
    var groups = {};
    rows.forEach(function (r, i) { var root = find(i); (groups[root] = groups[root] || []).push(r); });
    var clusters = Object.keys(groups).map(function (k) { return { id: '', members: groups[k] }; });
    clusters.sort(function (a, b) { return b.members.length - a.members.length || a.members[0].address.localeCompare(b.members[0].address); });
    clusters.forEach(function (c, i) { c.id = 'C' + (i + 1); c.members.forEach(function (m) { m.cluster = c.id; }); });
    var uniqLinks = [], seenL = {};
    links.forEach(function (l) { var k = l.hash + '|' + [l.a, l.b].sort().join('|'); if (seenL[k]) return; seenL[k] = 1; uniqLinks.push(l); });
    return { clusters: clusters, links: uniqLinks };
  }
  async function runCrypto(inputArg) {
    var raw = inputArg != null ? String(inputArg) : (($('od-crypto-input') || {}).value || '');
    var list = parseCryptoInput(raw);
    if (!list.length) { setStatus('od-crypto-status', 'Enter one or more BTC or ETH addresses (one per line or space separated).', true); return null; }
    var btn = $('od-crypto-run'); if (btn) btn.disabled = true;
    setStatus('od-crypto-status', 'Fetching ' + list.length + ' address' + (list.length === 1 ? '' : 'es') + ' from Blockchair…');
    try {
      var settled = await Promise.all(list.map(function (a) { return fetchAddress(a.chain, a.address).then(function (r) { return { ok: true, row: r }; }, function (e) { return { ok: false, item: a, error: String((e && e.message) || e) }; }); }));
      var rows = settled.filter(function (x) { return x.ok; }).map(function (x) { return x.row; });
      var errors = settled.filter(function (x) { return !x.ok; });
      var cl = clusterAddresses(rows);
      var result = { rows: rows, clusters: cl.clusters, links: cl.links, linksCount: cl.links.length, errors: errors, at: new Date().toISOString() };
      window._odCryptoLast = result;
      renderCrypto();
      setStatus('od-crypto-status', rows.length + ' address' + (rows.length === 1 ? '' : 'es') + ' · ' + cl.clusters.length + ' cluster' + (cl.clusters.length === 1 ? '' : 's') + ' · ' + cl.links.length + ' shared-transaction link' + (cl.links.length === 1 ? '' : 's') + (errors.length ? ' · ' + errors.length + ' failed' : ''), !rows.length);
      return result;
    } finally { if (btn) btn.disabled = false; }
  }
  function renderCrypto() {
    var box = $('od-crypto-out'); if (!box) return;
    var last = window._odCryptoLast;
    if (!last || !last.rows.length) {
      box.innerHTML = last && last.errors && last.errors.length ? last.errors.map(function (e) { return '<div class="od-idx-err">' + esc(e.item.chain + ':' + e.item.address) + ' — ' + esc(e.error) + '</div>'; }).join('') : '<div class="od-small-muted">No addresses fetched yet. Balances are shown in BTC/ETH and transactions sharing a hash are grouped into one cluster.</div>';
      return;
    }
    var h = '<div class="od-crypto-stats"><span><b>' + last.rows.length + '</b> addresses</span><span><b>' + last.clusters.length + '</b> clusters</span><span><b>' + last.linksCount + '</b> shared tx links</span></div>';
    h += '<table class="od-idx-table"><thead><tr><th>Cluster</th><th>Chain</th><th>Address</th><th>Balance</th><th>Received</th><th>Tx</th></tr></thead><tbody>' + last.rows.map(function (r) {
      return '<tr><td><span class="od-idx-cluster">' + esc(r.cluster) + '</span></td><td>' + esc(r.chain.toUpperCase()) + '</td><td class="od-idx-mono">' + esc(r.address) + '</td><td>' + esc(amountText(r.chain, r.balance)) + '</td><td>' + esc(amountText(r.chain, r.received)) + '</td><td>' + r.txCount + (r.txs.length ? ' (' + r.txs.length + ' loaded)' : '') + '</td></tr>';
    }).join('') + '</tbody></table>';
    h += '<div class="od-crypto-clusters">' + last.clusters.map(function (c) {
      return '<div class="od-crypto-cluster" data-crypto-cluster="' + esc(c.id) + '"><strong>' + esc(c.id) + '</strong><span>' + c.members.map(function (m) { return esc(m.chain + ':' + m.address); }).join(' · ') + '</span>' + (c.members.length > 1 ? '<small>linked by shared transaction hashes</small>' : '<small>no shared transactions with the other addresses</small>') + '</div>';
    }).join('') + '</div>';
    if (last.links.length) h += '<div class="od-crypto-links"><b>Shared transactions (' + last.links.length + ')</b>' + last.links.map(function (l) { return '<div><code>' + esc(l.hash) + '</code> · ' + esc(cut(l.a, 18)) + ' ↔ ' + esc(cut(l.b, 18)) + '</div>'; }).join('') + '</div>';
    if (last.errors.length) h += last.errors.map(function (e) { return '<div class="od-idx-err">' + esc(e.item.chain + ':' + e.item.address) + ' — ' + esc(e.error) + '</div>'; }).join('');
    box.innerHTML = h;
  }

  /* ================= 2. Alias & transliteration helper ================= */
  var DIACRITIC_MAP = { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss', '\u00e6': 'ae', '\u00f8': 'o', '\u00e5': 'aa', 'œ': 'oe', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ı': 'i' };
  var CYR = { 'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'і': 'i', 'ї': 'yi', 'є': 'ye', 'ґ': 'g' };
  var GRK = { 'α': 'a', 'β': 'v', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'ζ': 'z', 'η': 'i', 'θ': 'th', 'ι': 'i', 'κ': 'k', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's', 'ς': 's', 'τ': 't', 'υ': 'y', 'φ': 'f', 'χ': 'ch', 'ψ': 'ps', 'ω': 'o' };
  function stripDiacritics(s) { try { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return String(s); } }
  function translit(s) {
    var out = '';
    Array.from(String(s)).forEach(function (ch) {
      var lo = ch.toLowerCase(), lowRes = DIACRITIC_MAP[lo] || CYR[lo] || GRK[lo];
      if (lowRes != null) { out += ch === lo ? lowRes : (lowRes.charAt(0).toUpperCase() + lowRes.slice(1)); return; }
      out += ch;
    });
    return stripDiacritics(out);
  }
  function aliasVariants(name) {
    name = String(name || '').replace(/\s+/g, ' ').trim();
    if (!name) return [];
    var diac = stripDiacritics(name), tr = translit(name);
    var parts = name.split(' '), trParts = tr.split(' ');
    var rev = parts.length > 1 ? parts.slice().reverse().join(' ') : '';
    var trRev = trParts.length > 1 ? trParts.slice().reverse().join(' ') : '';
    var initials = parts.map(function (p) { return p.charAt(0).toUpperCase() + '.'; }).join(' ');
    var firstLast = parts.length > 1 ? (parts[0].charAt(0) + '. ' + parts[parts.length - 1]) : '';
    var pairs = [
      [name, 'original'], [name.toLowerCase(), 'lowercase'], [name.toUpperCase(), 'uppercase'],
      [diac, 'diacritics removed'], [diac.toLowerCase(), 'diacritics removed lowercase'],
      [tr, 'transliterated'], [tr.toLowerCase(), 'transliterated lowercase'],
      [rev, 'name order reversed'], [trRev, 'transliterated reverse'],
      [initials, 'initials'], [firstLast, 'initial + surname'],
      [parts.join('-'), 'hyphenated'], [diac.split(' ').join('-'), 'hyphenated ASCII']
    ];
    var seen = {}, out = [];
    pairs.forEach(function (p) { var v = String(p[0] || '').trim(); if (!v) return; var k = v; if (seen[k]) return; seen[k] = 1; out.push({ value: v, kind: p[1] }); });
    return out;
  }
  function aliasGenerate(nameArg) {
    var inp = $('od-alias-name'), name = String(nameArg != null ? nameArg : (inp ? inp.value : '')).trim();
    if (!name) { setStatus('od-alias-status', 'Enter a person or company name first.', true); return null; }
    var variants = aliasVariants(name);
    var links = [
      { label: 'OpenSanctions', url: 'https://www.opensanctions.org/search/?q=' + encodeURIComponent(name) },
      { label: 'OFAC Sanctions List Search', url: 'https://sanctionssearch.ofac.treas.gov/' },
      { label: 'EU Sanctions Map', url: 'https://www.sanctionsmap.eu/' },
      { label: 'Google exact', url: 'https://www.google.com/search?q=' + encodeURIComponent('"' + name + '"') },
      { label: 'Bing exact', url: 'https://www.bing.com/search?q=' + encodeURIComponent('"' + name + '"') }
    ];
    var res = { name: name, variants: variants, links: links, at: new Date().toISOString() };
    window._odAliasLast = res;
    renderAlias();
    setStatus('od-alias-status', 'Generated ' + variants.length + ' name variants for "' + name + '" (diacritics, transliteration, reorder, initials, hyphenation).');
    return res;
  }
  function renderAlias() {
    var box = $('od-alias-out'); if (!box) return;
    var last = window._odAliasLast;
    if (!last) { box.innerHTML = '<div class="od-small-muted">Generate spelling, transliteration and name-order variants to use across sanctions, PEP and company-registry searches.</div>'; return; }
    box.innerHTML = '<div class="od-alias-variants">' + last.variants.map(function (v) {
      return '<div class="od-alias-row" data-alias-variant="' + esc(v.value) + '"><div><strong>' + esc(v.value) + '</strong><small>' + esc(v.kind) + '</small></div><button type="button" class="btn btn-secondary btn-sm" data-alias-copy="' + esc(v.value) + '">Copy</button></div>';
    }).join('') + '</div><div class="od-alias-links">' + last.links.map(function (l) { return '<a class="btn btn-secondary btn-sm" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>'; }).join('') + '</div>';
  }
  function copyAlias(v) { try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v); } catch (e) {} toast('Variant copied: ' + v, 'success'); }

  /* ================= 3. Person profile timeline ================= */
  var CONF_RANK = { low: 1, medium: 2, high: 3 };
  function maxConf(a, b) { return (CONF_RANK[b] || 0) > (CONF_RANK[a] || 0) ? b : a; }
  function activeCaseId() { try { var l = read(LK, {}); if (l && l.caseId) return String(l.caseId); var a = localStorage.getItem('od-case-active'); if (a) return String(a); } catch (e) {} return ''; }
  function extractEntitiesFromText(text) {
    text = String(text || '');
    var out = [];
    (text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}\b/gi) || []).forEach(function (v) { out.push({ kind: 'email', value: v }); });
    var phRe = /\+?\d[\d\s().-]{7,}\d/g, pm;
    while ((pm = phRe.exec(text))) {
      var ph = pm[0].trim(), digits = ph.replace(/\D/g, ''), before = text.slice(Math.max(0, pm.index - 4), pm.index);
      if ((pm.index > 0 && /\w/.test(text.charAt(pm.index - 1))) || /\w/.test(text.charAt(pm.index + pm[0].length))) continue;
      if (digits.length < 8 || digits.length > 15) continue;
      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ph) || /^\d{4}-\d{2}-\d{2}/.test(ph) || /CVE-$/i.test(before) || /-?\d+\.\d+\s*,\s*-?\d+\.\d+/.test(ph)) continue;
      out.push({ kind: 'phone', value: ph });
    }
    var uhRe = /(^|[^\w])@([A-Za-z0-9_]{2,30})\b/g, um;
    while ((um = uhRe.exec(text))) out.push({ kind: 'username', value: '@' + um[2] });
    (text.match(/https?:\/\/(?:www\.)?(?:github|gitlab|twitter|x|reddit|linkedin|instagram|tiktok|youtube|facebook)\.com\/[A-Za-z0-9_./-]+/gi) || []).forEach(function (u) {
      var m = u.match(/\/(?:user\/)?([A-Za-z0-9_.-]+)\/?$/); if (m && ['in', 'company', 'u', 'user', 'c'].indexOf(m[1].toLowerCase()) < 0) out.push({ kind: 'username', value: '@' + m[1], source: u });
    });
    (text.match(/\b(?:[A-Z][A-Za-z0-9&.-]*\s+){0,4}(?:Ltd|Limited|Inc|LLC|Corp|Corporation|GmbH|ApS|A\/S|AS|Maritime|Group|Holdings|Foundation|Association)\b/g) || []).forEach(function (v) { if (v.trim().length > 3) out.push({ kind: 'company', value: v.trim() }); });
    var labels = text.match(/(?:^|\n)\s*(?:company|organisation|organization|employer)\s*:\s*([^\n]{2,120})/gi) || [];
    labels.forEach(function (l) { var m = l.match(/:\s*(.+)$/); if (m) out.push({ kind: 'company', value: m[1].trim() }); });
    (text.match(/https?:\/\/[^\s<>"')\]]+/gi) || []).forEach(function (u) { out.push({ kind: 'source', value: u.replace(/[.,;:!?]+$/, '') }); });
    var seen = {}, uniq = [];
    out.forEach(function (x) { var k = x.kind + '|' + x.value.toLowerCase(); if (seen[k]) return; seen[k] = 1; uniq.push(x); });
    return uniq;
  }
  function buildPersonProfile(opts) {
    opts = opts || {};
    var name = String(opts.name != null ? opts.name : (($('od-person-name') || {}).value || '')).trim();
    var pasted = String(opts.text != null ? opts.text : (($('od-person-input') || {}).value || '')).trim();
    var incEl = $('od-person-include-case');
    var includeCase = opts.includeCase != null ? !!opts.includeCase : (incEl ? !!incEl.checked : true);
    var caseId = opts.caseId || activeCaseId();
    var timeline = [], byKey = {}, caseTitle = '';
    function add(kind, value, at, confidence, source, context) {
      value = String(value || '').trim(); if (!value) return;
      var key = kind + '|' + value.toLowerCase();
      if (byKey[key]) { var e = byKey[key]; e.confidence = maxConf(e.confidence, confidence); if (source && e.sources.indexOf(source) < 0) e.sources.push(source); if (context && !e.context) e.context = context; return; }
      var item = { kind: kind, value: value, at: at || '', time: at && isFinite(Date.parse(at)) ? Date.parse(at) : 0, confidence: confidence || 'low', source: source || '', sources: source ? [source] : [], context: context || '' };
      byKey[key] = item; timeline.push(item);
    }
    var cases = read(CK, { cases: [] }).cases || [];
    var c = includeCase ? (cases.filter(function (x) { return x.id === caseId; })[0] || cases[0] || null) : null;
    if (c) {
      caseTitle = String(c.title || c.id);
      (c.findings || []).forEach(function (f) {
        if (!f) return;
        var conf = String(f.confidence || '').toLowerCase(); if (CONF_RANK[conf] == null) conf = String(f.status || '') === 'verified' ? 'high' : 'medium';
        var rawSrc = String(f.source || f.url || ''), src = rawSrc || 'Case finding';
        if (rawSrc) add('source', rawSrc, f.createdAt || f.addedAt, conf, 'Case finding', f.title || '');
        var v = String(f.value || f.title || '').trim();
        var inc = extractEntitiesFromText([f.title, f.value, f.description, f.source].join(' '));
        if (f.type === 'email' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) add('email', v, f.createdAt || f.addedAt, conf, src, f.title || '');
        else if (f.type === 'org' || f.type === 'company') add('company', v || f.title, f.createdAt || f.addedAt, conf, src, f.description || '');
        inc.forEach(function (x) { if (x.kind === 'source') return; add(x.kind, x.value, f.createdAt || f.addedAt, conf, src, f.title || ''); });
      });
      (c.notes || []).forEach(function (n) {
        var txt = typeof n === 'string' ? n : (n && (n.text || n.note) || ''); if (!String(txt).trim()) return;
        var at = n && typeof n === 'object' ? (n.createdAt || n.addedAt) : '';
        extractEntitiesFromText(txt).forEach(function (x) { add(x.kind, x.value, at, 'low', 'Case note', cut(txt, 100)); });
      });
      (c.links || []).forEach(function (l) { if (l && l.url) add('source', l.url, l.createdAt || l.addedAt, 'medium', 'Case source', l.title || ''); });
      var evs = (read(EVK, { items: [] }).items || []).filter(function (e) { return e && e.caseId === c.id; });
      evs.forEach(function (e) {
        extractEntitiesFromText(e.text || '').forEach(function (x) { add(x.kind, x.value, e.capturedAt, 'medium', 'Evidence: ' + (e.tool || e.title || 'evidence'), cut(e.title || '', 100)); });
      });
    }
    if (pasted) {
      var lines = pasted.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      lines.forEach(function (line) {
        var dm = line.match(/^(\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?)\s*[·\-|:]?\s*(.*)$/);
        var at = dm ? dm[1].replace(' ', 'T') : '', body = dm ? dm[2] : line;
        var found = extractEntitiesFromText(body);
        found.forEach(function (x) { add(x.kind, x.value, at, 'low', 'Pasted text', cut(body, 110)); });
        var bare = body.replace(/^\s*(?:email|e-mail|phone|tel|username|handle|company|organisation|source)\s*:\s*/i, '').trim();
        if (/^\s*(?:company|organisation|organization|employer)\s*:\s*/i.test(body) && bare) add('company', bare, at, 'low', 'Pasted text', cut(body, 110));
        if (/^\s*(?:email|e-mail)\s*:\s*/i.test(body) && bare) add('email', bare, at, 'low', 'Pasted text', cut(body, 110));
        if (/^\s*(?:phone|tel)\s*:\s*/i.test(body) && bare) add('phone', bare, at, 'low', 'Pasted text', cut(body, 110));
        if (/^\s*(?:username|handle)\s*:\s*/i.test(body) && bare) add('username', bare, at, 'low', 'Pasted text', cut(body, 110));
      });
    }
    timeline.sort(function (a, b) { if (a.time && b.time && a.time !== b.time) return a.time - b.time; if (a.time && !b.time) return -1; if (!a.time && b.time) return 1; return a.kind.localeCompare(b.kind) || a.value.localeCompare(b.value); });
    var counts = {}, conf = { high: 0, medium: 0, low: 0 };
    timeline.forEach(function (t) { counts[t.kind] = (counts[t.kind] || 0) + 1; conf[t.confidence] = (conf[t.confidence] || 0) + 1; });
    var res = { name: name || (c ? caseTitle : 'Person profile'), timeline: timeline, counts: counts, confidence: conf, caseId: c ? c.id : '', caseTitle: caseTitle, at: new Date().toISOString() };
    window._odPersonLast = res;
    renderPerson();
    var parts = Object.keys(counts).sort().map(function (k) { return counts[k] + ' ' + k + (counts[k] === 1 ? '' : 's'); });
    setStatus('od-person-status', 'Profile timeline for ' + res.name + ': ' + timeline.length + ' entr' + (timeline.length === 1 ? 'y' : 'ies') + (parts.length ? ' (' + parts.join(' · ') + ')' : '') + ' · confidence high ' + conf.high + ' / medium ' + conf.medium + ' / low ' + conf.low + '.');
    return res;
  }
  function renderPerson() {
    var box = $('od-person-out'); if (!box) return;
    var last = window._odPersonLast;
    if (!last) { box.innerHTML = '<div class="od-small-muted">Build a timeline from the active case and/or pasted text. Emails, phones, usernames, companies and sources are collected with confidence and timestamps.</div>'; return; }
    var counts = Object.keys(last.counts).sort().map(function (k) { return '<span class="od-person-count"><b>' + last.counts[k] + '</b> ' + esc(k) + '</span>'; }).join('');
    var h = '<div class="od-person-head"><strong>' + esc(last.name) + '</strong>' + (last.caseTitle ? '<small>Case: ' + esc(last.caseTitle) + '</small>' : '') + '<div class="od-person-counts">' + counts + '</div></div>';
    if (!last.timeline.length) h += '<div class="od-small-muted">No entities found yet.</div>';
    else h += '<div class="od-person-timeline">' + last.timeline.map(function (t) {
      return '<div class="od-person-row od-person-kind-' + esc(t.kind) + '" data-person-kind="' + esc(t.kind) + '"><span class="od-person-time">' + (t.at ? esc(fmt(t.at)) : 'Undated') + '</span><span class="od-person-kind">' + esc(t.kind) + '</span><strong class="od-person-val">' + esc(t.value) + '</strong><span class="od-person-conf od-person-conf-' + esc(t.confidence) + '">' + esc(t.confidence) + '</span>' + (t.context ? '<span class="od-person-ctx">' + esc(cut(t.context, 110)) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
    box.innerHTML = h;
  }

  window.odCryptoParse = parseCryptoInput;
  window.odCryptoRun = runCrypto;
  window.odCryptoState = function () { return window._odCryptoLast || null; };
  window.odAliasVariants = aliasVariants;
  window.odAliasGenerate = aliasGenerate;
  window.odAliasState = function () { return window._odAliasLast || null; };
  window.odPersonExtract = extractEntitiesFromText;
  window.odPersonProfileBuild = buildPersonProfile;
  window.odPersonProfileState = function () { return window._odPersonLast || null; };

  /* v9.734: Public social profile tracker (safe/public only) */
  function socialPlatforms(handle) {
    var h = String(handle || '').trim().replace(/^@/, '');
    var enc = encodeURIComponent(h);
    return [
      { name: 'X (Twitter)', url: 'https://x.com/' + enc, kind: 'profile' },
      { name: 'Instagram', url: 'https://www.instagram.com/' + enc + '/', kind: 'profile' },
      { name: 'Facebook', url: 'https://www.facebook.com/' + enc, kind: 'profile' },
      { name: 'LinkedIn', url: 'https://www.linkedin.com/search/results/all/?keywords=' + enc, kind: 'profile' },
      { name: 'TikTok', url: 'https://www.tiktok.com/@' + enc, kind: 'profile' },
      { name: 'YouTube channel', url: 'https://www.youtube.com/@' + enc, kind: 'profile' },
      { name: 'YouTube channel feed (public)', url: 'https://www.youtube.com/feeds/videos.xml?user=' + enc, kind: 'feed' },
      { name: 'Reddit profile', url: 'https://www.reddit.com/user/' + enc + '/', kind: 'profile' },
      { name: 'Reddit user RSS (public)', url: 'https://www.reddit.com/user/' + enc + '/.rss', kind: 'feed' },
      { name: 'GitHub profile', url: 'https://github.com/' + enc, kind: 'profile' },
      { name: 'GitHub activity Atom (public)', url: 'https://github.com/' + enc + '.atom', kind: 'feed' },
      { name: 'Telegram public channel', url: 'https://t.me/s/' + enc, kind: 'profile' },
      { name: 'Mastodon profile (mastodon.social)', url: 'https://mastodon.social/@' + enc, kind: 'profile' },
      { name: 'Mastodon RSS (mastodon.social)', url: 'https://mastodon.social/@' + enc + '.rss', kind: 'feed' }
    ];
  }
  function renderSocial() {
    var box = $('od-social-out'); if (!box) return;
    var h = String((($('od-social-handle') || {}).value || '')).trim();
    var rows = socialPlatforms(h);
    if (!h) { box.innerHTML = '<div class="od-small-muted">Enter a public handle or name to generate profile links.</div>'; return; }
    box.innerHTML = '<div class="od-mega-note"><b>' + rows.length + '</b> public links/feeds for <b>' + esc(h) + '</b>. Add to Watchlist to monitor public changes (feed/page diff). When a case is active, watch changes can be captured as evidence automatically by Watchlist checks. No login bypass/scraping.</div>' +
      '<div class="od-mega-btns" style="margin:6px 0"><button type="button" class="od-mega-btn" id="od-social-sel-all">Select all</button><button type="button" class="od-mega-btn" id="od-social-sel-feeds">Select feeds only</button><button type="button" class="od-mega-btn" id="od-social-sel-none">Select none</button></div>' +
      '<div class="od-mega-list">' + rows.map(function (r, i) {
        var isFeed = r.kind === 'feed';
        return '<label class="od-mega-row" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" class="od-social-pick" data-i="'+i+'" data-kind="'+esc(r.kind||'profile')+'" '+(isFeed?'checked':'')+' style="margin-top:4px" />' +
          '<div><strong>' + esc(r.name) + '</strong> <span class="od-mega-chip '+(isFeed?'ok':'kw')+'">' + esc(isFeed?'feed':'profile') + '</span><div class="meta"><a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.url) + '</a></div></div></label>';
      }).join('') + '</div>';
    var setSel = function (fn) { Array.prototype.forEach.call(box.querySelectorAll('.od-social-pick'), function (cb) { cb.checked = !!fn(cb); }); };
    var ba = $('od-social-sel-all'); if (ba) ba.onclick = function () { setSel(function () { return true; }); };
    var bf = $('od-social-sel-feeds'); if (bf) bf.onclick = function () { setSel(function (cb) { return cb.getAttribute('data-kind') === 'feed'; }); };
    var bn = $('od-social-sel-none'); if (bn) bn.onclick = function () { setSel(function () { return false; }); };
  }
  function selectedSocial() {
    var h = String((($('od-social-handle') || {}).value || '')).trim();
    var rows = socialPlatforms(h); var out = [];
    Array.prototype.forEach.call(document.querySelectorAll('.od-social-pick'), function (cb) { if (cb.checked) { var i = +cb.getAttribute('data-i'); if (rows[i]) out.push(rows[i]); } });
    return { handle: h, rows: out };
  }
  function addSocialToWatchlist() {
    var sel = selectedSocial();
    if (!sel.handle) { setStatus('od-social-status', 'Enter a handle first.', true); return; }
    if (!sel.rows.length) { setStatus('od-social-status', 'Select at least one platform.', true); return; }
    var list = []; try { list = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]'); if (!Array.isArray(list)) list = []; } catch (e) { list = []; }
    var added = 0;
    sel.rows.forEach(function (r) {
      if (list.some(function (w) { return String(w.query || w.url || '').trim() === r.url; })) return;
      list.unshift({ id: 'wl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,7), query: r.url, engine: 'google', interval: 86400000, enabled: true, paused: false, kind: 'url', state: 'new', createdAt: new Date().toISOString(), lastCheckedAt: null, lastHash: null, prevHash: null, caseId: (function(){ try { var l=JSON.parse(localStorage.getItem('hugin_invest_link_v1')||'{}'); return l&&l.caseId||''; } catch(e){ return ''; } })(), label: sel.handle + ' · ' + r.name });
      added++;
    });
    try { localStorage.setItem('od_watchlist_v1', JSON.stringify(list.slice(0, 200))); } catch (e) {}
    try { if (typeof window.odWatchRender === 'function') window.odWatchRender(); } catch (e) {}
    setStatus('od-social-status', 'Added ' + added + ' public URL watch(es) for "' + sel.handle + '". Open Watchlist to run checks.');
  }
  async function saveSocialToCase() {
    var sel = selectedSocial();
    if (!sel.handle || !sel.rows.length) { setStatus('od-social-status', 'Enter a handle and select at least one platform.', true); return; }
    var text = 'Public social profile matrix: ' + sel.handle + '\n' + sel.rows.map(function (r) { return '- ' + r.name + ': ' + r.url; }).join('\n');
    try {
      if (typeof window.huginCaseNoteAdd === 'function') window.huginCaseNoteAdd(text);
      if (typeof window.huginEvidenceSave === 'function') await window.huginEvidenceSave({ title: 'Social profile matrix: ' + sel.handle, tool: 'Social profile tracker', text: text, kind: 'social-profile-matrix', tags: ['social','profile',sel.handle] });
    } catch (e) {}
    setStatus('od-social-status', 'Saved social profile matrix to case/evidence.');
  }
  window.odSocialRender = renderSocial;
  window.odSocialToWatchlist = addSocialToWatchlist;
  window.odSocialToCase = saveSocialToCase;

  function wire() {
    var cr = $('od-crypto-run'); if (cr) cr.addEventListener('click', function () { runCrypto(); });
    var ar = $('od-alias-run'); if (ar) ar.addEventListener('click', function () { aliasGenerate(); });
    var an = $('od-alias-name'); if (an) an.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); aliasGenerate(); } });
    var ab = $('od-alias-out'); if (ab) ab.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-alias-copy]') : null; if (!b) return; copyAlias(b.getAttribute('data-alias-copy'));
    });
    var pr = $('od-person-run'); if (pr) pr.addEventListener('click', function () { buildPersonProfile(); });
    if (!document.getElementById('od-social-card') && window.odMega && typeof window.odMega.addCard === 'function') {
      window.odMega.addCard('identity-tab', {
        id: 'od-social-card', title: 'Public social profile tracker', badge: 'PUBLIC ONLY',
        sub: 'Generate public profile/feed links for a handle, add them to Watchlist for change checks, and capture changes as case evidence. Public sources only; no login bypass or private scraping.',
        html: '<div class="od-mega-grid"><div class="od-mega-field"><label for="od-social-handle">Handle / username / name</label><input id="od-social-handle" type="text" placeholder="example_handle" /></div></div>' +
          '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-social-run">Generate links</button><button type="button" class="od-mega-btn" id="od-social-watch">Add selected to Watchlist</button><button type="button" class="od-mega-btn" id="od-social-case">Save to case</button></div>' +
          '<div class="od-mega-status" id="od-social-status" role="status" aria-live="polite">Public links/feeds only. Watchlist checks run while the app is open and can capture changes to the active case.</div><div id="od-social-out" class="od-mega-list"><div class="od-small-muted">Enter a handle to generate public profile links.</div></div>'
      });
    }
    var sr = $('od-social-run'); if (sr) sr.addEventListener('click', renderSocial);
    var sh = $('od-social-handle'); if (sh) sh.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); renderSocial(); } });
    var sw = $('od-social-watch'); if (sw) sw.addEventListener('click', addSocialToWatchlist);
    var sc = $('od-social-case'); if (sc) sc.addEventListener('click', function () { saveSocialToCase(); });
    renderCrypto(); renderAlias(); renderPerson(); renderSocial();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
