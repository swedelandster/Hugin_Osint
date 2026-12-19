
(function(){
  'use strict';
  var LANGS=['en']; /* English only */
  var SEC={presets:'diag-sec-presets',i18n:'diag-sec-i18n',dom:'diag-sec-dom',deps:'diag-sec-deps',runtime:'diag-sec-runtime',tooltip:'diag-sec-tooltip'};
  var _dict=null;
  function h(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function curLang(){ var el=document.getElementById('languageSelect'); return (el&&el.value)||'en'; }
  function scripts(){ return Array.prototype.slice.call(document.querySelectorAll('script:not([src])')).filter(function(sc){ return sc.id!=='hugin-sysdiag'; }); }
  function matchBraces(t,open){
    var depth=0,inStr=false,q='',esc=false;
    for(var j=open;j<t.length;j++){
      var ch=t[j];
      if(inStr){ if(esc){esc=false;} else if(ch==='\\'){esc=true;} else if(ch===q){inStr=false;} continue; }
      if(ch==='"'||ch==="'"||ch==='`'){inStr=true;q=ch;continue;}
      if(ch==='{')depth++;
      else if(ch==='}'){depth--;if(depth===0)return t.slice(open,j+1);}
    }
    return '';
  }
  function extractObj(marker){
    var arr=scripts();
    for(var i=0;i<arr.length;i++){
      var t=arr[i].textContent||'', p=t.indexOf(marker);
      if(p<0)continue;
      var open=t.indexOf('{',p+marker.length);
      if(open<0)continue;
      var raw=matchBraces(t,open);
      if(!raw)continue;
      try{ return new Function('return ('+raw+')')(); }catch(e){}
    }
    return null;
  }
  function parsedDict(){
    var d=extractObj('const translations = ')||{};
    ['var OD_PRESET_I18N = ','var OD_PRESET_I18N2 = ','var OD_DIAG_I18N = ','var OD_LABEL_FIX = ','var EXTRA = '].forEach(function(m){
      var o=extractObj(m); if(!o)return;
      Object.keys(o).forEach(function(k){ LANGS.forEach(function(l){ if(o[k]&&o[k][l]){ d[l]=d[l]||{}; if(!d[l][k]) d[l][k]=o[k][l]; } }); });
    });
    return d;
  }
  function dict(){
    if(_dict)return _dict;
    try{ if(typeof translations!=='undefined'&&translations&&translations.en){ _dict=translations; return _dict; } }catch(e){}
    _dict=parsedDict(); return _dict;
  }
  function T(k,fb){ var d=dict(),l='en'; return (d[l]&&d[l][k])||(d.en&&d.en[k])||fb||k; }
  function top(a,n){ var s=a.slice(0,n).join(', '); if(a.length>n) s+=' '+T('diag-too-many').replace('{n}',a.length-n); return s; }
  function add(rows,sec,name,status,detail){ rows.push({sec:sec,name:name,status:status,detail:detail||''}); }
  function presetData(){
    var sel=document.getElementById('dork-preset-category'); if(!sel)return null;
    var opts=Array.prototype.slice.call(sel.querySelectorAll('option[value]')).filter(function(o){return !!o.value;});
    return {sel:sel,opts:opts,groups:Array.prototype.slice.call(sel.querySelectorAll('optgroup')),
      values:opts.map(function(o){return o.value;}),
      keys:opts.map(function(o){return o.getAttribute('data-key')||'';})};
  }
  function switchInfo(){
    var arr=scripts();
    for(var i=0;i<arr.length;i++){
      var t=arr[i].textContent||'', p=t.indexOf('switch(val)');
      if(p<0)continue;
      var open=t.indexOf('{',p);
      var raw=matchBraces(t,open);
      if(!raw)continue;
      var cases=[],dups=[],re=/case\s+'([^']+)'\s*:/g,m;
      while((m=re.exec(raw))){ if(cases.indexOf(m[1])>=0)dups.push(m[1]); else cases.push(m[1]); }
      return {cases:cases,dups:dups};
    }
    return {cases:[],dups:[]};
  }
  function checkPresets(rows){
    var pd=presetData();
    if(!pd){ add(rows,'presets',T('diag-check-handlers'),'fail',T('diag-missing')+'#dork-preset-category'); return; }
    var sw=switchInfo();
    var missing=pd.values.filter(function(v){return sw.cases.indexOf(v)<0;});
    var extra=sw.cases.filter(function(v){return pd.values.indexOf(v)<0;});
    var st=(missing.length||extra.length||sw.dups.length)?'fail':'ok';
    var det=st==='ok'?T('diag-ok'):((missing.length?T('diag-missing')+top(missing,12)+'\n':'')+(extra.length?T('diag-extra')+top(extra,12)+'\n':'')+(sw.dups.length?T('diag-dupes')+top(sw.dups,12):''));
    add(rows,'presets',T('diag-check-handlers'),st,det+' ('+pd.values.length+' / '+sw.cases.length+')');
    var vd=pd.values.filter(function(v,i){return pd.values.indexOf(v)!==i;});
    var kd=pd.keys.filter(function(k,i){return k&&pd.keys.indexOf(k)!==i;});
    add(rows,'presets',T('diag-check-dupes'),(vd.length||kd.length)?'fail':'ok',(vd.length||kd.length)?T('diag-dupes')+top(vd.concat(kd),12):T('diag-ok'));
  }
  function checkI18n(rows){
    var d=dict();
    if(!d||!d.en){ add(rows,'i18n',T('diag-check-i18n-presets'),'fail',T('diag-dict-fail')); return; }
    var pd=presetData();
    var keys=pd?pd.keys.filter(Boolean):[];
    var gkeys=pd?pd.groups.map(function(g){return g.getAttribute('data-group-key');}).filter(Boolean):[];
    function uniq(a){var o={};return a.filter(function(x){if(o[x])return false;o[x]=1;return true;});}
    function scan(name,list){
      function has(l,k){ return !!(d[l]&&Object.prototype.hasOwnProperty.call(d[l],k)); }
      var nofall=list.filter(function(k){return !has('en',k);});
      var partial=list.filter(function(k){return nofall.indexOf(k)<0&&!has('en',k);});
      var st=nofall.length?'fail':(partial.length?'warn':'ok');
      var det=st==='ok'?T('diag-ok'):((nofall.length?T('diag-missing')+top(nofall,12)+'\n':'')+(partial.length?T('diag-partial')+top(partial,12):''));
      add(rows,'i18n',name,st,det+' ('+list.length+')');
    }
    scan(T('diag-check-i18n-presets'),uniq(keys.concat(gkeys)));
    scan(T('diag-check-i18n-ui'),uniq(Array.prototype.map.call(document.querySelectorAll('[data-key]'),function(el){return el.getAttribute('data-key');}).filter(Boolean)));
  }
  function checkDom(rows){
    var pd=presetData(),problems=[];
    if(pd){
      var b=document.getElementById('od-preset-count');
      if(b){
        var bc=b.querySelector('.od-pc-cats'),bp=b.querySelector('.od-pc-presets');
        if(!bc||!bp)problems.push(T('diag-badge-split'));
        else{
          if(String(bc.textContent).trim()!==String(pd.groups.length))problems.push('badge categories '+bc.textContent+'≠'+pd.groups.length);
          if(String(bp.textContent).trim()!==String(pd.values.length))problems.push('badge-presets '+bp.textContent+'≠'+pd.values.length);
        }
      }
    }
    var eng=document.getElementById('od-dork-eng-count');
    if(eng){ var n=document.querySelectorAll('#search-engine-list .engine-btn').length; var sx=document.querySelectorAll('#od-searx-instance option[value^="https://"]').length; if(n+sx&&String(eng.textContent).trim()!==String(n+sx))problems.push('engine-badge '+eng.textContent+'≠'+(n+sx)); }
    ['om-n-presets','om-n-cats','om-n-engines'].forEach(function(id){
      var el=document.getElementById(id); if(!el)return;
      var txt=String(el.textContent).trim(); if(!/^\d+$/.test(txt))return;
      var expect=null;
      if(id==='om-n-presets'&&pd)expect=pd.values.length;
      if(id==='om-n-cats'&&pd)expect=pd.groups.length;
      if(id==='om-n-engines'){var en=document.querySelectorAll('#search-engine-list .engine-btn').length;var sx=document.querySelectorAll('#od-searx-instance option[value^="https://"]').length;if(en+sx)expect=en+sx;}
      if(expect!=null&&txt!==String(expect))problems.push(id+' '+txt+'≠'+expect);
    });
    add(rows,'dom',T('diag-check-counts'),problems.length?'fail':'ok',problems.length?T('diag-bad')+problems.join('; '):T('diag-ok'));
  }
  function checkDeps(rows){
    var ext=[];
    document.querySelectorAll('script[src]').forEach(function(el){ext.push('script '+el.getAttribute('src'));});
    document.querySelectorAll('link[rel="stylesheet"][href]').forEach(function(el){var hr=el.getAttribute('href');if(/^https?:/i.test(hr))ext.push('link '+hr);});
    document.querySelectorAll('img[src],iframe[src]').forEach(function(el){var sr=el.getAttribute('src')||'';if(/^https?:/i.test(sr))ext.push(el.tagName.toLowerCase()+' '+sr);});
    var css=[];
    try{ for(var i=0;i<document.styleSheets.length;i++){ var rs=null;try{rs=document.styleSheets[i].cssRules;}catch(e){} if(!rs)continue; for(var j=0;j<rs.length;j++){ var tx=rs[j].cssText||''; if(/url\(\s*['"]?https?:/i.test(tx)||/@import\s+url\(\s*['"]?https?:/i.test(tx)) css.push(rs[j].selectorText||'@rule'); } } }catch(e){}
    ext=ext.concat(css);
    add(rows,'deps',T('diag-check-ext'),ext.length?'fail':'ok',ext.length?T('diag-ext-bad')+top(ext,8):T('diag-ok'));
    var libs=[];
    if(typeof window.Chart==='undefined'&&!document.getElementById('od-vendor-chart'))libs.push('Chart.js');
    if(!document.getElementById('od-vendor-leaflet'))libs.push('Leaflet.js');
    if(typeof window.cytoscape==='undefined'&&!document.getElementById('od-vendor-cyto'))libs.push('Cytoscape.js');
    if(typeof window.layoutBase==='undefined'&&!document.getElementById('od-vendor-layout'))libs.push('layout-base');
    if(typeof window.coseBase==='undefined'&&!document.getElementById('od-vendor-cose'))libs.push('cose-base');
    if(typeof window.cytoscapeFcose==='undefined'&&!document.getElementById('od-vendor-fcose'))libs.push('cytoscape-fcose');
    add(rows,'deps',T('diag-check-libs'),libs.length?'fail':'ok',libs.length?T('diag-libs-bad')+libs.join(', '):T('diag-ok'));
    var ff=0;
    try{ for(var k=0;k<document.styleSheets.length;k++){ var rr=null;try{rr=document.styleSheets[k].cssRules;}catch(e){} if(!rr)continue; for(var q=0;q<rr.length;q++){ if(rr[q].type===5)ff++; } } }catch(e){}
    add(rows,'deps',T('diag-check-fonts'),ff>0?'ok':'warn',ff>0?('@font-face: '+ff):T('diag-bad')+'@font-face: 0');
    var req=['handleCategoryPreset','updateDork','odSwitchTab','odSumCountsRefresh','odPresetBadgeRender','odToast'];
    var src=scripts().map(function(sc){return sc.textContent||'';}).join('\n');
    var miss=req.filter(function(n){return typeof window[n]!=='function'&&src.indexOf('function '+n+'(')<0;});
    add(rows,'deps',T('diag-check-core'),miss.length?'fail':'ok',miss.length?T('diag-core-bad')+miss.join(', '):T('diag-ok'));
    var ok=false;try{localStorage.setItem('__od_diag','1');ok=localStorage.getItem('__od_diag')==='1';localStorage.removeItem('__od_diag');}catch(e){}
    add(rows,'deps',T('diag-check-storage'),ok?'ok':'warn',ok?T('diag-ok'):T('diag-bad')+'localStorage');
  }
  function checkRuntime(rows){
    var errs=Array.isArray(window.__odErrors)?window.__odErrors.slice():[];
    var hard=errs.filter(function(e){return e.type!=='resource';});
    var res=errs.filter(function(e){return e.type==='resource';});
    var st=hard.length?'fail':(res.length?'warn':'ok');
    var det=errs.length?T('diag-errors-bad')+'\n'+errs.slice(0,8).map(function(e){return '• '+new Date(e.t).toLocaleTimeString()+' '+e.type+': '+String(e.msg).slice(0,300);}).join('\n')+(errs.length>8?'\n'+T('diag-too-many').replace('{n}',errs.length-8):''):T('diag-ok');
    add(rows,'runtime',T('diag-check-errors'),st,det);
  }
  function checkTooltip(rows){
    var bad=[];
    try{ for(var i=0;i<document.styleSheets.length;i++){ var rs=null;try{rs=document.styleSheets[i].cssRules;}catch(e){} if(!rs)continue; for(var j=0;j<rs.length;j++){ var r=rs[j]; if(!r.selectorText||!/\.topbar[^{}]*has-tip[^{}]*::after/.test(r.selectorText))continue; var b=((r.style&&(r.style.backgroundColor||r.style.background))||'').toLowerCase().replace(/\s+/g,''); if(b.indexOf('rgb(13,22,40)')>=0||b.indexOf('#0d1628')>=0)bad.push(r.selectorText); } } }catch(e){}
    add(rows,'tooltip',T('diag-check-tooltip'),bad.length?'fail':'ok',bad.length?T('diag-tooltip-bad')+top(bad,3):T('diag-ok'));
  }
  function compute(){
    var rows=[];
    [['presets',checkPresets],['i18n',checkI18n],['dom',checkDom],['deps',checkDeps],['runtime',checkRuntime],['tooltip',checkTooltip]].forEach(function(pair){
      try{ pair[1](rows); }catch(e){ add(rows,pair[0],'Exception','fail',String(e&&e.stack||e)); }
    });
    return rows;
  }
  function rowHtml(r){
    var cls=r.status==='ok'?'od-diag-ok':(r.status==='warn'?'od-diag-warn':'od-diag-fail');
    var label=r.status==='ok'?T('diag-status-ok'):(r.status==='warn'?T('diag-status-warn'):T('diag-status-fail'));
    return '<div class="od-diag-row"><span class="od-diag-pill '+cls+'">'+h(label)+'</span><div class="od-diag-body"><div class="od-diag-name">'+h(r.name)+'</div>'+(r.detail?'<div class="od-diag-detail">'+h(r.detail)+'</div>':'')+'</div></div>';
  }
  function odSysDiagRun(){
    var t0=Date.now(),rows=compute(),at=new Date();
    var counts={ok:0,warn:0,fail:0};
    rows.forEach(function(r){ counts[r.status==='ok'?'ok':(r.status==='warn'?'warn':'fail')]++; });
    window.__odDiagLast={rows:rows,at:at.toISOString(),ms:Date.now()-t0};
    var sum=document.getElementById('od-diag-summary'),out=document.getElementById('od-diag-results');
    if(sum) sum.innerHTML='<span class="od-diag-sum-pill od-diag-ok">'+counts.ok+' '+h(T('diag-status-ok'))+'</span><span class="od-diag-sum-pill od-diag-warn">'+counts.warn+' '+h(T('diag-status-warn'))+'</span><span class="od-diag-sum-pill od-diag-fail">'+counts.fail+' '+h(T('diag-status-fail'))+'</span><span class="od-diag-time">'+h(T('diag-time'))+' '+h(at.toLocaleTimeString())+' · '+window.__odDiagLast.ms+' ms</span>';
    if(out){
      var order=['presets','i18n','dom','deps','tooltip','runtime'],html='';
      order.forEach(function(sec){ var rs=rows.filter(function(r){return r.sec===sec;}); if(!rs.length)return; html+='<div class="od-diag-section"><h4>'+h(T(SEC[sec]))+'</h4>'+rs.map(rowHtml).join('')+'</div>'; });
      out.innerHTML=html;
    }
    return window.__odDiagLast;
  }
  function odSysDiagCopy(){
    var d=window.__odDiagLast;
    if(!d){ if(typeof window.odToast==='function')window.odToast(T('diag-empty'),'warn'); return; }
    var lines=[T('diag-report')+' · '+d.at+' · '+d.ms+' ms',''];
    d.rows.forEach(function(r){ lines.push('['+String(r.status).toUpperCase()+'] '+T(SEC[r.sec])+' – '+r.name+(r.detail?'\n  '+r.detail.replace(/\n/g,'\n  '):'')); });
    var text=lines.join('\n');
    function done(){ if(typeof window.odToast==='function')window.odToast(T('diag-copied'),'ok'); }
    function fallback(){ var ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(e){} document.body.removeChild(ta); done(); }
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done,fallback); } else fallback();
  }
  window.odSysDiagRun=odSysDiagRun;
  window.odSysDiagCopy=odSysDiagCopy;
  window.odCaseRunLegacySelftest=function(){
    try{ if(typeof odCaseSelfTest==='function') odCaseSelfTest(); }catch(e){}
    try{ var li=document.querySelector('.main-tabs li[data-key="tab-dash"]'); if(li&&typeof odSwitchTab==='function') odSwitchTab('dashboard-tab',li); }catch(e){}
  };
  function boot(){ try{ odSysDiagRun(); }catch(e){} }
  var langSel=document.getElementById('languageSelect');
  var diagSec=document.getElementById('diag-section');
  if(diagSec&&diagSec.addEventListener){ diagSec.addEventListener('toggle',function(){ if(diagSec.open) setTimeout(odSysDiagRun,80); }); }
  if(langSel&&langSel.addEventListener){ langSel.addEventListener('change',function(){ if(diagSec&&diagSec.open) setTimeout(odSysDiagRun,80); }); }
  function scheduleBoot(){ setTimeout(boot,1200); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', scheduleBoot, {once:true}); else scheduleBoot();
})();
