/* ===== v9.681: active network scanning UI (ports, banners, FTP/SFTP via helper server) ===== */
(function () {
  'use strict';
  var PRESETS = {
    top: '21,22,23,25,53,80,110,111,135,139,143,443,445,993,995,1433,1723,1883,3306,3389,5432,5900,6379,8080,8443,9200,11211,27017,5000',
    web: '80,443,3000,5000,8000,8008,8080,8081,8088,8443,8888,9000,9090',
    ftp: '20,21,22,25,110,143,465,587,993,995,3306,5432,6379,27017'
  };
  var SERVICES = {
    20: 'ftp-data', 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 80: 'http',
    110: 'pop3', 111: 'rpcbind', 135: 'msrpc', 139: 'netbios-ssn', 143: 'imap', 443: 'https',
    445: 'microsoft-ds', 465: 'smtps', 587: 'submission', 993: 'imaps', 995: 'pop3s',
    1433: 'ms-sql-s', 1723: 'pptp', 1883: 'mqtt', 3000: 'http-alt', 3306: 'mysql',
    3389: 'ms-wbt-server', 5000: 'upnp', 5432: 'postgresql', 5900: 'vnc', 6379: 'redis',
    8000: 'http-alt', 8008: 'http-alt', 8080: 'http-proxy', 8081: 'http-alt', 8088: 'http-alt',
    8443: 'https-alt', 8888: 'http-alt', 9000: 'cslistener', 9090: 'websm', 9200: 'wap-wsp',
    11211: 'memcache', 27017: 'mongod'
  };

  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
  function rawVal(id) { var e = $(id); return e ? String(e.value == null ? '' : e.value) : ''; }
  function setText(id, msg) { var e = $(id); if (e) e.textContent = msg || ''; }
  function clampNum(raw, def, lo, hi) {
    var n = Number(String(raw == null ? '' : raw).trim());
    if (!isFinite(n)) return def;
    return Math.max(lo, Math.min(hi, n));
  }
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function baseUrl() {
    var inp = $('od-scan-url');
    var raw = (inp && inp.value) ? inp.value : (typeof window.odSrvGet === 'function' ? window.odSrvGet() : 'http://127.0.0.1:8666');
    var u;
    if (typeof window.odSrvSet === 'function') {
      u = window.odSrvSet(raw, 'od-scan-url');
    } else {
      u = String(raw || '').trim().replace(/\/+$/, '');
      if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
      if (inp && inp.value !== u) inp.value = u;
      try { localStorage.setItem('od-scan-url', u); } catch (e) {}
    }
    try { localStorage.setItem('od-scan-url', u); } catch (e) {}
    return u;
  }

  function scanRequest(url, opts, base) {
    return odHelperFetch(url, opts).catch(function () {
      throw new Error('Could not reach the helper server at ' + base + '. Start hugin-holehe-server.py or check the server URL.');
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (j) {
        if (!res.ok || !j || j.ok === false) {
          throw new Error((j && j.error) || ('Helper server error (HTTP ' + res.status + ')'));
        }
        return j;
      });
    });
  }

  function scanFetch(path, params) {
    var base = baseUrl();
    var qs = [];
    Object.keys(params || {}).forEach(function (k) {
      if (params[k] === undefined || params[k] === null) return;
      qs.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(params[k])));
    });
    var url = base + path + (qs.length ? '?' + qs.join('&') : '');
    return scanRequest(url, {}, base);
  }

  /* Credentials travel in the JSON body, never in the query string. */
  function scanPost(path, params, body) {
    var base = baseUrl();
    var qs = [];
    Object.keys(params || {}).forEach(function (k) {
      if (params[k] === undefined || params[k] === null) return;
      qs.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(params[k])));
    });
    var url = base + path + (qs.length ? '?' + qs.join('&') : '');
    return scanRequest(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }, base);
  }

  function odScanPing() {
    var sId = 'od-scan-status';
    setText(sId, 'Checking helper server…');
    return scanFetch('/status', {}).then(function (j) {
      var base = baseUrl();
      var parts = ['Helper server ' + base + ' · v' + (j.version || 'unknown')];
      parts.push(j.worker === false ? 'worker stopped – start it from the email tools card' : 'running');
      parts.push(j.active_scan ? 'port scan and banners ready' : 'port scan/banners unavailable – download the latest helper server');
      parts.push(j.ftp ? 'FTP ready' : 'FTP unavailable');
      parts.push(j.sftp ? 'SFTP available' : 'SFTP unavailable (pip install paramiko)');
      var msg = parts.join(' · ');
      setText(sId, msg);
      if (typeof window.odSrvRenderStatus === 'function') { try { window.odSrvRenderStatus(j); } catch (e) {} }
      if (typeof window.odToast === 'function') { try { window.odToast('Helper server v' + (j.version || '?') + ' is running', 'success'); } catch (e) {} }
      return j;
    }).catch(function (e) {
      setText(sId, 'Error: ' + ((e && e.message) || e));
      if (typeof window.odSrvRenderStatus === 'function') { try { window.odSrvRenderStatus(null, (e && e.message) || 'Could not reach the helper server'); } catch (er) {} }
    });
  }

  function odScanTab(name) {
    var allowed = ['ports', 'banner', 'ftp', 'sftp'];
    if (allowed.indexOf(name) === -1) name = 'ports';
    document.querySelectorAll('#od-activescan-card [data-od-scan-tab]').forEach(function (b) {
      var on = b.getAttribute('data-od-scan-tab') === name;
      b.classList.toggle('od-local-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('#od-activescan-card [data-od-scan-panel]').forEach(function (p) {
      p.hidden = p.getAttribute('data-od-scan-panel') !== name;
    });
  }

  function odScanPresetChange() {
    var preset = val('od-scan-preset') || 'top';
    var inp = $('od-scan-ports');
    if (!inp) return;
    if (preset === 'custom') { inp.value = ''; inp.focus(); }
    else inp.value = PRESETS[preset] || PRESETS.top;
  }

  function odScanPorts() {
    var host = val('od-scan-host');
    var preset = val('od-scan-preset') || 'top';
    var ports = val('od-scan-ports');
    if (preset !== 'custom' && !ports) ports = PRESETS[preset] || PRESETS.top;
    var pre = $('od-scan-ports-out');
    var banners = $('od-scan-ports-banners');
    if (!host) {
      setText('od-scan-ports-status', 'Enter a target host or IP address.');
      var hi = $('od-scan-host'); if (hi) hi.focus();
      return;
    }
    if (!ports) {
      setText('od-scan-ports-status', 'Enter one or more ports, for example 21,22,80,443 or 8000-8010.');
      return;
    }
    var timeout = clampNum(rawVal('od-scan-timeout'), 0.8, 0.1, 5);
    setText('od-scan-ports-status', 'Scanning ' + host + ' …');
    if (banners) banners.innerHTML = '';
    var btn = $('od-scan-ports-btn'); if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Scanning…'); else btn.disabled = true; }
    return scanFetch('/net_ports', { host: host, ports: ports, timeout: timeout }).then(function (j) {
      var open = Array.isArray(j.open) ? j.open.map(Number).filter(function (n) { return !isNaN(n); }) : [];
      var lines = [];
      lines.push('Host: ' + (j.host || host) + (j.address ? ' (' + j.address + ')' : ''));
      lines.push('Scanned: ' + (j.scanned != null ? j.scanned : '?') + ' port' + (Number(j.scanned) === 1 ? '' : 's') +
        ' in ' + (j.elapsed != null ? j.elapsed : '?') + ' s · timeout ' + (j.timeout != null ? j.timeout : timeout) + ' s');
      if (!open.length) {
        lines.push('No open TCP ports found.');
      } else {
        lines.push('Open: ' + open.length);
        lines.push('');
        open.forEach(function (p) {
          lines.push(String(p).padStart(5, ' ') + '/tcp  ' + (SERVICES[p] || 'unknown'));
        });
      }
      if (pre) { pre.textContent = lines.join('\n'); pre.hidden = false; }
      if (banners && open.length) {
        open.forEach(function (p) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn btn-secondary btn-sm';
          b.setAttribute('data-banner-port', String(p));
          b.textContent = 'Grab banner on port ' + p;
          b.addEventListener('click', function () { odScanBannerFor(p); });
          banners.appendChild(b);
        });
      }
      window._odScanLast = { kind: 'port', host: j.host || host, address: j.address || '', scanned: j.scanned != null ? j.scanned : null, elapsed: j.elapsed != null ? j.elapsed : null, timeout: j.timeout != null ? j.timeout : timeout, open: open, lines: lines.slice(), raw: j, at: new Date().toISOString() };
      setText('od-scan-ports-status', 'Scan complete: ' + open.length + ' open of ' + (j.scanned != null ? j.scanned : '?') + ' scanned port' + (Number(j.scanned) === 1 ? '' : 's') + '.');
      return j;
    }).catch(function (e) {
      setText('od-scan-ports-status', 'Error: ' + ((e && e.message) || e));
      if (pre) { pre.hidden = true; pre.textContent = ''; }
    }).finally(function () {
      if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; }
    });
  }

  function odScanTraceroute() {
    var host = val('od-trace-host');
    var hops = clampNum(rawVal('od-trace-hops'), 20, 1, 30);
    var timeout = clampNum(rawVal('od-trace-timeout'), 2, 0.5, 10);
    var out = $('od-trace-out');
    if (!host) { setText('od-trace-status', 'Enter a target host or IP address.'); var hi = $('od-trace-host'); if (hi) hi.focus(); return; }
    setText('od-trace-status', 'Tracing route to ' + host + ' …');
    if (out) { out.hidden = false; out.textContent = 'Tracing route to ' + host + ' …'; }
    var btn = $('od-trace-btn'); if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Tracing…'); else btn.disabled = true; }
    return scanFetch('/net_traceroute', { host: host, max_hops: Math.round(hops), timeout: timeout }).then(function (j) {
      var lines = Array.isArray(j.lines) && j.lines.length ? j.lines : ['(no output)'];
      if (out) { out.textContent = lines.join('\n'); out.hidden = false; }
      setText('od-trace-status', 'Traceroute done via ' + (j.via || 'system tool') + ' · ' + (j.hops ? j.hops.length : 0) + ' hop(s).');
      return j;
    }).catch(function (e) {
      var msg = 'Error: ' + ((e && e.message) || e);
      setText('od-trace-status', msg);
      if (out) { out.hidden = false; out.textContent = msg; }
    }).finally(function () { if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; } });
  }
  window.odScanTraceroute = odScanTraceroute;

  function odScanBanner() {
    var host = val('od-banner-host');
    var portRaw = val('od-banner-port');
    var port = /^\d+$/.test(portRaw) ? parseInt(portRaw, 10) : 0;
    var probe = val('od-banner-probe') || 'auto';
    var timeout = clampNum(rawVal('od-banner-timeout'), 2, 0.2, 10);
    var out = $('od-banner-out');
    if (!host) {
      setText('od-scan-banner-status', 'Enter a target host or IP address.');
      var hi = $('od-banner-host'); if (hi) hi.focus();
      return;
    }
    if (!port || port < 1 || port > 65535) {
      setText('od-scan-banner-status', 'Enter a valid port (1-65535).');
      var pi = $('od-banner-port'); if (pi) pi.focus();
      return;
    }
    setText('od-scan-banner-status', 'Connecting to ' + host + ':' + port + ' …');
    if (out) { out.hidden = false; out.textContent = 'Connecting to ' + host + ':' + port + ' …'; }
    var btn = $('od-banner-btn'); if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Grabbing…'); else btn.disabled = true; }
    return scanFetch('/net_banner', { host: host, port: port, probe: probe, timeout: timeout }).then(function (j) {
      var lines = [];
      lines.push('Host: ' + (j.host || host) + ' · port: ' + (j.port || port) + (j.address ? ' (' + j.address + ')' : ''));
      lines.push('Service: ' + (j.service || SERVICES[port] || 'unknown') + ' · probe: ' + (j.probe || probe) +
        ' · bytes: ' + (j.bytes != null ? j.bytes : 0) + ' · ' + (j.elapsed != null ? j.elapsed : '?') + ' s');
      if (j.tls) {
        lines.push('TLS: ' + (j.tls.version || '?') + ' · ' + (j.tls.cipher || '?') +
          (j.tls.cert_bytes ? ' · certificate ' + j.tls.cert_bytes + ' bytes' : ''));
      }
      lines.push('');
      lines.push('--- banner ---');
      lines.push(j.banner ? String(j.banner) : '(no banner received)');
      if (out) { out.textContent = lines.join('\n'); out.hidden = false; }
      window._odScanLast = { kind: 'banner', host: j.host || host, port: j.port || port, address: j.address || '', service: j.service || SERVICES[port] || 'unknown', probe: j.probe || probe, bytes: j.bytes != null ? j.bytes : null, elapsed: j.elapsed != null ? j.elapsed : null, banner: j.banner || '', tls: j.tls || null, lines: lines.slice(), raw: j, at: new Date().toISOString() };
      setText('od-scan-banner-status', 'Banner grabbed from ' + host + ':' + port + '.');
      return j;
    }).catch(function (e) {
      var msg = 'Error: ' + ((e && e.message) || e);
      setText('od-scan-banner-status', msg);
      if (out) { out.hidden = false; out.textContent = msg; }
    }).finally(function () {
      if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; }
    });
  }

  function odScanBannerFor(port) {
    var host = val('od-scan-host');
    if (!host) { setText('od-scan-ports-status', 'Enter a target host first.'); return; }
    var bh = $('od-banner-host'), bp = $('od-banner-port');
    if (bh) bh.value = host;
    if (bp) bp.value = String(port);
    odScanTab('banner');
    return odScanBanner();
  }

  function remotePrefix(proto) { return proto === 'sftp' ? 'od-sftp-' : 'od-ftp-'; }
  function remoteRead(proto) {
    var pre = remotePrefix(proto);
    var portRaw = val(pre + 'port');
    return {
      host: val(pre + 'host'),
      port: parseInt(portRaw, 10),
      portRaw: portRaw,
      user: val(pre + 'user'),
      pass: rawVal(pre + 'pass'),
      path: val(pre + 'path'),
      timeout: clampNum(rawVal(pre + 'timeout'), 10, 2, 30)
    };
  }

  function joinPath(proto, base, name) {
    base = String(base || '');
    if (proto === 'ftp') {
      if (!base || base === '.') base = '/';
      base = base.replace(/\/+$/, '');
      return base + '/' + name;
    }
    if (!base || base === '.') return name;
    if (base === '/') return '/' + name;
    return base.replace(/\/+$/, '') + '/' + name;
  }

  function renderRemote(proto, j, f, entries) {
    var out = $('od-' + proto + '-out');
    if (!out) return;
    out.innerHTML = '';
    out.hidden = false;
    out.setAttribute('data-path', j.path || f.path || '');
    var head = document.createElement('div');
    head.className = 'od-remote-head';
    head.textContent = proto.toUpperCase() + '://' + (f.user ? f.user + '@' : '') + f.host + ':' + f.port +
      (j.path || f.path || '') + ' · ' + entries.length + ' entries';
    out.appendChild(head);
    if (!entries.length) {
      var empty = document.createElement('div');
      empty.className = 'small-muted';
      empty.textContent = 'This folder is empty.';
      out.appendChild(empty);
      return;
    }
    entries.forEach(function (e) {
      if (!e || !e.name) return;
      var row = document.createElement('div');
      row.className = 'od-remote-entry';
      row.setAttribute('data-name', String(e.name));
      row.setAttribute('data-type', String(e.type || 'file'));
      var nm = document.createElement('span');
      nm.className = 'od-remote-name';
      var icon = e.type === 'dir' ? '[DIR] ' : (e.type === 'link' ? '[LINK] ' : '[FILE] ');
      nm.textContent = icon + e.name + (e.type === 'dir' ? '/' : '') +
        (e.type !== 'dir' && e.size ? ' (' + formatBytes(e.size) + ')' : '') +
        (e.modify ? ' · ' + e.modify : '');
      row.appendChild(nm);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-secondary btn-sm';
      if (e.type === 'dir') {
        btn.textContent = 'Open';
        btn.setAttribute('aria-label', 'Open ' + e.name);
        btn.addEventListener('click', function () {
          var pathInput = $('od-' + proto + '-path');
          var basePath = j.path || f.path || (proto === 'sftp' ? '.' : '/');
          var next = joinPath(proto, basePath, e.name);
          if (pathInput) pathInput.value = next;
          remoteList(proto);
        });
      } else {
        btn.textContent = 'Download';
        btn.setAttribute('aria-label', 'Download ' + e.name);
        btn.addEventListener('click', function () {
          var basePath = j.path || f.path || (proto === 'sftp' ? '.' : '/');
          odFtpDownload(proto, joinPath(proto, basePath, e.name));
        });
      }
      row.appendChild(btn);
      out.appendChild(row);
    });
  }

  function remoteList(proto) {
    var f = remoteRead(proto);
    var sId = 'od-' + proto + '-status';
    var out = $('od-' + proto + '-out');
    if (!f.host) {
      setText(sId, 'Enter a ' + proto.toUpperCase() + ' host.');
      var hi = $(remotePrefix(proto) + 'host'); if (hi) hi.focus();
      return;
    }
    if (!f.portRaw || f.port < 1 || f.port > 65535) {
      setText(sId, 'Enter a valid port (1-65535).');
      return;
    }
    setText(sId, 'Connecting to ' + proto.toUpperCase() + ' ' + f.host + ':' + f.port + ' …');
    var btn = $('od-' + proto + '-list-btn'); if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Connecting…'); else btn.disabled = true; }
    return scanPost('/net_' + proto, {
      host: f.host, port: f.port,
      path: f.path || (proto === 'sftp' ? '.' : '/'), action: 'list', timeout: f.timeout
    }, { user: f.user, pass: f.pass }).then(function (j) {
      var entries = Array.isArray(j.entries) ? j.entries : [];
      var pathInput = $('od-' + proto + '-path');
      if (pathInput && j.path) pathInput.value = j.path;
      renderRemote(proto, j, f, entries);
      setText(sId, proto.toUpperCase() + ' ' + f.host + ':' + f.port + ' · ' + (j.path || f.path || '') + ' · ' + entries.length + ' entries');
      return j;
    }).catch(function (e) {
      setText(sId, 'Error: ' + ((e && e.message) || e));
      if (out) { out.hidden = true; out.innerHTML = ''; }
    }).finally(function () {
      if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; }
    });
  }

  function remoteUp(proto) {
    var cur = val('od-' + proto + '-path');
    var out = $('od-' + proto + '-out');
    if (!cur && out) cur = out.getAttribute('data-path') || '';
    if (!cur) cur = proto === 'sftp' ? '.' : '/';
    cur = String(cur).replace(/\/+$/, '') || '/';
    var parent;
    if (proto === 'sftp' && cur === '.') parent = '.';
    else if (cur === '/') parent = '/';
    else {
      var i = cur.lastIndexOf('/');
      if (i < 0) parent = proto === 'sftp' ? '.' : '/';
      else parent = i === 0 ? '/' : cur.slice(0, i);
    }
    if (parent === cur) {
      setText('od-' + proto + '-status', 'Already at the top folder.');
      return;
    }
    var inp = $('od-' + proto + '-path');
    if (inp) inp.value = parent;
    return remoteList(proto);
  }

  function odFtpDownload(proto, path) {
    if (!proto) proto = 'ftp';
    var f = remoteRead(proto);
    var sId = 'od-' + proto + '-status';
    if (!f.host) { setText(sId, 'Enter a ' + proto.toUpperCase() + ' host.'); return; }
    setText(sId, 'Downloading ' + path + ' …');
    return scanPost('/net_' + proto, {
      host: f.host, port: f.port,
      path: path, action: 'get', timeout: f.timeout
    }, { user: f.user, pass: f.pass }).then(function (j) {
      var raw = atob(j.data || '');
      var bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      var blob = new Blob([bytes], { type: 'application/octet-stream' });
      var a = document.createElement('a');
      var url = URL.createObjectURL(blob);
      a.href = url;
      a.download = j.name || String(path).split('/').pop() || 'download';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} a.remove(); }, 600);
      setText(sId, 'Downloaded ' + (j.name || path) + ' (' + formatBytes(j.size || bytes.length) + ')');
      return j;
    }).catch(function (e) {
      setText(sId, 'Error: ' + ((e && e.message) || e));
    });
  }

  window.odScanPing = odScanPing;
  window.odScanTab = odScanTab;
  window.odScanPresetChange = odScanPresetChange;
  window.odScanPorts = odScanPorts;
  window.odScanBanner = odScanBanner;
  window.odScanBannerFor = odScanBannerFor;
  window.odFtpList = function () { return remoteList('ftp'); };
  window.odFtpUp = function () { return remoteUp('ftp'); };
  window.odSftpList = function () { return remoteList('sftp'); };
  window.odSftpUp = function () { return remoteUp('sftp'); };
  window.odFtpDownload = odFtpDownload;

  function init() {
    try {
      var inp = $('od-scan-url');
      var u = (typeof window.odSrvGet === 'function') ? window.odSrvGet()
        : (localStorage.getItem('od-scan-url') || localStorage.getItem('od-holehe-url') || '');
      if (u) {
        if (typeof window.odSrvSet === 'function') u = window.odSrvSet(u, 'od-scan-url');
        else if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
        if (inp) inp.value = u;
      }
    } catch (e) {}
    var ports = $('od-scan-ports');
    if (ports && !ports.value) ports.value = PRESETS.top;
    var urlInp = $('od-scan-url');
    if (urlInp) urlInp.addEventListener('change', function () { baseUrl(); });
    document.querySelectorAll('#od-activescan-card [data-od-scan-tab]').forEach(function (b) {
      b.addEventListener('click', function () { odScanTab(b.getAttribute('data-od-scan-tab')); });
    });
    odScanTab('ports');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
