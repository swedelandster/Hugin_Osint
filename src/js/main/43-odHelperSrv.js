/* ===== v9.682: helper server status, automation helpers and clear dependency UX ===== */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function setMsg(text) { var e = $('od-srv-msg'); if (e) e.textContent = text || ''; }
  function toast(msg, kind) { if (typeof window.odToast === 'function') { try { window.odToast(msg, kind || 'success'); } catch (e) {} } }

  function cap(label, ok, okText, offText) {
    var b = document.createElement('span');
    b.className = 'od-srv-cap ' + (ok ? 'ok' : 'off');
    b.textContent = label + ': ' + (ok ? (okText || 'available') : (offText || 'not installed'));
    return b;
  }

  function renderCaps(j) {
    var box = $('od-srv-tools');
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(cap('helper server', true, 'v' + (j.version || '?'), ''));
    box.appendChild(cap('holehe', !!j.holehe, 'ready', 'not installed (pip install holehe)'));
    box.appendChild(cap('maigret', !!j.maigret, 'ready', 'not installed (pip install maigret)'));
    box.appendChild(cap('sherlock', !!j.sherlock, 'ready', 'not installed (pip install sherlock-project)'));
    box.appendChild(cap('theHarvester', !!j.theharvester, 'ready', 'not installed'));
    box.appendChild(cap('exiftool', !!j.exiftool, 'ready', 'not installed'));
    box.appendChild(cap('YouTube lookup', j.youtube !== false, 'ready', 'unavailable'));
    box.appendChild(cap('AI upscale', !!j.upscale, 'ready', 'not installed'));
    box.appendChild(cap('port scan + banners', !!j.active_scan, 'ready', 'older helper server – download v5.4'));
    box.appendChild(cap('collab workspace + presence', !!j.collab, 'ready', 'older helper server – download v5.4'));
    box.appendChild(cap('FTP client', !!j.ftp, 'ready', 'unavailable'));
    box.appendChild(cap('SFTP client', !!j.sftp, 'ready', 'pip install paramiko'));
  }

  function updatePills(text, on) {
    document.querySelectorAll('[data-od-srv-pill]').forEach(function (el) {
      el.textContent = text;
      el.classList.toggle('on', !!on);
      el.classList.toggle('off', !on);
    });
  }

  /* ---------- diagnostics summary ---------- */
  var lastStatus = null, lastAuto = null;
  function diagRender() {
    var box = $('od-srv-diag');
    if (!box) return;
    var j = lastStatus || {}, rows = [];
    var len = 0;
    try { len = String((typeof window.odHelperToken === 'function') ? window.odHelperToken() : '').length; } catch (e) {}
    var managed = false;
    try { managed = !!(window.huginDesktop && window.huginDesktop.helperToken); } catch (e) {}
    rows.push('Token: ' + (managed ? 'managed by the desktop app' : 'this browser profile') + ' (' + len + ' chars)');
    if (j.ok) rows.push('Worker: http://127.0.0.1:' + (j.port || 8666) + ' - Control: http://127.0.0.1:' + (j.control || 8667) + ' - worker ' + (j.worker ? 'running' : 'stopped'));
    if (j.script_path) rows.push('Helper server script: ' + j.script_path + ' (v' + (j.version || '?') + ')');
    if (lastAuto) rows.push('Autostart: ' + (lastAuto.enabled ? 'enabled' : 'disabled') + ' - ' + (lastAuto.path || ''));
    if (j.ok) {
      var missing = [];
      [['holehe', 'holehe'], ['maigret', 'maigret'], ['sherlock', 'sherlock'], ['theharvester', 'theHarvester'], ['exiftool', 'exiftool'], ['sftp', 'SFTP (paramiko)'], ['upscale', 'AI upscale']].forEach(function (x) {
        if (j[x[0]] === false) missing.push(x[1]);
      });
      rows.push('Tools: ' + (missing.length ? 'missing ' + missing.join(', ') : 'all available'));
    }
    box.textContent = '';
    rows.forEach(function (r) { var d = document.createElement('div'); d.textContent = r; box.appendChild(d); });
  }
  window.odSrvDiagRender = diagRender;

  window.odSrvRenderStatus = function (j, err) {
    lastStatus = j || null;
    var st = $('od-srv-status');
    var dot = $('od-srv-dot');
    var tools = $('od-srv-tools');
    var ok = !!(j && j.ok !== false);
    var running = ok && j.worker !== false;
    if (ok) {
      if (running) {
        if (st) st.textContent = 'Running · v' + (j.version || '?') +
          (j.active_scan ? ' · active scan ready' : ' · older helper server – download v5.4 for active scanning') +
          (j.collab ? ' · collaboration ready' : ' · older helper server – download v5.4 for collaboration') +
          (j.sftp ? ' · SFTP available' : ' · SFTP unavailable (pip install paramiko)');
        if (dot) { dot.classList.add('on'); dot.classList.remove('off'); }
        renderCaps(j);
        updatePills('Helper server: running v' + (j.version || '?'), true);
        setMsg('');
        autostartSync();
        scriptSync(j);
      } else {
        if (st) st.textContent = 'Worker stopped · click Start Server (the manager is reachable on the control port).';
        if (dot) { dot.classList.remove('on'); dot.classList.add('off'); }
        renderCaps(j);
        updatePills('Helper server: worker stopped', false);
        setMsg('');
      }
    } else {
      if (st) st.textContent = 'Not running · download and start hugin-holehe-server.py (or click Start Server when the manager is already running).';
      if (dot) { dot.classList.remove('on'); dot.classList.add('off'); }
      if (tools) {
        tools.innerHTML = '';
        var msg = document.createElement('span');
        msg.className = 'small-muted';
        msg.textContent = 'Start the helper server to see which local tools are installed.';
        tools.appendChild(msg);
      }
      updatePills('Helper server: not running', false);
      if (err) setMsg(String(err));
    }
    diagRender();
  };

  window.odSrvUrlChanged = function (id) {
    var e = $(id);
    if (!e) return '';
    var u = (typeof window.odSrvSet === 'function') ? window.odSrvSet(e.value, id) : String(e.value || '').trim();
    e.value = u;
    setMsg('Helper server URL set to ' + u + '. Click Check status to probe it.');
    return u;
  };

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch (e) {}
  }

  window.odSrvCopyStart = function () {
    var tok = (typeof window.odHelperToken === 'function') ? window.odHelperToken() : '';
    var cmd = 'python3 hugin-holehe-server.py' + (tok ? ' --token ' + tok : '');
    return copyText(cmd).then(function () {
      setMsg('Start command copied: ' + cmd);
      toast('Start command copied', 'success');
      return cmd;
    });
  };

  window.odSrvDownloadLauncher = function (kind) {
    var bat = String(kind || '').toLowerCase() === 'bat' || String(kind || '').toLowerCase() === 'cmd';
    var name = bat ? 'hugin-helper-start.bat' : 'hugin-helper-start.sh';
    var tok = (typeof window.odHelperToken === 'function') ? window.odHelperToken() : '';
    var text;
    if (bat) {
      text = '@echo off\r\nsetlocal\r\ncd /d "%~dp0"\r\nif not defined HUGIN_TOKEN set "HUGIN_TOKEN=' + tok + '"\r\nwhere py >nul 2>nul\r\nif %errorlevel%==0 (\r\n  py "%~dp0hugin-holehe-server.py" %*\r\n  goto :end\r\n)\r\nwhere python >nul 2>nul\r\nif %errorlevel%==0 (\r\n  python "%~dp0hugin-holehe-server.py" %*\r\n  goto :end\r\n)\r\necho Python 3 was not found. Install Python 3 and try again.\r\npause\r\n:end\r\nendlocal\r\n';
    } else {
      text = '#!/bin/sh\n# Starts the Hugin OSINT helper server from the same folder.\n# Linux/macOS: chmod +x hugin-helper-start.sh && ./hugin-helper-start.sh\n# Options are passed through, for example: ./hugin-helper-start.sh --status\nDIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"\nif ! command -v python3 >/dev/null 2>&1; then\n  echo "python3 was not found. Install Python 3 and try again." >&2\n  exit 1\nfi\n: "${HUGIN_TOKEN:=' + tok + '}"\nexport HUGIN_TOKEN\nexec python3 "$DIR/hugin-holehe-server.py" "$@"\n';
    }
    try {
      var blob = new Blob([text], { type: 'text/plain' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} a.remove(); }, 600);
      setMsg('Downloaded ' + name + ' – keep it next to hugin-holehe-server.py.' + (bat ? '' : ' On Linux/macOS run: chmod +x ' + name));
      toast('Launcher downloaded: ' + name, 'success');
      return name;
    } catch (e) {
      setMsg('Launcher download failed: ' + ((e && e.message) || e));
      return '';
    }
  };

  /* ---------- autostart toggle (helper server writes ~/.config/autostart) ---------- */
  function srvControlBase() {
    var u = (typeof window.odSrvGet === 'function') ? String(window.odSrvGet() || '') : 'http://127.0.0.1:8666';
    var m = u.match(/^(https?:\/\/[^\/:]+)(:\d+)?(\/.*)?$/i);
    if (m) return m[1] + ':8667' + (m[3] || '');
    return /:\d+$/.test(u) ? u.replace(/:\d+$/, ':8667') : u + ':8667';
  }
  function autostartBox() { return $('od-srv-autostart'); }
  function autostartMsg(text) { var e = $('od-srv-autostart-msg'); if (e) e.textContent = text || ''; }
  function autostartSync() {
    var box = autostartBox();
    if (!box || typeof window.odHelperFetch !== 'function') return;
    window.odHelperFetch(srvControlBase() + '/autostart').then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.ok === false) {
        box.checked = false;
        box.disabled = true;
        autostartMsg((j && j.error) || 'Autostart status unavailable - update the helper server.');
        return;
      }
      box.checked = !!j.enabled;
      box.disabled = false;
      autostartMsg(j.enabled ? 'Enabled: starts at login (' + j.path + ').' : 'Disabled.');
      lastAuto = j;
      diagRender();
    }).catch(function () {
      box.disabled = true;
      autostartMsg('Start the helper server to manage autostart.');
    });
  }
  window.odSrvAutostartSync = autostartSync;

  /* ---------- server script version check and in-place update ---------- */
  function scriptSha(text) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }).catch(function () { return ''; });
  }
  function scriptSync(j) {
    var info = $('od-srv-script'), btn = $('od-srv-script-update');
    if (!info) return;
    var src = (typeof window.odHelperScript === 'function') ? window.odHelperScript() : '';
    var remote = (j && j.script_sha256) || '';
    if (!src || !remote) { info.textContent = 'Helper server script: version unknown'; if (btn) btn.disabled = true; return; }
    scriptSha(src).then(function (local) {
      if (!local) { info.textContent = 'Helper server script: version unknown'; if (btn) btn.disabled = true; return; }
      var same = local === remote;
      info.textContent = same ? 'Helper server script: up to date (matches this app).' : 'Helper server script: outdated - the installed copy differs from this app.';
      if (btn) btn.disabled = same;
    });
  }
  window.odSrvScriptUpdate = function (btnArg) {
    var info = $('od-srv-script'), btn = btnArg || $('od-srv-script-update');
    var src = (typeof window.odHelperScript === 'function') ? window.odHelperScript() : '';
    if (!src) return;
    var busyOff = function (keepDisabled) {
      if (!btn) return;
      if (typeof window.odBusy === 'function') window.odBusy(btn, false);
      if (keepDisabled) btn.disabled = true;
    };
    if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Updating…'); else btn.disabled = true; }
    if (info) info.textContent = 'Updating the helper server script...';
    return window.odHelperFetch(srvControlBase() + '/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: src })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.ok === false) {
        if (info) info.textContent = 'Update failed: ' + ((j && j.error) || 'unknown error');
        busyOff(false);
        return;
      }
      if (info) info.textContent = 'Helper server script updated - restarting the helper server...';
      busyOff(true);
      return window.odHelperFetch(srvControlBase() + '/restart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      }).catch(function () { return null; }).then(function () {
        setTimeout(function () { if (typeof window.odHolehePing === 'function') window.odHolehePing(); }, 2500);
      });
    }).catch(function () {
      if (info) info.textContent = 'Update failed - is the helper server running?';
      busyOff(false);
    });
  };
  window.odSrvRestart = function (btn) {
    var b = btn || $('od-srv-restart');
    setMsg('Restarting the helper server...');
    if (b && typeof window.odBusy === 'function') window.odBusy(b, true, 'Restarting…');
    return window.odHelperFetch(srvControlBase() + '/restart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    }).catch(function () { return null; }).then(function (r) {
      try {
        setMsg('Restart requested - the helper server comes back in a moment.');
        setTimeout(function () { if (typeof window.odHolehePing === 'function') window.odHolehePing(); }, 2500);
      } finally {
        if (b && typeof window.odBusy === 'function') window.odBusy(b, false);
      }
      return r;
    });
  };
  window.odSrvAutostartToggle = function (on) {
    var box = autostartBox();
    if (box) { box.disabled = true; box.setAttribute('aria-busy', 'true'); }
    autostartMsg('Saving...');
    var done = function () { if (box) { box.disabled = false; box.removeAttribute('aria-busy'); } };
    return window.odHelperFetch(srvControlBase() + '/autostart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !!on })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || j.ok === false) {
        if (box) box.checked = !on;
        autostartMsg((j && j.error) || 'Could not change autostart.');
        done();
        return;
      }
      if (box) box.checked = !!j.enabled;
      autostartMsg(j.message || (j.enabled ? 'Autostart enabled.' : 'Autostart disabled.'));
      done();
    }).catch(function () {
      if (box) box.checked = !on;
      autostartMsg('Could not reach the helper server.');
      done();
    });
  };
})();
