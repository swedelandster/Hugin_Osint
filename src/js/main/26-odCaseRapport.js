        function odCaseRapport(){
            var c = odCaseFind(odLsGet('od-case-active'));
            if (!c) { if (typeof odToast === 'function') odToast(odCaseI18N('case-none', 'No setup selected – create or activate a setup above.'), 'warn'); return; }
            var L = [];
            L.push('# Hugin report: ' + (c.name || '-'));
            L.push('');
            L.push('- **' + odCaseI18N('case-target', 'Target') + ':** ' + (c.target || '-'));
            L.push('- **Date:** ' + new Date().toLocaleString());
            L.push('');
            L.push('## ' + odCaseI18N('case-notes', 'Notes'));
            L.push(c.notes ? String(c.notes) : '-');
            L.push('');
            L.push('## ' + odCaseI18N('case-log', 'Event log') + ' (' + (c.log || []).length + ')');
            (c.log || []).forEach(function(e){ L.push('- [' + new Date(e.ts || Date.now()).toLocaleString() + '] **' + (e.source || '') + '** ' + (e.text || '') + ((e.detail) ? ' – ' + e.detail : '')); });
            if (!(c.log || []).length) L.push('- ' + odCaseI18N('case-log-empty', 'No events logged yet.'));
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(new Blob([L.join('\n')], { type: 'text/markdown' }));
            dl.download = 'hugin-report-' + String(c.name || 'setup').replace(/[^\w-]+/g, '-') + '-' + new Date().toISOString().slice(0, 10) + '.md';
            document.body.appendChild(dl); dl.click(); dl.remove();
            if (typeof odToast === 'function') odToast(odCaseI18N('case-report-done', 'Report downloaded (Markdown)'), 'ok');
        }
        window.odCaseRapport = odCaseRapport;
        /* ===== v9.175: full backup & restore of ALL localStorage data ===== */
        function odFullBackup(){
            var data = {};
            try { for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); data[k] = localStorage.getItem(k); } } catch(e){}
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'hugin', ver: '9.175', ts: new Date().toISOString(), data: data }, null, 2)], { type: 'application/json' }));
            dl.download = 'hugin-full-backup-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(dl); dl.click(); dl.remove();
            if (typeof odToast === 'function') odToast(odUserDict('bak-full-ok') || 'Full backup downloaded (all data in one JSON file)', 'ok');
        }
        function odFullRestore(inp){
            var f = inp && inp.files && inp.files[0];
            if (!f) return;
            var fr = new FileReader();
            fr.onload = function(){
                try {
                    var j = JSON.parse(String(fr.result || ''));
                    if (!j || j.app !== 'hugin' || !j.data) throw new Error('bad');
                    var restored = j.data, disabledCode = false;
                    if (typeof restored.hugin_plugins_v1 === 'string') {
                        try {
                            var pl = JSON.parse(restored.hugin_plugins_v1);
                            if (Array.isArray(pl)) {
                                pl.forEach(function(p){ if (p && p.type === 'code') { if (p.enabled !== false) disabledCode = true; p.enabled = false; } });
                                restored.hugin_plugins_v1 = JSON.stringify(pl);
                            }
                        } catch (ePl) {}
                    }
                    Object.keys(restored).forEach(function(k){
                        if (k === 'hugin_helper_token' || k === 'hugin_bridge_token') return; /* keep this machine's local tokens */
                        try { localStorage.setItem(k, restored[k]); } catch(eE){}
                    });
                    if (typeof odToast === 'function') odToast(odUserDict('bak-restore-ok') || 'Everything is restored – the app reloads…', 'ok');
                    if (disabledCode && typeof odToast === 'function') odToast('Executable plugin code snippets from the backup were disabled for safety.', 'warn');
                    setTimeout(function(){ location.reload(); }, 1400);
                } catch(e){ if (typeof odToast === 'function') odToast(odUserDict('bak-restore-err') || 'Not a valid Hugin backup file', 'err'); }
                try { inp.value = ''; } catch(eC){}
            };
            fr.readAsText(f);
        }
        window.odFullBackup = odFullBackup; window.odFullRestore = odFullRestore;
        /* ===== v9.175: Global search in Dashboard ===== */
        /* v9.354: the click handler used to be built as an inline JS string with JSON.stringify,
           which broke the double-quoted onclick attribute and made ALL search results
           dead. Now a data attribute + delegated listener are used. */
        var OD_GS_ACTIONS = {};
        var OD_GS_SEQ = 0;
        function odGsRow(cat, txt, sub, fn){
            var id = 'g' + (++OD_GS_SEQ);
            OD_GS_ACTIONS[id] = fn;
            return '<div class="od-soc-res"><a href="#" data-gs-act="' + id + '">' + esc(txt) + '</a><span>' + esc(cat) + ((sub)? ' · ' + esc(sub): '') + '</span></div>';
        }
        function odGlobalSearch(){
            var out = document.getElementById('od-gs-out'); if (!out) return;
            var qEl = document.getElementById('od-gs-q');
            var q = ((qEl && qEl.value) || '').trim().toLowerCase();
            var T = function(k, d){ return odUserDict(k) || d; };
            OD_GS_ACTIONS = {};
            if (!out.__gsBound) {
                out.__gsBound = true;
                out.addEventListener('click', function(e){
                    var a = e.target && e.target.closest ? e.target.closest('[data-gs-act]') : null;
                    if (!a) return;
                    e.preventDefault();
                    var fn = OD_GS_ACTIONS[a.getAttribute('data-gs-act')];
                    if (typeof fn === 'function') { try { fn(); } catch(err) { if (window.odToast) odToast(String(err.message || err), 'err'); } }
                });
            }
            if (!q) { out.innerHTML = '<p style="font-size:12.5px;color:var(--text-muted);">' + esc(T('gs-hint', 'Searches all setups, sessions, dork history and network history.')) + '</p>'; return; }
            var hits = [];
            try { odCases().forEach(function(c){
                var hay = [c.name, c.target, c.notes, (c.log || []).map(function(e){ return (e.source || '') + ' ' + (e.text || '') + ' ' + (e.detail || ''); }).join(' ')].join(' ').toLowerCase();
                if (hay.indexOf(q) !== -1) hits.push(odGsRow(T('gs-cases', 'Setup'), (c.name || '?') + ((c.target) ? ' – ' + c.target : ''), (c.target || ''), function(){ odCaseActivate(c.id || ''); }));
            }); } catch(e){}
            try { (JSON.parse(odLsGet('dork_engine_history') || '[]') || []).forEach(function(h){
                if (String(h).toLowerCase().indexOf(q) !== -1) hits.push(odGsRow(T('gs-hist', 'Dork history'), String(h), '', function(){ odGsUseDork(String(h)); }));
            }); } catch(e){}
            try { (JSON.parse(odLsGet('od-net-history') || '[]') || []).forEach(function(nn){
                if (String(nn).toLowerCase().indexOf(q) !== -1) hits.push(odGsRow(T('gs-net', 'Network'), String(nn), '', function(){ odGsUseNet(String(nn)); }));
            }); } catch(e){}
            if (!hits.length) { out.innerHTML = '<p style="font-size:12.5px;color:var(--text-muted);">' + esc(T('gs-nores', 'No hits – try another word.')) + '</p>'; return; }
            out.innerHTML = hits.join('');
        }
        function odGsUseDork(d){ var o = document.getElementById('dork-output'); if (o) { o.textContent = d; o.setAttribute('data-active', 'true'); o.hidden = false; try { o.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){} } if (typeof odSwitchTab === 'function') { try { odSwitchTab('generator-tab', document.querySelector('#tab-list li')); } catch(e){} } if (typeof odToast === 'function') odToast(odCaseI18N('fav-applied', 'Dork placed in the search field'), 'ok'); }
        function odGsUseNet(nn){ var o = document.getElementById('od-net-input'); if (o) { o.value = nn; try { o.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){} } }
        window.odGlobalSearch = odGlobalSearch;
        window.odGsUseDork = odGsUseDork; window.odGsUseNet = odGsUseNet;

          window.EXTRA = EXTRA;
          var L = ['en']; /* English only */
          Object.keys(EXTRA).forEach(function(k){
            if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en, k)) {
              var v = EXTRA[k];
              translations.en[k] = (typeof v === 'string') ? v : (v && v.en);
            }
          });
        /* v9.363: new OSINT presets – translations */
        var OD_PRESET_I18N = {
            "opt-githubactions": "GitHub Actions workflows",
            "opt-ansiblevault": "Ansible Vault files",
            "opt-helmvalues": "Helm values.yaml with secrets",
            "opt-cloudformation": "AWS CloudFormation templates",
            "opt-bearer": "Bearer tokens in headers",
            "opt-xapikey": "X-API-KEY headers",
            "opt-openapijson": "Raw OpenAPI spec",
            "opt-asmx": "SOAP .asmx services",
            "opt-openaikey": "OpenAI API keys",
            "opt-anthropickey": "Anthropic API keys",
            "opt-slackwebhook": "Slack incoming webhooks",
            "opt-discordwebhook": "Discord webhooks",
            "opt-telegramtoken": "Telegram bot tokens",
            "opt-pypitoken": "PyPI upload tokens",
            "opt-digitalocean": "DigitalOcean API tokens",
            "opt-redis": "Redis consoles",
            "opt-couchdb": "CouchDB Fauxton",
            "opt-influxdb": "InfluxDB dashboards",
            "opt-rabbitmq": "RabbitMQ Management",
            "opt-buildkite": "Buildkite dashboards",
            "opt-concourse": "Concourse CI",
            "opt-jira": "Jira login",
            "opt-nexus": "Sonatype Nexus",
            "opt-portainer": "Portainer container console",
            "opt-shodan": "Shodan host lookups",
            "opt-censys": "Censys searches",
            "opt-urlscan": "URLScan.io results",
            "opt-apachestatus": "Apache server-status",
            "opt-dkim": "DKIM keys (v=DKIM1)",
            "opt-actuator": "Spring Actuator /env",
            "opt-dockerapi": "Docker API (containers/json)",
            "opt-djangodebug": "Django DEBUG=True",
            "opt-jenkinsscript": "Jenkins script console",
            "opt-opencorporates": "OpenCorporates",
            "opt-opensanctions": "OpenSanctions",
            "opt-bluesky": "Bluesky profiles",
            "opt-threads": "Threads profiles",
            "opt-orcid": "ORCID researcher profiles",
            "opt-arxiv": "arXiv preprints",
            "opt-wayback": "Wayback Machine"
        };
        Object.keys(OD_PRESET_I18N).forEach(function(k){
          if (translations.en && typeof OD_PRESET_I18N[k] === 'string') translations.en[k] = OD_PRESET_I18N[k];
        });
        /* v9.364: second batch of OSINT presets – translations */
        var OD_PRESET_I18N2 = {
            "opt-tech-wappalyzer": "Wappalyzer technology lookup",
            "opt-tech-builtwith": "BuiltWith technology lookup",
            "opt-tech-netcraft": "Netcraft site reports",
            "opt-ti-otx": "AlienVault OTX",
            "opt-ti-urlhaus": "URLhaus malware URLs",
            "opt-ti-malwarebazaar": "MalwareBazaar samples",
            "opt-ti-threatfox": "ThreatFox IOCs",
            "opt-ti-misp": "MISP threat intel",
            "opt-username-whatsmyname": "Username: WhatsMyName",
            "opt-username-namechk": "Username: Namechk",
            "opt-username-sherlock": "Username: Sherlock",
            "opt-username-blackbird": "Username: Blackbird",
            "opt-breach-hibp": "Have I Been Pwned",
            "opt-breach-dehashed": "DeHashed leak search",
            "opt-breach-intelx": "Intelligence X",
            "opt-breach-leakcheck": "LeakCheck",
            "opt-breach-snusbase": "Snusbase",
            "opt-breach-breachdirectory": "BreachDirectory",
            "opt-dark-ahmia": "Ahmia onion search",
            "opt-dark-torch": "Torch onion search",
            "opt-soc-vk": "VK profiles",
            "opt-soc-weibo": "Weibo profiles",
            "opt-soc-truth": "Truth Social profiles",
            "opt-soc-gab": "Gab profiles",
            "opt-soc-parler": "Parler profiles",
            "opt-soc-pinterest": "Pinterest profiles",
            "opt-soc-youtube": "YouTube channels",
            "opt-soc-twitch": "Twitch channels",
            "opt-soc-snapchat": "Snapchat profiles",
            "opt-chat-whatsapp": "WhatsApp links",
            "opt-chat-signal": "Signal group links",
            "opt-chat-matrix": "Matrix links",
            "opt-chat-element": "Element clients",
            "opt-mail-hunter": "Hunter.io domain search",
            "opt-mail-emailrep": "EmailRep reputation",
            "opt-mail-epieos": "Epieos email lookup",
            "opt-mail-ghunt": "GHunt (Google account)",
            "opt-mail-holehe": "Holehe (email accounts)",
            "opt-crypto-etherscan": "Etherscan addresses",
            "opt-crypto-bscscan": "BscScan addresses",
            "opt-crypto-blockchaincom": "Blockchain.com explorer",
            "opt-crypto-solscan": "Solscan addresses",
            "opt-crypto-mempool": "mempool.space",
            "opt-crypto-bitcoinabuse": "Bitcoin Abuse reports",
            "opt-trans-flightradar": "Flightradar24",
            "opt-trans-marinetraffic": "MarineTraffic",
            "opt-trans-vesselfinder": "VesselFinder",
            "opt-trans-opensky": "OpenSky Network",
            "opt-trans-adsb": "ADS-B Exchange",
            "opt-trans-shipspotting": "ShipSpotting",
            "opt-legal-gleif": "GLEIF LEI lookup",
            "opt-legal-ofac": "OFAC sanctions search",
            "opt-legal-eusanctions": "EU Sanctions Map",
            "opt-legal-interpol": "Interpol Red Notices",
            "opt-legal-courtlistener": "CourtListener",
            "opt-legal-eurlex": "EUR-Lex",
            "opt-legal-case-law": "FindLaw Case Law",
            "opt-legal-pacer": "PACER court records",
            "opt-dns-securitytrails": "SecurityTrails",
            "opt-dns-dnsdumpster": "DNSDumpster",
            "opt-dns-viewdns": "ViewDNS tools",
            "opt-dns-hackertarget": "HackerTarget lookups",
            "opt-dns-ripestat": "RIPEstat",
            "opt-dns-bgp-he": "BGP.he.net",
            "opt-db-mongodb-atlas": "MongoDB Atlas",
            "opt-db-couchbase": "Couchbase consoles",
            "opt-db-neo4j": "Neo4j Browser",
            "opt-cloud-r2": "Cloudflare R2 storage",
            "opt-cloud-do-spaces": "DigitalOcean Spaces",
            "opt-cloud-b2": "Backblaze B2",
            "opt-cloud-oss": "Alibaba OSS buckets",
            "opt-cloud-heroku": "Heroku config with keys",
            "opt-sec-cloudflare": "Cloudflare API tokens",
            "opt-sec-dockerhub": "Docker Hub PAT (dckr_pat_)",
            "opt-sec-hf": "Hugging Face tokens (hf_)",
            "opt-sec-twilio": "Twilio auth tokens",
            "opt-sec-mailgun": "Mailgun API keys",
            "opt-sec-mailchimp": "Mailchimp API keys",
            "opt-sec-square": "Square access tokens",
            "opt-iot-dahua": "Dahua cameras",
            "opt-iot-hikvision": "Hikvision cameras",
            "opt-iot-nvr": "NVR recorders",
            "opt-iot-blueiris": "Blue Iris surveillance",
            "opt-vuln-gitconfig": "Exposed .git/config",
            "opt-vuln-heapdump": "Spring /actuator/heapdump",
            "opt-vuln-k8sapi": "Kubernetes API (:6443)",
            "opt-vuln-redisinfo": "Redis INFO output",
            "opt-login-rancher": "Rancher dashboards",
            "opt-login-guacamole": "Apache Guacamole",
            "opt-login-vault": "HashiCorp Vault UI",
            "opt-ecom-shopifyjson": "Shopify products.json",
            "opt-ecom-wooapi": "WooCommerce REST API",
            "opt-ecom-magentoapi": "Magento REST API",
            "opt-wc-insecam": "Insecam directory",
            "opt-wc-earthcam": "EarthCam",
            "opt-wc-skyline": "SkylineWebcams",
            "opt-wc-windy": "Windy webcams",
            "opt-ds-datagov": "Data.gov datasets",
            "opt-ds-europa": "EU Open Data Portal",
            "opt-he-clinicaltrials": "ClinicalTrials.gov",
            "opt-he-pubmed": "PubMed",
            "opt-he-fda": "FDA approvals",
            "opt-prop-zillow": "Zillow listings",
            "opt-prop-rightmove": "Rightmove listings",
            "opt-prop-idealista": "Idealista listings",
            "opt-prop-boligsiden": "Danish property listings",
            "opt-prop-finn": "Finn.no listings",
            "opt-ph-truecaller": "Truecaller",
            "opt-ph-numlookup": "NumLookup",
            "opt-ph-freecarrier": "FreeCarrierLookup",
            "opt-per-researchgate": "ResearchGate profiles",
            "opt-per-scholar": "Google Scholar profiles",
            "opt-per-whitepages": "Whitepages",
            "opt-per-truepeoplesearch": "TruePeopleSearch",
            "opt-ar-commoncrawl": "Common Crawl index",
            "opt-ar-archive-today": "archive.today",
            "opt-ac-semanticscholar": "Semantic Scholar",
            "opt-ac-ssrn": "SSRN preprints",
            "opt-med-soundcloud": "SoundCloud",
            "opt-med-bandcamp": "Bandcamp",
            "opt-med-vimeo": "Vimeo",
            "opt-code-sourcegraph": "Sourcegraph code",
            "opt-code-grepapp": "grep.app code search",
            "opt-code-huggingface": "Hugging Face models",
            "opt-paste-pasteee": "paste.ee",
            "opt-paste-dpaste": "dpaste",
            "opt-paste-0x0": "0x0.st",
            "opt-geo-mapillary": "Mapillary imagery",
            "opt-geo-kartaview": "KartaView imagery",
            "opt-geo-overpass-turbo": "Overpass Turbo",
            "opt-geo-wikimapia": "Wikimapia",
            "opt-files-htpasswd": "Exposed .htpasswd",
            "opt-files-awscredentials": "AWS credentials files",
            "opt-dirlisting": "Directory listings (\"parent directory\")",
            "opt-accesslog": "Web server access.log",
            "opt-errorlog": "Web server error.log",
            "opt-robotstxt": "robots.txt (disclosed paths)",
            "opt-sitemapxml": "sitemap.xml",
            "opt-securitytxt": "security.txt / .well-known",
            "opt-installphp": "Exposed install/setup files",
            "opt-wpuploads": "WordPress wp-content/uploads",
            "opt-htaccess": "Exposed .htaccess files",
            "opt-usersql": "User/SQL dumps (users.sql)",
            "opt-usercsv": "CSV with usernames/emails",
            "opt-sqlmysql": "MySQL error messages (Warning: mysql_)",
            "opt-sqlodbc": "ODBC/MSSQL error messages",
            "opt-sqlpg": "PostgreSQL error messages",
            "opt-phperrors": "PHP fatal/warning errors",
            "opt-api-graphql-introspection": "GraphQL introspection",
            "opt-mil-nato-doc": "NATO RESTRICTED documents",
            "opt-wb-openleaks": "OpenLeaks",
            "opt-webshell": "Suspicious webshell files (defensive)",
            "opt-c99shell": "C99/R57/WSO shell footprints",
            "opt-uploadshell": "Uploads with executable scripts",
            "opt-vulninstall": "Old install/setup scripts",
            "opt-vulnphpmyadmin": "Exposed phpMyAdmin/setup",
            "opt-vulnconfig": "Web.config / app.config exposure",
            "opt-userlog": "Log files with usernames/passwords",
            "opt-passwdfile": "Exposed passwd/shadow files",
            "opt-webconfigcred": "web.config with credentials"
        };
        Object.keys(OD_PRESET_I18N2).forEach(function(k){
          if (translations.en && typeof OD_PRESET_I18N2[k] === 'string') translations.en[k] = OD_PRESET_I18N2[k];
        });
        /* English labels for newer preset options */
        var OD_PRESET_I18N3 = {
            "opt-api-openapi-security": "OpenAPI security schemes exposed",
            "opt-arch-warc-index": "WARC archive index files",
            "opt-chrono-weather-report": "Historic weather report pages",
            "opt-cicd-circleci": "CircleCI config secrets",
            "opt-cloud-npmrc": "NPM .npmrc auth tokens",
            "opt-code-github-secrets": "GitHub code search for exposed keys",
            "opt-corp-opencorporates-officer": "OpenCorporates officer pages",
            "opt-court-docket-pdf": "Court docket PDF files",
            "opt-crypto-btc-explorer": "Bitcoin address explorer pages",
            "opt-dark-onion-directory": "Onion service directory pages",
            "opt-db-mongo-export": "MongoDB exported JSON dumps",
            "opt-meta-pdf-author": "PDFs with author metadata exposed",
            "opt-dns-ct-lookup": "Certificate transparency lookup pages",
            "opt-ecom-magento-admin": "Magento admin login panels",
            "opt-email-pgp-keyserver": "OpenPGP keyserver profiles",
            "opt-edu-thesis-pdf": "University thesis PDFs",
            "opt-infra-scada-status": "Public infrastructure status pages",
            "opt-bak-sql-gz": "Compressed SQL backup dumps",
            "opt-fin-sec-10k": "SEC 10-K filing pages",
            "opt-geo-osm-user": "OpenStreetMap user pages",
            "opt-health-clinical-trial": "Clinical trial registry records",
            "opt-iot-rtsp": "Exposed RTSP camera endpoints",
            "opt-veh-vin-decoder": "VIN decoder result pages",
            "opt-login-vpn-portal": "VPN web login portals",
            "opt-media-srt-subtitles": "Public subtitle SRT files",
            "opt-msg-telegram-channel": "Public Telegram channel pages",
            "opt-mil-defense-contract": "Defense contract PDFs",
            "opt-doc-xlsx-budget": "Confidential budget spreadsheets",
            "opt-pol-lobby-register": "Lobby register documents",
            "opt-paste-rentry-public": "Rentry public paste pages",
            "opt-ip-patent-pdf": "Patent PDF filing pages",
            "opt-people-obituary-records": "Public obituary records",
            "opt-phone-paste-mentions": "Phone numbers in public paste files",
            "opt-prop-tax-records": "Public property tax records",
            "opt-data-gov-portals": "Government open data portals",
            "opt-recon-censys-host": "Censys host pages",
            "opt-org-charity-filings": "Charity registry filing pages",
            "opt-sci-dataset-doi": "Research dataset DOI pages",
            "opt-sanctions-eu-list": "EU sanctions list files",
            "opt-sec-password-config": "Hardcoded passwords in config files",
            "opt-soc-mastodon-profile": "Mastodon profile pages",
            "opt-supply-lockfile-registry": "Package lockfiles with registry URLs",
            "opt-tender-gov-notice": "Government tender notice pages",
            "opt-trans-ais-vessel": "AIS vessel tracking pages",
            "opt-vuln-nvd-cve-detail": "NVD CVE detail pages",
            "opt-cam-traffic-feed": "Public traffic camera pages",
            "opt-whistle-securedrop": "SecureDrop instance pages"
};
        Object.keys(OD_PRESET_I18N3).forEach(function(k){
          if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en,k) && typeof OD_PRESET_I18N3[k] === 'string') translations.en[k] = OD_PRESET_I18N3[k];
        });
        /* v9.477: Diagnostics translations */
        var OD_DIAG_I18N = {"tab-diag":"Diagnostics","diag-title":"System diagnostics","diag-sub":"Runs automatic checks of presets, translations, counters, dependencies, tooltips and runtime errors. Everything runs locally.","diag-run":"Run diagnostics","diag-copy":"Copy report","diag-copied":"Report copied","diag-empty":"No report yet – run the diagnostics.","diag-report":"HUGIN DIAGNOSTICS","diag-time":"Run","diag-status-ok":"OK","diag-status-warn":"WARNING","diag-status-fail":"FAIL","diag-sec-presets":"Presets","diag-sec-i18n":"Translations","diag-sec-dom":"Counters & DOM","diag-sec-deps":"Dependencies & offline","diag-sec-runtime":"Runtime errors","diag-sec-tooltip":"Tooltip contrast","diag-check-handlers":"Preset options ↔ switch handlers","diag-check-dupes":"Duplicate presets","diag-check-i18n-presets":"Preset translations","diag-check-i18n-ui":"UI translations","diag-check-counts":"Badge and DOM counters","diag-check-ext":"No external load resources","diag-check-libs":"Inlined JS libraries","diag-check-fonts":"Inlined fonts","diag-check-errors":"JavaScript errors","diag-check-tooltip":"Top-bar tooltips","diag-check-core":"Core functions","diag-check-storage":"localStorage","diag-ok":"Everything looks good.","diag-missing":"Missing: ","diag-extra":"Handler without option: ","diag-dupes":"Duplicates: ","diag-partial":"Missing in some languages (falls back): ","diag-bad":"Mismatch: ","diag-too-many":"… and {n} more","diag-ext-bad":"External load resources: ","diag-libs-bad":"Missing: ","diag-tooltip-bad":"Old tooltip background found: ","diag-core-bad":"Missing: ","diag-errors-bad":"Recorded errors: ","diag-dict-fail":"Could not read the translations object.","diag-badge-split":"od-preset-count: split spans missing","diag-legacy-selftest":"Run setup self-test"};
        Object.keys(OD_DIAG_I18N).forEach(function(k){
          if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en,k) && typeof OD_DIAG_I18N[k] === 'string') translations.en[k] = OD_DIAG_I18N[k];
        });
        var OD_VAULT_I18N = {"vault-off":"Vault: off","vault-locked":"Vault: locked","vault-open":"Vault: open","vault-pw":"Choose a vault password (min. 8 characters):","vault-pw2":"Repeat the password:","vault-unlock-pw":"Vault password:","vault-short":"The password must be at least 8 characters","vault-mismatch":"The passwords do not match","vault-wrong":"Wrong password","vault-enabled":"Encrypted vault enabled","vault-unlocked":"Vault unlocked","vault-locked-msg":"Vault locked","vault-disabled":"Vault disabled","vault-disable-confirm":"Disable the encrypted vault? The keys will be removed from this browser.","vault-empty":"No vault found","vault-active":"Encrypted vault active","vault-auto-lock":"Auto-lock","vault-disable":"Disable","vault-storage-fail":"Could not save the vault (storage?)","vault-enable-warn":"WARNING: The password CANNOT be recovered. If you forget it, your API keys and signing key are lost forever. Take a backup right after enabling the vault. Continue?","vault-backup-offer":"Take an encrypted backup of the vault now? It can be restored on another machine with the same password.","vault-backup":"Backup","vault-restore":"Restore backup","vault-backup-saved":"Encrypted backup saved – store it safely","vault-backup-overwrite":"A vault already exists in this browser. Replace it with the backup?","vault-backup-restored":"Backup restored – the vault is open","vault-backup-badfile":"The file is not a Hugin vault backup"};
        Object.keys(OD_VAULT_I18N).forEach(function(k){
          if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en,k) && typeof OD_VAULT_I18N[k] === 'string') translations.en[k] = OD_VAULT_I18N[k];
        });
        /* v9.290: uniform fixes for generic labels – product names and file formats are preserved */
        var OD_LABEL_FIX = {
        "grp-api":"API & Endpoints",
        "grp-cicd":"CI/CD & Source Control",
        "grp-cloud":"Cloud & DevOps",
        "grp-chrono":"Chronolocation & Verification",
        "grp-sanc":"Sanctions & Financial Crime",
        "grp-tender":"Tenders & Public Procurement",
        "grp-meta":"Document Metadata & Image Traces",
        "grp-db":"Database & CMS",
        "grp-login":"Login & Administration",
        "grp-recon":"Recon & Threat Intelligence",
        "grp-secrets":"Secrets & Credentials",
        "opt-admin":"Admin Panels",
        "opt-clientsecret":"OAuth client secrets",
        "opt-dbconn":"Database Connection Strings",
        "opt-sqldump":"SQL Database Dumps",
        "opt-legal-beneficial":"Beneficial ownership",
        "opt-vuln-error":"Fatal errors / stack traces",
        "opt-vuln-xxe":"XXE (DOCTYPE in XML)",
        "opt-s3":"AWS S3 Buckets",
        "opt-azureblob":"Azure Blob Storage",
        "opt-gcsbucket":"Google Cloud Storage",
        "opt-grafana":"Grafana Dashboard",
        "opt-k8sdash":"Kubernetes Dashboard",
        "opt-kibana":"Kibana Interface",
        "opt-swagger":"Swagger / OpenAPI UI",
        "opt-graphql":"GraphQL Endpoints",
        "opt-postman":"Postman Collections",
        "opt-jenkinslogs":"Jenkins Build Logs",
        "opt-k8s":"Kubernetes / Docker Secrets",
        "opt-mqtt":"MQTT Broker / IoT Message Queues",
        "opt-vt":"VirusTotal Domain API",
        "opt-tfstate":"Terraform State (.tfstate)",
        "opt-gitlab":"Self-hosted GitLab",
        "opt-oci":"Oracle Cloud configs",
        "opt-ac-preprint":"Preprints",
        "opt-ha":"Home Assistant / Smart Home Hubs",
        "grp-offender":"Court & Offender Records",
        "opt-off-court-opinions":"Court opinions and judgments (CourtListener)",
        "opt-off-doj-cases":"DOJ indictments and cases",
        "opt-off-bop-inmates":"Federal prison inmates (BOP)",
        "opt-off-convictions":"Convictions and sentencing (PDF)",
        "opt-off-indictments":"Indictments and criminal complaints (PDF)",
        "opt-off-plea-agreements":"Plea agreements (PDF)",
        "opt-off-fbi-wanted":"FBI Wanted",
        "opt-off-us-marshals":"US Marshals most wanted",
        "opt-off-interpol-red":"INTERPOL Red Notices",
        "opt-off-us-nsopw":"US national sex offender registry (NSOPW)",
        "opt-off-us-al":"Alabama sex offender registry",
        "opt-off-us-ak":"Alaska sex offender registry",
        "opt-off-us-az":"Arizona sex offender registry",
        "opt-off-us-ar":"Arkansas sex offender registry",
        "opt-off-us-ca":"California sex offender registry",
        "opt-off-us-co":"Colorado sex offender registry",
        "opt-off-us-ct":"Connecticut sex offender registry",
        "opt-off-us-de":"Delaware sex offender registry",
        "opt-off-us-dc":"District of Columbia sex offender registry",
        "opt-off-us-fl":"Florida sex offender registry",
        "opt-off-us-ga":"Georgia sex offender registry",
        "opt-off-us-hi":"Hawaii sex offender registry",
        "opt-off-us-id":"Idaho sex offender registry",
        "opt-off-us-il":"Illinois sex offender registry",
        "opt-off-us-in":"Indiana sex offender registry",
        "opt-off-us-ia":"Iowa sex offender registry",
        "opt-off-us-ks":"Kansas sex offender registry",
        "opt-off-us-ky":"Kentucky sex offender registry",
        "opt-off-us-la":"Louisiana sex offender registry",
        "opt-off-us-me":"Maine sex offender registry",
        "opt-off-us-md":"Maryland sex offender registry",
        "opt-off-us-ma":"Massachusetts sex offender registry",
        "opt-off-us-mi":"Michigan sex offender registry",
        "opt-off-us-mn":"Minnesota (BCA) sex offender registry",
        "opt-off-us-mn-doc":"Minnesota DOC predatory offender search",
        "opt-off-us-ms":"Mississippi sex offender registry",
        "opt-off-us-mo":"Missouri sex offender registry",
        "opt-off-us-mt":"Montana sex offender registry",
        "opt-off-us-ne":"Nebraska sex offender registry",
        "opt-off-us-nv":"Nevada sex offender registry",
        "opt-off-us-nh":"New Hampshire sex offender registry",
        "opt-off-us-nj":"New Jersey sex offender registry",
        "opt-off-us-nm":"New Mexico sex offender registry",
        "opt-off-us-ny":"New York sex offender registry",
        "opt-off-us-nc":"North Carolina sex offender registry",
        "opt-off-us-nd":"North Dakota sex offender registry",
        "opt-off-us-oh":"Ohio sex offender registry",
        "opt-off-us-ok":"Oklahoma sex offender registry",
        "opt-off-us-or":"Oregon sex offender registry",
        "opt-off-us-pa":"Pennsylvania sex offender registry",
        "opt-off-us-ri":"Rhode Island sex offender registry",
        "opt-off-us-sc":"South Carolina sex offender registry",
        "opt-off-us-sd":"South Dakota sex offender registry",
        "opt-off-us-tn":"Tennessee sex offender registry",
        "opt-off-us-tx":"Texas sex offender registry",
        "opt-off-us-ut":"Utah sex offender registry",
        "opt-off-us-vt":"Vermont sex offender registry",
        "opt-off-us-va":"Virginia sex offender registry",
        "opt-off-us-wa":"Washington sex offender registry",
        "opt-off-us-wv":"West Virginia sex offender registry",
        "opt-off-us-wi":"Wisconsin sex offender registry",
        "opt-off-us-wy":"Wyoming sex offender registry",
        "opt-off-us-as":"American Samoa sex offender registry",
        "opt-off-us-gu":"Guam sex offender registry",
        "opt-off-us-mp":"Northern Mariana Islands sex offender registry",
        "opt-off-us-pr":"Puerto Rico sex offender registry",
        "opt-off-us-vi":"U.S. Virgin Islands sex offender registry",
        "opt-off-us-pacer":"PACER / US federal courts",
        "opt-off-us-ice":"ICE detainee locator",
        "opt-off-us-namus":"NamUs missing & unidentified persons",
        "opt-off-intl-eu-wanted":"EU Most Wanted",
        "opt-off-uk-police-wanted":"UK police appeals"
        };
        window.OD_LABEL_FIX = OD_LABEL_FIX;
          Object.keys(OD_LABEL_FIX).forEach(function(k){
            if (translations.en) translations.en[k] = OD_LABEL_FIX[k];
          });

        })();

        /* ===== CHANGELOG (v8.18) ===== */
        const OD_CHANGELOG = { "en": [
    {"v":"9.734","date":"2026-12-27","t":"Preset coverage: added one new dork preset to every preset category (47 new presets total), bringing the library to 1424 presets across 47 categories with matching preset mappings and updated health/count metadata."},
    {"v":"9.733","date":"2026-12-27","t":"Mega OSINT batch: Trace engine (one artifact to validated SHA-256 chain, local matches, case/graph/map pivots and custody); Financial tracing (CSV/JSON bank/crypto import, peel/fan/pass-through heuristics, watchlist flags, case + graph export); Evidence binder (numbered exhibits, redaction log, Merkle root, ECDSA-signed manifest, HTML/JSON export with approval gate); Communications import (WhatsApp/Telegram/Signal/Discord/email parsing, entity extraction, keyword hits, case + graph); Geo area search (radius/polygon across cases/routes/graph/layers, GPX/KML/GeoJSON import, watch-area checks, GeoJSON export); Quick capture & PWA share target bookmarklet; Local automation rules (condition+actions, manual run, log); Semantic local search/ask with citations and optional local Ollama; Team Access level 2 (case compartments, approval queue, WebAuthn passkey hooks, signed handover bundle verify/import); Local files (folder hash + watch diff, mail/DB/PST/SQLite string inspection, bulk OCR via native TextDetector)."},
    {"v":"9.732","date":"2026-12-27","t":"CVE Firehose via cves.pw: new Network -> Vulnerabilities card with Latest critical CVEs (days, min CVSS, limit), keyword search, single CVE lookup with plain-language TL;DR and Community nominees. Uses the key-free public REST API with open CORS; results can be sent directly to the active case with SHA-256 evidence and custody entry, or added to the Entity Graph. Requests only run on button press."},
    {"v":"9.731","date":"2026-12-27","t":"Secure Team Access: local user and team login with PBKDF2-SHA256 passwords, per-user ECDSA P-256 signing keys encrypted with the user password, a signed SHA-256 hash-chained audit trail for logins, role changes, team changes and collaboration events, chain verification and signed JSON export. When a secure team is enabled, app startup is gated by team + user sign-in, free user switching is locked, and roles stay synced with the collaboration roster."},
    {"v":"9.730","date":"2026-12-25","t":"Knots batch: universal identifier graph and Entity 360 pivots for phone numbers, wallets, IBANs, passports, addresses, vehicles, devices, agencies and travel legs; new document, travel and finance parser for passport MRZ (TD1/TD2/TD3 with check-digit validation), PNR/booking route legs, model/recruitment agency contracts, SWIFT MT103 and IBAN validation, with send to case (typed findings, SHA-256 evidence, custody, note) and send to graph (typed nodes and provenance edges); new case route/corridor builder storing multi-leg routes on the case and plotting them on the case map and geo-timeline; expanded graph colours, legends, filters, Cypher/GraphML/Neo4j labels and Entity 360 matching. tests/v9731.js covers the batch."},
  ]
};
