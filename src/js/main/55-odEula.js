/* v9.713: general EULA / acceptable-use gate. Acceptance is stored locally only. */
(function () {
  'use strict';
  var KEY = 'hugin_eula_v1';
  var VERSION = '1.0';
  var overlay = null, lastFocus = null;

  function accepted() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      return !!(d && d.version === VERSION && d.acceptedAt);
    } catch (e) { return false; }
  }
  function saveAcceptance() {
    try { localStorage.setItem(KEY, JSON.stringify({ version: VERSION, acceptedAt: new Date().toISOString() })); } catch (e) {}
  }
  function automation() {
    return !window.__OD_EULA_FORCE && navigator.webdriver === true;
  }
  function build() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'od-eula-overlay';
    overlay.className = 'od-eula-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML =
      '<div class="od-eula-box" role="dialog" aria-modal="true" aria-labelledby="od-eula-title">' +
        '<h2 id="od-eula-title">End User License Agreement</h2>' +
        '<p class="od-eula-sub">General terms for using Hugin OSINT</p>' +
        '<div class="od-eula-body" tabindex="0">' +
          '<p>By clicking Accept &amp; continue or otherwise using Hugin OSINT (the app), you confirm that you have read and agree to these terms. If you do not agree, do not use the app.</p>' +
          '<p><strong>License and lawful use.</strong> The app is a local-first investigation workbench provided for lawful research, journalism, due diligence, education and security work. You are responsible for complying with all laws, regulations, court orders, contractual duties and privacy rules that apply where you are. Do not use the app to break the law, infringe rights, harass, stalk, discriminate, or access systems or data without authorization.</p>' +
          '<p><strong>No legal advice; verify results.</strong> The app is a tool, not a lawyer or investigator. Public records, search engines, AI output and third-party services can be incomplete, outdated, inaccurate or mistaken for another person. Verify every result against official sources before acting or publishing.</p>' +
          '<p><strong>Third-party services and local data.</strong> Searches and API calls go directly from your browser to third parties under their own terms and privacy policies. The app stores its data locally in your browser; you are responsible for backups, device security and any personal or confidential data you enter.</p>' +
          '<p><strong>No warranty; limitation of liability.</strong> To the maximum extent permitted by applicable law, the app is provided as-is and as-available without warranties, and the authors are not liable for indirect, incidental or consequential loss. Nothing in these terms excludes liability that cannot legally be excluded. You remain responsible for your use of the app.</p>' +
          '<p>This is a general template, not legal advice. Mandatory consumer or local laws may give you additional rights. Acceptance is stored locally with its version and date; no network request is made.</p>' +
        '</div>' +
        '<p class="od-eula-err" id="od-eula-err" role="alert"></p>' +
        '<div class="od-eula-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" id="od-eula-decline">Decline</button>' +
          '<button type="button" class="btn btn-primary btn-sm" id="od-eula-accept">Accept &amp; continue</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.querySelector('#od-eula-accept').addEventListener('click', accept);
    overlay.querySelector('#od-eula-decline').addEventListener('click', function () {
      var err = document.getElementById('od-eula-err');
      if (err) err.textContent = 'You must accept these terms to use Hugin OSINT. You may close this tab if you do not agree.';
    });
    overlay.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); return; }
      if (ev.key !== 'Tab') return;
      var f = overlay.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    });
    return overlay;
  }
  function open() {
    build();
    if (overlay.classList.contains('on')) return;
    lastFocus = document.activeElement;
    overlay.classList.add('on');
    overlay.setAttribute('aria-hidden', 'false');
    try { overlay.querySelector('#od-eula-accept').focus(); } catch (e) {}
  }
  function close() {
    if (!overlay) return;
    overlay.classList.remove('on');
    overlay.setAttribute('aria-hidden', 'true');
    var f = lastFocus; lastFocus = null;
    if (f && f.focus) { try { f.focus(); } catch (e) {} }
  }
  function accept() {
    saveAcceptance();
    close();
    /* v9.730: replay the boot preloader as the visible hand-off into the app. */
    try { if (typeof window.odBootReplay === 'function') window.odBootReplay(); } catch (e) {}
  }
  window.odEulaOpen = open;
  window.odEulaAccepted = accepted;
  function boot() {
    if (accepted() || automation()) return;
    open();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
