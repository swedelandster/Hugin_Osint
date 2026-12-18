        window.updateEngineSelectionStatus = updateEngineSelectionStatus;
        (function odEngCountLive() {
            var scheduled = false;
            function tick() { scheduled = false; try { updateEngineSelectionStatus(); } catch (e) {} }
            function schedule() {
                if (scheduled) return; scheduled = true;
                if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick); else setTimeout(tick, 0);
            }
            function bind() {
                var list = document.getElementById('search-engine-list');
                if (list && !list._odEngCountBound) {
                    list._odEngCountBound = true;
                    list.addEventListener('click', schedule, true);
                    try { new MutationObserver(schedule).observe(list, { attributes: true, attributeFilter: ['class', 'aria-pressed', 'hidden'], subtree: true, childList: true }); } catch (e) {}
                }
                var leg = document.getElementById('engine-legend');
                if (leg && !leg._odEngCountBound) { leg._odEngCountBound = true; leg.addEventListener('click', schedule, true); }
                var inp = document.getElementById('engine-search');
                if (inp && !inp._odEngCountBound) { inp._odEngCountBound = true; inp.addEventListener('input', schedule); }
                schedule();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
            setTimeout(bind, 400); setTimeout(schedule, 900);
        })();

        function toggleEngineWall() {
            const c = document.getElementById('eng-collapse');
            const btn = document.getElementById('eng-collapse-btn');
            if (!c) return;
            const open = c.hasAttribute('hidden');
            if (open) c.removeAttribute('hidden'); else c.setAttribute('hidden', '');
            if (btn) {
                btn.classList.toggle('open', open);
                const tg = btn.querySelector('.eng-collapse-toggle');
                if (tg) tg.setAttribute('aria-expanded', String(open));
            }
            if (open) { const se = document.getElementById('engine-search'); if (se) setTimeout(function(){ se.focus(); }, 60); }
        }
        window.toggleEngineWall = toggleEngineWall;

        /* ===== v9.291: compact engine wall - all engines gathered in 12 collapsible categories ===== */
        (function () {
            var CATS = [
                ['gen','#22d3ee'], ['cyber','#a78bfa'], ['code','#4ade80'], ['osint','#f87171'],
                ['dns','#fbbf24'], ['reg','#94a3b8'], ['img','#fb7185'], ['tor','#d946ef'],
                ['social','#2dd4bf'], ['track','#fb923c'], ['threat','#60a5fa'], ['tech','#38bdf8']
            ];
            function groups() { return [].slice.call(document.querySelectorAll('#search-engine-list .od-eng-cat')); }
            function activeCat() {
                var a = document.querySelector('#engine-legend .lg-item.active');
                var m = a && (a.getAttribute('onclick') || '').match(/filterEnginesByCat\('([^']+)'/);
                return m ? m[1] : '';
            }
            function sync(o) {
                o = o || {};
                var inp = document.getElementById('engine-search');
                var q = (typeof o.q === 'string') ? o.q : (inp ? (inp.value || '') : '');
                var ac = activeCat();
                var filtering = !!(q || ac);
                groups().forEach(function (d) {
                    var all = [].slice.call(d.querySelectorAll('.engine-btn'));
                    var display = all.filter(function (b) {
                        return !b.classList.contains('search-hide') && !b.classList.contains('cat-hide');
                    });
                    var sel = all.filter(function (b) { return b.classList.contains('selected'); }).length;
                    var n = d.querySelector('.od-eng-n');
                    if (n) n.textContent = sel ? sel + '/' + all.length : String(all.length);
                    d.hidden = filtering && !display.length;
                    if (o.reset) d.open = d.getAttribute('data-od-cat') === 'gen';
                    if (o.openMatches && q && display.length) d.open = true;
                    if (o.openMatches && ac) d.open = d.getAttribute('data-od-cat') === ac;
                });
            }
            window.odEngSyncGroups = sync;
            function init() {
                var list = document.getElementById('search-engine-list');
                if (!list || list.getAttribute('data-od-grouped') === '1') return;
                var btns = [].slice.call(list.querySelectorAll('.engine-btn'));
                if (!btns.length) return;
                var byCat = {};
                CATS.forEach(function (c) {
                    var d = document.createElement('details');
                    d.className = 'od-eng-cat';
                    d.setAttribute('data-od-cat', c[0]);
                    d.style.setProperty('--cat', c[1]);
                    var sm = document.createElement('summary');
                    sm.innerHTML = '<i class="od-eng-dot"></i><span class="od-eng-lbl" data-key="cat-' + c[0] + '"></span><span class="od-eng-n">0</span>';
                    var grid = document.createElement('div');
                    grid.className = 'od-eng-grid';
                    d.appendChild(sm); d.appendChild(grid); list.appendChild(d);
                    byCat[c[0]] = d;
                    d.addEventListener('toggle', function () {
                        try { odLsSet('od_eng_open_' + c[0], d.open ? '1' : '0'); } catch (e) {}
                    });
                });
                btns.forEach(function (b) {
                    var cat = '';
                    CATS.some(function (c) {
                        if (b.classList.contains('cat-' + c[0])) { cat = c[0]; return true; }
                        return false;
                    });
                    var d = byCat[cat] || byCat.gen;
                    d.querySelector('.od-eng-grid').appendChild(b);
                });
                CATS.forEach(function (c) {
                    var d = byCat[c[0]];
                    d.open = false; /* v9.357: søgemaskine-grupperne er lukkede ved opstart */
                });
                list.setAttribute('data-od-grouped', '1');
                /* nye overskrifter straks oversaette - switchLanguage opdaterer dem senere via [data-key] */
                try {
                    var lg = document.documentElement.getAttribute('lang') || 'en';
                    var dict = Object.assign({}, translations['en'] || {}, translations[lg] || {});
                    list.querySelectorAll('.od-eng-lbl[data-key]').forEach(function (el) {
                        var k = el.getAttribute('data-key');
                        if (dict[k]) el.textContent = dict[k];
                    });
                } catch (e) {}
                sync();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
            else init();
        })();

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
            if (typeof window.odPluginEngineUrl === 'function' && String(engine).indexOf('plg_') === 0) {
                var pluginUrl = window.odPluginEngineUrl(engine, originalQuery);
                if (pluginUrl) return pluginUrl;
            }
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
                dnsviz: `https://dnsviz.net/d/${encodeURIComponent(domainFromDork(query))}/dnssec/`,
                bgphe: `https://bgp.he.net/${/\d+\.\d+\.\d+\.\d+/.test(query) ? 'ip/' + encoded : 'dns/' + encodeURIComponent(domainFromDork(query))}`,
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
                yep: `https://yep.com/web?q=${encoded}`,
                stract: `https://stract.com/search?q=${encoded}`,
                rightdao: `https://rightdao.com/search?query=${encoded}`,
                presearch: `https://presearch.com/search?q=${encoded}`,
                copilot: `https://www.bing.com/search?q=${encoded}`,
                'serper-api': `https://google.serper.dev/search?q=${encoded}`,
                'exa-api': `https://exa.ai/search?q=${encoded}`,
                'tavily-api': `https://tavily.com/search?q=${encoded}`,
                hudoc: `https://hudoc.echr.coe.int/eng?query=${encoded}`,
                canlii: `https://www.canlii.org/en/#search/text=${encoded}`,
                austlii: `http://www.austlii.edu.au/cgi-bin/sinosrch.cgi?query=${encoded}`,
                worldlii: `http://www.worldlii.org/cgi-bin/sinosrch.cgi?query=${encoded}`,
                saucenao: `https://saucenao.com/search.php${encoded}`,
                'lenso-api': `https://lenso.ai/search?q=${encoded}`,
                'base-search': `https://www.base-search.net/Search/Results?lookfor=${encoded}`,
                'core-search': `https://core.ac.uk/search?q=${encoded}`,
                dimensions: `https://app.dimensions.ai/discover/publication?search_text=${encoded}`,
                'openaire-search': `https://explore.openaire.eu/search/find?keyword=${encoded}`,
                doaj: `https://doaj.org/search/journals?source=${encoded}`,
                pubpeer: `https://pubpeer.com/search?q=${encoded}`,
                crossref: `https://search.crossref.org/?q=${encoded}`,
                geonames: `https://www.geonames.org/search.html?q=${encoded}`,
                openstreetmap: `https://www.openstreetmap.org/search?query=${encoded}`,
                peeringdb: `https://www.peeringdb.com/search?q=${encoded}`,
                'ripe-atlas': `https://atlas.ripe.net/measurements/?search=${encoded}`,
                submarinecable: `https://www.submarinecablemap.com/#/${encoded}`,
                openinframap: `https://openinframap.org/#${encoded}`,
                hdx: `https://data.humdata.org/dataset?q=${encoded}`,
                reliefweb: `https://reliefweb.int/updates?search=${encoded}`,
                gdacs: `https://www.gdacs.org/${encoded}`,
                emsc: `https://www.emsc-csem.org/Earthquake/?view=${encoded}`,
                foam: `https://foam.sec.saarland/${encoded}`,
                leakdirectory: `https://leakdirectory.org/${encoded}`,
                fbposts2: `https://www.facebook.com/public/${encoded}`,
                instatags: `https://www.instagram.com/explore/tags/${encoded}`,
                liposts2: `https://www.linkedin.com/search/results/content/${encoded}`,
                basesearch: `https://www.base-search.net/Search/Results?lookfor=${encoded}`,
                crossrefworks: `https://search.crossref.org/?q=${encoded}`,
                s2api: `https://www.semanticscholar.org/search?q=${encoded}`,
                geonamesapi: `https://www.geonames.org/search.html?q=${encoded}`,
                nominatim: `https://nominatim.openstreetmap.org/search?q=${encoded}`,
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
                overpass: `https://overpass-turbo.eu/`,
                gdelt: `https://api.gdeltproject.org/api/v2/doc/doc?query=${encoded}&mode=artlist&format=html`,
                arxiv: `https://arxiv.org/search/?query=${encoded}&searchtype=all`,
                semanticscholar: `https://www.semanticscholar.org/search?q=${encoded}`,
                openalex: `https://openalex.org/works?search=${encoded}`,
                pubmed: `https://pubmed.ncbi.nlm.nih.gov/?term=${encoded}`,
                tumblr: `https://www.tumblr.com/search/${encoded}`,
                flickr: `https://www.flickr.com/search/?text=${encoded}`,
                vimeo: `https://vimeo.com/search?q=${encoded}`,
                substack: `https://substack.com/search?query=${encoded}`,
                medium: `https://medium.com/search?q=${encoded}`,
                quora: `https://www.quora.com/search?q=${encoded}`,
                hackernews: `https://hn.algolia.com/?q=${encoded}`,
                companieshouse: `https://find-and-update.company-information.service.gov.uk/search?q=${encoded}`,
                gleif: `https://search.gleif.org/#/search/${encoded}`,
                opensecrets: `https://www.opensecrets.org/search?q=${encoded}`,
                snusbase: `https://www.snusbase.com/`,
                hybridanalysis: `https://www.hybrid-analysis.com/search?query=${encoded}`,
                anyrun: `https://app.any.run/`,
                mxtoolbox: `https://mxtoolbox.com/SuperTool.aspx?action=mx%3a${encodeURIComponent(domainFromDork(query))}&run=toolpage`,
                commoncrawl: `https://index.commoncrawl.org/`,
                etherscan: `https://etherscan.io/search?q=${encoded}`,
                equasis: `https://www.equasis.org/`,
                kagi: `https://kagi.com/search?q=${encoded}`,
                youcom: `https://you.com/search?q=${encoded}`,
                swisscows: `https://swisscows.com/en/web?query=${encoded}`,
                torch: `http://xmh57jrknzkhv6y3ls3ubitzfqnkrwxhopf5aygthi7d6rplyvk3noyd.onion/`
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
                var L = (document.getElementById('languageSelect') || {}).value || 'en';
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
