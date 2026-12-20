/* v9.721: Identity profile monitoring with snapshots and change alerts (name, bio, image). */
(function () {
  'use strict';
  var PK = 'hugin_profile_watch_v1';
  var lastSummary = null;
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function nowIso() { return new Date().toISOString(); }
  function fmt(iso) { try { return iso ? new Date(iso).toLocaleString() : ''; } catch (e) { return String(iso || ''); } }
  function setStatus(msg, bad) { var el = $('od-idmon-status'); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function uid() { return 'pf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }
  function profiles() { var a = read(PK, []); return Array.isArray(a) ? a.filter(function (p) { return p && p.id && p.label; }) : []; }
  function saveProfiles(a) { write(PK, a.slice(0, 100)); }

  async function hashText(text) {
    var s = String(text == null ? '' : text);
    try {
      if (window.crypto && crypto.subtle) {
        var d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return Array.prototype.map.call(new Uint8Array(d), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      }
    } catch (e) {}
    var h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (var i = 0; i < s.length; i++) {
      h1 ^= s.charCodeAt(i); h1 = (h1 + ((h1 << 1) + (h1 << 4) + (h1 << 7) + (h1 << 8) + (h1 << 24))) >>> 0;
      h2 ^= s.charCodeAt(i); h2 = (h2 + (h2 << 5) + 0x9e3779b9) >>> 0;
    }
    return 'fnv1a-' + ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
  }
  function decodeEntities(s) {
    return String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&#x2f;/g, '/').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, function (m, n) { try { return String.fromCharCode(Number(n)); } catch (e) { return m; } });
  }
  function metaContent(html, keys) {
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      var re1 = new RegExp('<meta[^>]+(?:property|name|itemprop)\\s*=\\s*["\']' + k + '["\'][^>]*content\\s*=\\s*["\']([^"\']*)["\']', 'i');
      var re2 = new RegExp('<meta[^>]+content\\s*=\\s*["\']([^"\']*)["\'][^>]*(?:property|name|itemprop)\\s*=\\s*["\']' + k + '["\']', 'i');
      var m = html.match(re1) || html.match(re2);
      if (m && m[1]) return decodeEntities(m[1]);
    }
    return '';
  }
  function parseHtmlProfile(html, profile, label) {
    html = String(html || '');
    var titleM = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    var title = titleM ? decodeEntities(titleM[1].replace(/\s+/g, ' ').trim()) : '';
    var name = metaContent(html, ['og:title', 'twitter:title', 'name']) || title || profile.manualName || label;
    var bio = metaContent(html, ['og:description', 'description', 'twitter:description']) || profile.manualBio || '';
    var image = metaContent(html, ['og:image', 'og:image:url', 'twitter:image', 'image']) || profile.manualImage || '';
    if (profile.manualName) name = profile.manualName;
    if (profile.manualBio) bio = profile.manualBio;
    if (profile.manualImage) image = profile.manualImage;
    return { name: name || label, bio: bio || '', image: image || '' };
  }
  async function fetchProfile(profile) {
    if (!profile.url) return { name: profile.manualName || profile.label, bio: profile.manualBio || '', image: profile.manualImage || '', text: '' };
    var f = (typeof window.fetch === 'function') ? window.fetch.bind(window) : fetch;
    var res = await f(profile.url, { cache: 'no-store', credentials: 'omit' });
    if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : '?'));
    var body = await res.text();
    return parseHtmlProfile(body, profile, profile.label);
  }

  function diffSnapshots(prev, cur) {
    if (!prev) return [];
    var changes = [];
    if (String(prev.name || '') !== String(cur.name || '')) changes.push('Name changed: "' + (prev.name || '') + '" → "' + (cur.name || '') + '"');
    if (String(prev.bio || '') !== String(cur.bio || '')) changes.push('Bio changed: "' + (prev.bio || '') + '" → "' + (cur.bio || '') + '"');
    if (String(prev.image || '') !== String(cur.image || '')) changes.push('Image changed: "' + (prev.image || '') + '" → "' + (cur.image || '') + '"');
    if (!changes.length && String(prev.hash || '') !== String(cur.hash || '')) changes.push('Page content changed (hash ' + String(prev.hash || '').slice(0, 12) + '… → ' + String(cur.hash || '').slice(0, 12) + '…)');
    return changes;
  }

  function notifyBrowser(profile, changes) {
    try {
      if (typeof window.Notification === 'undefined') return false;
      if (window.Notification.permission !== 'granted') return false;
      new window.Notification('Profile changed: ' + profile.label, { body: changes.slice(0, 3).join(' · ') });
      return true;
    } catch (e) { return false; }
  }
  async function postWebhook(profile, changes, snap) {
    if (!profile.webhook) return false;
    try {
      var payload = { profile: { id: profile.id, label: profile.label, url: profile.url || '' }, changes: changes, snapshot: { name: snap.name, bio: snap.bio, image: snap.image, hash: snap.hash, at: snap.at, source: snap.source }, at: nowIso() };
      await fetch(profile.webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      return true;
    } catch (e) { return false; }
  }

  async function checkProfile(id) {
    var list = profiles(), p = list.filter(function (x) { return x.id === id; })[0];
    if (!p) return null;
    p.snapshots = Array.isArray(p.snapshots) ? p.snapshots : [];
    var prev = p.snapshots[0] || null;
    try {
      var fetched = await fetchProfile(p);
      var at = nowIso();
      var hash = await hashText([fetched.name, fetched.bio, fetched.image, p.url ? fetched.text : ''].join('\n'));
      var snap = { at: at, name: fetched.name || p.label, bio: fetched.bio || '', image: fetched.image || '', hash: hash, textHashOnly: true, source: p.url ? 'fetch' : 'manual' };
      var changes = diffSnapshots(prev, snap);
      var state = !prev ? 'new' : (changes.length ? 'changed' : 'same');
      p.snapshots.unshift(snap);
      if (p.snapshots.length > 20) p.snapshots.length = 20;
      p.state = state; p.changes = changes; p.error = ''; p.updatedAt = at; p.lastCheckAt = at;
      var notified = false, webhookSent = false;
      if (state === 'changed') {
        notified = notifyBrowser(p, changes);
        webhookSent = await postWebhook(p, changes, snap);
      }
      saveProfiles(list);
      lastSummary = { id: p.id, state: state, changes: changes, snapshot: snap, notified: notified, webhookSent: webhookSent };
      renderList();
      setStatus('Checked "' + p.label + '": ' + (state === 'new' ? 'first snapshot stored as baseline.' : (state === 'changed' ? changes.length + ' change(s) detected: ' + changes.join(' · ') : 'no changes since last snapshot (' + fmt(prev.at) + ').')) + (webhookSent ? ' Webhook sent.' : '') + (notified ? ' Browser notification fired.' : ''));
      return { profile: p, state: state, changes: changes, snapshot: snap, notified: notified, webhookSent: webhookSent };
    } catch (e) {
      p.state = 'error'; p.error = String((e && e.message) || e); p.lastCheckAt = nowIso(); p.updatedAt = p.lastCheckAt;
      saveProfiles(list);
      lastSummary = { id: p.id, state: 'error', error: p.error, changes: [] };
      renderList();
      setStatus('Check failed for "' + p.label + '": ' + p.error, true);
      return { profile: p, state: 'error', error: p.error, changes: [] };
    }
  }

  async function addProfile(data, opts) {
    data = data || {};
    var label = String(data.label || '').trim();
    if (!label) { setStatus('Enter a profile label first (e.g. Mira Voss · X).', true); return null; }
    var url = String(data.url || '').trim();
    if (url && !/^https?:\/\//i.test(url)) { setStatus('Profile URL must start with http:// or https://.', true); return null; }
    var list = profiles();
    if (list.some(function (p) { return p.label.toLowerCase() === label.toLowerCase(); })) { setStatus('A profile with this label already exists: ' + label, true); return null; }
    var p = {
      id: uid(), label: label.slice(0, 120), url: url.slice(0, 900), manualName: String(data.manualName || data.name || '').trim().slice(0, 200),
      manualBio: String(data.bio || '').trim().slice(0, 600), manualImage: String(data.image || '').trim().slice(0, 900),
      webhook: String(data.webhook || '').trim().slice(0, 900), notify: true, createdAt: nowIso(), updatedAt: nowIso(), state: 'new', changes: [], snapshots: [], error: ''
    };
    list.unshift(p); saveProfiles(list); renderList();
    setStatus('Saved profile "' + p.label + '". Taking first snapshot' + (p.url ? ' from ' + p.url : ' from manual fields') + '…');
    if (opts && opts.check === false) return p;
    await checkProfile(p.id);
    return profiles().filter(function (x) { return x.id === p.id; })[0] || p;
  }
  async function checkAll() {
    var list = profiles();
    if (!list.length) { setStatus('No profiles saved yet. Add a profile first.', true); return []; }
    setStatus('Checking ' + list.length + ' profile' + (list.length === 1 ? '' : 's') + '…');
    var results = [];
    for (var i = 0; i < list.length; i++) results.push(await checkProfile(list[i].id));
    var changed = results.filter(function (r) { return r && r.state === 'changed'; });
    var errors = results.filter(function (r) { return r && r.state === 'error'; });
    setStatus('Checked ' + results.length + ' profile' + (results.length === 1 ? '' : 's') + ': ' + changed.length + ' changed, ' + errors.length + ' error' + (errors.length === 1 ? '' : 's') + '.', errors.length === results.length);
    return results;
  }
  function removeProfile(id) {
    var list = profiles().filter(function (p) { return p.id !== id; });
    saveProfiles(list); renderList(); setStatus('Profile removed.'); return true;
  }
  function readForm() {
    return {
      label: ($('od-idmon-label') || {}).value || '', url: ($('od-idmon-url') || {}).value || '',
      manualName: ($('od-idmon-name') || {}).value || '', bio: ($('od-idmon-bio') || {}).value || '',
      image: ($('od-idmon-image') || {}).value || '', webhook: ($('od-idmon-webhook') || {}).value || ''
    };
  }
  function badgeClass(state) { return 'od-idmon-badge od-idmon-badge-' + String(state || 'new'); }
  function renderList() {
    var box = $('od-idmon-list'), list = profiles(), badge = $('od-idmon-count');
    if (badge) badge.textContent = String(list.length);
    if (!box) return;
    if (!list.length) { box.innerHTML = '<div class="od-small-muted">No monitored profiles yet. Save a profile URL (or manual name/bio/image) to store snapshots and detect changes.</div>'; return; }
    box.innerHTML = list.map(function (p) {
      var snaps = Array.isArray(p.snapshots) ? p.snapshots : [], s = snaps[0] || null;
      var hist = snaps.slice(0, 4).map(function (x, i) {
        return '<div class="od-idmon-snap"><span class="od-idmon-snap-time">' + esc(fmt(x.at)) + '</span><span><strong>' + esc(x.name || '—') + '</strong>' + (x.bio ? ' · ' + esc(x.bio) : '') + '</span>' + (x.image ? '<span class="od-idmon-img">' + esc(x.image) + '</span>' : '') + '<code title="' + esc(x.hash) + '">' + esc(String(x.hash || '').slice(0, 12)) + '…</code></div>';
      }).join('');
      return '<div class="od-idmon-item od-idmon-state-' + esc(p.state || 'new') + '" data-idmon-id="' + esc(p.id) + '">' +
        '<div class="od-idmon-head"><strong>' + esc(p.label) + '</strong><span class="' + badgeClass(p.state) + '">' + esc(p.state || 'new') + '</span><small>' + esc(snaps.length) + ' snapshot' + (snaps.length === 1 ? '' : 's') + ' · checked ' + esc(fmt(p.lastCheckAt) || 'never') + '</small></div>' +
        (p.url ? '<div class="od-idmon-url"><a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.url) + '</a></div>' : '<div class="od-idmon-url">Manual profile (no URL)</div>') +
        (s ? '<div class="od-idmon-current"><div><span>Name</span><strong>' + esc(s.name || '—') + '</strong></div><div><span>Bio</span><strong>' + esc(s.bio || '—') + '</strong></div><div><span>Image</span><strong>' + esc(s.image || '—') + '</strong></div></div>' : '') +
        (p.error ? '<div class="od-idmon-err">Error: ' + esc(p.error) + '</div>' : '') +
        ((p.changes && p.changes.length) ? '<ul class="od-idmon-changes">' + p.changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '') +
        (hist ? '<details class="od-idmon-history"><summary>Snapshot history (' + snaps.length + ')</summary>' + hist + '</details>' : '') +
        '<div class="od-idmon-actions"><button type="button" class="btn btn-primary btn-sm" data-idmon-check="' + esc(p.id) + '">Check now</button><button type="button" class="btn btn-secondary btn-sm" data-idmon-del="' + esc(p.id) + '">Delete</button></div></div>';
    }).join('');
  }

  function wire() {
    var add = $('od-idmon-add'); if (add) add.addEventListener('click', async function () { await addProfile(readForm()); });
    var all = $('od-idmon-checkall'); if (all) all.addEventListener('click', function () { checkAll(); });
    var list = $('od-idmon-list'); if (list) list.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      var cid = b.getAttribute('data-idmon-check'); if (cid) { checkProfile(cid); return; }
      var did = b.getAttribute('data-idmon-del'); if (did) removeProfile(did);
    });
    renderList();
  }

  window.odProfileWatchAdd = addProfile;
  window.odProfileWatchCheck = checkProfile;
  window.odProfileWatchCheckAll = checkAll;
  window.odProfileWatchRemove = removeProfile;
  window.odProfileWatchList = function () { return profiles(); };
  window.odProfileWatchState = function () { return { profiles: profiles(), last: lastSummary }; };
  window.odProfileWatchParse = parseHtmlProfile;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
