        /* v9.382: midlertidig e-mail – åbner 10minutemail.com uden at bruge søgefeltet */
        function odOpenTempMail() {
            window.open('https://10minutemail.com/', '_blank', 'noopener,noreferrer');
            odCaseLog('Hurtige værktøjer', '10minutemail.com', '');
        }
        /* v9.344: Bellingcat no-API værktøjer – placeret efter fagområde, ikke i én stor liste */
        var OD_BC_TOOLS = {
          idn:         { g:'net', need:true,  ph:'bc-ph-domain', u:function(){ return 'https://holdintegrity.com/checker'; } },
          icann:       { g:'net', need:true,  ph:'bc-ph-domain', u:function(q){ return 'https://lookup.icann.org/lookup?q=' + encodeURIComponent(q); } },
          whatcms:     { g:'net', need:true,  ph:'bc-ph-domain', u:function(q){ return 'https://whatcms.org/?url=' + encodeURIComponent(q); } },
          suncalc:     { g:'geo', need:false, ph:'bc-ph-place',  u:function(q){
                           var m = q && q.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
                           if (!m) return 'https://www.suncalc.org/';
                           var d = new Date(), p2 = function(n){ return String(n).padStart(2, '0'); };
                           var ds = d.getFullYear() + '.' + p2(d.getMonth() + 1) + '.' + p2(d.getDate());
                           return 'https://www.suncalc.org/#/' + m[1] + ',' + m[2] + ',3/' + ds + '/12:00/1/3';
                         } },
          liveuamap:   { g:'geo', need:false, ph:'bc-ph-place',  u:function(){ return 'https://liveuamap.com/'; } },
          geohints:    { g:'geo', need:false, ph:'bc-ph-place',  u:function(){ return 'https://geohints.com/'; } },
          mapchecking: { g:'geo', need:false, ph:'bc-ph-place',  u:function(){ return 'https://www.mapchecking.com/'; } },
          overpass:    { g:'geo', need:true,  ph:'bc-ph-place',  u:function(q){ return 'https://overpass-turbo.eu/?w=' + encodeURIComponent(q); } },
          spot:        { g:'geo', need:false, ph:'bc-ph-place',  u:function(){ return 'https://www.findthatspot.io/'; } },
          quickgeo:    { g:'geo', need:false, ph:'bc-ph-place',  u:function(){ return 'https://cybdetective.com/quickgeolocationsearch.html'; } },
          orbtrack:    { g:'geo', need:false, ph:'bc-ph-place',  u:function(){ return 'https://www.orbtrack.org/'; } },
          forensically:{ g:'img', need:false, ph:'bc-ph-place',  u:function(){ return 'https://29a.ch/photo-forensics/#forensic-magnifier'; } },
          rootabout:   { g:'img', need:false, ph:'bc-ph-place',  u:function(){ return 'http://rootabout.com/'; } },
          jimpl:       { g:'img', need:false, ph:'bc-ph-place',  u:function(){ return 'https://jimpl.com/'; } },
          namevariants:{ g:'id',  need:true,  ph:'bc-ph-id',     u:function(){ return 'https://bellingcat.github.io/name-variant-search/'; } },
          telegago:    { g:'id',  need:true,  ph:'bc-ph-id',     u:function(q){ return 'https://cse.google.com/cse?cx=006368593537057042503:efxu7xprihg&q=' + encodeURIComponent(q); } },
          redditmetis: { g:'id',  need:true,  ph:'bc-ph-id',     u:function(q){ return 'https://redditmetis.com/user/' + encodeURIComponent(String(q).replace(/^u\//i, '').replace(/^@/, '').replace(/^\//, '').trim()); } },
          bskyfollow:  { g:'id',  need:true,  ph:'bc-ph-id',     u:function(){ return 'https://bsky-follow-finder.theo.io/'; } }
        };
        var OD_BC_GROUPS = ['net', 'geo', 'img', 'id'];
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
          if (inp) {
            inp.placeholder = socT(OD_BC_TOOLS[k].ph);
            inp.setAttribute('data-soc-ph', OD_BC_TOOLS[k].ph);
          }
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
          var label = socT('bc-opt-' + k);
          odCaseLog('Bellingcat', label + (q ? ': ' + q : ''), q);
        }
        function odSocWrap(url){
            var p = document.getElementById('api-proxy-url');
            var pu = (p && p.value) ? p.value.trim() : '';
            return pu ? pu + encodeURIComponent(url) : url;
        }
        /* ===== v9.171: indbygget proxy-fallback (Reddit/Mastodon) ===== */
        /* Rækkefolge: egen CORS-proxy (API & Proxy-fanen) -> direkte -> gratis offentlige proxier. */
        var OD_SOC_PROXIES = [
            function(u){ return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); },
            function(u){ return 'https://corsproxy.io/?url=' + encodeURIComponent(u); },
            function(u){ return 'https://api.codetabs.com/v1/proxy?quest=' + u; }
        ];
        var OD_SOC_PROXY_NAMES = ['allorigins', 'corsproxy.io', 'codetabs'];
        /* v9.354: de gratis tredjeparts-proxier er nu OPT-IN. Foer blev soegeord
           sendt til allorigins/corsproxy.io/codetabs uden at brugeren vidste det. */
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
        /* v9.297: fælles hjælpere til de nye offentlige kilder */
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

        /* ===== v9.215: EMAIL-SCAN (SpiderFoot-agtig) ===== */
        function odEmlDork(site, e){ return 'https://www.google.com/search?q=' + encodeURIComponent('site:' + site + ' "' + e + '"'); }
        var OD_EML_SITES = [
            ['HIBP l\u00e6k-tjek',      function(e){ return 'https://haveibeenpwned.com/account/' + encodeURIComponent(e); }],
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

        /* ===== v9.221: holehe-integration (lokal server, fuld kraft) ===== */
        const OD_HOLEHE_SRV = "#!/usr/bin/env python3\n# HUGIN OSINT-server v5.1 - manager + worker med Start/Stop\n# Vaerktoejer: holehe (email), maigret + sherlock (brugernavn),\n#              theHarvester (domaene), exiftool (filmetadata), Wayback (tidslinje)\n# Krav: pip install holehe maigret sherlock-project\n#   Worker (scan):  http://127.0.0.1:8666\n#   Kontrol (start/stop): http://127.0.0.1:8667\nimport base64, html as htmllib, json, mimetypes, os, re, shutil, struct, subprocess, tempfile, threading, time, uuid, xml.etree.ElementTree as ET\nfrom http.server import BaseHTTPRequestHandler, ThreadingHTTPServer\nfrom urllib.request import Request, urlopen\n\nPORT = 8666\nCTRL_PORT = 8667\nJOBS = {}\nPROCS = {}\nLOCK = threading.Lock()\nTIMEOUT = 630\nTH_TIMEOUT = 240\nMAX_UPLOAD = 50 * 1024 * 1024\nWORKER = {'server': None, 'thread': None}\n# v5.2: kun appen selv (file:// = \"null\") og lokale vaerter maa kalde serveren.\n# Tidligere blev der sendt Access-Control-Allow-Origin: * til alle.\nALLOWED_ORIGINS = {'null', 'http://127.0.0.1', 'http://localhost'}\n\n\ndef origin_allowed(origin):\n    if not origin:\n        return True  # curl / lokale CLI-vaerktoejer uden Origin\n    o = str(origin).strip().rstrip('/')\n    if o in ALLOWED_ORIGINS:\n        return True\n    return bool(re.fullmatch(r'https?://(?:127\\.0\\.0\\.1|localhost)(?::\\d+)?', o))\n\n\nCMDS = {\n    'holehe':   ['holehe', '--no-color'],\n    'maigret':  ['maigret', '--no-color', '--no-progressbar', '--timeout', '8', '-n', '30'],\n    'sherlock': ['sherlock', '--no-color', '--print-all', '--timeout', '8'],\n}\n\nTH_SOURCES = 'crtsh,certspotter,hackertarget,otx,waybackarchive,subdomaincenter,arquivo'\n\n\ndef resolve_bin(names, extra=()):\n    cands = [shutil.which(n) for n in names] + list(extra)\n    for c in cands:\n        if c and os.path.exists(c):\n            return c\n    return ''\n\n\ndef th_bin():\n    return resolve_bin(('theHarvester', 'theharvester'),\n                       (os.path.expanduser('~/.local/src/theHarvester/.venv/bin/theHarvester'),))\n\n\ndef exif_bin():\n    return resolve_bin(('exiftool',), (os.path.expanduser('~/.local/bin/exiftool'),))\n\n\ndef upscale_bin():\n    return resolve_bin((\n        'realesrgan-ncnn-vulkan', 'realesrgan-ncnn-vulkan.exe',\n        'real-esrgan-ncnn-vulkan', 'real-esrgan-ncnn-vulkan.exe',\n    ), (\n        os.path.expanduser('~/.local/bin/realesrgan-ncnn-vulkan'),\n        '/usr/local/bin/realesrgan-ncnn-vulkan',\n    ))\n\n\nEMAIL_RE = re.compile(r'^[a-z0-9!#$%&\\'*+/=?^_`{|}~-]+(?:\\.[a-z0-9!#$%&\\'*+/=?^_`{|}~-]+)*@(?:[a-z0-9-]+\\.)+[a-z]{2,}$', re.I)\nUSERNAME_RE = re.compile(r'^[A-Za-z0-9_.-]{2,40}$')\nDOMAIN_RE = re.compile(r'^(?=.{4,253}$)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$')\nANSI_RE = re.compile(r'\\x1b\\[[0-9;]*m')\nBRACKET_RE = re.compile(r'^\\s*\\[([+\\-x])\\]\\s*(.+?)\\s*$', re.I)\nLINE_RE = re.compile(r\"([A-Za-z0-9 .'&()/-]{2,60}?)\\s*[:\\-\\u2013]\\s*(yes|no)\\b\", re.I)\nUSER_LINE_RE = re.compile(r'^\\[([+?\\-])\\]\\s*([^:]{1,60}?):\\s*(.+)$')\nURL_RE = re.compile(r'^https?://\\S+', re.I)\nYT_CID_RE = re.compile(r'UC[A-Za-z0-9_-]{22}')\nYT_SOCIAL_RE = re.compile(r'https?://(?:www\\.)?(?:twitter\\.com|x\\.com|instagram\\.com|facebook\\.com|tiktok\\.com|patreon\\.com|twitch\\.tv|discord\\.gg|spotify\\.com|linkedin\\.com|github\\.com|t\\.me|vk\\.com)/(?:@)?[A-Za-z0-9_./?&=%-]{2,80}', re.I)\nYT_UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'\n\n\ndef http_get(url, timeout=20):\n    req = Request(url, headers={'User-Agent': YT_UA, 'Accept-Language': 'en-US,en;q=0.9'})\n    with urlopen(req, timeout=timeout) as r:\n        return r.read().decode('utf-8', 'replace')\n\n\ndef yt_fetch(url, timeout=12):\n    try:\n        return http_get(url, timeout)\n    except Exception as e:\n        if getattr(e, 'code', None) == 404:\n            raise RuntimeError('Kanalen blev ikke fundet')\n        raise\n\n\ndef resolve_youtube(q):\n    q = (q or '').strip().strip('\"')\n    if not q or len(q) > 200:\n        return {'ok': False, 'error': 'ugyldigt input'}\n    handle = ''\n    m = re.search(r'/channel/(UC[A-Za-z0-9_-]{22})', q)\n    cid = m.group(1) if m else (q if YT_CID_RE.fullmatch(q) else None)\n    page = ''\n    if not cid:\n        m = re.search(r'youtube\\.com/@([A-Za-z0-9_.-]{2,60})', q, re.I)\n        if m:\n            handle = '@' + m.group(1)\n        elif q.startswith('@') and re.fullmatch(r'@[A-Za-z0-9_.-]{2,60}', q):\n            handle = q\n        elif re.fullmatch(r'[A-Za-z0-9_.-]{2,60}', q):\n            handle = '@' + q\n        elif 'youtube.com/' in q.lower():\n            u = q.split('?')[0].rstrip('/')\n            if not re.search(r'/(about|videos|featured|playlists|community)$', u, re.I):\n                u += '/about'\n            page = yt_fetch(u)\n        else:\n            return {'ok': False, 'error': 'ugyldigt handle eller URL'}\n        if handle:\n            page = yt_fetch('https://www.youtube.com/@' + handle.lstrip('@') + '/about')\n        m = (re.search(r'\"externalId\"\\s*:\\s*\"(UC[A-Za-z0-9_-]{22})\"', page)\n             or re.search(r'\"channelId\"\\s*:\\s*\"(UC[A-Za-z0-9_-]{22})\"', page))\n        if not m:\n            return {'ok': False, 'error': 'kanalen blev ikke fundet'}\n        cid = m.group(1)\n    channel_url = 'https://www.youtube.com/channel/' + cid\n    rss_url = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + cid\n    if not page:\n        page = yt_fetch(channel_url + '/about')\n    try:\n        root = ET.fromstring(yt_fetch(rss_url))\n    except Exception as e:\n        return {'ok': False, 'error': 'RSS kunne ikke læses: ' + str(e)}\n    ns = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}\n    name = root.findtext('a:title', namespaces=ns) or cid\n    videos = []\n    for e in root.findall('a:entry', ns)[:12]:\n        vid = e.findtext('yt:videoId', namespaces=ns)\n        if not vid:\n            continue\n        videos.append({'id': vid,\n                       'title': e.findtext('a:title', namespaces=ns) or '',\n                       'url': 'https://www.youtube.com/watch?v=' + vid,\n                       'published': (e.findtext('a:published', namespaces=ns) or '')[:10]})\n    if not handle:\n        m = re.search(r'\"vanityChannelUrl\"\\s*:\\s*\"https?://www\\.youtube\\.com/(@[^\"/]+)', page)\n        handle = '@' + m.group(1).lstrip('@') if m else ''\n    links = []\n    for raw in YT_SOCIAL_RE.findall(page):\n        link = htmllib.unescape(raw).replace('\\\\u0026', '&').replace('\\\\/', '/').rstrip('.,)')\n        if link not in links:\n            links.append(link)\n    return {'ok': True, 'query': q, 'name': name, 'handle': handle, 'channelId': cid,\n            'channelUrl': channel_url, 'rss': rss_url,\n            'socialBlade': 'https://socialblade.com/youtube/channel/' + cid,\n            'videos': videos, 'links': links[:20]}\n\n\ndef wayback_lookup(target, dfrom='', dto='', limit=500, status='200'):\n    target = (target or '').strip()\n    if not target or len(target) > 300:\n        return {'ok': False, 'error': 'ugyldigt input'}\n    if '://' not in target:\n        target = target.lstrip('/')\n    url = ('https://web.archive.org/cdx/search/cdx?url=' + target +\n           '&output=json&fl=timestamp,original,statuscode,mimetype,digest&collapse=digest')\n    if status and status != 'all':\n        url += '&filter=statuscode:' + re.sub(r'[^0-9]', '', status)[:3]\n    if dfrom:\n        url += '&from=' + re.sub(r'[^0-9]', '', dfrom)[:14]\n    if dto:\n        url += '&to=' + re.sub(r'[^0-9]', '', dto)[:14]\n    try:\n        raw = http_get(url, timeout=35)\n        rows = json.loads(raw)\n    except Exception as e:\n        return {'ok': False, 'error': 'Wayback kunne ikke hentes: ' + str(e)}\n    if not rows or len(rows) < 2:\n        return {'ok': True, 'target': target, 'count': 0, 'snapshots': [],\n                'years': [], 'types': [], 'first': '', 'last': ''}\n    head = rows[0]\n    idx = {k: head.index(k) for k in head if k in ('timestamp', 'original', 'statuscode', 'mimetype', 'digest')}\n    snaps = []\n    for r in rows[1:]:\n        if len(r) < len(head):\n            continue\n        ts = r[idx['timestamp']]\n        snaps.append({'ts': ts,\n                      'date': ts[:4] + '-' + ts[4:6] + '-' + ts[6:8] + ' ' + ts[8:10] + ':' + ts[10:12],\n                      'original': r[idx['original']],\n                      'status': r[idx['statuscode']],\n                      'mime': r[idx['mimetype']],\n                      'url': 'https://web.archive.org/web/' + ts + '/' + r[idx['original']],\n                      'digest': r[idx.get('digest', 0)] if 'digest' in idx else ''})\n    years, types = {}, {}\n    for x in snaps:\n        y = x['ts'][:4]\n        years[y] = years.get(y, 0) + 1\n        types[x['mime']] = types.get(x['mime'], 0) + 1\n    return {'ok': True, 'target': target, 'count': len(snaps), 'snapshots': snaps[:limit],\n            'years': [{'year': k, 'count': v} for k, v in sorted(years.items())],\n            'types': [{'mime': k, 'count': v} for k, v in sorted(types.items(), key=lambda kv: -kv[1])[:12]],\n            'first': snaps[0]['date'] if snaps else '', 'last': snaps[-1]['date'] if snaps else '',\n            'cdx': url}\n\n\ndef clean_site(s):\n    s = re.sub(r'^[\\[\\]+*\\s-]+', '', s or '').strip(' .')\n    s = re.sub(r'^(website|site|found|lookup|check)\\s+', '', s, flags=re.I).strip()\n    return s\n\n\ndef parse_line(ln):\n    ln = ANSI_RE.sub('', ln or '')\n    m = BRACKET_RE.match(ln)\n    if m:\n        if any(t in ln for t in ('Email used', 'Rate limit', 'websites checked')):\n            return None\n        mark = m.group(1).lower()\n        site = clean_site(m.group(2))\n        if not site or len(site) < 2:\n            return None\n        status = {'+': 'yes', '-': 'no', 'x': 'limited'}[mark]\n        return {'site': site[:60], 'status': status}\n    m = LINE_RE.search(ln)\n    if not m:\n        return None\n    site = clean_site(m.group(1))\n    if not site or len(site) < 2:\n        return None\n    return {'site': site[:60], 'status': m.group(2).lower()}\n\n\ndef parse_user_line(ln):\n    ln = ANSI_RE.sub('', ln or '')\n    m = USER_LINE_RE.match(ln)\n    if not m:\n        return None\n    mark = m.group(1).lower()\n    site = clean_site(m.group(2))\n    rest = m.group(3).strip()\n    if not site or len(site) < 2:\n        return None\n    if any(t in site for t in ('DB auto-update', 'MAIGRET', 'Using sites database')):\n        return None\n    if mark in ('+', '?'):\n        u = URL_RE.match(rest)\n        if not u:\n            return None\n        return {'site': site[:60], 'url': u.group(0)[:300],\n                'status': 'yes' if mark == '+' else 'maybe'}\n    return {'site': site[:60], 'status': 'no'}\n\n\ndef run_scan(jid, target, tool):\n    job = JOBS[jid]\n    proc = None\n    parse = parse_user_line if tool in ('maigret', 'sherlock') else parse_line\n    cmd = list(CMDS.get(tool, CMDS['holehe'])) + [target]\n    try:\n        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,\n                                text=True, errors='replace', bufsize=1)\n        with LOCK:\n            PROCS[jid] = proc\n        start = time.time()\n        seen = set()\n        while True:\n            ln = proc.stdout.readline()\n            if not ln:\n                if proc.poll() is not None:\n                    break\n                if time.time() - start > TIMEOUT:\n                    proc.kill()\n                    job['timedout'] = True\n                    break\n                time.sleep(0.2)\n                continue\n            r = parse(ln)\n            if r and r['site'].lower() not in seen:\n                seen.add(r['site'].lower())\n                with LOCK:\n                    job['checked'] = job.get('checked', 0) + 1\n                    if r['status'] in ('yes', 'no', 'maybe'):\n                        job['results'].append(r)\n        try:\n            proc.wait(timeout=10)\n        except Exception:\n            proc.kill()\n    except FileNotFoundError:\n        job['error'] = tool + ' blev ikke fundet - koer: pip install ' + ('sherlock-project' if tool == 'sherlock' else tool)\n    except Exception as e:\n        job['error'] = str(e)\n    finally:\n        with LOCK:\n            PROCS.pop(jid, None)\n            job['done'] = True\n\n\ndef run_domain_scan(jid, domain, sources):\n    job = JOBS[jid]\n    binary = th_bin()\n    if not binary:\n        job['error'] = 'theHarvester blev ikke fundet'\n        job['done'] = True\n        return\n    try:\n        with tempfile.TemporaryDirectory(prefix='hugin_th_') as td:\n            outbase = os.path.join(td, 'out')\n            cmd = [binary, '-d', domain, '-b', sources, '-l', '200', '-f', outbase, '-q']\n            with LOCK:\n                PROCS[jid] = None\n            p = subprocess.run(cmd, capture_output=True, text=True, errors='replace', timeout=TH_TIMEOUT)\n            path = outbase + '.json'\n            if not os.path.exists(path):\n                job['error'] = (p.stdout or p.stderr or 'theHarvester afgav ingen data')[-400:]\n            else:\n                with open(path, encoding='utf-8') as f:\n                    data = json.load(f)\n                rows = []\n                for key, val in data.items():\n                    if key == 'cmd' or not isinstance(val, list):\n                        continue\n                    for v in val[:2000]:\n                        rows.append({'type': key, 'value': str(v)[:400]})\n                with LOCK:\n                    job['results'] = rows\n                    job['checked'] = len(rows)\n                    job['groups'] = {k: len(v) for k, v in data.items()\n                                     if k != 'cmd' and isinstance(v, list)}\n                if p.returncode and not rows:\n                    job['error'] = (p.stderr or p.stdout or 'theHarvester fejl')[-400:]\n    except subprocess.TimeoutExpired:\n        job['error'] = 'theHarvester stoppet efter %d s' % TH_TIMEOUT\n        job['timedout'] = True\n    except Exception as e:\n        job['error'] = str(e)\n    finally:\n        with LOCK:\n            PROCS.pop(jid, None)\n            job['done'] = True\n\n\ndef run_exif(raw, name):\n    binary = exif_bin()\n    if not binary:\n        return {'ok': False, 'error': 'exiftool blev ikke fundet'}\n    ext = os.path.splitext(os.path.basename(name or 'file'))[1]\n    if not re.fullmatch(r'\\.[A-Za-z0-9]{1,10}', ext):\n        ext = '.bin'\n    try:\n        with tempfile.TemporaryDirectory(prefix='hugin_exif_') as td:\n            path = os.path.join(td, 'upload' + ext)\n            with open(path, 'wb') as f:\n                f.write(raw)\n            p = subprocess.run([binary, '-j', '-a', '-G1', '-s', '-n', path],\n                               capture_output=True, text=True, errors='replace', timeout=60)\n            try:\n                data = json.loads(p.stdout or '[]')\n            except Exception:\n                return {'ok': False, 'error': (p.stderr or 'exiftool kunne ikke laese filen')[-300:]}\n            skip = {'SourceFile', 'Directory', 'FileName', 'FilePermissions',\n                    'FileModifyDate', 'FileAccessDate', 'FileInodeChangeDate'}\n            tags = []\n            for block in data:\n                for k, v in block.items():\n                    if v is None or v == '':\n                        continue\n                    grp, _, tag = k.partition(':')\n                    if not tag:\n                        grp, tag = '', grp\n                    if tag in skip:\n                        continue\n                    tags.append({'group': grp, 'tag': tag, 'value': str(v)[:500]})\n            return {'ok': True, 'file': os.path.basename(name or 'upload'),\n                    'size': len(raw), 'count': len(tags), 'tags': tags}\n    except subprocess.TimeoutExpired:\n        return {'ok': False, 'error': 'exiftool timeout'}\n    except Exception as e:\n        return {'ok': False, 'error': str(e)}\n\n\ndef image_dims(raw):\n    if raw.startswith(b'\\x89PNG\\r\\n\\x1a\\n') and len(raw) >= 24 and raw[12:16] == b'IHDR':\n        w, h = struct.unpack('>II', raw[16:24])\n        return int(w), int(h)\n    if raw.startswith(b'\\xff\\xd8'):\n        i = 2\n        while i + 9 < len(raw):\n            if raw[i] != 0xff:\n                i += 1\n                continue\n            marker = raw[i + 1]\n            i += 2\n            if marker in (0xD8, 0xD9):\n                continue\n            if i + 2 > len(raw):\n                break\n            seg = struct.unpack('>H', raw[i:i + 2])[0]\n            if seg < 2 or i + seg > len(raw):\n                break\n            if marker in (0xC0, 0xC1, 0xC2):\n                h, w = struct.unpack('>HH', raw[i + 3:i + 7])\n                return int(w), int(h)\n            i += seg\n    return None, None\n\n\ndef sniff_image_ext(raw, name=''):\n    ext = os.path.splitext(os.path.basename(name or ''))[1].lower()\n    if raw.startswith(b'\\x89PNG\\r\\n\\x1a\\n'):\n        return '.png', 'image/png'\n    if raw.startswith(b'\\xff\\xd8'):\n        return '.jpg', 'image/jpeg'\n    if raw.startswith(b'RIFF') and raw[8:12] == b'WEBP':\n        return '.webp', 'image/webp'\n    if ext in ('.png', '.jpg', '.jpeg', '.webp'):\n        mt = mimetypes.guess_type('x' + ext)[0] or 'application/octet-stream'\n        return ('.jpg' if ext == '.jpeg' else ext), mt\n    return '', ''\n\n\ndef upscale_local(raw, name, scale=2, model='realesrgan-x4plus'):\n    binary = upscale_bin()\n    if not binary:\n        return {'ok': False, 'error': 'Ingen lokal AI-upscaler fundet. Installer realesrgan-ncnn-vulkan og en model, eller brug canvas-fallback i appen.', 'backend': None}\n    try:\n        scale = int(scale)\n    except Exception:\n        scale = 2\n    scale = 4 if scale >= 4 else 2\n    ext, _mt = sniff_image_ext(raw, name)\n    if ext not in ('.png', '.jpg', '.jpeg', '.webp'):\n        return {'ok': False, 'error': 'Understøtter kun PNG, JPG og WEBP til AI-opskalering.', 'backend': 'realesrgan-ncnn-vulkan'}\n    safe_models = {'realesrgan-x4plus', 'realesrgan-x4plus-anime', 'realesr-animevideov3'}\n    model = str(model or 'realesrgan-x4plus').strip().lower()\n    if model not in safe_models:\n        model = 'realesrgan-x4plus'\n    try:\n        with tempfile.TemporaryDirectory(prefix='hugin_up_') as td:\n            inp = os.path.join(td, 'in' + ('.jpg' if ext == '.jpeg' else ext))\n            outp = os.path.join(td, 'out.png')\n            with open(inp, 'wb') as f:\n                f.write(raw)\n            cmd = [binary, '-i', inp, '-o', outp, '-s', str(scale), '-n', model]\n            # realesrgan-ncnn-vulkan expects models next to CWD/binary; pass explicit model dir when present\n            model_dir = os.path.join(os.path.dirname(os.path.realpath(binary)), 'models')\n            if os.path.isdir(model_dir):\n                cmd += ['-m', model_dir]\n            p = subprocess.run(cmd, capture_output=True, text=True, errors='replace', timeout=300, cwd=os.path.dirname(os.path.realpath(binary)) or None)\n            if not os.path.exists(outp):\n                err = (p.stderr or p.stdout or 'Upscaling fejlede')[-500:]\n                return {'ok': False, 'error': err, 'backend': 'realesrgan-ncnn-vulkan'}\n            out = open(outp, 'rb').read()\n        in_w, in_h = image_dims(raw)\n        out_w, out_h = image_dims(out)\n        b64 = base64.b64encode(out).decode('ascii')\n        return {\n            'ok': True,\n            'backend': 'realesrgan-ncnn-vulkan',\n            'model': model,\n            'scale': scale,\n            'input': {'width': in_w, 'height': in_h, 'size': len(raw)},\n            'output': {'width': out_w, 'height': out_h, 'size': len(out), 'mime': 'image/png'},\n            'image': 'data:image/png;base64,' + b64,\n        }\n    except subprocess.TimeoutExpired:\n        return {'ok': False, 'error': 'AI-opskalering timeout (300s).', 'backend': 'realesrgan-ncnn-vulkan'}\n    except Exception as e:\n        return {'ok': False, 'error': str(e), 'backend': 'realesrgan-ncnn-vulkan'}\n\n\ndef worker_running():\n    with LOCK:\n        return WORKER['server'] is not None\n\n\ndef start_worker():\n    with LOCK:\n        if WORKER['server'] is not None:\n            return True, 'already running'\n    try:\n        srv = ThreadingHTTPServer(('127.0.0.1', PORT), WorkerH)\n    except OSError as e:\n        return False, str(e)\n    th = threading.Thread(target=srv.serve_forever, daemon=True)\n    with LOCK:\n        WORKER['server'] = srv\n        WORKER['thread'] = th\n    th.start()\n    return True, 'started'\n\n\ndef stop_worker():\n    with LOCK:\n        srv = WORKER['server']\n        procs = [p for p in PROCS.values() if p]\n    if srv is None:\n        return False, 'not running'\n    for p in procs:\n        try:\n            p.terminate()\n        except Exception:\n            pass\n    srv.shutdown()\n    srv.server_close()\n    with LOCK:\n        WORKER['server'] = None\n        WORKER['thread'] = None\n    return True, 'stopped'\n\n\ndef watchdog():\n    \"\"\"Holder workeren kørende - genstarter automatisk efter nedbrud.\"\"\"\n    while True:\n        time.sleep(2)\n        if not worker_running():\n            try:\n                start_worker()\n            except Exception:\n                pass\n\n\ndef status_obj():\n    up = upscale_bin()\n    return {'ok': True, 'manager': True, 'worker': worker_running(),\n            'holehe': bool(shutil.which('holehe')),\n            'maigret': bool(shutil.which('maigret')),\n            'sherlock': bool(shutil.which('sherlock')),\n            'theharvester': bool(th_bin()),\n            'exiftool': bool(exif_bin()),\n            'youtube': True,\n            'upscale': bool(up),\n            'upscale_backend': 'realesrgan-ncnn-vulkan' if up else None,\n            'tools': {t: bool(shutil.which(c[0])) for t, c in CMDS.items()},\n            'port': PORT, 'control': CTRL_PORT}\n\n\nclass BaseH(BaseHTTPRequestHandler):\n    def _origin_ok(self):\n        return origin_allowed(self.headers.get('Origin'))\n\n    def _cors_headers(self):\n        o = self.headers.get('Origin')\n        if o and origin_allowed(o):\n            self.send_header('Access-Control-Allow-Origin', o)\n            self.send_header('Vary', 'Origin')\n\n    def _json(self, obj, code=200):\n        b = json.dumps(obj).encode('utf-8')\n        try:\n            self.send_response(code)\n            self.send_header('Content-Type', 'application/json; charset=utf-8')\n            self._cors_headers()\n            self.send_header('Content-Length', str(len(b)))\n            self.end_headers()\n            self.wfile.write(b)\n        except Exception:\n            pass\n\n    def do_OPTIONS(self):\n        if not self._origin_ok():\n            self.send_response(403)\n            self.end_headers()\n            return\n        self.send_response(204)\n        self._cors_headers()\n        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')\n        self.send_header('Access-Control-Allow-Headers', 'Content-Type')\n        self.end_headers()\n\n    def log_message(self, *a):\n        pass\n\n\nclass WorkerH(BaseH):\n    def do_GET(self):\n        if not self._origin_ok():\n            self._json({'ok': False, 'error': 'origin ikke tilladt'}, 403)\n            return\n        from urllib.parse import urlparse, parse_qs\n        u = urlparse(self.path)\n        q = parse_qs(u.query)\n        if u.path == '/status':\n            self._json(status_obj())\n            return\n        if u.path == '/scan':\n            em = (q.get('email') or [''])[0].strip().lower()\n            if not EMAIL_RE.match(em):\n                self._json({'ok': False, 'error': 'ugyldig email'}, 400)\n                return\n            jid = uuid.uuid4().hex[:12]\n            JOBS[jid] = {'email': em, 'target': em, 'tool': 'holehe',\n                         'started': time.time(), 'results': [], 'checked': 0, 'done': False}\n            threading.Thread(target=run_scan, args=(jid, em, 'holehe'), daemon=True).start()\n            self._json({'ok': True, 'job': jid})\n            return\n        if u.path == '/user_scan':\n            tool = (q.get('tool') or [''])[0].lower()\n            user = (q.get('username') or [''])[0].strip()\n            if tool not in ('maigret', 'sherlock') or not USERNAME_RE.match(user):\n                self._json({'ok': False, 'error': 'ugyldigt brugernavn eller vaerktoej'}, 400)\n                return\n            jid = uuid.uuid4().hex[:12]\n            JOBS[jid] = {'email': '', 'target': user, 'tool': tool,\n                         'started': time.time(), 'results': [], 'checked': 0, 'done': False}\n            threading.Thread(target=run_scan, args=(jid, user, tool), daemon=True).start()\n            self._json({'ok': True, 'job': jid})\n            return\n        if u.path == '/domain_scan':\n            dom = (q.get('domain') or [''])[0].strip().lower()\n            dom = re.sub(r'^https?://', '', dom).split('/')[0].strip()\n            sources = (q.get('sources') or [''])[0].strip() or TH_SOURCES\n            if not DOMAIN_RE.match(dom) or not re.fullmatch(r'[a-z0-9,-]{2,300}', sources, re.I):\n                self._json({'ok': False, 'error': 'ugyldigt domaene eller kilder'}, 400)\n                return\n            jid = uuid.uuid4().hex[:12]\n            JOBS[jid] = {'email': '', 'target': dom, 'tool': 'theharvester',\n                         'started': time.time(), 'results': [], 'checked': 0, 'done': False,\n                         'sources': sources}\n            threading.Thread(target=run_domain_scan, args=(jid, dom, sources), daemon=True).start()\n            self._json({'ok': True, 'job': jid})\n            return\n        if u.path == '/wayback':\n            try:\n                res = wayback_lookup((q.get('url') or [''])[0],\n                                     (q.get('from') or [''])[0], (q.get('to') or [''])[0],\n                                     min(int((q.get('limit') or ['500'])[0] or 500), 1000),\n                                     (q.get('status') or ['200'])[0])\n            except Exception as e:\n                res = {'ok': False, 'error': str(e) or 'Wayback-fejl'}\n            self._json(res, 200 if res.get('ok') else 400)\n            return\n        if u.path == '/youtube':\n            try:\n                res = resolve_youtube((q.get('q') or [''])[0])\n            except Exception as e:\n                res = {'ok': False, 'error': str(e) or 'YouTube-fejl'}\n            self._json(res, 200 if res.get('ok') else 400)\n            return\n        if u.path == '/job':\n            job = JOBS.get((q.get('id') or [''])[0])\n            if not job:\n                self._json({'ok': False, 'error': 'job findes ikke'}, 404)\n                return\n            with LOCK:\n                snap = {'ok': True, 'done': job['done'],\n                        'checked': job.get('checked', len(job['results'])),\n                        'elapsed': round(time.time() - job['started'], 1),\n                        'results': list(job['results']),\n                        'email': job.get('email', ''),\n                        'target': job.get('target', ''),\n                        'tool': job.get('tool', '')}\n                if job.get('groups'):\n                    snap['groups'] = dict(job['groups'])\n                if job.get('error'):\n                    snap['error'] = job['error']\n                if job.get('timedout'):\n                    snap['timedout'] = True\n            self._json(snap)\n            return\n        self._json({'ok': False, 'error': 'ukendt sti'}, 404)\n\n    def do_POST(self):\n        if not self._origin_ok():\n            self._json({'ok': False, 'error': 'origin ikke tilladt'}, 403)\n            return\n        from urllib.parse import urlparse, parse_qs\n        u = urlparse(self.path)\n        if u.path not in ('/exif', '/upscale'):\n            self._json({'ok': False, 'error': 'ukendt sti'}, 404)\n            return\n        q = parse_qs(u.query)\n        name = (q.get('name') or [''])[0]\n        try:\n            n = int(self.headers.get('Content-Length') or 0)\n        except Exception:\n            n = 0\n        if not n or n > MAX_UPLOAD:\n            self._json({'ok': False, 'error': 'filen er for stor (maks 50 MB)'}, 413)\n            return\n        raw = self.rfile.read(n)\n        if u.path == '/exif':\n            self._json(run_exif(raw, name), 200)\n            return\n        try:\n            scale = int((q.get('scale') or ['2'])[0] or 2)\n        except Exception:\n            scale = 2\n        model = (q.get('model') or ['realesrgan-x4plus'])[0]\n        self._json(upscale_local(raw, name, scale=scale, model=model), 200)\n\n\nclass ControlH(BaseH):\n    def do_GET(self):\n        if not self._origin_ok():\n            self._json({'ok': False, 'error': 'origin ikke tilladt'}, 403)\n            return\n        from urllib.parse import urlparse\n        u = urlparse(self.path)\n        if u.path == '/status':\n            self._json(status_obj())\n            return\n        if u.path == '/start':\n            ok, msg = start_worker()\n            obj = status_obj(); obj['ok'] = ok; obj['message'] = msg\n            self._json(obj, 200 if ok else 500)\n            return\n        self._json({'ok': False, 'error': 'ukendt sti'}, 404)\n\n\nif __name__ == '__main__':\n    ok, msg = start_worker()\n    threading.Thread(target=watchdog, daemon=True).start()\n    print('HUGIN OSINT-server v5.1')\n    print('Worker : http://127.0.0.1:%d  (%s)' % (PORT, msg))\n    print('Kontrol: http://127.0.0.1:%d  (Start/Stop)' % CTRL_PORT)\n    ThreadingHTTPServer(('127.0.0.1', CTRL_PORT), ControlH).serve_forever()\n";
        var OD_HH_POLL = null;
        var OD_HH_ONLY = false;
        var OD_HH_WORKER_ON = false;
        function odHoleheLoad(){
            var el = document.getElementById('od-holehe-url');
            if (!el) return;
            try { var v = localStorage.getItem('od-holehe-url'); if (v) el.value = v; } catch (e) {}
        }
        function odHoleheBase(){
            var el = document.getElementById('od-holehe-url');
            var u = ((el && el.value) || 'http://127.0.0.1:8666').trim().replace(/\/+$/, '') || 'http://127.0.0.1:8666';
            if (el) { try { localStorage.setItem('od-holehe-url', u); } catch (e) {} }
            return u;
        }
        function odHoleheControlBase(){
            var u = odHoleheBase();
            return /:\d+$/.test(u) ? u.replace(/:\d+$/, ':8667') : u + ':8667';
        }
        function odHoleheSetBusy(busy, key){
            document.querySelectorAll('[data-holehe-toggle]').forEach(function(b){
                b.classList.toggle('od-srv-busy', !!busy);
                if (busy && key) b.textContent = socT(key);
            });
        }
        function odHoleheSetToggle(running){
            OD_HH_WORKER_ON = !!running;
            document.querySelectorAll('[data-holehe-toggle]').forEach(function(b){
                b.textContent = OD_HH_WORKER_ON ? socT('hh-btn-stop') : socT('hh-btn-start');
                b.title = socT('srv-tip');
                b.classList.toggle('od-srv-on', OD_HH_WORKER_ON);
                b.classList.toggle('od-srv-off', !OD_HH_WORKER_ON);
                b.classList.remove('od-srv-busy');
            });
        }
        function odHolehePing(){
            var u = odHoleheBase();
            var c = odHoleheControlBase();
            var s = document.getElementById('od-holehe-status');
            if (s) s.textContent = socT('hh-ping-wait');
            odHoleheSetBusy(true, 'hh-ping-wait');
            fetch(c + '/status', { mode: 'cors', cache: 'no-store' }).then(function(r){ return r.json(); }).then(function(cj){
                odHoleheSetToggle(!!(cj && cj.worker));
                if (!cj || !cj.worker) { if (s) s.textContent = socT('hh-stopped'); return; }
                return fetch(u + '/status', { mode: 'cors', cache: 'no-store' });
            }).then(function(r){ return r && r.json(); }).then(function(j){
                if (!j) return;
                if (s) s.textContent = (j && j.ok) ? socT('hh-ping-ok') + (j.holehe ? '' : ' ' + socT('hh-ping-nokey')) : socT('hh-err');
            }).catch(function(){ odHoleheSetBusy(false); if (s) s.textContent = socT('hh-toggle-err'); });
        }
        function odHoleheToggleServer(){
            var c = odHoleheControlBase();
            var s = document.getElementById('od-holehe-status');
            if (s) s.textContent = socT('hh-ping-wait');
            odHoleheSetBusy(true, 'hh-ping-wait');
            fetch(c + '/status', { mode: 'cors', cache: 'no-store' }).then(function(r){ return r.json(); }).then(function(cj){
                var p = (cj && cj.worker) ? '/stop' : '/start';
                if (s) s.textContent = p === '/start' ? socT('hh-starting') : socT('hh-stopping');
                odHoleheSetBusy(true, p === '/start' ? 'hh-starting' : 'hh-stopping');
                return fetch(c + p, { mode: 'cors', cache: 'no-store' }).then(function(r){ return r.json(); });
            }).then(function(j){
                var running = !!(j && j.worker);
                odHoleheSetToggle(running);
                if (s) s.textContent = running ? socT('hh-started') : socT('hh-stopped');
            }).catch(function(){ odHoleheSetBusy(false); if (s) s.textContent = socT('hh-toggle-err'); });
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
            fetch(u + '/scan?email=' + encodeURIComponent(em), { mode: 'cors', cache: 'no-store' })
                .then(function(r){ return r.json(); })
                .then(function(j){
                    if (!j || !j.ok || !j.job) { if (s) s.textContent = (j && j.error) ? socT('hh-err') : socT('hh-err'); return; }
                    var out = document.getElementById('od-holehe-out');
                    if (out) { out.style.display = 'block'; out.innerHTML = '<p>\u23f3 ' + esc(socT('hh-run')) + '</p>'; }
                    var tick = 0;
                    OD_HH_POLL = setInterval(function(){
                        tick++;
                        fetch(u + '/job?id=' + encodeURIComponent(j.job) + '&t=' + tick, { mode: 'cors', cache: 'no-store' })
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
            odHoleheRemember(st); /* v9.289-fix: husk sidste job, saa knappen "vis kun registrerede" kan re-rendre */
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
