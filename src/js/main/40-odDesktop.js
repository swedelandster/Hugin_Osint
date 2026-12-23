/* v9.642: optional Windows 7 style desktop shell.
   Additive layer only: a bottom dock with one icon per tab. Clicking a dock
   icon opens a Win7-like window listing that tab's blocks as icons; clicking
   a block opens the real tab and unfolds the block. The normal tab UI,
   modules and data flow are untouched. */
(function () {
  'use strict';
  var root, dockIcons, dockEl, clockEl, toggleBtn, wallEl, shortcutsEl, binEl, foldersEl, ctxEl;
  var aeroEl, widgetsEl, switcherEl, switcherBtn, notifBtn, notifPanel, notifBadge;
  var startEl, startBtn, startSearch, startApps, startAppsWrap, startResults, startResultsWrap, startSide;
  var startRecent, startRecentWrap;
  var taskStrip, showDeskBtn, calEl;
  var notifs = [], notifUnread = 0, switchIdx = -1, switchAlt = false;
  var startData = null, calMonth = null, startSel = -1, taskSeq = 0;
  var OS_VERSION = (typeof HUGIN_OS_VERSION !== 'undefined') ? HUGIN_OS_VERSION : '0.3';
  var SESSION_KEY = 'hugin_desk_session_v1';
  var VOLUME_KEY = 'hugin_desk_volume_v1';
  var WALLPAPER_KEY = 'hugin_desk_wallpaper_v1';
  var wallState = { fit: 'contain', hidden: false, transparency: 50 };
  var BIN_KEY = 'hugin_desk_bin_v1';
  var binPos = null;
  var RECENT_KEY = 'hugin_desk_recent_v1';
  var recentApps = [];
  var LOOK_KEY = 'hugin_desk_look_v1';
  var lookState = { accent: '#38bdf8', contrast: false, motion: false };
  var PIN_KEY = 'hugin_desk_pin_v1';
  var pinState = null;
  var THEMES_KEY = 'hugin_desk_themes_v1';
  var customThemes = [];
  var SPACES_KEY = 'hugin_desk_spaces_v1';
  var spaces = [{ id: 1 }], activeSpace = 1;
  var spacesEl;
  var peekEl, peekIcon = null, peekTimer = null, peekHideTimer = null;
  var sessionTimer = null, restoringSession = false, metaCombo = false;
  var volState = { level: 60, muted: false };
  var volBtn, volPop, volRange, volVal, netBtn, lockEl, lockTime, lockDate, lockOn = false;
  var netPop, netState, netName, netDetail, netMeta, netIc;
  var deskSel = []; /* selected desktop items: 's:<shortcut index>' or 'f:<folder id>' */
  var marqueeEl = null;
  var DOCK_KEY = 'hugin_desk_dock_v1';
  var dockState = { order: [], hidden: [], side: 'bottom' };
  var built = false, realSwitchTab = null;
  var SHORTCUT_KEY = 'hugin_desk_shortcuts_v1';
  var shortcuts = [];
  var FOLDER_KEY = 'hugin_desk_folders_v1';
  var folders = [];
  var folderWins = {};
  var dlgQueue = [], dlgActive = null;
  var FOLDER_PATH = '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>';

  /* Symbols that represent each tab's content (Windows-style dock icons). */
  var ICONS = {
    'generator-tab': { c: '#22d3ee', p: '<circle cx="11" cy="11" r="6"/><path d="m16 16 5 5"/>' },
    'geo-tab': { c: '#4ade80', p: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
    'bc-net-tab': { c: '#60a5fa', p: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>' },
    'bc-img-tab': { c: '#fb7185', p: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-5 4 4 3-3 6 6"/>' },
    'bc-id-tab': { c: '#fbbf24', p: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M5.8 16c.6-1.5 1.8-2.2 3.2-2.2s2.6.7 3.2 2.2M14.5 10h3.5M14.5 14h3.5"/>' },
    'api-tab': { c: '#f87171', p: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>' },
    'er-map-tab': { c: '#a78bfa', p: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7.7 7.2l2.8 8.2M16.3 8.3l-2.8 7.1M8 6.5l8 .5"/>' },
    'tools-tab': { c: '#fb923c', p: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2z"/>' },
    'dashboard-tab': { c: '#34d399', p: '<path d="M5 20V11M12 20V4M19 20v-6"/>' },
    'case-tab': { c: '#eab308', p: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' },
    'ai-tab': { c: '#c084fc', p: '<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M19 15l.9 2.3L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.7z"/>' },
    'user-tab': { c: '#94a3b8', p: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>' }
  };
  var FALLBACK = { c: '#22d3ee', p: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8M12 8v8"/>' };

  /* Block symbols, picked by keyword from the block heading. Specific
     concepts come first so e.g. "Image upscaling" is not reduced to a
     generic image icon. Every symbol is a 24x24 stroked outline. */
  var BLOCK_ICONS = [
    { re: /upscal/i, p: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path d="M9 12h6M12 9v6"/>' },
    { re: /redact/i, p: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h.01M3 17l5-5 3 3"/><path d="M14 14l7 7M21 14l-7 7"/>' },
    { re: /\bocr\b/i, p: '<path d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3"/><path d="M8 9h8M8 12h8M8 15h5"/>' },
    { re: /lsb|stegan/i, p: '<rect x="3" y="4" width="18" height="16" rx="2" stroke-dasharray="3 2"/><path d="M3 16l5-5 4 4 2-2 5 5"/><circle cx="9" cy="9" r="1.5"/>' },
    { re: /qr|barcode/i, p: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4"/>' },
    { re: /video|first frame/i, p: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>' },
    { re: /\bpdf\b/i, p: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><circle cx="10" cy="14" r="1"/><path d="M13 14h4M9 18h7"/>' },
    { re: /office|document inspector/i, p: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><circle cx="11" cy="14" r="3"/><path d="m13.5 16.5 2 2"/>' },
    { re: /search the screenshot/i, p: '<path d="M3 8h3l1.5-2h6L15 8h3v5"/><circle cx="8" cy="12" r="3.5"/><circle cx="17" cy="17" r="3"/><path d="m19 19 2 2"/>' },
    { re: /^screenshot archive/i, p: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>' },
    { re: /favicon/i, p: '<rect x="3" y="4" width="11" height="9" rx="2"/><path d="M6 7h5M6 10h3"/><path d="M16 12l-1 8M20 12l-1 8M14 15h7M13.5 18h7"/>' },
    { re: /perceptual/i, p: '<path d="M12 3a9 9 0 0 0-9 9v2M21 12a9 9 0 0 0-9-9"/><path d="M7 21v-3a5 5 0 0 1 10 0v3"/><path d="M12 8a4 4 0 0 1 4 4v2"/>' },
    { re: /manual artefact|checklist/i, p: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m8 12 1.5 1.5L12 11M8 17h5"/>' },
    { re: /ai image|image analysis/i, p: '<rect x="3" y="5" width="13" height="11" rx="2"/><path d="M3 14l4-4 3 3 2-2 4 4"/><path d="M18 4l.9 2.1L21 7l-2.1.9L18 10l-.9-2.1L15 7l2.1-.9z"/>' },
    { re: /batch geolocation/i, p: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/><path d="M12 9l3 3-3 3"/>' },
    { re: /batch analysis/i, p: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M3 9V4h5M21 9V4h-5M3 15v5h5M21 15v5h-5"/>' },
    { re: /image verification|verification/i, p: '<rect x="3" y="4" width="13" height="11" rx="2"/><path d="M3 13l4-4 3 3 2-2 4 4"/><circle cx="17" cy="17" r="4"/><path d="m15.5 17 1 1 2-2"/>' },
    { re: /image|photo/i, p: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-5 4 4 3-3 6 6"/>' },
    { re: /hack map/i, p: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.8 2.8 2.8 13.2 0 16M12 4c-2.8 2.8-2.8 13.2 0 16"/><path d="M7 17h.01"/>' },
    { re: /shared map/i, p: '<path d="M12 3l9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>' },
    { re: /overpass|\bosm\b/i, p: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>' },
    { re: /route/i, p: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h5a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h7"/>' },
    { re: /distance/i, p: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M8 12l2 2M11 9l2 2M14 6l2 2"/>' },
    { re: /radius|proximity/i, p: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12l6-6"/><circle cx="12" cy="12" r="1"/>' },
    { re: /coordinate/i, p: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="2"/>' },
    { re: /reverse dns|ptr/i, p: '<path d="M4 8h13a4 4 0 0 1 0 8H9"/><path d="m7 5-3 3 3 3M17 19l3-3-3-3"/>' },
    { re: /cidr/i, p: '<path d="M9 4H5v4M15 4h4v4M9 20H5v-4M15 20h4v-4"/><path d="M9 12h6"/>' },
    { re: /doh|dns-over/i, p: '<rect x="3" y="5" width="7" height="5" rx="1.5"/><rect x="14" y="14" width="7" height="5" rx="1.5"/><path d="M10 8h4a3 3 0 0 1 3 3v3M14 16h-4a3 3 0 0 1-3-3v-3"/>' },
    { re: /\bdns\b/i, p: '<rect x="4" y="4" width="16" height="6" rx="2"/><rect x="4" y="14" width="16" height="6" rx="2"/><path d="M8 7h.01M8 17h.01"/>' },
    { re: /rdap|whois/i, p: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h4"/>' },
    { re: /\bioc\b|pivot/i, p: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v4M12 11l-6 6M12 11l6 6"/>' },
    { re: /\basn\b|bgp|routing/i, p: '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7 6h10M6 8l5 8M18 8l-5 8"/>' },
    { re: /ip intelligence|ip address/i, p: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 2v3M14 2v3M10 19v3M14 19v3M2 10h3M2 14h3M19 10h3M19 14h3"/><rect x="10" y="10" width="4" height="4"/>' },
    { re: /posture/i, p: '<rect x="3" y="6" width="14" height="10" rx="2"/><path d="m3 8 7 5 7-5"/><path d="m16 16 2 2 3-4"/>' },
    { re: /domain checks/i, p: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/>' },
    { re: /website changes|visualping/i, p: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' },
    { re: /watchlist/i, p: '<path d="M6 3h12v18l-6-4-6 4z"/>' },
    { re: /threat|reputation/i, p: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M12 8v5M12 16h.01"/>' },
    { re: /url analyzer|\burl\b/i, p: '<path d="M9 15l6-6"/><path d="M10 6l1-1a4 4 0 0 1 6 6l-1 1"/><path d="M14 18l-1 1a4 4 0 0 1-6-6l1-1"/>' },
    { re: /certificate transparency/i, p: '<rect x="5" y="3" width="14" height="11" rx="2"/><path d="M9 7h6M9 10h4"/><circle cx="12" cy="18" r="3"/><path d="M10 20l-1 2M14 20l1 2"/>' },
    { re: /unix/i, p: '<path d="M7 4h10M7 20h10M8 4v3l4 3 4-3V4M8 20v-3l4-3 4 3v3"/>' },
    { re: /timestamp/i, p: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/><path d="M5 5l2 2"/>' },
    { re: /\bcve\b/i, p: '<rect x="7" y="7" width="10" height="10" rx="4"/><path d="M9 7V5M15 7V5M3 10h4M17 10h4M3 14h4M17 14h4M9 17v2M15 17v2"/>' },
    { re: /http headers|headers and redirects/i, p: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>' },
    { re: /package vulnerabilities|\bosv\b/i, p: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/><path d="M12 5v3"/>' },
    { re: /email header/i, p: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/><path d="M7 16h4"/>' },
    { re: /email scan|email/i, p: '<rect x="3" y="5" width="12" height="9" rx="2"/><path d="m3 7 6 4 6-4"/><circle cx="17" cy="16" r="3.5"/><path d="m19.5 18.5 2 2"/>' },
    { re: /subdomain/i, p: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.8 2.8 2.8 13.2 0 16M12 4c-2.8 2.8-2.8 13.2 0 16"/><path d="M18 4l4 4M22 4h-4"/>' },
    { re: /sanctions/i, p: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h3"/><path d="m14 18 2 2 3-4"/>' },
    { re: /ownership|gleif/i, p: '<rect x="9" y="3" width="6" height="4" rx="1"/><rect x="3" y="17" width="6" height="4" rx="1"/><rect x="15" y="17" width="6" height="4" rx="1"/><path d="M12 7v4M12 11H6v6M12 11h6v6"/>' },
    { re: /bitcoin/i, p: '<circle cx="12" cy="12" r="9"/><path d="M9 7v10M9 9h4a2.5 2.5 0 0 1 0 5H9M11 7V5M13 7V5M11 17v2M13 17v2"/>' },
    { re: /\blei\b|company|companies/i, p: '<path d="M4 21V6l8-3 8 3v15"/><path d="M9 21v-4h6v4"/><path d="M8 9h1M12 9h1M16 9h1M8 12h1M12 12h1M16 12h1"/>' },
    { re: /advanced api|api & proxy|proxy setup/i, p: '<path d="M9 3v4M15 3v4M7 7h10v4a5 5 0 0 1-10 0zM12 16v5"/>' },
    { re: /openpgp|\bkey\b|\bapi\b|proxy|token/i, p: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>' },
    { re: /social media|social/i, p: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c3 .2 5 2.2 5 5.5"/>' },
    { re: /identity/i, p: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M5.8 16c.6-1.5 1.8-2.2 3.2-2.2s2.6.7 3.2 2.2M14.5 10h3.5M14.5 14h3.5"/>' },
    { re: /auto-extract|extract entity/i, p: '<path d="M15 4V2M15 10V8M8 7H6M18 7h-2M9.5 4.5 11 6M19 13l1.5 1.5M4 20l10-10 2 2-10 10z"/>' },
    { re: /add entity/i, p: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c0-3.5 3-6 7-6 1.6 0 3 .4 4.2 1.2M17 14v6M14 17h6"/>' },
    { re: /connect entities/i, p: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8 8l8 8"/>' },
    { re: /text input|text output/i, p: '<path d="M4 7h12l-3-3M20 17H8l3 3"/>' },
    { re: /encoder|decoder|jwt|codec/i, p: '<path d="M9 4c-3 0-3 3-3 4s0 2-2 2c2 0 2 1 2 2s0 4 3 4M15 4c3 0 3 3 3 4s0 2 2 2c-2 0-2 1-2 2s0 4-3 4"/>' },
    { re: /deep osint|lab/i, p: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7 15h10"/>' },
    { re: /regex|filter/i, p: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>' },
    { re: /hash generator|hash/i, p: '<path d="M8 4L6 20M18 4l-2 16M4 9h16M3 15h16"/>' },
    { re: /local osint|tools/i, p: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2z"/>' },
    { re: /dataset/i, p: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>' },
    { re: /global search/i, p: '<circle cx="10" cy="10" r="7"/><path d="M3 10h14M10 3c2.5 2.5 2.5 11.5 0 14M10 3c-2.5 2.5-2.5 11.5 0 14"/><path d="m15 15 5 5"/>' },
    { re: /personal setup/i, p: '<circle cx="10" cy="7" r="3"/><path d="M4 20c0-3.3 2.7-5.5 6-5.5 1.8 0 3.4.6 4.5 1.7"/><circle cx="18" cy="17" r="2.5"/><path d="M18 12v2M18 20v2M13 17h2M21 17h2"/>' },
    { re: /dashboard|statistics/i, p: '<path d="M5 20V11M12 20V4M19 20v-6"/>' },
    { re: /tasks|report/i, p: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="m8 10 1.5 1.5L12 9M8 16h6"/>' },
    { re: /import & comparison|comparison/i, p: '<path d="M4 8h10M11 5l3 3-3 3M20 16H10M13 13l-3 3 3 3"/>' },
    { re: /search engine usage|usage/i, p: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>' },
    { re: /top 5|top five/i, p: '<path d="m12 3 2.7 5.5 6 .9-4.4 4.3 1 6L12 17l-5.3 2.7 1-6L3.3 9.4l6-.9z"/>' },
    { re: /recent searches/i, p: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/><path d="M10 7v3l2 1"/>' },
    { re: /session history|history/i, p: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>' },
    { re: /timeline/i, p: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="10" cy="18" r="1.8"/>' },
    { re: /merge/i, p: '<path d="M4 5h5l3 4M20 5h-5l-3 4M12 9v6M9 18l3 3 3-3"/>' },
    { re: /evidence|bundle/i, p: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>' },
    { re: /ai agent|agent|model/i, p: '<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M19 15l.9 2.3L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.7z"/>' },
    { re: /category presets|presets/i, p: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>' },
    { re: /target parameters|parameters/i, p: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>' },
    { re: /advanced operators|operators/i, p: '<path d="m9 8-4 4 4 4M15 8l4 4-4 4"/>' },
    { re: /anonymity|anonymous/i, p: '<path d="M3 3l18 18"/><path d="M10.6 10.6a3 3 0 0 0 4 4"/><path d="M9.4 5.2A10 10 0 0 1 12 5c5 0 9 4 9 7a11 11 0 0 1-2.2 3.3M6.6 6.6A11 11 0 0 0 3 12c0 3 4 7 9 7a10 10 0 0 0 4.2-.9"/>' },
    { re: /geolocation & time/i, p: '<path d="M11 21s-6-5.4-6-9.5A6 6 0 0 1 17 9"/><circle cx="17" cy="17" r="4"/><path d="M17 15v2l1.5 1"/>' },
    { re: /chronolocation|chrono/i, p: '<circle cx="12" cy="12" r="7"/><path d="M12 9v3l2 1"/><path d="M12 2v2M22 12h-2M12 22v-2M2 12h2M5 5l1.5 1.5M19 5l-1.5 1.5"/>' },
    { re: /weather|daylight/i, p: '<circle cx="8" cy="8" r="3"/><path d="M8 2v2M2 8h2M4 4l1.5 1.5M12 4l-1.5 1.5M4 12l1.5-1.5"/><path d="M9 18a4 4 0 0 1 .8-7.9A5 5 0 0 1 19 13a3 3 0 0 1 0 5z"/>' },
    { re: /file type|entropy/i, p: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h2M13 12h2M9 16h2M13 16h2"/>' },
    { re: /map|geo|location/i, p: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
    { re: /dork|search/i, p: '<circle cx="11" cy="11" r="6"/><path d="m16 16 5 5"/>' }
  ];
  var BLOCK_FALLBACK = '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>';

  /* One colour per block icon, so a window full of sub-categories reads as
     separate tools instead of one flat colour. The offset keeps neighbouring
     windows from starting on the same hue. */
  var BLOCK_COLORS = [
    '#22d3ee', '#4ade80', '#fbbf24', '#fb7185', '#a78bfa', '#fb923c',
    '#34d399', '#60a5fa', '#f472b6', '#facc15', '#2dd4bf', '#f87171',
    '#818cf8', '#a3e635', '#e879f9', '#38bdf8'
  ];
  function blockColor(tab, i) {
    var n = BLOCK_COLORS.length, seed = 0;
    for (var k = 0; k < tab.length; k++) seed = (seed * 31 + tab.charCodeAt(k)) % 997;
    return BLOCK_COLORS[(seed + i) % n];
  }

  /* ---------- desktop shortcuts (blocks dragged out on the wall) ---------- */
  function loadShortcuts() {
    shortcuts = [];
    try {
      var raw = localStorage.getItem(SHORTCUT_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return;
      shortcuts = arr.filter(function (s) { return s && s.tab && s.label; }).map(function (s) {
        var x = Number(s.x), y = Number(s.y);
        return {
          tab: String(s.tab),
          label: String(s.label),
          alias: typeof s.alias === 'string' ? s.alias.replace(/\s+/g, ' ').trim().slice(0, 40) : '',
          color: /^#[0-9a-f]{3,8}$/i.test(String(s.color || '')) ? String(s.color) : '#22d3ee',
          x: isFinite(x) ? Math.min(.9, Math.max(.02, x)) : .04,
          y: isFinite(y) ? Math.min(.74, Math.max(.04, y)) : .06
        };
      });
    } catch (e) { shortcuts = []; }
  }
  function saveShortcuts() {
    try { localStorage.setItem(SHORTCUT_KEY, JSON.stringify(shortcuts)); } catch (e) {}
  }
  function toast(msg, kind) {
    if (typeof window.odToast === 'function') window.odToast(msg, kind || 'success');
  }
  function blockRefs() {
    var out = [];
    tabItems().forEach(function (it) {
      blocksOf(document.getElementById(it.tab)).forEach(function (b, i) {
        out.push({ tab: it.tab, li: it.li, label: b.label, el: b.el, color: blockColor(it.tab, i) });
      });
    });
    return out;
  }
  function addShortcut(tab, label, color, x, y) {
    var dupe = shortcuts.filter(function (s) { return s.tab === tab && s.label === label; })[0];
    if (dupe) {
      dupe.x = x; dupe.y = y;
      if (color) dupe.color = color;
      toast('Shortcut moved on the desktop.', 'success');
    } else {
      shortcuts.push({ tab: tab, label: label, color: color || '#22d3ee', x: x, y: y });
      toast('Shortcut added to the desktop.', 'success');
    }
    saveShortcuts();
    renderShortcuts();
  }
  function removeShortcut(i) {
    if (i < 0 || i >= shortcuts.length) return;
    shortcuts.splice(i, 1);
    saveShortcuts();
    renderShortcuts();
    toast('Shortcut removed from the desktop.', 'success');
  }
  function openShortcut(sc) {
    var refs = blockRefs();
    var ref = refs.filter(function (r) { return r.tab === sc.tab && r.label === sc.label; })[0] ||
              refs.filter(function (r) { return r.label === sc.label; })[0];
    if (!ref) { toast('This function is no longer available.', 'warn'); return; }
    var sec = document.getElementById(ref.tab);
    if (realSwitchTab && sec && !sec.classList.contains('active')) {
      try { realSwitchTab(ref.tab, ref.li); } catch (e) {}
    }
    openBlock(ref.el, ref.tab, ref.label, sc.color || ref.color);
  }
  function overBin(x, y) {
    if (!binEl) return false;
    var r = binEl.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }
  function closeBlockWindowFor(label) {
    if (!root) return;
    Array.prototype.slice.call(root.querySelectorAll('.od-desk-win-block')).forEach(function (w) {
      var t = w.querySelector('.od-desk-win-title');
      if (t && t.textContent === label) closeWin(w);
    });
  }
  function binShortcut(i) {
    if (i < 0 || i >= shortcuts.length) return;
    closeBlockWindowFor(shortcuts[i].label);
    shortcuts.splice(i, 1);
    saveShortcuts();
    renderShortcuts();
    toast('Shortcut removed and the function is back in its category.', 'success');
  }
  function shortcutName(s) { return (s && s.alias) || (s && s.label) || ''; }
  function selKey(kind, id) { return kind + ':' + id; }
  function isSel(kind, id) { return deskSel.indexOf(selKey(kind, id)) >= 0; }
  function applySel() {
    if (shortcutsEl) shortcutsEl.querySelectorAll('[data-sc]').forEach(function (n) {
      n.classList.toggle('selected', isSel('s', Number(n.getAttribute('data-sc'))));
    });
    if (foldersEl) foldersEl.querySelectorAll('[data-folder-id]').forEach(function (n) {
      n.classList.toggle('selected', isSel('f', n.getAttribute('data-folder-id')));
    });
  }
  function setSel(keys) { deskSel = keys || []; applySel(); }
  function clearSel() { setSel([]); }
  function startRenameShortcut(i) {
    var s = shortcuts[i];
    var el = shortcutsEl ? shortcutsEl.querySelector('[data-sc="' + i + '"]') : null;
    if (!s || !el) return;
    var label = el.querySelector('.od-desk-shortcut-label');
    if (!label || el.querySelector('.od-desk-shortcut-rename')) return;
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'od-desk-shortcut-rename';
    input.value = s.alias || s.label;
    input.maxLength = 40;
    input.setAttribute('aria-label', 'Shortcut name');
    label.replaceWith(input);
    input.focus();
    input.select();
    var done = false;
    function finish(save) {
      if (done) return;
      done = true;
      if (save) {
        var v = input.value.replace(/\s+/g, ' ').trim().slice(0, 40);
        s.alias = v && v !== s.label ? v : '';
        saveShortcuts();
      }
      renderShortcuts();
    }
    input.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    input.addEventListener('blur', function () { finish(true); });
  }
  function renderShortcuts() {
    if (!shortcutsEl) return;
    shortcutsEl.innerHTML = shortcuts.map(function (s, i) {
      return '<div class="od-desk-shortcut" role="button" tabindex="0" data-sc="' + i + '" style="left:' + (s.x * 100).toFixed(2) + '%;top:' + (s.y * 100).toFixed(2) + '%;--c:' + esc(s.color) + '" aria-label="Open ' + esc(shortcutName(s)) + '. Drag to move, F2 to rename or Delete to remove.">' +
        '<span class="od-desk-shortcut-ic">' + svg(blockIcon(s.label)) + '</span>' +
        '<span class="od-desk-shortcut-label">' + esc(shortcutName(s)) + '</span>' +
        '<span class="od-desk-shortcut-x" role="button" tabindex="0" aria-label="Remove shortcut">×</span></div>';
    }).join('');
    shortcutsEl.querySelectorAll('[data-sc]').forEach(function (el) {
      var i = Number(el.getAttribute('data-sc'));
      var sc = shortcuts[i];
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openShortcut(sc); }
        else if (ev.key === 'Delete' || ev.key === 'Backspace') {
          if (deskSel.length > 1) return; /* the desktop deletes the whole selection */
          ev.preventDefault(); ev.stopPropagation(); removeShortcut(i);
        }
        else if (ev.key === 'F2') { ev.preventDefault(); startRenameShortcut(i); }
      });
      el.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (!isSel('s', i)) setSel([selKey('s', i)]);
        showShortcutMenu(i, ev.clientX, ev.clientY);
      });
      var xBtn = el.querySelector('.od-desk-shortcut-x');
      xBtn.addEventListener('click', function (ev) { ev.stopPropagation(); removeShortcut(i); });
      xBtn.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); removeShortcut(i); }
      });
      el.addEventListener('pointerdown', function (ev) {
        if (ev.target && ev.target.closest('.od-desk-shortcut-x, .od-desk-shortcut-rename')) return;
        if (ev.button !== 0) return;
        ev.preventDefault();
        if (!isSel('s', i)) setSel([selKey('s', i)]);
        var wallRect = wallEl.getBoundingClientRect();
        var sx = ev.clientX, sy = ev.clientY, moved = false;
        try { el.setPointerCapture(ev.pointerId); } catch (err) {}
        var over = false;
        /* a selected icon drags the whole selection, like a real desktop */
        var group = shortcuts.map(function (s, n) { return isSel('s', n) ? { i: n, x: s.x, y: s.y } : null; }).filter(Boolean);
        if (!group.length) group = [{ i: i, x: sc.x, y: sc.y }];
        function move(e2) {
          if (!moved && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) < 5) return;
          moved = true;
          el.classList.add('dragging');
          over = overBin(e2.clientX, e2.clientY);
          if (binEl) binEl.classList.toggle('over', over);
          var hoverFolder = folderAt(e2.clientX, e2.clientY);
          if (foldersEl) foldersEl.querySelectorAll('.od-desk-folder').forEach(function (n) { n.classList.toggle('drop', n === hoverFolder); });
          if (over) return;
          var dx = (e2.clientX - sx) / wallRect.width;
          var dy = (e2.clientY - sy) / wallRect.height;
          group.forEach(function (g) {
            var s2 = shortcuts[g.i];
            if (!s2) return;
            s2.x = Math.min(.9, Math.max(.02, g.x + dx));
            s2.y = Math.min(.74, Math.max(.04, g.y + dy));
            var n = shortcutsEl.querySelector('[data-sc="' + g.i + '"]');
            if (n) { n.style.left = (s2.x * 100).toFixed(2) + '%'; n.style.top = (s2.y * 100).toFixed(2) + '%'; }
          });
        }
        function cleanup() {
          el.classList.remove('dragging');
          if (binEl) binEl.classList.remove('over');
          if (foldersEl) foldersEl.querySelectorAll('.od-desk-folder').forEach(function (n) { n.classList.remove('drop'); });
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up);
          el.removeEventListener('pointercancel', cancel);
        }
        function cancel() { cleanup(); }
        function up(e2) {
          var dropFolder = folderAt(e2.clientX, e2.clientY);
          cleanup();
          if (moved && overBin(e2.clientX, e2.clientY)) binShortcut(i);
          else if (moved && dropFolder && group.length === 1) moveShortcutToFolder(i, dropFolder.getAttribute('data-folder-id'));
          else if (moved) saveShortcuts();
          else openShortcut(sc);
        }
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', cancel);
      });
    });
    applySel();
    refreshExplorer();
  }
  /* ---------- desktop categories (folders) ---------- */
  function newFolderId() {
    return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function cleanPos(v, min, max, dflt) {
    var n = Number(v);
    return isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
  }
  function cleanItem(it) {
    if (!it) return null;
    if (it.folder) return { folder: String(it.folder) };
    if (!it.tab || !it.label) return null;
    return {
      tab: String(it.tab),
      label: String(it.label),
      color: /^#[0-9a-f]{3,8}$/i.test(String(it.color || '')) ? String(it.color) : '#22d3ee'
    };
  }
  function loadFolders() {
    folders = [];
    try {
      var raw = localStorage.getItem(FOLDER_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return;
      folders = arr.filter(function (f) { return f && typeof f.name === 'string'; }).map(function (f) {
        var items = Array.isArray(f.items) ? f.items.map(cleanItem).filter(Boolean) : [];
        var uniq = [];
        items.forEach(function (it) {
          var k = it.folder ? 'f|' + it.folder : it.tab + '|' + it.label;
          if (uniq.some(function (x) { return (x.folder ? 'f|' + x.folder : x.tab + '|' + x.label) === k; })) return;
          uniq.push(it);
        });
        return {
          id: String(f.id || newFolderId()),
          name: String(f.name).replace(/\s+/g, ' ').trim().slice(0, 40) || 'New category',
          x: cleanPos(f.x, .02, .9, .1),
          y: cleanPos(f.y, .04, .74, .1),
          items: uniq
        };
      });
      /* a category can only be nested once, must exist and may not contain itself */
      var nested = [];
      folders.forEach(function (f) {
        f.items = f.items.filter(function (it) {
          if (!it.folder) return true;
          if (it.folder === f.id || !folderById(it.folder) || nested.indexOf(it.folder) >= 0) return false;
          nested.push(it.folder);
          return true;
        });
      });
      /* break any remaining cycles */
      var dirty = true, guard = 0;
      while (dirty && guard++ < 20) {
        dirty = false;
        folders.forEach(function (f) {
          f.items = f.items.filter(function (it) {
            if (!it.folder) return true;
            var node = folderById(it.folder), depth = 0;
            while (node && depth++ < 60) {
              if (node.id === f.id) { dirty = true; return false; }
              node = folderParentOf(node.id);
            }
            return true;
          });
        });
      }
    } catch (e) { folders = []; }
  }
  function saveFolders() {
    try { localStorage.setItem(FOLDER_KEY, JSON.stringify(folders)); } catch (e) {}
  }
  function folderById(id) {
    return folders.filter(function (f) { return f.id === id; })[0] || null;
  }
  function folderParentOf(id) {
    for (var i = 0; i < folders.length; i++) {
      if (folders[i].items.some(function (it) { return it.folder === id; })) return folders[i];
    }
    return null;
  }
  function folderIndexById(id) {
    for (var i = 0; i < folders.length; i++) if (folders[i].id === id) return i;
    return -1;
  }
  function itemExists(f, tab, label) {
    return f.items.some(function (it) { return it.tab === tab && it.label === label; });
  }
  function folderAt(x, y, skipId) {
    if (!foldersEl) return null;
    var list = foldersEl.querySelectorAll('.od-desk-folder');
    for (var i = 0; i < list.length; i++) {
      if (skipId && list[i].getAttribute('data-folder-id') === skipId) continue;
      var r = list[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return list[i];
    }
    return null;
  }
  function readPayload(e) {
    var raw = '';
    try { raw = e.dataTransfer.getData('application/x-od-block') || e.dataTransfer.getData('text/plain'); } catch (err) {}
    var d = null;
    try { d = JSON.parse(raw); } catch (err) {}
    if (!d || !d.tab || !d.label) {
      if (raw) {
        var hit = blockRefs().filter(function (r) { return r.label === raw; })[0];
        if (hit) d = { tab: hit.tab, label: hit.label, color: hit.color };
      }
    }
    if (!d || !d.tab || !d.label) return null;
    return {
      tab: String(d.tab),
      label: String(d.label),
      color: /^#[0-9a-f]{3,8}$/i.test(String(d.color || '')) ? String(d.color) : '#22d3ee',
      fromFolder: d.fromFolder ? String(d.fromFolder) : ''
    };
  }
  function addItemToFolder(id, item) {
    var f = folderById(id);
    if (!f || !item) return false;
    if (itemExists(f, item.tab, item.label)) { toast('Already in ' + f.name + '.', 'warn'); return false; }
    f.items.push({ tab: item.tab, label: item.label, color: item.color || '#22d3ee' });
    saveFolders();
    refreshFolderWin(f);
    toast('Added to ' + f.name + '.', 'success');
    return true;
  }
  function takeItemFromFolder(id, tab, label) {
    var f = folderById(id);
    if (!f) return null;
    for (var i = 0; i < f.items.length; i++) {
      if (f.items[i].tab === tab && f.items[i].label === label) {
        var it = f.items.splice(i, 1)[0];
        saveFolders();
        refreshFolderWin(f);
        return it;
      }
    }
    return null;
  }
  function moveShortcutToFolder(i, id) {
    var sc = shortcuts[i], f = folderById(id);
    if (!sc || !f) return;
    if (itemExists(f, sc.tab, sc.label)) { toast('Already in ' + f.name + '.', 'warn'); return; }
    f.items.push({ tab: sc.tab, label: sc.label, color: sc.color });
    shortcuts.splice(i, 1);
    saveFolders();
    saveShortcuts();
    renderShortcuts();
    refreshFolderWin(f);
    toast('Moved to ' + f.name + '.', 'success');
  }
  function nestFolder(childId, parentId) {
    if (childId === parentId) return false;
    var child = folderById(childId), parent = folderById(parentId);
    if (!child || !parent) return false;
    if (folderParentOf(childId)) { toast('That category is already inside another category.', 'warn'); return false; }
    var node = parent, depth = 0;
    while (node && depth++ < 60) {
      if (node.id === childId) { toast('A category cannot contain itself.', 'warn'); return false; }
      node = folderParentOf(node.id);
    }
    if (parent.items.some(function (it) { return it.folder === childId; })) return false;
    parent.items.push({ folder: childId });
    saveFolders();
    renderFolders();
    refreshFolderWin(parent);
    toast('Added ' + child.name + ' to ' + parent.name + '.', 'success');
    return true;
  }
  function unnestFolder(parentId, childId) {
    var parent = folderById(parentId);
    if (!parent) return;
    var before = parent.items.length;
    parent.items = parent.items.filter(function (it) { return it.folder !== childId; });
    if (parent.items.length === before) return;
    saveFolders();
    renderFolders();
    refreshFolderWin(parent);
    toast('Category moved back to the desktop.', 'success');
  }
  function binFolder(id) {
    var i = folderIndexById(id), f = folders[i];
    if (!f) return;
    /* a nested category is detached from its parent and returns to the desktop */
    folders.forEach(function (p) { p.items = p.items.filter(function (it) { return it.folder !== id; }); });
    f.items.forEach(function (it, n) {
      var dupe = shortcuts.some(function (s) { return s.tab === it.tab && s.label === it.label; });
      if (!dupe) shortcuts.push({
        tab: it.tab, label: it.label, color: it.color,
        x: Math.min(.9, f.x + .02 * (n + 1)), y: Math.min(.74, f.y + .05 * (n + 1))
      });
    });
    var win = folderWins[f.id];
    if (win && win.isConnected) closeWin(win);
    else delete folderWins[f.id];
    folders.splice(i, 1);
    saveShortcuts();
    saveFolders();
    renderShortcuts();
    renderFolders();
    toast('Category removed; its shortcuts are back on the desktop.', 'success');
  }
  function createFolderAt(clientX, clientY) {
    var r = wallEl.getBoundingClientRect();
    var f = {
      id: newFolderId(),
      name: 'New category',
      items: [],
      x: Math.min(.9, Math.max(.02, (clientX - r.left) / r.width)),
      y: Math.min(.74, Math.max(.04, (clientY - r.top) / r.height))
    };
    folders.push(f);
    saveFolders();
    renderFolders();
    startRenameFolder(f.id, true);
    return f;
  }
  function startRenameFolder(id, isNew) {
    var f = folderById(id);
    var el = foldersEl ? foldersEl.querySelector('[data-folder-id="' + id + '"]') : null;
    if (!f || !el) return;
    var label = el.querySelector('.od-desk-folder-label');
    if (!label || el.querySelector('.od-desk-folder-rename')) return;
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'od-desk-folder-rename';
    input.value = f.name;
    input.maxLength = 40;
    input.setAttribute('aria-label', 'Category name');
    label.replaceWith(input);
    input.focus();
    input.select();
    var done = false;
    function finish(save) {
      if (done) return;
      done = true;
      var v = input.value.replace(/\s+/g, ' ').trim().slice(0, 40);
      if (save && v) f.name = v;
      if (isNew && (!v || save === false)) {
        var i = folderIndexById(id);
        if (i >= 0) folders.splice(i, 1);
        var w = folderWins[id];
        if (w && w.isConnected) { w.remove(); delete folderWins[id]; }
      }
      saveFolders();
      renderFolders();
      if (!isNew || v) refreshFolderWin(f);
    }
    input.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    input.addEventListener('blur', function () { finish(true); });
  }
  function renderFolders() {
    if (!foldersEl) return;
    foldersEl.innerHTML = folders.filter(function (f) { return !folderParentOf(f.id); }).map(function (f) {
      var n = f.items.length;
      return '<div class="od-desk-folder" role="button" tabindex="0" data-folder-id="' + esc(f.id) + '" style="left:' + (f.x * 100).toFixed(2) + '%;top:' + (f.y * 100).toFixed(2) + '%;" aria-label="Open category ' + esc(f.name) + (n ? ', ' + n + ' item' + (n === 1 ? '' : 's') : ', empty') + '">' +
        '<span class="od-desk-folder-ic">' + svg(FOLDER_PATH) + '</span>' +
        '<span class="od-desk-folder-label">' + esc(f.name) + '</span></div>';
    }).join('');
    foldersEl.querySelectorAll('[data-folder-id]').forEach(bindFolderIcon);
    applySel();
    refreshExplorer();
  }
  function bindFolderIcon(el) {
    var id = el.getAttribute('data-folder-id');
    el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openFolderById(id); }
      else if (ev.key === 'F2') { ev.preventDefault(); startRenameFolder(id, false); }
      else if (ev.key === 'Delete' || ev.key === 'Backspace') {
        if (deskSel.length > 1) return; /* the desktop deletes the whole selection */
        ev.preventDefault(); ev.stopPropagation(); binFolder(id);
      }
    });
    el.addEventListener('contextmenu', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (!isSel('f', id)) setSel([selKey('f', id)]);
      showFolderMenu(id, ev.clientX, ev.clientY);
    });
    el.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      if (ev.target && ev.target.closest('.od-desk-folder-rename')) return;
      ev.preventDefault();
      if (!isSel('f', id)) setSel([selKey('f', id)]);
      var wallRect = wallEl.getBoundingClientRect();
      var sx = ev.clientX, sy = ev.clientY, moved = false, hoverFolder = null;
      try { el.setPointerCapture(ev.pointerId); } catch (err) {}
      function move(e2) {
        if (!moved && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) < 5) return;
        moved = true;
        el.classList.add('dragging');
        var f = folderById(id);
        if (!f) return;
        var x = Math.min(.9, Math.max(.02, (e2.clientX - wallRect.left) / wallRect.width));
        var y = Math.min(.74, Math.max(.04, (e2.clientY - wallRect.top) / wallRect.height));
        f.x = x; f.y = y;
        el.style.left = (x * 100).toFixed(2) + '%';
        el.style.top = (y * 100).toFixed(2) + '%';
        if (binEl) binEl.classList.toggle('over', overBin(e2.clientX, e2.clientY));
        hoverFolder = folderAt(e2.clientX, e2.clientY, id);
        foldersEl.querySelectorAll('.od-desk-folder').forEach(function (n) { n.classList.toggle('drop', n === hoverFolder); });
      }
      function cleanup() {
        el.classList.remove('dragging');
        if (binEl) binEl.classList.remove('over');
        if (foldersEl) foldersEl.querySelectorAll('.od-desk-folder').forEach(function (n) { n.classList.remove('drop'); });
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', cancel);
      }
      function cancel() { cleanup(); }
      function up(e2) {
        var target = hoverFolder;
        cleanup();
        if (moved && overBin(e2.clientX, e2.clientY)) binFolder(id);
        else if (moved && target) nestFolder(id, target.getAttribute('data-folder-id'));
        else if (moved) saveFolders();
        else openFolderById(id);
      }
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', cancel);
    });
  }
  /* ---------- desktop selection, arranging and keyboard navigation (v9.662) ---------- */
  function deskArrange(mode) {
    var wr = wallEl.getBoundingClientRect();
    var W = Math.max(320, wr.width), H = Math.max(240, wr.height);
    var m = 26, cw = 112, ch = 108;
    var cols = Math.max(1, Math.floor((W - m * 2) / cw));
    var rows = Math.max(1, Math.floor((H - m * 2 - 96) / ch));
    var list = [];
    shortcuts.forEach(function (s, i) { list.push({ kind: 's', id: i, label: shortcutName(s), x: s.x, y: s.y }); });
    folders.forEach(function (f) { list.push({ kind: 'f', id: f.id, label: f.name, x: f.x, y: f.y }); });
    if (mode === 'sort') list.sort(function (a, b) { return a.label.localeCompare(b.label, 'en'); });
    list.forEach(function (it, n) {
      var col, row;
      if (mode === 'grid') {
        col = Math.round((it.x * W - m) / cw);
        row = Math.round((it.y * H - m) / ch);
      } else {
        col = Math.floor(n / rows);
        row = n % rows;
      }
      col = Math.max(0, Math.min(cols - 1, col));
      row = Math.max(0, Math.min(rows - 1, row));
      it.nx = Math.min(.9, Math.max(.02, (m + col * cw) / W));
      it.ny = Math.min(.74, Math.max(.04, (m + row * ch) / H));
    });
    list.forEach(function (it) {
      if (it.kind === 's') { var s = shortcuts[it.id]; if (s) { s.x = it.nx; s.y = it.ny; } }
      else { var f = folderById(it.id); if (f) { f.x = it.nx; f.y = it.ny; } }
    });
    saveShortcuts();
    saveFolders();
    renderShortcuts();
    renderFolders();
    toast(mode === 'sort' ? 'Desktop icons sorted by name.' : mode === 'grid' ? 'Desktop icons aligned to the grid.' : 'Desktop icons arranged.', 'success');
  }
  function deskDeleteSelection() {
    if (!deskSel.length) return;
    var scIdx = [], fIds = [];
    deskSel.forEach(function (k) {
      if (k.indexOf('s:') === 0) scIdx.push(Number(k.slice(2)));
      else if (k.indexOf('f:') === 0) fIds.push(k.slice(2));
    });
    deskSel = [];
    scIdx.sort(function (a, b) { return b - a; }).forEach(function (i) {
      if (!shortcuts[i]) return;
      closeBlockWindowFor(shortcuts[i].label);
      shortcuts.splice(i, 1);
    });
    saveShortcuts();
    fIds.forEach(function (id) { if (folderIndexById(id) >= 0) binFolder(id); });
    renderShortcuts();
    renderFolders();
    toast('Removed from the desktop. Functions stay available in their apps.', 'success');
  }
  function deskIconEls() {
    return Array.prototype.slice.call(wallEl.querySelectorAll('.od-desk-shortcut, .od-desk-folder'));
  }
  function selOfEl(el) {
    if (!el) return '';
    if (el.getAttribute('data-sc') != null) return selKey('s', el.getAttribute('data-sc'));
    if (el.getAttribute('data-folder-id') != null) return selKey('f', el.getAttribute('data-folder-id'));
    return '';
  }
  function deskNav(dir) {
    var els = deskIconEls();
    if (!els.length) return;
    var ae = document.activeElement;
    var cur = ae && ae.closest ? ae.closest('.od-desk-shortcut, .od-desk-folder') : null;
    if (!cur && deskSel.length) {
      var firstKey = deskSel[0];
      cur = els.filter(function (n) { return selOfEl(n) === firstKey; })[0] || null;
    }
    var cr = cur ? cur.getBoundingClientRect() : null;
    var cx = cr ? cr.left + cr.width / 2 : window.innerWidth / 2;
    var cy = cr ? cr.top + cr.height / 2 : window.innerHeight / 2;
    var best = null, bestScore = Infinity;
    els.forEach(function (el) {
      if (el === cur) return;
      var r = el.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - cx, dy = (r.top + r.height / 2) - cy;
      var primary, secondary;
      if (dir === 'left') { primary = -dx; secondary = Math.abs(dy); }
      else if (dir === 'right') { primary = dx; secondary = Math.abs(dy); }
      else if (dir === 'up') { primary = -dy; secondary = Math.abs(dx); }
      else { primary = dy; secondary = Math.abs(dx); }
      if (primary <= 4) return;
      var score = primary + secondary * 2.5;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (!best) return;
    try { best.focus(); } catch (e) {}
    var k = selOfEl(best);
    if (k) setSel([k]);
  }
  function startMarquee(ev) {
    if (ev.button !== 0) return;
    if (ev.target.closest('.od-desk-shortcut, .od-desk-folder, .od-desk-win, .od-desk-bin, .od-desk-dock, .od-desk-start-menu, .od-desk-cal, .od-desk-ctx, .od-desk-topright, .od-desk-notif, .od-desk-switcher, .od-desk-lock, .od-desk-vol-pop, .od-desk-dialog, .od-desk-widgets')) return;
    var wallRect = wallEl.getBoundingClientRect();
    var sx = ev.clientX, sy = ev.clientY, moved = false;
    var base = ev.ctrlKey || ev.shiftKey ? deskSel.slice() : [];
    marqueeEl = document.createElement('div');
    marqueeEl.className = 'od-desk-marquee';
    wallEl.appendChild(marqueeEl);
    function move(e2) {
      if (!moved && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) < 5) return;
      moved = true;
      var x1 = Math.min(sx, e2.clientX), y1 = Math.min(sy, e2.clientY);
      var x2 = Math.max(sx, e2.clientX), y2 = Math.max(sy, e2.clientY);
      marqueeEl.style.left = (x1 - wallRect.left) + 'px';
      marqueeEl.style.top = (y1 - wallRect.top) + 'px';
      marqueeEl.style.width = (x2 - x1) + 'px';
      marqueeEl.style.height = (y2 - y1) + 'px';
      var keys = base.slice();
      function hit(n) {
        var r = n.getBoundingClientRect();
        return r.right >= x1 && r.left <= x2 && r.bottom >= y1 && r.top <= y2;
      }
      shortcutsEl.querySelectorAll('[data-sc]').forEach(function (n) {
        if (!hit(n)) return;
        var k = selKey('s', n.getAttribute('data-sc'));
        if (keys.indexOf(k) < 0) keys.push(k);
      });
      foldersEl.querySelectorAll('[data-folder-id]').forEach(function (n) {
        if (!hit(n)) return;
        var k = selKey('f', n.getAttribute('data-folder-id'));
        if (keys.indexOf(k) < 0) keys.push(k);
      });
      setSel(keys);
    }
    function up() {
      if (!moved && !(ev.ctrlKey || ev.shiftKey)) clearSel();
      if (marqueeEl) { marqueeEl.remove(); marqueeEl = null; }
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  }
  /* ---------- wallpaper personalization (v9.664) ---------- */
  var WALL_FITS = [
    ['cover', 'Fill the screen (crop)'],
    ['contain', 'Fit inside the screen'],
    ['stretch', 'Stretch to the screen'],
    ['center', 'Center at original size'],
    ['tile', 'Tile']
  ];
  function loadWallpaper() {
    /* v2: the whole artwork fits the screen by default, so the wordmark is
       never cropped. Older stored settings are migrated (fit reset). */
    var d = { fit: 'contain', hidden: false, transparency: 50, image: '' };
    try {
      var o = JSON.parse(localStorage.getItem(WALLPAPER_KEY) || 'null');
      if (o && typeof o === 'object') {
        if (Number(o.v) >= 2 && WALL_FITS.some(function (f) { return f[0] === o.fit; })) d.fit = o.fit;
        d.hidden = !!o.hidden;
        if (isFinite(Number(o.transparency))) d.transparency = Math.min(100, Math.max(0, Math.round(Number(o.transparency))));
        if (typeof o.image === 'string' && /^data:image\//.test(o.image)) d.image = o.image;
      }
    } catch (e) {}
    wallState = d;
  }
  function saveWallpaper() {
    try { localStorage.setItem(WALLPAPER_KEY, JSON.stringify({ v: 2, fit: wallState.fit, hidden: wallState.hidden, transparency: wallState.transparency, image: wallState.image || '' })); } catch (e) {}
  }
  function applyWallpaper() {
    if (!root) return;
    root.setAttribute('data-wallpaper-fit', wallState.fit);
    root.classList.toggle('od-wall-hidden', !!wallState.hidden);
    /* a user-picked image overrides the embedded artwork */
    if (wallState.image) root.style.setProperty('--od-wallpaper', 'url("' + wallState.image + '")');
    else root.style.removeProperty('--od-wallpaper');
    /* transparency is the opacity of a dark layer over the artwork, which
       looks exactly like a 50%-transparent image on the solid base colour */
    root.style.setProperty('--od-wall-dim', String(wallState.transparency / 100));
  }
  function setWallpaper(fit, hidden, transparency) {
    if (fit && WALL_FITS.some(function (f) { return f[0] === fit; })) wallState.fit = fit;
    if (typeof hidden === 'boolean') wallState.hidden = hidden;
    if (isFinite(Number(transparency))) wallState.transparency = Math.min(100, Math.max(0, Math.round(Number(transparency))));
    applyWallpaper();
  }
  function readWallpaperFile(file, ov) {
    if (!file || !/^image\//.test(file.type || '')) { toast('Choose an image file.', 'warn'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maxW = 1600, scale = Math.min(1, maxW / img.width);
        var w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        var g = cv.getContext('2d');
        g.fillStyle = '#02101f';
        g.fillRect(0, 0, w, h);
        g.drawImage(img, 0, 0, w, h);
        var url = '';
        try { url = cv.toDataURL('image/jpeg', .82); } catch (e) { url = String(fr.result || ''); }
        if (!url) { toast('Could not read that image.', 'warn'); return; }
        if (url.length > 1800000) { toast('That image is too large - choose a smaller one.', 'warn'); return; }
        wallState.image = url;
        applyWallpaper();
        if (ov) {
          var name = ov.querySelector('#od-wall-name');
          if (name) name.textContent = 'Custom image (' + w + 'x' + h + ')';
        }
        toast('Wallpaper updated.', 'success');
      };
      img.onerror = function () { toast('Could not read that image.', 'warn'); };
      img.src = String(fr.result || '');
    };
    fr.onerror = function () { toast('Could not read that file.', 'warn'); };
    fr.readAsDataURL(file);
  }
  function showWallpaperDialog() {
    var ov = ensureDialog();
    if (!ov) return;
    var prev = { fit: wallState.fit, hidden: wallState.hidden, transparency: wallState.transparency, image: wallState.image || '' };
    ov.innerHTML =
      '<div class="od-desk-dialog-box od-desk-wall-dlg" role="dialog" aria-modal="true" aria-label="Wallpaper">' +
        '<div class="od-desk-dialog-bar">' +
          '<span class="od-desk-win-ic" style="--c:#38bdf8">' + svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-5 4 4 3-3 6 6"/>') + '</span>' +
          '<span class="od-desk-dialog-title">Wallpaper</span>' +
          '<button type="button" class="od-desk-dialog-x" data-dlg-x aria-label="Close">✕</button>' +
        '</div>' +
        '<div class="od-desk-dialog-body">' +
          '<div class="od-desk-wall-img">' +
            '<span class="od-desk-wall-thumb" aria-hidden="true"></span>' +
            '<span class="od-desk-wall-imgtxt"><strong id="od-wall-name">' + (wallState.image ? 'Custom image' : 'Hugin artwork') + '</strong><small>Any image, scaled to 1600 px</small></span>' +
            '<span class="od-desk-wall-imgbtns">' +
              '<button type="button" data-wall-pick>Choose image...</button>' +
              '<button type="button" data-wall-default>Default</button>' +
            '</span>' +
            '<input type="file" id="od-wall-file" accept="image/*" hidden>' +
          '</div>' +
          '<p class="od-desk-wall-h">How should the wallpaper adapt to the screen?</p>' +
          WALL_FITS.map(function (f) {
            return '<label class="od-desk-wall-opt"><input type="radio" name="od-wall-fit" value="' + f[0] + '"' + (wallState.fit === f[0] ? ' checked' : '') + '><span>' + esc(f[1]) + '</span></label>';
          }).join('') +
          '<div class="od-desk-wall-op">' +
            '<label for="od-wall-trans">Transparency</label>' +
            '<input type="range" id="od-wall-trans" min="0" max="100" step="5" value="' + wallState.transparency + '" aria-label="Wallpaper transparency">' +
            '<span id="od-wall-trans-val">' + wallState.transparency + '%</span>' +
          '</div>' +
          '<label class="od-desk-wall-opt od-desk-wall-hide"><input type="checkbox" id="od-wall-hidden"' + (wallState.hidden ? ' checked' : '') + '><span>Hide the wallpaper (plain dark background)</span></label>' +
        '</div>' +
        '<div class="od-desk-dialog-btns">' +
          '<button type="button" class="od-desk-dialog-btn od-desk-wall-reset" data-wall-reset>Reset</button>' +
          '<button type="button" class="od-desk-dialog-btn" data-dlg-cancel>Cancel</button>' +
          '<button type="button" class="od-desk-dialog-btn primary" data-dlg-ok>OK</button>' +
        '</div>' +
      '</div>';
    ov.hidden = false;
    function syncInputs() {
      ov.querySelectorAll('input[name="od-wall-fit"]').forEach(function (r) { r.checked = r.value === wallState.fit; });
      var h = ov.querySelector('#od-wall-hidden');
      if (h) h.checked = !!wallState.hidden;
      var t = ov.querySelector('#od-wall-trans');
      if (t) t.value = String(wallState.transparency);
      var tv = ov.querySelector('#od-wall-trans-val');
      if (tv) tv.textContent = wallState.transparency + '%';
    }
    ov.querySelectorAll('input[name="od-wall-fit"]').forEach(function (r) {
      r.addEventListener('change', function () { if (r.checked) setWallpaper(r.value); });
    });
    var trans = ov.querySelector('#od-wall-trans');
    if (trans) trans.addEventListener('input', function () {
      setWallpaper(null, null, Number(trans.value));
      var tv = ov.querySelector('#od-wall-trans-val');
      if (tv) tv.textContent = Math.round(Number(trans.value)) + '%';
    });
    var hide = ov.querySelector('#od-wall-hidden');
    if (hide) hide.addEventListener('change', function () { setWallpaper(null, hide.checked); });
    var pickBtn = ov.querySelector('[data-wall-pick]');
    var fileIn = ov.querySelector('#od-wall-file');
    if (pickBtn && fileIn) pickBtn.addEventListener('click', function () { fileIn.click(); });
    if (fileIn) fileIn.addEventListener('change', function () {
      if (fileIn.files && fileIn.files[0]) readWallpaperFile(fileIn.files[0], ov);
    });
    var defBtn = ov.querySelector('[data-wall-default]');
    if (defBtn) defBtn.addEventListener('click', function () {
      wallState.image = '';
      applyWallpaper();
      var name = ov.querySelector('#od-wall-name');
      if (name) name.textContent = 'Hugin artwork';
    });
    ov.querySelector('[data-wall-reset]').addEventListener('click', function () {
      setWallpaper('contain', false, 50);
      wallState.image = '';
      applyWallpaper();
      syncInputs();
      var name = ov.querySelector('#od-wall-name');
      if (name) name.textContent = 'Hugin artwork';
    });
    function done(save) {
      if (save) saveWallpaper();
      else {
        setWallpaper(prev.fit, prev.hidden, prev.transparency);
        wallState.image = prev.image;
        applyWallpaper();
      }
      ov.hidden = true;
      ov.innerHTML = '';
    }
    ov.querySelector('[data-dlg-ok]').addEventListener('click', function () { done(true); });
    ov.querySelector('[data-dlg-cancel]').addEventListener('click', function () { done(false); });
    ov.querySelector('[data-dlg-x]').addEventListener('click', function () { done(false); });
  }
  /* ---------- movable Recycle Bin (v9.669) ---------- */
  function loadBinPos() {
    binPos = null;
    try {
      var o = JSON.parse(localStorage.getItem(BIN_KEY) || 'null');
      if (o && isFinite(Number(o.x)) && isFinite(Number(o.y))) {
        binPos = { x: Math.min(.94, Math.max(0, Number(o.x))), y: Math.min(.92, Math.max(0, Number(o.y))) };
      }
    } catch (e) {}
  }
  function saveBinPos() {
    if (!binPos) return;
    try { localStorage.setItem(BIN_KEY, JSON.stringify(binPos)); } catch (e) {}
  }
  function applyBinPos() {
    if (!binEl) return;
    if (!binPos) { binEl.style.left = ''; binEl.style.top = ''; return; }
    binEl.style.left = (binPos.x * 100).toFixed(2) + '%';
    binEl.style.top = (binPos.y * 100).toFixed(2) + '%';
  }
  function bindBinDrag() {
    if (!binEl) return;
    binEl.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      var wallRect = wallEl.getBoundingClientRect();
      var r = binEl.getBoundingClientRect();
      var ox = ev.clientX - r.left, oy = ev.clientY - r.top;
      var sx = ev.clientX, sy = ev.clientY, moved = false;
      try { binEl.setPointerCapture(ev.pointerId); } catch (err) {}
      function move(e2) {
        if (!moved && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) < 5) return;
        moved = true;
        binEl.classList.add('dragging');
        var x = Math.min(wallRect.width - r.width - 4, Math.max(0, e2.clientX - wallRect.left - ox));
        var y = Math.min(wallRect.height - r.height - 4, Math.max(0, e2.clientY - wallRect.top - oy));
        binPos = { x: x / wallRect.width, y: y / wallRect.height };
        applyBinPos();
      }
      function cleanup() {
        binEl.classList.remove('dragging');
        binEl.removeEventListener('pointermove', move);
        binEl.removeEventListener('pointerup', up);
        binEl.removeEventListener('pointercancel', cancel);
      }
      function cancel() { cleanup(); }
      function up() {
        var did = moved;
        cleanup();
        if (did) saveBinPos();
      }
      binEl.addEventListener('pointermove', move);
      binEl.addEventListener('pointerup', up);
      binEl.addEventListener('pointercancel', cancel);
    });
  }
  /* ---------- recent apps, window layouts and widget picker (v9.672) ---------- */
  function loadRecent() {
    recentApps = [];
    try {
      var arr = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      if (Array.isArray(arr)) recentApps = arr.filter(function (t) { return typeof t === 'string'; }).slice(0, 5);
    } catch (e) {}
  }
  function saveRecent() {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentApps)); } catch (e) {}
  }
  function pushRecent(tab) {
    if (!tab) return;
    recentApps = [tab].concat(recentApps.filter(function (t) { return t !== tab; })).slice(0, 5);
    saveRecent();
  }
  function arrangeWins(mode) {
    var wins = winStack.filter(function (w) { return !w.hidden && w.isConnected; });
    if (!wins.length) { toast('No windows open.', 'warn'); return; }
    var a = workArea();
    wins.forEach(function (w, i) {
      w.classList.remove('od-snapped', 'od-snap-left', 'od-snap-right', 'od-snap-max', 'max');
      w._odPrev = null;
      w.hidden = false;
      if (mode === 'cascade') {
        var off = (i % 8) * 30;
        w.style.left = Math.round(a.left + 16 + off) + 'px';
        w.style.top = Math.round(a.top + 12 + off) + 'px';
        w.style.width = Math.round(Math.min(760, a.w - 40)) + 'px';
        w.style.height = Math.round(Math.min(500, a.h - 40)) + 'px';
      } else {
        var n = wins.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), gap = 6;
        var cw = Math.floor((a.w - gap * (cols - 1)) / cols);
        var chh = Math.floor((a.h - gap * (rows - 1)) / rows);
        var c = i % cols, r = Math.floor(i / cols);
        w.style.left = Math.round(a.left + c * (cw + gap)) + 'px';
        w.style.top = Math.round(a.top + r * (chh + gap)) + 'px';
        w.style.width = cw + 'px';
        w.style.height = chh + 'px';
      }
      updateWinChrome(w);
    });
    focusWin(wins[wins.length - 1]);
    renderTasks();
    refreshWidgets();
    scheduleSave();
    toast(mode === 'cascade' ? 'Windows cascaded.' : 'Windows tiled.', 'success');
  }
  function applyWidgets() {
    if (!widgetsEl) return;
    var w = dockState.widgetsShow || {};
    [['clock', '.od-widget-clock'], ['cases', '.od-widget-cases'], ['wins', '.od-widget-wins']].forEach(function (p) {
      var el = widgetsEl.querySelector(p[1]);
      if (el) el.hidden = w[p[0]] === false;
    });
  }
  function showWidgetsDialog() {
    var ov = ensureDialog();
    if (!ov) return;
    var prev = JSON.parse(JSON.stringify(dockState.widgetsShow || {}));
    var labels = [['clock', 'Time and date'], ['cases', 'Cases'], ['wins', 'Open windows']];
    ov.innerHTML =
      '<div class="od-desk-dialog-box od-desk-dock-dlg" role="dialog" aria-modal="true" aria-label="Desktop widgets">' +
        '<div class="od-desk-dialog-bar">' +
          '<span class="od-desk-win-ic" style="--c:#38bdf8">' + svg('<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>') + '</span>' +
          '<span class="od-desk-dialog-title">Desktop widgets</span>' +
          '<button type="button" class="od-desk-dialog-x" data-dlg-x aria-label="Close">✕</button>' +
        '</div>' +
        '<div class="od-desk-dialog-body">' +
          labels.map(function (l) {
            return '<label class="od-desk-wall-opt"><input type="checkbox" data-widget-show="' + l[0] + '"' + (dockState.widgetsShow[l[0]] !== false ? ' checked' : '') + '><span>' + esc(l[1]) + '</span></label>';
          }).join('') +
        '</div>' +
        '<div class="od-desk-dialog-btns">' +
          '<button type="button" class="od-desk-dialog-btn od-desk-wall-reset" data-widget-reset>Reset</button>' +
          '<button type="button" class="od-desk-dialog-btn" data-dlg-cancel>Cancel</button>' +
          '<button type="button" class="od-desk-dialog-btn primary" data-dlg-ok>OK</button>' +
        '</div>' +
      '</div>';
    ov.hidden = false;
    function sync() {
      ov.querySelectorAll('[data-widget-show]').forEach(function (c) {
        c.checked = dockState.widgetsShow[c.getAttribute('data-widget-show')] !== false;
      });
    }
    ov.querySelectorAll('[data-widget-show]').forEach(function (c) {
      c.addEventListener('change', function () {
        dockState.widgetsShow[c.getAttribute('data-widget-show')] = c.checked;
        applyWidgets();
      });
    });
    ov.querySelector('[data-widget-reset]').addEventListener('click', function () {
      dockState.widgetsShow = { clock: true, cases: true, wins: true };
      applyWidgets();
      sync();
    });
    function done(save) {
      if (save) saveDock();
      else { dockState.widgetsShow = prev; applyWidgets(); }
      ov.hidden = true;
      ov.innerHTML = '';
    }
    ov.querySelector('[data-dlg-ok]').addEventListener('click', function () { done(true); });
    ov.querySelector('[data-dlg-cancel]').addEventListener('click', function () { done(false); });
    ov.querySelector('[data-dlg-x]').addEventListener('click', function () { done(false); });
  }
  function osCommands() {
    return [
      { id: 'lock', label: 'Lock screen', run: lockDesktop },
      { id: 'reload', label: 'Reload Hugin', run: function () { location.reload(); } },
      { id: 'exit', label: 'Exit desktop', run: close },
      { id: 'showdesk', label: 'Show desktop', run: toggleShowDesktop },
      { id: 'switch', label: 'Switch windows', run: function () { openSwitcher(false); } },
      { id: 'cascade', label: 'Cascade windows', run: function () { arrangeWins('cascade'); } },
      { id: 'tile', label: 'Tile windows', run: function () { arrangeWins('side'); } },
      { id: 'widgets', label: 'Desktop widgets', run: function () { showWidgetsDialog(); } },
      { id: 'explorer', label: 'Computer (Explorer)', run: function () { openExplorer(); } },
      { id: 'wallpaper', label: 'Personalize wallpaper', run: function () { showWallpaperDialog(); } },
      { id: 'personalize', label: 'Personalize accent and comfort', run: function () { showPersonalizeDialog(); } },
      { id: 'dock', label: 'Dock appearance', run: function () { showDockAppearanceDialog(); } }
    ];
  }
  /* ---------- accent colour and comfort settings (v9.673) ---------- */
  function loadLook() {
    lookState = { accent: '#38bdf8', contrast: false, motion: false };
    try {
      var o = JSON.parse(localStorage.getItem(LOOK_KEY) || 'null');
      if (o && typeof o === 'object') {
        if (/^#[0-9a-f]{6}$/i.test(String(o.accent || ''))) lookState.accent = String(o.accent);
        lookState.contrast = !!o.contrast;
        lookState.motion = !!o.motion;
      }
    } catch (e) {}
  }
  function saveLook() {
    try { localStorage.setItem(LOOK_KEY, JSON.stringify(lookState)); } catch (e) {}
  }
  function applyLook() {
    if (!root) return;
    root.style.setProperty('--od-accent', lookState.accent);
    root.classList.toggle('od-contrast', !!lookState.contrast);
    root.classList.toggle('od-motion-off', !!lookState.motion);
  }
  function themeBuiltins() {
    return [
      { name: 'Midnight', accent: '#38bdf8', contrast: false, motion: false, wall: { fit: 'contain', hidden: false, transparency: 50, image: '' }, dock: { size: 52, magnify: true } },
      { name: 'Aurora', accent: '#a78bfa', contrast: false, motion: false, wall: { fit: 'cover', hidden: false, transparency: 35, image: '' }, dock: { size: 58, magnify: true } },
      { name: 'Frost', accent: '#67e8f9', contrast: false, motion: false, wall: { fit: 'contain', hidden: false, transparency: 20, image: '' }, dock: { size: 48, magnify: false } },
      { name: 'Ember', accent: '#fb7185', contrast: true, motion: false, wall: { fit: 'cover', hidden: false, transparency: 45, image: '' }, dock: { size: 52, magnify: true } }
    ];
  }
  function loadThemes() {
    customThemes = [];
    try {
      var arr = JSON.parse(localStorage.getItem(THEMES_KEY) || '[]');
      if (Array.isArray(arr)) {
        customThemes = arr.filter(function (t) { return t && typeof t.name === 'string'; }).slice(0, 20);
      }
    } catch (e) {}
  }
  function saveThemes() {
    try { localStorage.setItem(THEMES_KEY, JSON.stringify(customThemes)); } catch (e) {}
  }
  function captureTheme(name) {
    return {
      name: String(name || '').slice(0, 24),
      accent: lookState.accent,
      contrast: !!lookState.contrast,
      motion: !!lookState.motion,
      wall: { fit: wallState.fit, hidden: !!wallState.hidden, transparency: wallState.transparency, image: wallState.image || '' },
      dock: { size: dockState.size, magnify: !!dockState.magnify }
    };
  }
  function applyTheme(t) {
    if (!t) return;
    if (/^#[0-9a-f]{6}$/i.test(String(t.accent || ''))) lookState.accent = t.accent;
    lookState.contrast = !!t.contrast;
    lookState.motion = !!t.motion;
    if (t.wall) {
      if (WALL_FITS.some(function (f) { return f[0] === t.wall.fit; })) wallState.fit = t.wall.fit;
      wallState.hidden = !!t.wall.hidden;
      if (isFinite(Number(t.wall.transparency))) wallState.transparency = Math.min(100, Math.max(0, Math.round(Number(t.wall.transparency))));
      wallState.image = typeof t.wall.image === 'string' && /^data:image\//.test(t.wall.image) ? t.wall.image : '';
    }
    if (t.dock) {
      if (isFinite(Number(t.dock.size))) dockState.size = Math.min(72, Math.max(40, Math.round(Number(t.dock.size))));
      dockState.magnify = t.dock.magnify !== false;
    }
    applyLook();
    applyWallpaper();
    applyDockSide();
  }
  function showPersonalizeDialog() {
    var ov = ensureDialog();
    if (!ov) return;
    var prev = {
      look: JSON.parse(JSON.stringify(lookState)),
      wall: JSON.parse(JSON.stringify(wallState)),
      dock: { size: dockState.size, magnify: dockState.magnify }
    };
    var themeSel = null;
    var accents = ['#38bdf8', '#22d3ee', '#a78bfa', '#4ade80', '#fbbf24', '#fb7185'];
    ov.innerHTML =
      '<div class="od-desk-dialog-box od-desk-dock-dlg" role="dialog" aria-modal="true" aria-label="Personalize">' +
        '<div class="od-desk-dialog-bar">' +
          '<span class="od-desk-win-ic" style="--c:var(--od-accent, #38bdf8)">' + svg('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>') + '</span>' +
          '<span class="od-desk-dialog-title">Personalize</span>' +
          '<button type="button" class="od-desk-dialog-x" data-dlg-x aria-label="Close">✕</button>' +
        '</div>' +
        '<div class="od-desk-dialog-body">' +
          '<div class="od-desk-wall-op">' +
            '<label for="od-accent">Accent colour</label>' +
            '<input type="color" id="od-accent" value="' + esc(lookState.accent) + '" aria-label="Accent colour">' +
            '<span class="od-desk-swatches">' + accents.map(function (c) {
              return '<button type="button" class="od-desk-swatch" data-accent="' + c + '" style="--c:' + c + '" aria-label="Accent ' + c + '"></button>';
            }).join('') + '</span>' +
          '</div>' +
          '<label class="od-desk-wall-opt"><input type="checkbox" id="od-contrast"' + (lookState.contrast ? ' checked' : '') + '><span>High contrast (less transparency, stronger borders)</span></label>' +
          '<label class="od-desk-wall-opt"><input type="checkbox" id="od-motion-off"' + (lookState.motion ? ' checked' : '') + '><span>Reduce motion (no transitions or animations)</span></label>' +
          '<div class="od-desk-wall-op"><label>Themes</label><div class="od-desk-theme-chips" id="od-theme-chips"></div></div>' +
          '<div class="od-desk-wall-op">' +
            '<input type="text" id="od-theme-name" maxlength="24" placeholder="Theme name" aria-label="Theme name">' +
            '<button type="button" data-theme-save>Save</button>' +
            '<button type="button" data-theme-del>Delete</button>' +
          '</div>' +
        '</div>' +
        '<div class="od-desk-dialog-btns">' +
          '<button type="button" class="od-desk-dialog-btn od-desk-wall-reset" data-look-reset>Reset</button>' +
          '<button type="button" class="od-desk-dialog-btn" data-dlg-cancel>Cancel</button>' +
          '<button type="button" class="od-desk-dialog-btn primary" data-dlg-ok>OK</button>' +
        '</div>' +
      '</div>';
    ov.hidden = false;
    function sync() {
      var a = ov.querySelector('#od-accent');
      if (a) a.value = lookState.accent;
      var c = ov.querySelector('#od-contrast');
      if (c) c.checked = !!lookState.contrast;
      var m = ov.querySelector('#od-motion-off');
      if (m) m.checked = !!lookState.motion;
    }
    var accent = ov.querySelector('#od-accent');
    if (accent) accent.addEventListener('input', function () { lookState.accent = accent.value; applyLook(); });
    ov.querySelectorAll('[data-accent]').forEach(function (b) {
      b.addEventListener('click', function () {
        lookState.accent = b.getAttribute('data-accent');
        applyLook();
        sync();
      });
    });
    var contrast = ov.querySelector('#od-contrast');
    if (contrast) contrast.addEventListener('change', function () { lookState.contrast = contrast.checked; applyLook(); });
    var motion = ov.querySelector('#od-motion-off');
    if (motion) motion.addEventListener('change', function () { lookState.motion = motion.checked; applyLook(); });
    ov.querySelector('[data-look-reset]').addEventListener('click', function () {
      lookState = { accent: '#38bdf8', contrast: false, motion: false };
      applyLook();
      sync();
    });
    function renderThemes() {
      var box = ov.querySelector('#od-theme-chips');
      if (!box) return;
      box.innerHTML = themeBuiltins().concat(customThemes).map(function (t) {
        var custom = customThemes.indexOf(t) >= 0;
        return '<button type="button" class="od-desk-theme-chip' + (themeSel && themeSel.name === t.name ? ' on' : '') +
          '" data-theme="' + esc(t.name) + '" data-custom="' + (custom ? '1' : '0') + '" style="--c:' + esc(t.accent || '#38bdf8') + '">' + esc(t.name) + '</button>';
      }).join('');
      box.querySelectorAll('[data-theme]').forEach(function (b) {
        b.addEventListener('click', function () {
          var name = b.getAttribute('data-theme');
          var custom = b.getAttribute('data-custom') === '1';
          var t = (custom ? customThemes : themeBuiltins()).filter(function (x) { return x.name === name; })[0];
          if (!t) return;
          themeSel = { name: name, custom: custom };
          applyTheme(t);
          sync();
          renderThemes();
          var nm = ov.querySelector('#od-theme-name');
          if (nm) nm.value = name;
        });
      });
    }
    renderThemes();
    var saveTheme = ov.querySelector('[data-theme-save]');
    if (saveTheme) saveTheme.addEventListener('click', function () {
      var nm = ov.querySelector('#od-theme-name');
      var name = nm ? nm.value.replace(/\s+/g, ' ').trim().slice(0, 24) : '';
      if (!name) { toast('Give the theme a name first.', 'warn'); return; }
      customThemes = customThemes.filter(function (x) { return x.name !== name; });
      customThemes.push(captureTheme(name));
      saveThemes();
      themeSel = { name: name, custom: true };
      renderThemes();
      toast('Theme "' + name + '" saved.', 'success');
    });
    var delTheme = ov.querySelector('[data-theme-del]');
    if (delTheme) delTheme.addEventListener('click', function () {
      if (!themeSel || !themeSel.custom) { toast('Select one of your saved themes first.', 'warn'); return; }
      customThemes = customThemes.filter(function (x) { return x.name !== themeSel.name; });
      saveThemes();
      themeSel = null;
      renderThemes();
    });
    function done(save) {
      if (save) { saveLook(); saveWallpaper(); saveDock(); }
      else {
        lookState = prev.look;
        wallState = prev.wall;
        dockState.size = prev.dock.size;
        dockState.magnify = prev.dock.magnify;
        applyLook();
        applyWallpaper();
        applyDockSide();
      }
      ov.hidden = true;
      ov.innerHTML = '';
    }
    ov.querySelector('[data-dlg-ok]').addEventListener('click', function () { done(true); });
    ov.querySelector('[data-dlg-cancel]').addEventListener('click', function () { done(false); });
    ov.querySelector('[data-dlg-x]').addEventListener('click', function () { done(false); });
  }
  /* ---------- virtual desktops (v9.676) ---------- */
  function loadSpaces() {
    spaces = [{ id: 1 }];
    activeSpace = 1;
    try {
      var o = JSON.parse(localStorage.getItem(SPACES_KEY) || 'null');
      if (o && Array.isArray(o.ids)) {
        var ids = o.ids.filter(function (n) { return isFinite(n); }).slice(0, 6).map(function (n) { return { id: Math.round(Number(n)) }; });
        if (ids.length) spaces = ids;
        if (isFinite(o.active) && spaces.some(function (sp) { return sp.id === Number(o.active); })) activeSpace = Number(o.active);
      }
    } catch (e) {}
    if (!spaces.some(function (sp) { return sp.id === activeSpace; })) activeSpace = spaces[0].id;
  }
  function saveSpaces() {
    try { localStorage.setItem(SPACES_KEY, JSON.stringify({ ids: spaces.map(function (sp) { return sp.id; }), active: activeSpace })); } catch (e) {}
  }
  function winSpace(w) { return (w && w._space) || 1; }
  function renderSpaces() {
    if (!spacesEl) return;
    spacesEl.innerHTML = spaces.map(function (sp) {
      return '<button type="button" class="od-desk-space' + (sp.id === activeSpace ? ' on' : '') +
        '" data-space="' + sp.id + '" aria-label="Desktop ' + sp.id + '"' + (sp.id === activeSpace ? ' aria-current="true"' : '') + '>' + sp.id + '</button>';
    }).join('') + '<button type="button" class="od-desk-space od-desk-space-add" data-space-add aria-label="Add desktop">+</button>';
    spacesEl.querySelectorAll('[data-space]').forEach(function (b) {
      b.addEventListener('click', function () { setSpace(Number(b.getAttribute('data-space'))); });
      b.addEventListener('contextmenu', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var id = Number(b.getAttribute('data-space'));
        showCtx(ev.clientX, ev.clientY, [
          { label: 'Switch to desktop ' + id, run: function () { setSpace(id); } },
          { label: 'Move active window here', run: function () { var t = winStack[winStack.length - 1]; if (t) moveWinToSpace(t, id); } },
          { sep: true },
          { label: 'Remove desktop ' + id, danger: true, disabled: spaces.length < 2, run: function () { removeSpace(id); } }
        ]);
      });
    });
    var add = spacesEl.querySelector('[data-space-add]');
    if (add) add.addEventListener('click', function () { addSpace(); });
  }
  function applySpace() {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.od-desk-win'), function (w) {
      w.classList.toggle('od-space-hidden', winSpace(w) !== activeSpace);
    });
    renderSpaces();
    renderTasks();
    refreshWidgets();
    updateDockState();
    saveSpaces();
  }
  function setSpace(id) {
    if (!spaces.some(function (sp) { return sp.id === id; })) return;
    activeSpace = id;
    applySpace();
    var top = null;
    for (var i = winStack.length - 1; i >= 0; i--) {
      var w = winStack[i];
      if (!w.classList.contains('od-space-hidden') && !w.hidden) { top = w; break; }
    }
    winStack.forEach(function (w) { w.classList.toggle('on', w === top); });
    if (top) focusWin(top);
  }
  function addSpace() {
    if (spaces.length >= 6) { toast('Six desktops is the maximum.', 'warn'); return; }
    var id = 1;
    spaces.forEach(function (sp) { if (sp.id >= id) id = sp.id + 1; });
    spaces.push({ id: id });
    setSpace(id);
    toast('Desktop ' + id + ' added.', 'success');
  }
  function removeSpace(id) {
    if (spaces.length < 2) return;
    var idx = -1;
    spaces.forEach(function (sp, i) { if (sp.id === id) idx = i; });
    if (idx < 0) return;
    spaces.splice(idx, 1);
    var fallback = spaces[0].id;
    Array.prototype.forEach.call(root.querySelectorAll('.od-desk-win'), function (w) {
      if (winSpace(w) === id) w._space = fallback;
    });
    if (activeSpace === id) activeSpace = fallback;
    applySpace();
    toast('Desktop ' + id + ' removed.', 'success');
  }
  function moveWinToSpace(w, id) {
    if (!w || !spaces.some(function (sp) { return sp.id === id; })) return;
    w._space = id;
    applySpace();
    toast('Window moved to desktop ' + id + '.', 'success');
  }
  /* ---------- Explorer window (v9.676) ---------- */
  function openExplorer() {
    ensure();
    var id = 'od-win-explorer';
    var win = document.getElementById(id);
    if (win) {
      if (win.classList.contains('od-space-hidden')) { activeSpace = winSpace(win); applySpace(); }
      win.hidden = false;
      focusWin(win);
      refreshExplorer();
      return;
    }
    win = document.createElement('div');
    win.className = 'od-desk-win od-desk-win-explorer';
    win.id = id;
    win._space = activeSpace;
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', 'Computer');
    var off = (winSeq++) % 6;
    win.style.left = Math.round(120 + off * 30) + 'px';
    win.style.top = Math.round(80 + off * 26) + 'px';
    win.style.width = '640px';
    win.style.height = '430px';
    win.innerHTML =
      '<div class="od-desk-win-bar">' +
        '<span class="od-desk-win-ic" style="--c:#38bdf8">' + svg('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>') + '</span>' +
        '<span class="od-desk-win-title">Computer</span>' +
        '<span class="od-desk-win-btns">' +
          '<button type="button" data-win-min aria-label="Minimize">–</button>' +
          '<button type="button" data-win-max aria-label="Maximize">□</button>' +
          '<button type="button" data-win-close aria-label="Close">✕</button>' +
        '</span>' +
      '</div>' +
      '<div class="od-desk-win-body od-explorer-body">' +
        '<div class="od-explorer-bar">' +
          '<span class="od-explorer-addr">' + svg(FOLDER_PATH) + ' Desktop</span>' +
          '<input type="search" id="od-explorer-search" placeholder="Search the desktop" aria-label="Search the desktop">' +
          '<select id="od-explorer-sort" aria-label="Sort by"><option value="name">Name</option><option value="type">Type</option></select>' +
        '</div>' +
        '<div class="od-explorer-list" id="od-explorer-list"></div>' +
        '<div class="od-explorer-recent" id="od-explorer-recent"></div>' +
      '</div>';
    root.appendChild(win);
    win.querySelector('[data-win-close]').addEventListener('click', function () { closeWin(win); });
    win.querySelector('[data-win-min]').addEventListener('click', function () { minimizeWin(win); });
    win.querySelector('[data-win-max]').addEventListener('click', function () { toggleMax(win); });
    win.addEventListener('pointerdown', function () { focusWin(win); });
    makeDrag(win, win.querySelector('.od-desk-win-bar'));
    makeResizable(win);
    win.querySelector('#od-explorer-search').addEventListener('input', refreshExplorer);
    win.querySelector('#od-explorer-sort').addEventListener('change', refreshExplorer);
    focusWin(win);
    refreshExplorer();
  }
  function refreshExplorer() {
    var win = document.getElementById('od-win-explorer');
    if (!win) return;
    var list = win.querySelector('#od-explorer-list');
    if (!list) return;
    var q = ((win.querySelector('#od-explorer-search') || {}).value || '').trim().toLowerCase();
    var sort = ((win.querySelector('#od-explorer-sort') || {}).value) || 'name';
    var items = [];
    folders.filter(function (f) { return !folderParentOf(f.id); }).forEach(function (f) {
      items.push({ type: 'Category', name: f.name, sub: f.items.length + ' item' + (f.items.length === 1 ? '' : 's'), color: '#fbbf24', glyph: svg(FOLDER_PATH), run: function () { openFolderById(f.id); } });
    });
    shortcuts.forEach(function (sc) {
      var owner = tabItems().filter(function (it) { return it.tab === sc.tab; })[0];
      items.push({ type: 'Shortcut', name: shortcutName(sc), sub: owner ? owner.label : sc.tab, color: sc.color || '#22d3ee', glyph: svg(blockIcon(sc.label)), run: function () { openShortcut(sc); } });
    });
    items.push({ type: 'System', name: 'Recycle Bin', sub: 'restore removed shortcuts', color: '#93c5fd', glyph: svg('<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'), run: function () { toast(binSummary(), 'success'); } });
    if (sort === 'type') items.sort(function (a, b) { return a.type.localeCompare(b.type) || a.name.localeCompare(b.name); });
    else items.sort(function (a, b) { return a.name.localeCompare(b.name, 'en'); });
    if (q) items = items.filter(function (it) { return (it.name + ' ' + it.sub + ' ' + it.type).toLowerCase().indexOf(q) >= 0; });
    list.innerHTML = items.length ? items.map(function (it, i) {
      return '<button type="button" class="od-explorer-item" data-exp="' + i + '" style="--c:' + esc(it.color) + '">' +
        '<span class="od-explorer-ic">' + it.glyph + '</span>' +
        '<span class="od-explorer-txt"><strong>' + esc(it.name) + '</strong><small>' + esc(it.type) + (it.sub ? ' \u00b7 ' + esc(it.sub) : '') + '</small></span></button>';
    }).join('') : '<p class="od-desk-win-empty">Nothing on the desktop matches.</p>';
    list.querySelectorAll('[data-exp]').forEach(function (b) {
      b.addEventListener('click', function () { var it = items[Number(b.getAttribute('data-exp'))]; if (it && it.run) it.run(); });
    });
    var recent = win.querySelector('#od-explorer-recent');
    if (recent) {
      var apps = tabItems().filter(function (it) { return recentApps.indexOf(it.tab) >= 0; });
      apps.sort(function (a, b) { return recentApps.indexOf(a.tab) - recentApps.indexOf(b.tab); });
      recent.innerHTML = apps.length ? '<div class="od-desk-start-h">Recent apps</div><div class="od-explorer-recent-row">' + apps.map(function (it) {
        return '<button type="button" class="od-explorer-recent-btn" data-exp-tab="' + esc(it.tab) + '">' +
          '<span class="od-desk-start-ic" style="--c:' + esc(it.icon.c) + '">' + svg(it.icon.p) + '</span>' + esc(it.label) + '</button>';
      }).join('') + '</div>' : '';
      recent.querySelectorAll('[data-exp-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          var it = tabItems().filter(function (x) { return x.tab === b.getAttribute('data-exp-tab'); })[0];
          if (it) openWindow(it);
        });
      });
    }
  }
  /* ---------- dock hover preview (v9.677) ---------- */
  function positionPeek() {
    if (!peekEl || peekEl.hidden || !peekIcon) return;
    placePopover(peekEl, dockAnchor(peekIcon), popoverPref(), 'start');
  }
  function hidePeek() {
    clearTimeout(peekTimer);
    clearTimeout(peekHideTimer);
    peekIcon = null;
    if (peekEl) { peekEl.hidden = true; peekEl.innerHTML = ''; }
    document.body.classList.remove('od-peek-open');
  }
  function schedulePeekHide() {
    clearTimeout(peekTimer);
    clearTimeout(peekHideTimer);
    peekHideTimer = setTimeout(hidePeek, 240);
  }
  function showPeek(icon) {
    if (!peekEl || !icon || !icon.isConnected || dockEl.classList.contains('dragging')) return;
    var tab = icon.getAttribute('data-tab');
    var item = tabItems().filter(function (it) { return it.tab === tab; })[0];
    if (!item) return;
    peekIcon = icon;
    var win = document.getElementById('od-win-' + tab);
    var blocks = blocksOf(document.getElementById(tab));
    var openBlocks = [];
    if (root) Array.prototype.forEach.call(root.querySelectorAll('.od-desk-win-block'), function (w) {
      var m = movedCards.filter(function (x) { return x.win === w; })[0];
      if (m && m.tab === tab) openBlocks.push({ win: w, label: m.label });
    });
    var tiles = openBlocks.map(function (o) {
      return '<button type="button" class="od-desk-peek-tile" data-peek-win="' + esc(o.win.id) + '" style="--c:' + esc(blockColor(tab, 0)) + '">' +
        '<span class="od-desk-peek-ic">' + svg(blockIcon(o.label)) + '</span><span>' + esc(o.label) + '</span></button>';
    }).join('') + blocks.slice(0, 8).map(function (b, i) {
      return '<button type="button" class="od-desk-peek-tile" data-peek-block="' + i + '" style="--c:' + esc(blockColor(tab, i)) + '">' +
        '<span class="od-desk-peek-ic">' + svg(blockIcon(b.label)) + '</span><span>' + esc(b.label) + '</span></button>';
    }).join('');
    var running = !!win || openBlocks.length > 0;
    peekEl.innerHTML =
      '<div class="od-desk-peek-head">' +
        '<span class="od-desk-peek-appic" style="--c:' + esc(item.icon.c) + '">' + svg(item.icon.p) + '</span>' +
        '<strong>' + esc(item.label) + '</strong>' +
        '<span class="od-desk-peek-state">' + (win ? (win.hidden ? 'Minimized' : 'Open') : running ? 'Running' : 'Not running') + '</span>' +
      '</div>' +
      '<div class="od-desk-peek-body">' + (tiles || '<p class="od-desk-peek-empty">No blocks in this app.</p>') + '</div>' +
      '<div class="od-desk-peek-foot">' + (running ? 'Click an entry to jump to it' : 'Click the icon to open the app') + '</div>';
    peekEl.hidden = false;
    document.body.classList.add('od-peek-open');
    positionPeek();
    peekEl.querySelectorAll('[data-peek-block]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = Number(b.getAttribute('data-peek-block'));
        var blk = blocksOf(document.getElementById(tab))[idx];
        hidePeek();
        if (blk) openBlock(blk.el, tab, blk.label, blockColor(tab, idx));
      });
    });
    peekEl.querySelectorAll('[data-peek-win]').forEach(function (b) {
      b.addEventListener('click', function () {
        var w = document.getElementById(b.getAttribute('data-peek-win'));
        hidePeek();
        if (w) { w.hidden = false; focusWin(w); }
      });
    });
  }
  function schedulePeek(icon) {
    clearTimeout(peekTimer);
    clearTimeout(peekHideTimer);
    peekTimer = setTimeout(function () { showPeek(icon); }, 420);
  }
  function bindPeek() {
    if (!dockIcons) return;
    dockIcons.addEventListener('mouseover', function (e) {
      var b = e.target.closest ? e.target.closest('.od-desk-icon[data-tab]') : null;
      if (!b || b === peekIcon) return;
      schedulePeek(b);
    });
    dockIcons.addEventListener('mouseout', function (e) {
      var b = e.target.closest ? e.target.closest('.od-desk-icon[data-tab]') : null;
      if (!b) return;
      var to = e.relatedTarget;
      if (to && (b.contains(to) || (peekEl && peekEl.contains(to)))) return;
      schedulePeekHide();
    });
    if (peekEl) {
      peekEl.addEventListener('mouseenter', function () { clearTimeout(peekTimer); clearTimeout(peekHideTimer); });
      peekEl.addEventListener('mouseleave', schedulePeekHide);
    }
  }
  function showSpacesDialog() {
    var ov = ensureDialog();
    if (!ov) return;
    function rowsHtml() {
      return spaces.map(function (sp) {
        var wins = root ? Array.prototype.slice.call(root.querySelectorAll('.od-desk-win')).filter(function (w) { return winSpace(w) === sp.id; }) : [];
        return '<div class="od-desk-space-row' + (sp.id === activeSpace ? ' on' : '') + '">' +
          '<span class="od-desk-space-n">' + sp.id + '</span>' +
          '<span class="od-desk-space-info"><strong>Desktop ' + sp.id + (sp.id === activeSpace ? ' (active)' : '') + '</strong>' +
            '<small>' + (wins.length ? wins.map(winLabel).map(esc).join(' \u00b7 ') : 'No windows') + '</small></span>' +
          '<span class="od-desk-space-btns">' +
            '<button type="button" data-go-space="' + sp.id + '"' + (sp.id === activeSpace ? ' disabled' : '') + '>Switch</button>' +
            '<button type="button" data-move-space="' + sp.id + '"' + (winStack.length ? '' : ' disabled') + '>Move window here</button>' +
          '</span></div>';
      }).join('');
    }
    function bind() {
      ov.querySelectorAll('[data-go-space]').forEach(function (b) {
        b.addEventListener('click', function () { setSpace(Number(b.getAttribute('data-go-space'))); render(); });
      });
      ov.querySelectorAll('[data-move-space]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = winStack[winStack.length - 1];
          if (t) moveWinToSpace(t, Number(b.getAttribute('data-move-space')));
          render();
        });
      });
      var add = ov.querySelector('[data-space-add2]');
      if (add) add.addEventListener('click', function () { addSpace(); render(); });
      var ok = ov.querySelector('[data-dlg-ok]');
      if (ok) ok.addEventListener('click', function () { ov.hidden = true; ov.innerHTML = ''; });
      var x = ov.querySelector('[data-dlg-x]');
      if (x) x.addEventListener('click', function () { ov.hidden = true; ov.innerHTML = ''; });
    }
    function render() {
      ov.innerHTML =
        '<div class="od-desk-dialog-box od-desk-spaces-dlg" role="dialog" aria-modal="true" aria-label="Virtual desktops">' +
          '<div class="od-desk-dialog-bar">' +
            '<span class="od-desk-win-ic" style="--c:#38bdf8">' + svg('<rect x="3" y="5" width="8" height="6" rx="1"/><rect x="13" y="5" width="8" height="6" rx="1"/><rect x="3" y="14" width="8" height="6" rx="1"/><rect x="13" y="14" width="8" height="6" rx="1"/>') + '</span>' +
            '<span class="od-desk-dialog-title">Virtual desktops</span>' +
            '<button type="button" class="od-desk-dialog-x" data-dlg-x aria-label="Close">✕</button>' +
          '</div>' +
          '<div class="od-desk-dialog-body od-desk-spaces-body">' + rowsHtml() + '</div>' +
          '<div class="od-desk-dialog-btns">' +
            '<button type="button" class="od-desk-dialog-btn od-desk-wall-reset" data-space-add2>New desktop</button>' +
            '<button type="button" class="od-desk-dialog-btn primary" data-dlg-ok>Done</button>' +
          '</div>' +
        '</div>';
      ov.hidden = false;
      bind();
    }
    render();
  }
  function hideCtx() {
    if (!ctxEl) return;
    ctxEl.hidden = true;
    ctxEl.innerHTML = '';
  }
  function showCtx(x, y, actions) {
    if (!ctxEl) return;
    ctxEl.innerHTML = '';
    actions.forEach(function (a) {
      if (a.sep) {
        var hr = document.createElement('div');
        hr.className = 'od-desk-ctx-sep';
        ctxEl.appendChild(hr);
        return;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = a.label;
      if (a.danger) b.className = 'danger';
      if (a.disabled) { b.disabled = true; b.classList.add('off'); }
      if (a.run && !a.disabled) b.addEventListener('click', function () { hideCtx(); a.run(); });
      ctxEl.appendChild(b);
    });
    ctxEl.hidden = false;
    var rr = root.getBoundingClientRect();
    var w = ctxEl.offsetWidth, h = ctxEl.offsetHeight;
    var left = Math.max(8, Math.min(x - rr.left, rr.width - w - 8));
    var top = Math.max(8, Math.min(y - rr.top, rr.height - h - 8));
    ctxEl.style.left = Math.round(left) + 'px';
    ctxEl.style.top = Math.round(top) + 'px';
  }
  function winSystemMenu(win) {
    if (!win) return;
    var bar = win.querySelector('.od-desk-win-bar');
    var r = (bar || win).getBoundingClientRect();
    focusWin(win);
    showCtx(Math.round(r.left + 24), Math.round(r.bottom + 4), [
      { label: win.hidden ? 'Restore' : 'Minimize', run: function () { if (win.hidden) { win.hidden = false; focusWin(win); } else minimizeWin(win); } },
      { label: win.classList.contains('od-snapped') ? 'Restore down' : 'Maximize', run: function () { win.hidden = false; toggleMax(win); } },
      { sep: true },
      { label: (win._ontop ? 'Always on top  \u2713' : 'Always on top'), run: function () { toggleOntop(win); } },
      { label: 'Opacity 100%' + ((win._opacity || 100) === 100 ? '  \u2713' : ''), run: function () { setWinOpacity(win, 100); } },
      { label: 'Opacity 80%' + (win._opacity === 80 ? '  \u2713' : ''), run: function () { setWinOpacity(win, 80); } },
      { label: 'Opacity 60%' + (win._opacity === 60 ? '  \u2713' : ''), run: function () { setWinOpacity(win, 60); } },
      { sep: true },
      { label: 'Close', danger: true, run: function () { closeWin(win); } }
    ]);
  }
  function showNewFolderMenu(x, y) {
    showCtx(x, y, [
      { label: 'New category/folder', run: function () { createFolderAt(x, y); } },
      { sep: true },
      { label: 'Auto arrange icons', run: function () { deskArrange('auto'); } },
      { label: 'Align icons to grid', run: function () { deskArrange('grid'); } },
      { label: 'Sort icons by name', run: function () { deskArrange('sort'); } },
      { label: 'Select all', run: function () { setSel(deskIconEls().map(selOfEl).filter(Boolean)); } },
      { label: 'Refresh desktop', run: function () { renderShortcuts(); renderFolders(); toast('Desktop refreshed.', 'success'); } },
      { label: 'Personalize wallpaper...', run: function () { showWallpaperDialog(); } },
      { label: 'Personalize...', run: function () { showPersonalizeDialog(); } },
      { sep: true },
      { label: dockState.widgets === false ? 'Show desktop widgets' : 'Hide desktop widgets', run: function () { toggleWidgets(dockState.widgets === false); } },
      { label: 'Desktop widgets...', run: function () { showWidgetsDialog(); } },
      { label: 'Switch windows', run: function () { openSwitcher(false); } },
      { label: 'Cascade windows', run: function () { arrangeWins('cascade'); } },
      { label: 'Tile windows', run: function () { arrangeWins('side'); } },
      { label: 'Forget last window layout', run: function () {
        try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
        toast('The last window layout is forgotten.', 'success');
      } }
    ]);
  }
  function showFolderMenu(id, x, y) {
    var f = folderById(id);
    if (!f) return;
    showCtx(x, y, [
      { label: 'Open category', run: function () { openFolderById(id); } },
      { label: 'Rename category', run: function () { startRenameFolder(id, false); } },
      { label: 'Properties', run: function () {
        showProps('Category properties', '#fbbf24', svg(FOLDER_PATH), [
          ['Name', f.name],
          ['Functions', String(f.items.length)],
          ['Position', Math.round(f.x * 100) + '% / ' + Math.round(f.y * 100) + '%']
        ]);
      } },
      { sep: true },
      { label: 'Delete category', danger: true, run: function () { binFolder(id); } }
    ]);
  }
  function showShortcutMenu(i, x, y) {
    var sc = shortcuts[i];
    if (!sc) return;
    var owner = tabItems().filter(function (it) { return it.tab === sc.tab; })[0];
    showCtx(x, y, [
      { label: 'Open', run: function () { openShortcut(sc); } },
      { label: 'Rename', run: function () { startRenameShortcut(i); } },
      { label: 'Properties', run: function () {
        showProps('Shortcut properties', sc.color, svg(blockIcon(sc.label)), [
          ['Name', shortcutName(sc)],
          ['Function', sc.label],
          ['App', owner ? owner.label : sc.tab],
          ['Colour', sc.color],
          ['Position', Math.round(sc.x * 100) + '% / ' + Math.round(sc.y * 100) + '%']
        ]);
      } },
      { sep: true },
      { label: 'Remove from desktop', danger: true, run: function () { removeShortcut(i); } }
    ]);
  }
  function openFolderById(id) {
    var f = folderById(id);
    if (f) openFolder(f);
  }
  function openFolderItem(f, it) {
    if (it && it.folder) { openFolderById(it.folder); return; }
    var refs = blockRefs();
    var ref = refs.filter(function (r) { return r.tab === it.tab && r.label === it.label; })[0] ||
              refs.filter(function (r) { return r.label === it.label; })[0];
    if (!ref) { toast('This function is no longer available.', 'warn'); return; }
    var sec = document.getElementById(ref.tab);
    if (realSwitchTab && sec && !sec.classList.contains('active')) {
      try { realSwitchTab(ref.tab, ref.li); } catch (e) {}
    }
    openBlock(ref.el, ref.tab, ref.label, it.color || ref.color);
  }
  function folderPath(id) {
    var path = [], f = folderById(id), guard = 0;
    while (f && guard++ < 60) { path.unshift(f); f = folderParentOf(f.id); }
    return path;
  }
  function refreshFolderWin(f) {
    var win = folderWins[f.id];
    if (!win || !win.isConnected) return;
    var title = win.querySelector('.od-desk-win-title');
    if (title) title.textContent = f.name;
    var body = win.querySelector('[data-folder-body]');
    if (!body) return;
    var path = folderPath(f.id);
    var crumbs = '<div class="od-desk-crumbs">' +
      '<span class="od-desk-crumb">Desktop</span>' +
      path.map(function (p2, i) {
        return '<span class="od-desk-crumb-sep">\u203a</span>' +
          (i === path.length - 1
            ? '<span class="od-desk-crumb on">' + esc(p2.name) + '</span>'
            : '<button type="button" class="od-desk-crumb" data-crumb="' + esc(p2.id) + '">' + esc(p2.name) + '</button>');
      }).join('') +
      (path.length > 1 ? '<button type="button" class="od-desk-crumb-back" data-crumb-back>\u2039 Back</button>' : '') +
      '</div>';
    var items = f.items.map(function (it, i) {
      if (it.folder) {
        var sub = folderById(it.folder);
        if (!sub) return '';
        return '<button type="button" class="od-desk-mod od-desk-mod-folder" data-fitem="' + i + '" style="--c:#fbbf24" aria-label="Open category ' + esc(sub.name) + '">' +
          '<span class="od-desk-mod-ic">' + svg(FOLDER_PATH) + '</span><span>' + esc(sub.name) + (sub.items.length ? ' (' + sub.items.length + ')' : '') + '</span></button>';
      }
      return '<button type="button" class="od-desk-mod" draggable="true" data-fitem="' + i + '" style="--c:' + esc(it.color) + '">' +
        '<span class="od-desk-mod-ic">' + svg(blockIcon(it.label)) + '</span><span>' + esc(it.label) + '</span></button>';
    }).join('');
    body.innerHTML = crumbs +
      (f.items.length
        ? '<p class="od-desk-win-hint">Click an item to open it. Drag a function onto the desktop, into another category or into the Recycle Bin.</p><div class="od-desk-win-icons">' + items + '</div>'
        : '<p class="od-desk-win-empty">This category is empty. Drag function icons here from a category window or from the desktop.</p>');
    var back = body.querySelector('[data-crumb-back]');
    if (back) back.addEventListener('click', function () {
      var p2 = folderParentOf(f.id);
      if (p2) openFolderById(p2.id);
    });
    body.querySelectorAll('[data-crumb]').forEach(function (b) {
      b.addEventListener('click', function () { openFolderById(b.getAttribute('data-crumb')); });
    });
    body.querySelectorAll('[data-fitem]').forEach(function (b) {
      var idx = Number(b.getAttribute('data-fitem'));
      var it = f.items[idx];
      if (!it) return;
      b.addEventListener('click', function () { openFolderItem(f, it); });
      b.addEventListener('contextmenu', function (ev) {
        if (!it.folder) return;
        ev.preventDefault();
        ev.stopPropagation();
        showCtx(ev.clientX, ev.clientY, [
          { label: 'Open category', run: function () { openFolderById(it.folder); } },
          { label: 'Remove from category', run: function () { unnestFolder(f.id, it.folder); } },
          { label: 'Delete category', danger: true, run: function () { binFolder(it.folder); } }
        ]);
      });
      if (it.folder) return;
      b.addEventListener('dragstart', function (e) {
        var payload = { fromFolder: f.id, tab: it.tab, label: it.label, color: it.color };
        try {
          e.dataTransfer.setData('application/x-od-block', JSON.stringify(payload));
          e.dataTransfer.setData('text/plain', it.label);
          e.dataTransfer.effectAllowed = 'move';
        } catch (err) {}
        root.classList.add('od-drop-active');
      });
      b.addEventListener('dragend', function () {
        root.classList.remove('od-drop-active');
        if (wallEl) wallEl.classList.remove('od-drop-target');
      });
    });
  }
  function openFolder(f) {
    ensure();
    var win = folderWins[f.id];
    if (win && win.isConnected) {
      win.hidden = false;
      refreshFolderWin(f);
      focusWin(win);
      return;
    }
    win = document.createElement('div');
    win.className = 'od-desk-win od-desk-win-folder';
    win.id = 'od-win-folder-' + f.id;
    win._space = activeSpace;
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', f.name);
    winSeq++;
    var wr = wallEl.getBoundingClientRect();
    var left = Math.round(wr.left + f.x * wr.width + 48);
    var top = Math.round(wr.top + f.y * wr.height + 34);
    win.style.left = Math.max(8, Math.min(left, window.innerWidth - 420)) + 'px';
    win.style.top = Math.max(8, Math.min(top, window.innerHeight - 340)) + 'px';
    win.innerHTML =
      '<div class="od-desk-win-bar">' +
        '<span class="od-desk-win-ic" style="--c:#fbbf24">' + svg(FOLDER_PATH) + '</span>' +
        '<span class="od-desk-win-title">' + esc(f.name) + '</span>' +
        '<span class="od-desk-win-btns">' +
          '<button type="button" data-win-min aria-label="Minimize">–</button>' +
          '<button type="button" data-win-max aria-label="Maximize">□</button>' +
          '<button type="button" data-win-close aria-label="Close">✕</button>' +
        '</span>' +
      '</div>' +
      '<div class="od-desk-win-body od-desk-folder-body" data-folder-body></div>';
    root.appendChild(win);
    win.querySelector('[data-win-close]').addEventListener('click', function () { closeWin(win); });
    win.querySelector('[data-win-min]').addEventListener('click', function () { minimizeWin(win); });
    win.querySelector('[data-win-max]').addEventListener('click', function () { toggleMax(win); });
    win.addEventListener('pointerdown', function () { focusWin(win); });
    makeDrag(win, win.querySelector('.od-desk-win-bar'));
    makeResizable(win);
    win.addEventListener('dragover', function (e) {
      if (!root.classList.contains('od-drop-active')) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch (err) {}
      win.classList.add('od-folder-over');
    });
    win.addEventListener('dragleave', function (e) {
      if (!win.contains(e.relatedTarget)) win.classList.remove('od-folder-over');
    });
    win.addEventListener('drop', function (e) {
      e.preventDefault();
      win.classList.remove('od-folder-over');
      root.classList.remove('od-drop-active');
      var d = readPayload(e);
      if (!d) return;
      if (d.fromFolder) {
        if (d.fromFolder === f.id) return;
        var it = takeItemFromFolder(d.fromFolder, d.tab, d.label);
        if (it) addItemToFolder(f.id, it);
      } else {
        addItemToFolder(f.id, d);
      }
    });
    folderWins[f.id] = win;
    refreshFolderWin(f);
    focusWin(win);
  }
  /* ---------- dock customisation ---------- */
  function loadDock() {
    var d = { order: [], hidden: [], side: 'bottom', widgets: true, size: 52, magnify: true, widgetsShow: { clock: true, cases: true, wins: true } };
    try {
      var raw = localStorage.getItem(DOCK_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (o && typeof o === 'object') {
        if (Array.isArray(o.order)) d.order = o.order.filter(function (t) { return typeof t === 'string'; });
        if (Array.isArray(o.hidden)) d.hidden = o.hidden.filter(function (t) { return typeof t === 'string'; });
        if (['bottom', 'top', 'left', 'right'].indexOf(o.side) >= 0) d.side = o.side;
        if (typeof o.widgets === 'boolean') d.widgets = o.widgets;
        if (isFinite(Number(o.size))) d.size = Math.min(72, Math.max(40, Math.round(Number(o.size))));
        if (typeof o.magnify === 'boolean') d.magnify = o.magnify;
        if (o.widgetsShow && typeof o.widgetsShow === 'object') {
          ['clock', 'cases', 'wins'].forEach(function (k) {
            if (typeof o.widgetsShow[k] === 'boolean') d.widgetsShow[k] = o.widgetsShow[k];
          });
        }
      }
    } catch (e) {}
    dockState = d;
  }
  function saveDock() {
    try { localStorage.setItem(DOCK_KEY, JSON.stringify(dockState)); } catch (e) {}
  }
  function dockVertical() { return dockState.side === 'left' || dockState.side === 'right'; }
  function applyDockSide() {
    if (!dockEl) return;
    dockEl.classList.remove('side-bottom', 'side-top', 'side-left', 'side-right');
    dockEl.classList.add('side-' + dockState.side);
    dockEl.classList.toggle('vertical', dockVertical());
    root.classList.toggle('od-dock-vertical', dockVertical());
    dockEl.style.setProperty('--od-dock-icon', (dockState.size || 52) + 'px');
    dockEl.classList.toggle('magnify', !!dockState.magnify);
    if (!dockState.magnify) magnifyReset();
  }
  /* macOS-style magnification: neighbours grow towards the pointer */
  function magnifyAt(ev) {
    if (!dockState.magnify || !dockIcons || dockEl.classList.contains('dragging')) return;
    var vertical = dockVertical();
    Array.prototype.forEach.call(dockIcons.querySelectorAll('.od-desk-icon'), function (b) {
      var g = b.querySelector('.od-desk-glyph');
      if (!g) return;
      var r = b.getBoundingClientRect();
      var c = vertical ? r.top + r.height / 2 : r.left + r.width / 2;
      var p = vertical ? ev.clientY : ev.clientX;
      var reach = Math.max(56, r.width) * 1.9;
      var t = Math.max(0, 1 - Math.abs(p - c) / reach);
      g.style.setProperty('--od-mag', (1 + t * t * 0.32).toFixed(3));
    });
  }
  function magnifyReset() {
    if (!dockIcons) return;
    Array.prototype.forEach.call(dockIcons.querySelectorAll('.od-desk-glyph'), function (g) {
      g.style.removeProperty('--od-mag');
    });
  }
  function setDockSide(side) {
    if (['bottom', 'top', 'left', 'right'].indexOf(side) < 0) return;
    dockState.side = side;
    saveDock();
    applyDockSide();
    toggleStart(false);
    toggleCalendar(false);
    toggleVolume(false);
    toggleNet(false);
    hidePeek();
    toast('Dock moved to the ' + side + '.', 'success');
  }
  function orderedItems() {
    var items = tabItems(), byTab = {};
    items.forEach(function (it) { byTab[it.tab] = it; });
    var order = dockState.order.filter(function (t) { return byTab[t]; });
    items.forEach(function (it) { if (order.indexOf(it.tab) < 0) order.push(it.tab); });
    return order.map(function (t) { return byTab[t]; });
  }
  function visibleItems() {
    return orderedItems().filter(function (it) { return dockState.hidden.indexOf(it.tab) < 0; });
  }
  function hiddenItems() {
    return orderedItems().filter(function (it) { return dockState.hidden.indexOf(it.tab) >= 0; });
  }
  function saveOrderFromDom() {
    if (!dockIcons) return;
    var seen = [];
    dockIcons.querySelectorAll('.od-desk-icon[data-tab]').forEach(function (n) {
      var t = n.getAttribute('data-tab');
      if (seen.indexOf(t) < 0) seen.push(t);
    });
    orderedItems().forEach(function (it) { if (seen.indexOf(it.tab) < 0) seen.push(it.tab); });
    dockState.order = seen;
    saveDock();
  }
  function removeFromDock(tab) {
    if (dockState.hidden.indexOf(tab) < 0) dockState.hidden.push(tab);
    saveDock();
    renderItems();
    toast('Removed from the dock. Use + to add it back.', 'success');
  }
  function addToDock(tab) {
    dockState.hidden = dockState.hidden.filter(function (t) { return t !== tab; });
    saveDock();
    renderItems();
  }
  function showDockIconMenu(tab, x, y) {
    var win = document.getElementById('od-win-' + tab);
    var acts = [];
    if (win) {
      acts.push({ label: win.hidden ? 'Restore' : 'Switch to', run: function () { win.hidden = false; focusWin(win); } });
      acts.push({ label: 'Minimize', run: function () { minimizeWin(win); } });
      acts.push({ label: 'Close window', danger: true, run: function () { closeWin(win); } });
      acts.push({ sep: true });
    }
    acts.push({ label: 'Open', run: function () {
      var item = tabItems().filter(function (it) { return it.tab === tab; })[0];
      if (item) openWindow(item);
    } });
    acts.push({ label: 'Remove from dock', danger: true, run: function () { removeFromDock(tab); } });
    showCtx(x, y, acts);
  }
  function showAddMenu(x, y) {
    var hid = hiddenItems();
    var acts = hid.map(function (it) {
      return { label: 'Add ' + it.label + ' to the dock', run: function () { addToDock(it.tab); } };
    });
    if (!acts.length) acts.push({ label: 'All apps are already in the dock', disabled: true });
    if (dockState.order.length || dockState.hidden.length) {
      acts.push({ sep: true });
      acts.push({ label: 'Reset dock', run: function () {
        dockState = { order: [], hidden: [], side: dockState.side };
        saveDock();
        renderItems();
        toast('Dock restored to its default order.', 'success');
      } });
    }
    showCtx(x, y, acts);
  }
  function dockSideAction(side, label) {
    return {
      label: label + (dockState.side === side ? '  ✓' : ''),
      run: function () { setDockSide(side); }
    };
  }
  function showDockAppearanceDialog() {
    var ov = ensureDialog();
    if (!ov) return;
    var prev = { size: dockState.size, magnify: dockState.magnify };
    ov.innerHTML =
      '<div class="od-desk-dialog-box od-desk-dock-dlg" role="dialog" aria-modal="true" aria-label="Dock appearance">' +
        '<div class="od-desk-dialog-bar">' +
          '<span class="od-desk-win-ic" style="--c:#38bdf8">' + svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 12h8M12 8v8"/>') + '</span>' +
          '<span class="od-desk-dialog-title">Dock appearance</span>' +
          '<button type="button" class="od-desk-dialog-x" data-dlg-x aria-label="Close">✕</button>' +
        '</div>' +
        '<div class="od-desk-dialog-body">' +
          '<div class="od-desk-wall-op">' +
            '<label for="od-dock-size">Icon size</label>' +
            '<input type="range" id="od-dock-size" min="40" max="72" step="2" value="' + dockState.size + '" aria-label="Dock icon size">' +
            '<span id="od-dock-size-val">' + dockState.size + ' px</span>' +
          '</div>' +
          '<label class="od-desk-wall-opt"><input type="checkbox" id="od-dock-magnify"' + (dockState.magnify ? ' checked' : '') + '><span>Magnify icons on hover</span></label>' +
        '</div>' +
        '<div class="od-desk-dialog-btns">' +
          '<button type="button" class="od-desk-dialog-btn od-desk-wall-reset" data-dock-reset>Reset</button>' +
          '<button type="button" class="od-desk-dialog-btn" data-dlg-cancel>Cancel</button>' +
          '<button type="button" class="od-desk-dialog-btn primary" data-dlg-ok>OK</button>' +
        '</div>' +
      '</div>';
    ov.hidden = false;
    function sync() {
      var s = ov.querySelector('#od-dock-size'), sv = ov.querySelector('#od-dock-size-val');
      var m = ov.querySelector('#od-dock-magnify');
      if (s) s.value = String(dockState.size);
      if (sv) sv.textContent = dockState.size + ' px';
      if (m) m.checked = !!dockState.magnify;
    }
    var size = ov.querySelector('#od-dock-size');
    if (size) size.addEventListener('input', function () {
      dockState.size = Number(size.value);
      applyDockSide();
      var sv = ov.querySelector('#od-dock-size-val');
      if (sv) sv.textContent = dockState.size + ' px';
    });
    var mag = ov.querySelector('#od-dock-magnify');
    if (mag) mag.addEventListener('change', function () { dockState.magnify = mag.checked; applyDockSide(); });
    ov.querySelector('[data-dock-reset]').addEventListener('click', function () {
      dockState.size = 52;
      dockState.magnify = true;
      applyDockSide();
      sync();
    });
    function done(save) {
      if (save) saveDock();
      else { dockState.size = prev.size; dockState.magnify = prev.magnify; applyDockSide(); }
      ov.hidden = true;
      ov.innerHTML = '';
    }
    ov.querySelector('[data-dlg-ok]').addEventListener('click', function () { done(true); });
    ov.querySelector('[data-dlg-cancel]').addEventListener('click', function () { done(false); });
    ov.querySelector('[data-dlg-x]').addEventListener('click', function () { done(false); });
  }
  function showDockMenu(x, y) {
    var acts = [
      dockSideAction('bottom', 'Dock at bottom'),
      dockSideAction('top', 'Dock at top'),
      dockSideAction('left', 'Dock at left'),
      dockSideAction('right', 'Dock at right')
    ];
    acts.push({ label: 'Dock appearance...', run: showDockAppearanceDialog });
    var hid = hiddenItems();
    if (hid.length) {
      acts.push({ sep: true });
      hid.forEach(function (it) {
        acts.push({ label: 'Add ' + it.label + ' to the dock', run: function () { addToDock(it.tab); } });
      });
    }
    acts.push({ sep: true });
    acts.push({ label: 'Reset dock', run: function () {
      dockState = { order: [], hidden: [], side: dockState.side };
      saveDock();
      renderItems();
      toast('Dock restored to its default order.', 'success');
    } });
    showCtx(x, y, acts);
  }
  function snapSideAt(x, y) {
    var d = { left: x, right: window.innerWidth - x, top: y, bottom: window.innerHeight - y };
    var best = 'bottom', bv = Infinity;
    Object.keys(d).forEach(function (k) { if (d[k] < bv) { bv = d[k]; best = k; } });
    return best;
  }
  function snapEls() {
    return root ? root.querySelectorAll('.od-desk-snap [data-side]') : [];
  }
  function showSnap(show) {
    var z = $('od-desk-snap');
    if (!z) return;
    z.hidden = !show;
    if (!show) Array.prototype.forEach.call(snapEls(), function (n) { n.classList.remove('on'); });
  }
  function highlightSnap(side) {
    Array.prototype.forEach.call(snapEls(), function (n) {
      n.classList.toggle('on', n.getAttribute('data-side') === side);
    });
  }
  function bindDockDrag() {
    dockIcons.addEventListener('pointermove', magnifyAt);
    dockIcons.addEventListener('pointerleave', magnifyReset);
    bindPeek();
    dockEl.addEventListener('contextmenu', function (e) {
      var icon = e.target.closest ? e.target.closest('.od-desk-icon') : null;
      e.preventDefault();
      hideCtx();
      if (icon && icon.getAttribute('data-tab')) showDockIconMenu(icon.getAttribute('data-tab'), e.clientX, e.clientY);
      else if (icon && icon.classList.contains('od-desk-add')) showAddMenu(e.clientX, e.clientY);
      else showDockMenu(e.clientX, e.clientY);
    });
    dockEl.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      /* every control in the taskbar is a button: never start a dock drag on one */
      if (ev.target.closest('button')) return;
      var sx = ev.clientX, sy = ev.clientY, moved = false;
      try { dockEl.setPointerCapture(ev.pointerId); } catch (err) {}
      function move(e2) {
        if (!moved && Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) < 8) return;
        moved = true;
        dockEl.classList.add('dragging');
        showSnap(true);
        dockEl.style.left = e2.clientX + 'px';
        dockEl.style.top = e2.clientY + 'px';
        dockEl.style.right = 'auto';
        dockEl.style.bottom = 'auto';
        dockEl.style.transform = 'translate(-50%, -50%)';
        highlightSnap(snapSideAt(e2.clientX, e2.clientY));
      }
      function cleanup() {
        dockEl.classList.remove('dragging');
        dockEl.style.left = '';
        dockEl.style.top = '';
        dockEl.style.right = '';
        dockEl.style.bottom = '';
        dockEl.style.transform = '';
        showSnap(false);
        dockEl.removeEventListener('pointermove', move);
        dockEl.removeEventListener('pointerup', up);
        dockEl.removeEventListener('pointercancel', cancel);
      }
      function cancel() { cleanup(); }
      function up(e2) {
        var side = moved ? snapSideAt(e2.clientX, e2.clientY) : '';
        cleanup();
        if (side) setDockSide(side);
      }
      dockEl.addEventListener('pointermove', move);
      dockEl.addEventListener('pointerup', up);
      dockEl.addEventListener('pointercancel', cancel);
    });
  }
  /* ---------- Win7 dialogs (replace native alert/confirm/prompt) ---------- */
  function deskOpen() { return !!(root && !root.hidden); }
  function ensureDialog() {
    if (!root) return null;
    var ov = $('od-desk-dialog');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'od-desk-dialog';
    ov.className = 'od-desk-dialog';
    ov.hidden = true;
    root.appendChild(ov);
    ov.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.shiftKey) {
        var ok = ov.querySelector('[data-dlg-ok]');
        if (ok) { e.preventDefault(); ok.click(); }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        var cancel = ov.querySelector('[data-dlg-cancel]');
        var close = ov.querySelector('[data-dlg-x]');
        if (cancel && !cancel.hidden) cancel.click();
        else if (close) close.click();
        else { var ok2 = ov.querySelector('[data-dlg-ok]'); if (ok2) ok2.click(); }
      }
    });
    ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    return ov;
  }
  function dialogIcon(kind) {
    if (kind === 'prompt') return '<path d="M4 8h16M4 16h10"/><path d="M14 8v8"/>';
    if (kind === 'alert') return '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>';
    return '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5M12 17h.01"/>';
  }
  function renderDialog(d) {
    var ov = ensureDialog();
    if (!ov) return;
    var o = d.opts || {};
    var isAlert = d.kind === 'alert';
    var isPrompt = d.kind === 'prompt';
    var title = o.title || (isPrompt ? 'Enter value' : isAlert ? 'Hugin OS' : 'Hugin OS – Confirm');
    ov.innerHTML =
      '<div class="od-desk-dialog-box' + (o.danger ? ' danger' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
        '<div class="od-desk-dialog-bar">' +
          '<span class="od-desk-win-ic" style="--c:' + (o.danger ? '#f87171' : '#38bdf8') + '">' + svg(dialogIcon(d.kind)) + '</span>' +
          '<span class="od-desk-dialog-title">' + esc(title) + '</span>' +
          '<button type="button" class="od-desk-dialog-x" data-dlg-x aria-label="Close">✕</button>' +
        '</div>' +
        '<div class="od-desk-dialog-body">' +
          '<p class="od-desk-dialog-msg"></p>' +
          (isPrompt ? '<input type="' + (o.password ? 'password' : 'text') + '" class="od-desk-dialog-input" autocomplete="off" spellcheck="false"' + (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + '>' : '') +
        '</div>' +
        '<div class="od-desk-dialog-btns">' +
          (isAlert ? '' : '<button type="button" class="od-desk-dialog-btn" data-dlg-cancel>' + esc(o.cancelLabel || 'Cancel') + '</button>') +
          '<button type="button" class="od-desk-dialog-btn primary' + (o.danger ? ' danger' : '') + '" data-dlg-ok>' + esc(o.okLabel || 'OK') + '</button>' +
        '</div>' +
      '</div>';
    ov.hidden = false;
    ov.querySelector('.od-desk-dialog-msg').textContent = d.message;
    var input = ov.querySelector('.od-desk-dialog-input');
    if (input) {
      input.value = o.value == null ? '' : String(o.value);
      if (o.placeholder) input.placeholder = o.placeholder;
    }
    function done(result) { finishDialog(result); }
    var ok = ov.querySelector('[data-dlg-ok]');
    var cancel = ov.querySelector('[data-dlg-cancel]');
    var x = ov.querySelector('[data-dlg-x]');
    if (ok) ok.addEventListener('click', function () { done(isPrompt ? (input ? input.value : '') : true); });
    if (cancel) cancel.addEventListener('click', function () { done(isPrompt ? null : false); });
    if (x) x.addEventListener('click', function () { done(isAlert ? true : isPrompt ? null : false); });
    setTimeout(function () {
      if (input) { input.focus(); input.select(); }
      else if (ok) ok.focus();
    }, 30);
  }
  function pumpDialogs() {
    if (dlgActive || !dlgQueue.length) return;
    if (!deskOpen()) { /* shell closed while queued: answer like native dialogs */ }
    dlgActive = dlgQueue.shift();
    renderDialog(dlgActive);
  }
  function finishDialog(result) {
    var d = dlgActive;
    dlgActive = null;
    var ov = root && $('od-desk-dialog');
    if (ov) { ov.hidden = true; ov.innerHTML = ''; }
    if (d) d.resolve(result);
    setTimeout(pumpDialogs, 0);
  }
  function cancelDialogs() {
    var waiting = dlgQueue.slice();
    dlgQueue = [];
    if (dlgActive) waiting.unshift(dlgActive);
    dlgActive = null;
    var ov = root && $('od-desk-dialog');
    if (ov) { ov.hidden = true; ov.innerHTML = ''; }
    waiting.forEach(function (d) { d.resolve(d.kind === 'prompt' ? null : d.kind === 'confirm' ? false : undefined); });
  }
  function deskDialog(kind, message, opts) {
    if (!deskOpen()) {
      /* outside desktop mode the app keeps its native dialogs */
      if (kind === 'alert') { window.alert(message); return Promise.resolve(); }
      if (kind === 'confirm') return Promise.resolve(window.confirm(message));
      return Promise.resolve(window.prompt(message, (opts && opts.value) || ''));
    }
    return new Promise(function (resolve) {
      dlgQueue.push({ kind: kind, message: String(message == null ? '' : message), opts: opts || {}, resolve: resolve });
      pumpDialogs();
    });
  }
  window.odSay = function (message, opts) { return deskDialog('alert', message, opts); };
  window.odAsk = function (message, opts) { return deskDialog('confirm', message, opts); };
  window.odAskPrompt = function (message, value, opts) {
    opts = opts || {};
    if (value && typeof value === 'object') { opts = value; value = opts.value; }
    opts.value = value;
    return deskDialog('prompt', message, opts);
  };
  /* small Win7-style properties sheet, built on the same dialog overlay */
  function showProps(title, color, glyph, rows) {
    var ov = ensureDialog();
    if (!ov) return;
    ov.innerHTML =
      '<div class="od-desk-dialog-box od-desk-props" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
        '<div class="od-desk-dialog-bar">' +
          '<span class="od-desk-win-ic" style="--c:' + esc(color || '#38bdf8') + '">' + (glyph || '') + '</span>' +
          '<span class="od-desk-dialog-title">' + esc(title) + '</span>' +
          '<button type="button" class="od-desk-dialog-x" data-dlg-x aria-label="Close">✕</button>' +
        '</div>' +
        '<div class="od-desk-dialog-body od-desk-props-body">' +
          (rows || []).map(function (r) {
            return '<div class="od-desk-props-row"><span>' + esc(r[0]) + '</span><strong>' + esc(r[1]) + '</strong></div>';
          }).join('') +
        '</div>' +
        '<div class="od-desk-dialog-btns"><button type="button" class="od-desk-dialog-btn primary" data-dlg-ok>OK</button></div>' +
      '</div>';
    ov.hidden = false;
    function done() { ov.hidden = true; ov.innerHTML = ''; }
    var ok = ov.querySelector('[data-dlg-ok]');
    var x = ov.querySelector('[data-dlg-x]');
    if (ok) { ok.addEventListener('click', done); ok.focus(); }
    if (x) x.addEventListener('click', done);
  }

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }

  /* One entry per top-level tab, derived from the real tab bar so the
     desktop always follows the app instead of duplicating a list. */
  function tabItems() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll('.main-tabs > li'), function (li) {
      var oc = li.getAttribute('onclick') || '';
      var m = /odSwitchTab\('([^']+)'/.exec(oc);
      if (!m) return;
      var labelEl = li.querySelector('.od-tab-label') || li;
      var label = (labelEl.textContent || '').replace(/\s+/g, ' ').trim();
      if (!label) label = m[1] === 'user-tab' ? 'My Pins' : m[1];
      /* the app already sets a full tooltip (description + Alt shortcut) on each tab */
      var tip = (li.getAttribute('data-tip') || '').trim() || label;
      out.push({ li: li, tab: m[1], label: label, tip: tip, icon: ICONS[m[1]] || FALLBACK });
    });
    return out;
  }

  function blockIcon(label) {
    for (var i = 0; i < BLOCK_ICONS.length; i++) if (BLOCK_ICONS[i].re.test(label)) return BLOCK_ICONS[i].p;
    return BLOCK_FALLBACK;
  }

  function headingOf(c) {
    var h = c.querySelector(':scope > h3, :scope > h4, :scope > summary h3, :scope > summary h4');
    var label = '';
    if (h) {
      /* drop the little result-count badges so the icon label stays clean */
      var clone = h.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll('.od-sum-count, .od-count, .od-pc-count'), function (n) { n.remove(); });
      label = (clone.textContent || '').replace(/\s+/g, ' ').trim();
    }
    if (!label) {
      var sum = c.querySelector(':scope > summary');
      if (sum) {
        var key = sum.querySelector('[data-key], [data-soc-key]');
        if (key) {
          label = (key.textContent || '').replace(/\s+/g, ' ').trim();
        } else {
          /* summary without a title span: strip controls, icons and count badges */
          var clean = sum.cloneNode(true);
          Array.prototype.forEach.call(clean.querySelectorAll('button, svg, select, option, input, .od-sum-count, .od-count'), function (n) { n.remove(); });
          Array.prototype.forEach.call(clean.querySelectorAll('span'), function (n) {
            if (/^\s*\d+\s*$/.test(n.textContent || '')) n.remove();
          });
          label = (clean.textContent || '').replace(/\s+/g, ' ').trim();
        }
      }
    }
    return label.length > 80 ? label.slice(0, 80).replace(/\s+\S*$/, '') + '\u2026' : label;
  }
  /* Every leaf block in a tab section: cards with a heading are blocks,
     heading-less container cards are descended into so no block is lost. */
  function blocksOf(sec) {
    var out = [];
    if (!sec) return out;
    function walk(container) {
      Array.prototype.forEach.call(container.children, function (c) {
        if (!c.classList || !c.classList.contains('card')) { walk(c); return; }
        if (c.classList.contains('od-hub')) { walk(c); return; }
        var label = headingOf(c);
        if (label) { out.push({ el: c, label: label }); return; }
        walk(c);
      });
    }
    walk(sec);
    return out;
  }

  function renderItems() {
    var items = visibleItems();
    var activeLi = document.querySelector('.main-tabs > li.active');
    dockIcons.innerHTML = items.map(function (it, i) {
      return '<button type="button" class="od-desk-icon has-tip' + (it.li === activeLi ? ' active' : '') + '" data-desk-open="' + i + '" data-tab="' + esc(it.tab) + '" data-label="' + esc(it.label) + '" data-tip="' + esc(it.tip) + '" aria-label="Open ' + esc(it.label) + '" style="--c:' + esc(it.icon.c) + '">' +
        '<span class="od-desk-glyph">' + svg(it.icon.p) + '</span>' +
        '<span class="od-desk-icon-x" role="button" tabindex="0" aria-label="Remove ' + esc(it.label) + ' from the dock">\u00d7</span></button>';
    }).join('') +
      '<button type="button" class="od-desk-icon od-desk-add has-tip" data-tip="Add an app to the dock" aria-label="Add an app to the dock">' + svg('<path d="M12 5v14M5 12h14"/>') + '</button>';
    dockIcons.querySelectorAll('[data-desk-open]').forEach(function (b) { bindDockIcon(b, items); });
    var add = dockIcons.querySelector('.od-desk-add');
    if (add) add.addEventListener('click', function (e) { showAddMenu(e.clientX + 8, e.clientY - 8); });
    applyDockSide();
    updateDockState();
  }

  function bindDockIcon(b, items) {
    b.addEventListener('click', function () {
      if (b.classList.contains('od-desk-moved')) { b.classList.remove('od-desk-moved'); return; }
      var item = items[Number(b.getAttribute('data-desk-open'))];
      if (!item) return;
      var w = document.getElementById('od-win-' + item.tab);
      /* a focused app button minimizes, like the taskbar */
      if (w && !w.hidden && !w.classList.contains('od-space-hidden') && winStack.length && winStack[winStack.length - 1] === w) { minimizeWin(w); return; }
      openWindow(item);
    });
    var xBtn = b.querySelector('.od-desk-icon-x');
    if (xBtn) {
      xBtn.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
      xBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        removeFromDock(b.getAttribute('data-tab'));
      });
      xBtn.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          ev.stopPropagation();
          removeFromDock(b.getAttribute('data-tab'));
        }
      });
    }
    b.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      if (ev.target && ev.target.closest('.od-desk-icon-x')) return;
      hidePeek();
      var sx = ev.clientX, sy = ev.clientY, moved = false, vertical = dockVertical();
      try { b.setPointerCapture(ev.pointerId); } catch (err) {}
      function move(e2) {
        if (!moved) {
          if (Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) < 7) return;
          moved = true;
          b.classList.add('dragging');
        }
        var others = Array.prototype.slice.call(dockIcons.querySelectorAll('.od-desk-icon[data-tab]')).filter(function (n) { return n !== b; });
        var before = null;
        var pos = vertical ? e2.clientY : e2.clientX;
        for (var i = 0; i < others.length; i++) {
          var r = others[i].getBoundingClientRect();
          var mid = vertical ? r.top + r.height / 2 : r.left + r.width / 2;
          if (pos < mid) { before = others[i]; break; }
        }
        if (before) dockIcons.insertBefore(b, before);
        else {
          var add = dockIcons.querySelector('.od-desk-add');
          dockIcons.insertBefore(b, add || null);
        }
      }
      function cleanup() {
        b.classList.remove('dragging');
        b.removeEventListener('pointermove', move);
        b.removeEventListener('pointerup', up);
        b.removeEventListener('pointercancel', cancel);
      }
      function cancel() { cleanup(); }
      function up() {
        var did = moved;
        cleanup();
        if (did) {
          b.classList.add('od-desk-moved');
          saveOrderFromDom();
          toast('Dock order saved.', 'success');
        }
      }
      b.addEventListener('pointermove', move);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', cancel);
    });
  }

  function updateDockState() {
    if (!dockIcons) return;
    var focused = winStack.length ? winStack[winStack.length - 1] : null;
    dockIcons.querySelectorAll('[data-tab]').forEach(function (b) {
      var w = document.getElementById('od-win-' + b.getAttribute('data-tab'));
      var here = !!w && !w.classList.contains('od-space-hidden');
      b.classList.toggle('open', here);
      b.classList.toggle('min', here && w.hidden);
      b.classList.toggle('on', here && w === focused);
    });
    renderTasks();
    refreshWidgets();
  }

  /* ---------- Aero Snap, window switcher, notifications and widgets (v9.659) ---------- */
  function workArea() {
    var a = { left: 8, top: 8, w: Math.max(260, window.innerWidth - 16), h: Math.max(180, window.innerHeight - 16) };
    if (dockEl && dockEl.offsetParent !== null) {
      var r = dockEl.getBoundingClientRect();
      if (dockState.side === 'bottom') a.h -= Math.round(r.height + 8);
      else if (dockState.side === 'top') { a.top += Math.round(r.height + 8); a.h -= Math.round(r.height + 8); }
    }
    return a;
  }
  function updateWinChrome(win) {
    if (!win) return;
    var b = win.querySelector('[data-win-max]');
    if (!b) return;
    var s = win.classList.contains('od-snapped');
    b.textContent = s ? '❐' : '□';
    b.setAttribute('aria-label', s ? 'Restore down' : 'Maximize');
    b.setAttribute('aria-pressed', s ? 'true' : 'false');
  }
  function snapWin(win, side, pre) {
    if (!win) return;
    var snapped = win.classList.contains('od-snapped');
    if (side === 'toggle') side = snapped ? null : 'max';
    if (side === null) {
      if (!snapped) return;
      var p = win._odPrev || {};
      win.classList.remove('od-snapped', 'od-snap-left', 'od-snap-right', 'od-snap-max', 'max');
      if (p.width) {
        win.style.left = p.left; win.style.top = p.top;
        win.style.width = p.width; win.style.height = p.height;
      }
      win._odPrev = null;
      updateWinChrome(win);
      refreshWidgets();
      scheduleSave();
      return;
    }
    if (!snapped) {
      var q = pre || win.getBoundingClientRect();
      win._odPrev = {
        left: Math.round(q.left) + 'px', top: Math.round(q.top) + 'px',
        width: Math.round(q.width) + 'px', height: Math.round(q.height) + 'px'
      };
    }
    var a = workArea();
    win.classList.remove('max');
    win.classList.add('od-snapped');
    win.classList.toggle('od-snap-left', side === 'left');
    win.classList.toggle('od-snap-right', side === 'right');
    win.classList.toggle('od-snap-max', side === 'max');
    var w = side === 'max' ? a.w : Math.round((a.w - 6) / 2);
    var x = side === 'right' ? a.left + a.w - w : a.left;
    win.style.left = Math.round(x) + 'px';
    win.style.top = a.top + 'px';
    win.style.width = w + 'px';
    win.style.height = a.h + 'px';
    updateWinChrome(win);
    focusWin(win);
  }
  function toggleMax(win) { snapWin(win, 'toggle'); }
  function aeroTarget(x, y) {
    var m = 12;
    if (x <= m) return 'left';
    if (x >= window.innerWidth - m) return 'right';
    if (y <= m) return 'max';
    return null;
  }
  function showAero(side) {
    if (!aeroEl) return;
    if (!side) { aeroEl.hidden = true; return; }
    var a = workArea();
    var w = side === 'max' ? a.w : Math.round((a.w - 6) / 2);
    var x = side === 'right' ? a.left + a.w - w : a.left;
    aeroEl.style.left = x + 'px';
    aeroEl.style.top = a.top + 'px';
    aeroEl.style.width = w + 'px';
    aeroEl.style.height = a.h + 'px';
    aeroEl.hidden = false;
  }
  function winLabel(win) {
    var t = win.querySelector('.od-desk-win-title');
    return t ? t.textContent : 'Window';
  }
  function winColor(win) {
    var ic = win.querySelector('.od-desk-win-ic');
    return ic ? (ic.style.getPropertyValue('--c') || '#38bdf8') : '#38bdf8';
  }
  function winGlyph(win) {
    var ic = win.querySelector('.od-desk-win-ic');
    return ic ? ic.innerHTML : '';
  }
  function switchTargets() { return winStack.slice().reverse().filter(function (w) { return !w.classList.contains('od-space-hidden'); }); }
  function renderSwitcher() {
    if (!switcherEl) return;
    var list = switchTargets();
    if (!list.length) { closeSwitcher(); return; }
    switchIdx = Math.max(0, Math.min(switchIdx, list.length - 1));
    switcherEl.innerHTML = '<div class="od-desk-switcher-box" role="dialog" aria-label="Open windows">' +
      '<div class="od-desk-switcher-head"><span>Open windows</span><span class="od-desk-switcher-tip">Alt+` cycle · Enter switch · Esc close</span></div>' +
      '<div class="od-desk-switcher-grid">' + list.map(function (w, i) {
        return '<button type="button" class="od-desk-switcher-item' + (i === switchIdx ? ' on' : '') + '" data-sw="' + i + '">' +
          '<span class="od-desk-switcher-ic" style="--c:' + esc(winColor(w)) + '">' + winGlyph(w) + '</span>' +
          '<span class="od-desk-switcher-name">' + esc(winLabel(w)) + '</span>' +
          (w.hidden ? '<span class="od-desk-switcher-min">Minimized</span>' : '') +
        '</button>';
      }).join('') + '</div></div>';
    switcherEl.querySelectorAll('[data-sw]').forEach(function (b) {
      b.addEventListener('click', function () { applySwitcher(Number(b.getAttribute('data-sw'))); });
    });
  }
  function openSwitcher(altMode) {
    ensure();
    if (!winStack.length) { toast('No open windows yet.', 'warn'); return; }
    switchAlt = !!altMode;
    if (!switcherEl.hidden) {
      switchIdx = (switchIdx + 1) % switchTargets().length;
    } else {
      switcherEl.hidden = false;
      switchIdx = switchTargets().length > 1 ? 1 : 0;
    }
    renderSwitcher();
  }
  function applySwitcher(i) {
    var win = switchTargets()[i];
    if (win) { win.hidden = false; focusWin(win); }
    closeSwitcher();
  }
  function closeSwitcher() {
    if (switcherEl) switcherEl.hidden = true;
    switchIdx = -1; switchAlt = false;
  }
  function commitSwitcher() {
    if (switcherEl && !switcherEl.hidden) applySwitcher(switchIdx);
  }
  function updateNotifBadge() {
    if (!notifBadge) return;
    if (notifUnread > 0) {
      notifBadge.hidden = false;
      notifBadge.textContent = notifUnread > 9 ? '9+' : String(notifUnread);
    } else notifBadge.hidden = true;
  }
  function renderNotifs() {
    if (!notifPanel) return;
    var n = notifs.length;
    notifPanel.innerHTML = '<div class="od-desk-notif-head"><span>Notifications</span>' +
      '<button type="button" data-notif-clear' + (n ? '' : ' disabled') + '>Clear all</button></div>' +
      (n ? '<div class="od-desk-notif-list">' + notifs.map(function (x) {
        var d = new Date(x.at);
        var time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        var cls = String(x.type || 'info').replace(/[^a-z-]/gi, '') || 'info';
        return '<div class="od-desk-notif-item ' + cls + '"><span class="od-desk-notif-time">' + time + '</span>' +
          '<span class="od-desk-notif-msg">' + esc(x.msg) + '</span></div>';
      }).join('') + '</div>' : '<p class="od-desk-notif-empty">No notifications yet.</p>');
    var clear = notifPanel.querySelector('[data-notif-clear]');
    if (clear) clear.addEventListener('click', function () {
      notifs = []; notifUnread = 0; updateNotifBadge(); renderNotifs();
    });
  }
  function toggleNotifs(force) {
    if (!notifPanel) return;
    var show = typeof force === 'boolean' ? force : notifPanel.hidden;
    notifPanel.hidden = !show;
    if (root) root.classList.toggle('od-notif-open', show);
    if (show) { notifUnread = 0; updateNotifBadge(); renderNotifs(); }
  }
  function pushNotif(msg, type) {
    if (!root || root.hidden) return;
    var text = String(msg == null ? '' : msg).trim();
    if (!text) return;
    notifs.unshift({ msg: text, type: type || 'info', at: Date.now() });
    if (notifs.length > 60) notifs.length = 60;
    notifUnread++;
    updateNotifBadge();
    if (notifPanel && !notifPanel.hidden) renderNotifs();
  }
  function hookToasts() {
    if (typeof window.odToast !== 'function' || window.odToast.__odDeskHooked) return;
    var base = window.odToast;
    var wrapped = function (msg, type) {
      try { pushNotif(msg, type); } catch (e) {}
      return base.apply(this, arguments);
    };
    wrapped.__odDeskHooked = true;
    window.odToast = wrapped;
  }
  function refreshWidgets() {
    if (!widgetsEl) return;
    var now = new Date();
    var timeEl = widgetsEl.querySelector('[data-w-clock]');
    var dateEl = widgetsEl.querySelector('[data-w-date]');
    var casesEl = widgetsEl.querySelector('[data-w-cases]');
    var caseEl = widgetsEl.querySelector('[data-w-case]');
    var winsEl = widgetsEl.querySelector('[data-w-wins]');
    var winSub = widgetsEl.querySelector('[data-w-winsub]');
    if (timeEl) timeEl.textContent = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    if (dateEl) dateEl.textContent = now.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' });
    var cases = [], active = '';
    try { cases = JSON.parse(localStorage.getItem('od-cases') || '[]') || []; } catch (e) {}
    try { active = localStorage.getItem('od-case-active') || ''; } catch (e) {}
    var ac = cases.filter(function (c) { return c && c.id === active; })[0];
    if (casesEl) casesEl.textContent = String(cases.length);
    if (caseEl) caseEl.textContent = ac ? (ac.name || 'Active case') : (cases.length ? 'No active case' : 'No cases yet');
    var spaceWins = root ? Array.prototype.slice.call(root.querySelectorAll('.od-desk-win')).filter(function (w) { return !w.classList.contains('od-space-hidden'); }) : [];
    var wins = spaceWins.length;
    var min = spaceWins.filter(function (w) { return w.hidden; }).length;
    if (winsEl) winsEl.textContent = String(wins);
    if (winSub) winSub.textContent = wins ? (min ? min + ' minimized' : 'All visible') : 'No windows open';
  }
  function toggleWidgets(force) {
    if (!widgetsEl) return;
    var show = typeof force === 'boolean' ? force : widgetsEl.hidden;
    widgetsEl.hidden = !show;
    dockState.widgets = show;
    saveDock();
    applyWidgets();
    refreshWidgets();
    toast(show ? 'Desktop widgets shown.' : 'Desktop widgets hidden.', 'success');
  }

  function tickClock() {
    if (document.hidden) return;
    if (clockEl) {
      var d = new Date();
      var time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      var date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      clockEl.innerHTML = '<span class="od-desk-clock-time">' + esc(time) + '</span>' +
        '<span class="od-desk-clock-date">' + esc(date) + '</span>';
    }
    updateCalNow();
    updateLock();
    refreshWidgets();
  }

  /* ---------- taskbar: Start, search, task buttons, clock/calendar (v9.661) ---------- */
  function popoverPref() {
    return dockState.side === 'bottom' ? 'above' : dockState.side === 'top' ? 'below' :
      dockState.side === 'left' ? 'right' : 'left';
  }
  function placePopover(el, anchor, pref, align) {
    var margin = 10, ew = el.offsetWidth, eh = el.offsetHeight;
    var left, top;
    if (pref === 'above' || pref === 'below') {
      left = align === 'end' ? anchor.right - ew : anchor.left;
      top = pref === 'above' ? anchor.top - eh - margin : anchor.bottom + margin;
    } else {
      top = align === 'end' ? anchor.bottom - eh : anchor.top;
      left = pref === 'right' ? anchor.right + margin : anchor.left - ew - margin;
    }
    left = Math.max(8, Math.min(left, window.innerWidth - ew - 8));
    top = Math.max(8, Math.min(top, window.innerHeight - eh - 8));
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }
  function dockAnchor(btn) {
    /* the dock's outer edge decides the gap; the button decides the alignment */
    var b = btn.getBoundingClientRect();
    var d = dockEl.getBoundingClientRect();
    if (dockState.side === 'left' || dockState.side === 'right') {
      return { left: d.left, right: d.right, top: b.top, bottom: b.bottom };
    }
    return { left: b.left, right: b.right, top: d.top, bottom: d.bottom };
  }
  function positionStart() {
    if (!startEl || startEl.hidden) return;
    var anchor = startBtn ? dockAnchor(startBtn) : (dockEl ? dockEl.getBoundingClientRect() : null);
    if (!anchor) return;
    placePopover(startEl, anchor, popoverPref(), 'start');
  }
  function positionCalendar() {
    if (!calEl || calEl.hidden) return;
    var anchorEl = clockEl || (root ? root.querySelector('.od-widget-clock') : null);
    if (!anchorEl) return;
    var r = anchorEl.getBoundingClientRect();
    placePopover(calEl, { left: r.left, right: r.right, top: r.top, bottom: r.bottom }, 'below', 'end');
  }

  function openStartTab(tab) {
    var item = tabItems().filter(function (it) { return it.tab === tab; })[0];
    toggleStart(false);
    if (item) openWindow(item);
  }
  function openStartBlock(tab, label) {
    var refs = blockRefs();
    var ref = refs.filter(function (r) { return r.tab === tab && r.label === label; })[0] ||
              refs.filter(function (r) { return r.label === label; })[0];
    toggleStart(false);
    if (ref) openBlock(ref.el, ref.tab, ref.label, ref.color);
    else toast('This function is no longer available.', 'warn');
  }
  function startIcon(color, glyph) {
    return '<span class="od-desk-start-ic" style="--c:' + esc(color) + '">' + glyph + '</span>';
  }
  function renderStartApps() {
    if (!startApps) return;
    startApps.innerHTML = tabItems().map(function (it) {
      var running = !!document.getElementById('od-win-' + it.tab);
      return '<button type="button" class="od-desk-start-app' + (running ? ' running' : '') + '" data-start-tab="' + esc(it.tab) + '">' +
        startIcon(it.icon.c, svg(it.icon.p)) +
        '<span class="od-desk-start-name">' + esc(it.label) + '</span>' +
        (running ? '<span class="od-desk-start-run" aria-label="Running"></span>' : '') + '</button>';
    }).join('');
    startApps.querySelectorAll('[data-start-tab]').forEach(function (b) {
      b.addEventListener('click', function () { openStartTab(b.getAttribute('data-start-tab')); });
    });
  }
  function renderStartRecent() {
    if (!startRecent || !startRecentWrap) return;
    var items = tabItems().filter(function (it) { return recentApps.indexOf(it.tab) >= 0; });
    items.sort(function (a, b) { return recentApps.indexOf(a.tab) - recentApps.indexOf(b.tab); });
    startRecentWrap.hidden = !items.length;
    startRecent.innerHTML = items.map(function (it) {
      return '<button type="button" class="od-desk-start-app" data-start-tab="' + esc(it.tab) + '">' +
        startIcon(it.icon.c, svg(it.icon.p)) +
        '<span class="od-desk-start-name">' + esc(it.label) + '</span></button>';
    }).join('');
    startRecent.querySelectorAll('[data-start-tab]').forEach(function (b) {
      b.addEventListener('click', function () { openStartTab(b.getAttribute('data-start-tab')); });
    });
  }
  function highlight(label, q) {
    var i = label.toLowerCase().indexOf(q);
    if (i < 0) return esc(label);
    return esc(label.slice(0, i)) + '<mark>' + esc(label.slice(i, i + q.length)) + '</mark>' + esc(label.slice(i + q.length));
  }
  function renderStartResults() {
    if (!startResults) return;
    var q = ((startSearch && startSearch.value) || '').trim().toLowerCase();
    if (!q) {
      if (startResultsWrap) startResultsWrap.hidden = true;
      if (startAppsWrap) startAppsWrap.hidden = false;
      renderStartRecent();
      startSel = -1;
      return;
    }
    if (startAppsWrap) startAppsWrap.hidden = true;
    if (startRecentWrap) startRecentWrap.hidden = true;
    if (startResultsWrap) startResultsWrap.hidden = false;
    if (!startData) return;
    var rows = [];
    startData.tabs.forEach(function (it) {
      if (it.label.toLowerCase().indexOf(q) < 0 && it.tab.toLowerCase().indexOf(q) < 0) return;
      rows.push({ kind: 'tab', tab: it.tab, label: it.label, color: it.icon.c, glyph: svg(it.icon.p), meta: 'App' });
    });
    startData.blocks.forEach(function (r) {
      if (r.label.toLowerCase().indexOf(q) < 0) return;
      var owner = startData.tabs.filter(function (t) { return t.tab === r.tab; })[0];
      rows.push({ kind: 'block', tab: r.tab, label: r.label, color: r.color, glyph: svg(blockIcon(r.label)), meta: owner ? owner.label : '' });
    });
    osCommands().forEach(function (c) {
      if (c.label.toLowerCase().indexOf(q) < 0) return;
      rows.push({ kind: 'cmd', id: c.id, label: c.label, color: '#38bdf8', glyph: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>'), meta: 'Action' });
    });
    rows = rows.slice(0, 40);
    startSel = rows.length ? 0 : -1;
    startResults.innerHTML = rows.length ? rows.map(function (r, i) {
      return '<button type="button" class="od-desk-start-app od-desk-start-res' + (i === 0 ? ' on' : '') + '" data-start-res="' + i + '"' +
        (r.kind === 'tab'
          ? ' data-start-tab="' + esc(r.tab) + '"'
          : r.kind === 'cmd'
            ? ' data-start-cmd="' + esc(r.id) + '"'
            : ' data-start-block-tab="' + esc(r.tab) + '" data-start-block-label="' + esc(r.label) + '"') + '>' +
        startIcon(r.color || '#38bdf8', r.glyph) +
        '<span class="od-desk-start-name">' + highlight(r.label, q) + '</span>' +
        '<span class="od-desk-start-meta">' + esc(r.meta) + '</span></button>';
    }).join('') : '<p class="od-desk-start-empty">No results for \u201c' + esc(q) + '\u201d.</p>';
    startResults.querySelectorAll('[data-start-tab]').forEach(function (b) {
      b.addEventListener('click', function () { openStartTab(b.getAttribute('data-start-tab')); });
    });
    startResults.querySelectorAll('[data-start-block-label]').forEach(function (b) {
      b.addEventListener('click', function () {
        openStartBlock(b.getAttribute('data-start-block-tab'), b.getAttribute('data-start-block-label'));
      });
    });
    startResults.querySelectorAll('[data-start-cmd]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-start-cmd');
        var cmd = osCommands().filter(function (c) { return c.id === id; })[0];
        toggleStart(false);
        if (cmd && cmd.run) { try { cmd.run(); } catch (e) {} }
      });
    });
  }
  function moveStartAppSel(delta) {
    var rows = startApps ? Array.prototype.slice.call(startApps.querySelectorAll('[data-start-tab]')) : [];
    if (!rows.length) return;
    var cur = -1;
    rows.forEach(function (r, i) { if (r.classList.contains('on')) cur = i; });
    var next = cur < 0 ? (delta > 0 ? 0 : rows.length - 1) : (cur + delta + rows.length) % rows.length;
    rows.forEach(function (r, i) { r.classList.toggle('on', i === next); });
    rows[next].scrollIntoView({ block: 'nearest' });
  }
  function moveStartSel(delta) {
    var rows = startResults ? Array.prototype.slice.call(startResults.querySelectorAll('[data-start-res]')) : [];
    if (!rows.length) return;
    startSel = (startSel + delta + rows.length) % rows.length;
    rows.forEach(function (r, i) { r.classList.toggle('on', i === startSel); });
    rows[startSel].scrollIntoView({ block: 'nearest' });
  }
  function activateStartSel() {
    var rows = startResults ? startResults.querySelectorAll('[data-start-res]') : [];
    var row = rows[startSel] || rows[0];
    if (row) row.click();
  }
  function renderStartSide() {
    if (!startSide) return;
    var acts = [
      { id: 'widgets', label: 'Desktop widgets', meta: dockState.widgets === false ? 'Off' : 'On' },
      { id: 'notifs', label: 'Notifications', meta: notifUnread ? String(notifUnread) : '' },
      { id: 'switch', label: 'Switch windows', meta: 'Alt+`' },
      { id: 'dock', label: 'Dock settings', meta: '' },
      { sep: true },
      { id: 'lock', label: 'Lock screen', meta: '' },
      { id: 'pin', label: pinState ? 'Change lock PIN' : 'Set lock PIN', meta: pinState ? 'On' : '' },
      { id: 'reload', label: 'Reload Hugin', meta: '' },
      { id: 'about', label: 'About Hugin OS', meta: 'v' + OS_VERSION },
      { id: 'exit', label: 'Exit desktop', meta: '\u2715', cls: 'exit' }
    ];
    startSide.innerHTML = acts.map(function (a) {
      if (a.sep) return '<div class="od-desk-start-sep" role="separator"></div>';
      return '<button type="button" class="od-desk-start-link' + (a.cls ? ' ' + a.cls : '') + '" data-start-act="' + a.id + '">' +
        '<span>' + esc(a.label) + '</span>' +
        (a.meta ? '<span class="od-desk-start-meta">' + esc(a.meta) + '</span>' : '') + '</button>';
    }).join('');
    startSide.querySelectorAll('[data-start-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-start-act');
        if (id === 'widgets') { toggleStart(false); toggleWidgets(); }
        else if (id === 'notifs') { toggleStart(false); toggleNotifs(true); }
        else if (id === 'switch') { toggleStart(false); openSwitcher(false); }
        else if (id === 'dock') {
          var r = startEl.getBoundingClientRect();
          toggleStart(false);
          showDockMenu(Math.round(r.left + 24), Math.round(r.top + 24));
        } else if (id === 'lock') { lockDesktop(); }
        else if (id === 'pin') { toggleStart(false); setLockPin(); }
        else if (id === 'reload') { location.reload(); }
        else if (id === 'about') {
          toggleStart(false);
          var meta = document.querySelector('meta[name="version"]');
          showProps('About Hugin OS', '#38bdf8', svg('<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>'), [
            ['OS version', 'Hugin OS v' + OS_VERSION],
            ['App version', 'Hugin:OSINT v' + (meta ? meta.content : '')],
            ['Desktop', shortcuts.length + ' shortcuts \u00b7 ' + folders.length + ' categories'],
            ['Open windows', String(root ? root.querySelectorAll('.od-desk-win').length : 0)],
            ['Data', 'Stored locally in this browser']
          ]);
          return;
        } else if (id === 'exit') { toggleStart(false); close(); }
      });
    });
  }
  function toggleStart(force) {
    if (!startEl || lockOn) return;
    var show = typeof force === 'boolean' ? force : startEl.hidden;
    startEl.hidden = !show;
    if (startBtn) {
      startBtn.setAttribute('aria-expanded', show ? 'true' : 'false');
      startBtn.classList.toggle('on', show);
    }
    if (!show) return;
    toggleCalendar(false);
    startData = { tabs: tabItems(), blocks: blockRefs() };
    if (startSearch) startSearch.value = '';
    renderStartApps();
    renderStartResults();
    renderStartSide();
    positionStart();
    if (startSearch) setTimeout(function () { if (!startEl.hidden) startSearch.focus(); }, 20);
  }

  function updateCalNow() {
    if (!calEl || calEl.hidden) return;
    var now = new Date();
    var t = calEl.querySelector('[data-cal-time]');
    var d = calEl.querySelector('[data-cal-date]');
    if (t) t.textContent = now.toLocaleTimeString('en-GB');
    if (d) d.textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  }
  function renderCalendar() {
    if (!calEl || !calMonth) return;
    var now = new Date();
    var y = calMonth.getFullYear(), m = calMonth.getMonth();
    var first = new Date(y, m, 1);
    var lead = (first.getDay() + 6) % 7; /* Monday-first week */
    var start = new Date(y, m, 1 - lead);
    var monthName = calMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    var cells = '';
    for (var i = 0; i < 42; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      var other = d.getMonth() !== m;
      var today = d.toDateString() === now.toDateString();
      cells += '<button type="button" class="od-desk-cal-day' + (other ? ' other' : '') + (today ? ' today' : '') +
        '" data-cal-day="' + i + '"' + (today ? ' aria-current="date"' : '') + '>' + d.getDate() + '</button>';
    }
    calEl.innerHTML =
      '<div class="od-desk-cal-head"><strong>' + esc(monthName) + '</strong>' +
        '<span class="od-desk-cal-nav">' +
          '<button type="button" data-cal-prev aria-label="Previous month">\u2039</button>' +
          '<button type="button" data-cal-next aria-label="Next month">\u203a</button>' +
        '</span></div>' +
      '<div class="od-desk-cal-now"><span class="od-desk-cal-time" data-cal-time>--:--:--</span><span class="od-desk-cal-date" data-cal-date></span></div>' +
      '<div class="od-desk-cal-week">' + ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
      '<div class="od-desk-cal-grid">' + cells + '</div>' +
      '<div class="od-desk-cal-foot"><button type="button" data-cal-today>Today</button><span>Ctrl+Esc opens Start</span></div>';
    calEl.querySelector('[data-cal-prev]').addEventListener('click', function () { calMonth = new Date(y, m - 1, 1); renderCalendar(); positionCalendar(); });
    calEl.querySelector('[data-cal-next]').addEventListener('click', function () { calMonth = new Date(y, m + 1, 1); renderCalendar(); positionCalendar(); });
    calEl.querySelector('[data-cal-today]').addEventListener('click', function () {
      var n = new Date();
      calMonth = new Date(n.getFullYear(), n.getMonth(), 1);
      renderCalendar();
      positionCalendar();
    });
    calEl.querySelectorAll('[data-cal-day]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + Number(b.getAttribute('data-cal-day')));
        toast(d.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }), 'success');
      });
    });
    updateCalNow();
  }
  function toggleCalendar(force) {
    if (!calEl) return;
    var show = typeof force === 'boolean' ? force : calEl.hidden;
    calEl.hidden = !show;
    if (clockEl) clockEl.classList.toggle('on', show);
    var clockWidget = root ? root.querySelector('.od-widget-clock') : null;
    if (clockWidget) clockWidget.classList.toggle('on', show);
    if (!show) return;
    toggleStart(false);
    if (!calMonth) { var n = new Date(); calMonth = new Date(n.getFullYear(), n.getMonth(), 1); }
    renderCalendar();
    positionCalendar();
  }

  /* ---------- tray: network, volume and lock screen (v9.662) ---------- */
  var VOL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="od-vol-wave" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
  var NET_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.8a15 15 0 0 1 20 0M5.5 12.3a10 10 0 0 1 13 0M9 15.8a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1"/></svg>';
  var NET_OFF_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.8a15 15 0 0 1 20 0M5.5 12.3a10 10 0 0 1 13 0M9 15.8a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1"/><path d="M3 3l18 18"/></svg>';
  function loadVolume() {
    try {
      var o = JSON.parse(localStorage.getItem(VOLUME_KEY) || 'null');
      if (o && typeof o === 'object') {
        if (isFinite(Number(o.level))) volState.level = Math.min(100, Math.max(0, Number(o.level)));
        volState.muted = !!o.muted;
      }
    } catch (e) {}
  }
  function saveVolume() {
    try { localStorage.setItem(VOLUME_KEY, JSON.stringify(volState)); } catch (e) {}
  }
  function updateVolume() {
    if (volBtn) {
      volBtn.innerHTML = VOL_ICON;
      var muted = volState.muted || volState.level === 0;
      volBtn.classList.toggle('muted', muted);
      var wave = volBtn.querySelector('.od-vol-wave');
      if (wave) wave.style.display = muted ? 'none' : '';
      volBtn.setAttribute('aria-label', muted ? 'Volume muted' : 'Volume ' + volState.level + '%');
      volBtn.setAttribute('data-tip', muted ? 'Volume: muted' : 'Volume: ' + volState.level + '%');
    }
    if (volRange) { volRange.value = String(volState.level); volRange.disabled = volState.muted; }
    if (volVal) volVal.textContent = volState.muted ? 'Muted' : volState.level + '%';
    var mute = $('od-desk-vol-mute');
    if (mute) mute.textContent = volState.muted ? 'Unmute' : 'Mute';
  }
  function positionVolume() {
    if (!volPop || volPop.hidden || !volBtn) return;
    placePopover(volPop, dockAnchor(volBtn), popoverPref(), 'end');
  }
  function toggleVolume(force) {
    if (!volPop || lockOn) return;
    var show = typeof force === 'boolean' ? force : volPop.hidden;
    volPop.hidden = !show;
    if (volBtn) volBtn.classList.toggle('on', show);
    if (!show) return;
    toggleStart(false);
    toggleCalendar(false);
    updateVolume();
    positionVolume();
  }
  function updateNet() {
    if (!netBtn) return;
    var on = navigator.onLine !== false;
    netBtn.innerHTML = on ? NET_ICON : NET_OFF_ICON;
    netBtn.classList.toggle('off', !on);
    netBtn.setAttribute('aria-label', on ? 'Network connected' : 'Network offline');
    netBtn.setAttribute('data-tip', on ? 'Network: connected' : 'Network: offline');
    if (netPop && !netPop.hidden) renderNetPop();
  }
  function netInfo() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    return {
      on: navigator.onLine !== false,
      type: c && c.effectiveType ? String(c.effectiveType) : '',
      down: c && isFinite(Number(c.downlink)) ? String(c.downlink) : '',
      rtt: c && isFinite(Number(c.rtt)) ? String(c.rtt) : ''
    };
  }
  function renderNetPop() {
    var n = netInfo();
    if (netState) { netState.textContent = n.on ? 'Connected' : 'Offline'; netState.classList.toggle('off', !n.on); }
    if (netIc) netIc.innerHTML = n.on ? NET_ICON : NET_OFF_ICON;
    if (netName) netName.textContent = n.on ? 'Wi-Fi / local network' : 'No network connection';
    if (netDetail) netDetail.textContent = n.on
      ? 'Online' + (n.type ? ' \u00b7 ' + n.type.toUpperCase() : '')
      : 'Hugin keeps working; live lookups and maps are unavailable.';
    if (netMeta) {
      netMeta.innerHTML = n.on
        ? (n.down ? '<span>Downlink <strong>' + esc(n.down) + ' Mb/s</strong></span>' : '') +
          (n.rtt ? '<span>Latency <strong>' + esc(n.rtt) + ' ms</strong></span>' : '') +
          '<span>Status <strong>online</strong></span>'
        : '<span>Status <strong>offline</strong></span>';
    }
  }
  function positionNet() {
    if (!netPop || netPop.hidden || !netBtn) return;
    placePopover(netPop, dockAnchor(netBtn), popoverPref(), 'end');
  }
  function toggleNet(force) {
    if (!netPop || lockOn) return;
    var show = typeof force === 'boolean' ? force : netPop.hidden;
    netPop.hidden = !show;
    if (netBtn) netBtn.classList.toggle('on', show);
    if (!show) return;
    toggleStart(false);
    toggleCalendar(false);
    toggleVolume(false);
    renderNetPop();
    positionNet();
  }
  function updateLock() {
    if (!lockEl || lockEl.hidden) return;
    var d = new Date();
    if (lockTime) lockTime.textContent = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    if (lockDate) lockDate.textContent = d.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  }
  function lockDesktop() {
    if (!lockEl) return;
    toggleStart(false);
    toggleCalendar(false);
    toggleVolume(false);
    hideCtx();
    lockOn = true;
    lockEl.hidden = false;
    var pinRow = lockEl.querySelector('[data-lock-pin]');
    var unlockBtn = lockEl.querySelector('[data-lock-unlock]');
    var pinInput = lockEl.querySelector('#od-desk-lock-pin');
    if (pinState) {
      if (pinRow) pinRow.hidden = false;
      if (unlockBtn) unlockBtn.hidden = true;
      if (pinInput) {
        pinInput.value = '';
        setTimeout(function () { try { pinInput.focus(); } catch (e) {} }, 30);
      }
    } else {
      if (pinRow) pinRow.hidden = true;
      if (unlockBtn) unlockBtn.hidden = false;
      if (unlockBtn) { try { unlockBtn.focus(); } catch (e) {} }
    }
    updateLock();
  }
  function unlockDesktop() {
    if (!lockEl) return;
    lockOn = false;
    lockEl.hidden = true;
    lockEl.classList.remove('pin-bad');
    var pinInput = lockEl.querySelector('#od-desk-lock-pin');
    if (pinInput) pinInput.value = '';
    if (startBtn) { try { startBtn.focus(); } catch (e) {} }
  }
  function hashPin(pin) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('hugin-os:' + pin)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }).catch(function () { return ''; });
  }
  function loadPin() {
    try { pinState = localStorage.getItem(PIN_KEY) || null; } catch (e) { pinState = null; }
  }
  function setLockPin() {
    if (pinState) {
      window.odAsk('Remove the lock PIN?', { title: 'Lock PIN', okLabel: 'Remove' }).then(function (yes) {
        if (!yes) return;
        pinState = null;
        try { localStorage.removeItem(PIN_KEY); } catch (e) {}
        toast('Lock PIN removed.', 'success');
      });
      return;
    }
    window.odAskPrompt('Choose a lock PIN (4-8 digits):', '', { title: 'Lock PIN', password: true }).then(function (v) {
      if (v == null) return;
      v = String(v).trim();
      if (!/^\d{4,8}$/.test(v)) { window.odSay('The PIN must be 4-8 digits.', { title: 'Lock PIN' }); return; }
      hashPin(v).then(function (h) {
        if (!h) { toast('A PIN is not supported in this browser.', 'warn'); return; }
        pinState = h;
        try { localStorage.setItem(PIN_KEY, h); } catch (e) {}
        toast('Lock PIN set - it is asked for the next time you lock.', 'success');
      });
    });
  }
  function pinError(input) {
    if (input) { input.value = ''; try { input.focus(); } catch (e) {} }
    if (!lockEl) return;
    lockEl.classList.remove('pin-bad');
    void lockEl.offsetWidth;
    lockEl.classList.add('pin-bad');
    setTimeout(function () { lockEl.classList.remove('pin-bad'); }, 450);
    toast('Wrong PIN.', 'warn');
  }
  function tryUnlock() {
    if (!pinState) { unlockDesktop(); return; }
    var input = lockEl ? lockEl.querySelector('#od-desk-lock-pin') : null;
    var v = input ? String(input.value || '').trim() : '';
    if (!/^\d{4,8}$/.test(v)) { pinError(input); return; }
    hashPin(v).then(function (h) {
      if (h && h === pinState) unlockDesktop();
      else pinError(input);
    });
  }

  function minimizeWin(win) {
    if (!win) return;
    var wasFocused = winStack.length && winStack[winStack.length - 1] === win;
    win.hidden = true;
    win.classList.remove('on');
    if (wasFocused) {
      for (var i = winStack.length - 2; i >= 0; i--) {
        if (!winStack[i].hidden) { focusWin(winStack[i]); break; }
      }
    }
    renderTasks();
    refreshWidgets();
    scheduleSave();
  }
  function minimizeAll() {
    if (!root) return;
    Array.prototype.slice.call(root.querySelectorAll('.od-desk-win')).forEach(function (w) {
      if (w.classList.contains('od-space-hidden')) return;
      w.hidden = true;
      w.classList.remove('on');
    });
    renderTasks();
    refreshWidgets();
    scheduleSave();
  }
  function renderTasks() {
    if (!taskStrip || !root) return;
    var wins = Array.prototype.slice.call(root.querySelectorAll('.od-desk-win')).filter(function (w) { return !w.classList.contains('od-space-hidden'); });
    var focused = winStack.length ? winStack[winStack.length - 1] : null;
    /* tab windows already have their own dock button; the strip covers
       minimized windows plus block and folder windows */
    var list = wins.filter(function (w) { return w.hidden || !w.classList.contains('od-desk-win-app'); });
    taskStrip.innerHTML = list.map(function (w) {
      var ic = w.querySelector('.od-desk-win-ic');
      var color = ic ? (ic.style.getPropertyValue('--c') || '#38bdf8') : '#38bdf8';
      var glyph = ic ? ic.innerHTML : '';
      return '<button type="button" class="od-desk-task' + (w.hidden ? ' min' : '') + (w === focused ? ' on' : '') +
        '" data-task="' + esc(w.id) + '" data-tip="' + esc(winLabel(w)) + '">' +
        '<span class="od-desk-task-ic" style="--c:' + esc(color) + '">' + glyph + '</span>' +
        '<span class="od-desk-task-label">' + esc(winLabel(w)) + '</span></button>';
    }).join('');
    taskStrip.hidden = !list.length;
    taskStrip.querySelectorAll('[data-task]').forEach(function (b) {
      var id = b.getAttribute('data-task');
      b.addEventListener('click', function () {
        var w = document.getElementById(id);
        if (!w) return;
        if (w.hidden) { w.hidden = false; focusWin(w); }
        else if (winStack.length && winStack[winStack.length - 1] === w) minimizeWin(w);
        else focusWin(w);
      });
      b.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        var w = document.getElementById(id);
        if (!w) return;
        showCtx(e.clientX, e.clientY, [
          { label: 'Restore', run: function () { w.hidden = false; focusWin(w); } },
          { label: 'Minimize', run: function () { minimizeWin(w); } },
          { sep: true },
          { label: 'Close', danger: true, run: function () { closeWin(w); } }
        ]);
      });
      b.addEventListener('auxclick', function (e) {
        if (e.button !== 1) return;
        var w = document.getElementById(id);
        if (w) closeWin(w);
      });
    });
  }
  function toggleShowDesktop() {
    if (!root) return;
    var wins = Array.prototype.slice.call(root.querySelectorAll('.od-desk-win')).filter(function (w) { return !w.classList.contains('od-space-hidden'); });
    if (!wins.length) { toast('No windows open.', 'warn'); return; }
    var anyVisible = wins.some(function (w) { return !w.hidden; });
    wins.forEach(function (w) { w.hidden = anyVisible; });
    if (!anyVisible) {
      var last = wins[wins.length - 1];
      if (last) focusWin(last);
    }
    renderTasks();
    refreshWidgets();
  }

  /* ---------- Win7-style windows ---------- */
  var winSeq = 0;
  var winStack = [];
  var movedCards = []; /* { card, ph, win } – real modules shown inside windows */
  function openWindow(item) {
    ensure();
    pushRecent(item.tab);
    var id = 'od-win-' + item.tab;
    var win = document.getElementById(id);
    if (win) {
      if (win.classList.contains('od-space-hidden')) { activeSpace = winSpace(win); applySpace(); }
      if (win.hidden) win.hidden = false;
      focusWin(win);
      return;
    }
    var sec = document.getElementById(item.tab);
    var blocks = blocksOf(sec);
    /* keep the hidden tab initialised (map, chart, graph) without leaving the shell */
    if (realSwitchTab && sec && !sec.classList.contains('active')) {
      try { realSwitchTab(item.tab, item.li); } catch (e) {}
    }
    win = document.createElement('div');
    win.className = 'od-desk-win od-desk-win-app';
    win.id = id;
    win._space = activeSpace;
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', item.label);
    var off = (winSeq++) % 6;
    win.style.left = Math.round(70 + off * 34) + 'px';
    win.style.top = Math.round(56 + off * 30) + 'px';
    win.innerHTML =
      '<div class="od-desk-win-bar">' +
        '<span class="od-desk-win-ic" style="--c:' + esc(item.icon.c) + '">' + svg(item.icon.p) + '</span>' +
        '<span class="od-desk-win-title">' + esc(item.label) + '</span>' +
        '<span class="od-desk-win-btns">' +
          '<button type="button" data-win-min aria-label="Minimize">–</button>' +
          '<button type="button" data-win-max aria-label="Maximize">□</button>' +
          '<button type="button" data-win-close aria-label="Close">✕</button>' +
        '</span>' +
      '</div>' +
      '<div class="od-desk-win-body"><p class="od-desk-win-hint">Drag an icon onto the desktop to keep it there; click it on the desktop to open the function.</p><div class="od-desk-win-icons">' +
        (blocks.length ? blocks.map(function (b, i) {
          var bc = blockColor(item.tab, i);
          return '<button type="button" class="od-desk-mod" data-block="' + i + '" style="--c:' + esc(bc) + '">' +
            '<span class="od-desk-mod-ic">' + svg(blockIcon(b.label)) + '</span><span>' + esc(b.label) + '</span></button>';
        }).join('') : '<p class="od-desk-win-empty">No blocks in this tab yet.</p>') +
      '</div></div>';
    root.appendChild(win);
    win.querySelector('[data-win-close]').addEventListener('click', function () { closeWin(win); });
    win.querySelector('[data-win-min]').addEventListener('click', function () { minimizeWin(win); });
    win.querySelector('[data-win-max]').addEventListener('click', function () { toggleMax(win); });
    win.addEventListener('pointerdown', function () { focusWin(win); });
    win.querySelectorAll('[data-block]').forEach(function (b) {
      var idx = Number(b.getAttribute('data-block'));
      var blk = blocks[idx];
      var col = blockColor(item.tab, idx);
      b.setAttribute('draggable', 'true');
      b.addEventListener('click', function () {
        openBlock(blk.el, item.tab, blk.label, col);
      });
      b.addEventListener('dragstart', function (e) {
        var payload = { tab: item.tab, label: blk.label, color: col };
        try {
          e.dataTransfer.setData('application/x-od-block', JSON.stringify(payload));
          e.dataTransfer.setData('text/plain', blk.label);
          e.dataTransfer.effectAllowed = 'copy';
        } catch (err) {}
        root.classList.add('od-drop-active');
      });
      b.addEventListener('dragend', function () {
        root.classList.remove('od-drop-active');
        wallEl.classList.remove('od-drop-target');
      });
    });
    makeDrag(win, win.querySelector('.od-desk-win-bar'));
    makeResizable(win);
    focusWin(win);
    updateDockState();
  }
  function focusWin(win) {
    winStack = winStack.filter(function (w) { return w.isConnected; });
    winStack = winStack.filter(function (w) { return w !== win; });
    winStack.push(win);
    /* capped so the Start menu, switcher and dialogs always stay on top;
       "always on top" windows sort above the rest of the stack */
    var ordered = winStack.filter(function (w) { return !w._ontop; }).concat(winStack.filter(function (w) { return w._ontop; }));
    ordered.forEach(function (w, i) { w.style.zIndex = String(5 + Math.min(i, 50)); });
    var top = winStack[winStack.length - 1];
    winStack.forEach(function (w) { w.classList.toggle('on', w === top); });
    updateWinChrome(win);
    updateDockState();
    scheduleSave();
  }
  function toggleOntop(win) {
    if (!win) return;
    win._ontop = !win._ontop;
    win.classList.toggle('ontop', !!win._ontop);
    focusWin(win);
    toast(win._ontop ? 'Window kept on top.' : 'Window no longer on top.', 'success');
  }
  function setWinOpacity(win, pct) {
    if (!win) return;
    win._opacity = pct;
    win.style.opacity = pct < 100 ? String(pct / 100) : '';
    toast('Window opacity: ' + pct + '%.', 'success');
  }
  function restoreWin(win) {
    for (var i = movedCards.length - 1; i >= 0; i--) {
      var m = movedCards[i];
      if (m.win !== win) continue;
      if (m.ph && m.ph.parentNode) {
        m.ph.parentNode.insertBefore(m.card, m.ph);
        m.ph.remove();
      }
      movedCards.splice(i, 1);
    }
  }
  function closeWin(win) {
    Object.keys(folderWins).forEach(function (k) { if (folderWins[k] === win) delete folderWins[k]; });
    winStack = winStack.filter(function (w) { return w !== win; });
    restoreWin(win);
    win.remove();
    var top = winStack.length ? winStack[winStack.length - 1] : null;
    winStack.forEach(function (w) { w.classList.toggle('on', w === top); });
    updateDockState();
    scheduleSave();
  }
  /* ---------- window session persistence (v9.662) ---------- */
  function winKind(win) {
    if (!win) return null;
    if (win.classList.contains('od-desk-win-app')) return { kind: 'app', key: win.id.replace(/^od-win-/, '') };
    if (win.classList.contains('od-desk-win-block')) {
      var m = movedCards.filter(function (x) { return x.win === win; })[0];
      return m ? { kind: 'block', key: m.tab + '|' + m.label } : null;
    }
    if (win.id === 'od-win-explorer') return { kind: 'explorer', key: 'computer' };
    var fk = Object.keys(folderWins).filter(function (k) { return folderWins[k] === win; })[0];
    return fk ? { kind: 'folder', key: fk } : null;
  }
  function saveSession() {
    if (!root || root.hidden || restoringSession) return;
    var wins = Array.prototype.slice.call(root.querySelectorAll('.od-desk-win'));
    if (!wins.length) {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
      return;
    }
    var data = wins.map(function (w) {
      var k = winKind(w);
      if (!k) return null;
      var r = w.getBoundingClientRect();
      return {
        kind: k.kind,
        key: k.key,
        left: Math.round(r.left),
        top: Math.round(r.top),
        width: Math.round(r.width),
        height: Math.round(r.height),
        hidden: !!w.hidden,
        space: winSpace(w),
        snap: w.classList.contains('od-snap-left') ? 'left' : w.classList.contains('od-snap-right') ? 'right' : w.classList.contains('od-snap-max') ? 'max' : '',
        z: winStack.indexOf(w)
      };
    }).filter(Boolean).sort(function (a, b) { return a.z - b.z; });
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ v: 1, at: Date.now(), wins: data })); } catch (e) {}
  }
  function scheduleSave() {
    if (restoringSession) return;
    clearTimeout(sessionTimer);
    sessionTimer = setTimeout(saveSession, 250);
  }
  function applyWinGeom(win, g) {
    var maxW = window.innerWidth - 16, maxH = window.innerHeight - 16;
    win.style.width = Math.round(Math.max(320, Math.min(Number(g.width) || 720, maxW))) + 'px';
    win.style.height = Math.round(Math.max(200, Math.min(Number(g.height) || 470, maxH))) + 'px';
    win.style.left = Math.round(Math.max(0, Math.min(Number(g.left) || 60, window.innerWidth - 120))) + 'px';
    win.style.top = Math.round(Math.max(0, Math.min(Number(g.top) || 60, window.innerHeight - 90))) + 'px';
  }
  function restoreSession() {
    var data = null;
    try { data = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) {}
    if (!data || !Array.isArray(data.wins) || !data.wins.length) return;
    restoringSession = true;
    var n = 0;
    try {
      data.wins.slice(0, 8).forEach(function (s) {
        var win = null;
        if (s.kind === 'app') {
          var item = tabItems().filter(function (it) { return it.tab === s.key; })[0];
          if (!item) return;
          openWindow(item);
          win = document.getElementById('od-win-' + s.key);
        } else if (s.kind === 'block') {
          var parts = String(s.key).split('|');
          var tab = parts.shift(), label = parts.join('|');
          var ref = blockRefs().filter(function (r) { return r.tab === tab && r.label === label; })[0] ||
                    blockRefs().filter(function (r) { return r.label === label; })[0];
          if (!ref) return;
          openBlock(ref.el, ref.tab, ref.label, ref.color);
          var m = movedCards.filter(function (x) { return x.win && x.tab === ref.tab && x.label === ref.label; })[0];
          win = m ? m.win : null;
        } else if (s.kind === 'folder') {
          if (!folderById(s.key)) return;
          openFolderById(s.key);
          win = folderWins[s.key] || null;
        } else if (s.kind === 'explorer') {
          openExplorer();
          win = document.getElementById('od-win-explorer');
        }
        if (!win) return;
        win._space = isFinite(Number(s.space)) ? Number(s.space) : 1;
        applyWinGeom(win, s);
        if (s.snap) snapWin(win, s.snap);
        win.hidden = !!s.hidden;
        if (win.hidden) win.classList.remove('on');
        n++;
      });
    } finally { restoringSession = false; }
    applySpace();
    if (n) {
      var top = null;
      for (var i = winStack.length - 1; i >= 0; i--) if (!winStack[i].hidden) { top = winStack[i]; break; }
      winStack.forEach(function (w) { w.classList.toggle('on', w === top); });
      renderTasks();
      toast(n + ' window' + (n === 1 ? '' : 's') + ' restored from your last desktop session.', 'success');
    }
  }
  function makeDrag(win, bar) {
    bar.addEventListener('dblclick', function (e) {
      if (e.target.closest('button')) return;
      toggleMax(win);
    });
    bar.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      var r = win.getBoundingClientRect();
      var pre = { left: r.left, top: r.top, width: r.width, height: r.height };
      var ox = e.clientX - r.left, oy = e.clientY - r.top;
      var startX = e.clientX, startY = e.clientY, moved = false;
      win.classList.add('dragging');
      function move(ev) {
        if (!moved) {
          if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) < 3) return;
          moved = true;
          if (win.classList.contains('od-snapped')) {
            var p = win._odPrev || {};
            win.classList.remove('od-snapped', 'od-snap-left', 'od-snap-right', 'od-snap-max', 'max');
            if (p.width) {
              win.style.left = p.left; win.style.top = p.top;
              win.style.width = p.width; win.style.height = p.height;
              var nr = win.getBoundingClientRect();
              ox = Math.min(Math.max(24, ox), Math.max(24, nr.width - 24));
              oy = Math.min(Math.max(10, oy), Math.max(10, nr.height - 10));
              r = nr;
              pre = { left: nr.left, top: nr.top, width: nr.width, height: nr.height };
            }
            win._odPrev = null;
          }
        }
        var x = Math.max(0, Math.min(ev.clientX - ox, window.innerWidth - win.offsetWidth));
        var y = Math.max(0, Math.min(ev.clientY - oy, window.innerHeight - 90));
        win.style.left = Math.round(x) + 'px';
        win.style.top = Math.round(y) + 'px';
        showAero(aeroTarget(ev.clientX, ev.clientY));
        if (binEl) binEl.classList.toggle('over', overBin(ev.clientX, ev.clientY));
      }
      function up(ev) {
        win.classList.remove('dragging');
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        showAero(null);
        if (binEl) binEl.classList.remove('over');
        var side = ev && moved ? aeroTarget(ev.clientX, ev.clientY) : null;
        if (side) snapWin(win, side, pre);
        else if (ev && overBin(ev.clientX, ev.clientY)) closeWin(win);
        else if (moved) scheduleSave();
      }
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
      e.preventDefault();
    });
  }

  function makeResizable(win) {
    var dirs = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    dirs.forEach(function (dir) {
      if (win.querySelector('[data-rz="' + dir + '"]')) return;
      var h = document.createElement('span');
      h.className = 'od-desk-win-rz od-rz-' + dir;
      h.setAttribute('data-rz', dir);
      h.setAttribute('aria-hidden', 'true');
      if (dir === 'se') h.setAttribute('data-win-grip', '');
      win.appendChild(h);
    });
    win.querySelectorAll('[data-rz]').forEach(function (h) {
      h.addEventListener('pointerdown', function (e) {
        if (win.classList.contains('od-snapped')) return;
        e.preventDefault();
        e.stopPropagation();
        var dir = h.getAttribute('data-rz');
        var r = win.getBoundingClientRect();
        var sx = e.clientX, sy = e.clientY, sl = r.left, st = r.top, sw = r.width, sh = r.height;
        win.classList.add('resizing');
        function move(ev) {
          var dx = ev.clientX - sx, dy = ev.clientY - sy;
          var l = sl, t = st, w = sw, hh = sh;
          if (dir.indexOf('e') >= 0) w = sw + dx;
          if (dir.indexOf('s') >= 0) hh = sh + dy;
          if (dir.indexOf('w') >= 0) { w = sw - dx; l = sl + dx; }
          if (dir.indexOf('n') >= 0) { hh = sh - dy; t = st + dy; }
          var MINW = 320, MINH = 200;
          if (w < MINW) { if (dir.indexOf('w') >= 0) l -= (MINW - w); w = MINW; }
          if (hh < MINH) { if (dir.indexOf('n') >= 0) t -= (MINH - hh); hh = MINH; }
          l = Math.max(0, Math.min(l, window.innerWidth - 80));
          t = Math.max(0, Math.min(t, window.innerHeight - 60));
          w = Math.min(w, window.innerWidth - l - 8);
          hh = Math.min(hh, window.innerHeight - t - 8);
          win.style.left = Math.round(l) + 'px';
          win.style.top = Math.round(t) + 'px';
          win.style.width = Math.round(w) + 'px';
          win.style.height = Math.round(hh) + 'px';
        }
        function up() {
          win.classList.remove('resizing');
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          scheduleSave();
        }
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
      });
    });
  }

  function openBlock(card, tab, label, color) {
    ensure();
    var existing = movedCards.filter(function (m) { return m.card === card; })[0];
    if (existing) { if (existing.win.hidden) existing.win.hidden = false; focusWin(existing.win); return; }
    if (card.tagName === 'DETAILS') card.open = true;
    var ph = document.createComment('od-desk-slot');
    if (card.parentNode) card.parentNode.insertBefore(ph, card);
    var win = document.createElement('div');
    win.className = 'od-desk-win od-desk-win-block';
    win.id = 'od-win-block-' + (++taskSeq);
    win._space = activeSpace;
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', label);
    var off = (winSeq++) % 6;
    win.style.left = Math.round(110 + off * 34) + 'px';
    win.style.top = Math.round(90 + off * 30) + 'px';
    var bar = document.createElement('div');
    bar.className = 'od-desk-win-bar';
    bar.innerHTML = '<span class="od-desk-win-ic" style="--c:' + esc(color) + '">' + svg(blockIcon(label)) + '</span>' +
      '<span class="od-desk-win-title">' + esc(label) + '</span>' +
      '<span class="od-desk-win-btns">' +
        '<button type="button" data-win-min aria-label="Minimize">–</button>' +
        '<button type="button" data-win-max aria-label="Maximize">□</button>' +
        '<button type="button" data-win-close aria-label="Close">✕</button>' +
      '</span>';
    var body = document.createElement('div');
    body.className = 'od-desk-win-body od-desk-win-content';
    body.appendChild(card);
    win.appendChild(bar);
    win.appendChild(body);
    root.appendChild(win);
    win.querySelector('[data-win-close]').addEventListener('click', function () { closeWin(win); });
    win.querySelector('[data-win-min]').addEventListener('click', function () { minimizeWin(win); });
    win.querySelector('[data-win-max]').addEventListener('click', function () { toggleMax(win); });
    win.addEventListener('pointerdown', function () { focusWin(win); });
    makeDrag(win, bar);
    makeResizable(win);
    movedCards.push({ card: card, ph: ph, win: win, tab: tab, label: label });
    focusWin(win);
    refreshWidgets();
  }

  function ensure() {
    if (built) return;
    built = true;
    root = document.createElement('div');
    root.id = 'od-desktop';
    root.hidden = true;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Desktop');
    root.innerHTML =
      '<div class="od-desk-wall"><div class="od-desk-brand">HUGIN<span>OS</span></div>' +
        '<div class="od-desk-widgets" id="od-desk-widgets" aria-label="Desktop widgets">' +
          '<button type="button" class="od-widget od-widget-clock" data-widget-go="clock" data-tip="Time - open the calendar"><span class="od-widget-k">Time</span><strong data-w-clock>--:--</strong><span class="od-widget-sub" data-w-date></span></button>' +
          '<button type="button" class="od-widget od-widget-cases" data-widget-go="cases" data-tip="Cases - open case management"><span class="od-widget-k">Cases</span><strong data-w-cases>0</strong><span class="od-widget-sub" data-w-case>No cases yet</span></button>' +
          '<button type="button" class="od-widget od-widget-wins" data-widget-go="wins" data-tip="Windows - manage virtual desktops"><span class="od-widget-k">Windows</span><strong data-w-wins>0</strong><span class="od-widget-sub" data-w-winsub>No windows open</span></button>' +
        '</div>' +
        '<div class="od-desk-shortcuts" id="od-desk-shortcuts"></div>' +
        '<div class="od-desk-folders" id="od-desk-folders"></div>' +
        '<div class="od-desk-bin" id="od-desk-bin" role="button" tabindex="0" aria-label="Recycle Bin. Drag a shortcut or window here to send the function back to its category.">' +
          '<span class="od-desk-bin-ic">' + svg('<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v5M14 11v5"/>') + '</span>' +
          '<span class="od-desk-bin-label">Recycle Bin</span>' +
        '</div>' +
        '<div class="od-desk-drop-hint">Drop to add to the desktop</div>' +
        '<div class="od-desk-topright">' +
          '<button type="button" class="od-desk-exit" id="od-desk-exit" aria-label="Exit desktop">✕</button></div>' +
      '</div>' +
      '<div class="od-desk-snap" id="od-desk-snap" hidden>' +
        '<span data-side="left" aria-hidden="true"></span><span data-side="right" aria-hidden="true"></span>' +
        '<span data-side="top" aria-hidden="true"></span><span data-side="bottom" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="od-desk-aero" id="od-desk-aero" hidden aria-hidden="true"></div>' +
      '<div class="od-desk-notif" id="od-desk-notif" role="region" aria-label="Notifications" hidden></div>' +
      '<div class="od-desk-switcher" id="od-desk-switcher" hidden></div>' +
      '<div class="od-desk-dock side-bottom" id="od-desk-dock" role="toolbar" aria-label="Taskbar">' +
        '<div class="od-desk-dock-icons" id="od-desk-icons"></div>' +
        '<div class="od-desk-tasks" id="od-desk-tasksbar" role="group" aria-label="Open windows" hidden></div>' +
        '<div class="od-desk-spaces" id="od-desk-spaces" role="group" aria-label="Virtual desktops"></div>' +
        '<button type="button" class="od-desk-showdesk" id="od-desk-showdesk" aria-label="Show desktop" data-tip="Show desktop"></button>' +
      '</div>' +
      '<div class="od-desk-start-menu" id="od-desk-start" role="dialog" aria-label="Start" hidden>' +
        '<div class="od-desk-start-head"><span>Hugin OS</span><span class="od-desk-start-ver">OS v' + esc(OS_VERSION) + '</span></div>' +
        '<div class="od-desk-start-body">' +
          '<div class="od-desk-start-main">' +
            '<div class="od-desk-start-block" id="od-desk-start-recent-wrap" hidden>' +
              '<div class="od-desk-start-h">Recent</div>' +
              '<div class="od-desk-start-list" id="od-desk-start-recent"></div>' +
            '</div>' +
            '<div class="od-desk-start-block" id="od-desk-start-apps-wrap">' +
              '<div class="od-desk-start-h">Apps</div>' +
              '<div class="od-desk-start-list" id="od-desk-start-apps"></div>' +
            '</div>' +
            '<div class="od-desk-start-block" id="od-desk-start-results-wrap" hidden>' +
              '<div class="od-desk-start-h">Search results</div>' +
              '<div class="od-desk-start-list" id="od-desk-start-results"></div>' +
            '</div>' +
            '<div class="od-desk-start-search">' +
              '<input id="od-desk-start-search" type="search" autocomplete="off" spellcheck="false" placeholder="Search apps and functions" aria-label="Search apps and functions">' +
            '</div>' +
          '</div>' +
          '<div class="od-desk-start-side" id="od-desk-start-side"></div>' +
        '</div>' +
      '</div>' +
      '<div class="od-desk-cal" id="od-desk-cal" role="dialog" aria-label="Date and time" hidden></div>' +
      '<div class="od-desk-peek" id="od-desk-peek" role="dialog" aria-label="Window preview" hidden></div>' +
      '<div class="od-desk-lock" id="od-desk-lock" hidden>' +
        '<div class="od-desk-lock-inner">' +
          '<div class="od-desk-lock-time" data-lock-time>--:--</div>' +
          '<div class="od-desk-lock-date" data-lock-date></div>' +
          '<div class="od-desk-lock-brand">HUGIN<span>OS</span> <small>OS v' + esc(OS_VERSION) + '</small></div>' +
          '<button type="button" class="od-desk-lock-unlock" data-lock-unlock>Click or press Enter to unlock</button>' +
          '<div class="od-desk-lock-pin" data-lock-pin hidden>' +
            '<input type="password" id="od-desk-lock-pin" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN" aria-label="Lock PIN">' +
            '<button type="button" data-lock-ok>Unlock</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="od-desk-ctx" id="od-desk-ctx" role="menu" hidden></div>';
    document.body.appendChild(root);
    dockIcons = $('od-desk-icons');
    dockEl = $('od-desk-dock');
    clockEl = $('od-desk-clock');
    wallEl = root.querySelector('.od-desk-wall');
    shortcutsEl = $('od-desk-shortcuts');
    foldersEl = $('od-desk-folders');
    ctxEl = $('od-desk-ctx');
    binEl = $('od-desk-bin');
    loadBinPos();
    applyBinPos();
    bindBinDrag();
    widgetsEl = $('od-desk-widgets');
    aeroEl = $('od-desk-aero');
    switcherEl = $('od-desk-switcher');
    switcherBtn = $('od-desk-tasks');
    notifBtn = $('od-desk-notif-btn');
    notifPanel = $('od-desk-notif');
    notifBadge = $('od-desk-notif-badge');
    spacesEl = $('od-desk-spaces');
    peekEl = $('od-desk-peek');
    startEl = $('od-desk-start');
    startBtn = $('od-desk-start-btn');
    startSearch = $('od-desk-start-search');
    startApps = $('od-desk-start-apps');
    startAppsWrap = $('od-desk-start-apps-wrap');
    startRecent = $('od-desk-start-recent');
    startRecentWrap = $('od-desk-start-recent-wrap');
    startResults = $('od-desk-start-results');
    startResultsWrap = $('od-desk-start-results-wrap');
    startSide = $('od-desk-start-side');
    taskStrip = $('od-desk-tasksbar');
    showDeskBtn = $('od-desk-showdesk');
    calEl = $('od-desk-cal');
    volBtn = $('od-desk-vol');
    volPop = $('od-desk-vol-pop');
    volRange = $('od-desk-vol-range');
    volVal = $('od-desk-vol-val');
    netBtn = $('od-desk-net');
    netPop = $('od-desk-net-pop');
    netState = $('od-desk-net-state');
    netName = $('od-desk-net-name');
    netDetail = $('od-desk-net-detail');
    netMeta = $('od-desk-net-meta');
    netIc = $('od-desk-net-ic');
    lockEl = $('od-desk-lock');
    lockTime = lockEl.querySelector('[data-lock-time]');
    lockDate = lockEl.querySelector('[data-lock-date]');
    function binSummary() {
      var ns = shortcuts.length, nf = folders.length;
      return (ns ? ns + ' shortcut' + (ns === 1 ? '' : 's') : 'No shortcuts') +
        (nf ? ' and ' + nf + ' categor' + (nf === 1 ? 'y' : 'ies') : '') +
        ' on the desktop. Drag one here to remove it.';
    }
    binEl.addEventListener('dblclick', function () { toast(binSummary(), 'success'); });
    binEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toast(binSummary(), 'success'); }
    });
    loadShortcuts();
    loadFolders();
    loadDock();
    loadWallpaper();
    applyWallpaper();
    loadRecent();
    loadLook();
    applyLook();
    loadPin();
    loadThemes();
    loadSpaces();
    renderSpaces();
    bindDockDrag();
    if (widgetsEl) widgetsEl.hidden = dockState.widgets === false;
    applyWidgets();
    hookToasts();
    if (switcherBtn) switcherBtn.addEventListener('click', function () {
      if (switcherEl && !switcherEl.hidden) closeSwitcher(); else openSwitcher(false);
    });
    if (notifBtn) notifBtn.addEventListener('click', function () { toggleNotifs(); });
    if (startBtn) startBtn.addEventListener('click', function () { toggleStart(); });
    if (startSearch) {
      startSearch.addEventListener('input', renderStartResults);
      startSearch.addEventListener('keydown', function (e) {
        var hasQuery = !!startSearch.value.trim();
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (hasQuery) moveStartSel(1); else moveStartAppSel(1);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (hasQuery) moveStartSel(-1); else moveStartAppSel(-1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (hasQuery) activateStartSel();
          else {
            var on = startApps && startApps.querySelector('[data-start-tab].on');
            if (on) on.click();
          }
        } else if (e.key === 'Escape') { e.preventDefault(); toggleStart(false); startBtn && startBtn.focus(); }
      });
    }
    if (clockEl) clockEl.addEventListener('click', function () { toggleCalendar(); });
    Array.prototype.forEach.call(root.querySelectorAll('[data-widget-go]'), function (b) {
      b.addEventListener('click', function () {
        var go = b.getAttribute('data-widget-go');
        if (go === 'clock') toggleCalendar();
        else if (go === 'cases') {
          var cw = tabItems().filter(function (it) { return it.tab === 'case-tab'; })[0];
          if (cw) openWindow(cw); else toast('Case management is not available.', 'warn');
        } else if (go === 'wins') showSpacesDialog();
      });
    });
    if (calEl) calEl.addEventListener('keydown', function (e) {
      if (!(String(e.key).indexOf('Arrow') === 0 || e.key === 'Home' || e.key === 'End')) return;
      var days = Array.prototype.slice.call(calEl.querySelectorAll('[data-cal-day]'));
      var i = days.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var n = i;
      if (e.key === 'ArrowLeft') n = i - 1;
      else if (e.key === 'ArrowRight') n = i + 1;
      else if (e.key === 'ArrowUp') n = i - 7;
      else if (e.key === 'ArrowDown') n = i + 7;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = days.length - 1;
      n = Math.max(0, Math.min(days.length - 1, n));
      days[n].focus();
    });
    if (showDeskBtn) showDeskBtn.addEventListener('click', toggleShowDesktop);
    loadVolume();
    updateVolume();
    updateNet();
    if (netBtn) netBtn.addEventListener('click', function () { toggleNet(); });
    var netRefresh = $('od-desk-net-refresh');
    if (netRefresh) netRefresh.addEventListener('click', function () { renderNetPop(); toast('Network status refreshed.', 'success'); });
    var netStart = $('od-desk-net-start');
    if (netStart) netStart.addEventListener('click', function () { toggleNet(false); toggleStart(true); });
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
    if (volBtn) volBtn.addEventListener('click', function () { toggleVolume(); });
    if (volRange) volRange.addEventListener('input', function () {
      volState.level = Number(volRange.value);
      volState.muted = false;
      saveVolume();
      updateVolume();
    });
    var volMute = $('od-desk-vol-mute');
    if (volMute) volMute.addEventListener('click', function () {
      volState.muted = !volState.muted;
      saveVolume();
      updateVolume();
    });
    if (lockEl) {
      lockEl.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('[data-lock-ok]')) { tryUnlock(); return; }
        if (e.target.closest && e.target.closest('#od-desk-lock-pin')) return;
        if (pinState) return; /* a PIN cannot be bypassed by clicking */
        unlockDesktop();
      });
    }
    document.addEventListener('pointerdown', function (e) {
      if (ctxEl && !ctxEl.hidden && !ctxEl.contains(e.target)) hideCtx();
      if (notifPanel && !notifPanel.hidden && !notifPanel.contains(e.target) && !(notifBtn && notifBtn.contains(e.target))) toggleNotifs(false);
      if (switcherEl && !switcherEl.hidden && !switcherEl.contains(e.target) && !(switcherBtn && switcherBtn.contains(e.target))) closeSwitcher();
      if (startEl && !startEl.hidden && !startEl.contains(e.target) && !(startBtn && startBtn.contains(e.target))) toggleStart(false);
      if (calEl && !calEl.hidden && !calEl.contains(e.target) && !(clockEl && clockEl.contains(e.target)) && !(e.target.closest && e.target.closest('.od-widget-clock'))) toggleCalendar(false);
      if (volPop && !volPop.hidden && !volPop.contains(e.target) && !(volBtn && volBtn.contains(e.target))) toggleVolume(false);
      if (peekEl && !peekEl.hidden && !peekEl.contains(e.target) && !(e.target.closest && e.target.closest('.od-desk-icon'))) hidePeek();
      if (netPop && !netPop.hidden && !netPop.contains(e.target) && !(netBtn && netBtn.contains(e.target))) toggleNet(false);
    }, true);
    window.addEventListener('resize', function () {
      positionStart();
      positionCalendar();
      positionVolume();
      positionNet();
      positionPeek();
    });
    wallEl.addEventListener('pointerdown', startMarquee);
    wallEl.addEventListener('contextmenu', function (e) {
      if (e.target.closest('.od-desk-win') || e.target.closest('.od-desk-bin') || e.target.closest('.od-desk-topright') || e.target.closest('.od-desk-brand')) return;
      var folderEl = e.target.closest ? e.target.closest('.od-desk-folder') : null;
      var scEl = e.target.closest ? e.target.closest('.od-desk-shortcut') : null;
      e.preventDefault();
      hideCtx();
      if (folderEl) showFolderMenu(folderEl.getAttribute('data-folder-id'), e.clientX, e.clientY);
      else if (scEl) showShortcutMenu(Number(scEl.getAttribute('data-sc')), e.clientX, e.clientY);
      else showNewFolderMenu(e.clientX, e.clientY);
    });
    wallEl.addEventListener('dragover', function (e) {
      if (!root.classList.contains('od-drop-active')) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch (err) {}
      wallEl.classList.add('od-drop-target');
    });
    wallEl.addEventListener('dragleave', function (e) {
      if (e.target === wallEl || !wallEl.contains(e.relatedTarget)) wallEl.classList.remove('od-drop-target');
    });
    wallEl.addEventListener('drop', function (e) {
      e.preventDefault();
      wallEl.classList.remove('od-drop-target');
      root.classList.remove('od-drop-active');
      var d = readPayload(e);
      if (!d) return;
      var r = wallEl.getBoundingClientRect();
      var x = Math.min(.9, Math.max(.02, (e.clientX - r.left) / r.width));
      var y = Math.min(.74, Math.max(.04, (e.clientY - r.top) / r.height));
      if (d.fromFolder) {
        var it = takeItemFromFolder(d.fromFolder, d.tab, d.label);
        if (it) addShortcut(it.tab, it.label, it.color, x, y);
        return;
      }
      addShortcut(d.tab, d.label, d.color, x, y);
    });
    binEl.addEventListener('dragover', function (e) {
      if (!root.classList.contains('od-drop-active')) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'move'; } catch (err) {}
      binEl.classList.add('over');
    });
    binEl.addEventListener('dragleave', function () { binEl.classList.remove('over'); });
    binEl.addEventListener('drop', function (e) {
      e.preventDefault();
      binEl.classList.remove('over');
      root.classList.remove('od-drop-active');
      var d = readPayload(e);
      if (d && d.fromFolder) {
        takeItemFromFolder(d.fromFolder, d.tab, d.label);
        toast('Removed from the category; the function is back in its tab.', 'success');
      }
    });
    document.addEventListener('dragend', function () {
      root.classList.remove('od-drop-active');
      if (wallEl) wallEl.classList.remove('od-drop-target');
      if (binEl) binEl.classList.remove('over');
    });
    $('od-desk-exit').addEventListener('click', function () { close(); });
    document.addEventListener('keydown', function (e) {
      if (root.hidden) return;
      if (lockOn) {
        if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); }
        else if (e.key === 'Escape' && !pinState) { e.preventDefault(); unlockDesktop(); }
        return;
      }
      var topWin = winStack.length ? winStack[winStack.length - 1] : null;
      if (e.ctrlKey && e.key === 'Escape') {
        e.preventDefault();
        toggleStart(true);
        return;
      }
      if (e.altKey && (e.key === 'F4' || e.code === 'F4')) {
        e.preventDefault();
        if (startEl && !startEl.hidden) toggleStart(false);
        else if (calEl && !calEl.hidden) toggleCalendar(false);
        else if (topWin) closeWin(topWin);
        else close();
        return;
      }
      if (e.altKey && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault();
        if (topWin) winSystemMenu(topWin);
        return;
      }
      if (e.ctrlKey && e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        var spIdx = spaces.map(function (sp) { return sp.id; }).indexOf(activeSpace);
        var spNext = (spIdx + (e.key === 'ArrowRight' ? 1 : -1) + spaces.length) % spaces.length;
        setSpace(spaces[spNext].id);
        return;
      }
      if (e.metaKey && !e.ctrlKey && !e.altKey) {
        var mk = String(e.key || '').toLowerCase();
        if (mk === 'd') { e.preventDefault(); metaCombo = true; toggleShowDesktop(); return; }
        if (mk === 'm') { e.preventDefault(); metaCombo = true; minimizeAll(); return; }
        if (mk === 'l') { e.preventDefault(); metaCombo = true; lockDesktop(); return; }
        if (mk === 'tab') { e.preventDefault(); metaCombo = true; openSwitcher(true); return; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          metaCombo = true;
          if (!topWin) return;
          e.preventDefault();
          if (e.key === 'ArrowLeft') snapWin(topWin, 'left');
          else if (e.key === 'ArrowRight') snapWin(topWin, 'right');
          else if (e.key === 'ArrowUp') snapWin(topWin, 'max');
          else if (topWin.classList.contains('od-snapped')) snapWin(topWin, 'toggle');
          else minimizeWin(topWin);
          return;
        }
      }
      if (e.altKey && (e.code === 'Backquote' || e.key === '`' || e.key === 'Tab')) {
        e.preventDefault();
        openSwitcher(true);
        return;
      }
      if (switcherEl && !switcherEl.hidden) {
        var list = switchTargets();
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'Tab') {
          e.preventDefault();
          if (list.length) { switchIdx = (switchIdx + 1) % list.length; renderSwitcher(); }
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (list.length) { switchIdx = (switchIdx - 1 + list.length) % list.length; renderSwitcher(); }
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); applySwitcher(switchIdx); return; }
        if (e.key === 'Escape') { e.preventDefault(); closeSwitcher(); return; }
      }
      var ae = document.activeElement;
      var inWin = ae && ae.closest && ae.closest('.od-desk-win, .od-desk-dialog, .od-desk-start-menu, .od-desk-cal, .od-desk-ctx, .od-desk-lock, .od-desk-vol-pop');
      var onDesk = !inWin && (!ae || ae === document.body || ae === root || (ae.closest && ae.closest('.od-desk-wall')));
      if (onDesk && !e.ctrlKey && !e.altKey && !e.metaKey) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          deskNav({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]);
          return;
        }
        if ((e.key === 'Delete' || e.key === 'Backspace') && deskSel.length) {
          e.preventDefault();
          deskDeleteSelection();
          return;
        }
      }
      if (onDesk && e.ctrlKey && !e.altKey && !e.metaKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        setSel(deskIconEls().map(selOfEl).filter(Boolean));
        return;
      }
      if (e.key === 'Escape') {
        if (startEl && !startEl.hidden) { toggleStart(false); return; }
        if (calEl && !calEl.hidden) { toggleCalendar(false); return; }
        if (volPop && !volPop.hidden) { toggleVolume(false); return; }
        if (netPop && !netPop.hidden) { toggleNet(false); return; }
        if (notifPanel && !notifPanel.hidden) { toggleNotifs(false); return; }
        if (ctxEl && !ctxEl.hidden) { hideCtx(); return; }
        if (winStack.length) closeWin(winStack[winStack.length - 1]);
        else close();
      }
    });
    document.addEventListener('keyup', function (e) {
      if (e.key === 'Alt' && switchAlt) commitSwitcher();
      if (e.key === 'Meta') {
        if (!metaCombo && !e.ctrlKey && !e.altKey && !e.shiftKey && !root.hidden) toggleStart();
        metaCombo = false;
      }
    });
    tickClock();
    setInterval(tickClock, 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tickClock(); });
  }

  function open() {
    ensure();
    root.hidden = false;
    document.body.classList.add('od-desktop-open');
    if (toggleBtn) { toggleBtn.classList.add('od-desktop-on'); toggleBtn.setAttribute('aria-pressed', 'true'); }
    applyDockSide();
    applyWallpaper();
    toggleStart(false);
    toggleCalendar(false);
    toggleVolume(false);
    toggleNet(false);
    unlockDesktop();
    renderItems();
    renderShortcuts();
    renderFolders();
    hookToasts();
    if (widgetsEl) widgetsEl.hidden = dockState.widgets === false;
    applyWidgets();
    if (notifPanel) notifPanel.hidden = true;
    if (root) root.classList.remove('od-notif-open');
    closeSwitcher();
    updateNet();
    updateVolume();
    refreshWidgets();
    restoreSession();
    applySpace();
  }
  function close() {
    if (!root) return;
    saveSession();
    cancelDialogs();
    if (notifPanel) notifPanel.hidden = true;
    if (root) root.classList.remove('od-notif-open');
    if (aeroEl) aeroEl.hidden = true;
    closeSwitcher();
    toggleStart(false);
    toggleCalendar(false);
    toggleVolume(false);
    toggleNet(false);
    unlockDesktop();
    clearSel();
    Array.prototype.slice.call(root.querySelectorAll('.od-desk-win')).forEach(closeWin);
    root.hidden = true;
    document.body.classList.remove('od-desktop-open');
    if (toggleBtn) { toggleBtn.classList.remove('od-desktop-on'); toggleBtn.setAttribute('aria-pressed', 'false'); }
  }
  function toggle() {
    ensure();
    if (root.hidden) open(); else close();
  }

  function init() {
    hookToasts();
    window.addEventListener('beforeunload', saveSession);
    toggleBtn = $('od-desktop-toggle');
    /* the button in the shell already has onclick="odDesktopToggle()" */
    realSwitchTab = window.odSwitchTab;
    if (typeof realSwitchTab === 'function' && !realSwitchTab.__odDeskWrapped) {
      var wrapped = function (id, element) {
        var res = realSwitchTab.apply(this, arguments);
        try {
          if (root && !root.hidden) {
            var item = tabItems().filter(function (x) { return x.tab === id; })[0];
            if (item) openWindow(item);
          }
        } catch (e) {}
        return res;
      };
      wrapped.__odDeskWrapped = true;
      window.odSwitchTab = wrapped;
    }
  }
  window.odDesktopToggle = toggle;
  window.odDesktopOpen = open;
  window.odDesktopClose = close;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
