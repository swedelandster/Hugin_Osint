        function odCaseRapport(){
            var c = odCaseFind(odLsGet('od-case-active'));
            if (!c) { if (typeof odToast === 'function') odToast(odCaseI18N('case-none', 'Ingen opsætning valgt – opret eller aktivér en opsætning ovenfor.'), 'warn'); return; }
            var L = [];
            L.push('# Hugin-rapport: ' + (c.navn || '-'));
            L.push('');
            L.push('- **' + odCaseI18N('case-target', 'Mål') + ':** ' + (c.maal || '-'));
            L.push('- **Dato:** ' + new Date().toLocaleString());
            L.push('');
            L.push('## ' + odCaseI18N('case-notes', 'Noter'));
            L.push(c.noter ? String(c.noter) : '-');
            L.push('');
            L.push('## ' + odCaseI18N('case-log', 'Hændelseslog') + ' (' + (c.log || []).length + ')');
            (c.log || []).forEach(function(e){ L.push('- [' + new Date(e.ts || Date.now()).toLocaleString() + '] **' + (e.kilde || '') + '** ' + (e.tekst || '') + ((e.detalje) ? ' – ' + e.detalje : '')); });
            if (!(c.log || []).length) L.push('- ' + odCaseI18N('case-log-empty', 'Ingen hændelser logget endnu.'));
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(new Blob([L.join('\n')], { type: 'text/markdown' }));
            dl.download = 'hugin-rapport-' + String(c.navn || 'opsaetning').replace(/[^\wæøåÆØÅ-]+/g, '-') + '-' + new Date().toISOString().slice(0, 10) + '.md';
            document.body.appendChild(dl); dl.click(); dl.remove();
            if (typeof odToast === 'function') odToast(odCaseI18N('case-report-done', 'Rapport downloadet (Markdown)'), 'ok');
        }
        window.odCaseRapport = odCaseRapport;
        /* ===== v9.175: fuld backup & gendan af ALLE localStorage-data ===== */
        function odFullBackup(){
            var data = {};
            try { for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); data[k] = localStorage.getItem(k); } } catch(e){}
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'hugin', ver: '9.175', ts: new Date().toISOString(), data: data }, null, 2)], { type: 'application/json' }));
            dl.download = 'hugin-fuld-backup-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(dl); dl.click(); dl.remove();
            if (typeof odToast === 'function') odToast(odUserDict('bak-full-ok') || 'Fuld backup downloadet (alle data i én JSON-fil)', 'ok');
        }
        function odFullRestore(inp){
            var f = inp && inp.files && inp.files[0];
            if (!f) return;
            var fr = new FileReader();
            fr.onload = function(){
                try {
                    var j = JSON.parse(String(fr.result || ''));
                    if (!j || j.app !== 'hugin' || !j.data) throw new Error('bad');
                    Object.keys(j.data).forEach(function(k){ try { localStorage.setItem(k, j.data[k]); } catch(eE){} });
                    if (typeof odToast === 'function') odToast(odUserDict('bak-restore-ok') || 'Alt er gendat – appen genindlæses…', 'ok');
                    setTimeout(function(){ location.reload(); }, 1400);
                } catch(e){ if (typeof odToast === 'function') odToast(odUserDict('bak-restore-err') || 'Ikke en gyldig Hugin-backup-fil', 'err'); }
                try { inp.value = ''; } catch(eC){}
            };
            fr.readAsText(f);
        }
        window.odFullBackup = odFullBackup; window.odFullRestore = odFullRestore;
        /* ===== v9.175: Global soegning i Dashboard ===== */
        /* v9.354: klik-handleren blev foer bygget som en inline JS-streng med JSON.stringify,
           hvilket sprængte det dobbelt-quotede onclick-attribut og gjorde ALLE soegeresultater
           doede. Nu bruges data-attribut + delegeret listener. */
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
            if (!q) { out.innerHTML = '<p style="font-size:12.5px;color:var(--text-muted);">' + esc(T('gs-hint', 'Søger i alle opsætninger, sessioner, dork-historik og netværks-historik.')) + '</p>'; return; }
            var hits = [];
            try { odCases().forEach(function(c){
                var hay = [c.navn, c.maal, c.noter, (c.log || []).map(function(e){ return (e.kilde || '') + ' ' + (e.tekst || '') + ' ' + (e.detalje || ''); }).join(' ')].join(' ').toLowerCase();
                if (hay.indexOf(q) !== -1) hits.push(odGsRow(T('gs-cases', 'Opsætning'), (c.navn || '?') + ((c.maal) ? ' – ' + c.maal : ''), (c.maal || ''), function(){ odCaseAktiver(c.id || ''); }));
            }); } catch(e){}
            try { (JSON.parse(odLsGet('dork_engine_history') || '[]') || []).forEach(function(h){
                if (String(h).toLowerCase().indexOf(q) !== -1) hits.push(odGsRow(T('gs-hist', 'Dork-historik'), String(h), '', function(){ odGsUseDork(String(h)); }));
            }); } catch(e){}
            try { (JSON.parse(odLsGet('od-net-history') || '[]') || []).forEach(function(nn){
                if (String(nn).toLowerCase().indexOf(q) !== -1) hits.push(odGsRow(T('gs-net', 'Netværk'), String(nn), '', function(){ odGsUseNet(String(nn)); }));
            }); } catch(e){}
            if (!hits.length) { out.innerHTML = '<p style="font-size:12.5px;color:var(--text-muted);">' + esc(T('gs-nores', 'Ingen treffere – prøv et andet ord.')) + '</p>'; return; }
            out.innerHTML = hits.join('');
        }
        function odGsUseDork(d){ var o = document.getElementById('dork-output'); if (o) { o.textContent = d; o.setAttribute('data-active', 'true'); o.hidden = false; try { o.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){} } if (typeof skiftFane === 'function') { try { skiftFane('generator-tab', document.querySelector('#tab-list li')); } catch(e){} } if (typeof odToast === 'function') odToast(odCaseI18N('fav-applied', 'Dork lagt i søgefeltet'), 'ok'); }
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
        /* v9.363: nye OSINT-presets – oversættelser for alle sprog */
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
        /* v9.364: anden batch OSINT-presets – oversættelser */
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
            "opt-prop-boligsiden": "Boligsiden listings",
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
        /* v9.477: Diagnostics-oversættelser */
        var OD_DIAG_I18N = {"tab-diag":"Diagnostics","diag-title":"System diagnostics","diag-sub":"Runs automatic checks of presets, translations, counters, dependencies, tooltips and runtime errors. Everything runs locally.","diag-run":"Run diagnostics","diag-copy":"Copy report","diag-copied":"Report copied","diag-empty":"No report yet – run the diagnostics.","diag-report":"HUGIN DIAGNOSTICS","diag-time":"Run","diag-status-ok":"OK","diag-status-warn":"WARNING","diag-status-fail":"FAIL","diag-sec-presets":"Presets","diag-sec-i18n":"Translations","diag-sec-dom":"Counters & DOM","diag-sec-deps":"Dependencies & offline","diag-sec-runtime":"Runtime errors","diag-sec-tooltip":"Tooltip contrast","diag-check-handlers":"Preset options ↔ switch handlers","diag-check-dupes":"Duplicate presets","diag-check-i18n-presets":"Preset translations","diag-check-i18n-ui":"UI translations","diag-check-counts":"Badge and DOM counters","diag-check-ext":"No external load resources","diag-check-libs":"Inlined JS libraries","diag-check-fonts":"Inlined fonts","diag-check-errors":"JavaScript errors","diag-check-tooltip":"Top-bar tooltips","diag-check-core":"Core functions","diag-check-storage":"localStorage","diag-ok":"Everything looks good.","diag-missing":"Missing: ","diag-extra":"Handler without option: ","diag-dupes":"Duplicates: ","diag-partial":"Missing in some languages (falls back): ","diag-bad":"Mismatch: ","diag-too-many":"… and {n} more","diag-ext-bad":"External load resources: ","diag-libs-bad":"Missing: ","diag-tooltip-bad":"Old tooltip background found: ","diag-core-bad":"Missing: ","diag-errors-bad":"Recorded errors: ","diag-dict-fail":"Could not read the translations object.","diag-badge-split":"od-preset-count: split spans missing","diag-legacy-selftest":"Run setup self-test"};
        Object.keys(OD_DIAG_I18N).forEach(function(k){
          if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en,k) && typeof OD_DIAG_I18N[k] === 'string') translations.en[k] = OD_DIAG_I18N[k];
        });
        var OD_VAULT_I18N = {"vault-off":"Vault: off","vault-locked":"Vault: locked","vault-open":"Vault: open","vault-pw":"Choose a vault password (min. 8 characters):","vault-pw2":"Repeat the password:","vault-unlock-pw":"Vault password:","vault-short":"The password must be at least 8 characters","vault-mismatch":"The passwords do not match","vault-wrong":"Wrong password","vault-enabled":"Encrypted vault enabled","vault-unlocked":"Vault unlocked","vault-locked-msg":"Vault locked","vault-disabled":"Vault disabled","vault-disable-confirm":"Disable the encrypted vault? The keys will be removed from this browser.","vault-empty":"No vault found","vault-active":"Encrypted vault active","vault-auto-lock":"Auto-lock","vault-disable":"Disable","vault-storage-fail":"Could not save the vault (storage?)","vault-enable-warn":"WARNING: The password CANNOT be recovered. If you forget it, your API keys and signing key are lost forever. Take a backup right after enabling the vault. Continue?","vault-backup-offer":"Take an encrypted backup of the vault now? It can be restored on another machine with the same password.","vault-backup":"Backup","vault-restore":"Restore backup","vault-backup-saved":"Encrypted backup saved – store it safely","vault-backup-overwrite":"A vault already exists in this browser. Replace it with the backup?","vault-backup-restored":"Backup restored – the vault is open","vault-backup-badfile":"The file is not a Hugin vault backup"};
        Object.keys(OD_VAULT_I18N).forEach(function(k){
          if (translations.en && !Object.prototype.hasOwnProperty.call(translations.en,k) && typeof OD_VAULT_I18N[k] === 'string') translations.en[k] = OD_VAULT_I18N[k];
        });
        /* v9.290: ens rettelser af generiske labels – produktnavne og filformater bevares */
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
        "opt-ha":"Home Assistant / Smart Home Hubs"
        };
        window.OD_LABEL_FIX = OD_LABEL_FIX;
          Object.keys(OD_LABEL_FIX).forEach(function(k){
            ['da','en','de','es','zh','ru'].forEach(function(l){
              if (translations[l] && OD_LABEL_FIX[k][l]) translations[l][k] = OD_LABEL_FIX[k][l];
            });
          });

        })();

        /* ===== CHANGELOG (v8.18) ===== */
        const OD_CHANGELOG = { "en": [
    {"v":"9.623","date":"2026-12-10","t":"Three deferred features: (1) Screenshot archive in Images & Metadata – a local IndexedDB evidence gallery with SHA-256, source URL/note, attach-to-case and manifest export; (2) Watchlist visual diff – View diff shows a colour-coded line diff for text and a side-by-side for image URLs; (3) geo: deep-links – geo:lat,lon links and #geo= hashes open the Geo map with a marker, plus an Open geo: link field."},
    {"v":"9.622","date":"2026-12-10","t":"Tooltips: every control now uses the app’s own tooltip style. A global normalizer converts native title attributes (including ones set dynamically by the i18n engine) into has-tip + data-tip, so no browser system tooltips remain; converted controls also gain an aria-label. Remaining Danish static tooltips were translated to English."},
    {"v":"9.621","date":"2026-12-10","t":"Fix: block headings now show exactly one icon. The block-icon routine stripped only a direct SVG, so titles that began with a decorative symbol (Auto-extract, Add entity, Connect entities, Batch analysis of images, and the Case Timeline / Merge cases / Tasks report & import blocks) showed a second icon. The redundant leading symbol or odicon is now removed whenever the block icon is present, including after the module re-renders its title."},
    {"v":"9.620","date":"2026-12-09","t":"AI Agent: new Prefer key-free sources option for web_search, saved with the agent settings. Engines: 31 more sources (223 total) – Yep, Stract, RightDAO, Presearch, Copilot, Serper/Exa/Tavily, HUDOC, CanLII, AustLII, WorldLII, SauceNAO, Lenso, BASE, CORE, Dimensions, OpenAIRE, DOAJ, PubPeer, Crossref, GeoNames, OpenStreetMap, PeeringDB, RIPE Atlas, Submarine Cable Map, OpenInfraMap, HDX, ReliefWeb, GDACS and EMSC – each with an English tooltip."},
    {"v":"9.619","date":"2026-12-09","t":"Maintenance: the preset health check now captures each preset's generated dork and can probe keyless sources through Google (--probe); visual regression now covers 14 views (added Geo, Network, Images, Identity, API and My Tab)."},
    {"v":"9.618","date":"2026-12-09","t":"Search-and-truth tools: preset results now show a coloured source-type dot (Court, Government, Academic, Media, Leak, Archive…), and a new Claim check panel runs one claim against an official and an independent source set side by side. It shows search entry points, not a verdict."},
    {"v":"9.617","date":"2026-12-09","t":"Presets: 36 additional sources for independent, multi-perspective checking (1107 total) – primary records (Nuremberg IMT/NMT/LoC, USHMM, Wiener Library, Bundesarchiv) alongside official and independent voices on contested topics: Russian and Ukrainian government sources, Meduza and Novaya Gazeta Europe; Israeli government, WAFA, B'Tselem, Yesh Din, UN OCHA and PCHR; Chinese government and Global Times alongside China Digital Times, RFA and HRIC; US White House, Congress and Supreme Court alongside ACLU, Brennan Center, Cato and Marshall Foundation; Indian government alongside Article 14, Alt News and The Wire; Bianet and Stockholm Center for Freedom for Turkey."},
    {"v":"9.616","date":"2026-12-09","t":"Presets: 15 more whistleblowing/journalism sources (1071 total) – Google Fact Check Explorer, PolitiFact, Full Fact, Snopes, FactCheck.org, AFP Fact Check, MediaWise, ICIJ Offshore Leaks, OpenSecrets, LittleSis, ProPublica Nonprofit Explorer, AidData, Follow the Money, Investigative Dashboard and Aleph (OCCRP)."},
    {"v":"9.615","date":"2026-12-09","t":"Presets: 7 more sources (1056 total) – Facebook Marketplace, Reddit comments, LinkedIn posts, Instagram tags, Hashes.org, CrackStation and a Serper Google-SERP recon entry."},
    {"v":"9.614","date":"2026-12-09","t":"Engines: 10 new sources (192 total) – FOAM, LeakDirectory, Facebook posts, Instagram tags, LinkedIn posts, BASE, Crossref, Semantic Scholar, GeoNames and Nominatim – each with a URL builder and English tooltip. A cross-platform Electron build workflow was added; Windows/macOS builds run on their own runners with optional code-signing secrets."},
    {"v":"9.613","date":"2026-12-09","t":"Geo Location live layers: EONET wildfire and weather events are no longer filtered by the 24-hour earthquake window, so Wildfires now shows its events instead of appearing to show the CCTV layer. The time window still applies to earthquakes."},
    {"v":"9.612","date":"2026-12-09","t":"Notepad: the panel no longer reopens after a reload – its open/minimised state is per session, while notes and text are still saved. Quick Tools: the Watchlist heading shows a single icon."},
    {"v":"9.611","date":"2026-12-09","content":"","t":"Tab tooltips now show the real Alt shortcuts (Alt+1–12 in tab order) and the AI Agent tab got its missing shortcut tooltip."},
    {"v":"9.610","date":"2026-12-09","t":"Accessibility: improved contrast on the sandbox status, dork health indicator and engine counter badges – axe WCAG A/AA is clean again."},
    {"v":"9.609","date":"2026-12-09","t":"UI consistency: Quick Tools cards now use the same collapsible card pattern as the rest of the app, and card open/closed state is remembered per tab with the first card open by default – a tab no longer starts as a row of empty bars."},
    {"v":"9.607","date":"2026-12-09","t":"Search button in the top bar now uses the app's own tooltip like the other top-bar controls, instead of the native browser title."},
    {"v":"9.606","date":"2026-12-09","t":"Finishing touches: API search results are de-duplicated across providers, and the local EXIF tool accepts a batch of files and merges their metadata."},
    {"v":"9.605","date":"2026-12-09","t":"Geo Location: a local Coordinate lab with coordinate conversion (decimal, DMS, UTM, MGRS, Geohash, Geo URI), bearing triangulation of two points, and KML/GPX waypoint import and export. Everything runs in the browser without API keys."},
    {"v":"9.604","date":"2026-12-09","t":"Presets: 17 more serious sources (1049 total) – UNGM, WHO ICTRP, EU Clinical Trials, DPMA, J-PlatPat, CIPO, UK IPO, ASIC, NZ Companies Office, CIPC, MCA India, ACRA, Japan tax-corporate numbers, IRS 990/ProPublica nonprofits, ECHA, Global Forest Watch and Copernicus EMS."},
    {"v":"9.603","date":"2026-12-09","t":"Presets: 17 more court/legal sources (1032 total) – Nigeria, Ghana, Uganda, Hong Kong, Singapore, Brazil, Mexico, Pakistan, Poland, Ireland, Japan, South Korea, Malaysia, Philippines, Indonesia, Türkiye and Israel. Search engines were already fully covered (Mojeek, Qwant, Marginalia, Kagi, You.com, SearXNG, Startpage, Ecosia), so no duplicates were added."},
    {"v":"9.602","date":"2026-12-09","t":"Desktop: the Electron shell now auto-updates through electron-updater against GitHub Releases (quiet check at start, asks before download, installs on restart), alongside the existing lightweight Hugin.html updater. The publish feed points at swedelandster/Hugin_Osint; code signing remains a build-machine setting."},
    {"v":"9.601","date":"2026-12-09","t":"Check in cases is now available directly from tool output rows, the API result box and the selected graph entity, and the panel stays open when opened from those buttons."},
    {"v":"9.600","date":"2026-12-09","t":"Interface density: a compact/comfortable toggle is available in the Ctrl+K palette. Compact mode tightens cards, grids, banners, tabs and form spacing, and the choice is remembered."},
    {"v":"9.599","date":"2026-12-09","t":"Accessibility: the custom dropdowns support keyboard navigation (Arrow keys move, Enter selects or expands a group, Escape closes) and expose aria-haspopup/aria-expanded/aria-controls. The active-case select got an accessible name; axe now reports zero WCAG A/AA violations on every tab."},
    {"v":"9.598","date":"2026-12-08","t":"Case management: new cases can be created from templates (Investigation, Data breach, Due diligence, Person of interest) that prefill title, priority, tags and a starter note. Cases can carry a folder and tags, with a compact tag filter above the list."},
    {"v":"9.597","date":"2026-12-08","t":"Case management: the timeline can be exported as CSV or ICS (calendar), and Find duplicates scans findings, notes and links across all cases and lists shared values with links to each case. Both are read-only."},
    {"v":"9.596","date":"2026-12-08","t":"Engine cleanup: the old BinaryEdge entry (shut down 31 March 2025) is now correctly named bgphe – it already opened BGP.he.net, and the internal id, tooltip, dashboard label and IP recon list now match. No dead BinaryEdge lookup remains."},
    {"v":"9.595","date":"2026-12-08","t":"Preset finder: type tags (Courts, Satellite & maps, Leaks, Social, Research, Archives, Companies, Vulnerabilities, Transport, Health) filter the list and can be combined. Language remnants fixed: Geo Location now says Corroborate and Copy in English, and the tool action rows use English labels."},
    {"v":"9.594","date":"2026-12-08","t":"API & Proxy: Serper, You.com and Kagi added as optional search keys beside Brave/Tavily/Exa (AI agent web_search and live API search). Every API key field is now colour-coded by category with an English tag (Search, Recon, AI model, Identity & leaks, Code hosting, Monitoring, Proxy), using the same palette as presets. The engine counter also counts API search sources regardless of whether a key is configured."},
    {"v":"9.593","date":"2026-12-08","t":"Case management: Compare cases opens a read-only diff of two cases (findings, notes, links, custody and snapshots) with added/removed/shared counts, and Print report opens the existing case report in a clean print window."},
    {"v":"9.592","date":"2026-12-08","t":"Case management: the case list header wraps instead of covering the search field, the Priority dropdown shows the same priority colours as the case cards (green normal, red high, pulsing red urgent), and the footer credit line was removed."},
    {"v":"9.591","date":"2026-12-08","t":"Case management: case cards are colour-coded by priority – low is neutral, normal green, high red and critical/urgent pulsing red (animation disabled with reduced motion)."},
    {"v":"9.590","date":"2026-12-08","t":"Case management: undo and redo for case changes, with ↶/↷ buttons in the case list and Ctrl+Z / Ctrl+Shift+Z shortcuts. Up to 50 steps are kept in memory; stored case data is unchanged."},
    {"v":"9.589","date":"2026-12-08","t":"Presets: 12 recipes inspired by Dork Engine (1015 total) – log files, backdoor/shell indicators, open-redirect parameters, Apache Struts, API endpoint patterns, subdomain and sub-subdomain patterns, plain text files, bug bounty, responsible disclosure, VRP and Bugcrowd."},
    {"v":"9.588","date":"2026-12-08","t":"Check in cases: new panel in the Dork Generator that cross-checks the current dork/text against all cases. Cases are listed as a dropdown where each can be included or excluded, with All / None / Invert; matches show the case and the terms found, and clicking a result opens the case. Read-only – no case data is changed."},
    {"v":"9.587","date":"2026-12-08","t":"Presets: 90 more serious OSINT sources (1003 total) – courts (HUDOC, ICC, WorldLII, Justia, Cornell LII, Find Case Law, Kenya Law, NZLII, Indian Kanoon), conflict verification (Airwars, GeoConfirmed, CIT, Oryx, Warspotting, GTD, DeepState), satellite/disaster (NASA Worldview, USGS EarthExplorer, HDX, ReliefWeb, GDACS, UNOSAT, EMSC, Smithsonian GVP), internet measurement (OONI, IODA, Cloudflare Radar, NetBlocks, RIPE Stat, CellMapper, OpenCellID, AntennaSearch), archives and memory institutions (HathiTrust, LoC, US/UK National Archives, Papers Past, ANNO, Old Bailey, Danish National Archives, Statstidende, Elephind, Yad Vashem, Arolsen, USC Shoah, EHRI), research integrity (PubPeer, DOAJ, SciELO, Redalyc, Persée, Cairn, OpenAIRE, OpenCitations), FOIA/document archives (MuckRock, DocumentCloud, National Security Archive, C4ADS, Conflict Armament Research), maritime/aviation (Tokyo MoU, ITU MARS, Aviation Herald, Airfleets, UN/LOCODE), health regulators (openFDA, RxNav, MHRA, Health Canada), maps (Panoramax, MapWarper, Old Maps Online, David Rumsey, OpenAerialMap, What3Words), image verification (SauceNAO, Lenso.ai, WeVerify, Forensically, Metadata2Go), crypto (WalletExplorer, Arkham) and land registries (HM Land Registry, Tinglysning). All labels are English."},
    {"v":"9.586","date":"2026-12-08","t":"Preset finder: Delete Recently Used now uses the app's normal red button style instead of a badge/chip."},
    {"v":"9.585","date":"2026-12-08","t":"Presets: 32 new OSINT sources (913 total) – courts outside the US/UK/EU (CanLII, AustLII, eCourts India, SAFLII), conflict monitoring (ACLED, UCDP, Liveuamap, ISW), satellite/environment (Copernicus, Sentinel Hub, NASA FIRMS), infrastructure (PeeringDB, RIPE Atlas, Submarine Cable Map, OpenInfraMap), archives (Trove, Europeana, Delpher, DPLA), whistleblowing (DDoS, Cryptome, WikiLeaks, Freedom House, RSF, GIJN), patents (Espacenet, WIPO, Lens.org), research (CORE, Dimensions), phone fraud (Fraud Record) and GeoNames."},
    {"v":"9.584","date":"2026-12-08","t":"Search button added between lock and about in the top bar – it opens the same command palette as Ctrl+K, so the shortcut is now discoverable."},
    {"v":"9.583","date":"2026-12-08","t":"Pin tooltip no longer covers the underlying description: the tooltip now opens above the pin button, left-aligned with it, instead of dropping down over the card text."},
    {"v":"9.582","date":"2026-12-08","t":"Consistent, tighter spacing across the app: cards, grids and section banners now share one 14 px rhythm instead of mixed 20/22 px and double margins. Also removed the duplicate check-mark icon in the Manual artefact checklist heading so the title is not pushed."},
    {"v":"9.581","date":"2026-12-08","t":"Fixed empty tool-group blocks: after the English-only pass some titles and descriptions rendered blank because plain English strings were looked up as language dictionaries. The lookup now handles both forms, restoring the Domain checks, Image verification, Identity and Geolocation cards."},
    {"v":"9.580","date":"2026-12-08","t":"Recently used presets: chips now use their category colour, and a red Delete Recently Used button clears the list so the field no longer grows forever."},
    {"v":"9.579","date":"2026-12-08","t":"Top menu icons restored: all twelve tabs show exactly one icon again – ten from the CSS skin and inline SVG icons for Relationship Graph and Case Management. Language updates now overwrite only tab text, never the icons."},
    {"v":"9.578","date":"2026-12-08","t":"Preset finder: a compact NEW filter shows only recently added presets, and Ctrl/Cmd-click lets you pick several presets at once – a small apply row appears only when something is selected, so the normal one-click flow is unchanged."},
    {"v":"9.577","date":"2026-12-08","t":"Presets: 9 new entries (881 total) – IMO ship number, port state control (Paris MoU), FAA aircraft registry, Aviation Safety Network, BAILII, RECAP/CourtListener, Retraction Watch, Chronicling America and Gallica."},
    {"v":"9.576","date":"2026-12-08","t":"English-only cleanup: the preset ticker uses the English preset names, custom dropdown labels refresh after translation, and the document language is always en regardless of the system language."},
    {"v":"9.575","date":"2026-12-08","t":"Preset ticker now labels recently added presets with “NEW” instead of the Danish “NY”."},
    {"v":"9.574","date":"2026-12-08","t":"Basic/Advanced chip moved below the logo instead of overlapping it, and its frame is now left-aligned with the Dork Generator tab frame."},
    {"v":"9.573","date":"2026-12-08","t":"Basic/Advanced chip repositioned: it now sits just under the H in the Hugin wordmark instead of over the middle of the logo."},
    {"v":"9.572","date":"2026-12-08","t":"Removed the language flag and its picker UI (English-only app). Fixed a topbar regression that hid the case/snapshot/notepad/lock/help icons and the Basic/Advanced toggle after the flag removal – the brand row is correctly closed again, so those controls sit right-aligned while Basic/Advanced stays as an overlay chip on the logo."},
    {"v":"9.571","date":"2026-12-07","t":"English only: all other languages removed (UI, tooltips, docs and changelog). Saves ~1.3 MB in the single file; the language picker now offers English only and stored language preferences are pinned to en."},
    {"v":"9.570","date":"2026-12-07","t":"Preset ticker smoothed and colour-coded: now scrolls seamlessly with no jump at the loop point, each new preset shows in its category colour (same colours as the preset list), and the width follows the view – full width in Basic, narrower field in Advanced."},
    {"v":"9.569","date":"2026-12-07","t":"Preset ticker made calmer and wider: now scrolls over 60 seconds instead of 26 and widened to 340px, so more new presets are visible at once."},
    {"v":"9.568","date":"2026-12-07","t":"Preset ticker: a small scrolling list just left of the category/count badge in ‘Presets by Category’ shows recently added presets (data.gouv.fr, Common Crawl, Curia, Europe PMC, NVD, etc.). ‘Reset all presets’ turns red while a preset/filter is active."},
    {"v":"9.567","date":"2026-12-07","t":"Presets: 23 serious international presets added (849 → 872) – data.gouv.fr, Common Crawl/Wayback CDX, Wikidata/DBpedia, Curia, Europe PMC, NVD/CISA KEV/GitHub Advisory, OFAC/EU sanctions and Crossref/OpenAlex."},
    {"v":"9.566","date":"2026-12-07","t":"Logo even larger (96px): the Basic/Advanced button moved to an overlay chip in the logo's bottom-right corner, so the logo uses the full height."},
    {"v":"9.565","date":"2026-12-07","t":"Logo enlarged: the raven logo now renders at 72px tall (was 44px), making it clearly visible in the top bar. The Basic/Advanced button stays below the logo."},
    {"v":"9.564","date":"2026-12-07","t":"Logo: new raven logo (cyber HUD, blue/silver) replaces the old built-in globe logo in the top bar; the image is embedded as a data URI and shown at the same height as before."},
    {"v":"9.563","date":"2026-12-07","t":"‘Reset all presets’ now also clears the dork fields presets filled (filetype/inurl/intitle etc.) in additive combinations – manually typed keywords and domain are kept, so ‘Reset all’ is no longer needed to start over with presets."},
    {"v":"9.562","date":"2026-12-07","t":"Quick Tools: ‘Local tools’ merged into ‘OSINT lookups’ as a single entry – theHarvester/exiftool/Wayback/Batch now sit alongside the IP, CVE, CT, ASN and LEI lookups. Nothing removed; documentation updated."},
    {"v":"9.561","date":"2026-12-07","t":"All-in-one batch: Leaflet is now bundled (no CDN), Content-Security-Policy in app + service worker, Chart.js loads only when Dashboard opens, new dataset search with dork operators over imported files (local IndexedDB), mobile baselines and a desktop-update test."},
    {"v":"9.560","date":"2026-12-07","t":"API search engines: Tavily and Exa added as real API sources (key fields under API & Proxy + provider in live search), plus a new AI-agent web_search tool that uses Brave/Tavily/Exa with your own keys and skips keyless sources."},
    {"v":"9.559","date":"2026-12-07","t":"Presets: 56 new presets added to the smallest categories (793 → 849) – including more .gov sources (Census, USAspending, HealthData), more countries in plates/tenders and more login/IoT surfaces."},
    {"v":"9.558","date":"2026-12-07","t":"About modal: the modal content panel now stacks above the page footer, so the transparent footer no longer shows through at the bottom of Documentation."},
    {"v":"9.557","date":"2026-12-07","t":"About modal: removed duplicate inner titles in Updates, System diagnostics, Documentation and Changelog – content now opens directly under the heading without an extra click."},
    {"v":"9.556","date":"2026-12-07","t":"About modal: System diagnostics now opens automatically with About and runs immediately – one click instead of two."},
    {"v":"9.555","date":"2026-12-07","t":"Desktop update: the Electron app (bundled Hugin.html) now checks GitHub itself at startup (and via Help → Check for updates). If a newer version exists, the existing ‘New version available’ badge and a confirmation dialog appear; only after ‘Update now’ is the file downloaded and atomically replaced, then the app reloads. The web/PWA edition is unaffected."},
    {"v":"9.554","date":"2026-12-07","t":"New Basic/Advanced view under the logo: Basic shows only the core flow (Dork Generator + Case Management) and closes open sections when switching, while Advanced shows all tools. The control clearly marks the active state, remembers the choice and follows the language. Presets now has ‘Reset all presets’, which turns red when a preset/filter is active."},
    {"v":"9.553","date":"2026-12-06","t":"Removed the small 'Anonymity before searching' bar in the dork generator (the full anonymity section at the bottom of the tab is kept). The previous attempt was overwritten by a sync – the change is now verified in the built file."},
    {"v":"9.552","date":"2026-12-06","t":"Removed the small 'Anonymity before searching' bar in the dork generator; the full anonymity section at the bottom of the page is kept."}
  ]
};
