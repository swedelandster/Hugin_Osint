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
    {"v":"9.624","date":"2026-12-10","t":"New key-free OSINT tools: email header analysis (SPF/DKIM/DMARC), DNS-over-HTTPS resolver comparison, GLEIF ownership chains, favicon MMH3/SHA-256, PDF metadata, perceptual image hashes, drag-to-redact export and native-browser OCR. Presets grew to 1177 across 46 categories, six curated quick packs were added, the docs were refreshed and the mobile tab bar no longer collides with the fold-all button."},
    {"v":"9.623","date":"2026-12-10","t":"Three deferred features: (1) Screenshot archive in Images & Metadata – a local IndexedDB evidence gallery with SHA-256, source URL/note, attach-to-case and manifest export; (2) Watchlist visual diff – View diff shows a colour-coded line diff for text and a side-by-side for image URLs; (3) geo: deep-links – geo:lat,lon links and #geo= hashes open the Geo map with a marker, plus an Open geo: link field."},
    {"v":"9.622","date":"2026-12-10","t":"Tooltips: every control now uses the app’s own tooltip style. A global normalizer converts native title attributes (including ones set dynamically by the i18n engine) into has-tip + data-tip, so no browser system tooltips remain; converted controls also gain an aria-label. Remaining Danish static tooltips were translated to English."}
  ]
};
        const OD_CL_DETAIL = {};
        function odClCol(str){
            /* v8.45: [c:#hex]tekst[/c] -> farvet prik + farvet tekst (advarsels-skalaens farver) */
            return String(str).replace(/\[c:(#[0-9a-fA-F]{6})\]([\s\S]*?)\[\/c\]/g, function(_, hex, txt){
                return '<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle;"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + hex + ';"></i><b style="color:' + hex + ';">' + txt + '</b></span>';
            });
        }
        function odRenderChangelog(){
            var sel = document.getElementById('languageSelect');
            var lang = (sel && OD_CHANGELOG[sel.value]) ? sel.value : 'da';
            var list = OD_CHANGELOG[lang] || OD_CHANGELOG.en;
            var dict = (sel && translations[sel.value]) || translations.en || {};
            var box = document.getElementById('od-changelog');
            if (!box) return;
            var vnum = function (v) { var m = /v?(\d+)\.(\d+)/.exec(String(v || '')); return m ? (parseInt(m[1], 10) * 100 + parseInt(m[2], 10)) : 0; }; /* v9.206: 'v'-præfiks er nu valgfrit - både '9.205' og 'v9.164' tolkes korrekt */
            /* v9.218: preview i changelog-listen - foerste 10 ord + '…mere'; den fulde tekst staar i detaljen (Klik for detaljer) */
            var odClCut = function (t) {
                var tt = String(t || '').trim().replace(/\s+/g, ' ');
                var w = tt.split(' ');
                if (w.length <= 10) return odClCol(tt);
                return odClCol(w.slice(0, 10).join(' ').replace(/[,.;:…]\s*$/, '')) + ' <span style="font-style:normal;">…' + (dict['chlog-more'] || 'mere') + '</span>';
            };
            var item = function (e) {
                var det = (typeof OD_CL_DETAIL !== 'undefined' && OD_CL_DETAIL[e.v]) || {};
                var bullets = det[lang] || det.en || det.en || [];
                var bl = bullets.length ? '<ul style="margin:6px 0 0 0;padding-left:18px;font-size:12.5px;color:var(--text-muted);">' + bullets.map(function (b) { return '<li style="margin:2px 0;">' + odClCol(b) + '</li>'; }).join('') + '</ul>' : '';
                return '<div class="od-cl-item" style="padding:10px 0 10px 14px;border-bottom:1px solid rgba(148,163,184,.18);border-left:3px solid #4ade80;">'
                    + '<b style="color:#4ade80;">' + e.v + '</b> <span style="color:var(--text-muted);font-size:11px;">' + odClCut(e.t) + '</span>'
                    + '<span class="od-cl-arrow" title="Click for details" style="float:right;color:var(--text-muted);font-size:14px;padding:1px 10px;margin:-2px -10px;cursor:pointer;user-select:none;">&#9656;</span>'
                    + '<div class="od-cl-detail" style="display:none;"><div style="font-size:13px;margin-top:2px;">' + odClCol(e.t) + '</div>' + bl + '</div></div>';
            };
            /* v9.107: listen viser udelukkende de 10 nyeste opdateringer; aeldre versioner samles i arkivet */
            var sorted = list.slice().sort(function (a, b) { return vnum(b.v) - vnum(a.v); });
            var recent = sorted.slice(0, 10), arch = sorted.slice(10);
            var html = recent.map(item).join('');
            if (arch.length) {
                html += '<div class="od-cl-archhead" id="od-cl-archhead" style="padding:10px 0 8px 14px;cursor:pointer;color:var(--text-muted);font-size:12.5px;border-bottom:1px solid rgba(148,163,184,.18);" role="button" tabindex="0">&#9656; ' + (dict['chlog-archive'] || 'Arkiv') + ' (' + arch.length + ')</div>'
                    + '<div id="od-cl-archbox" style="display:none;">' + arch.map(item).join('') + '</div>';
            }
            box.innerHTML = html;
            box.querySelectorAll('.od-cl-arrow').forEach(function (arw) {
                arw.onclick = function (ev) {
                    if (ev) ev.stopPropagation();
                    var it = arw.closest('.od-cl-item');
                    if (!it) return;
                    var d = it.querySelector('.od-cl-detail');
                    var vis = d.style.display === 'none' || !d.style.display;
                    d.style.display = vis ? 'block' : 'none';
                    arw.innerHTML = vis ? '&#9662;' : '&#9656;';
                };
            });
            var head = document.getElementById('od-cl-archhead');
            if (head) {
                var flip = function () {
                    var b = document.getElementById('od-cl-archbox');
                    var vis = b.style.display === 'none' || !b.style.display;
                    b.style.display = vis ? 'block' : 'none';
                    head.innerHTML = (vis ? '&#9662; ' : '&#9656; ') + (dict['chlog-archive'] || 'Arkiv') + ' (' + arch.length + ')';
                };
                head.onclick = flip;
                head.onkeydown = function (ev) { if (ev && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); flip(); } };
            }
        }
        /* ===== v9.19: sprog-auto-detektion ved opstart =====
           1) Browser-/OS-sprog matchet mod de 6 understoettede sprog (da/en/de/es/zh/ru) -> bruges med det samme
           2) Ingen af de 6 i browseren -> landekode via ipwho.is som sekundaert signal (lande med et af de 6 sprog)
           3) Ingen match / fejl / offline -> engelsk (sidste default). Manuelt valg vinder altid. */
        var OD_LANG_CC = { DK: 'da', DE: 'de', AT: 'de', CH: 'de', LI: 'de', ES: 'es', MX: 'es', AR: 'es', CL: 'es', CO: 'es', PE: 'es', RU: 'ru', BY: 'ru', KZ: 'ru', CN: 'zh', TW: 'zh', HK: 'zh', SG: 'zh' };
