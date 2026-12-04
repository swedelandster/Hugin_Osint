/* v9.523: watchlist – periodic dork monitoring with hash diff. */
(function () {
  'use strict';
  var KEY='od_watchlist_v1';
  var T={
    da:{title:'Overvågning',query:'Dork / søgning',engine:'Motor',interval:'Interval',add:'Tilføj',manual:'Manuel',min15:'15 min',h1:'1 time',h24:'24 timer',check:'Tjek nu',del:'Slet',none:'Ingen overvågninger endnu.',first:'Første tjek',same:'Ingen ændring',changed:'Ændret!',error:'Fejl',running:'Tjekker…',hint:'Tjekker siden via CORS-proxyen fra API & Proxy. Ændringer sammenlignes med en hash. Kører kun, mens appen er åben.'},
    en:{title:'Watchlist',query:'Dork / search',engine:'Engine',interval:'Interval',add:'Add',manual:'Manual',min15:'15 min',h1:'1 hour',h24:'24 hours',check:'Check now',del:'Delete',none:'No watches yet.',first:'First check',same:'No change',changed:'Changed!',error:'Error',running:'Checking…',hint:'Checks the page through the CORS proxy in API & Proxy. Changes are compared by hash. Runs only while the app is open.'},
    de:{title:'Überwachung',query:'Dork / Suche',engine:'Engine',interval:'Intervall',add:'Hinzufügen',manual:'Manuell',min15:'15 Min.',h1:'1 Stunde',h24:'24 Stunden',check:'Jetzt prüfen',del:'Löschen',none:'Noch keine Überwachungen.',first:'Erste Prüfung',same:'Keine Änderung',changed:'Geändert!',error:'Fehler',running:'Prüfe…',hint:'Prüft die Seite über den CORS-Proxy aus API & Proxy. Änderungen werden per Hash verglichen. Läuft nur bei geöffneter App.'},
    es:{title:'Vigilancia',query:'Dork / búsqueda',engine:'Motor',interval:'Intervalo',add:'Añadir',manual:'Manual',min15:'15 min',h1:'1 hora',h24:'24 horas',check:'Comprobar ahora',del:'Eliminar',none:'Aún no hay vigilancia.',first:'Primera comprobación',same:'Sin cambios',changed:'¡Cambiado!',error:'Error',running:'Comprobando…',hint:'Comprueba la página mediante el proxy CORS de API y proxy. Los cambios se comparan por hash. Solo funciona con la app abierta.'},
    zh:{title:'监控',query:'Dork / 搜索',engine:'引擎',interval:'间隔',add:'添加',manual:'手动',min15:'15 分钟',h1:'1 小时',h24:'24 小时',check:'立即检查',del:'删除',none:'暂无监控。',first:'首次检查',same:'无变化',changed:'已变化！',error:'错误',running:'检查中…',hint:'通过 API 与代理中的 CORS 代理检查页面。变化通过哈希比较。仅在应用打开时运行。'},
    ru:{title:'Мониторинг',query:'Dork / запрос',engine:'Движок',interval:'Интервал',add:'Добавить',manual:'Вручную',min15:'15 мин',h1:'1 час',h24:'24 часа',check:'Проверить',del:'Удалить',none:'Наблюдений пока нет.',first:'Первая проверка',same:'Без изменений',changed:'Изменено!',error:'Ошибка',running:'Проверка…',hint:'Проверяет страницу через CORS-прокси из API и прокси. Изменения сравниваются по хэшу. Работает только при открытом приложении.'}
  };
  function lang(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&T[s])return s;}catch(e){}var e=document.getElementById('languageSelect');return (e&&T[e.value])?e.value:'da';}
  function t(k){var d=T[lang()]||T.en;return d[k]==null?(T.en[k]||k):d[k];}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function load(){try{var a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
  function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));}catch(e){}}
  function proxy(url){try{var p=(document.getElementById('api-proxy-url')||{}).value||'';return p?p+encodeURIComponent(url):url;}catch(e){return url;}}
  function urlFor(engine,q){try{if(typeof buildEngineUrl==='function'){var u=buildEngineUrl(engine,q);if(u)return u;}}catch(e){}return 'https://www.google.com/search?q='+encodeURIComponent(q);}
  async function hash(txt){try{var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));return Array.from(new Uint8Array(b)).slice(0,8).map(function(x){return x.toString(16).padStart(2,'0');}).join('');}catch(e){var h=0;for(var i=0;i<txt.length;i++)h=(h*31+txt.charCodeAt(i))|0;return String(h);}}
  function card(){
    if(document.getElementById('od-watch-card'))return;
    var sec=document.getElementById('tools-tab');if(!sec)return;
    var d=document.createElement('details');d.className='card';d.id='od-watch-card';
    d.innerHTML='<summary><span>◉ '+esc(t('title'))+'</span></summary><div class="od-watch-body"><div class="od-watch-form"><input id="od-watch-query" placeholder="'+esc(t('query'))+'"/><select id="od-watch-engine"><option value="google">Google</option><option value="bing">Bing</option><option value="duckduckgo">DuckDuckGo</option></select><select id="od-watch-interval"><option value="0">'+esc(t('manual'))+'</option><option value="15">'+esc(t('min15'))+'</option><option value="60" selected>'+esc(t('h1'))+'</option><option value="1440">'+esc(t('h24'))+'</option></select><button type="button" class="btn btn-primary btn-sm" id="od-watch-add">'+esc(t('add'))+'</button></div><div id="od-watch-list" class="od-watch-list"></div><p class="od-watch-hint">'+esc(t('hint'))+'</p></div>';
    sec.appendChild(d);
    function render(){
      var box=document.getElementById('od-watch-list');var a=load();
      if(!a.length){box.innerHTML='<div class="od-ge-empty">'+esc(t('none'))+'</div>';return;}
      box.innerHTML=a.map(function(x){var st=x.state||'';return '<div class="od-watch-item"><div><b>'+esc(x.query)+'</b><small>'+esc(x.engine)+' · '+(x.interval?x.interval+' min':t('manual'))+' · '+esc(x.lastRun?new Date(x.lastRun).toLocaleString():t('first'))+'</small></div><span class="od-watch-state '+st+'">'+esc(st==='changed'?t('changed'):st==='same'?t('same'):st==='error'?t('error'):t('first'))+'</span><button type="button" data-watch-check="'+esc(x.id)+'">'+esc(t('check'))+'</button><button type="button" data-watch-del="'+esc(x.id)+'">✕</button></div>';}).join('');
      box.querySelectorAll('[data-watch-check]').forEach(function(b){b.addEventListener('click',function(){check(b.getAttribute('data-watch-check'));});});
      box.querySelectorAll('[data-watch-del]').forEach(function(b){b.addEventListener('click',function(){save(load().filter(function(x){return x.id!==b.getAttribute('data-watch-del');}));render();});});
    }
    async function check(id){
      var a=load(),x=a.find(function(y){return y.id===id;});if(!x)return;
      x.state='running';x.lastRun=Date.now();save(a);render();
      try{var r=await fetch(proxy(urlFor(x.engine,x.query)),{cache:'no-store'});var txt=await r.text();var h=await hash(txt);if(!x.lastHash)x.state='first';else x.state=(h!==x.lastHash)?'changed':'same';x.lastHash=h;if(x.state==='changed'&&'Notification'in window&&Notification.permission==='granted'){try{new Notification('Hugin watch',{body:x.query});}catch(e){}}}
      catch(e){x.state='error';}
      x.nextAt=Date.now()+(Number(x.interval)||0)*60000;save(a);render();
    }
    document.getElementById('od-watch-add').addEventListener('click',function(){var q=document.getElementById('od-watch-query').value.trim();if(!q)return;var a=load();a.unshift({id:'w'+Date.now().toString(36),query:q,engine:document.getElementById('od-watch-engine').value,interval:Number(document.getElementById('od-watch-interval').value)||0,nextAt:Date.now(),lastHash:'',state:'',lastRun:0});save(a);document.getElementById('od-watch-query').value='';render();});
    render();
    window.odWatchRender=render;
    window.odWatchApplyLang=function(){var el=document.getElementById('od-watch-card');if(el){el.remove();card();}};
    window.odWatchCheckAll=async function(){var a=load();for(var i=0;i<a.length;i++)if(a[i].nextAt<=Date.now())await check(a[i].id);};
    setInterval(function(){if(!document.hidden&&typeof window.odWatchCheckAll==='function')window.odWatchCheckAll();},60000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
})();
