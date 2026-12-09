/* v9.618: Claim check – run one claim against an official and an independent source set,
   side by side. It does not judge the claim; it only shows where to look. */
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  var SETS = {
    official: {
      title: 'Official sources',
      items: [
        ['Court records', 'site:courtlistener.com OR site:curia.europa.eu OR site:hudoc.echr.coe.int'],
        ['Government', 'site:gov OR site:gov.uk OR site:europa.eu'],
        ['Legislation', 'site:eur-lex.europa.eu OR site:legislation.gov.uk OR site:congress.gov'],
        ['Statistics', 'site:un.org OR site:worldbank.org OR site:oecd.org'],
        ['National archives', 'site:archives.gov OR site:nationalarchives.gov.uk OR site:bundesarchiv.de']
      ]
    },
    independent: {
      title: 'Independent sources',
      items: [
        ['Investigative media', 'site:occrp.org OR site:icij.org OR site:bellingcat.com'],
        ['Fact checkers', 'site:politifact.com OR site:fullfact.org OR site:snopes.com OR site:factcheck.org'],
        ['NGO / civil society', 'site:hrw.org OR site:amnesty.org OR site:aclu.org OR site:btselem.org'],
        ['Academic', 'site:scholar.google.com OR site:semanticscholar.org OR site:openalex.org'],
        ['Archives', 'site:ushmm.org OR site:yadvashem.org OR site:arolsen-archives.org']
      ]
    }
  };
  function buildQuery(claim, tpl) {
    var c = String(claim || '').trim().replace(/\s+/g, ' ');
    if (!c) return '';
    return tpl.replace(/\bOR\b/g, ' ') .trim() + ' ' + (/[\s:]/.test(c) ? '"' + c.replace(/"/g, '') + '"' : c);
  }
  function render() {
    var out = el('od-claim-out'); if (!out) return;
    var claim = (el('od-claim-input') || {}).value || '';
    if (!claim.trim()) { out.innerHTML = '<div class="od-cc-empty">Write a claim first.</div>'; return; }
    var html = '';
    ['official', 'independent'].forEach(function (k) {
      var set = SETS[k];
      html += '<div class="od-claim-set"><h4>' + esc(set.title) + '</h4>';
      set.items.forEach(function (it) {
        var q = buildQuery(claim, it[1]);
        var url = 'https://www.google.com/search?q=' + encodeURIComponent(q);
        html += '<a class="od-claim-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer"><b>' + esc(it[0]) + '</b><span>' + esc(q) + '</span></a>';
      });
      html += '</div>';
    });
    out.innerHTML = html + '<p class="od-claim-note">These are search entry points, not a verdict. Compare the primary documents on both sides.</p>';
  }
  window.odClaimCheck = function (claim) {
    var panel = el('od-claim-panel'); if (!panel) return;
    if (claim != null && el('od-claim-input')) el('od-claim-input').value = String(claim);
    panel.hidden = false;
    render();
    var inp = el('od-claim-input'); if (inp && claim == null) inp.focus();
  };
  function init() {
    if (!el('od-claim-input')) return;
    el('od-claim-input').addEventListener('input', render);
    el('od-claim-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); render(); } });
    var run = el('od-claim-run'); if (run) run.addEventListener('click', render);
    var close = el('od-claim-close'); if (close) close.addEventListener('click', function () { var p = el('od-claim-panel'); if (p) p.hidden = true; });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
