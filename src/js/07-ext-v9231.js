
/* HUGIN v9.231 extensions: investigation package, send-to-case/graph, engine badges */
(function(){
  'use strict';
  var LINK_KEY='hugin_invest_link_v1';
  var API_ENGINES={shodan:1,censys:1,github:1,virustotal:1,wayback:1,crtsh:1,hibp:1,securitytrails:1,fofa:1,zoomeye:1,leakix:1,greynoise:1,ipinfo:1,urlscan:1,dehashed:1,hunter:1,abuseipdb:1};
  function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function lsDel(k){try{localStorage.removeItem(k)}catch(e){}}
  function toast(m,t){if(window.odToast)odToast(m,t||'success')}
  function safeParse(s){try{return JSON.parse(s)}catch(e){return null}}
  function download(obj,name){var blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1500)}
  function getLink(){return safeParse(lsGet(LINK_KEY))||{caseId:null,sessionId:null,sessionName:null,graphLinked:false,updatedAt:null}}
  function setLink(L){L.updatedAt=new Date().toISOString();lsSet(LINK_KEY,JSON.stringify(L));renderMeta()}
  function graphStats(){try{var d=safeParse(lsGet('hugin_entity_graph_v1'))||{};return{nodes:(d.nodes||[]).length,edges:(d.edges||[]).length}}catch(e){return{nodes:0,edges:0}}}
  function sessionName(id){try{if(typeof odGetSessions==='function'){var map=odGetSessions();if(map&&map[id])return map[id].name||id}}catch(e){}return id||'—'}
  function renderMeta(){
    var el=document.getElementById('od-invest-meta');if(!el)return;
    var L=getLink(),g=graphStats(),parts=[];
    if(L.sessionName||L.sessionId)parts.push('Session: '+(L.sessionName||L.sessionId));
    if(L.caseId)parts.push('Case: '+String(L.caseId).slice(-8));
    parts.push('Graph: '+g.nodes+'/'+g.edges);
    if(L.graphLinked)parts.push('linked');
    el.textContent=parts.join(' · ')||'—';
  }
  window.huginInvestLinkActive=function(){
    var sid=null;try{if(typeof OD_ACTIVE_ID!=='undefined'&&typeof odLsGet==='function')sid=odLsGet(OD_ACTIVE_ID)}catch(e){}
    if(!sid)sid=lsGet('od_active_id_v2');
    var L=getLink();L.sessionId=sid;L.sessionName=sessionName(sid);L.graphLinked=true;setLink(L);
    toast(odCaseI18N('ext-invest-linked', 'Investigation context linked'),'success');
  };
  window.huginInvestUnlink=function(){lsDel(LINK_KEY);renderMeta();toast('Link removed','success')};
  window.huginInvestExport=function(){
    var sessions=null;try{sessions=(typeof odGetSessions==='function')?odGetSessions():((safeParse(lsGet('od_sessions_v2'))||{}).data||{})}catch(e){}
    var activeId=null;try{if(typeof OD_ACTIVE_ID!=='undefined'&&typeof odLsGet==='function')activeId=odLsGet(OD_ACTIVE_ID)}catch(e){}
    var notes='';try{var n=document.getElementById('session-notes');if(n)notes=n.value}catch(e){}
    var pkg={app:'HUGIN Investigation Package',version:1,hugin:(typeof HUGIN_VERSION!=='undefined'?HUGIN_VERSION:'9.231'),exportedAt:new Date().toISOString(),link:getLink(),activeSessionId:activeId,sessionNotes:notes,sessions:sessions,odCases:safeParse(lsGet('od-cases')),caseManagement:safeParse(lsGet('hugin_case_management_v1')),entityGraph:safeParse(lsGet('hugin_entity_graph_v1')),dashboard:safeParse(lsGet('hugin-dash-v1'))};
    download(pkg,'hugin-investigation-'+new Date().toISOString().slice(0,10)+'.json');
    toast(odCaseI18N('ext-invest-exported', 'Investigation package exported'),'success');
  };
  window.huginInvestImport=function(ev){
    var f=ev&&ev.target&&ev.target.files&&ev.target.files[0];if(!f)return;
    var r=new FileReader();
    r.onload=function(){try{
      var d=JSON.parse(r.result);if(!d||(d.app!=='HUGIN Investigation Package'&&d.app!=='hugin'))throw Error('format');
      if(d.sessions){try{if(typeof odSaveAllSessions==='function')odSaveAllSessions(d.sessions);else lsSet('od_sessions_v2',JSON.stringify({v:1,data:d.sessions}))}catch(e){lsSet('od_sessions_v2',JSON.stringify({v:1,data:d.sessions}))}}
      if(d.odCases)lsSet('od-cases',JSON.stringify(d.odCases));
      if(d.caseManagement)lsSet('hugin_case_management_v1',JSON.stringify(d.caseManagement));
      if(d.entityGraph)lsSet('hugin_entity_graph_v1',JSON.stringify(d.entityGraph));
      if(d.dashboard)lsSet('hugin-dash-v1',JSON.stringify(d.dashboard));
      if(d.link)lsSet(LINK_KEY,JSON.stringify(d.link));
      if(d.sessionNotes){var n=document.getElementById('session-notes');if(n)n.value=d.sessionNotes}
      toast(odCaseI18N('ext-invest-imported', 'Investigation package imported – reloading…'),'success');
      setTimeout(function(){location.reload()},1200);
    }catch(err){toast(odCaseI18N('ext-invest-import-fail', 'Could not import package'),'error')}try{ev.target.value=''}catch(e){}};
    r.readAsText(f);
  };
  window.huginSendToCase=function(text,url){
    text=String(text||'').trim();url=String(url||'').trim();
    if(!text&&!url){toast(odCaseI18N('case-nothing','Nothing to send'),'warn');return}
    try{
      var raw=safeParse(lsGet('hugin_case_management_v1'))||{version:1,cases:[]};
      var cases=raw.cases||[],L=getLink(),c=null;
      if(L.caseId)c=cases.find(function(x){return x.id===L.caseId});
      if(!c)c=cases.find(function(x){return x.status==='open'})||cases[0];
      if(!c){c={id:'case_'+Date.now().toString(36),title:'API finding',status:'open',priority:'normal',summary:'',owner:'',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),notes:[],links:[],findings:[]};cases.unshift(c);L.caseId=c.id;setLink(L)}
      c.findings=c.findings||[];c.findings.push({id:'entry_'+Date.now().toString(36),title:text.slice(0,180)||'API result',description:text,createdAt:new Date().toISOString()});
      if(url){c.links=c.links||[];c.links.push({id:'entry_'+Date.now().toString(36)+'l',title:text.slice(0,80)||'Source',url:url,createdAt:new Date().toISOString()})}
      c.updatedAt=new Date().toISOString();
      raw.cases=cases.map(function(x){return x.id===c.id?c:x});
      if(!cases.some(function(x){return x.id===c.id}))raw.cases.unshift(c);
      lsSet('hugin_case_management_v1',JSON.stringify(raw));
      if(typeof window.huginCaseRender==='function')window.huginCaseRender();
      try{if(typeof odCaseLog==='function')odCaseLog('API→case',text.slice(0,200),url)}catch(e){}
      toast(odCaseI18N('case-sent','Sent to case'),'success');
    }catch(e){toast(odCaseI18N('ext-case-save-fail', 'Could not save to case'),'warn')}
  };
  window.huginSendToGraph=function(text){
    text=String(text||'').trim();if(!text){toast(odCaseI18N('case-nothing','Nothing to send'),'warn');return}
    var type='other';
    if(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(text))type='ip';
    else if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))type='email';
    else if(/(?:[a-z0-9-]+\.)+[a-z]{2,}/i.test(text)&&text.indexOf(' ')===-1)type='domain';
    try{
      var d=safeParse(lsGet('hugin_entity_graph_v1'))||{version:1,nodes:[],edges:[]};
      d.nodes=d.nodes||[];var name=text.split(/\s+/)[0].slice(0,180);
      if(d.nodes.some(function(n){return String(n.name).toLowerCase()===name.toLowerCase()})){toast('The entity already exists','warn');return}
      d.nodes.push({id:'er_'+Date.now().toString(36),name:name,type:type,notes:'From API '+new Date().toISOString().slice(0,19),createdAt:new Date().toISOString()});
      lsSet('hugin_entity_graph_v1',JSON.stringify(d));
      if(typeof window.huginERRender==='function')window.huginERRender();
      toast(odCaseI18N('ext-graph-added', 'Added to connection graph'),'success');
    }catch(e){toast(odCaseI18N('ext-graph-add-fail', 'Could not add to graph'),'error')}
  };
  /* v9.368: external pages opened without a search term – LINK badge */
  var LINK_ONLY={dnsdumpster:1,leakcheck:1,viewdns:1,pimeyes:1,facecheck:1,search4faces:1,telemetr:1,libraryofleaks:1,namechk:1,deepseek:1,epieos:1,usersearch:1,onionsearchengine:1,tor66:1,hiddenwiki:1,torproject:1,marinetraffic:1,fleetmon:1,tornodes:1,ghunt:1,insecam:1};
  var DEAD_T={en:'Dead source (404/410)'};
  function deadTxt(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&DEAD_T[s])return DEAD_T[s];var e=document.getElementById('languageSelect');if(e&&DEAD_T[e.value])return DEAD_T[e.value];}catch(err){}return DEAD_T.en;}
  function badgeEngines(){
    var list=document.getElementById('search-engine-list');if(!list)return;
    var health=window.OD_ENGINE_HEALTH||{};
    list.querySelectorAll('.engine-btn[data-engine]').forEach(function(btn){
      var eng=btn.getAttribute('data-engine')||'';
      var dead=health[eng]==='MISSING';
      btn.classList.toggle('eng-dead',dead);
      var hb=btn.querySelector('.eng-health-badge');
      if(dead&&!hb){var h=document.createElement('span');h.className='eng-health-badge';h.textContent='✕';h.title=deadTxt();btn.appendChild(h);}
      else if(!dead&&hb){hb.remove();}
      if(btn.querySelector('.eng-type-badge'))return;
      var isApi=!!API_ENGINES[eng],isLink=!isApi&&!!LINK_ONLY[eng];
      btn.classList.add(isApi?'eng-api':(isLink?'eng-link-only':'eng-url-only'));
      var b=document.createElement('span');b.className='eng-type-badge';b.textContent=isApi?'API':(isLink?'LINK':'URL');
      /* v9.374: no native title on the badge – it gives an unstyled/transparent tooltip. The engine's own tooltip explains the type. */
      btn.appendChild(b);
    });
  }
  window.odEngBadgePaint=badgeEngines;
  function init(){badgeEngines();renderMeta()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* v9.544: generic action row ("To case", "To graph", "Copy") on every tool output.
   The row is added automatically so new tools get the same functions. */
(function () {
  'use strict';
  function t(k, f) { try { return (window.odCaseI18N ? window.odCaseI18N(k, f) : f) || f; } catch (e) { return f; } }
  function toolName(pre) {
    var card = pre.closest ? pre.closest('.card') : null;
    var head = card ? card.querySelector('h3, summary') : null;
    var name = head ? String(head.textContent || '').replace(/\s+/g, ' ').trim() : '';
    return (name || pre.id || 'Tool').slice(0, 60);
  }
  function mkBtn(cls, key, fallback) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-secondary btn-sm ' + cls;
    b.textContent = t(key, fallback);
    b.setAttribute('data-case-title-key', key);
    return b;
  }
  function firstIndicator(txt) {
    var s = String(txt || '');
    var m = s.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/) || s.match(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/i);
    return m ? m[0] : (s.split('\n').filter(function (l) { return l.trim(); })[0] || '').trim().slice(0, 200);
  }
  function switchTo(id) {
    try { if (typeof window.odSwitchTab === 'function') window.odSwitchTab(id); } catch (e) {}
  }
  function fill(id, value) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.value = value;
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
    return true;
  }
  function sendToGeo(txt) {
    var v = firstIndicator(txt);
    if (!v) { toast(t('case-nothing', 'Nothing to send'), 'warn'); return false; }
    fill('gt-input', v);
    switchTo('geo-tab');
    toast(t('case-geo-sent', 'Sent to Geo') + ': ' + v, 'success');
    return true;
  }
  function sendToDork(txt) {
    var v = String(txt || '').split('\n').filter(function (l) { return l.trim(); }).slice(0, 8).join('\n').slice(0, 500);
    if (!v) { toast(t('case-nothing', 'Nothing to send'), 'warn'); return false; }
    fill('dork-quick', v);
    switchTo('generator-tab');
    toast(t('case-dork-sent', 'Sent to Dork Generator'), 'success');
    return true;
  }
  function sendToNewCase(txt) {
    var v = firstIndicator(txt);
    if (!v) { toast(t('case-nothing', 'Nothing to send'), 'warn'); return false; }
    if (typeof window.huginCaseImportIndicators !== 'function') { toast('Case management unavailable', 'warn'); return false; }
    try {
      window.huginCaseImportIndicators([{ type: 'other', value: v, title: 'From tool output', summary: String(txt || '').slice(0, 500) }], { source: 'Send-to bus', tag: 'inbox', title: 'Tool inbox', caseSummary: 'Indicators sent from tool outputs.' });
      toast('Sent to a new case', 'success');
      return true;
    } catch (e) { toast('Could not create case', 'warn'); return false; }
  }
  window.odSendTo = function (target, value, opts) {
    switch (String(target || '')) {
      case 'geo': return sendToGeo(value);
      case 'dork': return sendToDork(value);
      case 'case': return window.huginSendToCase(value) || true;
      case 'graph': return window.huginSendToGraph(value) || true;
      case 'newcase': return sendToNewCase(value);
      case 'nodes': return typeof window.odSendOriginalToNodes === 'function' ? !!window.odSendOriginalToNodes({ text: String(value || ''), element: opts && opts.element ? opts.element : null, autoOpen: true }) : false;
      default: return false;
    }
  };
  function slug(v) { return String(v || 'output').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'output'; }
  function download(name, content, mime) {
    try {
      if (typeof window.gtDownload === 'function') { window.gtDownload(name, content, mime); return true; }
    } catch (e) {}
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([content], { type: mime }));
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 1500);
      return true;
    } catch (e2) { return false; }
  }
  function copyText(txt) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(function () { return true; }, function () { return false; });
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Promise.resolve(ok);
    } catch (e2) { return Promise.resolve(false); }
  }
  function attach(root) {
    (root || document).querySelectorAll('pre[id$="-out"], pre#gt-details, div[id$="-out"]').forEach(function (pre) {
      if (pre.dataset.caseBtn || pre.id === 'gt-batch-out' || pre.id === 'up-out') return;
      pre.dataset.caseBtn = '1';
      var row = document.createElement('div');
      row.className = 'od-tool-out-actions';
      var send = mkBtn('od-case-send-btn', 'case-send', 'To case');
      var graph = mkBtn('od-case-graph-btn', 'case-graph', 'To graph');
      var copy = mkBtn('od-case-copy-btn', 'trustCopy', 'Copy');
      var csvBtn = mkBtn('od-case-csv-btn', 'exportCsv', 'CSV');
      var jsonBtn = mkBtn('od-case-json-btn', 'exportJson', 'JSON');
      var crossBtn = mkBtn('od-case-cross-btn', 'btn-crosscheck', 'Check in cases');
      crossBtn.addEventListener('click', function () {
        var txt = String(pre.textContent || '').trim();
        if (!txt) { if (window.odToast) odToast(t('case-nothing', 'Nothing to send'), 'warn'); return; }
        if (window.odCaseCrossCheck) window.odCaseCrossCheck(txt.slice(0, 4000));
      });
      var geoBtn = mkBtn('od-case-geo-btn', 'case-geo', 'To Geo');
      geoBtn.removeAttribute('data-case-title-key');
      geoBtn.title = 'Send the first indicator to the Geo tab';
      geoBtn.addEventListener('click', function () { sendToGeo(pre.textContent || ''); });
      var newCaseBtn = mkBtn('od-case-newcase-btn', 'case-newcase', 'New case');
      newCaseBtn.removeAttribute('data-case-title-key');
      newCaseBtn.title = 'Send to a new case';
      newCaseBtn.addEventListener('click', function () { sendToNewCase(pre.textContent || ''); });
      var dorkBtn = mkBtn('od-case-dork-btn', 'case-dork', 'To Dork');
      dorkBtn.removeAttribute('data-case-title-key');
      dorkBtn.title = 'Send the output to the Dork Generator';
      dorkBtn.addEventListener('click', function () { sendToDork(pre.textContent || ''); });
      var nodesBtn = mkBtn('od-case-nodes-btn', 'case-nodes', 'Send to Nodes');
      nodesBtn.removeAttribute('data-case-title-key');
      nodesBtn.title = 'Send this output to the matching Hugin Nodes module';
      nodesBtn.addEventListener('click', function () {
        var txt = String(pre.textContent || '').trim();
        if (!txt) { if (window.odToast) odToast(t('case-nothing', 'Nothing to send'), 'warn'); return; }
        if (typeof window.odSendOriginalToNodes === 'function') window.odSendOriginalToNodes({ text: txt, element: pre, autoOpen: true });
        else if (window.odToast) odToast('Hugin Nodes bridge is not ready', 'warn');
      });
      send.addEventListener('click', function () {
        var txt = String(pre.textContent || '').trim();
        if (!txt) { if (window.odToast) odToast(t('case-nothing', 'Nothing to send'), 'warn'); return; }
        var first = txt.split('\n')[0].slice(0, 200);
        var ok = false;
        try { ok = window.huginCaseCapture ? window.huginCaseCapture(toolName(pre), first, txt.slice(0, 9000), '', true) : false; } catch (e) { ok = false; }
        if (window.odToast) odToast(ok ? t('case-sent', 'Sent to case') : t('ext-case-save-fail', 'Could not save to case'), ok ? 'success' : 'warn');
      });
      graph.addEventListener('click', function () {
        var txt = String(pre.textContent || '').trim();
        if (!txt) { if (window.odToast) odToast(t('case-nothing', 'Nothing to send'), 'warn'); return; }
        var first = txt.split('\n').filter(function (l) { return l.trim(); })[0] || txt;
        try { if (window.huginSendToGraph) window.huginSendToGraph(first.trim()); } catch (e) {}
      });
      copy.addEventListener('click', function () {
        var txt = String(pre.textContent || '').trim();
        if (!txt) { if (window.odToast) odToast(t('case-nothing', 'Nothing to send'), 'warn'); return; }
        copyText(txt).then(function (ok) {
          if (window.odToast) odToast(ok ? t('outCopied', 'Result copied') : t('ext-case-save-fail', 'Could not save to case'), ok ? 'success' : 'warn');
        });
      });
      csvBtn.addEventListener('click', function () {
        var txt = String(pre.textContent || '').trim();
        if (!txt) { if (window.odToast) odToast(t('case-nothing', 'Nothing to send'), 'warn'); return; }
        var csv = 'line\n' + txt.split('\n').map(function (l) { return '"' + l.replace(/"/g, '""') + '"'; }).join('\n');
        var name = 'hugin-' + slug(toolName(pre)) + '-' + new Date().toISOString().slice(0, 10) + '.csv';
        if (download(name, csv, 'text/csv;charset=utf-8')) { if (window.odToast) odToast(t('exportDone', 'Exported') + ': ' + name, 'success'); }
      });
      jsonBtn.addEventListener('click', function () {
        var txt = String(pre.textContent || '').trim();
        if (!txt) { if (window.odToast) odToast(t('case-nothing', 'Nothing to send'), 'warn'); return; }
        var data = { tool: toolName(pre), exportedAt: new Date().toISOString(), text: txt };
        var name = 'hugin-' + slug(toolName(pre)) + '-' + new Date().toISOString().slice(0, 10) + '.json';
        if (download(name, JSON.stringify(data, null, 2), 'application/json')) { if (window.odToast) odToast(t('exportDone', 'Exported') + ': ' + name, 'success'); }
      });
      row.appendChild(send); row.appendChild(graph); row.appendChild(geoBtn); row.appendChild(dorkBtn); row.appendChild(nodesBtn); row.appendChild(newCaseBtn); row.appendChild(copy); row.appendChild(csvBtn); row.appendChild(jsonBtn); row.appendChild(crossBtn);
      pre.parentNode.insertBefore(row, pre);
    });
  }
  function once() { attach(document); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', once); else once();
  var pending = false;
  try {
    new MutationObserver(function () {
      if (pending) return; pending = true;
      setTimeout(function () { pending = false; attach(document); }, 300);
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  var ls = document.getElementById('languageSelect');
  if (ls) ls.addEventListener('change', function () {
    document.querySelectorAll('.od-tool-out-actions').forEach(function (row) {
      var b = row.querySelector('.od-case-send-btn'); if (b) b.textContent = t('case-send', 'To case');
      b = row.querySelector('.od-case-graph-btn'); if (b) b.textContent = t('case-graph', 'To graph');
      b = row.querySelector('.od-case-copy-btn'); if (b) b.textContent = t('trustCopy', 'Copy');
      b = row.querySelector('.od-case-nodes-btn'); if (b) b.textContent = t('case-nodes', 'Send to Nodes');
    });
  });
})();
