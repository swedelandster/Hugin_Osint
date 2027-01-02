/* ===== v9.731: Secure Team Access - local user + team login, ECDSA-signed audit chain ===== */
(function () {
  'use strict';
  var ACCOUNTS_KEY = 'hugin_auth_accounts_v1';
  var TEAMS_KEY = 'hugin_auth_teams_v1';
  var AUDIT_KEY = 'hugin_auth_audit_v1';
  var SESSION_SKEY = 'hugin_auth_session_v1';
  var LAST_TEAM_KEY = 'hugin_auth_last_team_v1';
  var THROTTLE_KEY = 'hugin_auth_throttle_v1';
  var PW_ITER = 210000;
  var KEY_ITER = 150000;
  var ROLE_RANK = { viewer: 1, editor: 2, owner: 3 };
  var COLORS = ['#22d3ee', '#a78bfa', '#4ade80', '#fb7185', '#fbbf24', '#f472b6', '#60a5fa', '#2dd4bf'];
  var AUDIT_LIMIT = 2000;

  var current = null;           // { team, account, privateKey, publicKey }
  var overlay = null;
  var panelMode = 'locked';     // 'locked' | 'panel'
  var panelTab = 'team';
  var lastActivity = Date.now();
  var idleTimer = null;
  var initialized = false;
  var loginBusy = false;

  function $(id) { return document.getElementById(id); }
  function stamp() { return new Date().toISOString(); }
  function uid(p) { return p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function toast(m, k) { if (typeof window.odToast === 'function') { try { window.odToast(m, k || 'info'); } catch (e) {} } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function ssDel(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  function parse(raw, def) { try { var v = JSON.parse(raw); return v == null ? def : v; } catch (e) { return def; } }
  function enc(s) { return new TextEncoder().encode(String(s)); }
  function dec(buf) { return new TextDecoder().decode(buf); }
  function b64(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(str) { var raw = atob(String(str || '')), a = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i); return a; }
  function subtle() { return !!(window.crypto && window.crypto.subtle); }
  function normUser(v) { return String(v || '').trim().toLowerCase().replace(/\s+/g, ''); }
  function cleanRole(r) { return (r === 'owner' || r === 'editor' || r === 'viewer') ? r : 'viewer'; }

  /* ---------- storage ---------- */
  function loadAccounts() { var d = parse(lsGet(ACCOUNTS_KEY), { accounts: [] }); return (d && Array.isArray(d.accounts)) ? d.accounts : []; }
  function saveAccounts(list) { lsSet(ACCOUNTS_KEY, JSON.stringify({ version: 1, accounts: list || [] })); }
  function loadTeams() { var d = parse(lsGet(TEAMS_KEY), { teams: [] }); return (d && Array.isArray(d.teams)) ? d.teams : []; }
  function saveTeams(list) { lsSet(TEAMS_KEY, JSON.stringify({ version: 1, teams: list || [] })); }
  function loadAudit() { var d = parse(lsGet(AUDIT_KEY), { teams: {} }); if (!d || typeof d !== 'object') d = { teams: {} }; if (!d.teams || typeof d.teams !== 'object') d.teams = {}; return d; }
  function saveAudit(d) { lsSet(AUDIT_KEY, JSON.stringify(d)); }
  function teamById(id) { return loadTeams().find(function (t) { return t.id === id; }) || null; }
  function teamByCode(code) { code = String(code || '').trim().toUpperCase(); return loadTeams().find(function (t) { return String(t.code || '').toUpperCase() === code; }) || null; }
  function accountsForTeam(teamId) { return loadAccounts().filter(function (a) { return a.teamId === teamId; }); }
  function findAccount(teamId, username) { username = normUser(username); return accountsForTeam(teamId).find(function (a) { return a.username === username; }) || null; }
  function authManaged() { return loadTeams().some(function (t) { return t.requireLogin !== false; }); }
  function loadThrottle() { var d = parse(lsGet(THROTTLE_KEY), {}); return (d && typeof d === 'object') ? d : {}; }
  function saveThrottle(d) { lsSet(THROTTLE_KEY, JSON.stringify(d || {})); }
  function throttleRemaining(key) {
    var db = loadThrottle(); var e = db[key]; if (!e) return 0;
    var left = Number(e.until || 0) - Date.now();
    if (left <= 0) { delete db[key]; saveThrottle(db); return 0; }
    return left;
  }
  function markLoginFailure(key) {
    var db = loadThrottle(); var e = db[key] || { count: 0, until: 0 };
    e.count = Number(e.count || 0) + 1;
    if (e.count >= 5) { e.until = Date.now() + 60000; e.count = 0; }
    db[key] = e; saveThrottle(db);
  }
  function clearLoginFailure(key) { var db = loadThrottle(); if (db[key]) { delete db[key]; saveThrottle(db); } }

  /* ---------- crypto ---------- */
  async function sha256Hex(text) {
    var d = await crypto.subtle.digest('SHA-256', enc(text));
    return Array.from(new Uint8Array(d)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  async function pwHash(password, saltB64, iter) {
    var base = await crypto.subtle.importKey('raw', enc(password), 'PBKDF2', false, ['deriveBits']);
    var bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64(saltB64), iterations: iter || PW_ITER, hash: 'SHA-256' }, base, 256);
    return b64(bits);
  }
  function safeEqual(a, b) {
    a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false;
    var diff = 0; for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0;
  }
  async function deriveAesKey(password, saltB64, iter) {
    var base = await crypto.subtle.importKey('raw', enc(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: iter || KEY_ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function encryptPrivateJwk(jwk, password) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var key = await deriveAesKey(password, b64(salt), KEY_ITER);
    var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc(JSON.stringify(jwk)));
    return { alg: 'AES-GCM', kdf: 'PBKDF2-SHA256', iter: KEY_ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
  }
  async function decryptPrivateJwk(box, password) {
    var key = await deriveAesKey(password, box.salt, Number(box.iter) || KEY_ITER);
    var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
    return JSON.parse(dec(pt));
  }
  async function generateKeyPair() {
    var kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    var pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
    var priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
    return { publicKey: kp.publicKey, privateKey: kp.privateKey, pubJwk: pub, privJwk: priv, pubFp: await sha256Hex(JSON.stringify(pub)) };
  }
  async function signHash(privateKey, hash) {
    var sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, enc(hash));
    return b64(sig);
  }
  async function verifyHash(pubJwk, hash, sigB64) {
    try {
      var key = await crypto.subtle.importKey('jwk', pubJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(sigB64), enc(hash));
    } catch (e) { return false; }
  }
  function teamCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    var rnd = crypto.getRandomValues(new Uint8Array(8));
    for (var i = 0; i < 8; i++) out += chars[rnd[i] % chars.length];
    return out;
  }

  /* ---------- audit chain ---------- */
  function auditCanonical(e) {
    return [e.seq, e.teamId, e.at, e.accountId || '', e.memberId || '', e.name || '', e.action || '', e.detail || '', e.prevHash || ''].join('\n');
  }
  async function appendAudit(teamId, action, detail, accountOverride) {
    var db = loadAudit();
    var list = Array.isArray(db.teams[teamId]) ? db.teams[teamId] : [];
    var last = list.length ? list[list.length - 1] : null;
    var prev = last ? last.hash : 'GENESIS';
    var seq = last ? (Number(last.seq) + 1) : 1;
    var acc = accountOverride || (current && current.account) || null;
    var entry = {
      seq: seq, teamId: teamId, at: stamp(),
      accountId: acc ? acc.id : '', memberId: acc ? acc.memberId : '',
      name: acc ? acc.name : 'System', action: String(action || 'event').slice(0, 60),
      detail: String(detail || '').slice(0, 400), prevHash: prev, hash: '', sig: '', pubKey: null, pubFp: ''
    };
    entry.hash = await sha256Hex(auditCanonical(entry));
    if (acc && current && current.account && current.account.id === acc.id && current.privateKey) {
      try {
        entry.sig = await signHash(current.privateKey, entry.hash);
        entry.pubKey = acc.pubKey || (current.publicKey ? await crypto.subtle.exportKey('jwk', current.publicKey) : null);
        entry.pubFp = acc.pubFp || await sha256Hex(JSON.stringify(entry.pubKey));
      } catch (e) { entry.sig = ''; }
    }
    list.push(entry);
    if (list.length > AUDIT_LIMIT) list = list.slice(list.length - AUDIT_LIMIT);
    db.teams[teamId] = list;
    saveAudit(db);
    return entry;
  }
  async function verifyTeamAudit(teamId) {
    var db = loadAudit();
    var list = Array.isArray(db.teams[teamId]) ? db.teams[teamId] : [];
    if (!list.length) return { ok: true, count: 0, signed: 0, unsigned: 0, brokenAt: 0, error: '' };
    var prev = list[0].prevHash || 'GENESIS', signed = 0, unsigned = 0;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (String(e.prevHash || '') !== String(prev)) return { ok: false, count: list.length, signed: signed, unsigned: unsigned, brokenAt: i + 1, error: 'Previous hash mismatch at entry ' + e.seq };
      var h = await sha256Hex(auditCanonical(e));
      if (h !== e.hash) return { ok: false, count: list.length, signed: signed, unsigned: unsigned, brokenAt: i + 1, error: 'Entry hash mismatch at entry ' + e.seq };
      if (e.sig) {
        if (!e.pubKey) return { ok: false, count: list.length, signed: signed, unsigned: unsigned, brokenAt: i + 1, error: 'Missing public key at entry ' + e.seq };
        var fp = await sha256Hex(JSON.stringify(e.pubKey));
        if (fp !== e.pubFp) return { ok: false, count: list.length, signed: signed, unsigned: unsigned, brokenAt: i + 1, error: 'Public key fingerprint mismatch at entry ' + e.seq };
        var v = await verifyHash(e.pubKey, e.hash, e.sig);
        if (!v) return { ok: false, count: list.length, signed: signed, unsigned: unsigned, brokenAt: i + 1, error: 'Invalid signature at entry ' + e.seq };
        signed++;
      } else unsigned++;
      prev = e.hash;
    }
    return { ok: true, count: list.length, signed: signed, unsigned: unsigned, brokenAt: 0, error: '' };
  }
  function auditBundle(team) {
    var db = loadAudit();
    var list = Array.isArray(db.teams[team.id]) ? db.teams[team.id] : [];
    return {
      app: 'Hugin Secure Team Audit', version: 1, algorithm: 'ECDSA P-256 / SHA-256', hashChain: 'SHA-256',
      exportedAt: stamp(), exportedBy: current ? { id: current.account.id, name: current.account.name, username: current.account.username } : null,
      team: { id: team.id, name: team.name, code: team.code }, chain: list
    };
  }

  /* ---------- collab bridge ---------- */
  function collabRoster() {
    var a = parse(lsGet('hugin_collab_team_v1'), []);
    return Array.isArray(a) ? a : [];
  }
  function saveCollabRoster(list) { lsSet('hugin_collab_team_v1', JSON.stringify(list)); }
  function syncCollabRoster(team, accounts) {
    var oldRoster = collabRoster();
    var oldMap = {};
    oldRoster.forEach(function (m) { if (m && m.id) oldMap[m.id] = m; });
    var list = (accounts || []).filter(function (a) { return a && a.teamId === team.id; }).map(function (a) {
      var old = oldMap[a.memberId] || {};
      return {
        id: a.memberId, name: a.name, role: cleanRole(a.role),
        color: old.color || a.color || COLORS[0], avatar: old.avatar || a.avatar || '',
        createdAt: old.createdAt || a.createdAt || stamp(), updatedAt: stamp()
      };
    });
    if (list.length && !list.some(function (m) { return m.role === 'owner'; })) list[0].role = 'owner';
    saveCollabRoster(list);
  }
  function activateCollab() {
    if (!current) return;
    syncCollabRoster(current.team, loadAccounts());
    try { if (typeof window.odCollabPollCases === 'function') window.odCollabPollCases(); } catch (e) {}
    try { if (typeof window.odCollabSetActive === 'function') window.odCollabSetActive(current.account.memberId); } catch (e) {}
    updateTopbar();
  }
  window.odTeamAuthCollabMemberId = function () { return current && current.account ? current.account.memberId : ''; };
  window.odTeamAuthCollabTeam = function () {
    if (!current) return null;
    var accounts = accountsForTeam(current.team.id);
    return accounts.map(function (a) {
      return { id: a.memberId, name: a.name, role: cleanRole(a.role), color: a.color || COLORS[0], avatar: a.avatar || '', createdAt: a.createdAt || stamp(), updatedAt: a.updatedAt || a.createdAt || stamp() };
    });
  };
  window.odTeamAuthIsLocked = function () {
    var teams = loadTeams();
    if (!teams.length) return false;
    if (current) return true;
    return teams.some(function (t) { return t.requireLogin !== false; });
  };
  window.odTeamAuthOnEvent = function (ev) {
    if (!ev || !current) return;
    try {
      var acc = accountsForTeam(current.team.id).find(function (a) { return a.memberId === ev.memberId; }) || null;
      if (acc && ev.memberId === current.account.memberId) {
        appendAudit(current.team.id, 'collab', ev.text, current.account).then(function () { if (panelMode === 'panel' && panelTab === 'audit') renderPanel(); });
      } else {
        // event from another member: record hash-chained entry attributed to that member, signed only if they are current (not here)
        (async function () {
          var db = loadAudit(); var list = Array.isArray(db.teams[current.team.id]) ? db.teams[current.team.id] : [];
          var last = list.length ? list[list.length - 1] : null;
          var e = { seq: last ? Number(last.seq) + 1 : 1, teamId: current.team.id, at: new Date(ev.at || Date.now()).toISOString(), accountId: acc ? acc.id : '', memberId: ev.memberId || '', name: ev.name || 'Member', action: 'collab', detail: String(ev.text || '').slice(0, 400), prevHash: last ? last.hash : 'GENESIS', hash: '', sig: '', pubKey: null, pubFp: '' };
          e.hash = await sha256Hex(auditCanonical(e)); list.push(e); if (list.length > AUDIT_LIMIT) list = list.slice(list.length - AUDIT_LIMIT); db.teams[current.team.id] = list; saveAudit(db);
        })();
      }
    } catch (e) {}
  };

  /* ---------- account / team operations ---------- */
  async function createTeam(opts) {
    var teamName = String(opts.teamName || '').trim().slice(0, 60);
    var teamPass = String(opts.teamPassword || '');
    var name = String(opts.name || '').trim().slice(0, 60);
    var username = normUser(opts.username);
    var password = String(opts.password || '');
    if (!teamName) throw new Error('Enter a team name.');
    if (teamPass.length < 8) throw new Error('Team password must be at least 8 characters.');
    if (!name) throw new Error('Enter your display name.');
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error('Username must be 3–32 characters: a–z, 0-9, dot, dash or underscore.');
    if (password.length < 8) throw new Error('User password must be at least 8 characters.');
    if (!subtle()) throw new Error('WebCrypto is not available in this browser.');
    var teams = loadTeams();
    var code, teamId;
    do { code = teamCode(); teamId = 'team_' + code.toLowerCase(); } while (teamByCode(code) || teams.some(function (t) { return t.id === teamId; }));
    var tsalt = b64(crypto.getRandomValues(new Uint8Array(16))), usalt = b64(crypto.getRandomValues(new Uint8Array(16)));
    var team = { id: teamId, name: teamName, code: code, createdAt: stamp(), createdBy: username, requireLogin: opts.requireLogin !== false, idleMinutes: Number(opts.idleMinutes) || 10, pwSalt: tsalt, pwIter: PW_ITER, pwHash: await pwHash(teamPass, tsalt, PW_ITER) };
    var kp = await generateKeyPair();
    var roster = collabRoster();
    var owners = roster.filter(function (m) { return m && m.role === 'owner'; });
    var existing = owners[0] || roster[0] || null;
    var accounts = loadAccounts();
    // existing unlinked legacy members are kept in the roster, but the owner account maps to the current owner member
    var memberId = existing ? existing.id : uid('u');
    var avatar = existing && existing.avatar ? existing.avatar : '';
    var acc = {
      id: uid('a'), teamId: team.id, memberId: memberId, username: username, name: name, role: 'owner',
      color: existing && existing.color ? existing.color : COLORS[0], avatar: avatar,
      pwSalt: usalt, pwIter: PW_ITER, pwHash: await pwHash(password, usalt, PW_ITER),
      pubKey: kp.pubJwk, pubFp: kp.pubFp, encPriv: await encryptPrivateJwk(kp.privJwk, password), createdAt: stamp(), updatedAt: stamp()
    };
    teams.push(team); accounts.push(acc);
    saveTeams(teams); saveAccounts(accounts);
    current = { team: team, account: acc, privateKey: kp.privateKey, publicKey: kp.publicKey, privJwk: kp.privJwk };
    ssSet(SESSION_SKEY, JSON.stringify({ teamId: team.id, accountId: acc.id, at: Date.now() }));
    lsSet(LAST_TEAM_KEY, team.id);
    await syncCollabRoster(team, accounts);
    activateCollab();
    await appendAudit(team.id, 'team_created', 'Created secure team "' + teamName + '" (code ' + code + ')', acc);
    await appendAudit(team.id, 'account_created', 'Owner account @' + username + ' (' + name + ')', acc);
    // import existing activity feed into the signed chain if any
    try {
      var existingEvents = (typeof window.odCollabEvents === 'function' ? window.odCollabEvents() : []).slice().reverse();
      for (var i = 0; i < existingEvents.length; i++) {
        await appendAudit(team.id, 'collab_history', existingEvents[i].name + ': ' + existingEvents[i].text, acc);
      }
    } catch (e) {}
    return { team: team, account: acc };
  }

  async function addTeammate(opts) {
    if (!current) throw new Error('Sign in first.');
    if (current.account.role !== 'owner') throw new Error('Only a team owner can add accounts.');
    var name = String(opts.name || '').trim().slice(0, 60), username = normUser(opts.username), password = String(opts.password || ''), role = cleanRole(opts.role);
    if (!name) throw new Error('Enter a display name.');
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error('Username must be 3–32 characters: a–z, 0-9, dot, dash or underscore.');
    if (password.length < 8) throw new Error('Password must be at least 8 characters.');
    var accounts = loadAccounts();
    if (accounts.some(function (a) { return a.teamId === current.team.id && a.username === username; })) throw new Error('Username already exists in this team.');
    var kp = await generateKeyPair();
    var salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    var linkId = opts.linkMemberId || '';
    var roster = collabRoster(), existing = linkId ? roster.find(function (m) { return m.id === linkId; }) : null;
    var memberId = existing ? existing.id : uid('u');
    var acc = {
      id: uid('a'), teamId: current.team.id, memberId: memberId, username: username, name: name, role: role,
      color: existing && existing.color ? existing.color : COLORS[accounts.length % COLORS.length], avatar: existing && existing.avatar ? existing.avatar : '',
      pwSalt: salt, pwIter: PW_ITER, pwHash: await pwHash(password, salt, PW_ITER),
      pubKey: kp.pubJwk, pubFp: kp.pubFp, encPriv: await encryptPrivateJwk(kp.privJwk, password), createdAt: stamp(), updatedAt: stamp()
    };
    accounts.push(acc); saveAccounts(accounts);
    syncCollabRoster(current.team, accounts);
    try { if (typeof window.odCollabPollCases === 'function') window.odCollabPollCases(); } catch (e) {}
    await appendAudit(current.team.id, 'account_created', 'Added account @' + username + ' (' + name + ', ' + role + ')', current.account);
    return acc;
  }

  async function joinTeam(opts) {
    var code = String(opts.code || '').trim().toUpperCase();
    var teamPass = String(opts.teamPassword || '');
    var name = String(opts.name || '').trim().slice(0, 60), username = normUser(opts.username), password = String(opts.password || '');
    if (!code) throw new Error('Enter the team code.');
    if (!name) throw new Error('Enter your display name.');
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error('Username must be 3–32 characters: a–z, 0-9, dot, dash or underscore.');
    if (password.length < 8) throw new Error('User password must be at least 8 characters.');
    if (!subtle()) throw new Error('WebCrypto is not available in this browser.');
    var team = teamByCode(code);
    var teams = loadTeams(), accounts = loadAccounts();
    if (team) {
      var h = await pwHash(teamPass, team.pwSalt, Number(team.pwIter) || PW_ITER);
      if (!safeEqual(h, team.pwHash)) throw new Error('Wrong team password.');
    } else {
      var teamName = String(opts.teamName || '').trim().slice(0, 60);
      if (!teamName) throw new Error('Team code not found on this device. Enter the team name to join.');
      if (teamPass.length < 8) throw new Error('Team password must be at least 8 characters.');
      var tsalt = b64(crypto.getRandomValues(new Uint8Array(16)));
      team = { id: 'team_' + code.toLowerCase(), name: teamName, code: code, createdAt: stamp(), createdBy: username, requireLogin: true, idleMinutes: 10, pwSalt: tsalt, pwIter: PW_ITER, pwHash: await pwHash(teamPass, tsalt, PW_ITER) };
      teams.push(team); saveTeams(teams);
    }
    if (accounts.some(function (a) { return a.teamId === team.id && a.username === username; })) throw new Error('Username already exists in this team.');
    var kp = await generateKeyPair();
    var salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    var role = 'viewer'; // joining an existing team never grants owner; an owner must promote the account
    var acc = {
      id: uid('a'), teamId: team.id, memberId: uid('u'), username: username, name: name, role: role,
      color: COLORS[accounts.length % COLORS.length], avatar: '',
      pwSalt: salt, pwIter: PW_ITER, pwHash: await pwHash(password, salt, PW_ITER),
      pubKey: kp.pubJwk, pubFp: kp.pubFp, encPriv: await encryptPrivateJwk(kp.privJwk, password), createdAt: stamp(), updatedAt: stamp()
    };
    accounts.push(acc); saveAccounts(accounts);
    current = { team: team, account: acc, privateKey: kp.privateKey, publicKey: kp.publicKey, privJwk: kp.privJwk };
    ssSet(SESSION_SKEY, JSON.stringify({ teamId: team.id, accountId: acc.id, at: Date.now() }));
    lsSet(LAST_TEAM_KEY, team.id);
    await syncCollabRoster(team, accounts);
    activateCollab();
    await appendAudit(team.id, 'account_joined', 'Joined team "' + team.name + '" as @' + username + ' (' + name + ', ' + role + ')', acc);
    return { team: team, account: acc };
  }

  async function login(teamId, teamPassword, username, password) {
    if (arguments.length === 3) { password = username; username = teamPassword; teamPassword = ''; }
    var teams = loadTeams();
    var team = teamById(teamId) || teams.find(function (t) { return String(t.code || '').toUpperCase() === String(teamId || '').toUpperCase(); });
    if (!team) throw new Error('Select a team.');
    var throttleKey = team.id + '|' + normUser(username);
    var waitMs = throttleRemaining(throttleKey);
    if (waitMs > 0) throw new Error('Too many failed attempts. Try again in ' + Math.ceil(waitMs / 1000) + ' s.');
    if (teamPassword != null && String(teamPassword) !== '') {
      var th = await pwHash(teamPassword, team.pwSalt, Number(team.pwIter) || PW_ITER);
      if (!safeEqual(th, team.pwHash)) {
        markLoginFailure(throttleKey);
        try { await appendAudit(team.id, 'login_failed', 'Wrong team password for @' + normUser(username), null); } catch (e) {}
        throw new Error('Wrong team password.');
      }
    }
    var accounts = loadAccounts();
    var acc = accounts.find(function (a) { return a.teamId === team.id && a.username === normUser(username); }) || null;
    if (!acc) {
      markLoginFailure(throttleKey);
      try { await appendAudit(team.id, 'login_failed', 'Unknown user @' + normUser(username), null); } catch (e) {}
      throw new Error('Unknown user in this team.');
    }
    var uh = await pwHash(password, acc.pwSalt, Number(acc.pwIter) || PW_ITER);
    if (!safeEqual(uh, acc.pwHash)) {
      markLoginFailure(throttleKey);
      try { await appendAudit(team.id, 'login_failed', 'Wrong user password for @' + acc.username, null); } catch (e) {}
      throw new Error('Wrong user password.');
    }
    clearLoginFailure(throttleKey);
    var privJwk = await decryptPrivateJwk(acc.encPriv, password);
    var priv = await crypto.subtle.importKey('jwk', privJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    var pub = await crypto.subtle.importKey('jwk', acc.pubKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    acc.lastLoginAt = stamp();
    saveAccounts(accounts);
    current = { team: team, account: acc, privateKey: priv, publicKey: pub, privJwk: privJwk };
    if (overlay) overlay.hidden = true;
    document.body.classList.remove('od-ta-locked');
    ssSet(SESSION_SKEY, JSON.stringify({ teamId: team.id, accountId: acc.id, at: Date.now() }));
    lsSet(LAST_TEAM_KEY, team.id);
    lastActivity = Date.now();
    await syncCollabRoster(team, loadAccounts());
    activateCollab();
    await appendAudit(team.id, 'login', 'Signed in as @' + acc.username + ' (' + acc.name + ', ' + acc.role + ')', acc);
    return { team: team, account: acc };
  }

  async function changePassword(currentPassword, newPassword) {
    if (!current) throw new Error('Sign in first.');
    var np = String(newPassword || '');
    if (np.length < 8) throw new Error('New password must be at least 8 characters.');
    var accounts = loadAccounts();
    var acc = accounts.find(function (a) { return a.id === current.account.id && a.teamId === current.team.id; });
    if (!acc) throw new Error('Account not found.');
    var oldHash = await pwHash(String(currentPassword || ''), acc.pwSalt, Number(acc.pwIter) || PW_ITER);
    if (!safeEqual(oldHash, acc.pwHash)) throw new Error('Current password is wrong.');
    var salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    acc.pwSalt = salt;
    acc.pwIter = PW_ITER;
    acc.pwHash = await pwHash(np, salt, PW_ITER);
    acc.encPriv = await encryptPrivateJwk(current.privJwk, np);
    acc.updatedAt = stamp();
    saveAccounts(accounts);
    current.account = acc;
    await appendAudit(current.team.id, 'password_changed', 'Changed own password for @' + acc.username, acc);
    return true;
  }

  async function resetTeammatePassword(accountId, newPassword) {
    if (!current || current.account.role !== 'owner') throw new Error('Only a team owner can reset passwords.');
    var np = String(newPassword || '');
    if (np.length < 8) throw new Error('Temporary password must be at least 8 characters.');
    if (accountId === current.account.id) throw new Error('Use Change my password for your own account.');
    var accounts = loadAccounts();
    var acc = accounts.find(function (a) { return a.id === accountId && a.teamId === current.team.id; });
    if (!acc) throw new Error('Account not found.');
    var kp = await generateKeyPair();
    var salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    acc.pwSalt = salt;
    acc.pwIter = PW_ITER;
    acc.pwHash = await pwHash(np, salt, PW_ITER);
    acc.pubKey = kp.pubJwk; acc.pubFp = kp.pubFp;
    acc.encPriv = await encryptPrivateJwk(kp.privJwk, np);
    acc.updatedAt = stamp();
    saveAccounts(accounts);
    await appendAudit(current.team.id, 'password_reset', 'Reset password and signing key for @' + acc.username, current.account);
    return acc;
  }

  async function removeTeammate(accountId) {
    if (!current || current.account.role !== 'owner') throw new Error('Only a team owner can remove members.');
    if (accountId === current.account.id || accountId === current.account.memberId) throw new Error('Sign out to leave your own account.');
    var accounts = loadAccounts();
    var acc = accounts.find(function (a) { return a.teamId === current.team.id && (a.id === accountId || a.memberId === accountId); });
    if (!acc) throw new Error('Account not found.');
    if (acc.role === 'owner') {
      var owners = accounts.filter(function (a) { return a.teamId === current.team.id && a.role === 'owner'; });
      if (owners.length <= 1) throw new Error('The team must keep at least one owner.');
    }
    accounts = accounts.filter(function (a) { return a.id !== acc.id; });
    saveAccounts(accounts);
    syncCollabRoster(current.team, accounts);
    try { if (typeof window.odCollabPollCases === 'function') window.odCollabPollCases(); } catch (e) {}
    await appendAudit(current.team.id, 'account_removed', 'Removed account @' + acc.username + ' (' + acc.name + ', ' + acc.role + ')', current.account);
    return true;
  }

  async function rotateTeamCode() {
    if (!current || current.account.role !== 'owner') throw new Error('Only a team owner can rotate the team code.');
    var teams = loadTeams();
    var t = teams.find(function (x) { return x.id === current.team.id; });
    if (!t) throw new Error('Team not found.');
    var code;
    do { code = teamCode(); } while (teamByCode(code));
    var old = t.code;
    t.code = code;
    saveTeams(teams);
    current.team = t;
    await appendAudit(t.id, 'code_rotated', 'Rotated team code (old ' + old + ' → new ' + code + ')', current.account);
    return code;
  }

  async function transferOwnership(memberId) {
    if (!current || current.account.role !== 'owner') throw new Error('Only a team owner can transfer ownership.');
    var accounts = loadAccounts();
    var target = accounts.find(function (a) { return a.teamId === current.team.id && (a.memberId === memberId || a.id === memberId); });
    if (!target) throw new Error('Member account not found.');
    if (target.id === current.account.id) throw new Error('You are already the owner.');
    var self = accounts.find(function (a) { return a.id === current.account.id; });
    var oldOwner = current.account;
    target.role = 'owner'; target.updatedAt = stamp();
    if (self) { self.role = 'editor'; self.updatedAt = stamp(); }
    saveAccounts(accounts);
    if (self) current.account = self;
    syncCollabRoster(current.team, accounts);
    try { if (typeof window.odCollabPollCases === 'function') window.odCollabPollCases(); } catch (e) {}
    try { if (typeof window.odCollabSetActive === 'function' && current) window.odCollabSetActive(current.account.memberId); } catch (e) {}
    await appendAudit(current.team.id, 'ownership_transferred', 'Transferred ownership from @' + oldOwner.username + ' to @' + target.username, current.account);
    updateTopbar();
    return target;
  }

  async function leaveTeamSelf() {
    if (!current) throw new Error('Sign in first.');
    var accounts = loadAccounts();
    var self = accounts.find(function (a) { return a.id === current.account.id && a.teamId === current.team.id; });
    if (!self) throw new Error('Account not found.');
    if (self.role === 'owner') {
      var owners = accounts.filter(function (a) { return a.teamId === current.team.id && a.role === 'owner'; });
      if (owners.length <= 1) throw new Error('Transfer ownership or delete the team before leaving.');
    }
    var teamName = current.team.name;
    accounts = accounts.filter(function (a) { return a.id !== self.id; });
    saveAccounts(accounts);
    syncCollabRoster(current.team, accounts);
    await appendAudit(current.team.id, 'account_left', 'Left team as @' + self.username, self);
    current = null; ssDel(SESSION_SKEY);
    try { if (typeof window.odCollabClose === 'function') window.odCollabClose(); } catch (e) {}
    updateTopbar();
    if (authManaged()) showLock('You left ' + teamName + '. Sign in with another account or reload for free local mode.');
    return true;
  }

  async function lockTeam(reason) {
    if (current) {
      try { await appendAudit(current.team.id, reason === 'idle' ? 'locked_idle' : 'signed_out', reason === 'idle' ? 'Locked after inactivity' : 'Signed out', current.account); } catch (e) {}
    }
    if (current) syncCollabRoster(current.team, loadAccounts());
    current = null; lastActivity = Date.now(); ssDel(SESSION_SKEY);
    try { if (typeof window.odCollabClose === 'function') window.odCollabClose(); } catch (e) {}
    updateTopbar();
    if (authManaged()) showLock(reason === 'idle' ? 'Session locked after inactivity. Sign in again to continue.' : 'Signed out. Sign in to continue.');
    else if (overlay) overlay.hidden = true;
  }

  async function changeRole(accountId, role) {
    if (!current || current.account.role !== 'owner') throw new Error('Only a team owner can change roles.');
    role = cleanRole(role);
    var accounts = loadAccounts(), acc = accounts.find(function (a) { return a.teamId === current.team.id && (a.id === accountId || a.memberId === accountId); });
    if (!acc) throw new Error('Account not found.');
    if (acc.role === 'owner' && role !== 'owner') {
      var owners = accounts.filter(function (a) { return a.teamId === current.team.id && a.role === 'owner'; });
      if (owners.length <= 1) throw new Error('The team must keep at least one owner.');
    }
    var old = acc.role; acc.role = role; acc.updatedAt = stamp();
    saveAccounts(accounts);
    if (current.account.id === acc.id) { current.account.role = role; }
    syncCollabRoster(current.team, accounts);
    try { if (typeof window.odCollabPollCases === 'function') window.odCollabPollCases(); } catch (e) {}
    try { if (typeof window.odCollabSetActive === 'function' && current) window.odCollabSetActive(current.account.memberId); } catch (e) {}
    await appendAudit(current.team.id, 'role_changed', 'Changed @' + acc.username + ' from ' + old + ' to ' + role, current.account);
    return acc;
  }

  async function saveSettings(opts) {
    if (!current || current.account.role !== 'owner') throw new Error('Only a team owner can change security settings.');
    var teams = loadTeams(), t = teams.find(function (x) { return x.id === current.team.id; });
    if (!t) throw new Error('Team not found.');
    t.requireLogin = opts.requireLogin !== false;
    t.idleMinutes = Math.max(1, Math.min(120, Number(opts.idleMinutes) || 10));
    saveTeams(teams); current.team = t;
    await appendAudit(t.id, 'settings_changed', 'Require login on start: ' + (t.requireLogin ? 'on' : 'off') + '; auto-lock: ' + t.idleMinutes + ' min', current.account);
    return t;
  }

  /* ---------- UI ---------- */
  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'od-teamauth-overlay';
    overlay.className = 'od-ta-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div id="od-ta-lock" class="od-ta-lock" hidden>' +
        '<div class="od-ta-lock-card" role="dialog" aria-modal="true" aria-labelledby="od-ta-lock-title">' +
          '<div class="od-ta-brand"><span class="od-ta-shield" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.4-2.9 7.7-7 9-4.1-1.3-7-4.6-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg></span><div><div class="od-ta-kicker">HUGIN // SECURE TEAM</div><h3 id="od-ta-lock-title">Team sign-in</h3><p class="od-ta-sub">Local-first access · signed audit chain</p></div></div>' +
          '<div class="od-ta-form">' +
            '<div class="od-ta-group"><label for="od-ta-lock-team">Team</label><select id="od-ta-lock-team"></select></div>' +
            '<div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-lock-user">Username</label><input id="od-ta-lock-user" type="text" autocomplete="username" placeholder="username" /></div><div class="od-ta-group"><label for="od-ta-lock-pass">Password</label><input id="od-ta-lock-pass" type="password" autocomplete="current-password" placeholder="Password" /></div></div>' +
            '<div class="od-ta-actions"><button type="button" id="od-ta-lock-login" class="od-ta-btn primary">Sign in</button><span id="od-ta-lock-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div>' +
          '</div>' +
          '<div class="od-ta-lock-links"><button type="button" id="od-ta-lock-join-toggle" class="od-ta-link">Join team with code</button></div>' +
          '<div id="od-ta-lock-join" class="od-ta-form od-ta-joinform" hidden>' +
            '<div class="od-ta-rule"><span>JOIN TEAM</span></div>' +
            '<div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-join-code">Team code</label><input id="od-ta-join-code" type="text" maxlength="12" placeholder="8-character code" /></div><div class="od-ta-group"><label for="od-ta-join-teamname">Team name (new device)</label><input id="od-ta-join-teamname" type="text" maxlength="60" placeholder="Team name" /></div></div>' +
            '<div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-join-teampw">Team password</label><input id="od-ta-join-teampw" type="password" autocomplete="off" /></div><div class="od-ta-group"><label for="od-ta-join-name">Your display name</label><input id="od-ta-join-name" type="text" maxlength="60" /></div></div>' +
            '<div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-join-user">New username</label><input id="od-ta-join-user" type="text" maxlength="32" autocomplete="off" /></div><div class="od-ta-group"><label for="od-ta-join-pass">New password (min 8)</label><input id="od-ta-join-pass" type="password" autocomplete="new-password" /></div></div>' +
            '<div class="od-ta-actions"><button type="button" id="od-ta-join-submit" class="od-ta-btn primary">Create account &amp; join</button><span id="od-ta-join-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="od-ta-panel" class="od-ta-panel" role="dialog" aria-modal="true" aria-labelledby="od-ta-title" hidden>' +
        '<div class="od-ta-head"><div><div class="od-ta-kicker">HUGIN // SECURE TEAM</div><h3 id="od-ta-title">Team Access &amp; Audit</h3></div><button type="button" id="od-ta-close" class="od-ta-btn ghost" aria-label="Close team access">Close</button></div>' +
        '<div id="od-ta-panel-body" class="od-ta-body"></div>' +
      '</div>';
    document.body.appendChild(overlay);
    // lock handlers
    $('od-ta-lock-login').addEventListener('click', submitLockLogin);
    $('od-ta-lock-pass').addEventListener('keydown', function (e) { if (e.key === 'Enter') submitLockLogin(); });

    $('od-ta-lock-join-toggle').addEventListener('click', function () { var f = $('od-ta-lock-join'); f.hidden = !f.hidden; if (!f.hidden) $('od-ta-join-code').focus(); });
    $('od-ta-join-submit').addEventListener('click', submitJoin);
    $('od-ta-join-pass').addEventListener('keydown', function (e) { if (e.key === 'Enter') submitJoin(); });
    $('od-ta-close').addEventListener('click', closePanel);
    overlay.addEventListener('click', function (e) { if (e.target === overlay && panelMode === 'panel') closePanel(); });
    return overlay;
  }

  function setMsg(id, msg, kind) { var el = $(id); if (!el) return; el.textContent = msg || ''; el.className = 'od-ta-msg' + (kind ? ' ' + kind : ''); }

  function fillLockTeams() {
    var sel = $('od-ta-lock-team'); if (!sel) return;
    var teams = loadTeams(); sel.innerHTML = '';
    teams.forEach(function (t) { var o = document.createElement('option'); o.value = t.id; o.textContent = t.name + ' (' + t.code + ')'; sel.appendChild(o); });
    var last = lsGet(LAST_TEAM_KEY); if (last && teams.some(function (t) { return t.id === last; })) sel.value = last;
    if (!teams.length) sel.innerHTML = '<option value="">No secure teams on this device</option>';
  }

  async function submitLockLogin() {
    if (loginBusy) return;
    var teamId = $('od-ta-lock-team') ? $('od-ta-lock-team').value : '';
    var user = $('od-ta-lock-user') ? $('od-ta-lock-user').value : '';
    var pass = $('od-ta-lock-pass') ? $('od-ta-lock-pass').value : '';
    setMsg('od-ta-lock-msg', '');
    if (!teamId || !user || !pass) { setMsg('od-ta-lock-msg', 'Select a team and enter username and password.', 'err'); return; }
    loginBusy = true; var btn = $('od-ta-lock-login'); if (btn) btn.disabled = true;
    try {
      await login(teamId, '', user, pass);
      if (overlay) overlay.hidden = true;
      panelMode = 'panel';
      openPanel();
      toast('Signed in to ' + current.team.name + ' as ' + current.account.name + ' (' + current.account.role + ')', 'success');
    } catch (e) {
      setMsg('od-ta-lock-msg', (e && e.message) || 'Sign-in failed.', 'err');
    } finally { loginBusy = false; if (btn) btn.disabled = false; }
  }

  async function submitJoin() {
    if (loginBusy) return; loginBusy = true; var btn = $('od-ta-join-submit'); if (btn) btn.disabled = true; setMsg('od-ta-join-msg', '');
    try {
      await joinTeam({
        code: $('od-ta-join-code').value, teamName: $('od-ta-join-teamname').value, teamPassword: $('od-ta-join-teampw').value,
        name: $('od-ta-join-name').value, username: $('od-ta-join-user').value, password: $('od-ta-join-pass').value
      });
      ['od-ta-join-code','od-ta-join-teamname','od-ta-join-teampw','od-ta-join-name','od-ta-join-user','od-ta-join-pass'].forEach(function (id) { var e = $(id); if (e) e.value = ''; });
      if (overlay) overlay.hidden = true; panelMode = 'panel'; openPanel();
      toast('Joined ' + current.team.name + ' as ' + current.account.name + ' (viewer until promoted)', 'success');
    } catch (e) { setMsg('od-ta-join-msg', (e && e.message) || 'Could not join team.', 'err'); }
    finally { loginBusy = false; if (btn) btn.disabled = false; }
  }

  function showLock(msg) {
    ensureOverlay(); panelMode = 'locked';
    $('od-ta-lock').hidden = false; $('od-ta-panel').hidden = true; overlay.hidden = false;
    fillLockTeams();
    var jf = $('od-ta-lock-join'); if (jf) jf.hidden = true;
    setMsg('od-ta-lock-msg', msg || '');
    var up = $('od-ta-lock-pass'); if (up) up.value = '';
    var u = $('od-ta-lock-user'); if (u) { u.value = ''; setTimeout(function () { try { u.focus(); } catch (e) {} }, 60); }
    document.body.classList.add('od-ta-locked');
  }
  function closePanel() { if (!overlay) return; if (panelMode === 'locked' && authManaged()) return; overlay.hidden = true; }
  function openPanel() {
    ensureOverlay();
    if (!current && authManaged()) { showLock(''); return; }
    panelMode = 'panel'; $('od-ta-lock').hidden = true; $('od-ta-panel').hidden = false; overlay.hidden = false;
    document.body.classList.remove('od-ta-locked');
    renderPanel();
  }
  window.odTeamAuthToggle = function () {
    if (!current && authManaged()) { showLock(''); return; }
    if (overlay && !overlay.hidden && panelMode === 'panel') closePanel(); else openPanel();
  };

  function memberRows(team, accounts) {
    var owner = current && current.account.role === 'owner';
    var roster = collabRoster();
    return accounts.sort(function (a, b) { return (ROLE_RANK[b.role] || 0) - (ROLE_RANK[a.role] || 0) || a.name.localeCompare(b.name); }).map(function (a) {
      var rm = roster.find(function (m) { return m.id === a.memberId; });
      var fp = String(a.pubFp || '').slice(0, 12);
      var roleSel = '<select class="od-ta-select" data-ta-role="' + esc(a.id) + '"' + (owner ? '' : ' disabled') + '>' +
        ['owner', 'editor', 'viewer'].map(function (r) { return '<option value="' + r + '"' + (r === a.role ? ' selected' : '') + '>' + r[0].toUpperCase() + r.slice(1) + '</option>'; }).join('') + '</select>';
      return '<div class="od-ta-member" data-account-id="' + esc(a.id) + '">' +
        '<span class="od-ta-dot" style="--c:' + esc(a.color || '#22d3ee') + '"></span>' +
        '<div class="od-ta-member-main"><strong>' + esc(a.name) + (current && a.id === current.account.id ? ' <span class="od-ta-you">(you)</span>' : '') + '</strong>' +
        '<span class="od-ta-member-meta">@' + esc(a.username) + ' · key ' + esc(fp) + '…' + (rm ? '' : ' · not in collab roster') + '</span></div>' + roleSel + '</div>';
    }).join('');
  }

  function renderPanel() {
    var body = $('od-ta-panel-body'); if (!body) return;
    var teams = loadTeams(), accounts = loadAccounts();
    if (!teams.length) {
      body.innerHTML =
        '<div class="od-ta-section"><h4>Create a secure team</h4>' +
        '<p class="od-ta-p">Local-first team access: create one owner account with a team code and enrollment password. Each member has a personal password and an ECDSA P-256 signing key (private key encrypted locally). Team activity is written to a signed, hash-chained audit trail.</p>' +
        '<div class="od-ta-form">' +
          '<div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-new-team">Team name</label><input id="od-ta-new-team" type="text" maxlength="60" placeholder="e.g. Investigations Unit" /></div><div class="od-ta-group"><label for="od-ta-new-teampw">Team password (min 8)</label><input id="od-ta-new-teampw" type="password" autocomplete="new-password" /></div></div>' +
          '<div class="od-ta-rule"><span>OWNER USER LOGIN</span></div>' +
          '<div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-new-name">Display name</label><input id="od-ta-new-name" type="text" maxlength="60" placeholder="Your name" /></div><div class="od-ta-group"><label for="od-ta-new-user">Username</label><input id="od-ta-new-user" type="text" maxlength="32" placeholder="username" autocomplete="off" /></div></div>' +
          '<div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-new-pass">User password (min 8)</label><input id="od-ta-new-pass" type="password" autocomplete="new-password" /></div><div class="od-ta-group"><label>&nbsp;</label><label class="od-ta-check"><input id="od-ta-new-require" type="checkbox" checked /> Require team sign-in on start</label></div></div>' +
          '<div class="od-ta-actions"><button type="button" id="od-ta-create-btn" class="od-ta-btn primary">Create secure team</button><span id="od-ta-create-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div>' +
        '</div>' +
        '<p class="od-ta-note">No cloud and no telemetry. Accounts and the signed audit chain stay in this browser; share the team code + enrollment password so teammates can join on another device.</p></div>';
      $('od-ta-create-btn').addEventListener('click', async function () {
        var btn = this; if (loginBusy) return; loginBusy = true; btn.disabled = true; setMsg('od-ta-create-msg', 'Deriving keys…');
        try {
          await createTeam({
            teamName: $('od-ta-new-team').value, teamPassword: $('od-ta-new-teampw').value, name: $('od-ta-new-name').value,
            username: $('od-ta-new-user').value, password: $('od-ta-new-pass').value, requireLogin: $('od-ta-new-require').checked
          });
          ['od-ta-new-team','od-ta-new-teampw','od-ta-new-name','od-ta-new-user','od-ta-new-pass'].forEach(function (id) { var e = $(id); if (e) e.value = ''; });
          toast('Secure team created. Team code: ' + current.team.code, 'success'); renderPanel(); updateTopbar();
        } catch (e) { setMsg('od-ta-create-msg', (e && e.message) || 'Could not create team.', 'err'); }
        finally { loginBusy = false; btn.disabled = false; }
      });
      return;
    }
    if (!current) { showLock(''); return; }
    var team = current.team, acc = current.account, myAccounts = accountsForTeam(team.id);
    var owner = acc.role === 'owner';
    var db = loadAudit(), chain = Array.isArray(db.teams[team.id]) ? db.teams[team.id] : [];
    var unlinked = collabRoster().filter(function (m) { return m && m.id && !accounts.some(function (a) { return a.teamId === team.id && a.memberId === m.id; }); });
    var head =
      '<div class="od-ta-idcard"><span class="od-ta-avatar" style="--c:' + esc(acc.color || '#22d3ee') + '">' + esc(String(acc.name || '?').trim().slice(0, 2).toUpperCase()) + '</span>' +
      '<div class="od-ta-idmain"><strong>' + esc(acc.name) + ' <span class="od-ta-role">' + esc(acc.role) + '</span></strong><span>@' + esc(acc.username) + ' · ' + esc(team.name) + ' · code <code>' + esc(team.code) + '</code></span></div>' +
      '<button type="button" id="od-ta-signout" class="od-ta-btn danger">Lock / sign out</button></div>' +
      '<div class="od-ta-tabs"><button type="button" class="od-ta-tab' + (panelTab === 'team' ? ' active' : '') + '" data-ta-tab="team">Team</button><button type="button" class="od-ta-tab' + (panelTab === 'audit' ? ' active' : '') + '" data-ta-tab="audit">Audit chain <span class="od-ta-count">' + chain.length + '</span></button></div>';
    if (panelTab === 'team') {
      var changePwForm = '<div class="od-ta-section"><h4>Change my password</h4><div class="od-ta-form"><div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-cpw-old">Current password</label><input id="od-ta-cpw-old" type="password" autocomplete="current-password" /></div><div class="od-ta-group"><label for="od-ta-cpw-new">New password (min 8)</label><input id="od-ta-cpw-new" type="password" autocomplete="new-password" /></div></div><div class="od-ta-actions"><button type="button" id="od-ta-cpw-btn" class="od-ta-btn primary">Update password</button><span id="od-ta-cpw-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div></div></div>';
      var manageForm = owner ? (
        '<div class="od-ta-section"><h4>Manage member access</h4><div class="od-ta-form"><div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-manage-account">Member</label><select id="od-ta-manage-account">' +
        myAccounts.filter(function (a) { return a.id !== acc.id; }).map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + ' (@' + esc(a.username) + ' · ' + esc(a.role) + ')</option>'; }).join('') +
        '</select></div><div class="od-ta-group"><label for="od-ta-manage-pass">New temporary password (min 8)</label><input id="od-ta-manage-pass" type="password" autocomplete="new-password" /></div></div>' +
        '<div class="od-ta-actions"><button type="button" id="od-ta-reset-btn" class="od-ta-btn">Reset password</button><button type="button" id="od-ta-remove-btn" class="od-ta-btn danger">Remove member</button><span id="od-ta-manage-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div>' +
        '<p class="od-ta-note">Resetting a member generates a fresh signing key encrypted with the temporary password. The member can change it after signing in.</p></div></div>'
      ) : '';
      var addForm = owner ? (
        '<div class="od-ta-section"><h4>Add teammate account</h4>' +
        '<div class="od-ta-form"><div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-add-name">Display name</label><input id="od-ta-add-name" type="text" maxlength="60" /></div><div class="od-ta-group"><label for="od-ta-add-user">Username</label><input id="od-ta-add-user" type="text" maxlength="32" autocomplete="off" /></div></div>' +
        '<div class="od-ta-row2"><div class="od-ta-group"><label for="od-ta-add-pass">Temporary password (min 8)</label><input id="od-ta-add-pass" type="password" autocomplete="new-password" /></div><div class="od-ta-group"><label for="od-ta-add-role">Role</label><select id="od-ta-add-role"><option value="viewer">Viewer</option><option value="editor">Editor</option><option value="owner">Owner</option></select></div></div>' +
        (unlinked.length ? '<div class="od-ta-group"><label for="od-ta-add-link">Link existing collab member (optional)</label><select id="od-ta-add-link"><option value="">Create new member</option>' + unlinked.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + ' (' + esc(m.role) + ')</option>'; }).join('') + '</select></div>' : '') +
        '<div class="od-ta-actions"><button type="button" id="od-ta-add-btn" class="od-ta-btn primary">Add account</button><span id="od-ta-add-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div>' +
        '<p class="od-ta-note">Share the team code, team password and temporary user password with the teammate. They can join from the lock screen on another device; change the password later by creating a new account if needed.</p></div></div>'
      ) : '<p class="od-ta-note">Only a team owner can add accounts or change roles. You can still sign in, view team members and verify/export the audit chain.</p>';
      var settings = owner ? (
        '<div class="od-ta-section"><h4>Security settings</h4><div class="od-ta-inline"><label class="od-ta-check"><input id="od-ta-set-require" type="checkbox"' + (team.requireLogin !== false ? ' checked' : '') + ' /> Require team sign-in when the app opens</label>' +
        '<label for="od-ta-set-idle">Auto-lock after</label><select id="od-ta-set-idle" class="od-ta-select">' + [1,5,10,15,30,60].map(function (m) { return '<option value="' + m + '"' + ((Number(team.idleMinutes) || 10) === m ? ' selected' : '') + '>' + m + ' min</option>'; }).join('') + '</select>' +
        '<button type="button" id="od-ta-set-save" class="od-ta-btn">Save</button><span id="od-ta-set-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div>' +
        '<div class="od-ta-inline"><span class="od-ta-note" style="margin:0">Team code: <code>' + esc(team.code) + '</code></span><button type="button" id="od-ta-rotate-code" class="od-ta-btn">Generate new team code</button><span id="od-ta-code-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div></div>'
      ) : '';
      body.innerHTML = head +
        '<div class="od-ta-section"><h4>Team members &amp; roles</h4><div class="od-ta-members">' + memberRows(team, myAccounts) + '</div>' +
        '<p class="od-ta-note">Role changes update both the secure account and the collaboration roster. Private signing keys never leave the browser and are encrypted with each user’s password.</p></div>' +
        changePwForm + manageForm + addForm + settings;
    } else {
      body.innerHTML = head +
        '<div class="od-ta-section"><h4>Signed audit chain</h4>' +
        '<p class="od-ta-p">Every login, role change, team change and collaboration event is appended to a SHA-256 hash chain. Local actions are signed with the acting user’s ECDSA P-256 key; the latest ' + AUDIT_LIMIT + ' entries are kept.</p>' +
        '<div class="od-ta-actions"><button type="button" id="od-ta-verify" class="od-ta-btn primary">Verify chain</button><button type="button" id="od-ta-export" class="od-ta-btn">Export signed JSON</button><button type="button" id="od-ta-refresh" class="od-ta-btn ghost">Refresh</button><span id="od-ta-audit-msg" class="od-ta-msg" role="status" aria-live="polite"></span></div>' +
        '<div id="od-ta-audit-list" class="od-ta-audit-list"></div></div>';
    }
    // wire events
    var so = $('od-ta-signout'); if (so) so.addEventListener('click', function () { lockTeam('user'); });
    body.querySelectorAll('[data-ta-tab]').forEach(function (b) { b.addEventListener('click', function () { panelTab = b.getAttribute('data-ta-tab'); renderPanel(); }); });
    body.querySelectorAll('[data-ta-role]').forEach(function (sel) { sel.addEventListener('change', async function () {
      var id = sel.getAttribute('data-ta-role');
      try { await changeRole(id, sel.value); toast('Role updated.', 'success'); renderPanel(); } catch (e) { toast((e && e.message) || 'Could not change role.', 'warn'); renderPanel(); }
    }); });
    var addBtn = $('od-ta-add-btn'); if (addBtn) addBtn.addEventListener('click', async function () {
      addBtn.disabled = true; setMsg('od-ta-add-msg', 'Generating encrypted signing key…');
      try {
        await addTeammate({ name: $('od-ta-add-name').value, username: $('od-ta-add-user').value, password: $('od-ta-add-pass').value, role: $('od-ta-add-role').value, linkMemberId: $('od-ta-add-link') ? $('od-ta-add-link').value : '' });
        setMsg('od-ta-add-msg', 'Account added.', 'ok'); toast('Teammate account added.', 'success'); renderPanel();
      } catch (e) { setMsg('od-ta-add-msg', (e && e.message) || 'Could not add account.', 'err'); addBtn.disabled = false; }
    });
    var cpwBtn = $('od-ta-cpw-btn'); if (cpwBtn) cpwBtn.addEventListener('click', async function () {
      cpwBtn.disabled = true; setMsg('od-ta-cpw-msg', 'Re-encrypting signing key…');
      try {
        await changePassword($('od-ta-cpw-old').value, $('od-ta-cpw-new').value);
        $('od-ta-cpw-old').value = ''; $('od-ta-cpw-new').value = '';
        setMsg('od-ta-cpw-msg', 'Password updated.', 'ok'); toast('Password updated.', 'success');
      } catch (e) { setMsg('od-ta-cpw-msg', (e && e.message) || 'Could not update password.', 'err'); }
      finally { cpwBtn.disabled = false; }
    });
    var resetBtn = $('od-ta-reset-btn'); if (resetBtn) resetBtn.addEventListener('click', async function () {
      resetBtn.disabled = true; setMsg('od-ta-manage-msg', 'Generating encrypted signing key…');
      try {
        await resetTeammatePassword($('od-ta-manage-account').value, $('od-ta-manage-pass').value);
        $('od-ta-manage-pass').value = '';
        setMsg('od-ta-manage-msg', 'Password reset. Share the temporary password securely.', 'ok'); toast('Member password reset.', 'success');
      } catch (e) { setMsg('od-ta-manage-msg', (e && e.message) || 'Could not reset password.', 'err'); }
      finally { resetBtn.disabled = false; }
    });
    var removeBtn = $('od-ta-remove-btn'); if (removeBtn) removeBtn.addEventListener('click', async function () {
      var sel = $('od-ta-manage-account'); if (!sel || !sel.value) { setMsg('od-ta-manage-msg', 'Select a member first.', 'warn'); return; }
      removeBtn.disabled = true;
      try { await removeTeammate(sel.value); toast('Member removed.', 'success'); renderPanel(); }
      catch (e) { setMsg('od-ta-manage-msg', (e && e.message) || 'Could not remove member.', 'err'); removeBtn.disabled = false; }
    });
    var rotateBtn = $('od-ta-rotate-code'); if (rotateBtn) rotateBtn.addEventListener('click', async function () {
      rotateBtn.disabled = true; setMsg('od-ta-code-msg', 'Generating…');
      try { var newCode = await rotateTeamCode(); toast('New team code: ' + newCode, 'success'); renderPanel(); }
      catch (e) { setMsg('od-ta-code-msg', (e && e.message) || 'Could not rotate code.', 'err'); rotateBtn.disabled = false; }
    });
    var setSave = $('od-ta-set-save'); if (setSave) setSave.addEventListener('click', async function () {
      try { await saveSettings({ requireLogin: $('od-ta-set-require').checked, idleMinutes: $('od-ta-set-idle').value }); setMsg('od-ta-set-msg', 'Saved.', 'ok'); toast('Security settings saved.', 'success'); } catch (e) { setMsg('od-ta-set-msg', (e && e.message) || 'Could not save.', 'err'); }
    });
    if (panelTab === 'audit') {
      renderAuditList();
      $('od-ta-verify').addEventListener('click', async function () {
        setMsg('od-ta-audit-msg', 'Verifying…');
        var res = await verifyTeamAudit(current.team.id);
        if (res.ok) setMsg('od-ta-audit-msg', 'Chain valid · ' + res.count + ' entries · ' + res.signed + ' signed · ' + res.unsigned + ' unsigned', res.unsigned ? 'warn' : 'ok');
        else setMsg('od-ta-audit-msg', 'CHAIN INVALID: ' + res.error, 'err');
        renderAuditList(res);
      });
      $('od-ta-export').addEventListener('click', function () {
        try {
          var bundle = auditBundle(current.team);
          var blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'hugin-secure-audit-' + String(current.team.code || 'team').toLowerCase() + '-' + new Date().toISOString().slice(0, 10) + '.json';
          document.body.appendChild(a); a.click(); setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} a.remove(); }, 600);
          setMsg('od-ta-audit-msg', 'Exported ' + bundle.chain.length + ' signed entries.', 'ok');
        } catch (e) { setMsg('od-ta-audit-msg', 'Export failed.', 'err'); }
      });
      $('od-ta-refresh').addEventListener('click', function () { renderAuditList(); });
    }
  }

  async function renderAuditList(verifyRes) {
    var box = $('od-ta-audit-list'); if (!box || !current) return;
    var db = loadAudit(), list = Array.isArray(db.teams[current.team.id]) ? db.teams[current.team.id] : [];
    var res = verifyRes || await verifyTeamAudit(current.team.id);
    var html = '';
    if (!list.length) html = '<p class="od-ta-note">No audit entries yet.</p>';
    list.slice().reverse().slice(0, 60).forEach(function (e) {
      var t = ''; try { t = new Date(e.at).toLocaleString(); } catch (err) { t = e.at; }
      var state = e.sig ? 'signed' : 'unsigned';
      html += '<div class="od-ta-audit-row"><div class="od-ta-audit-top"><span class="od-ta-seq">#' + esc(e.seq) + '</span><strong>' + esc(e.name || 'System') + '</strong><span class="od-ta-audit-act">' + esc(e.action) + '</span><span class="od-ta-audit-time">' + esc(t) + '</span></div>' +
        '<div class="od-ta-audit-detail">' + esc(e.detail || '') + '</div>' +
        '<div class="od-ta-audit-meta"><span class="od-ta-pill ' + (e.sig ? 'ok' : 'warn') + '">' + state + '</span><code>' + esc(String(e.hash || '').slice(0, 20)) + '…</code>' + (e.sig ? '<span>sig ' + esc(String(e.sig).slice(0, 16)) + '…</span>' : '') + '</div></div>';
    });
    box.innerHTML = html;
    if (!verifyRes) {
      var msg = $('od-ta-audit-msg');
      if (msg && !msg.textContent) setMsg('od-ta-audit-msg', res.ok ? 'Chain valid · ' + res.count + ' entries · ' + res.signed + ' signed' : 'CHAIN INVALID: ' + res.error, res.ok ? (res.unsigned ? 'warn' : 'ok') : 'err');
    }
  }

  function updateTopbar() {
    var btn = $('od-teamauth-btn'), badge = $('od-teamauth-badge');
    if (!btn) return;
    var teams = loadTeams();
    if (current) {
      btn.setAttribute('data-state', 'on'); btn.setAttribute('aria-label', 'Team access — signed in as ' + current.account.name + ' (' + current.account.role + ')');
      if (badge) { badge.hidden = false; badge.textContent = '✓'; badge.className = 'od-ta-badge on'; }
    } else if (teams.length && teams.some(function (t) { return t.requireLogin !== false; })) {
      btn.setAttribute('data-state', 'locked'); btn.setAttribute('aria-label', 'Team access — locked');
      if (badge) { badge.hidden = false; badge.textContent = '!'; badge.className = 'od-ta-badge locked'; }
    } else {
      btn.setAttribute('data-state', 'idle'); btn.setAttribute('aria-label', 'Team access and audit');
      if (badge) { badge.hidden = true; badge.textContent = ''; badge.className = 'od-ta-badge'; }
    }
  }

  function injectButton() {
    if ($('od-teamauth-btn')) return;
    var collabBtn = $('od-collab-btn');
    if (!collabBtn || !collabBtn.parentNode) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'od-teamauth-btn'; btn.className = 'transparent-control'; btn.setAttribute('onclick', 'odTeamAuthToggle()');
    btn.setAttribute('aria-label', 'Team access and audit'); btn.setAttribute('aria-haspopup', 'dialog');
    btn.innerHTML = '<svg class="od-ui-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.4-2.9 7.7-7 9-4.1-1.3-7-4.6-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg><span id="od-teamauth-badge" class="od-ta-badge" hidden></span>';
    collabBtn.parentNode.insertBefore(btn, collabBtn);
  }

  function bindActivity() {
    ['pointerdown', 'keydown', 'mousemove', 'touchstart', 'wheel'].forEach(function (ev) {
      document.addEventListener(ev, function () { if (current) lastActivity = Date.now(); }, { passive: true });
    });
    if (idleTimer) clearInterval(idleTimer);
    idleTimer = setInterval(function () {
      if (!current) return;
      var mins = Number(current.team.idleMinutes) || 10;
      if (Date.now() - lastActivity > mins * 60000) { lockTeam('idle'); }
    }, 20000);
  }

  function init() {
    if (initialized) return; initialized = true;
    if (!subtle()) { /* still allow UI but operations will report WebCrypto missing */ }
    injectButton(); bindActivity(); updateTopbar();
    // clear stale tab session (no key material survives a reload)
    ssDel(SESSION_SKEY);
    if (authManaged()) showLock(''); else updateTopbar();
  }

  window.odTeamAuthOpen = openPanel;
  window.odTeamAuthLock = lockTeam;
  window.odTeamAuthVerifyAudit = verifyTeamAudit;
  window.odTeamAuthAuditBundle = function () { return current ? auditBundle(current.team) : null; };
  window.odTeamAuthState = function () {
    return {
      signedIn: !!current,
      team: current ? { id: current.team.id, name: current.team.name, code: current.team.code, requireLogin: current.team.requireLogin !== false, idleMinutes: Number(current.team.idleMinutes) || 10 } : null,
      account: current ? { id: current.account.id, username: current.account.username, name: current.account.name, role: current.account.role, memberId: current.account.memberId } : null,
      teams: loadTeams().map(function (t) { return { id: t.id, name: t.name, code: t.code }; }),
      accounts: current ? accountsForTeam(current.team.id).map(function (a) { return { id: a.id, username: a.username, name: a.name, role: a.role, memberId: a.memberId }; }) : []
    };
  };
  window.odTeamAuthCreateTeam = createTeam;
  window.odTeamAuthAddTeammate = addTeammate;
  window.odTeamAuthJoinTeam = joinTeam;
  window.odTeamAuthLogin = login;
  window.odTeamAuthChangeRole = changeRole;
  window.odTeamAuthSaveSettings = saveSettings;
  window.odTeamAuthChangePassword = changePassword;
  window.odTeamAuthResetPassword = resetTeammatePassword;
  window.odTeamAuthRemoveTeammate = removeTeammate;
  window.odTeamAuthRotateCode = rotateTeamCode;
  window.odTeamAuthTransferOwnership = transferOwnership;
  window.odTeamAuthLeaveTeam = leaveTeamSelf;
  window.odTeamAuthAudit = function () { return current ? (JSON.parse(JSON.stringify(loadAudit().teams[current.team.id] || []))) : []; };
  window.odTeamAuthResetLocal = function () { // test/help only: clears secure team auth data, leaves cases intact
    [ACCOUNTS_KEY, TEAMS_KEY, AUDIT_KEY, LAST_TEAM_KEY].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    ssDel(SESSION_SKEY); current = null; if (overlay) overlay.hidden = true; document.body.classList.remove('od-ta-locked'); updateTopbar();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
