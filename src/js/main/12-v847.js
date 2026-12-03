        /* v8.47: MD5 til Gravatar-opslag (e-mail-hash) - Web Crypto har ikke MD5, derfor en kompakt RFC 1321-implementering
           med K-tabellen beregnet via Math.sin (undgaar 64 haandskrevne konstanter); testet mod kendte MD5-vektorer */
        function odMd5(str) {
            const K = new Uint32Array(64);
            for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
            const S = [7,12,17,22, 7,12,17,22, 7,12,17,22, 7,12,17,22,
                       5,9,14,20, 5,9,14,20, 5,9,14,20, 5,9,14,20,
                       4,11,16,23, 4,11,16,23, 4,11,16,23, 4,11,16,23,
                       6,10,15,21, 6,10,15,21, 6,10,15,21, 6,10,15,21];
            const utf = unescape(encodeURIComponent(str));
            const n = utf.length;
            const mlen = Math.floor((n + 8) / 64 + 1) * 64;
            const w = new Uint8Array(mlen);
            for (let i = 0; i < n; i++) w[i] = utf.charCodeAt(i) & 0xFF;
            w[n] = 0x80;
            const bits = n * 8;
            for (let i = 0; i < 8; i++) w[mlen - 8 + i] = (bits / Math.pow(2, i * 8)) & 0xFF;
            const X = new Uint32Array(16);
            let A = 0x67452301, B = 0xefcdab89, C = 0x98badcfe, D = 0x10325476;
            for (let off = 0; off < mlen; off += 64) {
                for (let i = 0; i < 16; i++) {
                    X[i] = (w[off + i * 4]) | (w[off + i * 4 + 1] << 8) | (w[off + i * 4 + 2] << 16) | (w[off + i * 4 + 3] << 24);
                }
                let a = A, b = B, c = C, d = D, f, g;
                for (let i = 0; i < 64; i++) {
                    if (i < 16) { f = (b & c) | (~b & d); g = i; }
                    else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
                    else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
                    else { f = c ^ (b | ~d); g = (7 * i) % 16; }
                    f = (f + a + K[i] + X[g]);
                    a = d; d = c; c = b;
                    const rr = ((f << S[i]) | (f >>> (32 - S[i]))) >>> 0;
                    b = (b + rr) >>> 0;
                }
                A = (A + a) >>> 0; B = (B + b) >>> 0; C = (C + c) >>> 0; D = (D + d) >>> 0;
            }
            const hexv = v => ('00000000' + (v >>> 0).toString(16)).slice(-8);
            const leb = v => hexv(((v & 0xFF) << 24) | ((v & 0xFF00) << 8) | ((v >>> 8) & 0xFF00) | (v >>> 24));
            return leb(A) + leb(B) + leb(C) + leb(D);
        }
        window.odMd5 = odMd5;

        function buildEngineUrl(engine, originalQuery) {
            let query = originalQuery;
            if (engine === 'shodan') query = query.replace(/site:/g, 'hostname:');
            else if (engine === 'censys') query = query.replace(/site:/g, 'services.dns.domain:');
            const encoded = encodeURIComponent(query);
            const fofaBase64 = b64EncodeUnicode(query);
            const urls = {
                google: (() => { let u = `https://www.google.com/search?q=${encoded}`; const gp = []; ['od-gp-num','od-gp-safe','od-gp-sort'].forEach(function(id){ const c = document.getElementById(id); if (c && c.checked) gp.push(id === 'od-gp-num' ? 'num=100' : (id === 'od-gp-safe' ? 'safe=off' : 'tbs=qdr:d')); }); return gp.length ? u + '&' + gp.join('&') : u; })(),
                bing: `https://www.bing.com/search?q=${encoded}`,
                duckduckgo: `https://duckduckgo.com/?q=${encoded}`,
                yandex: `https://yandex.com/search/?text=${encoded}`,
                shodan: `https://www.shodan.io/search?query=${encoded}`,
                censys: `https://search.censys.io/search?resource=hosts&q=${encoded}`,
                github: `https://github.com/search?q=${encoded}&type=code`,
                wayback: `https://web.archive.org/web/*/${encodeURIComponent(query)}`,
                crtsh: `https://crt.sh/?q=${encoded}`,
                binaryedge: `https://bgp.he.net/${/\d+\.\d+\.\d+\.\d+/.test(query) ? 'ip/' + encoded : 'dns/' + encodeURIComponent(domainFromDork(query))}`,
                fofa: `https://en.fofa.info/result?qbase64=${encodeURIComponent(fofaBase64)}`,
                zoomeye: `https://www.zoomeye.ai/?q=${encoded}`,
                leakix: `https://leakix.net/search?scope=service&q=${encoded}`,
                mailru: `https://go.mail.ru/search?q=${encoded}`,
                rambler: `https://nova.rambler.ru/search?query=${encoded}`,
                baidu: `https://www.baidu.com/s?wd=${encoded}`,
                sogou: `https://www.sogou.com/web?query=${encoded}`,
                so360: `https://www.so.com/s?q=${encoded}`,
                shenma: `https://m.sm.cn/s?q=${encoded}`,
                netlas: `https://app.netlas.io/responses/?q=${encoded}`,
                onyphe: `https://search.onyphe.io/?q=${encoded}`,
                criminalip: `https://www.criminalip.io/asset/search?query=${encoded}`,
                greynoise: `https://viz.greynoise.io/ip/${encoded}`,
                urlscan: `https://urlscan.io/search/#${encoded}`,
                intelx: `https://intelx.io/?s=${encoded}`,
                fullhunt: `https://fullhunt.io/?q=${encoded}`,
                publicwww: `https://publicwww.com/websites/${encodeURIComponent('"' + originalQuery + '"')}/`,
                grepapp: `https://grep.app/search?q=${encoded}`,
                dnsdumpster: `https://dnsdumpster.com/`,
                wigle: `https://wigle.net/search?ssid=${encodeURIComponent(domainFromDork(query))}`,
                hunter: `https://hunter.io/domain-search?domain=${encodeURIComponent(domainFromDork(query))}`,
                startpage: `https://www.startpage.com/sp/search?query=${encoded}`,
                searxproxy: (odSearxInstance() ? odSearxInstance() + '/search?q=' + encoded : ''),
                archivetoday: `https://archive.ph/${encodeURIComponent(originalQuery)}`,
                hibp: `https://haveibeenpwned.com/account/${encodeURIComponent(domainFromDork(query) || originalQuery)}`,
                leakcheck: `https://leakcheck.io/`,
                xsearch: `https://x.com/search?q=${encoded}&f=live`,
                quake: `https://quake.360.net/quake/#/search?query=${encoded}`,
                sourcegraph: `https://sourcegraph.com/search?q=${encoded}&patternType=standard`,
                viewdns: `https://viewdns.info/`,
                socialsearcher: `https://www.social-searcher.com/social-listening/?q=${encoded}`,
                truecaller: `https://www.truecaller.com/search/dk/${encodeURIComponent((domainFromDork(query) || originalQuery).replace(/^\+/, '').replace(/\s+/g, ''))}`,
                marginalia: `https://marginalia-search.com/search?query=${encoded}`,
                mojeek: `https://www.mojeek.com/search?q=${encoded}`,
                brave: `https://search.brave.com/search?q=${encoded}`,
                ecosia: `https://www.ecosia.org/search?q=${encoded}`,
                qwant: `https://www.qwant.com/?q=${encoded}`,
                metager: `https://metager.de/meta/meta.ger3?eingabe=${encoded}`,
                searxng: `https://searx.be/search?q=${encoded}`,
                ask: `https://scholar.google.com/scholar?q=${encoded}`,
                yahoo: `https://search.yahoo.com/search?p=${encoded}`,
                yahoojp: `https://search.yahoo.co.jp/search?p=${encoded}`,
                seznam: `https://search.seznam.cz/?q=${encoded}`,
                naver: `https://search.naver.com/search.naver?query=${encoded}`,
                gitlab: `https://gitlab.com/search?search=${encoded}`,
                searchcode: `https://searchcode.com/?q=${encoded}`,
                ripestat: `https://stat.ripe.net/${encodeURIComponent(originalQuery)}`,
                ipinfo: `https://ipinfo.io/${encoded}`,
                securitytrails: `https://securitytrails.com/domain/${encodeURIComponent(domainFromDork(query))}/dns`,                tineye: `https://tineye.com/?url=${encoded}`,                googlelens: `https://lens.google.com/uploadbyurl?url=${encoded}`,                yandeximg: `https://yandex.com/images/search?rpt=imageview&url=${encoded}`,                bingvisual: `https://www.bing.com/images/search?q=${encoded}`,                baiduimg: `https://image.baidu.com/search/index?tn=baiduimage&word=${encoded}`,                imgops: `https://imgops.com/${originalQuery}`,                karmadecay: `https://www.google.com/search?q=site:reddit.com+${encoded}&udm=2`,
                pimeyes: `https://pimeyes.com/`,
                tgstat: `https://tgstat.com/search?q=${encoded}`,
                reddit: `https://www.reddit.com/search/?q=${encoded}`,
                pulsedive: `https://pulsedive.com/search?q=${encoded}`,
                facecheck: `https://facecheck.id/`,
                search4faces: `https://search4faces.com/`,
                telegramdirectory: `https://lyzem.com/?q=${encoded}`,
                telemetr: `https://telemetr.io/en/channels`,
                idcrawl: `https://www.idcrawl.com/u/${encoded}`,
                dehashed: `https://dehashed.com/search?query=${encoded}`,
                aleph: `https://aleph.occrp.org/search?q=${encoded}`,
                libraryofleaks: `https://search.libraryofleaks.org/`,
                namechk: `https://namechk.com/`,
                emailrep: `https://emailrep.io/${encodeURIComponent(query)}`,
                gravatar: `https://gravatar.com/${odMd5(query.trim().toLowerCase())}`,
                vk: `https://vk.com/people?q=${encoded}`,
                wikipedia: `https://www.wikipedia.org/w/index.php?search=${encoded}`,
                wikidata: `https://www.wikidata.org/w/index.php?search=${encoded}`,
                urlhaus: `https://urlhaus.abuse.ch/browse/?search=${encoded}`,
                threatfox: `https://threatfox.abuse.ch/browse/?search=${encoded}`,
                malwarebazaar: `https://bazaar.abuse.ch/browse/?search=${encoded}`,
                nominatim: `https://nominatim.openstreetmap.org/ui/search.html?q=${encoded}`,
                pinterest: `https://www.pinterest.com/search/pins/?q=${encoded}`,
                whatsmyname: `https://whatsmyname.app/?q=${encoded}`,
                exploitdb: `https://www.exploit-db.com/search?q=${encoded}`,
                ghwbuckets: `https://buckets.grayhatwarfare.com/buckets?query=${encoded}`,
                perplexity: `https://www.perplexity.ai/search?q=${encoded}`,
                deepseek: `https://chat.deepseek.com/`,
                unpaywall: `https://unpaywall.org/${encoded}`,
                epieos: `https://epieos.com/`,
                usersearch: `https://usersearch.org/`,
                ahmia: `https://ahmia.fi/search/?q=${encoded}`,
                ahmiaonion: `http://juhanurmihxlp77nkq76byazcldy2hlmovfu2epvl5ankdibsot4csyd.onion/search/?q=${encoded}`,
                onionsearchengine: `https://onionsearchengine.com/`,
                tor66: `https://tor66.net/`,
                hiddenwiki: `https://thehiddenwiki.org/`,
                torproject: `https://www.torproject.org/download/`,
                xuser: `https://x.com/${encoded}`,
                instagram: `https://www.instagram.com/${encoded}/`,
                facebook: `https://www.facebook.com/search/top?q=${encoded}`,
                linkedin: `https://www.linkedin.com/search/results/all/?keywords=${encoded}`,
                reddituser: `https://www.reddit.com/user/${encoded}`,
                githubuser: `https://github.com/${encoded}`,
                tiktok: `https://www.tiktok.com/@${encoded}`,
                twitch: `https://www.twitch.tv/${encoded}`,
                telegram: `https://t.me/${encoded}`,
                steam: `https://steamcommunity.com/id/${encoded}`,
                youtubeuser: `https://www.youtube.com/@${encoded}`,
                soundcloud: `https://soundcloud.com/${encoded}`,
                xtweets: `https://x.com/search?q=from%3A${encoded}`,
                xmedia: `https://x.com/search?q=from%3A${encoded}%20filter%3Amedia`,
                igtagged: `https://www.instagram.com/${encoded}/tagged/`,
                fbposts: `https://www.facebook.com/search/posts/?q=${encoded}`,
                liposts: `https://www.linkedin.com/search/results/content/?keywords=${encoded}`,
                redditposts: `https://www.reddit.com/user/${encoded}/submitted/`,
                redditcomments: `https://www.reddit.com/user/${encoded}/comments/`,
                ghrepos: `https://github.com/${encoded}?tab=repositories`,
                ghgists: `https://gist.github.com/${encoded}`,
                ytvideos: `https://www.youtube.com/@${encoded}/videos`,
                twitchvideos: `https://www.twitch.tv/${encoded}/videos`,
                tgchannel: `https://t.me/s/${encoded}`,
                sctracks: `https://soundcloud.com/${encoded}/tracks`
                ,
                flightradar24: `https://www.flightradar24.com/data/aircraft/${encoded}`,
                adsbexchange: `https://globe.adsbexchange.com/?reg=${encoded}`,
                flightaware: `https://www.flightaware.com/live/flight/${encoded}`,
                planespotters: `https://www.planespotters.net/aircraft/search?identifier=${encoded}`,
                jetphotos: `https://www.jetphotos.com/registration/${encoded}`,
                marinetraffic: `https://www.marinetraffic.com/`,
                vesselfinder: `https://www.vesselfinder.com/?q=${encoded}`,
                fleetmon: `https://www.fleetmon.com/vessels/`
                ,
                otx: `https://otx.alienvault.com/browse/global/pulses?q=${encoded}`,
                abuseipdb: `https://www.abuseipdb.com/check/${encoded}`,
                maltiverse: `https://www.maltiverse.com/search?q=${encoded}`,
                tornodes: `https://www.dan.me.uk/tornodes`,
                builtwith: `https://builtwith.com/${encodeURIComponent(((domainFromDork(query) || query || '').trim().replace(/^https?:\/\//, '').split('/')[0]) || query)}`,
                wappalyzer: `https://www.wappalyzer.com/lookup/${encodeURIComponent(((domainFromDork(query) || query || '').trim().replace(/^https?:\/\//, '').split('/')[0]) || query)}`,
                netcraft: `https://sitereport.netcraft.com/?url=${encodeURIComponent(query)}`,
                ghunt: `https://github.com/mxrch/GHunt`,
                insecam: `http://www.insecam.org/en/bynew/`,
                bluesky: `https://bsky.app/search?q=${encoded}`,
                mastodon: `https://mastodon.social/search?q=${encoded}`,
                virustotal: `https://www.virustotal.com/gui/search/${encoded}`,
                opensanctions: `https://www.opensanctions.org/search/?q=${encoded}`,
                opencorporates: `https://opencorporates.com/companies?q=${encoded}`,
                offshoreleaks: `https://offshoreleaks.icij.org/search?q=${encoded}`,
                courtlistener: `https://www.courtlistener.com/?q=${encoded}`,
                edgar: `https://www.sec.gov/edgar/search/#/q=${encoded}`,
                copernicus: `https://browser.dataspace.copernicus.eu/`,
                firms: `https://firms.modaps.eosdis.nasa.gov/map/`,
                overpass: `https://overpass-turbo.eu/`
            };
            return urls[engine] || '';
        }

        // Return every generated Dork, not just the first line.
        // This keeps single-search mode unchanged while making batch mode
        // execute each target against every selected engine.
        function getActiveDorkQueries(output) {
            if (!output || !output.hasAttribute('data-active')) return [];
            return output.textContent
                .split(/\r?\n/)
                .map(line => line.trim())
                .filter(Boolean);
        }

        /* ===== v8.60: Sandbox-preview ===== */
        function odSandboxOn() {
            var t = document.getElementById('od-sandbox-toggle');
            return !!(t && t.classList.contains('on'));
        }
        function odSandboxSync() {
            var t = document.getElementById('od-sandbox-toggle');
            if (!t) return;
            var on = odLsGet('od_sandbox') === '1';
            t.classList.toggle('on', on);
            t.setAttribute('aria-pressed', on ? 'true' : 'false');
            var st = document.getElementById('od-sandbox-state');
            if (st) {
                var L = (document.getElementById('languageSelect') || {}).value || 'da';
                var d = (typeof translations !== 'undefined' && (translations[L] || translations.en)) || {};
                st.textContent = on ? (d['sbx-on'] || 'Aktiv') : (d['sbx-off'] || 'Fra');
            }
        }
        function odSandboxToggle() {
            var t = document.getElementById('od-sandbox-toggle');
            var on = !(t && t.classList.contains('on'));
            odLsSet('od_sandbox', on ? '1' : '0');
            odSandboxSync();
        }
        /* Kør efter parsing, så translations-objektet er klar */
        setTimeout(odSandboxSync, 0);
        function odSbxClose() {
            var o = document.getElementById('od-sbx-overlay');
            if (o) o.remove();
        }
        function odSbxOpenUrl(url, engine, label) {
            if (engine) { engineUsage[engine] = (engineUsage[engine] || 0) + 1; }
            window.open(url, '_blank', 'noopener,noreferrer');
        }
        function odSbxShow(items, dict) {
            odSbxClose();
            var d = dict || translations[document.getElementById('languageSelect').value] || translations.en;
            var o = document.createElement('div');
            o.className = 'od-sbx-overlay';
            o.id = 'od-sbx-overlay';
            var rows = items.map(function (it, i) {
                return '<div class="od-sbx-item"><div class="od-sbx-eng">' + esc(it.label) + '</div>'
                    + '<div class="od-sbx-url" id="od-sbx-url-' + i + '">' + esc(it.url) + '</div>'
                    + '<div class="od-sbx-rowopen"><button type="button" data-sbx-i="' + i + '">' + esc(d['sbx-open'] || 'Åbn nu') + '</button></div></div>';
            }).join('');
            o.innerHTML = '<div class="od-sbx-box" role="dialog" aria-modal="true">'
                + '<h3>' + esc(d['sbx-title'] || 'Sandbox-preview') + '</h3>'
                + '<p class="od-sbx-hint">' + esc(d['sbx-hint'] || '') + '</p>'
                + rows
                + '<div class="od-sbx-actions">'
                + '<button type="button" class="od-sbx-go" data-sbx-all="1">' + esc(d['sbx-open-all'] || 'Åbn alle') + '</button>'
                + '<button type="button" data-sbx-copy="1">' + esc(d['sbx-copy'] || 'Kopiér alle links') + '</button>'
                + '<button type="button" data-sbx-close="1">' + esc(d['sbx-close'] || 'Luk') + '</button>'
                + '</div></div>';
            document.body.appendChild(o);
            o.addEventListener('click', function (e) {
                var b = e.target.closest ? e.target.closest('button') : null;
                if (!b) { if (e.target === o) odSbxClose(); return; }
                if (b.hasAttribute('data-sbx-close')) { odSbxClose(); return; }
                if (b.hasAttribute('data-sbx-copy')) {
                    var txt = items.map(function (it) { return it.url; }).join('\n');
                    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
                    else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (er) {} ta.remove(); }
                    b.textContent = (d['sbx-copied'] || 'Kopieret!');
                    return;
                }
                if (b.hasAttribute('data-sbx-all')) { items.forEach(function (it) { odSbxOpenUrl(it.url, it.engine, it.label); }); return; }
                var i = parseInt(b.getAttribute('data-sbx-i'), 10);
                if (!isNaN(i) && items[i]) odSbxOpenUrl(items[i].url, items[i].engine, items[i].label);
            });
        }
        /* ===== v9.281: Anonym tilstand - sporingsfrie motorer + valgfri SearX-instans ===== */
        var OD_ANON_MODE_KEY = 'od-anon-mode-v1';
        function odAnonModeOn() { var t = document.getElementById('od-anon-mode'); return !!(t && t.checked); }
        function odSearxInstance() { var s = document.getElementById('od-searx-instance'); return (s && s.value && s.value.indexOf('https://') === 0) ? s.value : ''; }
        function odAnonModePersist() { try { odLsSet(OD_ANON_MODE_KEY, JSON.stringify({ on: odAnonModeOn(), inst: odSearxInstance() })); } catch (e) {} }
        function odAnonModeApply() {
            var btns = document.querySelectorAll('#search-engine-list .engine-btn');
            var anySel = false;
            Array.prototype.forEach.call(btns, function (b) {
                var eng = b.getAttribute('data-engine') || '';
                var low = (typeof OD_TRACK_LOW !== 'undefined') && (OD_TRACK_LOW.indexOf(eng) !== -1);
                if (odAnonModeOn() && !low) {
                    b.disabled = true;
                    try { selectedSearchEngines.delete(eng); } catch (e) {}
                    b.classList.remove('selected');
                    b.setAttribute('aria-pressed', 'false');
                } else { b.disabled = false; }
                if (selectedSearchEngines.has(eng)) anySel = true;
            });
            if (odAnonModeOn() && !anySel) {
                var ddg = document.querySelector('#search-engine-list .engine-btn[data-engine="duckduckgo"]');
                if (ddg) { selectedSearchEngines.add('duckduckgo'); ddg.classList.add('selected'); ddg.setAttribute('aria-pressed', 'true'); }
            }
            if (typeof updateEngineSelectionStatus === 'function') updateEngineSelectionStatus();
        }
        function odAnonModeSet(on) {
            var d = odAnonDict();
            odAnonModeApply();
            odAnonModePersist();
            if (typeof odToast === 'function') odToast(d[on ? 'anon-mode-on' : 'anon-mode-off'] || (on ? 'Anonym tilstand slået til' : 'Anonym tilstand slået fra'), on ? 'ok' : 'warn');
            if (on) {
                odAnonEnsure().then(function () {
                    if (odAnonLast && odAnonLast.proxy === false && typeof odToast === 'function') odToast(d['anon-mode-warn'] || 'Ingen VPN/proxy fundet', 'warn');
                }).catch(function () {});
            }
        }
        function odAnonModeRestore() {
            var p = null;
            try { p = JSON.parse(odLsGet(OD_ANON_MODE_KEY) || 'null'); } catch (e) { p = null; }
            if (!p) return;
            var t = document.getElementById('od-anon-mode');
            if (t && p.on) { t.checked = true; odAnonModeApply(); }
            var s = document.getElementById('od-searx-instance');
            if (s && p.inst) { var has = false; Array.prototype.forEach.call(s.options, function (o) { if (o.value === p.inst) has = true; }); if (has) s.value = p.inst; }
        }
        setTimeout(odAnonModeRestore, 0);

        function launchDorksForEngines(enginesIn, queries, dict) {
            var engines = enginesIn;
            const labels = getEngineLabels();
            /* v9.281: anonym tilstand - filtrer til sporingsfrie motorer eller rundt gennem SearX-instans */
            if (odAnonModeOn()) {
                if (odSearxInstance()) { engines = ['searxproxy']; }
                else {
                    engines = engines.filter(function (e) { return (typeof OD_TRACK_LOW !== 'undefined') && (OD_TRACK_LOW.indexOf(e) !== -1); });
                    if (!engines.length) { odToast(odAnonDict()['anon-mode-none'] || 'Vaelg en sporingsfri motor eller en SearX-instans.', 'warn'); return { labels: labels, linkCount: 0 }; }
                }
            }

            const launchLinks = document.getElementById('engine-launch-links');
            launchLinks.innerHTML = '';

            /* v8.60: Sandbox-mode – aabn intet, vis preview i stedet */
            if (odSandboxOn()) {
                const sbxItems = [];
                engines.forEach(engine => {
                    const engineLabel = labels[engine] || engine;
                    queries.forEach(query => {
                        const u = buildEngineUrl(engine, query);
                        if (u) sbxItems.push({ engine: engine, label: engineLabel, url: u });
                    });
                });
                odSbxShow(sbxItems, dict);
                return { labels: labels, linkCount: sbxItems.length };
            }

            let launched = 0;
            let linkCount = 0;

            // Keep window.open in the direct click call path so browsers are
            // more likely to allow the requested tabs. A visible link is also
            // created for every engine/query pair if popups are blocked.
            engines.forEach(engine => {
                const engineLabel = labels[engine] || engine;
                queries.forEach((query, queryIndex) => {
                    const url = buildEngineUrl(engine, query);
                    if (!url) return;

                    engineUsage[engine] = (engineUsage[engine] || 0) + 1;
                    window.open(url, '_blank', 'noopener,noreferrer');
                    launched++; // Count launch attempts; noopener makes window.open return null in some browsers.

                    const link = document.createElement('a');
                    link.href = url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = queries.length > 1
                        ? `${engineLabel} · Dork ${queryIndex + 1}`
                        : engineLabel;
                    launchLinks.appendChild(link);
                    linkCount++;
                });
            });

            return { launched, linkCount, labels };
        }

        /* ===== v8.74: Anonymitet før søgning ===== */
        var odAnonLast = null; /* {ip,city,country,isp,asn,proxy,hosting,ts} */
        function odAnonDict() {
            const el = document.getElementById('languageSelect');
            const lang = el ? el.value : 'da';
            return (typeof translations !== 'undefined' && (translations[lang] || translations.en)) || {};
        }
        function odToggleAnon() {
            const panel = document.getElementById('anon-panel');
            if (panel && panel.tagName === 'DETAILS') {
                panel.open = !panel.open;
                return;
            }
            const body = document.getElementById('anon-body');
            const btn = document.getElementById('anon-toggle-btn');
            const caret = document.getElementById('anon-caret');
            if (!body) return;
            const open = body.hasAttribute('hidden');
            if (open) { body.removeAttribute('hidden'); if (caret) caret.classList.add('open'); }
            else { body.setAttribute('hidden', ''); if (caret) caret.classList.remove('open'); }
            if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            const miniBtn = document.querySelector('#anon-mini [aria-controls="anon-body"]');
            if (miniBtn) miniBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) { odAnonTrackRender(); if (!odAnonLast) odAnonCheck(); }
        }
        document.addEventListener('DOMContentLoaded', function(){
            var ap = document.getElementById('anon-panel');
            if (ap && ap.tagName === 'DETAILS') {
                ap.addEventListener('toggle', function(){
                    var miniBtn = document.querySelector('#anon-mini [aria-controls="anon-body"]');
                    if (miniBtn) miniBtn.setAttribute('aria-expanded', ap.open ? 'true' : 'false');
                    if (ap.open) { odAnonTrackRender(); if (!odAnonLast) odAnonCheck(); }
                });
            }
        });
        async function odAnonCheck() {
            const st = document.getElementById('anon-status');
            const d = odAnonDict();
            if (st) st.textContent = d['anon-checking'] || 'Tjekker din forbindelse…';
            try {
                const raw = await geoFetchJson('https://ipwho.is/');
                const c = (raw && raw.connection) || {};
                const rec = {
                    ip: (raw && raw.ip) || '',
                    city: (raw && raw.city) || '',
                    country: ((raw && raw.country) || '') + ((raw && raw.country_code) ? ' (' + raw.country_code + ')' : ''),
                    isp: c.isp || c.org || '',
                    asn: c.asn ? 'AS' + c.asn : '',
                    proxy: null, hosting: null, ts: Date.now()
                };
                /* VPN/proxy-detektion: ip-api.com (gratis, kun http) – fejler stille på https-hosting */
                try {
                    const pr = await geoFetchJson('http://ip-api.com/json/?fields=status,proxy,hosting');
                    if (pr && pr.status === 'success') { rec.proxy = !!pr.proxy; rec.hosting = !!pr.hosting; }
                } catch (e2) { /* detektion utilgængelig – proxy forbliver ukendt */ }
                odAnonLast = rec;
                odAnonRender();
            } catch (e) {
                if (st) st.textContent = d['anon-err'] || 'Kunne ikke hente din status – tjek din internetforbindelse.';
            }
        }
