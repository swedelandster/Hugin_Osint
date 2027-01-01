        function odBcKeys(g){
          return Object.keys(OD_BC_TOOLS).filter(function(k){ return OD_BC_TOOLS[k].g === g; });
        }
        function odBcBadge(g,n){
          var sel = document.getElementById('od-bc-sel-' + g);
          var card = sel ? sel.closest('.card, details.card') : null;
          if(!card) return;
          var head = card.querySelector('summary') || card.querySelector('h3');
          if(!head) return;
          var b = head.querySelector('.od-sum-count');
          if(!b){ b=document.createElement('span'); b.className='od-sum-count'; head.appendChild(b); }
          b.textContent = n;
          b.title = n;
          head.style.display='flex'; head.style.alignItems='center'; head.style.gap='8px'; if(head.tagName==='SUMMARY'){ head.style.justifyContent='flex-start'; }
        }
        function odBcRender(){
          OD_BC_GROUPS.forEach(function(g){
            var sel = document.getElementById('od-bc-sel-' + g);
            if (!sel) return;
            var keep = sel.value;
            sel.options.length = 0;
            var keys = odBcKeys(g);
            keys.forEach(function(k){
              var o = document.createElement('option');
              o.value = k;
              o.textContent = socT('bc-opt-' + k);
              o.setAttribute('data-soc-key', 'bc-opt-' + k);
              sel.appendChild(o);
            });
            if (keep && sel.querySelector('option[value="' + keep + '"]')) sel.value = keep;
            var hint = document.getElementById('od-bc-hint-' + g);
            if (hint && !document.getElementById('od-bc-recent-' + g)) {
                var host = document.createElement('div');
                host.id = 'od-bc-recent-' + g;
                host.className = 'od-bc-recent';
                hint.parentNode.insertBefore(host, hint.nextSibling);
            }
            odBcHint(g);
            odBcBadge(g, keys.length);
          });
        }
        function odBcHint(g){
          var sel = document.getElementById('od-bc-sel-' + g);
          var out = document.getElementById('od-bc-hint-' + g);
          var inp = document.getElementById('od-bc-q-' + g);
          if (!sel || !out) return;
          var keys = odBcKeys(g);
          var k = sel.value || keys[0];
          if (!k) return;
          out.textContent = socT('bc-tip-' + k);
          out.setAttribute('data-soc-key', 'bc-tip-' + k);
          odBcRecentRender(g);
          if (inp) {
            inp.placeholder = socT(OD_BC_TOOLS[k].ph);
            inp.setAttribute('data-soc-ph', OD_BC_TOOLS[k].ph);
          }
        }
        /* v9.697: recently used tools per collection tab */
        var OD_BC_RECENT_KEY = 'hugin_bc_recent_v1';
        function odBcRecentData() { try { var d = JSON.parse(odLsGet(OD_BC_RECENT_KEY) || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } }
        function odBcRecentAdd(g, k) {
            if (!g || !k) return;
            var d = odBcRecentData();
            var arr = (d[g] || []).filter(function (x) { return x !== k; });
            arr.unshift(k);
            d[g] = arr.slice(0, 5);
            try { odLsSet(OD_BC_RECENT_KEY, JSON.stringify(d)); } catch (e) {}
        }
        function odBcRecentRender(g) {
            var host = document.getElementById('od-bc-recent-' + g);
            if (!host) return;
            var arr = (odBcRecentData()[g] || []).filter(function (k) { return !!OD_BC_TOOLS[k]; });
            host.innerHTML = '';
            if (!arr.length) { host.style.display = 'none'; return; }
            host.style.display = 'flex';
            var lab = document.createElement('span');
            lab.className = 'od-bc-recent-lbl';
            lab.textContent = 'Recent:';
            host.appendChild(lab);
            arr.forEach(function (k) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'od-bc-recent-chip';
                btn.textContent = socT('bc-opt-' + k);
                btn.addEventListener('click', function () {
                    var sel = document.getElementById('od-bc-sel-' + g);
                    if (sel) { sel.value = k; odBcHint(g); sel.focus(); }
                });
                host.appendChild(btn);
            });
        }
        function odBcOpen(g){
          var sel = document.getElementById('od-bc-sel-' + g);
          var inp = document.getElementById('od-bc-q-' + g);
          var k = sel && sel.value;
          var t = k && OD_BC_TOOLS[k];
          if (!t) return;
          var q = inp ? String(inp.value || '').trim() : '';
          if (t.need && !q) { odToast(socT('bc-need-q'), 'warn'); if (inp) inp.focus(); return; }
          var url = t.u(q);
          window.open(url, '_blank', 'noopener');
          odBcRecentAdd(g, k);
          odBcRecentRender(g);
          var label = socT('bc-opt-' + k);
          odCaseLog('Bellingcat', label + (q ? ': ' + q : ''), q);
        }
        /* ===== v9.171: built-in proxy fallback (Reddit/Mastodon) ===== */
        /* Order: own CORS proxy (API & Proxy tab) -> direct -> free public proxies. */
        var OD_SOC_PROXIES = [
            function(u){ return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); },
            function(u){ return 'https://corsproxy.io/?url=' + encodeURIComponent(u); },
            function(u){ return 'https://api.codetabs.com/v1/proxy?quest=' + u; }
        ];
        var OD_SOC_PROXY_NAMES = ['allorigins', 'corsproxy.io', 'codetabs'];
        /* v9.354: the free third-party proxies are now OPT-IN. Previously keywords
           were sent to allorigins/corsproxy.io/codetabs without the user knowing. */
        var OD_SOC_PUBLIC_PROXY_KEY = 'od_soc_public_proxy';
        function odSocPublicProxyAllowed(){
            try { return odLsGet(OD_SOC_PUBLIC_PROXY_KEY) === '1'; } catch(e) { return false; }
        }
        function odSocPublicProxySet(on){
            try { odLsSet(OD_SOC_PUBLIC_PROXY_KEY, on ? '1' : '0'); } catch(e) {}
            var cb = document.getElementById('api-proxy-public');
            if (cb) cb.checked = !!on;
        }
        window.odSocPublicProxyAllowed = odSocPublicProxyAllowed;
        window.odSocPublicProxySet = odSocPublicProxySet;
        (function(){
            function syncProxyBox(){
                var cb = document.getElementById('api-proxy-public');
                if (cb) cb.checked = odSocPublicProxyAllowed();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncProxyBox);
            else syncProxyBox();
        })();
        async function odSocFetch(url, onStep){
            var attempts = [];
            var p = document.getElementById('api-proxy-url');
            var pu = (p && p.value) ? p.value.trim() : '';
            if (pu) attempts.push({ label: socT('r-own'), url: pu + encodeURIComponent(url) });
            attempts.push({ label: socT('r-direct'), url: url });
            if (odSocPublicProxyAllowed()) {
                OD_SOC_PROXIES.forEach(function(w, i){ attempts.push({ label: OD_SOC_PROXY_NAMES[i], url: w(url) }); });
            }
            var r = null, lastErr = null;
            for (var i = 0; i < attempts.length; i++){
                if (onStep) try { onStep(i + 1, attempts.length, attempts[i].label); } catch(eS){}
                try {
                    r = await odFetch(attempts[i].url);
                    if (r && r.ok) return r;
                } catch(e){ lastErr = e; r = null; }
            }
            if (r) return r;
            throw lastErr || new Error('HTTP 0');
        }
        /* v9.297: shared helpers for the new public sources */
        function odSocStrip(html){
            try {
                var h = String(html || '').replace(/<br\s*\/?>/gi, ' ');
                var doc = new DOMParser().parseFromString(h, 'text/html');
                return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
            } catch(e) { return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
        }
        function odSocRssTag(block, name){
            var m = String(block).match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)<\\/' + name + '>', 'i'));
            if (!m) return '';
            var v = m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1');
            return odSocStrip(v);
        }
        function odSocDate(v){
            if (!v) return '';
            try {
                var d = new Date(v);
                return isNaN(d.getTime()) ? '' : d.toLocaleDateString();
            } catch(e) { return ''; }
        }

        /* ===== v9.215: EMAIL-SCAN (SpiderFoot-like) ===== */
        function odEmlDork(site, e){ return 'https://www.google.com/search?q=' + encodeURIComponent('site:' + site + ' "' + e + '"'); }
        var OD_EML_SITES = [
            ['HIBP leak check',      function(e){ return 'https://haveibeenpwned.com/account/' + encodeURIComponent(e); }],
            ['Intelligence X',    function(e){ return 'https://intelx.io/?s=' + encodeURIComponent(e); }],
            ['DeHashed',          function(e){ return 'https://dehashed.com/search?query=' + encodeURIComponent(e); }],
            ['ThatsThem',         function(e){ return 'https://thatsthem.com/email/' + encodeURIComponent(e); }],
            ['Epieos',            function(e){ return 'https://epieos.com/?q=' + encodeURIComponent(e); }],
            ['LeakCheck',         function(e){ return 'https://leakcheck.io/search?query=' + encodeURIComponent(e); }],
            ['Firefox Monitor',   function(){ return 'https://monitor.firefox.com/scan'; }],
            ['Google',            function(e){ return 'https://www.google.com/search?q=' + encodeURIComponent('"' + e + '"'); }],
            ['Bing',              function(e){ return 'https://www.bing.com/search?q=' + encodeURIComponent('"' + e + '"'); }],
            ['DuckDuckGo',        function(e){ return 'https://duckduckgo.com/?q=' + encodeURIComponent('"' + e + '"'); }],
            ['Yandex',            function(e){ return 'https://yandex.com/search/?text=' + encodeURIComponent('"' + e + '"'); }],
            ['Brave Search',      function(e){ return 'https://search.brave.com/search?q=' + encodeURIComponent('"' + e + '"'); }],
            ['Startpage',         function(e){ return 'https://www.startpage.com/sp/search?query=' + encodeURIComponent('"' + e + '"'); }],
            ['Mojeek',            function(e){ return 'https://www.mojeek.com/search?q=' + encodeURIComponent('"' + e + '"'); }],
            ['GitHub issues',     function(e){ return 'https://github.com/search?q=' + encodeURIComponent(e) + '&type=issues'; }],
            ['GitHub code',       function(e){ return 'https://github.com/search?q=' + encodeURIComponent(e) + '&type=code'; }],
            ['Gist search',       function(e){ return 'https://gist.github.com/search?q=' + encodeURIComponent(e); }],
            ['GitLab',            function(e){ return 'https://gitlab.com/search?search=' + encodeURIComponent(e); }],
            ['Sourcegraph',       function(e){ return 'https://sourcegraph.com/search?q=' + encodeURIComponent('context:global ' + e); }],
            ['Stack Overflow',    function(e){ return 'https://stackoverflow.com/search?q=' + encodeURIComponent(e); }],
            ['npm',               function(e){ return 'https://www.npmjs.com/search?q=' + encodeURIComponent(e); }],
            ['Docker Hub',        function(e){ return 'https://hub.docker.com/search?q=' + encodeURIComponent(e); }],
            ['Reddit',            function(e){ return 'https://www.reddit.com/search/?q=' + encodeURIComponent('"' + e + '"'); }],
            ['X/Twitter',         function(e){ return 'https://x.com/search?q=' + encodeURIComponent('"' + e + '"'); }],
            ['Facebook',          function(e){ return 'https://www.facebook.com/search/top?q=' + encodeURIComponent(e); }],
            ['Instagram',         function(e){ return 'https://www.instagram.com/explore/search/keyword/?q=' + encodeURIComponent(e); }],
            ['LinkedIn',          function(e){ return 'https://www.linkedin.com/search/results/all/?keywords=' + encodeURIComponent(e); }],
            ['TikTok',            function(e){ return 'https://www.tiktok.com/search?q=' + encodeURIComponent(e); }],
            ['YouTube',           function(e){ return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e); }],
            ['Pinterest',         function(e){ return 'https://www.pinterest.com/search/pins/?q=' + encodeURIComponent(e); }],
            ['Tumblr',            function(e){ return 'https://www.tumblr.com/search/' + encodeURIComponent(e); }],
            ['Mastodon',          function(e){ return 'https://mastodon.social/search?term=' + encodeURIComponent(e); }],
            ['WordPress.com',     function(e){ return 'https://wordpress.com/read/search?q=' + encodeURIComponent(e); }],
            ['Quora',             function(e){ return 'https://www.quora.com/search?q=' + encodeURIComponent(e); }],
            ['Flickr',            function(e){ return 'https://www.flickr.com/search/?text=' + encodeURIComponent(e); }],
            ['Gravatar JSON',     function(e){ return 'https://www.gravatar.com/' + odMd5(e) + '.json'; }],
            ['Pipl',              function(e){ return 'https://pipl.com/search/?q=' + encodeURIComponent(e); }],
            ['Spokeo',            function(e){ return 'https://www.spokeo.com/search?q=' + encodeURIComponent(e); }],
            ['Whitepages',        function(e){ return 'https://www.whitepages.com/search/email/' + encodeURIComponent(e); }],
            ['BeenVerified',      function(e){ return 'https://www.beenverified.com/app/search/email?email=' + encodeURIComponent(e); }],
            ['PeopleFinders',     function(e){ return 'https://www.peoplefinders.com/search/email?email=' + encodeURIComponent(e); }],
            ['Social Catfish',    function(e){ return 'https://socialcatfish.com/search/?q=' + encodeURIComponent(e); }],
            ['Crunchbase',        function(e){ return 'https://www.crunchbase.com/search?query=' + encodeURIComponent(e); }],
            ['RocketReach',       function(e){ return 'https://rocketreach.co/search?query=' + encodeURIComponent(e); }],
            ['Pastebin-dork',     function(e){ return odEmlDork('pastebin.com', e); }],
            ['Ghostbin-dork',     function(e){ return odEmlDork('ghostbin.com', e); }],
            ['Rentry-dork',       function(e){ return odEmlDork('rentry.co', e); }],
            ['Instagram-dork',    function(e){ return odEmlDork('instagram.com', e); }],
            ['PayPal-dork',       function(e){ return odEmlDork('paypal.com', e); }],
            ['Spotify-dork',      function(e){ return odEmlDork('spotify.com', e); }],
            ['Amazon-dork',       function(e){ return odEmlDork('amazon.com', e); }],
            ['eBay-dork',         function(e){ return odEmlDork('ebay.com', e); }],
            ['Discord-dork',      function(e){ return odEmlDork('discord.com', e); }],
            ['Telegram-dork',     function(e){ return odEmlDork('t.me', e); }],
            ['OnlyFans-dork',     function(e){ return odEmlDork('onlyfans.com', e); }],
            ['Venmo-dork',        function(e){ return odEmlDork('venmo.com', e); }],
            ['Patreon-dork',      function(e){ return odEmlDork('patreon.com', e); }],
            ['Dropbox-dork',      function(e){ return odEmlDork('dropbox.com', e); }],
            ['Slack-dork',        function(e){ return odEmlDork('slack.com', e); }],
            ['Teams-dork',        function(e){ return odEmlDork('teams.microsoft.com', e); }]
        ];
        function odEmlValid(v){ return /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(v); }
        function odEmlScan(){
            var el = document.getElementById('od-eml-input');
            var out = document.getElementById('od-eml-out');
            var em = ((el && el.value) || '').trim().toLowerCase();
            if (!odEmlValid(em)) { odToast(socT('eml-invalid'), 'warn'); return; }
            var h = odMd5(em);
            var local = em.split('@')[0];
            var li = [];
            li.push('<p><b>' + esc(em) + '</b> · ' + socT('eml-name') + ': <b>' + esc(local) + '</b></p>');
            li.push('<p style="font-size:11px;color:var(--text-muted);">' + socT('eml-hash') + ': <code>' + h + '</code></p>');
            li.push('<p id="od-eml-av">\u23f3 ' + socT('eml-grav') + '...</p>');
            li.push('<p id="od-eml-pf" style="display:none;"></p>');
            li.push('<p style="margin-top:8px;font-size:11px;color:var(--text-muted);">' + socT('eml-sites') + '</p>');
            li.push('<div id="od-eml-links" style="display:flex;gap:6px;flex-wrap:wrap;"></div>');
            out.style.display = 'block';
            out.innerHTML = li.join('');
            odCaseLog('Email-SCAN', em, em);
            var avP = document.getElementById('od-eml-av');
            var img = new Image();
            img.onload = function(){
                avP.innerHTML = '\u2705 ' + socT('eml-grav') + ' \u2014 ' + socT('eml-grav-yes') +
                    ' <img src="' + img.src + '" alt="gravatar" style="vertical-align:middle;width:40px;height:40px;border-radius:40%;margin-left:6px;"/>';
            };
            img.onerror = function(){ avP.innerHTML = '\u274c ' + socT('eml-grav') + ' \u2014 ' + socT('eml-grav-no'); };
            img.src = 'https://www.gravatar.com/avatar/' + h + '?d=404&s=80';
            odSocFetch('https://www.gravatar.com/' + h + '.json').then(function(r){ return r.text(); }).then(function(t){
                var p = document.getElementById('od-eml-pf'); if (!p) return;
                var j = null, bad = false;
                try { j = JSON.parse(t); } catch (e) { bad = true; }
                if (bad || !j || !j.entry) {
                    p.style.display = 'block';
                    p.innerHTML = '\u2139 ' + socT('eml-prof') + ':' + socT('eml-prof-none');
                    return;
                }
                var en = j.entry, bits = [];
                var nm = en.displayName || '';
                if (!nm && en.name) nm = ((en.name.givenName || '') + ' ' + (en.name.familyName || '')).trim();
                if (nm) bits.push(' ' + esc(nm));
                if (en.aboutMe) bits.push(' ' + esc(en.aboutMe));
                if (en.currentLocation) bits.push(' ' + esc(en.currentLocation));
                if (en.accounts && en.accounts.length) {
                    var accs = [];
                    en.accounts.forEach(function(a){ if (a && a.url) accs.push('<a href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer">' + esc(a.domain || a.url) + '</a>'); });
                    if (accs.length) bits.push(' ' + socT('eml-accounts') + ' ' + accs.join(' \u00b7 '));
                }
                p.style.display = 'block';
                p.innerHTML = bits.length ? bits.join('<br/>') : ('\u2139 ' + socT('eml-prof') + ':' + socT('eml-prof-none'));
            }).catch(function(){
                var p = document.getElementById('od-eml-pf');
                if (p) { p.style.display = 'block'; p.innerHTML = '\u2139 ' + socT('eml-prof') + ':' + socT('eml-prof-none'); }
            });
            var lg = document.getElementById('od-eml-links');
            OD_EML_SITES.forEach(function(st){
                var b = document.createElement('button');
                b.type = 'button'; b.className = 'btn btn-sm';
                b.textContent = st[0];
                b.onclick = function(){ window.open(st[1](em), '_blank', 'noopener'); };
                lg.appendChild(b);
            });
        }
        function odEmlOpenAll(){
            var el = document.getElementById('od-eml-input');
            var em = ((el && el.value) || '').trim().toLowerCase();
            if (!odEmlValid(em)) { odToast(socT('eml-invalid'), 'warn'); return; }
            OD_EML_SITES.forEach(function(st){ try { window.open(st[1](em), '_blank', 'noopener'); } catch (e) {} });
        }

        /* ===== v9.221: holehe integration (local server, full power) ===== */
        const OD_HOLEHE_SRV = "#!/usr/bin/env python3\n# HUGIN OSINT server v5.4 - manager + worker with Start/Stop\n# Tools: holehe (email), maigret + sherlock (username),\n#              theHarvester (domain), exiftool (file metadata), Wayback (timeline),\n#              active network scanning (TCP port scan, banner grab, FTP/SFTP)\n# Requirements: pip install holehe maigret sherlock-project  (optional: paramiko for SFTP)\n# Usage: python3 hugin-holehe-server.py [--port 8666] [--control-port 8667]\n#                                      [--status] [--version] [--quiet]\n#   Worker (scan):  http://127.0.0.1:8666\n#   Control (start/stop): http://127.0.0.1:8667\nimport argparse, base64, datetime, hmac, html as htmllib, importlib.util, io, json, mimetypes, os, re, secrets, shlex, shutil, socket, ssl, stat as statmod, struct, subprocess, sys, tempfile, threading, time, uuid, xml.etree.ElementTree as ET\nfrom concurrent.futures import ThreadPoolExecutor, as_completed\nfrom http.server import BaseHTTPRequestHandler, ThreadingHTTPServer\nfrom urllib.parse import urlparse\nfrom urllib.request import Request, urlopen\n\nVERSION = '5.4'\nPORT = int(os.environ.get('HUGIN_PORT', '8666'))\nCTRL_PORT = int(os.environ.get('HUGIN_CTRL_PORT', '8667'))\n# Session token required on every request as the X-Hugin-Token header. run_cli always\n# sets this (argument, HUGIN_TOKEN env or generated); None only occurs in in-process tests.\nAUTH_TOKEN = os.environ.get('HUGIN_TOKEN', '') or None\nSFTP_TRUST_ANY = os.environ.get('HUGIN_SFTP_TRUST_ANY', '') == '1'\nJOBS = {}\nPROCS = {}\nLOCK = threading.Lock()\nCOLLAB = {'workspaceId': 'hugin-local-workspace', 'revision': 0, 'updatedAt': '', 'cases': [], 'team': [], 'tombstones': {}, 'reports': [], 'reportTombstones': {}, 'plugins': [], 'resources': [], 'presence': {}, 'nodes': {}, 'encrypted': None}\nCOLLAB_LOCK = threading.Lock()\nWEBHOOK_EVENTS = {}\nWEBHOOK_LOCK = threading.Lock()\nTIMEOUT = 630\nTH_TIMEOUT = 240\nMAX_UPLOAD = 50 * 1024 * 1024\nWORKER = {'server': None, 'thread': None, 'stop_requested': False}\n# v5.2: only the app itself (file:// = \"null\") and local hosts may call the server.\n# Previously Access-Control-Allow-Origin: * was sent to everyone.\nALLOWED_ORIGINS = {'null', 'http://127.0.0.1', 'http://localhost'}\n\n\ndef origin_allowed(origin):\n    if not origin:\n        return True  # curl / local CLI tools without Origin\n    o = str(origin).strip().rstrip('/')\n    if o in ALLOWED_ORIGINS:\n        return True\n    return bool(re.fullmatch(r'https?://(?:127\\.0\\.0\\.1|localhost)(?::\\d+)?', o))\n\n\nCMDS = {\n    'holehe':   ['holehe', '--no-color'],\n    'maigret':  ['maigret', '--no-color', '--no-progressbar', '--timeout', '8', '-n', '30'],\n    'sherlock': ['sherlock', '--no-color', '--print-all', '--timeout', '8'],\n}\n\nTH_SOURCES = 'crtsh,certspotter,hackertarget,otx,waybackarchive,subdomaincenter,arquivo'\n\n\ndef resolve_bin(names, extra=()):\n    cands = [shutil.which(n) for n in names] + list(extra)\n    for c in cands:\n        if c and os.path.exists(c):\n            return c\n    return ''\n\n\ndef th_bin():\n    return resolve_bin(('theHarvester', 'theharvester'),\n                       (os.path.expanduser('~/.local/src/theHarvester/.venv/bin/theHarvester'),))\n\n\ndef exif_bin():\n    return resolve_bin(('exiftool',), (os.path.expanduser('~/.local/bin/exiftool'),))\n\n\ndef upscale_bin():\n    return resolve_bin((\n        'realesrgan-ncnn-vulkan', 'realesrgan-ncnn-vulkan.exe',\n        'real-esrgan-ncnn-vulkan', 'real-esrgan-ncnn-vulkan.exe',\n    ), (\n        os.path.expanduser('~/.local/bin/realesrgan-ncnn-vulkan'),\n        '/usr/local/bin/realesrgan-ncnn-vulkan',\n    ))\n\n\nEMAIL_RE = re.compile(r'^[a-z0-9!#$%&\\'*+/=?^_`{|}~-]+(?:\\.[a-z0-9!#$%&\\'*+/=?^_`{|}~-]+)*@(?:[a-z0-9-]+\\.)+[a-z]{2,}$', re.I)\nUSERNAME_RE = re.compile(r'^[A-Za-z0-9_.-]{2,40}$')\nDOMAIN_RE = re.compile(r'^(?=.{4,253}$)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$')\nANSI_RE = re.compile(r'\\x1b\\[[0-9;]*m')\nBRACKET_RE = re.compile(r'^\\s*\\[([+\\-x])\\]\\s*(.+?)\\s*$', re.I)\nLINE_RE = re.compile(r\"([A-Za-z0-9 .'&()/-]{2,60}?)\\s*[:\\-\\u2013]\\s*(yes|no)\\b\", re.I)\nUSER_LINE_RE = re.compile(r'^\\[([+?\\-])\\]\\s*([^:]{1,60}?):\\s*(.+)$')\nURL_RE = re.compile(r'^https?://\\S+', re.I)\nYT_CID_RE = re.compile(r'UC[A-Za-z0-9_-]{22}')\nYT_SOCIAL_RE = re.compile(r'https?://(?:www\\.)?(?:twitter\\.com|x\\.com|instagram\\.com|facebook\\.com|tiktok\\.com|patreon\\.com|twitch\\.tv|discord\\.gg|spotify\\.com|linkedin\\.com|github\\.com|t\\.me|vk\\.com)/(?:@)?[A-Za-z0-9_./?&=%-]{2,80}', re.I)\nYT_UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'\n\n\ndef http_get(url, timeout=20):\n    req = Request(url, headers={'User-Agent': YT_UA, 'Accept-Language': 'en-US,en;q=0.9'})\n    with urlopen(req, timeout=timeout) as r:\n        return r.read().decode('utf-8', 'replace')\n\n\ndef yt_fetch(url, timeout=12):\n    try:\n        return http_get(url, timeout)\n    except Exception as e:\n        if getattr(e, 'code', None) == 404:\n            raise RuntimeError('Channel not found')\n        raise\n\n\ndef resolve_youtube(q):\n    q = (q or '').strip().strip('\"')\n    if not q or len(q) > 200:\n        return {'ok': False, 'error': 'invalid input'}\n    handle = ''\n    m = re.search(r'/channel/(UC[A-Za-z0-9_-]{22})', q)\n    cid = m.group(1) if m else (q if YT_CID_RE.fullmatch(q) else None)\n    page = ''\n    if not cid:\n        m = re.search(r'youtube\\.com/@([A-Za-z0-9_.-]{2,60})', q, re.I)\n        if m:\n            handle = '@' + m.group(1)\n        elif q.startswith('@') and re.fullmatch(r'@[A-Za-z0-9_.-]{2,60}', q):\n            handle = q\n        elif re.fullmatch(r'[A-Za-z0-9_.-]{2,60}', q):\n            handle = '@' + q\n        elif 'youtube.com/' in q.lower():\n            u = q.split('?')[0].rstrip('/')\n            pu = urlparse(u)\n            if pu.scheme not in ('https', 'http') or (pu.hostname or '').lower() not in ('youtube.com', 'www.youtube.com', 'm.youtube.com'):\n                return {'ok': False, 'error': 'invalid handle or URL'}\n            if not re.search(r'/(about|videos|featured|playlists|community)$', u, re.I):\n                u += '/about'\n            page = yt_fetch(u)\n        else:\n            return {'ok': False, 'error': 'invalid handle or URL'}\n        if handle:\n            page = yt_fetch('https://www.youtube.com/@' + handle.lstrip('@') + '/about')\n        m = (re.search(r'\"externalId\"\\s*:\\s*\"(UC[A-Za-z0-9_-]{22})\"', page)\n             or re.search(r'\"channelId\"\\s*:\\s*\"(UC[A-Za-z0-9_-]{22})\"', page))\n        if not m:\n            return {'ok': False, 'error': 'channel not found'}\n        cid = m.group(1)\n    channel_url = 'https://www.youtube.com/channel/' + cid\n    rss_url = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + cid\n    if not page:\n        page = yt_fetch(channel_url + '/about')\n    try:\n        root = ET.fromstring(yt_fetch(rss_url))\n    except Exception as e:\n        return {'ok': False, 'error': 'RSS could not be read: ' + str(e)}\n    ns = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}\n    name = root.findtext('a:title', namespaces=ns) or cid\n    videos = []\n    for e in root.findall('a:entry', ns)[:12]:\n        vid = e.findtext('yt:videoId', namespaces=ns)\n        if not vid:\n            continue\n        videos.append({'id': vid,\n                       'title': e.findtext('a:title', namespaces=ns) or '',\n                       'url': 'https://www.youtube.com/watch?v=' + vid,\n                       'published': (e.findtext('a:published', namespaces=ns) or '')[:10]})\n    if not handle:\n        m = re.search(r'\"vanityChannelUrl\"\\s*:\\s*\"https?://www\\.youtube\\.com/(@[^\"/]+)', page)\n        handle = '@' + m.group(1).lstrip('@') if m else ''\n    links = []\n    for raw in YT_SOCIAL_RE.findall(page):\n        link = htmllib.unescape(raw).replace('\\\\u0026', '&').replace('\\\\/', '/').rstrip('.,)')\n        if link not in links:\n            links.append(link)\n    return {'ok': True, 'query': q, 'name': name, 'handle': handle, 'channelId': cid,\n            'channelUrl': channel_url, 'rss': rss_url,\n            'socialBlade': 'https://socialblade.com/youtube/channel/' + cid,\n            'videos': videos, 'links': links[:20]}\n\n\ndef wayback_lookup(target, dfrom='', dto='', limit=500, status='200'):\n    target = (target or '').strip()\n    if not target or len(target) > 300:\n        return {'ok': False, 'error': 'invalid input'}\n    if '://' not in target:\n        target = target.lstrip('/')\n    url = ('https://web.archive.org/cdx/search/cdx?url=' + target +\n           '&output=json&fl=timestamp,original,statuscode,mimetype,digest&collapse=digest')\n    if status and status != 'all':\n        url += '&filter=statuscode:' + re.sub(r'[^0-9]', '', status)[:3]\n    if dfrom:\n        url += '&from=' + re.sub(r'[^0-9]', '', dfrom)[:14]\n    if dto:\n        url += '&to=' + re.sub(r'[^0-9]', '', dto)[:14]\n    try:\n        raw = http_get(url, timeout=35)\n        rows = json.loads(raw)\n    except Exception as e:\n        return {'ok': False, 'error': 'Wayback could not be fetched: ' + str(e)}\n    if not rows or len(rows) < 2:\n        return {'ok': True, 'target': target, 'count': 0, 'snapshots': [],\n                'years': [], 'types': [], 'first': '', 'last': ''}\n    head = rows[0]\n    idx = {k: head.index(k) for k in head if k in ('timestamp', 'original', 'statuscode', 'mimetype', 'digest')}\n    snaps = []\n    for r in rows[1:]:\n        if len(r) < len(head):\n            continue\n        ts = r[idx['timestamp']]\n        snaps.append({'ts': ts,\n                      'date': ts[:4] + '-' + ts[4:6] + '-' + ts[6:8] + ' ' + ts[8:10] + ':' + ts[10:12],\n                      'original': r[idx['original']],\n                      'status': r[idx['statuscode']],\n                      'mime': r[idx['mimetype']],\n                      'url': 'https://web.archive.org/web/' + ts + '/' + r[idx['original']],\n                      'digest': r[idx.get('digest', 0)] if 'digest' in idx else ''})\n    years, types = {}, {}\n    for x in snaps:\n        y = x['ts'][:4]\n        years[y] = years.get(y, 0) + 1\n        types[x['mime']] = types.get(x['mime'], 0) + 1\n    return {'ok': True, 'target': target, 'count': len(snaps), 'snapshots': snaps[:limit],\n            'years': [{'year': k, 'count': v} for k, v in sorted(years.items())],\n            'types': [{'mime': k, 'count': v} for k, v in sorted(types.items(), key=lambda kv: -kv[1])[:12]],\n            'first': snaps[0]['date'] if snaps else '', 'last': snaps[-1]['date'] if snaps else '',\n            'cdx': url}\n\n\ndef clean_site(s):\n    s = re.sub(r'^[\\[\\]+*\\s-]+', '', s or '').strip(' .')\n    s = re.sub(r'^(website|site|found|lookup|check)\\s+', '', s, flags=re.I).strip()\n    return s\n\n\ndef parse_line(ln):\n    ln = ANSI_RE.sub('', ln or '')\n    m = BRACKET_RE.match(ln)\n    if m:\n        if any(t in ln for t in ('Email used', 'Rate limit', 'websites checked')):\n            return None\n        mark = m.group(1).lower()\n        site = clean_site(m.group(2))\n        if not site or len(site) < 2:\n            return None\n        status = {'+': 'yes', '-': 'no', 'x': 'limited'}[mark]\n        return {'site': site[:60], 'status': status}\n    m = LINE_RE.search(ln)\n    if not m:\n        return None\n    site = clean_site(m.group(1))\n    if not site or len(site) < 2:\n        return None\n    return {'site': site[:60], 'status': m.group(2).lower()}\n\n\ndef parse_user_line(ln):\n    ln = ANSI_RE.sub('', ln or '')\n    m = USER_LINE_RE.match(ln)\n    if not m:\n        return None\n    mark = m.group(1).lower()\n    site = clean_site(m.group(2))\n    rest = m.group(3).strip()\n    if not site or len(site) < 2:\n        return None\n    if any(t in site for t in ('DB auto-update', 'MAIGRET', 'Using sites database')):\n        return None\n    if mark in ('+', '?'):\n        u = URL_RE.match(rest)\n        if not u:\n            return None\n        return {'site': site[:60], 'url': u.group(0)[:300],\n                'status': 'yes' if mark == '+' else 'maybe'}\n    return {'site': site[:60], 'status': 'no'}\n\n\ndef run_scan(jid, target, tool):\n    job = JOBS[jid]\n    proc = None\n    parse = parse_user_line if tool in ('maigret', 'sherlock') else parse_line\n    cmd = list(CMDS.get(tool, CMDS['holehe'])) + [target]\n    try:\n        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,\n                                text=True, errors='replace', bufsize=1)\n        with LOCK:\n            PROCS[jid] = proc\n        start = time.time()\n        seen = set()\n        while True:\n            ln = proc.stdout.readline()\n            if not ln:\n                if proc.poll() is not None:\n                    break\n                if time.time() - start > TIMEOUT:\n                    proc.kill()\n                    job['timedout'] = True\n                    break\n                time.sleep(0.2)\n                continue\n            r = parse(ln)\n            if r and r['site'].lower() not in seen:\n                seen.add(r['site'].lower())\n                with LOCK:\n                    job['checked'] = job.get('checked', 0) + 1\n                    if r['status'] in ('yes', 'no', 'maybe'):\n                        job['results'].append(r)\n        try:\n            proc.wait(timeout=10)\n        except Exception:\n            proc.kill()\n    except FileNotFoundError:\n        job['error'] = tool + ' was not found - run: pip install ' + ('sherlock-project' if tool == 'sherlock' else tool)\n    except Exception as e:\n        job['error'] = str(e)\n    finally:\n        with LOCK:\n            PROCS.pop(jid, None)\n            job['done'] = True\n\n\ndef run_domain_scan(jid, domain, sources):\n    job = JOBS[jid]\n    binary = th_bin()\n    if not binary:\n        job['error'] = 'theHarvester was not found'\n        job['done'] = True\n        return\n    try:\n        with tempfile.TemporaryDirectory(prefix='hugin_th_') as td:\n            outbase = os.path.join(td, 'out')\n            cmd = [binary, '-d', domain, '-b', sources, '-l', '200', '-f', outbase, '-q']\n            with LOCK:\n                PROCS[jid] = None\n            p = subprocess.run(cmd, capture_output=True, text=True, errors='replace', timeout=TH_TIMEOUT)\n            path = outbase + '.json'\n            if not os.path.exists(path):\n                job['error'] = (p.stdout or p.stderr or 'theHarvester returned no data')[-400:]\n            else:\n                with open(path, encoding='utf-8') as f:\n                    data = json.load(f)\n                rows = []\n                for key, val in data.items():\n                    if key == 'cmd' or not isinstance(val, list):\n                        continue\n                    for v in val[:2000]:\n                        rows.append({'type': key, 'value': str(v)[:400]})\n                with LOCK:\n                    job['results'] = rows\n                    job['checked'] = len(rows)\n                    job['groups'] = {k: len(v) for k, v in data.items()\n                                     if k != 'cmd' and isinstance(v, list)}\n                if p.returncode and not rows:\n                    job['error'] = (p.stderr or p.stdout or 'theHarvester error')[-400:]\n    except subprocess.TimeoutExpired:\n        job['error'] = 'theHarvester stopped after %d s' % TH_TIMEOUT\n        job['timedout'] = True\n    except Exception as e:\n        job['error'] = str(e)\n    finally:\n        with LOCK:\n            PROCS.pop(jid, None)\n            job['done'] = True\n\n\ndef run_exif(raw, name):\n    binary = exif_bin()\n    if not binary:\n        return {'ok': False, 'error': 'exiftool was not found'}\n    ext = os.path.splitext(os.path.basename(name or 'file'))[1]\n    if not re.fullmatch(r'\\.[A-Za-z0-9]{1,10}', ext):\n        ext = '.bin'\n    try:\n        with tempfile.TemporaryDirectory(prefix='hugin_exif_') as td:\n            path = os.path.join(td, 'upload' + ext)\n            with open(path, 'wb') as f:\n                f.write(raw)\n            p = subprocess.run([binary, '-j', '-a', '-G1', '-s', '-n', path],\n                               capture_output=True, text=True, errors='replace', timeout=60)\n            try:\n                data = json.loads(p.stdout or '[]')\n            except Exception:\n                return {'ok': False, 'error': (p.stderr or 'exiftool could not read the file')[-300:]}\n            skip = {'SourceFile', 'Directory', 'FileName', 'FilePermissions',\n                    'FileModifyDate', 'FileAccessDate', 'FileInodeChangeDate'}\n            tags = []\n            for block in data:\n                for k, v in block.items():\n                    if v is None or v == '':\n                        continue\n                    grp, _, tag = k.partition(':')\n                    if not tag:\n                        grp, tag = '', grp\n                    if tag in skip:\n                        continue\n                    tags.append({'group': grp, 'tag': tag, 'value': str(v)[:500]})\n            return {'ok': True, 'file': os.path.basename(name or 'upload'),\n                    'size': len(raw), 'count': len(tags), 'tags': tags}\n    except subprocess.TimeoutExpired:\n        return {'ok': False, 'error': 'exiftool timeout'}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)}\n\n\ndef image_dims(raw):\n    if raw.startswith(b'\\x89PNG\\r\\n\\x1a\\n') and len(raw) >= 24 and raw[12:16] == b'IHDR':\n        w, h = struct.unpack('>II', raw[16:24])\n        return int(w), int(h)\n    if raw.startswith(b'\\xff\\xd8'):\n        i = 2\n        while i + 9 < len(raw):\n            if raw[i] != 0xff:\n                i += 1\n                continue\n            marker = raw[i + 1]\n            i += 2\n            if marker in (0xD8, 0xD9):\n                continue\n            if i + 2 > len(raw):\n                break\n            seg = struct.unpack('>H', raw[i:i + 2])[0]\n            if seg < 2 or i + seg > len(raw):\n                break\n            if marker in (0xC0, 0xC1, 0xC2):\n                h, w = struct.unpack('>HH', raw[i + 3:i + 7])\n                return int(w), int(h)\n            i += seg\n    return None, None\n\n\ndef sniff_image_ext(raw, name=''):\n    ext = os.path.splitext(os.path.basename(name or ''))[1].lower()\n    if raw.startswith(b'\\x89PNG\\r\\n\\x1a\\n'):\n        return '.png', 'image/png'\n    if raw.startswith(b'\\xff\\xd8'):\n        return '.jpg', 'image/jpeg'\n    if raw.startswith(b'RIFF') and raw[8:12] == b'WEBP':\n        return '.webp', 'image/webp'\n    if ext in ('.png', '.jpg', '.jpeg', '.webp'):\n        mt = mimetypes.guess_type('x' + ext)[0] or 'application/octet-stream'\n        return ('.jpg' if ext == '.jpeg' else ext), mt\n    return '', ''\n\n\ndef upscale_local(raw, name, scale=2, model='realesrgan-x4plus'):\n    binary = upscale_bin()\n    if not binary:\n        return {'ok': False, 'error': 'No local AI upscaler found. Install realesrgan-ncnn-vulkan and a model, or use the canvas fallback in the app.', 'backend': None}\n    try:\n        scale = int(scale)\n    except Exception:\n        scale = 2\n    scale = 4 if scale >= 4 else 2\n    ext, _mt = sniff_image_ext(raw, name)\n    if ext not in ('.png', '.jpg', '.jpeg', '.webp'):\n        return {'ok': False, 'error': 'Only PNG, JPG and WEBP are supported for AI upscaling.', 'backend': 'realesrgan-ncnn-vulkan'}\n    safe_models = {'realesrgan-x4plus', 'realesrgan-x4plus-anime', 'realesr-animevideov3'}\n    model = str(model or 'realesrgan-x4plus').strip().lower()\n    if model not in safe_models:\n        model = 'realesrgan-x4plus'\n    try:\n        with tempfile.TemporaryDirectory(prefix='hugin_up_') as td:\n            inp = os.path.join(td, 'in' + ('.jpg' if ext == '.jpeg' else ext))\n            outp = os.path.join(td, 'out.png')\n            with open(inp, 'wb') as f:\n                f.write(raw)\n            cmd = [binary, '-i', inp, '-o', outp, '-s', str(scale), '-n', model]\n            # realesrgan-ncnn-vulkan expects models next to CWD/binary; pass explicit model dir when present\n            model_dir = os.path.join(os.path.dirname(os.path.realpath(binary)), 'models')\n            if os.path.isdir(model_dir):\n                cmd += ['-m', model_dir]\n            p = subprocess.run(cmd, capture_output=True, text=True, errors='replace', timeout=300, cwd=os.path.dirname(os.path.realpath(binary)) or None)\n            if not os.path.exists(outp):\n                err = (p.stderr or p.stdout or 'Upscaling failed')[-500:]\n                return {'ok': False, 'error': err, 'backend': 'realesrgan-ncnn-vulkan'}\n            out = open(outp, 'rb').read()\n        in_w, in_h = image_dims(raw)\n        out_w, out_h = image_dims(out)\n        b64 = base64.b64encode(out).decode('ascii')\n        return {\n            'ok': True,\n            'backend': 'realesrgan-ncnn-vulkan',\n            'model': model,\n            'scale': scale,\n            'input': {'width': in_w, 'height': in_h, 'size': len(raw)},\n            'output': {'width': out_w, 'height': out_h, 'size': len(out), 'mime': 'image/png'},\n            'image': 'data:image/png;base64,' + b64,\n        }\n    except subprocess.TimeoutExpired:\n        return {'ok': False, 'error': 'AI upscaling timeout (300s).', 'backend': 'realesrgan-ncnn-vulkan'}\n    except Exception as e:\n        return {'ok': False, 'error': str(e), 'backend': 'realesrgan-ncnn-vulkan'}\n\n\nNET_MAX_PORTS = 2048\nNET_MAX_FILE = 5 * 1024 * 1024\nTOP_PORTS = [21, 22, 23, 25, 53, 80, 110, 111, 135, 139, 143, 443, 445, 993, 995, 1433, 1723, 1883, 3306, 3389, 5432, 5900, 6379, 8080, 8443, 9200, 11211, 27017, 5000]\nPORT_SERVICES = {20: 'ftp-data', 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 80: 'http', 110: 'pop3', 111: 'rpcbind', 135: 'msrpc', 139: 'netbios-ssn', 143: 'imap', 443: 'https', 445: 'microsoft-ds', 465: 'smtps', 587: 'submission', 993: 'imaps', 995: 'pop3s', 1433: 'ms-sql-s', 1723: 'pptp', 1883: 'mqtt', 3000: 'http-alt', 3306: 'mysql', 3389: 'ms-wbt-server', 5000: 'upnp', 5432: 'postgresql', 5900: 'vnc', 6379: 'redis', 8000: 'http-alt', 8008: 'http-alt', 8080: 'http-proxy', 8081: 'http-alt', 8088: 'http-alt', 8443: 'https-alt', 8888: 'http-alt', 9000: 'cslistener', 9090: 'websm', 9200: 'wap-wsp', 11211: 'memcache', 27017: 'mongod'}\nHTTP_PORTS = {80, 591, 3000, 5000, 8000, 8008, 8080, 8081, 8088, 8888, 9000, 9090}\nTLS_PORTS = {443, 465, 636, 989, 990, 993, 995, 8443}\nHOST_SAFE_RE = re.compile(r'^[A-Za-z0-9._:\\[\\]-]{1,253}$')\nPROBE_SET = {'auto', 'raw', 'http', 'tls', 'ftp', 'ssh', 'smtp'}\n\n\ndef clean_host(host):\n    h = str(host or '').strip()\n    if h.startswith('[') and h.endswith(']'):\n        h = h[1:-1]\n    if not h or len(h) > 253 or not HOST_SAFE_RE.match(h):\n        return ''\n    if h.startswith('-') or h.endswith('-') or '..' in h:\n        return ''\n    return h\n\n\ndef parse_ports(raw):\n    raw = str(raw or '').strip()\n    if not raw:\n        return sorted(set(TOP_PORTS))\n    out = set()\n    for part in raw.split(','):\n        part = part.strip()\n        if not part:\n            continue\n        if '-' in part:\n            a, _, b = part.partition('-')\n            if not a.isdigit() or not b.isdigit():\n                return None\n            lo, hi = int(a), int(b)\n            if lo > hi or lo < 1 or hi > 65535 or hi - lo > 4096:\n                return None\n            for p in range(lo, hi + 1):\n                out.add(p)\n                if len(out) > NET_MAX_PORTS:\n                    return None\n        else:\n            if not part.isdigit():\n                return None\n            p = int(part)\n            if p < 1 or p > 65535:\n                return None\n            out.add(p)\n            if len(out) > NET_MAX_PORTS:\n                return None\n    return sorted(out) if out else None\n\n\ndef clamp_float(raw, default, lo, hi):\n    try:\n        v = float(str(raw).strip())\n    except Exception:\n        return default\n    if v != v:\n        return default\n    return max(lo, min(hi, v))\n\n\ndef parse_port(raw, default=None):\n    try:\n        p = int(str(raw or '').strip())\n    except Exception:\n        return default\n    return p if 1 <= p <= 65535 else default\n\n\ndef clean_remote_text(v, max_len=300):\n    s = str(v if v is not None else '')\n    if '\\r' in s or '\\n' in s or '\\x00' in s:\n        return None\n    return s[:max_len]\n\n\ndef resolve_info(host):\n    return socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)[0]\n\n\ndef probe_tcp(info, port, timeout):\n    s = None\n    try:\n        addr = info[4]\n        s = socket.socket(info[0], socket.SOCK_STREAM)\n        s.settimeout(timeout)\n        s.connect((addr[0], port) + tuple(addr[2:]))\n        return True\n    except Exception:\n        return False\n    finally:\n        if s is not None:\n            try:\n                s.close()\n            except Exception:\n                pass\n\n\ndef trace_route(host, max_hops=20, timeout=2.0):\n    \"\"\"Traceroute via the system traceroute/tracepath/tracert (best effort).\"\"\"\n    max_hops = max(1, min(30, int(max_hops or 20)))\n    timeout = max(0.5, min(10.0, float(timeout or 2.0)))\n    tool = shutil.which('traceroute')\n    args = None\n    via = ''\n    if tool:\n        args = [tool, '-n', '-q', '1', '-w', str(int(max(1, round(timeout)))), '-m', str(max_hops), host]\n        via = 'traceroute'\n    else:\n        tool = shutil.which('tracepath')\n        if tool:\n            args = [tool, '-n', '-m', str(max_hops), host]\n            via = 'tracepath'\n        else:\n            tool = shutil.which('tracert') or shutil.which('tracert.exe')\n            if tool:\n                args = [tool, '-d', '-h', str(max_hops), '-w', str(int(max(1, round(timeout * 1000)))), host]\n                via = 'tracert'\n    if not args:\n        return {'ok': False, 'error': 'traceroute/tracepath/tracert not installed on this machine'}\n    if not host:\n        return {'ok': False, 'error': 'Invalid host'}\n    try:\n        p = subprocess.run(args, capture_output=True, text=True, timeout=max(8, max_hops * (timeout + 1)))\n        raw = (p.stdout or '') + (p.stderr or '')\n        lines = [ln.rstrip() for ln in raw.splitlines() if ln.strip()]\n        hops = []\n        for ln in lines:\n            m = re.match(r'^\\s*(\\d+)\\s+(.*)$', ln)\n            if m:\n                hops.append({'ttl': int(m.group(1)), 'detail': m.group(2).strip()[:240]})\n        return {'ok': True, 'host': host, 'via': via, 'lines': lines[:80], 'hops': hops[:40], 'raw': raw[:12000]}\n    except subprocess.TimeoutExpired:\n        return {'ok': False, 'error': 'traceroute timed out'}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:200]}\n\n\ndef scan_ports(host, ports, timeout):\n    try:\n        info = resolve_info(host)\n    except Exception as e:\n        return {'ok': False, 'error': 'DNS lookup failed: ' + str(e)[:160], 'host': host}\n    start = time.time()\n    open_ports = []\n    try:\n        with ThreadPoolExecutor(max_workers=min(128, max(4, len(ports)))) as ex:\n            futs = {ex.submit(probe_tcp, info, p, timeout): p for p in ports}\n            for fut in as_completed(futs):\n                try:\n                    if fut.result():\n                        open_ports.append(futs[fut])\n                except Exception:\n                    pass\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:200], 'host': host}\n    open_ports.sort()\n    return {'ok': True, 'host': host, 'address': info[4][0], 'scanned': len(ports),\n            'timeout': timeout, 'open': open_ports, 'elapsed': round(time.time() - start, 2)}\n\n\ndef recv_banner(sock, limit=8192, first_wait=1.5):\n    chunks = []\n    total = 0\n    sock.settimeout(first_wait)\n    try:\n        data = sock.recv(min(2048, limit))\n        if not data:\n            return b''\n        chunks.append(data)\n        total += len(data)\n        sock.settimeout(0.25)\n        while total < limit:\n            try:\n                data = sock.recv(min(2048, limit - total))\n            except socket.timeout:\n                break\n            if not data:\n                break\n            chunks.append(data)\n            total += len(data)\n    except Exception:\n        pass\n    return b''.join(chunks)\n\n\ndef guess_service(text, port, tls=False):\n    low = (text or '')[:300].lower()\n    if low.startswith('ssh-') or 'ssh-' in low[:40]:\n        return 'ssh'\n    if low.startswith('http/') or 'content-type:' in low or ('server:' in low and low.startswith('http')):\n        return 'https' if tls else 'http'\n    if low.startswith('220'):\n        if 'smtp' in low or 'esmtp' in low:\n            return 'smtp'\n        if 'ftp' in low or 'microsoft ftp' in low:\n            return 'ftp'\n    if low.startswith('* ok') or low.startswith('+ ok'):\n        return 'imap' if low.startswith('*') else 'pop3'\n    if tls and port in (443, 8443):\n        return 'https'\n    return PORT_SERVICES.get(port, 'unknown')\n\n\ndef grab_banner(host, port, probe, timeout):\n    try:\n        info = resolve_info(host)\n    except Exception as e:\n        return {'ok': False, 'error': 'DNS lookup failed: ' + str(e)[:160], 'host': host, 'port': port}\n    start = time.time()\n    s = None\n    tls_info = None\n    try:\n        addr = info[4]\n        s = socket.socket(info[0], socket.SOCK_STREAM)\n        s.settimeout(timeout)\n        s.connect((addr[0], port) + tuple(addr[2:]))\n        use_tls = (probe == 'tls') or (probe == 'auto' and port in TLS_PORTS)\n        if use_tls:\n            ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)\n            ctx.check_hostname = False\n            ctx.verify_mode = ssl.CERT_NONE\n            s = ctx.wrap_socket(s, server_hostname=host)\n            cert = s.getpeercert(binary_form=True) or b''\n            ci = s.cipher() or ()\n            tls_info = {'version': s.version() or '', 'cipher': ci[0] if ci else '', 'cert_bytes': len(cert)}\n        send_http = False\n        if probe == 'http':\n            send_http = True\n        elif probe == 'auto':\n            if (use_tls and port in (443, 8443)) or (not use_tls and port in HTTP_PORTS):\n                send_http = True\n        if send_http:\n            req = ('HEAD / HTTP/1.1\\r\\nHost: %s\\r\\nUser-Agent: Hugin-OSINT/1\\r\\nConnection: close\\r\\n\\r\\n' % host).encode('ascii', 'replace')\n            try:\n                s.sendall(req)\n            except Exception:\n                pass\n        elif probe == 'ftp':\n            try:\n                s.sendall(b'SYST\\r\\n')\n            except Exception:\n                pass\n        elif probe == 'smtp':\n            try:\n                s.sendall(b'EHLO hugin.local\\r\\n')\n            except Exception:\n                pass\n        raw = recv_banner(s, 8192, min(timeout, 2.0))\n        text = raw.decode('utf-8', 'replace')\n        return {'ok': True, 'host': host, 'port': port, 'probe': probe, 'address': info[4][0],\n                'banner': text[:8192], 'bytes': len(raw), 'service': guess_service(text, port, use_tls),\n                'tls': tls_info, 'elapsed': round(time.time() - start, 2)}\n    except socket.timeout:\n        return {'ok': False, 'error': 'Connection timed out', 'host': host, 'port': port}\n    except ConnectionRefusedError:\n        return {'ok': False, 'error': 'Connection refused', 'host': host, 'port': port}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:220], 'host': host, 'port': port}\n    finally:\n        if s is not None:\n            try:\n                s.close()\n            except Exception:\n                pass\n\n\ndef parse_ftp_lines(lines):\n    entries = []\n    for line in lines or []:\n        ln = str(line or '').strip()\n        if not ln or ln.lower().startswith('total '):\n            continue\n        parts = ln.split(None, 8)\n        if len(parts) >= 9 and len(parts[0]) >= 10 and parts[0][0] in ('-', 'd', 'l'):\n            perms = parts[0]\n            try:\n                size = int(parts[4])\n            except Exception:\n                size = 0\n            entries.append({'name': parts[8], 'type': 'dir' if perms[0] == 'd' else ('link' if perms[0] == 'l' else 'file'),\n                            'size': size, 'modify': ' '.join(parts[5:8])})\n            continue\n        wp = ln.split(None, 3)\n        if len(wp) == 4 and ('<dir>' in wp[2].lower() or (wp[1].count(':') and wp[2].isdigit())):\n            is_dir = '<dir>' in wp[2].lower()\n            try:\n                size = 0 if is_dir else int(wp[2])\n            except Exception:\n                size = 0\n            entries.append({'name': wp[3], 'type': 'dir' if is_dir else 'file', 'size': size,\n                            'modify': wp[0] + ' ' + wp[1]})\n            continue\n        entries.append({'name': ln.split('/')[-1], 'type': 'file', 'size': 0, 'modify': ''})\n    return entries\n\n\ndef ftp_connect(host, port, user, password, timeout):\n    import ftplib\n    ftp = ftplib.FTP()\n    ftp.connect(host, port, timeout=timeout)\n    ftp.login(user or 'anonymous', password or 'anonymous@')\n    return ftp\n\n\ndef ftp_list(host, port, user, password, path, timeout):\n    ftp = None\n    try:\n        ftp = ftp_connect(host, port, user, password, timeout)\n        if path and path not in ('/', '.'):\n            ftp.cwd(path)\n        cur = ftp.pwd() or '/'\n        entries = []\n        try:\n            for name, facts in ftp.mlsd(cur):\n                if name in ('.', '..'):\n                    continue\n                t = str(facts.get('type', '')).lower()\n                typ = 'dir' if t in ('dir', 'cdir', 'pdir') else ('link' if t == 'os.unlink' else 'file')\n                raw_size = str(facts.get('size') or '')\n                entries.append({'name': name, 'type': typ, 'size': int(raw_size) if raw_size.isdigit() else 0,\n                                'modify': str(facts.get('modify') or '')})\n        except Exception:\n            lines = []\n            try:\n                ftp.retrlines('LIST', lines.append)\n            except Exception:\n                lines = []\n            entries = parse_ftp_lines(lines)\n            if not entries:\n                names = []\n                try:\n                    names = ftp.nlst()\n                except Exception:\n                    names = []\n                for n in names:\n                    base = str(n).rstrip('/').split('/')[-1]\n                    if not base or base in ('.', '..'):\n                        continue\n                    entries.append({'name': base, 'type': 'dir' if str(n).endswith('/') else 'file', 'size': 0, 'modify': ''})\n        entries.sort(key=lambda e: (0 if e.get('type') == 'dir' else 1, str(e.get('name', '')).lower()))\n        return {'ok': True, 'path': cur, 'entries': entries[:2000], 'count': len(entries)}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:240]}\n    finally:\n        if ftp is not None:\n            try:\n                ftp.quit()\n            except Exception:\n                try:\n                    ftp.close()\n                except Exception:\n                    pass\n\n\ndef ftp_get(host, port, user, password, path, timeout):\n    if not path or path in ('/', '.'):\n        return {'ok': False, 'error': 'No file path given'}\n    ftp = None\n    try:\n        ftp = ftp_connect(host, port, user, password, timeout)\n        buf = io.BytesIO()\n        def _sink(block):\n            if buf.tell() + len(block) > NET_MAX_FILE:\n                raise RuntimeError('File too large (max 5 MB)')\n            buf.write(block)\n        ftp.retrbinary('RETR ' + path, _sink, blocksize=8192)\n        raw = buf.getvalue()\n        return {'ok': True, 'name': path.rstrip('/').split('/')[-1] or 'download',\n                'size': len(raw), 'data': base64.b64encode(raw).decode('ascii')}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:240]}\n    finally:\n        if ftp is not None:\n            try:\n                ftp.quit()\n            except Exception:\n                try:\n                    ftp.close()\n                except Exception:\n                    pass\n\n\ndef sftp_connect(host, port, user, password, timeout):\n    import paramiko\n    client = paramiko.SSHClient()\n    if SFTP_TRUST_ANY:\n        client.set_missing_host_key_policy(paramiko.AutoAddPolicy())\n    else:\n        try:\n            client.load_system_host_keys()\n        except Exception:\n            pass\n        client.set_missing_host_key_policy(paramiko.RejectPolicy())\n    kwargs = {'hostname': host, 'port': port, 'username': user or '', 'timeout': timeout,\n              'banner_timeout': timeout, 'auth_timeout': timeout}\n    if password:\n        kwargs['password'] = password\n    else:\n        kwargs['allow_agent'] = True\n        kwargs['look_for_keys'] = True\n    try:\n        client.connect(**kwargs)\n    except Exception as e:\n        try:\n            client.close()\n        except Exception:\n            pass\n        msg = str(e)\n        if 'known_hosts' in msg.lower():\n            raise RuntimeError('Unknown SFTP host key - add the host to known_hosts, or set HUGIN_SFTP_TRUST_ANY=1 to accept any host key')\n        raise\n    return client\n\n\ndef sftp_list(host, port, user, password, path, timeout):\n    client = None\n    sftp = None\n    try:\n        client = sftp_connect(host, port, user, password, timeout)\n        sftp = client.open_sftp()\n        cur = sftp.normalize(path or '.')\n        entries = []\n        for attr in sftp.listdir_attr(path or '.'):\n            mode = attr.st_mode or 0\n            typ = 'dir' if statmod.S_ISDIR(mode) else ('link' if statmod.S_ISLNK(mode) else 'file')\n            modify = ''\n            if attr.st_mtime:\n                try:\n                    modify = datetime.datetime.fromtimestamp(attr.st_mtime, datetime.timezone.utc).strftime('%Y-%m-%d %H:%M')\n                except Exception:\n                    modify = ''\n            entries.append({'name': attr.filename, 'type': typ, 'size': int(attr.st_size or 0), 'modify': modify})\n        entries.sort(key=lambda e: (0 if e.get('type') == 'dir' else 1, str(e.get('name', '')).lower()))\n        return {'ok': True, 'path': cur, 'entries': entries[:2000], 'count': len(entries)}\n    except ImportError:\n        return {'ok': False, 'error': 'SFTP requires paramiko - run: pip install paramiko'}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:240]}\n    finally:\n        try:\n            if sftp is not None:\n                sftp.close()\n        except Exception:\n            pass\n        try:\n            if client is not None:\n                client.close()\n        except Exception:\n            pass\n\n\ndef sftp_get(host, port, user, password, path, timeout):\n    if not path or path in ('/', '.'):\n        return {'ok': False, 'error': 'No file path given'}\n    client = None\n    sftp = None\n    try:\n        client = sftp_connect(host, port, user, password, timeout)\n        sftp = client.open_sftp()\n        chunks = []\n        total = 0\n        with sftp.open(path, 'rb') as fh:\n            while True:\n                block = fh.read(32768)\n                if not block:\n                    break\n                total += len(block)\n                if total > NET_MAX_FILE:\n                    return {'ok': False, 'error': 'File too large (max 5 MB)'}\n                chunks.append(block)\n        raw = b''.join(chunks)\n        return {'ok': True, 'name': path.rstrip('/').split('/')[-1] or 'download',\n                'size': len(raw), 'data': base64.b64encode(raw).decode('ascii')}\n    except ImportError:\n        return {'ok': False, 'error': 'SFTP requires paramiko - run: pip install paramiko'}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:240]}\n    finally:\n        try:\n            if sftp is not None:\n                sftp.close()\n        except Exception:\n            pass\n        try:\n            if client is not None:\n                client.close()\n        except Exception:\n            pass\n\n\ndef remote_request(proto, params):\n    host = clean_host(params.get('host') or '')\n    port = parse_port(params.get('port'), 21 if proto == 'ftp' else 22)\n    action = str(params.get('action') or 'list').lower()\n    timeout = clamp_float(params.get('timeout'), 10.0, 2.0, 30.0)\n    user = clean_remote_text(params.get('user') or '', 128)\n    password = clean_remote_text(params.get('pass') or '', 256)\n    path = clean_remote_text(params.get('path') or '', 500)\n    if not host or port is None or user is None or password is None or path is None:\n        return 400, {'ok': False, 'error': 'Invalid host, port, credentials or path'}\n    if action not in ('list', 'get'):\n        return 400, {'ok': False, 'error': 'Unknown action (use list or get)'}\n    fn = (ftp_list if proto == 'ftp' else sftp_list) if action == 'list' else (ftp_get if proto == 'ftp' else sftp_get)\n    return 200, fn(host, port, user, password, path, timeout)\n\n\ndef worker_running():\n    with LOCK:\n        return WORKER['server'] is not None\n\n\ndef start_worker(clear_stop=True):\n    with LOCK:\n        if WORKER['server'] is not None:\n            if clear_stop:\n                WORKER['stop_requested'] = False\n            return True, 'already running'\n        if clear_stop:\n            WORKER['stop_requested'] = False\n    try:\n        srv = ThreadingHTTPServer(('127.0.0.1', PORT), WorkerH)\n    except OSError as e:\n        return False, str(e)\n    th = threading.Thread(target=srv.serve_forever, daemon=True)\n    with LOCK:\n        WORKER['server'] = srv\n        WORKER['thread'] = th\n    th.start()\n    return True, 'started'\n\n\ndef stop_worker():\n    with LOCK:\n        srv = WORKER['server']\n        procs = [p for p in PROCS.values() if p]\n        WORKER['stop_requested'] = True\n    if srv is None:\n        return False, 'not running'\n    for p in procs:\n        try:\n            p.terminate()\n        except Exception:\n            pass\n    srv.shutdown()\n    srv.server_close()\n    with LOCK:\n        WORKER['server'] = None\n        WORKER['thread'] = None\n    return True, 'stopped'\n\n\ndef watchdog():\n    \"\"\"Keeps the worker running - restarts automatically after a crash, but not after a manual Stop.\"\"\"\n    while True:\n        time.sleep(2)\n        with LOCK:\n            stopped = bool(WORKER.get('stop_requested'))\n        if not stopped and not worker_running():\n            try:\n                start_worker(clear_stop=False)\n            except Exception:\n                pass\n\n\ndef server_file():\n    try:\n        return os.path.abspath(__file__)\n    except NameError:\n        return ''\n\n\ndef script_sha256():\n    import hashlib\n    path = server_file()\n    if not path:\n        return ''\n    try:\n        with open(path, 'rb') as f:\n            return hashlib.sha256(f.read()).hexdigest()\n    except Exception:\n        return ''\n\n\ndef status_obj():\n    up = upscale_bin()\n    return {'ok': True, 'manager': True, 'worker': worker_running(),\n            'script_path': server_file(), 'script_sha256': script_sha256(),\n            'version': VERSION, 'active_scan': True, 'ftp': True, 'collab': True,\n            'sftp': bool(importlib.util.find_spec('paramiko')),\n            'holehe': bool(shutil.which('holehe')),\n            'maigret': bool(shutil.which('maigret')),\n            'sherlock': bool(shutil.which('sherlock')),\n            'theharvester': bool(th_bin()),\n            'exiftool': bool(exif_bin()),\n            'youtube': True,\n            'upscale': bool(up),\n            'upscale_backend': 'realesrgan-ncnn-vulkan' if up else None,\n            'tools': {t: bool(shutil.which(c[0])) for t, c in CMDS.items()},\n            'port': PORT, 'control': CTRL_PORT}\n\n\n\ndef collab_item_key(x):\n    if not isinstance(x, dict):\n        return ''\n    return str(x.get('updatedAt') or x.get('at') or x.get('createdAt') or x.get('resolvedAt') or '')\n\n\ndef collab_merge_list(a, b):\n    out = {}\n    for seq in (a or [], b or []):\n        if not isinstance(seq, list):\n            continue\n        for x in seq:\n            if not isinstance(x, dict):\n                continue\n            key = str(x.get('id') or x.get('name') or x.get('title') or '')\n            if not key:\n                continue\n            cur = out.get(key)\n            if cur is None or collab_item_key(x) >= collab_item_key(cur):\n                out[key] = x\n    return list(out.values())\n\n\ndef collab_nodes_get():\n    with COLLAB_LOCK:\n        n = COLLAB.setdefault('nodes', {})\n        now = time.time()\n        pres = n.setdefault('presence', {})\n        for k in list(pres.keys()):\n            try:\n                if now - float(pres[k].get('_ts') or 0) > 20:\n                    del pres[k]\n            except Exception:\n                del pres[k]\n        presence = {k: {kk: vv for kk, vv in v.items() if kk != '_ts'} for k, v in pres.items()}\n        return {'ok': True, 'workspaceId': COLLAB.get('workspaceId') or 'hugin-local-workspace',\n                'revision': n.get('revision', 0), 'updatedAt': n.get('updatedAt', ''),\n                'graph': n.get('graph'), 'graphBy': n.get('graphBy', ''),\n                'comments': dict(n.get('comments') or {}), 'locks': dict(n.get('locks') or {}),\n                'shares': list(n.get('shares') or []), 'presence': presence}\n\n\ndef collab_nodes_update(payload):\n    if not isinstance(payload, dict):\n        return {'ok': False, 'error': 'Invalid graph sync payload'}\n    now = time.time()\n    with COLLAB_LOCK:\n        n = COLLAB.setdefault('nodes', {})\n        if isinstance(payload.get('graph'), dict) and payload['graph'].get('nodes'):\n            incoming_ts = str(payload.get('graphUpdatedAt') or payload.get('updatedAt') or '')\n            current_ts = str(n.get('updatedAt') or '')\n            if not n.get('graph') or incoming_ts >= current_ts:\n                n['graph'] = payload['graph']\n                n['updatedAt'] = incoming_ts or time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())\n                n['graphBy'] = str(payload.get('by') or '')[:80]\n        comments = n.setdefault('comments', {})\n        for nid, arr in (payload.get('comments') or {}).items():\n            if not isinstance(arr, list):\n                continue\n            bucket = {str(c.get('id')): c for c in comments.get(str(nid), []) if isinstance(c, dict) and c.get('id')}\n            for c in arr:\n                if isinstance(c, dict) and c.get('id'):\n                    cid = str(c['id'])\n                    if cid not in bucket or str(c.get('at') or '') >= str(bucket[cid].get('at') or ''):\n                        bucket[cid] = c\n            comments[str(nid)] = sorted(bucket.values(), key=lambda x: str(x.get('at') or ''))[-80:]\n        locks = n.setdefault('locks', {})\n        for nid, lock in (payload.get('locks') or {}).items():\n            if not isinstance(lock, dict):\n                continue\n            cur = locks.get(str(nid)) or {}\n            if float(lock.get('at') or 0) >= float(cur.get('at') or 0):\n                locks[str(nid)] = lock\n        shares = n.setdefault('shares', [])\n        seen = {str(x.get('id')): x for x in shares if isinstance(x, dict) and x.get('id')}\n        for sh in (payload.get('shares') or []):\n            if isinstance(sh, dict) and sh.get('id'):\n                seen[str(sh['id'])] = sh\n        n['shares'] = list(seen.values())[-30:]\n        pres = n.setdefault('presence', {})\n        for k in list(pres.keys()):\n            try:\n                if now - float(pres[k].get('_ts') or 0) > 20:\n                    del pres[k]\n            except Exception:\n                del pres[k]\n        if isinstance(payload.get('presence'), dict):\n            for tab, entry in payload['presence'].items():\n                if not isinstance(entry, dict):\n                    continue\n                item = dict(entry)\n                item['_ts'] = now\n                pres[str(tab)[:80]] = item\n        n['revision'] = int(n.get('revision') or 0) + 1\n    return collab_nodes_get()\n\n\ndef collab_merge_workspace(payload):\n    with COLLAB_LOCK:\n        if not isinstance(payload, dict):\n            return {'ok': False, 'error': 'Invalid workspace JSON'}\n        if payload.get('huginEncrypted'):\n            COLLAB['encrypted'] = payload\n            COLLAB['revision'] = int(COLLAB.get('revision') or 0) + 1\n            COLLAB['updatedAt'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())\n            return {'ok': True, 'encrypted': True, 'revision': COLLAB['revision'], 'updatedAt': COLLAB['updatedAt']}\n        if COLLAB.get('encrypted'):\n            return {'ok': False, 'error': 'Workspace is encrypted; sync with the passphrase'}\n        if payload.get('workspaceId'):\n            COLLAB['workspaceId'] = str(payload.get('workspaceId'))[:120]\n        by_id = {str(c.get('id')): c for c in COLLAB.get('cases', []) if isinstance(c, dict) and c.get('id')}\n        for c in payload.get('cases') or []:\n            if not isinstance(c, dict) or not c.get('id'):\n                continue\n            cid = str(c.get('id'))\n            cur = by_id.get(cid)\n            if cur is None or str(c.get('updatedAt') or '') >= str(cur.get('updatedAt') or ''):\n                by_id[cid] = c\n        tomb = dict(COLLAB.get('tombstones') or {})\n        for k, v in (payload.get('tombstones') or {}).items():\n            try:\n                if float(v) > float(tomb.get(k) or 0):\n                    tomb[k] = v\n            except Exception:\n                pass\n        cases = []\n        for cid, c in by_id.items():\n            try:\n                ct = time.mktime(time.strptime(str(c.get('updatedAt') or '')[:19], '%Y-%m-%dT%H:%M:%S')) * 1000\n            except Exception:\n                ct = 0\n            if tomb.get(cid):\n                try:\n                    if float(tomb.get(cid)) > ct:\n                        continue\n                except Exception:\n                    pass\n            cases.append(c)\n        COLLAB['cases'] = cases\n        COLLAB['tombstones'] = tomb\n        COLLAB['team'] = collab_merge_list(COLLAB.get('team') or [], payload.get('team') or [])\n        COLLAB['reports'] = collab_merge_list(COLLAB.get('reports') or [], payload.get('reports') or [])\n        rt = dict(COLLAB.get('reportTombstones') or {})\n        for k, v in (payload.get('reportTombstones') or {}).items():\n            try:\n                if float(v) > float(rt.get(k) or 0):\n                    rt[k] = v\n            except Exception:\n                pass\n        COLLAB['reportTombstones'] = rt\n        COLLAB['reports'] = [x for x in COLLAB['reports'] if not (rt.get(str(x.get('id'))) and float(rt.get(str(x.get('id')))) > float(x.get('updatedAtMs') or 0))]\n        COLLAB['plugins'] = collab_merge_list(COLLAB.get('plugins') or [], payload.get('plugins') or [])\n        COLLAB['resources'] = collab_merge_list(COLLAB.get('resources') or [], payload.get('resources') or [])\n        COLLAB['revision'] = int(COLLAB.get('revision') or 0) + 1\n        COLLAB['updatedAt'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())\n        return {'ok': True, 'revision': COLLAB['revision'], 'updatedAt': COLLAB['updatedAt'], 'cases': len(cases), 'team': len(COLLAB['team']), 'reports': len(COLLAB['reports']), 'plugins': len(COLLAB['plugins']), 'resources': len(COLLAB['resources'])}\n\n\ndef webhook_push(hook, payload):\n    with WEBHOOK_LOCK:\n        arr = WEBHOOK_EVENTS.setdefault(hook, [])\n        arr.append({'at': time.time(), 'payload': payload})\n        if len(arr) > 50:\n            del arr[:-50]\n    return {'ok': True}\n\n\ndef webhook_poll(hook):\n    with WEBHOOK_LOCK:\n        arr = WEBHOOK_EVENTS.pop(hook, [])\n    return {'ok': True, 'events': arr}\n\n\ndef collab_get_workspace():\n    with COLLAB_LOCK:\n        if COLLAB.get('encrypted'):\n            out = dict(COLLAB['encrypted'])\n            out['ok'] = True\n            out['revision'] = COLLAB.get('revision', 0)\n            out['updatedAt'] = COLLAB.get('updatedAt', '')\n            return out\n        return {'ok': True, 'workspaceId': COLLAB.get('workspaceId') or 'hugin-local-workspace',\n                'revision': COLLAB.get('revision', 0), 'updatedAt': COLLAB.get('updatedAt', ''),\n                'cases': list(COLLAB.get('cases') or []), 'team': list(COLLAB.get('team') or []),\n                'tombstones': dict(COLLAB.get('tombstones') or {}), 'reports': list(COLLAB.get('reports') or []),\n                'reportTombstones': dict(COLLAB.get('reportTombstones') or {}), 'plugins': list(COLLAB.get('plugins') or []),\n                'resources': list(COLLAB.get('resources') or [])}\n\n\ndef collab_presence_update(payload):\n    now = time.time()\n    with COLLAB_LOCK:\n        pres = COLLAB.setdefault('presence', {})\n        for k in list(pres.keys()):\n            try:\n                if now - float(pres[k].get('_ts') or 0) > 15:\n                    del pres[k]\n            except Exception:\n                del pres[k]\n        if isinstance(payload, dict) and payload.get('tab'):\n            tab = str(payload.get('tab'))[:80]\n            if payload.get('leave'):\n                pres.pop(tab, None)\n            else:\n                entry = payload.get('entry') if isinstance(payload.get('entry'), dict) else {}\n                entry = dict(entry)\n                entry['_ts'] = now\n                entry['at'] = int(now * 1000)\n                pres[tab] = entry\n        clean = {k: {kk: vv for kk, vv in v.items() if kk != '_ts'} for k, v in pres.items()}\n        return {'ok': True, 'entries': clean}\n\n\ndef collab_presence_get():\n    now = time.time()\n    with COLLAB_LOCK:\n        pres = COLLAB.get('presence') or {}\n        for k in list(pres.keys()):\n            try:\n                if now - float(pres[k].get('_ts') or 0) > 15:\n                    del pres[k]\n            except Exception:\n                del pres[k]\n        clean = {k: {kk: vv for kk, vv in v.items() if kk != '_ts'} for k, v in pres.items()}\n        return {'ok': True, 'entries': clean}\n\n\n\ndef _tls_dn(seq):\n    try:\n        parts = []\n        for rdn in seq or []:\n            for k, v in rdn:\n                parts.append(str(k) + '=' + str(v))\n        return ', '.join(parts)\n    except Exception:\n        return ''\n\n\ndef _tls_fingerprint(der):\n    import hashlib\n    return hashlib.sha256(der or b'').hexdigest()\n\n\ndef _tls_cert_info(der, include_pem=False):\n    import hashlib, tempfile as _tf\n    info = {'fingerprint_sha256': _tls_fingerprint(der), 'subject': '', 'issuer': '', 'not_before': '', 'not_after': '', 'serial': '', 'san': [], 'days_left': None, 'error': ''}\n    if include_pem:\n        try:\n            info['pem'] = ssl.DER_cert_to_PEM_cert(der)\n        except Exception:\n            info['pem'] = ''\n    try:\n        pem = ssl.DER_cert_to_PEM_cert(der)\n        path = ''\n        with _tf.NamedTemporaryFile('w', suffix='.pem', delete=False, encoding='ascii') as f:\n            f.write(pem)\n            path = f.name\n        try:\n            dec = ssl._ssl._test_decode_cert(path)\n        finally:\n            try:\n                os.unlink(path)\n            except Exception:\n                pass\n        info['subject'] = _tls_dn(dec.get('subject') or [])\n        info['issuer'] = _tls_dn(dec.get('issuer') or [])\n        info['not_before'] = dec.get('notBefore') or ''\n        info['not_after'] = dec.get('notAfter') or ''\n        info['serial'] = str(dec.get('serialNumber') or '')\n        info['san'] = [str(v) for _t, v in (dec.get('subjectAltName') or []) if v]\n        if info['not_after']:\n            try:\n                from email.utils import parsedate_to_datetime\n                dt = parsedate_to_datetime(info['not_after'])\n                info['days_left'] = int((dt - datetime.datetime.now(datetime.timezone.utc)).total_seconds() // 86400)\n                info['not_after_iso'] = dt.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')\n            except Exception:\n                pass\n        if info['not_before']:\n            try:\n                from email.utils import parsedate_to_datetime\n                dt2 = parsedate_to_datetime(info['not_before'])\n                info['not_before_iso'] = dt2.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')\n            except Exception:\n                pass\n        info['sha256'] = info['fingerprint_sha256']\n    except Exception as e:\n        info['error'] = str(e)[:180]\n    return info\n\n\ndef inspect_tls(host, port=443, timeout=3.0):\n    import hashlib\n    start = time.time()\n    try:\n        info = resolve_info(host)\n    except Exception as e:\n        return {'ok': False, 'error': 'DNS lookup failed: ' + str(e)[:160], 'host': host, 'port': port}\n    ss = None\n    verified = False\n    verify_error = ''\n    addr = info[4]\n    # First try a fully verified connection.\n    try:\n        ctx = ssl.create_default_context()\n        ctx.check_hostname = True\n        ctx.verify_mode = ssl.CERT_REQUIRED\n        raw = socket.socket(info[0], socket.SOCK_STREAM)\n        raw.settimeout(timeout)\n        raw.connect((addr[0], port) + tuple(addr[2:]))\n        ss = ctx.wrap_socket(raw, server_hostname=host)\n        verified = True\n    except Exception as e:\n        verify_error = str(e)[:220]\n        try:\n            if ss is not None:\n                ss.close()\n        except Exception:\n            pass\n        try:\n            ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)\n            ctx.check_hostname = False\n            ctx.verify_mode = ssl.CERT_NONE\n            raw = socket.socket(info[0], socket.SOCK_STREAM)\n            raw.settimeout(timeout)\n            raw.connect((addr[0], port) + tuple(addr[2:]))\n            ss = ctx.wrap_socket(raw, server_hostname=host)\n        except Exception as e2:\n            return {'ok': False, 'error': 'TLS connection failed: ' + str(e2)[:200], 'host': host, 'port': port, 'address': addr[0], 'verify_error': verify_error}\n    try:\n        der = ss.getpeercert(binary_form=True) or b''\n        if not der:\n            return {'ok': False, 'error': 'No TLS certificate presented', 'host': host, 'port': port}\n        ci = ss.cipher() or ()\n        version = ss.version() or ''\n        cert = _tls_cert_info(der, include_pem=True)\n        chain = []\n        try:\n            get_chain = getattr(ss, 'get_verified_chain', None) if verified else getattr(ss, 'get_unverified_chain', None)\n            if not callable(get_chain):\n                get_chain = getattr(ss, 'get_unverified_chain', None)\n            if callable(get_chain):\n                raw_chain = get_chain() or []\n                for idx, cc in enumerate(raw_chain):\n                    try:\n                        cder = cc.public_bytes(ssl.Encoding.DER) if hasattr(cc, 'public_bytes') else b''\n                    except Exception:\n                        cder = b''\n                    if cder:\n                        ci_info = _tls_cert_info(cder)\n                        ci_info['position'] = idx\n                        chain.append(ci_info)\n        except Exception:\n            chain = []\n        if not chain and der:\n            leaf_small = dict(cert)\n            leaf_small.pop('pem', None)\n            leaf_small['position'] = 0\n            chain = [leaf_small]\n        alpn = ''\n        try:\n            alpn = ss.selected_alpn_protocol() or ''\n        except Exception:\n            pass\n        return {'ok': True, 'host': host, 'port': port, 'address': addr[0], 'version': version,\n                'cipher': {'name': ci[0] if len(ci) > 0 else '', 'protocol': ci[1] if len(ci) > 1 else '', 'bits': ci[2] if len(ci) > 2 else 0},\n                'alpn': alpn, 'verified': verified, 'verify_error': verify_error,\n                'cert': cert, 'chain': chain, 'chain_length': len(chain) or 1,\n                'elapsed': round(time.time() - start, 2)}\n    except Exception as e:\n        return {'ok': False, 'error': 'TLS inspection failed: ' + str(e)[:200], 'host': host, 'port': port}\n    finally:\n        try:\n            if ss is not None:\n                ss.close()\n        except Exception:\n            pass\n\n\nclass BaseH(BaseHTTPRequestHandler):\n    def _origin_ok(self):\n        return origin_allowed(self.headers.get('Origin'))\n\n    def _token_ok(self):\n        if not AUTH_TOKEN:\n            return True  # in-process tests only; run_cli always configures a token\n        got = str(self.headers.get('X-Hugin-Token') or '')\n        try:\n            return hmac.compare_digest(got, str(AUTH_TOKEN))\n        except Exception:\n            return False\n\n    def _guard(self):\n        if not self._origin_ok():\n            self._json({'ok': False, 'error': 'origin not allowed'}, 403)\n            return False\n        if not self._token_ok():\n            self._json({'ok': False, 'error': 'missing or invalid X-Hugin-Token'}, 401)\n            return False\n        return True\n\n    def _cors_headers(self):\n        o = self.headers.get('Origin')\n        if o and origin_allowed(o):\n            self.send_header('Access-Control-Allow-Origin', o)\n            self.send_header('Vary', 'Origin')\n\n    def _json(self, obj, code=200):\n        b = json.dumps(obj).encode('utf-8')\n        try:\n            self.send_response(code)\n            self.send_header('Content-Type', 'application/json; charset=utf-8')\n            self._cors_headers()\n            self.send_header('Content-Length', str(len(b)))\n            self.end_headers()\n            self.wfile.write(b)\n        except Exception:\n            pass\n\n    def do_OPTIONS(self):\n        if not self._origin_ok():\n            self.send_response(403)\n            self.end_headers()\n            return\n        self.send_response(204)\n        self._cors_headers()\n        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')\n        self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-Hugin-Token')\n        self.end_headers()\n\n    def log_message(self, *a):\n        pass\n\n\nclass WorkerH(BaseH):\n    def do_GET(self):\n        if not self._guard():\n            return\n        from urllib.parse import urlparse, parse_qs\n        u = urlparse(self.path)\n        q = parse_qs(u.query)\n        if u.path == '/status':\n            self._json(status_obj())\n            return\n        if u.path == '/collab/workspace':\n            self._json(collab_get_workspace())\n            return\n        if u.path == '/collab/presence':\n            self._json(collab_presence_get())\n            return\n        if u.path == '/collab/nodes':\n            self._json(collab_nodes_get())\n            return\n        if u.path == '/trigger/poll':\n            hook = (q.get('hook') or [''])[0].strip()\n            if not hook or not re.fullmatch(r'[A-Za-z0-9_-]{4,80}', hook):\n                self._json({'ok': False, 'error': 'invalid hook'}, 400)\n                return\n            self._json(webhook_poll(hook))\n            return\n        if u.path == '/scan':\n            em = (q.get('email') or [''])[0].strip().lower()\n            if not EMAIL_RE.match(em):\n                self._json({'ok': False, 'error': 'invalid email'}, 400)\n                return\n            jid = uuid.uuid4().hex[:12]\n            JOBS[jid] = {'email': em, 'target': em, 'tool': 'holehe',\n                         'started': time.time(), 'results': [], 'checked': 0, 'done': False}\n            threading.Thread(target=run_scan, args=(jid, em, 'holehe'), daemon=True).start()\n            self._json({'ok': True, 'job': jid})\n            return\n        if u.path == '/user_scan':\n            tool = (q.get('tool') or [''])[0].lower()\n            user = (q.get('username') or [''])[0].strip()\n            if tool not in ('maigret', 'sherlock') or not USERNAME_RE.match(user):\n                self._json({'ok': False, 'error': 'invalid username or tool'}, 400)\n                return\n            jid = uuid.uuid4().hex[:12]\n            JOBS[jid] = {'email': '', 'target': user, 'tool': tool,\n                         'started': time.time(), 'results': [], 'checked': 0, 'done': False}\n            threading.Thread(target=run_scan, args=(jid, user, tool), daemon=True).start()\n            self._json({'ok': True, 'job': jid})\n            return\n        if u.path == '/domain_scan':\n            dom = (q.get('domain') or [''])[0].strip().lower()\n            dom = re.sub(r'^https?://', '', dom).split('/')[0].strip()\n            sources = (q.get('sources') or [''])[0].strip() or TH_SOURCES\n            if not DOMAIN_RE.match(dom) or not re.fullmatch(r'[a-z0-9,-]{2,300}', sources, re.I):\n                self._json({'ok': False, 'error': 'invalid domain or sources'}, 400)\n                return\n            jid = uuid.uuid4().hex[:12]\n            JOBS[jid] = {'email': '', 'target': dom, 'tool': 'theharvester',\n                         'started': time.time(), 'results': [], 'checked': 0, 'done': False,\n                         'sources': sources}\n            threading.Thread(target=run_domain_scan, args=(jid, dom, sources), daemon=True).start()\n            self._json({'ok': True, 'job': jid})\n            return\n        if u.path == '/wayback':\n            try:\n                lim_raw = (q.get('limit') or ['500'])[0] or '500'\n                try:\n                    lim = int(lim_raw)\n                except Exception:\n                    lim = 500\n                lim = max(1, min(lim, 1000))\n                res = wayback_lookup((q.get('url') or [''])[0],\n                                     (q.get('from') or [''])[0], (q.get('to') or [''])[0],\n                                     lim,\n                                     (q.get('status') or ['200'])[0])\n            except Exception as e:\n                res = {'ok': False, 'error': str(e) or 'Wayback error'}\n            self._json(res, 200 if res.get('ok') else 400)\n            return\n        if u.path == '/youtube':\n            try:\n                res = resolve_youtube((q.get('q') or [''])[0])\n            except Exception as e:\n                res = {'ok': False, 'error': str(e) or 'YouTube error'}\n            self._json(res, 200 if res.get('ok') else 400)\n            return\n        if u.path == '/net_ports':\n            host = clean_host((q.get('host') or [''])[0])\n            ports = parse_ports((q.get('ports') or [''])[0])\n            timeout = clamp_float((q.get('timeout') or [''])[0], 0.8, 0.1, 5.0)\n            if not host:\n                self._json({'ok': False, 'error': 'Invalid host'}, 400)\n                return\n            if ports is None:\n                self._json({'ok': False, 'error': 'Invalid port list (1-65535, commas/ranges, max 2048 ports)'}, 400)\n                return\n            self._json(scan_ports(host, ports, timeout), 200)\n            return\n        if u.path == '/net_banner':\n            host = clean_host((q.get('host') or [''])[0])\n            port = parse_port((q.get('port') or [''])[0])\n            probe = ((q.get('probe') or ['auto'])[0] or 'auto').lower()\n            timeout = clamp_float((q.get('timeout') or [''])[0], 2.0, 0.2, 10.0)\n            if not host or port is None:\n                self._json({'ok': False, 'error': 'Invalid host or port'}, 400)\n                return\n            if probe not in PROBE_SET:\n                self._json({'ok': False, 'error': 'Unknown probe (use auto, raw, http, tls, ftp, ssh or smtp)'}, 400)\n                return\n            self._json(grab_banner(host, port, probe, timeout), 200)\n            return\n        if u.path == '/net_tls':\n            host = clean_host((q.get('host') or [''])[0])\n            port = parse_port((q.get('port') or ['443'])[0], 443)\n            timeout = clamp_float((q.get('timeout') or ['3.0'])[0], 3.0, 0.5, 10.0)\n            if not host or port is None:\n                self._json({'ok': False, 'error': 'Invalid host or port'}, 400)\n                return\n            self._json(inspect_tls(host, port, timeout), 200)\n            return\n        if u.path == '/net_traceroute':\n            host = clean_host((q.get('host') or [''])[0])\n            if not host:\n                self._json({'ok': False, 'error': 'Invalid host'}, 400)\n                return\n            try:\n                max_hops = int((q.get('max_hops') or ['20'])[0])\n            except Exception:\n                max_hops = 20\n            try:\n                timeout = float((q.get('timeout') or ['2'])[0])\n            except Exception:\n                timeout = 2.0\n            self._json(trace_route(host, max_hops, timeout), 200)\n            return\n        if u.path in ('/net_ftp', '/net_sftp'):\n            proto = 'ftp' if u.path == '/net_ftp' else 'sftp'\n            if 'user' in q or 'pass' in q:\n                self._json({'ok': False, 'error': 'Send FTP/SFTP credentials in the POST JSON body, not in the URL query string'}, 400)\n                return\n            params = {k: (q.get(k) or [''])[0] for k in ('host', 'port', 'action', 'timeout', 'path')}\n            code, res = remote_request(proto, params)\n            self._json(res, code)\n            return\n        if u.path == '/job':\n            job = JOBS.get((q.get('id') or [''])[0])\n            if not job:\n                self._json({'ok': False, 'error': 'job does not exist'}, 404)\n                return\n            with LOCK:\n                snap = {'ok': True, 'done': job['done'],\n                        'checked': job.get('checked', len(job['results'])),\n                        'elapsed': round(time.time() - job['started'], 1),\n                        'results': list(job['results']),\n                        'email': job.get('email', ''),\n                        'target': job.get('target', ''),\n                        'tool': job.get('tool', '')}\n                if job.get('groups'):\n                    snap['groups'] = dict(job['groups'])\n                if job.get('error'):\n                    snap['error'] = job['error']\n                if job.get('timedout'):\n                    snap['timedout'] = True\n            self._json(snap)\n            return\n        self._json({'ok': False, 'error': 'unknown path'}, 404)\n\n    def do_POST(self):\n        from urllib.parse import urlparse, parse_qs\n        u = urlparse(self.path)\n        q0 = parse_qs(u.query)\n        if u.path == '/trigger/webhook':\n            supplied = (q0.get('token') or [''])[0]\n            if AUTH_TOKEN and not hmac.compare_digest(str(supplied), str(AUTH_TOKEN)):\n                self._json({'ok': False, 'error': 'missing or invalid webhook token'}, 401)\n                return\n            if not self._origin_ok():\n                self._json({'ok': False, 'error': 'origin not allowed'}, 403)\n                return\n            hook = (q0.get('hook') or [''])[0].strip()\n            if not hook or not re.fullmatch(r'[A-Za-z0-9_-]{4,80}', hook):\n                self._json({'ok': False, 'error': 'invalid hook'}, 400)\n                return\n            try:\n                n = int(self.headers.get('Content-Length') or 0)\n            except Exception:\n                n = 0\n            if n < 0 or n > 65536:\n                self._json({'ok': False, 'error': 'payload too large'}, 413)\n                return\n            raw = self.rfile.read(n) if n else b''\n            try:\n                ct = str(self.headers.get('Content-Type') or '')\n                payload = json.loads(raw.decode('utf-8')) if raw and 'json' in ct.lower() else raw.decode('utf-8', 'replace')\n            except Exception:\n                payload = raw.decode('utf-8', 'replace')\n            self._json(webhook_push(hook, payload))\n            return\n        if not self._guard():\n            return\n        if u.path not in ('/exif', '/upscale', '/collab/workspace', '/collab/presence', '/collab/nodes', '/net_ftp', '/net_sftp'):\n            self._json({'ok': False, 'error': 'unknown path'}, 404)\n            return\n        q = parse_qs(u.query)\n        if u.path in ('/net_ftp', '/net_sftp'):\n            try:\n                n = int(self.headers.get('Content-Length') or 0)\n            except Exception:\n                n = 0\n            if n < 0 or n > 64 * 1024:\n                self._json({'ok': False, 'error': 'request body too large'}, 413)\n                return\n            raw = self.rfile.read(n) if n else b'{}'\n            try:\n                payload = json.loads((raw or b'{}').decode('utf-8'))\n            except Exception:\n                self._json({'ok': False, 'error': 'invalid JSON'}, 400)\n                return\n            if not isinstance(payload, dict):\n                self._json({'ok': False, 'error': 'invalid JSON'}, 400)\n                return\n            merged = {k: (q.get(k) or [''])[0] for k in ('host', 'port', 'action', 'timeout', 'path')}\n            for k in ('host', 'port', 'action', 'timeout', 'path', 'user', 'pass'):\n                if k in payload:\n                    merged[k] = payload[k]\n            code, res = remote_request('ftp' if u.path == '/net_ftp' else 'sftp', merged)\n            self._json(res, code)\n            return\n        name = (q.get('name') or [''])[0]\n        try:\n            n = int(self.headers.get('Content-Length') or 0)\n        except Exception:\n            n = 0\n        if u.path in ('/collab/workspace', '/collab/presence', '/collab/nodes'):\n            if n > 12 * 1024 * 1024:\n                self._json({'ok': False, 'error': 'workspace payload too large'}, 413)\n                return\n            raw = self.rfile.read(n) if n else b'{}'\n            try:\n                payload = json.loads(raw.decode('utf-8'))\n            except Exception:\n                self._json({'ok': False, 'error': 'invalid JSON'}, 400)\n                return\n            if u.path == '/collab/workspace':\n                res = collab_merge_workspace(payload)\n                self._json(res, 200 if res.get('ok') else 409)\n            elif u.path == '/collab/nodes':\n                self._json(collab_nodes_update(payload), 200)\n            else:\n                self._json(collab_presence_update(payload), 200)\n            return\n        if not n or n > MAX_UPLOAD:\n            self._json({'ok': False, 'error': 'file is too large (max 50 MB)'}, 413)\n            return\n        raw = self.rfile.read(n)\n        if u.path == '/exif':\n            self._json(run_exif(raw, name), 200)\n            return\n        try:\n            scale = int((q.get('scale') or ['2'])[0] or 2)\n        except Exception:\n            scale = 2\n        model = (q.get('model') or ['realesrgan-x4plus'])[0]\n        self._json(upscale_local(raw, name, scale=scale, model=model), 200)\n\n\nclass ControlH(BaseH):\n    def do_GET(self):\n        if not self._guard():\n            return\n        from urllib.parse import urlparse\n        u = urlparse(self.path)\n        if u.path == '/status':\n            self._json(status_obj())\n            return\n        if u.path == '/autostart':\n            self._json(autostart_status())\n            return\n        if u.path == '/restart':\n            self._json({'ok': True, 'message': 'Restarting the helper server'})\n            threading.Timer(0.4, restart_self).start()\n            return\n        if u.path == '/start':\n            ok, msg = start_worker()\n            obj = status_obj(); obj['ok'] = ok; obj['message'] = msg\n            self._json(obj, 200 if ok else 500)\n            return\n        if u.path == '/stop':\n            ok, msg = stop_worker()\n            obj = status_obj(); obj['ok'] = True; obj['message'] = msg; obj['stopped'] = ok\n            self._json(obj, 200)\n            return\n        self._json({'ok': False, 'error': 'unknown path'}, 404)\n\n    def do_POST(self):\n        if not self._guard():\n            return\n        from urllib.parse import urlparse\n        u = urlparse(self.path)\n        if u.path not in ('/autostart', '/update', '/restart'):\n            self._json({'ok': False, 'error': 'unknown path'}, 404)\n            return\n        try:\n            n = int(self.headers.get('Content-Length') or 0)\n            payload = json.loads(self.rfile.read(n).decode('utf-8') or '{}') if n else {}\n        except Exception:\n            payload = {}\n        if not isinstance(payload, dict):\n            payload = {}\n        if u.path == '/update':\n            self._json(update_script(payload.get('source')))\n        elif u.path == '/restart':\n            self._json({'ok': True, 'message': 'Restarting the helper server'})\n            threading.Timer(0.4, restart_self).start()\n        else:\n            self._json(autostart_set(bool(payload.get('enabled'))))\n\n\ndef probe_json(url, timeout=2.0, token=None):\n    try:\n        req = Request(url, headers={'X-Hugin-Token': token} if token else {})\n        with urlopen(req, timeout=timeout) as r:\n            return json.loads(r.read().decode('utf-8'))\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:200]}\n\n\ndef update_script(source):\n    import hashlib\n    if not isinstance(source, str) or not source or len(source) > 5 * 1024 * 1024:\n        return {'ok': False, 'error': 'invalid source'}\n    try:\n        compile(source, 'hugin-holehe-server.py', 'exec')\n    except SyntaxError as e:\n        return {'ok': False, 'error': 'syntax error: %s' % e}\n    target = server_file()\n    if not target:\n        return {'ok': False, 'error': 'server path unavailable'}\n    try:\n        with open(target, 'rb') as f:\n            old = f.read()\n        with open(target + '.bak', 'wb') as f:\n            f.write(old)\n        with open(target, 'w', encoding='utf-8') as f:\n            f.write(source)\n        return {'ok': True, 'path': target, 'sha256': hashlib.sha256(source.encode('utf-8')).hexdigest(),\n                'message': 'Server script updated - restart to apply'}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)[:200]}\n\n\ndef restart_self():\n    script = server_file()\n    if not script:\n        return\n    argv = [sys.executable, script, '--quiet',\n            '--port', str(PORT), '--control-port', str(CTRL_PORT)]\n    if AUTH_TOKEN:\n        argv += ['--token', AUTH_TOKEN]\n    try:\n        sys.stdout.flush()\n        sys.stderr.flush()\n    except Exception:\n        pass\n    try:\n        os.execv(sys.executable, argv)\n    except Exception:\n        os._exit(1)\n\n\nAUTOSTART_NAME = 'hugin-helper.desktop'\n\n\ndef autostart_paths():\n    base = os.path.join(os.path.expanduser('~'), '.config', 'autostart')\n    return base, os.path.join(base, AUTOSTART_NAME)\n\n\ndef autostart_status():\n    base, path = autostart_paths()\n    return {'ok': True, 'enabled': os.path.exists(path), 'path': path}\n\n\ndef autostart_set(enabled):\n    base, path = autostart_paths()\n    try:\n        if not enabled:\n            if os.path.exists(path):\n                os.remove(path)\n                return {'ok': True, 'enabled': False, 'path': path, 'message': 'Autostart disabled'}\n            return {'ok': True, 'enabled': False, 'path': path, 'message': 'Autostart was not enabled'}\n        os.makedirs(base, exist_ok=True)\n        script = os.path.abspath(__file__)\n        wrap = os.path.join(os.path.dirname(script), 'hugin-helper-autostart.sh')\n        with open(wrap, 'w', encoding='utf-8') as f:\n            f.write('#!/bin/sh\\n'\n                    '# Generated by the Hugin helper server: starts it at login.\\n'\n                    'export HUGIN_TOKEN=%s\\n'\n                    'export PATH=%s\\n'\n                    'exec %s %s --quiet \"$@\"\\n' % (shlex.quote(AUTH_TOKEN or ''), shlex.quote(os.environ.get('PATH', '')), shlex.quote(sys.executable), shlex.quote(script)))\n        os.chmod(wrap, 0o700)\n        with open(path, 'w', encoding='utf-8') as f:\n            f.write('[Desktop Entry]\\n'\n                    'Type=Application\\n'\n                    'Name=Hugin helper server\\n'\n                    'Comment=Starts the local Hugin OSINT helper server at login\\n'\n                    'Exec=%s\\n'\n                    'Terminal=false\\n'\n                    'NoDisplay=true\\n'\n                    'X-GNOME-Autostart-enabled=true\\n' % wrap)\n        os.chmod(path, 0o600)\n        return {'ok': True, 'enabled': True, 'path': path, 'message': 'Autostart enabled'}\n    except Exception as e:\n        return {'ok': False, 'enabled': os.path.exists(path), 'path': path, 'error': str(e)[:200]}\n\n\ndef run_cli(argv=None):\n    ap = argparse.ArgumentParser(description='Hugin OSINT local helper server')\n    ap.add_argument('--version', action='store_true', help='print the server version and exit')\n    ap.add_argument('--status', action='store_true', help='print worker and control status as JSON and exit')\n    ap.add_argument('--port', type=int, default=int(os.environ.get('HUGIN_PORT', '8666')),\n                    help='worker port (default 8666 or HUGIN_PORT)')\n    ap.add_argument('--control-port', type=int, default=int(os.environ.get('HUGIN_CTRL_PORT', '8667')),\n                    help='control port (default 8667 or HUGIN_CTRL_PORT)')\n    ap.add_argument('--quiet', action='store_true', help='do not print the startup banner')\n    ap.add_argument('--token', default='', help='session token (send as X-Hugin-Token; default: HUGIN_TOKEN env or generated)')\n    args = ap.parse_args(argv)\n    global PORT, CTRL_PORT, AUTH_TOKEN\n    PORT = args.port\n    CTRL_PORT = args.control_port\n    if not (1 <= PORT <= 65535) or not (1 <= CTRL_PORT <= 65535):\n        ap.error('ports must be between 1 and 65535')\n    if args.version:\n        print('HUGIN OSINT-server v' + VERSION)\n        return 0\n    token = args.token or os.environ.get('HUGIN_TOKEN', '') or ''\n    AUTH_TOKEN = token or None\n    if args.status:\n        out = {'worker': probe_json('http://127.0.0.1:%d/status' % PORT, 2.0, token or None),\n               'control': probe_json('http://127.0.0.1:%d/status' % CTRL_PORT, 2.0, token or None),\n               'ports': {'worker': PORT, 'control': CTRL_PORT}}\n        print(json.dumps(out, ensure_ascii=False))\n        return 0 if out['worker'].get('ok') else 1\n    generated = not bool(token)\n    if generated:\n        token = secrets.token_hex(16)\n    AUTH_TOKEN = token\n    ok, msg = start_worker()\n    threading.Thread(target=watchdog, daemon=True).start()\n    if not args.quiet:\n        print('HUGIN OSINT-server v' + VERSION)\n        print('Worker : http://127.0.0.1:%d  (%s)' % (PORT, msg))\n        print('Control: http://127.0.0.1:%d  (Start/Stop)' % CTRL_PORT)\n    if not args.quiet or generated:\n        print('Token  : ' + AUTH_TOKEN + '  (send as X-Hugin-Token)')\n    ThreadingHTTPServer(('127.0.0.1', CTRL_PORT), ControlH).serve_forever()\n    return 0\n\n\nif __name__ == '__main__':\n    sys.exit(run_cli())\n";
        var OD_HH_POLL = null;
        var OD_HH_ONLY = false;
        var OD_HH_WORKER_ON = false;
        var OD_SRV_DEFAULT = 'http://127.0.0.1:8666';
        function odSrvNorm(raw){
            var u = String(raw == null ? '' : raw).trim() || OD_SRV_DEFAULT;
            u = u.replace(/\/+$/, '');
            if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
            return u;
        }
        function odSrvGet(){
            var v = '';
            try { v = odLsGet('od-srv-url') || odLsGet('od-holehe-url') || odLsGet('od-scan-url') || ''; } catch(e) {}
            return odSrvNorm(v);
        }
        function odSrvSyncInputs(u, except){
            ['od-holehe-url', 'od-scan-url', 'od-srv-url'].forEach(function(id){
                if (id === except) return;
                var e = document.getElementById(id);
                if (e && e.value !== u) e.value = u;
            });
        }
        function odSrvSet(raw, except){
            var u = odSrvNorm(raw);
            try { odLsSet('od-srv-url', u); odLsSet('od-holehe-url', u); odLsSet('od-scan-url', u); } catch(e) {}
            odSrvSyncInputs(u, except);
            return u;
        }
        function odHelperToken(){
            try { if (window.huginDesktop && window.huginDesktop.helperToken) return String(window.huginDesktop.helperToken); } catch(e) {}
            var t = '';
            try { t = odLsGet('hugin_helper_token') || ''; } catch(e) {}
            if (!t) {
                try {
                    var b = new Uint8Array(16);
                    crypto.getRandomValues(b);
                    for (var i = 0; i < b.length; i++) t += ('0' + b[i].toString(16)).slice(-2);
                } catch(e) {
                    t = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
                }
                try { odLsSet('hugin_helper_token', t); } catch(e) {}
            }
            return t;
        }
        window.odHelperToken = odHelperToken;
        window.odHelperScript = function(){ return OD_HOLEHE_SRV; };
        function odSrvMsg(text){
            var e = document.getElementById('od-srv-msg');
            if (e) e.textContent = text || '';
        }
        function odSrvTokenInput(){ return document.getElementById('od-srv-token'); }
        function odSrvTokenSync(){
            var el = odSrvTokenInput();
            if (!el) return;
            var t = odHelperToken();
            if (el.value !== t) el.value = t;
            var managed = false;
            try { managed = !!(window.huginDesktop && window.huginDesktop.helperToken); } catch(e) {}
            el.disabled = managed;
        }
        window.odSrvTokenSync = odSrvTokenSync;
        function odSrvTokenStore(t){
            try { odLsSet('hugin_helper_token', t); } catch(e) {}
            odSrvTokenSync();
        }
        window.odSrvTokenSave = function(){
            var el = odSrvTokenInput();
            if (!el) return;
            var t = String(el.value || '').trim();
            if (!/^[\x21-\x7e]{8,200}$/.test(t)) {
                el.value = odHelperToken();
                odSrvMsg('Use 8-200 printable characters without spaces.');
                return;
            }
            odSrvTokenStore(t);
            odSrvMsg('Token saved. Restart the helper server so it uses the same token (Copy start command).');
        };
        window.odSrvTokenNew = function(){
            var t = '', i;
            try {
                var b = new Uint8Array(16);
                crypto.getRandomValues(b);
                for (i = 0; i < b.length; i++) t += ('0' + b[i].toString(16)).slice(-2);
            } catch(e) {
                t = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
            }
            odSrvTokenStore(t);
            odSrvMsg('New token generated. Restart the helper server so it uses it (Copy start command).');
        };
        window.odSrvTokenCopy = function(){
            var t = odHelperToken();
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function(){ odSrvMsg('Token copied.'); }, function(){});
            return t;
        };
        function odHelperFetch(url, opts){
            var o = Object.assign({ mode: 'cors', cache: 'no-store' }, opts || {});
            var h = Object.assign({}, o.headers || {});
            h['X-Hugin-Token'] = odHelperToken();
            o.headers = h;
            return fetch(url, o);
        }
        window.odHelperFetch = odHelperFetch;
        function odBridgeToken(){
            try { if (window.huginDesktop && window.huginDesktop.bridgeToken) return String(window.huginDesktop.bridgeToken); } catch(e) {}
            try { return odLsGet('hugin_bridge_token') || ''; } catch(e) { return ''; }
        }
        window.odBridgeToken = odBridgeToken;
        function odBridgeHeaders(extra){
            var h = Object.assign({}, extra || {});
            var t = odBridgeToken();
            if (t) h['X-Hugin-Token'] = t;
            return h;
        }
        window.odBridgeHeaders = odBridgeHeaders;
        window.odSrvNorm = odSrvNorm;
        window.odSrvGet = odSrvGet;
        window.odSrvSet = odSrvSet;
        function odHoleheLoad(){
            var u = odSrvGet();
            odSrvSyncInputs(u);
        }
        function odHoleheBase(){
            var el = document.getElementById('od-holehe-url');
            var u = (el && el.value) ? odSrvSet(el.value, 'od-holehe-url') : odSrvGet();
            return u;
        }
        function odHoleheControlBase(){
            var u = odHoleheBase();
            var m = u.match(/^(https?:\/\/[^\/:]+)(:\d+)?(\/.*)?$/i);
            if (m) return m[1] + ':8667' + (m[3] || '');
            return /:\d+$/.test(u) ? u.replace(/:\d+$/, ':8667') : u + ':8667';
        }
        function odHoleheSetBusy(busy, key){
            document.querySelectorAll('[data-holehe-toggle]').forEach(function(b){
                b.classList.toggle('od-srv-busy', !!busy);
                if (busy) {
                    b.setAttribute('aria-busy', 'true');
                    b.disabled = true;
                    if (key) b.textContent = socT(key);
                } else {
                    b.removeAttribute('aria-busy');
                    b.disabled = false;
                }
            });
        }
        function odHoleheSetTip(key){
            /* the app turns native title attributes into data-tip tooltips - set those directly */
            var txt = key ? String(socT(key)).trim() : '';
            document.querySelectorAll('[data-holehe-toggle]').forEach(function(b){
                b.removeAttribute('title');
                if (txt) {
                    b.setAttribute('data-tip', txt);
                    b.classList.add('has-tip');
                } else {
                    b.removeAttribute('data-tip');
                    b.classList.remove('has-tip');
                }
                /* the button's visible text ("Start/Stop Server") is its accessible name */
                b.removeAttribute('aria-label');
            });
        }
        function odHoleheSetToggle(running){
            OD_HH_WORKER_ON = !!running;
            document.querySelectorAll('[data-holehe-toggle]').forEach(function(b){
                b.textContent = OD_HH_WORKER_ON ? socT('hh-btn-stop') : socT('hh-btn-start');
                b.classList.toggle('od-srv-on', OD_HH_WORKER_ON);
                b.classList.toggle('od-srv-off', !OD_HH_WORKER_ON);
                b.classList.remove('od-srv-busy');
                b.removeAttribute('aria-busy');
                b.disabled = false;
            });
        }
        function odHolehePing(){
            odSrvSyncInputs(odSrvGet());
            odSrvTokenSync();
            var u = odHoleheBase();
            var c = odHoleheControlBase();
            var s = document.getElementById('od-holehe-status');
            if (s) s.textContent = socT('hh-ping-wait');
            odHoleheSetBusy(true, 'hh-ping-wait');
            return odHelperFetch(c + '/status').then(function(r){ return r.json(); }).then(function(cj){
                var workerOn = !!(cj && cj.worker);
                odHoleheSetToggle(workerOn);
                try { if (window.odBannerPulse) window.odBannerPulse(0.4); } catch(e) {}
                if (!workerOn) {
                    if (s) s.textContent = socT('hh-stopped');
                    if (typeof window.odSrvRenderStatus === 'function') { try { window.odSrvRenderStatus(null, 'Worker is stopped. Click Start Server.'); } catch(e) {} }
                    return null;
                }
                return odHelperFetch(u + '/status').then(function(r){ return r.json(); }).then(function(j){
                    if (!j) return null;
                    if (s) s.textContent = (j && j.ok) ? socT('hh-ping-ok') + (j.holehe ? '' : ' ' + socT('hh-ping-nokey')) : socT('hh-err');
                    odHoleheSetTip(j.holehe === false ? 'hh-tip-no-holehe' : '');
                    if (typeof window.odSrvRenderStatus === 'function') { try { window.odSrvRenderStatus(j); } catch(e) {} }
                    return j;
                });
            }).catch(function(err){
                odHoleheSetToggle(false);
                odHoleheSetTip('hh-tip-no-srv');
                if (s) s.textContent = socT('hh-err');
                if (typeof window.odSrvRenderStatus === 'function') { try { window.odSrvRenderStatus(null, (err && err.message) || socT('hh-err')); } catch(e) {} }
            });
        }
        function odHoleheToggleServer(){
            var c = odHoleheControlBase();
            var s = document.getElementById('od-holehe-status');
            var msgEl = document.getElementById('od-srv-msg');
            if (s) s.textContent = socT('hh-ping-wait');
            odHoleheSetBusy(true, 'hh-ping-wait');
            return odHelperFetch(c + '/status').then(function(r){ return r.json(); }).then(function(cj){
                var p = (cj && cj.worker) ? '/stop' : '/start';
                if (s) s.textContent = p === '/start' ? socT('hh-starting') : socT('hh-stopping');
                odHoleheSetBusy(true, p === '/start' ? 'hh-starting' : 'hh-stopping');
                return odHelperFetch(c + p).then(function(r){ return r.json(); });
            }).then(function(j){
                var running = !!(j && j.worker);
                odHoleheSetToggle(running);
                if (s) s.textContent = running ? socT('hh-started') : socT('hh-stopped');
                if (msgEl) msgEl.textContent = running ? 'Helper server worker started.' : 'Helper server worker stopped.';
                odHoleheSetTip(j && j.holehe === false ? 'hh-tip-no-holehe' : '');
                if (typeof window.odSrvRenderStatus === 'function') { try { window.odSrvRenderStatus(j); } catch(e) {} }
                return j;
            }).catch(function(err){
                odHoleheSetToggle(false);
                odHoleheSetTip('hh-tip-no-srv');
                var msg = socT('hh-toggle-err');
                if (s) s.textContent = msg;
                if (msgEl) msgEl.textContent = msg;
                if (typeof window.odSrvRenderStatus === 'function') { try { window.odSrvRenderStatus(null, msg); } catch(e) {} }
            });
        }
        function odHoleheStart(){
            var el = document.getElementById('od-eml-input');
            var em = ((el && el.value) || '').trim().toLowerCase();
            if (!odEmlValid(em)) { odToast(socT('eml-invalid'), 'warn'); return; }
            var u = odHoleheBase();
            var s = document.getElementById('od-holehe-status');
            if (OD_HH_POLL) { clearInterval(OD_HH_POLL); OD_HH_POLL = null; }
            if (OD_USER_POLL) { clearInterval(OD_USER_POLL); OD_USER_POLL = null; }
            OD_USER_LAST = null;
            if (s) s.textContent = socT('hh-start');
            odHelperFetch(u + '/scan?email=' + encodeURIComponent(em))
                .then(function(r){ return r.json(); })
                .then(function(j){
                    if (!j || !j.ok || !j.job) { if (s) s.textContent = (j && j.error) ? socT('hh-err') : socT('hh-err'); return; }
                    var out = document.getElementById('od-holehe-out');
                    if (out) { out.style.display = 'block'; out.innerHTML = '<p>\u23f3 ' + esc(socT('hh-run')) + '</p>'; }
                    var tick = 0;
                    OD_HH_POLL = setInterval(function(){
                        tick++;
                        odHelperFetch(u + '/job?id=' + encodeURIComponent(j.job) + '&t=' + tick)
                            .then(function(r){ return r.json(); })
                            .then(function(st){ odHoleheRender(u, j.job, em, st); })
                            .catch(function(){ clearInterval(OD_HH_POLL); OD_HH_POLL = null;
                                var s2 = document.getElementById('od-holehe-status');
                                if (s2) s2.textContent = socT('hh-err'); });
                    }, 1300);
                })
                .catch(function(){ if (s) s.textContent = socT('hh-err'); });
        }
        function odHoleheRender(u, jid, em, st){
            var s = document.getElementById('od-holehe-status');
            var out = document.getElementById('od-holehe-out');
            if (!st || !st.ok) { if (s) s.textContent = socT('hh-err'); return; }
            odHoleheRemember(st); /* v9.289 fix: remember the last job so the "show only registered" button can re-render */
            var dir = OD_HH_ONLY === true;
            var yes = st.results.filter(function(r){ return r.status === 'yes'; });
            var rows = [];
            yes.forEach(function(r){ rows.push('<div style="padding:2px 0;">\u2705 <b>' + esc(r.site) + '</b> <span style="color:#4ade80;">' + socT('hh-reg') + '</span></div>'); });
            if (!dir) {
                st.results.filter(function(r){ return r.status === 'no'; }).forEach(function(r){
                    rows.push('<div style="padding:2px 0;color:var(--text-muted);">\u274c ' + esc(r.site) + ' <span style="opacity:.7;">' + socT('hh-noreg') + '</span></div>');
                });
            }
            var head = st.done
                ? (' ' + esc(em) + ' \u2014 ' + socT('hh-done').replace('{y}', yes.length).replace('{n}', st.checked) + (st.timedout ? ' \u26a0 ' + socT('hh-timeout') : ''))
                : ('\u23f3 ' + socT('hh-run').replace('{n}', st.checked) + ' \u00b7 ' + esc(String(st.elapsed)) + ' s');
            var headHtml = '<p style="margin:0 0 6px;">' + head +
                ' <button type="button" class="btn btn-sm" style="margin-left:8px;" onclick="OD_HH_ONLY=!OD_HH_ONLY;odHoleheRefresh()">' + (dir? socT('hh-all'): socT('hh-only')) + '</button></p>';
            if (st.error) headHtml += '<p style="color:#f87171;font-size:12px;">\u26a0 ' + esc(st.error) + '</p>';
            if (st.done && st.checked === 0 && !st.error) headHtml += '<p style="color:var(--text-muted);font-size:12px;">\u2139 ' + socT('hh-empty') + '</p>';
            if (s) s.textContent = '';
            if (out) { out.style.display = 'block'; out.innerHTML = headHtml + rows.join(''); }
            if (st.done && OD_HH_POLL) { clearInterval(OD_HH_POLL); OD_HH_POLL = null; }
        }
        var OD_HH_LAST = null;
        function odHoleheRemember(st){ OD_HH_LAST = st; }
        function odHoleheRefresh(){
            if (OD_USER_LAST) { odUserRender(OD_USER_LAST.tool, OD_USER_LAST.target, OD_USER_LAST.st); return; }
            if (OD_HH_LAST) odHoleheRender('', '', OD_HH_LAST.email || '', OD_HH_LAST);
        }
        function odHoleheGet(){
            var txt = OD_HOLEHE_SRV;
            var blob;
            try { blob = new Blob([txt], { type: 'text/x-python' }); }
            catch (e) { blob = new Blob([txt]); }
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'hugin-holehe-server.py';
            document.body.appendChild(a);
            a.click();
            setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
            odToast(socT('hh-got'), 'ok');
        }

