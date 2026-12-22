/* v9.707: hub cards - group related cards into one card with accessible sub-tabs.
   Original card elements and ids stay intact inside panels, so every lookup,
   deep-link and case capture keeps working. v9.707 also merges duplicate
   timestamp, RDAP, monitoring, GLEIF, screenshot/OCR and domain-check tools. */
(function () {
  'use strict';
  var SPECS = [
    /* Network: 22 -> 6 hubs (RDAP tab is the single WHOIS/RDAP tool) */
    { id: 'od-hub-net-dns', tab: 'bc-net-tab', title: 'Domains & DNS', panels: [
      { card: 'od-rdap-card', label: 'RDAP / WHOIS' },
      { card: 'od-dns-card', label: 'DNS records' },
      { card: 'od-doh-card', label: 'DoH comparison' },
      { card: 'od-ct-card', label: 'Certificate Transparency' },
      { card: 'od-takeover-card', label: 'Subdomain takeover' },
      { card: 'od-net-card', label: 'External checks' }
    ] },
    { id: 'od-hub-net-ip', tab: 'bc-net-tab', title: 'IP, ASN & routing', panels: [
      { card: 'od-ipintel-card', label: 'IP Intelligence' },
      { card: 'od-asn-card', label: 'ASN & BGP routing' },
      { card: 'od-rpki-card', label: 'BGP & RPKI monitor' }
    ] },
    { id: 'od-hub-net-posture', tab: 'bc-net-tab', title: 'Email & web posture', panels: [
      { card: 'od-posture-card', label: 'Email & domain posture' },
      { card: 'od-emlhdr-card', label: 'Email header analyzer' },
      { card: 'od-http-card', label: 'HTTP headers & redirects' },
      { card: 'od-url-card', label: 'URL Analyzer' },
      { card: 'od-favicon-card', label: 'Favicon hash' }
    ] },
    { id: 'od-hub-net-threat', tab: 'bc-net-tab', title: 'Threat & monitoring', panels: [
      { card: 'od-threatmap-card', label: 'Threat map' },
      { card: 'od-rep-card', label: 'Threat reputation' },
      { cards: ['od-vp-card', 'od-watch-card'], label: 'Website & dork monitoring' }
    ] },
    { id: 'od-hub-net-vuln', tab: 'bc-net-tab', title: 'Vulnerabilities & packages', panels: [
      { card: 'od-cve-card', label: 'CVE Lookup' },
      { card: 'od-osv-card', label: 'Package vulnerabilities (OSV)' }
    ] },
    { id: 'od-hub-net-active', tab: 'bc-net-tab', title: 'Analysis & active tools', panels: [
      { card: 'od-ioc-card', label: 'IOC Pivot' },
      { card: 'od-tsdec-card', label: 'Timestamp decoder' },
      { card: 'od-activescan-card', label: 'Active network scanner' },
      { card: 'od-tls-card', label: 'TLS inspector' }
    ] },

    /* Images: 16 -> 4 hubs (OCR archive search lives inside Screenshot archive) */
    { id: 'od-hub-img-verify', tab: 'bc-img-tab', title: 'Verify image', panels: [
      { card: 'od-imgverify-card', label: 'Reverse image search' },
      { card: 'od-aicard', label: 'AI checklist' },
      { card: 'od-aiimg-card', label: 'C2PA / EXIF / AI' },
      { card: 'od-imghash-card', label: 'Image hashes' },
      { card: 'od-steg-card', label: 'LSB steganography' },
      { card: 'od-imgcompare-card', label: 'Before / after compare' }
    ] },
    { id: 'od-hub-img-docs', tab: 'bc-img-tab', title: 'Documents & media', panels: [
      { card: 'od-pdfmeta-card', label: 'PDF metadata' },
      { card: 'od-ooxml-card', label: 'Office documents' },
      { card: 'od-vidmeta-card', label: 'Video metadata' },
      { card: 'od-filetype-card', label: 'File type & entropy' }
    ] },
    { id: 'od-hub-img-process', tab: 'bc-img-tab', title: 'Process & extract', panels: [
      { card: 'od-upscale-card', label: 'Image upscaling' },
      { card: 'od-redact-card', label: 'Image redaction' },
      { card: 'od-ocr-card', label: 'OCR (single image)' },
      { card: 'od-qr-card', label: 'QR & barcode' },
      { card: 'od-imggps-card', label: 'Batch EXIF GPS map' }
    ] },
    { id: 'od-hub-img-archive', tab: 'bc-img-tab', title: 'Screenshots & batch', panels: [
      { card: 'od-shot-card', label: 'Screenshot archive & OCR search' },
      { card: 'od-aibatch-card', label: 'Batch image analysis' }
    ] },

    /* Geo: shared map stays visible; the other cards become 3 hubs */
    { id: 'od-hub-geo-lookup', tab: 'geo-tab', title: 'Lookup & network', panels: [
      { card: 'geo-card-lookup', label: 'IP / domain lookup' },
      { card: 'geo-card-batch', label: 'Batch lookup' },
      { card: 'geo-card-revdns', label: 'Reverse DNS' },
      { card: 'geo-card-cidr', label: 'CIDR calculator' }
    ] },
    { id: 'od-hub-geo-coords', tab: 'geo-tab', title: 'Coordinates & routes', panels: [
      { card: 'geo-card-lab', label: 'Coordinate lab' },
      { card: 'geo-card-distance', label: 'Distance' },
      { card: 'geo-card-radius', label: 'Radius / proximity' },
      { card: 'geo-card-route', label: 'Route overview' },
      { card: 'geo-card-overpass', label: 'Overpass / OSM' }
    ] },
    { id: 'od-hub-geo-chrono', tab: 'geo-tab', title: 'Chronolocation & live layers', panels: [
      { card: 'od-chrono-card', label: 'Chronolocation' },
      { card: 'geo-card-bc', label: 'Geolocation & time' },
      { card: 'od-weather-card', label: 'Historical weather' }
    ] },

    /* Tools: 10 cards -> 4 hubs (Unix timestamp merged into OSINT decoder) */
    { id: 'od-hub-tools-text', tab: 'tools-tab', group: 'text', target: 'od-tools-hubs', title: 'Text & encoding', panels: [
      { card: 'od-tio-card', label: 'Text I/O' },
      { card: 'od-encdec-card', label: 'Encoder / Decoder / JWT' },
      { card: 'od-regex-card', label: 'RegEx / Filter' }
    ] },
    { id: 'od-hub-tools-hash', tab: 'tools-tab', group: 'text', target: 'od-tools-hubs', title: 'Hashes & JSON', panels: [
      { card: 'od-hash-card', label: 'Hash Generator' },
      { card: 'od-json-card', label: 'JSON formatter' }
    ] },
    { id: 'od-hub-tools-intel', tab: 'tools-tab', group: 'intel', target: 'od-tools-hubs', title: 'OSINT lookups & helper', panels: [
      { card: 'od-deeposint-card', label: 'Deep OSINT Lab' },
      { card: 'od-tools-card', label: 'Local OSINT tools' },
      { card: 'od-helpersrv-card', label: 'Local helper server' }
    ] },
    { id: 'od-hub-tools-plugins', tab: 'tools-tab', group: 'plugins', target: 'od-tools-hubs', title: 'Plugins & custom data', panels: [
      { card: 'od-plugins-card', label: 'Plugins & custom engines' },
      { card: 'od-dataset-search', label: 'Dataset search' }
    ] },

    /* Identity: 8 cards -> 2 hubs (GLEIF ownership is inside LEI lookup) */
    { id: 'od-hub-id-people', tab: 'bc-id-tab', title: 'People, email & social', panels: [
      { card: 'od-identity-card', label: 'Identity & network' },
      { card: 'od-soc-card', label: 'Social media' },
      { card: 'od-email-card', label: 'Email scan & username' },
      { card: 'od-pgp-card', label: 'OpenPGP key' }
    ] },
    { id: 'od-hub-id-company', tab: 'bc-id-tab', title: 'Companies, sanctions & crypto', panels: [
      { card: 'od-lei-card', label: 'Company & ownership (GLEIF)' },
      { card: 'od-btc-card', label: 'Bitcoin address' },
      { card: 'od-sanctions-card', label: 'Sanctions screening' }
    ] },

    /* Cases: 6 auxiliary cards -> 3 hubs */
    { id: 'od-hub-case-collect', tab: 'case-tab', target: 'od-case-hubs', title: 'Playbooks & evidence', panels: [
      { card: 'od-pb-card', label: 'Playbooks' },
      { card: 'od-ev-card', label: 'Evidence library' }
    ] },
    { id: 'od-hub-case-track', tab: 'case-tab', target: 'od-case-hubs', title: 'Timeline & merge', panels: [
      { card: 'od-case-timeline-card', label: 'Timeline' },
      { card: 'od-case-merge-card', label: 'Merge cases' }
    ] },
    { id: 'od-hub-case-handover', tab: 'case-tab', target: 'od-case-hubs', title: 'Tasks, report & handover', panels: [
      { card: 'od-case-extra-card', label: 'Tasks, report & import' },
      { card: 'od-bundle-card', label: 'Evidence bundle' }
    ] },

    /* Graph: 7 cards -> 3 hubs; graph canvas is the default visible panel */
    { id: 'od-hub-graph-explore', tab: 'er-map-tab', title: 'Graph & extraction', panels: [
      { card: 'er-graph-card', label: 'Relationship graph' },
      { card: 'od-graph-extract-card', label: 'Auto-extract entities' }
    ] },
    { id: 'od-hub-graph-tools', tab: 'er-map-tab', title: 'Tools & pivot', panels: [
      { card: 'er-tools-card', label: 'Graph tools' },
      { card: 'er-pivot-card', label: 'Graph pivot', placeholder: true }
    ] },
    { id: 'od-hub-graph-build', tab: 'er-map-tab', title: 'Build graph', panels: [
      { card: 'er-add-card', label: 'Add entity' },
      { card: 'er-connect-card', label: 'Connect entities' },
      { card: 'er-detail-card', label: 'Selected entity' }
    ] },

    /* Dashboard: overview + global search stay top-level; history is secondary; tool usage and legacy setup stay collapsed */
    { id: 'od-hub-dash-stats', tab: 'dashboard-tab', title: 'Tool usage (local)', closed: true, panels: [
      { card: 'od-dash-stats-card', label: 'Live results & stats' },
      { card: 'od-dash-engine-card', label: 'Search engine usage' },
      { card: 'od-dash-top-card', label: 'Top 5 searches' }
    ] },
    { id: 'od-hub-dash-extra', tab: 'dashboard-tab', title: 'Extras: feed, digest, search & widgets', closed: true, panels: [
      { card: 'od-cf-card', label: 'Case updates & comments' },
      { card: 'od-digest-card', label: 'Weekly digest & export' },
      { card: 'od-gs-card', label: 'Global search' },
      { card: 'od-dash-widgets-card', label: 'Widgets & saved filters' }
    ] },
    { id: 'od-hub-dash-history', tab: 'dashboard-tab', title: 'History & comparison', closed: true, panels: [
      { card: 'od-dash-recent-card', label: 'Recent searches' },
      { card: 'od-dash-activity-card', label: 'Activity timeline' },
      { card: 'od-dash-import-card', label: 'Import & comparison' }
    ] },
    { id: 'od-dash-tools', tab: 'dashboard-tab', title: 'Legacy personal setup', closed: true, panels: [
      { card: 'od-case-card', label: 'Legacy setup' }
    ] },

    /* Generator: main dork field stays visible; 5 cards -> 2 hubs */
    { id: 'od-hub-gen-target', tab: 'generator-tab', title: 'Presets & target', panels: [
      { card: 'od-presets-card', label: 'Category presets' },
      { card: 'od-target-card', label: 'Target parameters' }
    ] },
    { id: 'od-hub-gen-adv', tab: 'generator-tab', title: 'Operators, history & anonymity', panels: [
      { card: 'od-adv-card', label: 'Advanced operators' },
      { card: 'od-hist-card', label: 'Session history' },
      { card: 'anon-panel', label: 'Anonymity & network' }
    ] }
  ];

  function cleanLabel(card) {
    var h = card.querySelector(':scope > summary h3, :scope > summary > span:first-child, :scope > h3');
    if (!h) h = card.querySelector(':scope > summary');
    if (!h) return card.id || 'Section';
    var clone = h.cloneNode(true);
    clone.querySelectorAll('.od-sum-count, .od-count, .od-badge, b, svg, .od-wf-badge').forEach(function (x) { x.remove(); });
    var t = String(clone.textContent || '').replace(/\s+/g, ' ').replace(/^[^A-Za-z0-9]+/, '').trim().replace(/\d+$/, '').trim();
    return t || card.id || 'Section';
  }

  /* Merge duplicate singleton cards into their primary card. */
  function mergeDuplicates() {
    /* GLEIF company lookup + ownership chain -> one card, synced input */
    var lei = document.getElementById('od-lei-card'), own = document.getElementById('od-own-card');
    if (lei && own && !lei.contains(own)) {
      own.classList.remove('card');
      own.classList.add('od-subcard');
      own.open = true;
      var oh = own.querySelector(':scope > summary h3');
      if (oh) oh.textContent = 'Ownership chain (GLEIF)';
      if (!own.id) own.id = 'od-own-card';
      var lo = document.getElementById('od-lei-out');
      if (lo && lo.parentNode === lei) lo.parentNode.insertBefore(own, lo.nextSibling); else lei.appendChild(own);
    }
    if (lei && own && !lei._odOwnMirror) {
      lei._odOwnMirror = true;
      var li = document.getElementById('od-lei-input'), oi = document.getElementById('od-own-input');
      if (li && oi) li.addEventListener('input', function () { oi.value = li.value; });
    }
    /* Screenshot archive search + OCR search -> inside the archive card */
    var shot = document.getElementById('od-shot-card'), ocr = document.getElementById('od-ocrsearch-card');
    if (shot && ocr && !shot.contains(ocr)) {
      ocr.classList.remove('card');
      ocr.classList.add('od-subcard', 'od-shot-ocrsearch');
      ocr.open = true;
      var h = ocr.querySelector(':scope > summary h3');
      if (h) h.textContent = 'OCR & metadata search in archive';
      var body = shot.querySelector('.od-shot-body') || shot;
      body.appendChild(ocr);
    }
  }

  function panelDefs(spec) {
    return (spec.panels || []).map(function (p) {
      if (typeof p === 'string') return { cards: [p] };
      if (p.card) return { cards: [p.card], label: p.label };
      return p;
    });
  }

  function hubToolCount(hub) {
    if (!hub) return 0;
    return hub.querySelectorAll(':scope > .od-hub-panels > .od-hub-panel > .od-hub-slot > *').length;
  }
  function presetLibraryCount() {
    try { return document.querySelectorAll('#dork-preset-category option[value]:not([value=""])').length; } catch (e) { return 0; }
  }
  function updateHubCount(hub) {
    if (!hub) return;
    var n = hubToolCount(hub);
    /* the preset hub is the entry point to the whole preset library - show its real size, not just the card count */
    var pc = hub.id === 'od-hub-gen-target' ? presetLibraryCount() : 0;
    var badge = hub._odHubCountEl || hub.querySelector(':scope > summary > .od-hub-count');
    if (!badge) {
      var sum = hub.querySelector(':scope > summary');
      if (!sum) return;
      badge = document.createElement('span');
      badge.className = 'od-sum-count od-hub-count';
      sum.appendChild(badge);
      hub._odHubCountEl = badge;
    }
    badge.textContent = String(n);
    badge.title = n + (n === 1 ? ' tool' : ' tools');
    badge.setAttribute('aria-label', badge.title);
    if (pc) {
      var sumEl = hub.querySelector(':scope > summary');
      var extra = sumEl ? sumEl.querySelector(':scope > .od-hub-subcount') : null;
      if (!extra && sumEl) {
        extra = document.createElement('span');
        extra.className = 'od-hub-subcount';
        extra.style.cssText = 'margin-left:8px;font-size:10.5px;font-weight:600;';
        sumEl.appendChild(extra);
      }
      if (extra) { extra.textContent = '\u00b7 ' + pc + ' presets'; extra.title = pc + ' presets available in this section'; }
    }
  }

  function buildOne(spec) {
    var tab = document.getElementById(spec.tab); if (!tab) return true;
    var defs = panelDefs(spec);
    var existing = spec.existing ? document.getElementById(spec.id) : null;
    if (existing && existing.getAttribute('data-od-hub-built') === '1') return true;
    if (!existing && document.getElementById(spec.id)) return true;
    /* readiness: every non-placeholder member must exist before building */
    var cardsById = {}, resolved = [], total = 0;
    for (var d = 0; d < defs.length; d++) {
      var ids = defs[d].cards || [], cards = [];
      for (var c = 0; c < ids.length; c++) {
        var el = document.getElementById(ids[c]);
        if (el) { cards.push(el); cardsById[ids[c]] = el; if (!defs[d].placeholder) total++; }
        else if (!defs[d].placeholder) return false; /* wait for dynamic cards */
      }
      resolved.push(cards);
    }
    if (!total && !defs.some(function (x) { return x.placeholder; })) return true;

    var firstCard = null;
    for (var k = 0; k < resolved.length && !firstCard; k++) if (resolved[k].length) firstCard = resolved[k][0];
    if (!firstCard && !existing) return false;

    var hub = existing || document.createElement('details');
    var isNew = !existing;
    if (isNew) {
      hub.className = 'card od-hub';
      hub.id = spec.id;
      var sum = document.createElement('summary');
      var h3 = document.createElement('h3'); h3.textContent = spec.title; sum.appendChild(h3); hub.appendChild(sum);
    } else {
      hub.classList.add('od-hub');
    }
    hub.setAttribute('data-od-hub', spec.id);
    if (spec.group) hub.setAttribute('data-od-tool-group', spec.group);
    var allAdv = true;
    for (var t = 0; t < resolved.length; t++) resolved[t].forEach(function (card) {
      if (!(card.getAttribute('data-ui') === 'adv' || (card.closest && card.closest('[data-ui="adv"]')))) allAdv = false;
    });
    if (allAdv) hub.setAttribute('data-ui', 'adv');

    /* placement */
    if (!existing) {
      if (spec.target) {
        var target = document.getElementById(spec.target);
        if (target) target.appendChild(hub); else firstCard.parentNode.insertBefore(hub, firstCard);
      } else {
        firstCard.parentNode.insertBefore(hub, firstCard);
      }
      if (spec.tab) {
        if (!buildOne._first) buildOne._first = {};
        if (!buildOne._first[spec.tab]) { buildOne._first[spec.tab] = true; hub.open = !spec.closed; }
        else if (spec.openDefault) hub.open = true;
      }
    }
    if (spec.existing) {
      /* old fold body becomes empty as cards move out */
      var oldBody = hub.querySelector(':scope > .od-dash-tools-body');
      if (oldBody) oldBody.setAttribute('data-od-old-body', '1');
    }

    var nav = document.createElement('div');
    nav.className = 'od-subtabs od-hub-tabs';
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', spec.title + ' sections');
    var wrap = document.createElement('div');
    wrap.className = 'od-hub-panels';
    var recs = [];
    var removedParents = [];

    defs.forEach(function (pd, idx) {
      var cards = resolved[idx] || [];
      if (!cards.length && !pd.placeholder) return;
      var tabId = spec.id + '-tab-' + idx;
      var panelId = spec.id + '-panel-' + idx;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'od-subtab od-hub-tab';
      btn.id = tabId;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-controls', panelId);
      btn.setAttribute('aria-selected', recs.length === 0 ? 'true' : 'false');
      btn.tabIndex = recs.length === 0 ? 0 : -1;
      var label = pd.label || (spec.labels && spec.labels[pd.cards && pd.cards[0]]) || (cards[0] ? cleanLabel(cards[0]) : 'Section');
      btn.textContent = label;
      var panel = document.createElement('div');
      panel.className = 'od-hub-panel';
      panel.id = panelId;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tabId);
      if (recs.length > 0) panel.hidden = true;
      cards.forEach(function (card) {
        var slot = document.createElement('div');
        slot.className = 'od-hub-slot';
        slot.setAttribute('data-od-hub-slot', card.id);
        if (card.parentNode) {
          if (card.parentNode !== hub) removedParents.push(card.parentNode);
          card.parentNode.removeChild(card);
        }
        if (card.tagName === 'DETAILS') {
          card.open = (recs.length === 0);
          card.setAttribute('data-od-hub-member', '1');
        }
        card.removeAttribute('data-od-hidden');
        slot.appendChild(card);
        if (cards.length === 1 && card.tagName === 'DETAILS') {
          var dupH = card.querySelector(':scope > summary h3');
          if (dupH && dupH.textContent.trim().toLowerCase() === String(label).trim().toLowerCase()) card.classList.add('od-hub-dup');
        }
        panel.appendChild(slot);
      });
      if (!cards.length && pd.placeholder) {
        (pd.cards || []).forEach(function (id) {
          var slot = document.createElement('div');
          slot.className = 'od-hub-slot';
          slot.setAttribute('data-od-hub-slot', id);
          panel.appendChild(slot);
        });
      }
      nav.appendChild(btn);
      wrap.appendChild(panel);
      recs.push({ btn: btn, panel: panel });
    });

    if (!recs.length) { if (isNew && hub.parentNode) hub.parentNode.removeChild(hub); return true; }
    var oldBody = hub.querySelector(':scope > [data-od-old-body]');
    if (oldBody) oldBody.remove();
    hub.appendChild(nav);
    hub.appendChild(wrap);
    hub._odHubRecs = recs;
    hub._odHubOrder = recs.map(function (r) { return r.btn.id; });
    updateHubCount(hub);

    function select(idx, focus, save) {
      if (idx < 0 || idx >= recs.length) idx = 0;
      recs.forEach(function (r, i) {
        var on = i === idx;
        r.btn.setAttribute('aria-selected', on ? 'true' : 'false');
        r.btn.tabIndex = on ? 0 : -1;
        r.panel.hidden = !on;
        if (on) r.panel.querySelectorAll(':scope > .od-hub-slot > details.card, :scope > .od-hub-slot > details[data-od-hub-member]').forEach(function (d) { d.open = true; });
      });
      /* programmatic filter previews pass save=false so the user's remembered sub-tab is not overwritten */
      if (save !== false) { try { localStorage.setItem('od_hub_tab_' + spec.id, String(idx)); } catch (e) { } }
      if (focus && recs[idx]) recs[idx].btn.focus();
      setTimeout(function () {
        try {
          window.dispatchEvent(new Event('resize'));
          var pn = recs[idx].panel;
          if (window.Chart && Chart.getChart) Array.prototype.forEach.call(pn.querySelectorAll('canvas'), function (cv) { var ch = Chart.getChart(cv); if (ch && ch.resize) ch.resize(); });
        } catch (e) { }
      }, 40);
    }
    hub._odHubSelect = select;
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('.od-hub-tab');
      if (!b) return;
      select(Array.prototype.indexOf.call(nav.querySelectorAll('.od-hub-tab'), b));
    });
    nav.addEventListener('keydown', function (e) {
      var tabs = Array.prototype.slice.call(nav.querySelectorAll('.od-hub-tab'));
      var cur = tabs.indexOf(document.activeElement);
      if (cur < 0) cur = 0;
      var next = -1;
      if (e.key === 'ArrowRight') next = (cur + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (cur - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) { e.preventDefault(); select(next, true); }
    });
    var saved = -1;
    try { saved = parseInt(localStorage.getItem('od_hub_tab_' + spec.id), 10); } catch (e) { }
    select(saved >= 0 && saved < recs.length ? saved : 0);

    /* nested details that are rebuilt by legacy renderers stay open */
    try {
      new MutationObserver(function () {
        wrap.querySelectorAll('.od-hub-panel:not([hidden]) > .od-hub-slot > details.card, .od-hub-panel:not([hidden]) > .od-hub-slot > details[data-od-hub-member]').forEach(function (d) { if (!d.open) d.open = true; });
        updateHubCount(hub);
      }).observe(wrap, { childList: true, subtree: true });
    } catch (e) { }

    /* clean empty old wrappers (masonry columns, grid-2 wrappers, wf host) */
    removedParents.forEach(function (p) { cleanupEmpty(p); });
    hub.setAttribute('data-od-hub-built', '1');
    return true;
  }

  function cleanupEmpty(el) {
    var guard = 0;
    while (el && el.parentNode && guard++ < 6) {
      if (el.tagName === 'SECTION' || el.tagName === 'MAIN' || el.tagName === 'BODY' || el.tagName === 'HTML') break;
      if (el.children.length || String(el.textContent || '').trim()) break;
      if (el.id && (/-tab$/.test(el.id) || /-hubs$/.test(el.id) || el.id === 'od-dash-tools')) break;
      if (el.classList && (el.classList.contains('od-hub') || el.classList.contains('od-hub-slot') || el.classList.contains('od-hub-panel') || el.classList.contains('od-hub-panels'))) break;
      var par = el.parentNode;
      par.removeChild(el);
      el = par;
    }
  }

  function build() {
    var allDone = true;
    SPECS.forEach(function (spec) {
      if (!buildOne(spec)) allDone = false;
    });
    try { if (typeof window.odToolsRefreshGroup === 'function') window.odToolsRefreshGroup(); } catch (e) { }
    try {
      qsa('#tools-tab > .grid-2, #tools-tab > #od-tools-grid').forEach(function (el) { if (!el.children.length && !el.querySelector('.od-hub')) el.remove(); });
    } catch (e) { }
    try {
      qsa('.od-tab-filter .od-tab-filter-input').forEach(function (inp) { inp.dispatchEvent(new Event('input', { bubbles: true })); });
    } catch (e) { }
    try { if (window.odUserAddPinButtons) window.odUserAddPinButtons(); if (window.odUserPinSync) window.odUserPinSync(); } catch (e) { }
    try { qsa('.od-hub').forEach(updateHubCount); } catch (e) { }
    return allDone;
  }

  function qsa(sel) { try { return Array.prototype.slice.call(document.querySelectorAll(sel)); } catch (e) { return []; } }
  window.odHubShowCard = function (cardId) {
    var card = document.getElementById(cardId);
    if (!card) return false;
    var panel = card.closest ? card.closest('.od-hub-panel') : null;
    var hub = panel && panel.closest('.od-hub');
    if (!hub) {
      var slot = card.closest ? card.closest('.od-hub-slot') : null;
      if (slot) { panel = slot.closest('.od-hub-panel'); hub = panel && panel.closest('.od-hub'); }
    }
    if (!hub || !hub._odHubRecs) return false;
    hub.open = true;
    var idx = -1;
    for (var i = 0; i < hub._odHubRecs.length; i++) if (hub._odHubRecs[i].panel === panel) idx = i;
    if (idx < 0) return false;
    if (hub._odHubSelect) hub._odHubSelect(idx, false);
    try { card.scrollIntoView({ block: 'nearest' }); } catch (e) { }
    return true;
  };

  function tabLiFor(sec) {
    if (!sec) return null;
    var lis = document.querySelectorAll('#tab-list > li');
    for (var i = 0; i < lis.length; i++) if ((lis[i].getAttribute('onclick') || '').indexOf(sec.id) >= 0) return lis[i];
    return null;
  }
  function switchToSection(sec) {
    if (!sec) return;
    if (sec.id === 'om-tab') { var om = document.getElementById('om-open-btn'); if (om) { try { om.click(); } catch (e) { } } return; }
    if (!sec.classList.contains('active')) {
      var li = tabLiFor(sec);
      if (typeof window.odSwitchTab === 'function') window.odSwitchTab(sec.id, li);
      else if (li) li.click();
    }
  }
  function flashTool(el) {
    try { el.classList.remove('od-flash'); void el.offsetWidth; el.classList.add('od-flash'); setTimeout(function () { el.classList.remove('od-flash'); }, 1500); } catch (e) { }
  }
  window.odOpenTool = function (cardId, opts) {
    var card = document.getElementById(cardId); if (!card) return false;
    opts = opts || {};
    var sec = card.closest ? card.closest('.tab-content') : null;
    switchToSection(sec);
    try {
      var ap = card.closest ? card.closest('.od-api-panel') : null;
      if (ap && ap.hidden) {
        var apiTab = document.querySelector('#api-tab .od-subtab[data-od-api-tab="' + ap.getAttribute('data-od-api-panel') + '"]');
        if (apiTab) apiTab.click();
      }
      var hub = card.classList.contains('od-hub') ? card : (card.closest ? card.closest('.od-hub') : null);
      if (hub) {
        hub.open = true;
        var panel = card.classList.contains('od-hub') ? null : (card.closest ? card.closest('.od-hub-panel') : null);
        if (!panel && card.closest) { var slot = card.closest('.od-hub-slot'); if (slot) panel = slot.closest('.od-hub-panel'); }
        if (panel && hub._odHubRecs && hub._odHubSelect) {
          var idx = -1;
          for (var i = 0; i < hub._odHubRecs.length; i++) if (hub._odHubRecs[i].panel === panel) idx = i;
          if (idx >= 0) hub._odHubSelect(idx, false, false);
        }
      } else if (card.tagName === 'DETAILS') { card.open = true; }
      try { card.scrollIntoView({ block: 'center' }); } catch (e) { try { card.scrollIntoView(); } catch (e2) { } }
      flashTool(card);
      if (opts.focus) { try { var f = card.querySelector('input:not([type=hidden]):not(.od-file-native), textarea, select, button:not(.od-pin-btn)'); if (f) f.focus({ preventScroll: true }); } catch (e3) { } }
    } catch (e4) { }
    return true;
  };
  function routeToolHash() {
    var m = String(location.hash || '').match(/^#tool=(.+)$/);
    if (!m) return;
    var id = m[1]; try { id = decodeURIComponent(id); } catch (e) { }
    var tries = 0;
    (function attempt() {
      if (document.getElementById(id) && document.querySelector('.od-hub')) { if (window.odOpenTool(id, {})) return; }
      if (tries++ < 40) setTimeout(attempt, 150);
    })();
  }
  window.addEventListener('hashchange', function () { if (/^#tool=/.test(String(location.hash || ''))) routeToolHash(); });
  setTimeout(routeToolHash, 700);

  function init() {
    try { mergeDuplicates(); } catch (e) { }
    var done = false;
    try { done = build(); } catch (e) { done = true; }
    if (!done) {
      var tries = (init._tries = (init._tries || 0) + 1);
      if (tries <= 20) setTimeout(init, 200);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 120); });
  else setTimeout(init, 120);
  window.addEventListener('load', function () { if (!init._done) setTimeout(init, 200); });
})();
