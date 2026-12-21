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
    {"v":"9.723","date":"2026-12-21","t":"Monitoring in the attention overview with a severity ticker; helper server token field, autostart toggle and in-place self-update; helper-backed AI agent tools; eight technical-trace presets."},
    {"v":"9.722","date":"2026-12-20","t":"Remaining OSINT review batch across Dork Generator, Geo Location, Images, Identity, Graph, Cases, AI Agent, API & Proxy, Quick Tools and Dashboard. Dork Generator adds live engine variants (Bing, DuckDuckGo, Yandex, Baidu) translating operators such as filetype -> mime on Yandex, warning about and omitting unsupported operators, with copy buttons, plus quick date chips (last 7/30/365 days) and one-click noise exclusion chips (Pinterest, Facebook, LinkedIn, YouTube, Amazon) plus clear. Geo Location adds draw & measure on the shared map: polygon, radius circle and distance modes with map click points, manual coordinate add, finish/clear, measurements (area, perimeter, distance) and GeoJSON export; address batch geocodes one address/coordinate per line via OpenStreetMap Nominatim, plots markers, records timeline points and shows a result table with errors. Images adds video multiframe OCR: extracts 6-12 frames with timestamps from a local video, runs browser TextDetector OCR per frame, shows timestamped results and combined text, and OCR text to entities: extracts emails, phones, usernames, URLs, domains, IPs, hashes, CVEs and BTC/ETH and sends them to the active case and graph in Triage format with duplicate skipping. Identity adds crypto multi-address fetch/cluster (blockchair BTC/ETH balances, transactions and shared-transaction clustering), alias & transliteration helper (diacritics, German/Cyrillic/Greek transliteration, name reorder, initials, hyphenation, copy and screening links to OpenSanctions/OFAC/EU/Google/Bing) and person profile timeline collecting emails, phones, usernames, companies and sources from the active case and pasted text with confidence and deduplication. Graph adds geospatial layout (plot geocoded nodes from lat/lon fields or notes on a map with relation lines, GeoJSON export) and timeline playback (events from node/edge dates, date range filter, Play/Step/Reset, speed, cutoff filter in SVG and Cytoscape rendering). Cases adds case map (geocoded findings and relation lines with popups, GeoJSON export), finding review workflow (reviewer assignment, status verdicts, required rejection reason, reviewer history and notes persisted on findings) and structured case templates (Person/Company/Incident fixed fields, load/save on active case, new case from template). AI Agent adds tools watch_add (Watchlist with interval/case capture/notify/webhook), run_recipe (dork recipes/matrix targets to dorks and URLs), search_inbox_evidence and get_case_timeline, plus provider mode with local-only lock to Ollama and configurable fallback order used by the agent call loop. API & Proxy adds proxy pool with ordering, enable/disable, health checks, latency/error status and fallback fetch; Test key/Check key buttons per API key field with quota parsing for GitHub, Shodan, VirusTotal, HIBP, ipinfo, URLScan, SecurityTrails and GreyNoise; local request log for failed odFetch calls with masked sensitive query fields (secrets never stored) and masked replay; scheduled backups with reminder/auto export, optional AES-GCM + PBKDF2-SHA256 encryption and decryption helper. Quick Tools adds universal chained decoder (Base64/Base64URL, hex, URL percent, HTML entities, Punycode, JWT header/payload), LCS text diff, timezone/date converter with IANA zones and relative time, and hash identifier. Dashboard adds weekly digest/trends with daily snapshots and deltas, customizable widgets, saved case-feed filters (case/analyst/type/date) and Markdown/PDF (print) overview export. tests/v9724.js, tests/v9725.js and tests/v9726.js cover the new features; visual baselines for generator, generator-mobile, geo, network, images, identity and api updated."},
    {"v":"9.721","date":"2026-12-20","t":"OSINT batch across Geo Location, Graph, Identity, Network and AI Agent. Geo Location adds a shared-map timeline that automatically records every plotted point with timestamp, filters by from/to date range, draws a growing marker trail and route polyline with Play/Step/Reset and speed controls, plus an active-case geocoded findings layer (coordinates from finding lat/lon fields, coords/latlon/gps objects or lat,lon / lat:.. lon:.. text in descriptions) with popups, Show/Hide and GeoJSON export. Graph adds per-edge provenance (source, evidence hash/reference, confidence, observed time; new edges default to Manual entry / medium) with editing, coverage stats and analytics: degree centrality, Brandes betweenness centrality, label-propagation communities, density, average degree and top connected entities. Identity adds Profile monitor: saves profile snapshots from public page metadata (og:title / description / image, title fallback) or manual fields, tracks name/bio/image/content-hash changes, stores history, shows diffs, sends browser notifications and JSON webhooks on changes, and checks all profiles. Network adds an RDAP/DNS diff card storing structured snapshots per domain (registrar, status, expiry, nameservers and DNS A/AAAA/MX/NS/TXT/CNAME records via DNS-over-HTTPS), showing registrar/nameserver/status/expiry and record-level diffs versus the previous snapshot, handling partial failures and capturing RDAP lookups from the existing RDAP card; the active network scanner gains Save scan to case for port scans and banner grabs, writing a finding with evidence, an evidence-library snapshot, a case snapshot and custody-chain entries (sequenced after the finding custody entry so the chain verifies). AI Agent adds Report draft with citations: builds an executive summary, chronological timeline, red flags and numbered source list from a case (findings, notes, links, evidence and custody events), uses localhost Ollama /api/chat when available for the executive summary with deterministic local summary fallback, renders clickable [n] citations and Open buttons that switch to the case/evidence card, copies/downloads Markdown and saves the draft as a case note. tests/v9722.js and tests/v9723.js cover the new features; tests/v9708.js now expects 25 Network tools; visual baselines for graph, network and identity updated."},
    {"v":"9.720","date":"2026-12-20","t":"Deep OSINT batch across Dork Generator, Network, Images, Cases and AI Agent. Dork Generator adds Watch this dork (current dork with interval, optional case capture, notify and webhook sent to Watchlist) and a Result parser for pasted URLs/results extracting unique URLs, domains, paths, query parameters and emails, building follow-up dorks with Use/Copy, Add domains to graph, Save to case/evidence and Send domains to batch matrix. Network gains a TLS certificate inspector via the local helper /net_tls endpoint (TLS version, cipher, verification, subject/issuer, validity, serial, SANs, certificate chain, PEM, and per-host history with change detection) and a BGP/RPKI monitor using RIPEstat (announced prefixes, origin ASN, observed state and RPKI validation with baselines, prefix/ASN/RPKI change tracking, warnings, browser notifications, JSON webhooks and Dashboard action-queue alerts). Images adds before/after image comparison (SHA-256, dHash/aHash similarity, pixel change percentage, diff canvas and metadata diff) and batch EXIF GPS parsing for multiple images (timed map route and markers, distance, table and Save route to case/evidence). Cases adds custom playbooks with named ordered steps (URL template with {v}, engine and dork fields), edit/update, reorder, select in the target dropdown, delete and validated JSON export/import. AI Agent adds Local RAG over cases, findings, notes and evidence using localhost Ollama embeddings and chat, clickable [1] citations opening the case or evidence card, plus lexical retrieval and extractive answer fallback when Ollama is unavailable. tests/v9720.js and tests/v9721.js cover the new features; tests/v9708.js now expects 24 Network tools."},
    {"v":"9.719","date":"2026-12-20","t":"More visible SYS//ONLINE banner nodes: raised node density (10-26 nodes, 80px spacing), node radius (1.35-3.0), drift speed, link distance (72-150px), line opacity/width and node core alpha, and added soft halo circles. The canvas is fully opaque in dark theme, uses 0.92 opacity in light theme and darkens the accent colour in light theme for contrast; prefers-reduced-motion behaviour is unchanged. tests/v9719.js checks node count, painted pixels, alpha strength, opacity and theme toggling."},
    {"v":"9.718","date":"2026-12-20","t":"Animated SYS//ONLINE banner: every SYS//ONLINE status banner now renders a lightweight drifting node field behind the text on an aria-hidden canvas, with subtle moving nodes and connecting lines in the tab accent colour. Only the visible banner animates through one shared requestAnimationFrame loop, canvases are inserted before the banner text (which stays above at z-index 1), banner dimensions are tracked on resize, light/dark themes pick up the tab accent, and prefers-reduced-motion removes the canvases entirely while reacting to live preference changes. The SYS//ONLINE text, uptime clock and compact banner height are unchanged; tests/v9718.js covers canvas placement, movement, tab switching, painted pixels, reduced motion and dynamic preference changes."},
    {"v":"9.717","date":"2026-12-20","t":"Dork recipes, batch preset matrix and entity-driven dorks: the Session history card in the Dork Generator now contains a Recipes, batch matrix & entity dorks panel, also reachable from a Recipes & matrix toolbar button. Recipes save all operator fields (leaving site/batch targets untouched) with name, tags, risk, engine, note, favorites, usage counter, edit/update, duplicate, delete, filtering and JSON export/import; applying a recipe restores operators without changing targets. The batch matrix combines targets with selected recipes, the current dork and built-in presets sampled as columns, with preview rows, Open all, Copy all URLs, CSV/JSON export and batch-list loading, while built-in preset sampling restores the generator state. Entity dorks scan active/all cases and graph nodes for emails, domains, IPs, usernames, phones, companies, people, crypto, hashes and URLs, offer editable per-type templates with {v}, generate/copy/open dorks, save selected dorks to the active case plus evidence library, or send selected entities to the batch matrix as targets. tests/v9717.js covers recipes, matrix, entity extraction/templates, save-to-case and matrix handoff."},
    {"v":"9.716","date":"2026-12-20","t":"Closed monitoring loop, case inbox and dossier communications: Watchlist can now target a case so a changed court or registry page automatically stores a diff and excerpt snapshot as evidence with SHA-256, creates a finding with previous/current hashes and adds a verifiable watch.change custody entry. Case Management gains a Follow case toggle and the topbar gains a Case inbox with unread badge and sections for followed case updates, my open tasks (overdue first) and unread comments/@mentions, each with Mark read, Mark all read and buttons that open the case, tasks card or Collaboration comments while syncing collaboration unread state. The dossier adds a Case communications & updates table combining comments, mentions, attachments and custody updates. tests/v9716.js covers watch capture, chain verification, follow toggle, inbox sections, read state, routing and dossier output."},
    {"v":"9.715","date":"2026-12-20","t":"Action-first Dashboard and case communications feed: Dashboard opens with an Investigation overview containing a prioritized action queue (unread case comments, overdue tasks, changed monitored pages, failed or unchecked sources, findings awaiting verification, stale cases, playbooks in progress, custody gaps, unlinked evidence, isolated graph entities, dead presets) and seven OSINT metrics. A Case communications card lists newest-first new cases, custody updates (status/priority/finding/note/source/evidence/snapshot/import/export), comments and @mentions with author, target, snippet, attachments and Unread markers; filter chips cover All, New cases, Updated and Comments & mentions, and each row opens the matching case or Collaboration comments for that case. Global search stays visible, Tool usage (local) is renamed and collapsed, and Legacy personal setup is a collapsed one-tool hub. tests/v9715.js covers metrics, action queue routing, case feed filters, unread mentions and empty states."},
    {"v":"9.714","date":"2026-12-20","t":"Source packs, case dossiers, page monitoring, local search and new playbooks: custom registry/court source packs add/export/import JSON with generated health metadata and health checks; Case Management gains a Dossier button building print-ready HTML/PDF with findings, notes, sources, tasks, evidence hashes, playbooks, related graph entities, monitoring, custody and snapshots; Watchlist monitors direct court/registry URLs with hash diff, Changed since last timestamps, browser notifications and JSON webhooks; a new offline search across cases, evidence, graph, playbooks and watchlist opens matching cases and can optionally ask a local Ollama model using only matching snippets; Playbooks add Person / public record, Court / offender records and Company & ownership target types (8 total); registry presets grow to 1352 in 47 categories with PACER, ICE detainee locator, NamUs, EU Most Wanted and UK police appeals; tests/v9714.js and updated workflows/v9712 tests cover the release."},
    {"v":"9.713","date":"2026-12-19","t":"General EULA and first-run acceptance: a general English End User License Agreement overlay appears on first start with Accept & continue and Decline actions, is stored locally as hugin_eula_v1 with version and timestamp, and can be reopened from About -> Terms & EULA. The terms cover lawful use, local-law responsibility, result verification, third-party services, local data, no warranty and limitation of liability; automated browser tests bypass the gate unless forced."},
    {"v":"9.712","date":"2026-12-19","t":"Court and offender records category: a new 47th preset category adds the NSOPW national sex offender search, official registries for all 50 states plus DC and five territories (with a separate Minnesota DOC search), and court/conviction dorks for CourtListener, DOJ indictments, BOP inmates, convictions and sentencing, criminal complaints, plea agreements, FBI Wanted, US Marshals and INTERPOL Red Notices. The library now has 1347 presets across 47 categories."},
    {"v":"9.711","date":"2026-12-19","t":"Polish release: fixed remaining Danish fallback labels in vault restore, image frequency title, updater state list, global search history and quickguide comments; renamed the case diagnostics helper; translated remaining Danish preset labels for property, tender and parliament lookups to English."},
    {"v":"9.710","date":"2026-12-19","t":"Final Danish cleanup and single latest PDF: all remaining Danish UI fallbacks, comments, identifiers, exported fields and embedded helper messages are now English; tests/static.js and tests/v9708.js keep their Danish word guards base64-encoded; old versioned Hugin_features_EN_v*.pdf copies were removed and tools/features-pdf.js always writes only Hugin_features_EN.pdf."},
    {"v":"9.709","date":"2026-12-19","t":"Hub navigation and cleanup: every hub summary now shows a tool-count badge (with an accessible label) that stays current when dynamic tools such as the graph pivot appear. Tool deep-links (#tool=<card-id>, e.g. #tool=od-dns-card) switch to the right main tab, open the hub, select the matching sub-tab and scroll/flash the tool; they work for hub cards, nested tools (OCR archive search), hub-less cards and API sub-tabs (bridge), plus hashchange. The command palette now finds hub tools while searching and opens the hub panel on Enter/click. Retired lookupRDAP, legacy timestamp converter functions (tsOut/tsNow/tsDecode/tsEncode) and the old Quick Tools masonry code/CSS were removed, and Chart.js resizing in hidden hub panels is covered by a seeded-data regression test."},
    {"v":"9.708","date":"2026-12-19","t":"Filter and language polish: the per-tab filter is now hub-aware – it searches every sub-tab and member panel (e.g. Shodan, DMARC), automatically opens the matching hub, selects and highlights the matching sub-tab, and reports matching vs total tools without overwriting the remembered tab. Runtime JS output is now English-only across the app: timestamp decoder headers/rows/statuses, dashboard report Markdown/HTML, API missing-key messages, vault prompts, geo validation/CIDR/radius output, image-analysis labels, upscale errors, case self-test, tool statistics and in-app documentation shorthands; a new v9708 test covers the hub filter and generated outputs."},
    {"v":"9.707","date":"2026-12-19","t":"Hub cards and cleanup: crowded tabs now use fewer hub cards with accessible sub-tabs (arrow keys, Home/End, remembered last sub-tab) - Network 6 hubs, Images 4, Geo 3 plus the always-visible shared map, Tools 4, Identity 2, Cases 3, Graph 3, Dashboard 3 and Generator 2; the desktop browser bridge is now a Desktop bridge sub-tab in API & Proxy. Duplicate tools are merged without dropping capabilities: one RDAP/WHOIS tool plus DNS records, the Unix converter is folded into the OSINT Timestamp Decoder (new Unix (s) column), Visualping and Watchlist share one monitoring panel, GLEIF ownership sits inside LEI lookup with synced input, OCR archive search lives inside the Screenshot archive card, and the external domain-check list drops the duplicate ICANN WHOIS entry."},
    {"v":"9.706","date":"2026-12-19","t":"Menu reordered around the investigation workflow: Dork Generator, Geo Location, Network, Images, Identity, Graph, Cases, AI Agent, API & Proxy, My Pins, Quick Tools and Dashboard. Quick Tools and Dashboard sit at the end, and the Alt+1-12 shortcuts, tooltips and plugin targets follow the new order."},
    {"v":"9.705","date":"2026-12-19","t":"Usability batch: the dork explainer gains an Apply fixes button for linter warnings, the active scanner gets a Traceroute tab (helper /net_traceroute via traceroute/tracepath/tracert), the graph gains Undo/Redo, snapshots with diff and a creation-year filter, Cases adds a Kanban board and task calendar plus explicit case links with a reason, the AI agent gets a Plan first mode, and My Tab supports multiple named workspaces each with its own pinned modules and 1-3 column layout."},
    {"v":"9.704","date":"2026-12-19","t":"Second batch of the remaining ideas: screenshot archive search with best-effort native OCR (OCR text stored per shot), portfolio report across selected or all cases, watchlist browser screenshots with side-by-side diff through the bridge, dork linter with operator warnings and scope tips, ownership chain to graph, bulk sanctions screening of cases and graph, and local RDAP history with change detection."},
    {"v":"9.703","date":"2026-12-19","t":"Browser bridge UI and settings (status, domain allowlist editor, open visible browser), AI agent case tools (query_cases with matched References and add_case_tag), and graph visualization: shortest path and cluster highlighting in both SVG and Cytoscape, clickable clusters, clear highlight, plus PNG and SVG export."},
    {"v":"9.702","date":"2026-12-19","t":"One green colour for every confirmation and input-action button: primary, success, search-CTA, encryption-dialog confirm, desktop-dialog OK and the task/report/import action buttons now share the same green style in light and dark theme."},
    {"v":"9.701","date":"2026-12-19","t":"Graph, case and send-to additions plus the desktop browser bridge: a Graph tools card with entity-type filter, shortest path and connected-component clusters; Related cases scored by shared tags, findings, links and title words; one timeline across all cases with the existing CSV/ICS export; a New case target in the send-to bus; and an optional Playwright browser bridge for the AI agent in the desktop wrapper (browser_fetch with click/type/wait actions, persistent profile, console and failed-request capture, screenshots saved to the screenshot archive, domain allowlist, headful and proxy options)."},
    {"v":"9.700","date":"2026-12-18","t":"English-only codebase and cross-app tools: every translation dictionary and UI fallback is now English, the remaining Danish identifiers and stored data fields were renamed to English (older saved cases and sessions are no longer readable), and five cross-app additions: a send-to bus (To Geo / To Dork plus window.odSendTo), a global target context (odCtx), a Dashboard activity timeline, graph merge-duplicates, and case bulk actions with saved views."},
    {"v":"9.699","date":"2026-12-18","t":"Batch enrichment of graph entities: a Batch enrich button in the Graph toolbar opens a modal to select entities and run key-free lookups with live per-entity results and progress. IPs use ipwho.is geo/ASN and Shodan InternetDB ports, hostnames, tags and vulns; domains use rdap.org plus DNS-over-HTTPS A/MX/TXT; emails check MX, SPF and DMARC; organisations search GLEIF LEI records. Private, documentation, CGNAT and multicast IPs and reserved domains stay local, offline skips network calls, and people/hashes/CVEs stay local. Results can be written to entity notes (replacing previous enrichment lines and promoting types), saved to a case as findings with SHA-256 evidence and custody chain, or copied as a text report."},
    {"v":"9.698","date":"2026-12-18","t":"Paste & Triage and demo onboarding: a new topbar inbox (Ctrl+Shift+V or command palette) extracts and deduplicates domains, IPv4/IPv6, emails, URLs, MD5/SHA-1/SHA-256 hashes, CVEs and BTC/ETH addresses locally, with checkboxes per item/group and actions to add selected indicators to the active case (auto-creating a Triage inbox case), add deduplicated entities to the graph, copy values or clear. The Cases empty state now offers Try a demo case, loading a fictional seeded investigation (case_demo_northwind) with notes, links, findings, SHA-256 text evidence, custody chain, snapshot and timeline entries without overwriting existing cases."},
    {"v":"9.697","date":"2026-12-17","t":"Accessibility and plugin release: dialogs and the command palette gain focus handling, ARIA labels and keyboard fixes, the Plugin API adds local storage, events and a snippet library, the background globe drifts slowly, topbar controls sit on the tab row without covering My Pins, and the preset finder cap and tab overflow are fixed."},
    {"v":"9.696","date":"2026-12-17","t":"New investigation workflows: Playbooks in Case Management provide one-click target-type playlists (email, domain, username, IP, organisation) with persistent runs, per-step open/toggle checklist, progress and automatic case/evidence capture. The Evidence Library stores captured tool results and playbook steps locally with SHA-256 provenance, source URL and timestamp, plus filtering, copy, verify, attach-to-case with the hash preserved, delete, JSON export and an Evidence button on tool output action bars. Connection Graph adds a Graph pivot card and node right-click menu with type-aware lookups, generated dorks sent to the dork generator and one-click expansion with related entities extracted from the node and active case."},
    {"v":"9.695","date":"2026-12-17","t":"Light theme is now the default for the whole app with the Start/Stop Server button moved into the header before the collapse arrow, Basic/Advanced toggle placed beside it and a modern rounded preloader matching the light theme. The local helper server starts automatically on login or via the Hugin launcher, and the server button shows tooltips when the helper server or holehe cannot be found. Plugins gains a Custom code / snippet type with a dropdown to choose the target module, JavaScript and CSS editors, trigger on module open/load/manual, Run now, cleanup on disable/delete and imported snippets starting disabled. The per-tab tool filter is limited to tool-catalogue tabs, the top-left logo is hidden, and workspace cards have slightly rounded 4px corners."}
  ]
};
