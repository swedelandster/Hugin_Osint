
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
    { keys: ['confidential', 'classified', 'fortrolig', 'klassificeret', 'hemmelig'],
      tips: ['site:.gov', 'site:.mil', 'inurl:leaks', 'filetype:pdf', 'intitle:"confidential"'] },
    { keys: ['leak', 'læk', 'whistleblow'],
      tips: ['site:wikileaks.org', 'inurl:leaks', 'filetype:pdf'] },
    { keys: ['password', 'passwd', 'adgangskode'],
      tips: ['inurl:passwd', 'filetype:txt', 'intitle:"index of" password'] },
    { keys: ['apikey', 'token', 'secret'],
      tips: ['inurl:apikey', 'filetype:env', 'intext:"api_key"'] },
    { keys: ['backup'],
      tips: ['intitle:"index of" backup', 'filetype:sql', 'filetype:bak'] },
    { keys: ['database', 'sql'],
      tips: ['filetype:sql', 'filetype:mdb', 'inurl:dump'] },
    { keys: ['camera', 'cctv', 'webcam'],
      tips: ['inurl:view/view.shtml', 'intitle:"network camera"', 'inurl:axis-cgi'] },
    { keys: ['admin', 'administrator', 'login', 'panel'],
      tips: ['inurl:admin', 'intitle:"admin login"', 'inurl:login'] },
    { keys: ['config', 'configuration', 'settings'],
      tips: ['filetype:conf', 'filetype:ini', 'inurl:config'] },
    { keys: ['csv', 'spreadsheet', 'excel'],
      tips: ['filetype:csv', 'filetype:xlsx'] },
    { keys: ['pdf', 'document', 'dokument'],
      tips: ['filetype:pdf', 'filetype:doc', 'filetype:docx'] },
    { keys: ['image', 'photo', 'billede'],
      tips: ['filetype:jpg', 'filetype:png', 'filetype:tiff'] },
    { keys: ['index of', 'open directory'],
      tips: ['intitle:"index of"', 'intext:"parent directory"'] },
    { keys: ['ftp'],
      tips: ['inurl:/ftp/', 'intitle:"index of" ftp', 'ftp://'] },
    { keys: ['gravatar', 'avatar'],
      tips: ['site:gravatar.com', 'inurl:avatar'] },
    { keys: ['github', 'gitlab'],
      tips: ['site:github.com', 'site:gitlab.com', 'filetype:env'] }
  ];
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
      if (word.length < 3) return false;
      return key.indexOf(word) === 0 || word.indexOf(key) === 0;
    };
    KEYWORDS.forEach(function(k){
      if (!k.keys.some(function(key){ return words.some(function(w){ return prefixHit(w, key); }); })) return;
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
