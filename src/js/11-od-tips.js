
/* ===== OD TIPS (v8.86): forslag-linje under Dork-feltet ===== */
(function(){
  const OD_TIPS_I18N = {
    "label":{"da":"Tips:","en":"Tips:","de":"Tipps:","es":"Consejos:","zh":"提示：","ru":"Советы:"},
    "hide":{"da":"Skjul tips – klik på for at vise igen","en":"Hide tips – click to show again","de":"Tipps ausblenden – klicken zum Einblenden","es":"Ocultar consejos: pulsa para mostrarlos de nuevo","zh":"隐藏提示——点击 重新显示","ru":"Скрыть советы — нажмите, чтобы показать снова"},
    "show":{"da":"Vis tips","en":"Show tips","de":"Tipps zeigen","es":"Mostrar consejos","zh":"显示提示","ru":"Показать советы"}
  };
  window.OD_TIPS_I18N = OD_TIPS_I18N;
  const FAMILY = {
    mp3:['wav','flac','m4a','ogg','wma','aac','opus','aiff','alac','amr','ape','mid'],
    wav:['mp3','flac','ogg','m4a','aac','opus','aiff','alac'],
    flac:['wav','mp3','alac','ogg','ape','aiff'],
    m4a:['mp3','aac','ogg','opus','m4r'],
    aac:['mp3','m4a','ogg','opus'],
    ogg:['mp3','wav','flac','opus'],
    opus:['ogg','mp3','m4a','aac'],
    wma:['mp3','flac','m4a','aac'],
    aiff:['wav','flac','mp3','alac'],
    alac:['flac','m4a','wav','mp3'],
    amr:['mp3','wav','ogg'],
    ape:['flac','wav','mp3'],
    mid:['wav','mp3','ogg','midi'],
    midi:['mid','wav','mp3'],
    mp4:['avi','mkv','mov','wmv','flv','webm','mpg','mpeg','m4v','3gp','vob','ts'],
    avi:['mp4','mkv','mov','wmv','mpg','flv','divx'],
    mkv:['mp4','avi','mov','webm','flv'],
    mov:['mp4','avi','mkv','wmv','m4v'],
    wmv:['mp4','avi','mkv','mov','mpg'],
    flv:['mp4','webm','avi','f4v'],
    webm:['mp4','mkv','avi'],
    mpg:['mp4','avi','mkv','mpeg'],
    mpeg:['mp4','avi','mpg'],
    m4v:['mp4','mov','mkv'],
    '3gp':['mp4','mov','3g2','m4v'],
    '3g2':['3gp','mp4','mov'],
    h264:['mp4','mkv','mov','hevc','avi'],
    hevc:['mp4','mkv','mov','h264'],
    mjpeg:['avi','mov','mp4','mkv'],
    vob:['mp4','avi','mkv'],
    ts:['mp4','mkv','avi'],
    pdf:['doc','docx','rtf','xls','xlsx','ppt','pptx','txt','csv','odt','ps','eps'],
    doc:['pdf','docx','txt','rtf','odt'],
    docx:['pdf','doc','txt','rtf','odt'],
    rtf:['doc','docx','pdf','odt'],
    txt:['log','csv','md','pdf','nfo'],
    csv:['xlsx','tsv','txt','pdf'],
    tsv:['csv','xlsx','txt'],
    xls:['xlsx','csv','pdf','ods'],
    xlsx:['xls','csv','ods'],
    ppt:['pptx','pdf','odp'],
    pptx:['ppt','pdf'],
    odt:['doc','docx','pdf','rtf'],
    ods:['xls','xlsx','csv'],
    odp:['ppt','pptx','pdf'],
    md:['txt','pdf','html','rst'],
    zip:['rar','7z','tar','gz','bz2','tar.gz','iso'],
    rar:['zip','7z','rar5'],
    '7z':['zip','rar'],
    tar:['zip','tar.gz','gz','bz2'],
    gz:['tar','zip','tar.gz'],
    bz2:['zip','gz','tar'],
    iso:['zip','img','bin','mdf'],
    img:['iso','bin'],
    jpg:['png','gif','bmp','webp','svg','tif','tiff','psd','jpeg'],
    jpeg:['png','gif','webp','svg','tif','jpg'],
    png:['jpg','jpeg','gif','webp','svg','bmp','tif'],
    gif:['png','jpg','webp','bmp'],
    bmp:['jpg','png','webp','tif'],
    webp:['png','jpg','svg'],
    svg:['png','jpg','pdf','eps'],
    tif:['jpg','png','pdf','tiff','psd'],
    tiff:['jpg','png','pdf','tif','psd'],
    psd:['png','jpg','tiff','ai','psb'],
    ai:['svg','pdf','eps','psd'],
    eps:['pdf','ai','svg','ps'],
    sql:['bak','mdb','db','sql.gz','dmp','sqlite','bak.sql'],
    bak:['sql','old','backup','orig','swp','sav'],
    mdb:['sql','accdb','db'],
    db:['sql','sqlite','bak'],
    sqlite:['db','sql'],
    dmp:['sql','bak'],
    accdb:['mdb'],
    env:['bak','example','txt','env.bak'],
    conf:['cfg','ini','bak','conf.bak','default'],
    ini:['conf','cfg'],
    cfg:['ini','conf'],
    log:['txt','logs','log.gz'],
    pem:['key','crt','pfx','cer'],
    key:['pem','crt','jks','keystore'],
    crt:['pem','key','cer'],
    pfx:['pem','key'],
    cer:['pem','crt'],
    jks:['key','keystore'],
    exe:['msi','bin','zip','bat'],
    msi:['exe'],
    apk:['apk.bak','zip'],
    sav:['bak','old'],
    swp:['bak','swo']
  };
  const PARASITE = {intitle:'allintitle',inurl:'allinurl',intext:'allintext'};
  /* v9.678: keyword -> dork-operator suggestions. Typing e.g. "confidential"
     suggests government/military scopes, leak paths and document types. */
  const KEYWORDS = [
    /* People, identity & credentials */
    { keys: ['confidential', 'classified', 'fortrolig', 'klassificeret', 'hemmelig'],
      tips: ['site:.gov', 'site:.mil', 'inurl:leaks', 'filetype:pdf', 'intitle:"confidential"'] },
    { keys: ['leak', 'læk', 'whistleblow'],
      tips: ['site:wikileaks.org', 'inurl:leaks', 'filetype:pdf'] },
    { keys: ['password', 'passwd', 'adgangskode'],
      tips: ['inurl:passwd', 'filetype:txt', 'intitle:"index of" password'] },
    { keys: ['apikey', 'api key', 'token', 'secret', 'credential', 'credentials'],
      tips: ['inurl:apikey', 'filetype:env', 'intext:"api_key"'] },
    { keys: ['env', 'dotenv', 'environment file'],
      tips: ['filetype:env', 'inurl:.env', 'intitle:"index of" .env'] },
    { keys: ['ssh', 'id_rsa', 'pem', 'private key', 'nøgle'],
      tips: ['inurl:id_rsa', 'filetype:pem', 'intitle:"index of" .ssh'] },
    { keys: ['tls', 'ssl', 'certificate', 'certifikat', 'crt'],
      tips: ['filetype:pem', 'inurl:fullchain.pem', 'inurl:ssl'] },
    { keys: ['username', 'brugernavn', 'handle', 'nickname'],
      tips: ['site:github.com', 'site:reddit.com', 'site:instagram.com'] },
    { keys: ['email', 'mail', 'e-mail', 'emailadresse'],
      tips: ['inurl:email', 'filetype:eml', 'inurl:contact'] },
    { keys: ['phone', 'telefon', 'mobile', 'mobil', 'msisdn'],
      tips: ['inurl:phone', 'filetype:csv "phone"', 'site:truecaller.com'] },
    { keys: ['profile', 'person', 'people', 'identity', 'profil'],
      tips: ['site:linkedin.com', 'site:facebook.com', 'filetype:pdf "CV"'] },
    { keys: ['resume', 'cv', 'curriculum', 'job', 'jobansøgning'],
      tips: ['filetype:pdf "Curriculum Vitae"', 'intitle:"Resume"', 'filetype:doc "experience"'] },
    { keys: ['passport', 'visa', 'national id', 'cpr', 'personnummer'],
      tips: ['filetype:pdf "passport"', 'inurl:passport', 'site:.gov'] },
    { keys: ['gravatar', 'avatar'],
      tips: ['site:gravatar.com', 'inurl:avatar'] },
    { keys: ['social', 'instagram', 'twitter', 'tiktok', 'facebook', 'linkedin', 'social media'],
      tips: ['site:instagram.com', 'site:x.com', 'site:tiktok.com', 'site:linkedin.com'] },
    { keys: ['youtube', 'video', 'videoer', 'vimeo'],
      tips: ['site:youtube.com', 'site:vimeo.com', 'filetype:mp4 "youtube"'] },
    { keys: ['audio', 'podcast', 'music', 'musik'],
      tips: ['filetype:mp3', 'filetype:wav', 'intitle:"index of" mp3'] },

    /* Cloud, code & infrastructure */
    { keys: ['aws', 's3', 'amazonaws'],
      tips: ['site:s3.amazonaws.com', 'inurl:s3.amazonaws.com', 'intext:"AKIA"'] },
    { keys: ['azure', 'blob storage', 'azure blob'],
      tips: ['site:blob.core.windows.net', 'inurl:blob.core.windows.net', 'filetype:json'] },
    { keys: ['gcp', 'firebase', 'google cloud', 'bigquery'],
      tips: ['site:storage.googleapis.com', 'site:firebaseio.com', 'inurl:firebaseio.com'] },
    { keys: ['docker', 'dockerfile', 'container', 'containerfile'],
      tips: ['inurl:docker-compose.yml', 'inurl:Dockerfile', 'filetype:yml "services:"'] },
    { keys: ['kubernetes', 'k8s', 'helm', 'kubeconfig'],
      tips: ['inurl:kubeconfig', 'filetype:yaml "kind: Secret"', 'inurl:kubernetes'] },
    { keys: ['github', 'gitlab'],
      tips: ['site:github.com', 'site:gitlab.com', 'filetype:env'] },
    { keys: ['sourcecode', 'source code', 'programming', 'kode', 'repository', 'repo'],
      tips: ['site:github.com', 'site:gitlab.com', 'filetype:py "import"'] },
    { keys: ['npm', 'package.json', 'node_modules', 'dependency'],
      tips: ['inurl:package.json', 'inurl:node_modules', 'filetype:json "dependencies"'] },
    { keys: ['php', 'laravel', 'symfony', 'composer'],
      tips: ['inurl:.env', 'inurl:composer.json', 'filetype:php "<?php"'] },
    { keys: ['jenkins', 'gitlab-ci', 'circleci', 'travis'],
      tips: ['inurl:jenkins', 'inurl:gitlab-ci.yml', 'intitle:"Dashboard [Jenkins]"'] },
    { keys: ['grafana', 'prometheus', 'monitoring', 'kibana'],
      tips: ['inurl:grafana', 'inurl:graph/dashboard', 'intitle:"Prometheus"'] },

    /* Web apps, databases & admin panels */
    { keys: ['wordpress', 'wp-admin', 'wp-config', 'wp-content'],
      tips: ['inurl:wp-config.php', 'inurl:wp-content', 'inurl:wp-json'] },
    { keys: ['joomla', 'drupal', 'magento', 'prestashop'],
      tips: ['inurl:configuration.php', 'inurl:settings.php', 'inurl:local.xml'] },
    { keys: ['phpinfo', 'debug', 'stacktrace', 'stack trace'],
      tips: ['inurl:phpinfo.php', 'intitle:phpinfo', 'intext:"Fatal error"'] },
    { keys: ['admin', 'administrator', 'login', 'panel'],
      tips: ['inurl:admin', 'intitle:"admin login"', 'inurl:login'] },
    { keys: ['config', 'configuration', 'settings', 'indstillinger'],
      tips: ['filetype:conf', 'filetype:ini', 'inurl:config'] },
    { keys: ['database', 'sql', 'sqldump'],
      tips: ['filetype:sql', 'filetype:mdb', 'inurl:dump'] },
    { keys: ['mysql', 'phpmyadmin', 'mariadb', 'adminer'],
      tips: ['inurl:phpmyadmin', 'filetype:sql "INSERT INTO"', 'inurl:adminer'] },
    { keys: ['postgres', 'postgresql', 'pgadmin'],
      tips: ['inurl:pgadmin', 'filetype:sql "COPY "', 'inurl:postgresql'] },
    { keys: ['mongodb', 'mongo', 'bson'],
      tips: ['intitle:"MongoDB"', 'inurl:mongodb', 'filetype:bson'] },
    { keys: ['redis', 'rdb'],
      tips: ['intitle:"redis"', 'inurl:redis-cli', 'filetype:rdb'] },
    { keys: ['elasticsearch', 'elastic', 'kibana'],
      tips: ['inurl:_cat/indices', 'inurl:_search?', 'intitle:"Kibana"'] },
    { keys: ['backup', 'backup archive', 'sikkerhedskopi'],
      tips: ['intitle:"index of" backup', 'filetype:sql', 'filetype:bak'] },

    /* Files, secrets & vulnerabilities */
    { keys: ['cve', 'vulnerability', 'sårbarhed', 'sarbarhed'],
      tips: ['site:exploit-db.com', 'site:nvd.nist.gov', 'inurl:cve-'] },
    { keys: ['exploit', 'poc', 'proof of concept'],
      tips: ['site:github.com "CVE-" "PoC"', 'site:exploit-db.com', 'inurl:exploit'] },
    { keys: ['webshell', 'backdoor', 'shell'],
      tips: ['inurl:shell.php', 'inurl:c99.php', 'intitle:"Web Shell"'] },
    { keys: ['rce', 'sqli', 'xss', 'lfi', 'injection'],
      tips: ['inurl:index.php?id=', 'filetype:pdf "SQL injection"', 'site:github.com "exploit"'] },
    { keys: ['log', 'logs', 'logfil'],
      tips: ['filetype:log', 'inurl:access.log', 'inurl:error.log'] },
    { keys: ['archive', 'zip', 'rar', 'tar', 'arkival'],
      tips: ['filetype:zip', 'filetype:rar', 'intitle:"index of" archive'] },
    { keys: ['index of', 'open directory'],
      tips: ['intitle:"index of"', 'intext:"parent directory"'] },
    { keys: ['ftp'],
      tips: ['inurl:/ftp/', 'intitle:"index of" ftp', 'ftp://'] },
    { keys: ['pastebin', 'paste', 'ghostbin', 'paste site'],
      tips: ['site:pastebin.com', 'site:ghostbin.org', 'inurl:paste'] },
    { keys: ['csv', 'spreadsheet', 'excel', 'regneark'],
      tips: ['filetype:csv', 'filetype:xlsx'] },
    { keys: ['pdf', 'document', 'dokument'],
      tips: ['filetype:pdf', 'filetype:doc', 'filetype:docx'] },
    { keys: ['image', 'photo', 'billede', 'foto'],
      tips: ['filetype:jpg', 'filetype:png', 'filetype:tiff'] },

    /* Network, devices & operations */
    { keys: ['port', 'ports', 'shodan', 'open port'],
      tips: ['site:shodan.io', 'site:censys.io', 'inurl:port'] },
    { keys: ['dns', 'subdomain', 'subdomains', 'axfr', 'zone transfer'],
      tips: ['site:crt.sh', 'inurl:dns', 'intext:"zone transfer"'] },
    { keys: ['whois', 'rdap', 'asn', 'bgp'],
      tips: ['site:whois.domaintools.com', 'site:bgp.he.net', 'site:rdap.org'] },
    { keys: ['vpn', 'rdp', 'remote desktop', 'citrix'],
      tips: ['inurl:remote/login', 'intitle:"Remote Desktop"', 'inurl:vpn'] },
    { keys: ['router', 'printer', 'nas', 'iot', 'scada', 'ics', 'plc'],
      tips: ['inurl:login.cgi', 'intitle:"Router"', 'inurl:webfig', 'intitle:"SCADA"'] },
    { keys: ['camera', 'cctv', 'webcam', 'ip camera'],
      tips: ['inurl:view/view.shtml', 'intitle:"network camera"', 'inurl:axis-cgi'] },
    { keys: ['crypto', 'bitcoin', 'wallet', 'ethereum', 'btc', 'eth'],
      tips: ['filetype:txt "wallet"', 'inurl:wallet.dat', 'site:blockchain.com'] },

    /* Documents, business, government & research */
    { keys: ['invoice', 'receipt', 'faktura', 'billing'],
      tips: ['filetype:pdf "invoice"', 'intitle:"Invoice"', 'filetype:xlsx "invoice"'] },
    { keys: ['bank', 'iban', 'swift', 'bank account', 'banking'],
      tips: ['filetype:pdf "IBAN"', 'inurl:iban', 'filetype:csv "IBAN"'] },
    { keys: ['company', 'corporate', 'virksomhed', 'business'],
      tips: ['site:opencorporates.com', 'site:companieshouse.gov.uk', 'filetype:pdf "annual report"'] },
    { keys: ['contract', 'legal', 'court', 'kontrakt', 'dom'],
      tips: ['filetype:pdf "contract"', 'site:courtlistener.com', 'inurl:judgment'] },
    { keys: ['patent', 'trademark', 'varemærke'],
      tips: ['site:patents.google.com', 'site:uspto.gov', 'filetype:pdf "patent"'] },
    { keys: ['government', 'gov', 'ministry', 'regering'],
      tips: ['site:.gov', 'site:.gov.uk', 'filetype:pdf "report"'] },
    { keys: ['military', 'army', 'defense', 'forsvar', 'nato'],
      tips: ['site:.mil', 'inurl:mil', 'filetype:pdf "classified"'] },
    { keys: ['police', 'politi', 'sheriff', 'law enforcement'],
      tips: ['site:.gov "police"', 'inurl:police', 'filetype:pdf "report"'] },
    { keys: ['election', 'valg', 'voting', 'ballot'],
      tips: ['site:.gov "election"', 'filetype:pdf "voter"', 'inurl:election'] },
    { keys: ['salary', 'payroll', 'løn', 'compensation'],
      tips: ['filetype:xlsx "salary"', 'filetype:pdf "payroll"', 'intitle:"salary"'] },
    { keys: ['medical', 'patient', 'health', 'sundhed'],
      tips: ['filetype:pdf "patient"', 'filetype:csv "patient"', 'intitle:"medical record"'] },
    { keys: ['student', 'university', 'school', 'education', 'skole'],
      tips: ['site:.edu', 'filetype:pdf "student"', 'inurl:student'] },
    { keys: ['tax', 'skat', 'vat', 'moms'],
      tips: ['filetype:pdf "tax return"', 'site:.gov "tax"', 'filetype:xlsx "tax"'] },
    { keys: ['insurance', 'policy', 'forsikring'],
      tips: ['filetype:pdf "insurance policy"', 'inurl:policy', 'filetype:doc "policy"'] },

    /* Travel, transport & geodata */
    { keys: ['gps', 'coordinates', 'exif', 'geolocation', 'koordinater'],
      tips: ['intext:"GPS"', 'filetype:jpg "GPS"', 'site:wikimapia.org'] },
    { keys: ['flight', 'aircraft', 'plane', 'fly'],
      tips: ['site:flightradar24.com', 'site:adsbexchange.com', 'filetype:pdf "flight"'] },
    { keys: ['ship', 'vessel', 'maritime', 'skib'],
      tips: ['site:marinetraffic.com', 'site:vesselfinder.com', 'inurl:vessel'] }
  ];
  window.odDorkTipConcepts = KEYWORDS.map(function(k){ return k.keys.slice(); });
  window.odDorkTipConceptCount = KEYWORDS.length;
  let off = odLsGet('od-tips-off') === '1';
  function curLang(){ const el = document.getElementById('languageSelect'); return (el && el.value) || 'en'; }
  function field(){ return document.getElementById('dork-quick'); }

  window.odToggleTipsOff = function(){
    off = true; odLsSet('od-tips-off','1');
    render([]);
    const on = document.getElementById('od-tips-on'); if (on) on.style.display = '';
  };
  window.odToggleTipsOn = function(){
    off = false; odLsDel('od-tips-off');
    const on = document.getElementById('od-tips-on'); if (on) on.style.display = 'none';
    window.odUpdateTips(field() ? field().value : '');
  };
  window.odAddTip = function(add){
    const f = field(); if (!f) return;
    f.value = (String(f.value || '').trim() + ' ' + add).trim();
    if (typeof window.applyQuickSearch === 'function') window.applyQuickSearch(f.value);
    window.odUpdateTips(f.value);
    f.focus();
  };
  window.odSwapTip = function(op, para){
    const f = field(); if (!f) return;
    f.value = f.value.split(op + ':').join(para + ':');
    if (typeof window.applyQuickSearch === 'function') window.applyQuickSearch(f.value);
    window.odUpdateTips(f.value);
    f.focus();
  };
  function render(chips){
    const box = document.getElementById('dork-tips'); if (!box) return;
    box.innerHTML = '';
    box.children = [];
    if (off || !chips.length){ box.style.display = 'none'; return; }
    const L = curLang();
    const lab = document.createElement('span'); lab.className = 'tips-label';
    lab.textContent = '' + (OD_TIPS_I18N.label[L] || 'Tips:'); box.appendChild(lab);
    chips.forEach(function(c){
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'tip-chip'; b.textContent = c.t;
      b.onclick = function(){ if (c.m === 'swap') window.odSwapTip(c.a, c.p); else window.odAddTip(c.a); };
      box.appendChild(b);
    });
    const x = document.createElement('button'); x.type = 'button'; x.className = 'tips-x';
    x.textContent = ''; x.title = OD_TIPS_I18N.hide[L] || '';
    x.onclick = window.odToggleTipsOff; box.appendChild(x);
    box.style.display = 'flex';
  }
  window.odUpdateTips = function(value){
    if (off){ render([]); return; }
    const v = String(value || ''), low = v.toLowerCase();
    const out = [], have = {};
    const push = function(t, a, m, p){ if (!have[t]){ have[t] = 1; out.push({t:t, a:a, m:m, p:p}); } };
    (low.match(/(?:filetype|ext):\s*[a-z0-9.]+/g) || []).forEach(function(tok){
      const ext = tok.replace(/^(?:filetype|ext):\s*/, '');
      (FAMILY[ext] || []).forEach(function(e){
        push(e, 'OR filetype:' + e);
      });
    });
    const words = low.match(/[a-z0-9æøåäöü._-]{2,}/g) || [];
    const prefixHit = function(word, key){
      if (word === key) return true;
      if (key.length < 3 || word.length < 3) return false;
      return key.indexOf(word) === 0 || word.indexOf(key) === 0;
    };
    KEYWORDS.forEach(function(k){
      var hit = k.keys.some(function(key){
        if (key.indexOf(' ') !== -1) {
          if (low.indexOf(key) !== -1) return true;
          var first = key.split(' ')[0];
          return words.length === 1 && prefixHit(words[0], first);
        }
        return words.some(function(w){ return prefixHit(w, key); });
      });
      if (!hit) return;
      k.tips.forEach(function(t){ push(t, t); });
    });
    /* every input gets generic refinements for its last word, so the
       suggestions follow the text while it is typed */
    const lw = words.length ? words[words.length - 1] : '';
    if (lw.length >= 3){
      ['intitle', 'intext', 'inurl'].forEach(function(op){
        if (low.indexOf(op + ':' + lw) !== -1) return;
        push(op + ':"' + lw + '"', op + ':"' + lw + '"');
      });
      if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(lw)){
        if (low.indexOf('site:' + lw) === -1) push('site:' + lw, 'site:' + lw);
        push('"@' + lw + '"', '"@' + lw + '"');
      }
    }
    Object.keys(PARASITE).forEach(function(op){
      if (low.indexOf(op + ':') !== -1 && low.indexOf(PARASITE[op] + ':') === -1){
        push(PARASITE[op] + ':', op, 'swap', PARASITE[op]);
      }
    });
    const sm = low.match(/site:\s*([a-z0-9][a-z0-9.-]*\.[a-z]{2,})/);
    if (sm && low.indexOf('inurl:' + sm[1]) === -1) push('inurl:' + sm[1], 'inurl:' + sm[1]);
    if (/(?:inurl|intitle|intext):\s*admin/.test(low)){
      ['backup','config','login','old'].forEach(function(w){
        push('inurl:' + w, 'inurl:' + w);
      });
    }
    render(out.slice(0, 14));
  };
  const _origAQS = window.applyQuickSearch;
  window.applyQuickSearch = function(v){ if (_origAQS) _origAQS(v); window.odUpdateTips(v); };
  const f = field();
  if (f) f.addEventListener('input', function(){ window.odUpdateTips(f.value); });
  /* dork bygget via UI spejles programmatisk (ingen input-event) – let polling kun når feltet ikke er i fokus */
  setInterval(function(){
    if (document.hidden) return;
    if (!off){ const q = field(); if (q && document.activeElement !== q && q.value) window.odUpdateTips(q.value); }
  }, 1500);
  if (off){ const on = document.getElementById('od-tips-on'); if (on) on.style.display = ''; }
  document.addEventListener('DOMContentLoaded', function(){
    const on = document.getElementById('od-tips-on');
    if (on) on.title = OD_TIPS_I18N.show[curLang()] || '';
  });
})();
