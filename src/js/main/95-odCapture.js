/* v9.733: Quick capture & PWA share target - bookmarklet, URL/share params, hash, evidence + case inbox. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var INBOX_KEY = 'hugin_capture_inbox_v1';
  var $ = M.$, esc = M.esc;
  var lastCapture = null;

  function inbox() { var d = M.read(INBOX_KEY, { items: [] }); return { items: Array.isArray(d.items) ? d.items : [] }; }
  function renderInbox() {
    var box = $('od-cap-inbox'); if (!box) return;
    var items = inbox().items;
    if (!items.length) { box.innerHTML = '<div class="od-mega-note">No incoming captures yet. Share a page to Hugin with the share target or the bookmarklet.</div>'; return; }
    box.innerHTML = '<div class="od-mega-list">' + items.slice(0, 12).map(function (it) {
      return '<div class="od-mega-row"><strong>' + esc(it.title || it.url || 'Capture') + '</strong> <span class="meta">' + esc(it.capturedAt || '') + '</span>' +
        (it.url ? '<div><a href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(String(it.url).slice(0, 120)) + '</a></div>' : '') +
        (it.text ? '<div class="meta">' + esc(String(it.text).slice(0, 240)) + '</div>' : '') +
        '<div class="od-mega-code">SHA-256 ' + esc(String(it.sha256 || '').slice(0, 24)) + '…</div></div>';
    }).join('') + '</div>';
  }
  function receive(params) {
    var p = params || {};
    if (typeof URLSearchParams !== 'undefined' && p instanceof URLSearchParams) {
      p = { url: p.get('capture') || p.get('url') || '', title: p.get('title') || '', text: p.get('text') || '' };
    }
    var url = String(p.url || p.capture || '').trim().slice(0, 900);
    var title = String(p.title || '').trim().slice(0, 200);
    var text = String(p.text || '').trim().slice(0, 5000);
    if (!url && !title && !text) return null;
    var item = { id: M.uid('cap'), url: url, title: title || url || 'Shared capture', text: text, capturedAt: M.nowIso(), source: p.source || 'Share target' };
    var d = inbox(); d.items = [item].concat(d.items).slice(0, 50); M.write(INBOX_KEY, d);
    var u = $('od-cap-url'), t = $('od-cap-title'), x = $('od-cap-text');
    if (u) u.value = url; if (t) t.value = title; if (x) x.value = text;
    var card = $('od-cap-card'); if (card) card.open = true;
    renderInbox();
    M.status('od-cap-status', 'Incoming capture received: ' + item.title, false);
    return item;
  }
  async function add(opts) {
    opts = opts || {};
    var url = String(opts.url != null ? opts.url : (($('od-cap-url') || {}).value || '')).trim().slice(0, 900);
    var title = String(opts.title != null ? opts.title : (($('od-cap-title') || {}).value || '')).trim().slice(0, 200);
    var text = String(opts.text != null ? opts.text : (($('od-cap-text') || {}).value || '')).trim().slice(0, 5000);
    if (!url && !title && !text) { M.status('od-cap-status', 'Enter a URL, title or text to capture.', true); return null; }
    var content = M.canon({ url: url, title: title, text: text });
    var hash = await M.sha256Hex(content);
    var type = url ? 'domain' : 'other';
    var value = url || title || text.slice(0, 120);
    var summary = [title, text, url].filter(Boolean).join('\n');
    var res = await M.addIndicators([{ type: type, value: value, title: 'Capture: ' + (title || value), summary: summary + '\nSHA-256 ' + hash }], { source: 'Quick capture', tag: 'capture', title: title || 'Quick capture', description: summary, caseSummary: 'Captured page/text with URL, title and hash.' });
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: title || 'Quick capture', tool: 'Quick capture', url: url, text: summary + '\nURL: ' + url + '\nCaptured: ' + M.nowIso() + '\nSHA-256: ' + hash, kind: 'capture', tags: ['capture'], caseId: res && res.caseId }); } catch (e) {}
    var item = { id: M.uid('cap'), url: url, title: title || url || 'Capture', text: text, sha256: hash, capturedAt: M.nowIso(), caseId: res && res.caseId, caseTitle: res && res.caseTitle };
    lastCapture = item;
    var d = inbox(); d.items = [item].concat(d.items).slice(0, 50); M.write(INBOX_KEY, d);
    renderInbox();
    M.status('od-cap-status', 'Captured to case "' + ((res && res.caseTitle) || '') + '" · SHA-256 ' + hash.slice(0, 16) + '…', false);
    M.toast('Captured to case', 'success');
    return res;
  }
  function bookmarkletCode() {
    var base = String(location.href || '').split('?')[0].split('#')[0];
    return "javascript:(function(){var u=encodeURIComponent(location.href),t=encodeURIComponent(document.title),s=encodeURIComponent((window.getSelection&&window.getSelection().toString())||'');window.open('" + base + "?capture='+u+'&title='+t+'&text='+s,'_blank');})();";
  }
  function copyBookmarklet() {
    var code = bookmarkletCode();
    M.copy(code, 'Bookmarklet copied').then(function (ok) {
      if (ok) M.status('od-cap-status', 'Bookmarklet copied. Create a browser bookmark and paste this as its URL.', false);
      else { var ta = $('od-cap-bookmarklet'); if (ta) ta.value = code; M.status('od-cap-status', 'Copy blocked; bookmarklet shown below.', true); }
    });
    var ta = $('od-cap-bookmarklet'); if (ta) ta.value = code;
  }
  function clearFields() { ['od-cap-url', 'od-cap-title', 'od-cap-text'].forEach(function (id) { var e = $(id); if (e) e.value = ''; }); M.status('od-cap-status', 'Cleared.', false); }
  function init() {
    var card = M.addCard('tools-tab', {
      id: 'od-cap-card', title: 'Quick capture & PWA share target', badge: 'SEND TO HUGIN',
      sub: 'Capture a page, URL, selection or shared text into the active case with SHA-256 evidence. Use the bookmarklet in any browser or share to Hugin from a mobile PWA.',
      html: '<div class="od-mega-grid3"><div class="od-mega-field"><label for="od-cap-url">URL</label><input id="od-cap-url" type="url" placeholder="https://example.com/page" /></div><div class="od-mega-field"><label for="od-cap-title">Title</label><input id="od-cap-title" type="text" placeholder="Page title" /></div><div class="od-mega-field"><label>&nbsp;</label><button type="button" class="od-mega-btn" id="od-cap-clear">Clear fields</button></div></div>' +
        '<div class="od-mega-field"><label for="od-cap-text">Selected text / note</label><textarea id="od-cap-text" rows="3" placeholder="Paste selected text, page summary or note…"></textarea></div>' +
        '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-cap-add">Capture to case</button><button type="button" class="od-mega-btn" id="od-cap-bookmark-copy">Copy bookmarklet</button><button type="button" class="od-mega-btn" id="od-cap-bookmark-show">Show bookmarklet</button></div>' +
        '<textarea id="od-cap-bookmarklet" rows="2" class="od-mega-hidden" aria-label="Bookmarklet code" readonly></textarea>' +
        '<div class="od-mega-status" id="od-cap-status" role="status" aria-live="polite">Ready. Incoming PWA shares appear in the inbox below.</div>' +
        '<div id="od-cap-inbox" class="od-mega-list"></div>'
    });
    if (!card) return;
    $('od-cap-add').addEventListener('click', function () { add(); });
    $('od-cap-clear').addEventListener('click', clearFields);
    $('od-cap-bookmark-copy').addEventListener('click', copyBookmarklet);
    $('od-cap-bookmark-show').addEventListener('click', function () { var ta = $('od-cap-bookmarklet'); ta.value = bookmarkletCode(); ta.classList.toggle('od-mega-hidden'); });
    // Receive from URL query / share target and hash capture
    try {
      var sp = new URLSearchParams(location.search || '');
      if (sp.get('capture') || sp.get('url') || sp.get('title') || sp.get('text')) {
        var item = receive(sp);
        if (item) setTimeout(function () { try { if (location.hash && /capture/i.test(location.hash)) history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} }, 50);
      }
      if (/^#capture=/i.test(location.hash || '')) {
        var h = decodeURIComponent(location.hash.replace(/^#capture=/i, ''));
        receive({ url: /^https?:\/\//i.test(h) ? h : '', text: /^https?:\/\//i.test(h) ? '' : h, title: 'Hash capture' });
      }
    } catch (e) {}
    renderInbox();
  }
  window.odCaptureReceive = receive;
  window.odCaptureAdd = add;
  window.odCaptureBookmarklet = bookmarkletCode;
  window.odCaptureState = function () { return { last: lastCapture, inbox: inbox().items }; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
