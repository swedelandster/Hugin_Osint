
/* v9.471: valgfri kryptering ved eksport + dekryptering ved import */
var OD_ENC_T = { en: { expTitle:'Encrypt this export?', expSub:'The file can be saved as-is or encrypted with a password (AES-256).', decTitle:'Decrypt file', decSub:'This file is encrypted. Enter the password to open it.', no:'No, save as-is', yes:'Yes, encrypt', go:'Encrypt and save', decGo:'Decrypt', cancel:'Cancel', pass:'Password', pass2:'Repeat password', mismatch:'Passwords do not match.', short:'Password must be at least 4 characters.', wrong:'Wrong password – try again.', fail:'Encryption failed', file:'File' } };
(function () {
  var modal = null, resolveFn = null, mode = 'export', stage = 'ask';
  function langT() { var l = (document.getElementById('languageSelect') || {}).value || 'da'; return OD_ENC_T[l] || OD_ENC_T.en; }
  function build() {
    if (modal) return;
    modal = document.createElement('div');
    modal.id = 'od-enc-overlay';
    modal.className = 'od-enc-overlay';
    modal.innerHTML = '<div class="od-enc-box" role="dialog" aria-modal="true" aria-labelledby="od-enc-title">' +
      '<h3 id="od-enc-title"></h3><p id="od-enc-sub"></p><p id="od-enc-file" class="od-enc-file"></p>' +
      '<div class="od-enc-fields" id="od-enc-fields"><input type="password" id="od-enc-pass" autocomplete="new-password"><input type="password" id="od-enc-pass2" autocomplete="new-password"><div class="od-enc-err" id="od-enc-err"></div></div>' +
      '<div class="od-enc-actions"><button type="button" class="od-enc-btn ghost" data-enc="cancel"></button><button type="button" class="od-enc-btn" data-enc="no"></button><button type="button" class="od-enc-btn primary" data-enc="yes"></button><button type="button" class="od-enc-btn primary" data-enc="go" hidden></button><button type="button" class="od-enc-btn primary" data-enc="decgo" hidden></button></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(null); });
    modal.querySelector('[data-enc="cancel"]').addEventListener('click', function () { close(null); });
    modal.querySelector('[data-enc="no"]').addEventListener('click', function () { close(false); });
    modal.querySelector('[data-enc="yes"]').addEventListener('click', function () { stage = 'pass'; render(); });
    modal.querySelector('[data-enc="go"]').addEventListener('click', submitPass);
    modal.querySelector('[data-enc="decgo"]').addEventListener('click', submitDec);
    modal.querySelectorAll('input').forEach(function (inp) {
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (mode === 'decrypt') submitDec(); else submitPass(); } });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && modal.classList.contains('on')) close(null); });
  }
  function render() {
    var t = langT();
    var isDec = mode === 'decrypt';
    document.getElementById('od-enc-title').textContent = isDec ? t.decTitle : t.expTitle;
    document.getElementById('od-enc-sub').textContent = isDec ? t.decSub : t.expSub;
    var pass = document.getElementById('od-enc-pass'), pass2 = document.getElementById('od-enc-pass2');
    pass.placeholder = t.pass; pass2.placeholder = t.pass2;
    pass2.style.display = isDec ? 'none' : '';
    var showPass = isDec || stage === 'pass';
    document.getElementById('od-enc-fields').classList.toggle('on', showPass);
    document.querySelector('[data-enc="no"]').textContent = t.no;
    document.querySelector('[data-enc="yes"]').textContent = t.yes;
    document.querySelector('[data-enc="go"]').textContent = t.go;
    document.querySelector('[data-enc="decgo"]').textContent = t.decGo;
    document.querySelector('[data-enc="cancel"]').textContent = t.cancel;
    document.querySelector('[data-enc="no"]').hidden = isDec || stage === 'pass';
    document.querySelector('[data-enc="yes"]').hidden = isDec || stage === 'pass';
    document.querySelector('[data-enc="go"]').hidden = isDec || stage !== 'pass';
    document.querySelector('[data-enc="decgo"]').hidden = !isDec;
    document.getElementById('od-enc-err').textContent = '';
    if (showPass) setTimeout(function () { pass.value = ''; if (!isDec) pass2.value = ''; try { pass.focus(); } catch (e) {} }, 0);
  }
  function submitPass() {
    var t = langT();
    var p = document.getElementById('od-enc-pass').value || '';
    var p2 = document.getElementById('od-enc-pass2').value || '';
    var err = document.getElementById('od-enc-err');
    if (p.length < 4) { err.textContent = t.short; return; }
    if (p !== p2) { err.textContent = t.mismatch; return; }
    close({ encrypt: true, password: p });
  }
  function submitDec() {
    var p = document.getElementById('od-enc-pass').value || '';
    if (!p) { document.getElementById('od-enc-err').textContent = langT().wrong; return; }
    close(p);
  }
  function close(v) {
    if (!modal) return;
    var r = resolveFn; resolveFn = null;
    modal.classList.remove('on');
    document.getElementById('od-enc-pass').value = '';
    document.getElementById('od-enc-pass2').value = '';
    document.getElementById('od-enc-err').textContent = '';
    if (r) r(v);
  }
  window.odEncAsk = function (m, dname) {
    build();
    mode = (m === 'decrypt') ? 'decrypt' : 'export';
    stage = 'ask';
    var t = langT();
    document.getElementById('od-enc-file').textContent = dname ? (t.file + ': ' + dname) : '';
    render();
    modal.classList.add('on');
    return new Promise(function (res) { resolveFn = res; });
  };
  window.odEncAskIsOpen = function () { return !!(modal && modal.classList.contains('on')); };
})();
(function () {
  var origCreate = URL.createObjectURL, origRevoke = URL.revokeObjectURL, origClick = HTMLAnchorElement.prototype.click;
  var map = new Map();
  URL.createObjectURL = function (o) {
    var u = origCreate.call(URL, o);
    try { if (typeof Blob !== 'undefined' && o instanceof Blob) map.set(u, o); } catch (e) {}
    return u;
  };
  URL.revokeObjectURL = function (u) { try { map.delete(u); } catch (e) {} return origRevoke.call(URL, u); };
  function shouldGuard(blob, name) {
    if (!blob || !name || blob.size === 0) return false;
    if (/\.krypt(\.[^.]*)?$/i.test(name) || /krypteret/i.test(name)) return false;
    var t = (blob.type || '').toLowerCase();
    if (t.indexOf('image/') === 0 || t.indexOf('video/') === 0 || t.indexOf('audio/') === 0) return false;
    if (t && !(t.indexOf('text/') === 0 || t.indexOf('json') >= 0 || t.indexOf('xml') >= 0 || t.indexOf('csv') >= 0 || t.indexOf('markdown') >= 0 || t.indexOf('javascript') >= 0)) return false;
    return true;
  }
  function nativeDownload(blob, name) {
    var u = origCreate.call(URL, blob);
    var a = document.createElement('a');
    a.href = u; a.download = name; a.__odBypass = true; a.style.display = 'none';
    document.body.appendChild(a); origClick.call(a); a.remove();
    setTimeout(function () { origRevoke.call(URL, u); }, 5000);
  }
  window.odEncNativeDownload = nativeDownload;
  async function handle(blob, name) {
    var ans = await window.odEncAsk('export', name);
    if (ans === null || ans === undefined) return;
    if (!ans.encrypt) { nativeDownload(blob, name); return; }
    try {
      var text = await blob.text();
      var env = await odCryptEncryptState(text, ans.password);
      var out = { app: 'Hugin', krypteret: true, fil: name, mime: blob.type || '', alg: 'AES-GCM', kdf: 'PBKDF2-SHA-256', iter: 150000, salt: env.salt, iv: env.iv, payload: env.payload };
      var nb = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
      nativeDownload(nb, name + '.krypteret.json');
      try { document.dispatchEvent(new CustomEvent('od-enc-exported', { detail: { name: name, size: nb.size } })); } catch (e) {}
    } catch (e) {
      var _l = (document.getElementById('languageSelect') || {}).value || 'da';
      var _t = OD_ENC_T[_l] || OD_ENC_T.en;
      if (window.odToast) odToast(_t.fail + ': ' + (e.message || e), 'err');
    }
  }
  HTMLAnchorElement.prototype.click = function () {
    try {
      if (!this.__odBypass) {
        var u = this.href || '', b = map.get(u), name = this.download;
        if (b && shouldGuard(b, name)) { handle(b, name); return; }
      }
    } catch (e) {}
    return origClick.apply(this, arguments);
  };
})();
(function () {
  var orig = FileReader.prototype.readAsText;
  FileReader.prototype.readAsText = function (blob) {
    var self = this, userOnload = self.onload;
    if (!userOnload || self.__odEncPatched) return orig.call(self, blob);
    self.__odEncPatched = true;
    self.onload = function (ev) {
      var txt = '', obj = null;
      try { txt = String(self.result || ''); } catch (e) {}
      try { obj = JSON.parse(txt); } catch (e) {}
      if (obj && obj.krypteret && obj.salt && obj.iv && obj.payload && obj.fil) {
        (async function () {
          while (true) {
            var pw = await window.odEncAsk('decrypt', obj.fil || '');
            if (pw === null) return;
            try {
              var dec = await odCryptDecryptState(obj, pw);
              var outTxt = (typeof dec === 'string') ? dec : JSON.stringify(dec);
              Object.defineProperty(self, 'result', { configurable: true, value: outTxt });
              self.onload = userOnload;
              try { userOnload.call(self, { target: self }); } catch (e) { console.error(e); }
              return;
            } catch (e) {
              if (window.odToast) odToast((OD_ENC_T[(document.getElementById('languageSelect') || {}).value] || OD_ENC_T.en).wrong, 'err');
            }
          }
        })();
        return;
      }
      self.onload = userOnload;
      userOnload.call(self, ev);
    };
    return orig.call(self, blob);
  };
})();
