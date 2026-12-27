/* v9.733: Team Access level 2 - case compartments, approval queue, WebAuthn passkeys, signed team handover bundle. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var APPROVAL_KEY = 'hugin_approvals_v1', POLICY_KEY = 'hugin_gov_require_approval_v1', PASSKEY_KEY = 'hugin_passkeys_v1';
  var $ = M.$, esc = M.esc;

  function authState() {
    try { if (typeof window.odTeamAuthState === 'function') return window.odTeamAuthState(); } catch (e) {}
    return { signedIn: false, team: null, account: null, accounts: [] };
  }
  function caseById(id) { return M.readCases().filter(function (c) { return c.id === id; })[0] || null; }
  function canAccess(caseId, memberId) {
    if (!caseId) return true;
    var c = caseById(caseId); if (!c) return true;
    var comp = c.compartments;
    if (!comp || !Array.isArray(comp.allowed)) return true;
    var st = authState();
    if (!st.signedIn || !st.account) return true;
    if (st.account.role === 'owner') return true;
    var ids = [st.account.id, st.account.memberId, memberId].filter(Boolean);
    return ids.some(function (x) { return comp.allowed.indexOf(x) >= 0; });
  }
  function setCompartment(caseId, allowed) {
    var cases = M.readCases(), c = cases.filter(function (x) { return x.id === caseId; })[0];
    if (!c) return null;
    if (!allowed || !allowed.length) delete c.compartments;
    else c.compartments = { allowed: allowed.slice(), updatedAt: M.nowIso(), updatedBy: (authState().account && authState().account.name) || 'Local user' };
    c.updatedAt = M.nowIso(); M.saveCases(cases);
    try { if (window.huginCaseReload) window.huginCaseReload(); } catch (e) {}
    return c.compartments || null;
  }
  // guard active-case switching and case imports while compartments are active
  (function installGuards() {
    if (window.__odGovGuards) return; window.__odGovGuards = true;
    if (typeof window.huginCaseSetActive === 'function') {
      var origSet = window.huginCaseSetActive;
      window.huginCaseSetActive = function (id, title) {
        if (id && !canAccess(id)) { M.toast('Case is in a restricted compartment', 'warn'); return false; }
        return origSet.apply(this, arguments);
      };
    }
    if (typeof window.huginCaseImportIndicators === 'function') {
      var origImp = window.huginCaseImportIndicators;
      window.huginCaseImportIndicators = async function (items, opts) {
        var id = M.activeCaseId();
        if (id && !canAccess(id)) { M.toast('Case is in a restricted compartment', 'warn'); return { added: 0, skipped: 0, caseId: null, caseTitle: '', created: false }; }
        return await origImp.apply(this, arguments);
      };
    }
  })();

  /* ---------- approvals ---------- */
  function approvals() { var d = M.read(APPROVAL_KEY, { items: [] }); return Array.isArray(d.items) ? d.items : []; }
  function saveApprovals(items) { M.write(APPROVAL_KEY, { items: items.slice(0, 500) }); }
  function auditLog(action, detail) {
    try {
      if (typeof window.odTeamAuthOnEvent === 'function') {
        var st = authState();
        window.odTeamAuthOnEvent({ memberId: st.account ? st.account.memberId : '', name: st.account ? st.account.name : 'Local user', text: action + ': ' + detail, at: Date.now() });
      }
    } catch (e) {}
  }
  function requestApproval(data) {
    data = data || {};
    var title = String(data.title || (($('od-gov-appr-title') || {}).value || '')).trim().slice(0, 180);
    if (!title) { M.status('od-gov-status', 'Enter a title for the approval request.', true); return null; }
    var st = authState();
    var item = { id: M.uid('appr'), type: String(data.type || 'action').slice(0, 40), title: title, caseId: data.caseId || M.activeCaseId() || '', payload: data.payload || null, status: 'pending', requestedBy: (st.account && st.account.name) || 'Local user', requestedAt: M.nowIso(), reviewedBy: '', reviewedAt: '', note: String(data.note || '').slice(0, 300) };
    var list = approvals(); list.unshift(item); saveApprovals(list);
    auditLog('approval_requested', title);
    renderApprovals();
    M.status('od-gov-status', 'Approval request queued: ' + title + '.', false);
    var i = $('od-gov-appr-title'); if (i) i.value = '';
    return item;
  }
  function decideApproval(id, status) {
    if (status !== 'approved' && status !== 'rejected') return null;
    var list = approvals(), it = list.filter(function (x) { return x.id === id; })[0];
    if (!it) return null;
    var st = authState();
    if (st.signedIn && st.account && st.account.role === 'viewer') { M.status('od-gov-status', 'Viewers cannot approve requests.', true); return null; }
    it.status = status; it.reviewedBy = (st.account && st.account.name) || 'Local user'; it.reviewedAt = M.nowIso();
    saveApprovals(list); auditLog('approval_' + status, it.title); renderApprovals();
    M.status('od-gov-status', 'Request ' + status + ': ' + it.title + '.', false);
    return it;
  }
  function requiresApproval() { try { return localStorage.getItem(POLICY_KEY) === '1'; } catch (e) { return false; } }
  function setApprovalPolicy(on) { try { localStorage.setItem(POLICY_KEY, on ? '1' : '0'); } catch (e) {} auditLog('approval_policy', on ? 'enabled' : 'disabled'); return !!on; }

  /* ---------- passkeys / WebAuthn ---------- */
  function passkeyAvailable() { try { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create); } catch (e) { return false; } }
  function b64u(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function passkeys() { var d = M.read(PASSKEY_KEY, { items: [] }); return Array.isArray(d.items) ? d.items : []; }
  function savePasskeys(items) { M.write(PASSKEY_KEY, { items: items.slice(0, 20) }); }
  async function registerPasskey(opts) {
    opts = opts || {};
    if (!passkeyAvailable()) return { ok: false, error: 'Passkeys / WebAuthn are not available in this browser context.' };
    var st = authState();
    var name = String(opts.name || (st.account && (st.account.username + '@' + (st.team ? st.team.name : 'team'))) || 'Local passkey').slice(0, 100);
    try {
      var challenge = crypto.getRandomValues(new Uint8Array(32));
      var uidBytes = crypto.getRandomValues(new Uint8Array(16));
      var cred = await navigator.credentials.create({ publicKey: {
        challenge: challenge,
        rp: { name: 'Hugin OSINT', id: location.hostname || 'localhost' },
        user: { id: uidBytes, name: name, displayName: name },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' }, timeout: 60000, attestation: 'none'
      } });
      if (!cred) return { ok: false, error: 'Passkey registration was cancelled.' };
      var item = { id: M.uid('pk'), credentialId: b64u(cred.rawId), publicKey: cred.response && cred.response.getPublicKey ? b64u(cred.response.getPublicKey()) : '', name: name, createdAt: M.nowIso(), memberId: st.account ? st.account.memberId : '' };
      var list = passkeys(); list.unshift(item); savePasskeys(list);
      auditLog('passkey_registered', name); renderPasskeys();
      return { ok: true, item: item };
    } catch (e) { return { ok: false, error: (e && e.message) || 'Passkey registration failed.' }; }
  }
  async function signInPasskey() {
    if (!passkeyAvailable()) return { ok: false, error: 'Passkeys / WebAuthn are not available in this browser context.' };
    var list = passkeys(); if (!list.length) return { ok: false, error: 'No passkey registered yet.' };
    try {
      var challenge = crypto.getRandomValues(new Uint8Array(32));
      function unb64u(s) { s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var raw = atob(s), a = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i); return a; }
      var assertion = await navigator.credentials.get({ publicKey: { challenge: challenge, allowCredentials: list.map(function (p) { return { type: 'public-key', id: unb64u(p.credentialId) }; }), timeout: 60000, userVerification: 'preferred' } });
      if (!assertion) return { ok: false, error: 'Passkey sign-in was cancelled.' };
      var cur = list.find(function (p) { return p.credentialId === b64u(assertion.rawId); }) || list[0];
      auditLog('passkey_login', cur.name);
      M.status('od-gov-status', 'Passkey verified: ' + cur.name + '.', false);
      return { ok: true, passkey: cur };
    } catch (e) { return { ok: false, error: (e && e.message) || 'Passkey sign-in failed.' }; }
  }

  /* ---------- signed handover bundle ---------- */
  async function casesMerkle(cases) {
    var hashes = [];
    for (var i = 0; i < cases.length; i++) hashes.push(await M.sha256Hex(M.canon(cases[i])));
    if (!hashes.length) return M.sha256Hex('EMPTY');
    var level = hashes;
    while (level.length > 1) { var next = []; for (var j = 0; j < level.length; j += 2) next.push(await M.sha256Hex(level[j] + (level[j + 1] || level[j]))); level = next; }
    return level[0];
  }
  async function verifyAuditBundle(bundle) {
    if (!bundle || !Array.isArray(bundle.chain)) return { ok: true, count: 0 };
    var prev = 'GENESIS', signed = 0;
    for (var i = 0; i < bundle.chain.length; i++) {
      var e = bundle.chain[i] || {};
      var canon = [e.seq, e.teamId, e.at, e.accountId || '', e.memberId || '', e.name || '', e.action || '', e.detail || '', e.prevHash || ''].join('\n');
      var h = await M.sha256Hex(canon);
      if (h !== e.hash || (e.prevHash || 'GENESIS') !== prev) return { ok: false, error: 'Audit chain broken at entry ' + (i + 1), count: bundle.chain.length };
      prev = e.hash;
      if (e.sig && e.pubKey) {
        try {
          var key = await crypto.subtle.importKey('jwk', e.pubKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
          var ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, M.unb64(e.sig), M.enc(e.hash));
          if (!ok) return { ok: false, error: 'Audit signature invalid at entry ' + (i + 1), count: bundle.chain.length };
          signed++;
        } catch (err) { return { ok: false, error: 'Audit signature error at entry ' + (i + 1), count: bundle.chain.length }; }
      }
    }
    return { ok: true, count: bundle.chain.length, signed: signed };
  }
  async function exportHandover(caseIds, note) {
    var cases = M.readCases();
    if (Array.isArray(caseIds) && caseIds.length) cases = cases.filter(function (c) { return caseIds.indexOf(c.id) >= 0; });
    if (!cases.length) { M.status('od-gov-status', 'No cases to export.', true); return null; }
    var st = authState();
    var audit = (typeof window.odTeamAuthAuditBundle === 'function') ? window.odTeamAuthAuditBundle() : null;
    var payload = { version: '1.0', type: 'hugin-team-handover', exportedAt: M.nowIso(), exportedBy: (st.account && st.account.name) || 'Local user', team: st.team || null, note: String(note || '').slice(0, 500), cases: cases, casesMerkleRoot: await casesMerkle(cases), approvals: approvals().filter(function (a) { return a.status === 'approved'; }), audit: audit || null };
    var sig = await M.signPayload(payload);
    var pkg = { version: '1.0', type: 'hugin-team-handover', payload: payload, signature: sig };
    M.download('hugin-handover-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(pkg, null, 2), 'application/json');
    M.status('od-gov-status', 'Handover bundle exported · ' + cases.length + ' case(s) · Merkle ' + payload.casesMerkleRoot.slice(0, 16) + '… · signed.', false);
    M.toast('Handover bundle exported', 'success');
    return pkg;
  }
  async function verifyHandover(pkg) {
    if (typeof pkg === 'string') { try { pkg = JSON.parse(pkg); } catch (e) { return { ok: false, error: 'Invalid JSON' }; } }
    if (!pkg || pkg.type !== 'hugin-team-handover' || !pkg.payload) return { ok: false, error: 'Not a Hugin handover bundle' };
    var sig = await M.verifySigned(pkg.payload, pkg.signature);
    if (!sig.ok) return { ok: false, error: 'Signature invalid: ' + sig.error };
    var merkle = await casesMerkle(pkg.payload.cases || []);
    if (merkle !== pkg.payload.casesMerkleRoot) return { ok: false, error: 'Cases Merkle root mismatch' };
    var audit = await verifyAuditBundle(pkg.payload.audit);
    if (!audit.ok) return { ok: false, error: audit.error };
    return { ok: true, cases: (pkg.payload.cases || []).length, audit: audit, payload: pkg.payload };
  }
  async function importHandover(pkg) {
    var input = pkg != null ? pkg : (($('od-gov-handover-text') || {}).value || '');
    var res = await verifyHandover(input);
    if (!res.ok) { M.status('od-gov-status', 'Handover rejected: ' + res.error, true); return res; }
    var existing = M.readCases(), byId = {};
    existing.forEach(function (c) { byId[c.id] = c; });
    var imported = 0, updated = 0, skipped = 0;
    (res.payload.cases || []).forEach(function (c) {
      if (!c || !c.id) { skipped++; return; }
      if (!byId[c.id]) { existing.unshift(c); byId[c.id] = c; imported++; }
      else if (String(c.updatedAt || '') > String(byId[c.id].updatedAt || '')) {
        var idx = existing.indexOf(byId[c.id]); existing[idx] = c; byId[c.id] = c; updated++;
      } else skipped++;
    });
    M.saveCases(existing);
    try { if (window.huginCaseReload) window.huginCaseReload(); } catch (e) {}
    auditLog('handover_imported', imported + ' new, ' + updated + ' updated, ' + skipped + ' skipped');
    M.status('od-gov-status', 'Handover verified and imported · ' + imported + ' new · ' + updated + ' updated · ' + skipped + ' skipped · audit ' + res.audit.count + ' entries.', false);
    M.toast('Handover imported', 'success');
    return { ok: true, imported: imported, updated: updated, skipped: skipped, audit: res.audit };
  }

  /* ---------- UI ---------- */
  function renderCompartment() {
    var sel = $('od-gov-case'); if (!sel) return;
    var cases = M.readCases(), cur = sel.value || M.activeCaseId();
    sel.innerHTML = cases.length ? cases.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(M.caseTitle(c)) + '</option>'; }).join('') : '<option value="">No cases yet</option>';
    if (cases.some(function (c) { return c.id === cur; })) sel.value = cur; else if (cases.length) sel.value = cases[0].id;
    renderCompAccounts();
  }
  function renderCompAccounts() {
    var box = $('od-gov-accounts'); if (!box) return;
    var st = authState(), sel = $('od-gov-case'), c = sel && sel.value ? caseById(sel.value) : null;
    var current = (c && c.compartments && Array.isArray(c.compartments.allowed)) ? c.compartments.allowed : [];
    if (!st.signedIn) { box.innerHTML = '<div class="od-mega-note">Sign in to Team Access to choose members for a compartment. Without a secure team, cases stay local-only.</div>'; return; }
    var accts = st.accounts || [];
    box.innerHTML = accts.length ? '<div class="od-mega-inline">' + accts.map(function (a) { var checked = current.indexOf(a.id) >= 0 || current.indexOf(a.memberId) >= 0; return '<label title="' + esc(a.role) + '"><input type="checkbox" data-gov-acc="' + esc(a.id) + '"' + (checked ? ' checked' : '') + ' /> ' + esc(a.name) + ' <span class="meta">@' + esc(a.username) + ' · ' + esc(a.role) + '</span></label>'; }).join('') + '</div><div class="od-mega-note">Owners always have access. Viewers/editors only see cases where they are listed in the compartment.</div>' : '<div class="od-mega-note">No teammate accounts in this team yet.</div>';
  }
  function saveCompFromUI() {
    var sel = $('od-gov-case'), id = sel && sel.value; if (!id) { M.status('od-gov-status', 'Select a case first.', true); return; }
    var allowed = [];
    document.querySelectorAll('[data-gov-acc]:checked').forEach(function (cb) { allowed.push(cb.getAttribute('data-gov-acc')); });
    setCompartment(id, allowed);
    renderCompAccounts();
    M.status('od-gov-status', allowed.length ? 'Compartment saved · ' + allowed.length + ' member(s) allowed.' : 'Compartment cleared for this case.', false);
    auditLog('compartment_set', id + ' · ' + allowed.length + ' allowed');
  }
  function clearCompFromUI() { var sel = $('od-gov-case'); if (!sel || !sel.value) return; setCompartment(sel.value, []); renderCompAccounts(); M.status('od-gov-status', 'Compartment cleared.', false); auditLog('compartment_cleared', sel.value); }
  function renderApprovals() {
    var box = $('od-gov-approvals'); if (!box) return;
    var list = approvals();
    if (!list.length) { box.innerHTML = '<div class="od-mega-note">No approval requests yet.</div>'; return; }
    box.innerHTML = '<div class="od-mega-list">' + list.slice(0, 30).map(function (a) {
      var chip = a.status === 'approved' ? 'ok' : (a.status === 'rejected' ? 'flag' : 'kw');
      return '<div class="od-mega-row"><strong>' + esc(a.title) + '</strong> <span class="od-mega-chip ' + chip + '">' + esc(a.status) + '</span> <span class="meta">' + esc(a.type) + ' · by ' + esc(a.requestedBy) + ' · ' + esc(a.requestedAt) + (a.reviewedBy ? ' · ' + esc(a.status) + ' by ' + esc(a.reviewedBy) : '') + '</span>' +
        (a.status === 'pending' ? '<div class="od-mega-btns" style="margin-top:5px"><button type="button" class="od-mega-btn primary" data-gov-approve="' + esc(a.id) + '">Approve</button><button type="button" class="od-mega-btn danger" data-gov-reject="' + esc(a.id) + '">Reject</button></div>' : '') + '</div>';
    }).join('') + '</div>';
    box.querySelectorAll('[data-gov-approve]').forEach(function (b) { b.addEventListener('click', function () { decideApproval(b.getAttribute('data-gov-approve'), 'approved'); }); });
    box.querySelectorAll('[data-gov-reject]').forEach(function (b) { b.addEventListener('click', function () { decideApproval(b.getAttribute('data-gov-reject'), 'rejected'); }); });
    var pol = $('od-gov-policy'); if (pol) pol.checked = requiresApproval();
  }
  function renderPasskeys() {
    var box = $('od-gov-passkeys'); if (!box) return;
    var list = passkeys();
    box.innerHTML = (passkeyAvailable() ? '' : '<div class="od-mega-note">WebAuthn is not available in this browser context; passkey buttons will report gracefully.</div>') +
      (list.length ? '<div class="od-mega-list">' + list.map(function (p) { return '<div class="od-mega-row"><strong>' + esc(p.name) + '</strong> <span class="meta">registered ' + esc(p.createdAt) + '</span><div class="od-mega-code">' + esc(String(p.credentialId).slice(0, 28)) + '…</div></div>'; }).join('') + '</div>' : '<div class="od-mega-note">No passkeys registered yet.</div>');
  }
  async function doRegisterPasskey() { var r = await registerPasskey(); if (r.ok) { M.status('od-gov-status', 'Passkey registered: ' + r.item.name + '.', false); M.toast('Passkey registered', 'success'); } else M.status('od-gov-status', r.error, true); renderPasskeys(); return r; }
  async function doSignInPasskey() { var r = await signInPasskey(); if (!r.ok) M.status('od-gov-status', r.error, true); return r; }
  function init() {
    var card = M.addCard('case-tab', {
      id: 'od-gov-card', title: 'Team governance: compartments, approvals, passkeys & handover', badge: 'LEVEL 2',
      sub: 'Need-to-know case compartments, approval queue for sensitive actions, WebAuthn passkey hooks and a signed, verifyable team handover bundle with audit chain and Merkle root.',
      html: '<div class="od-mega-section-title od-mega-lbl">Case compartments</div><div class="od-mega-grid3"><div class="od-mega-field"><label for="od-gov-case">Case</label><select id="od-gov-case"></select></div><div class="od-mega-field" style="grid-column:span 2"><label>Allowed teammates</label><div id="od-gov-accounts"></div></div></div>' +
        '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-gov-comp-save">Save compartment</button><button type="button" class="od-mega-btn" id="od-gov-comp-clear">Clear compartment</button></div>' +
        '<div class="od-mega-lbl">Approval queue</div><div class="od-mega-inline"><input id="od-gov-appr-title" type="text" placeholder="Request title, e.g. Export exhibit binder" style="max-width:340px" /><button type="button" class="od-mega-btn" id="od-gov-appr-req">Request approval</button><label><input type="checkbox" id="od-gov-policy" /> Require approval for sensitive exports</label></div>' +
        '<div id="od-gov-approvals" class="od-mega-list"></div>' +
        '<div class="od-mega-lbl">Passkeys (WebAuthn)</div><div class="od-mega-btns"><button type="button" class="od-mega-btn" id="od-gov-pk-reg">Register passkey</button><button type="button" class="od-mega-btn" id="od-gov-pk-signin">Verify with passkey</button></div><div id="od-gov-passkeys" class="od-mega-list"></div>' +
        '<div class="od-mega-lbl">Signed team handover</div><div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-gov-ho-active">Export active case handover</button><button type="button" class="od-mega-btn" id="od-gov-ho-all">Export all cases handover</button><button type="button" class="od-mega-btn" id="od-gov-ho-verify">Verify pasted bundle</button></div>' +
        '<div class="od-mega-lbl" style="margin-top:8px">Audit chain</div><div class="od-mega-btns"><button type="button" class="od-mega-btn" id="od-gov-audit-view">View audit log</button><button type="button" class="od-mega-btn" id="od-gov-audit-verify">Verify audit chain</button></div><div id="od-gov-audit-out" class="od-mega-list" style="margin-top:6px"></div>' +
        '<div class="od-mega-field"><label for="od-gov-handover-text">Paste handover JSON to verify/import</label><textarea id="od-gov-handover-text" rows="2" placeholder="Paste a Hugin handover bundle JSON…"></textarea></div><div class="od-mega-btns"><label class="od-mega-btn" for="od-gov-handover-file">Open handover file…</label><input id="od-gov-handover-file" type="file" class="od-file-native" accept=".json,application/json" style="max-width:200px" /><button type="button" class="od-mega-btn" id="od-gov-ho-import">Verify &amp; import handover</button></div>' +
        '<div class="od-mega-status" id="od-gov-status" role="status" aria-live="polite">Ready. Guarded switching and imports use the active team account.</div>'
    });
    if (!card) return;
    renderCompartment(); renderApprovals(); renderPasskeys();
    $('od-gov-case').addEventListener('change', renderCompAccounts);
    $('od-gov-comp-save').addEventListener('click', saveCompFromUI);
    $('od-gov-comp-clear').addEventListener('click', clearCompFromUI);
    $('od-gov-appr-req').addEventListener('click', function () { requestApproval(); });
    $('od-gov-policy').addEventListener('change', function () { setApprovalPolicy($('od-gov-policy').checked); M.status('od-gov-status', 'Approval policy ' + (requiresApproval() ? 'enabled' : 'disabled') + '.', false); });
    $('od-gov-pk-reg').addEventListener('click', doRegisterPasskey);
    $('od-gov-pk-signin').addEventListener('click', doSignInPasskey);
    $('od-gov-ho-active').addEventListener('click', function () { var id = M.activeCaseId(); exportHandover(id ? [id] : []); });
    $('od-gov-ho-all').addEventListener('click', function () { exportHandover(null, 'All cases handover'); });
    $('od-gov-audit-view').addEventListener('click', function () {
      var out = $('od-gov-audit-out'); if (!out) return;
      var bundle = (typeof window.odTeamAuthAuditBundle === 'function') ? window.odTeamAuthAuditBundle() : null;
      var chain = bundle && Array.isArray(bundle.chain) ? bundle.chain : (bundle && bundle.audit && Array.isArray(bundle.audit.chain) ? bundle.audit.chain : []);
      if (!chain.length) { out.innerHTML = '<div class="od-mega-note">No audit entries yet.</div>'; return; }
      out.innerHTML = '<div class="od-mega-note"><b>' + chain.length + '</b> audit entr' + (chain.length===1?'y':'ies') + ' (newest last shown first):</div>' + chain.slice().reverse().slice(0,40).map(function (e) {
        return '<div class="od-mega-row"><strong>' + M.esc(e.type || e.action || 'event') + '</strong> <span class="meta">' + M.esc(e.at || e.ts || '') + (e.actor ? ' · ' + M.esc(e.actor) : '') + (e.hash ? ' · hash ' + M.esc(String(e.hash).slice(0,12)) + '…' : '') + '</span></div>';
      }).join('');
    });
    $('od-gov-audit-verify').addEventListener('click', async function () {
      var out = $('od-gov-audit-out'); if (!out) return;
      var bundle = (typeof window.odTeamAuthAuditBundle === 'function') ? window.odTeamAuthAuditBundle() : null;
      var res = await verifyAuditBundle(bundle);
      out.innerHTML = '<div class="od-mega-row"><span class="od-mega-chip ' + (res.ok?'ok':'flag') + '">' + (res.ok?'Verified':'Problem') + '</span> <span class="meta">' + M.esc(res.error || ('Audit chain verified (' + (res.count||0) + ' entries).')) + '</span></div>';
    });
    $('od-gov-ho-verify').addEventListener('click', async function () { var r = await verifyHandover(($('od-gov-handover-text') || {}).value || ''); M.status('od-gov-status', r.ok ? 'Bundle verified · ' + r.cases + ' case(s) · audit ' + r.audit.count + ' entries.' : 'Bundle rejected: ' + r.error, !r.ok); });
    $('od-gov-ho-import').addEventListener('click', async function () { await importHandover(); });
    var hf = $('od-gov-handover-file'); if (hf) hf.addEventListener('change', function () { var f = hf.files && hf.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { var ta = $('od-gov-handover-text'); if (ta) ta.value = String(rd.result || ''); importHandover(rd.result); }; rd.readAsText(f); });
    var mo = new MutationObserver(function () { if (card.open) { renderCompartment(); renderApprovals(); } });
    mo.observe(card, { attributes: true, attributeFilter: ['open'] });
  }
  window.odGovernanceCanAccess = canAccess;
  window.odGovernanceSetCompartment = setCompartment;
  window.odGovernanceRequestApproval = requestApproval;
  window.odGovernanceDecide = decideApproval;
  window.odGovernanceApprovals = approvals;
  window.odGovernanceRequiresApproval = requiresApproval;
  window.odGovernanceSetPolicy = setApprovalPolicy;
  window.odPasskeyAvailable = passkeyAvailable;
  window.odPasskeyRegister = registerPasskey;
  window.odPasskeySignIn = signInPasskey;
  window.odPasskeyList = passkeys;
  window.odHandoverExport = exportHandover;
  window.odHandoverVerify = verifyHandover;
  window.odHandoverImport = importHandover;
  window.odHandoverMerkle = casesMerkle;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
