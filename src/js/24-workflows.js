/* HUGIN workflows: playbooks, evidence library with provenance and graph pivot */
(function(){
  'use strict';
  var PBK='hugin_playbooks_v1',EVK='hugin_evidence_library_v1',GK='hugin_entity_graph_v1';
  var $=function(id){return document.getElementById(id);};
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function toast(m,t){try{if(window.odToast)window.odToast(String(m),t||'success');}catch(e){}}
  function now(){return new Date().toISOString();}
  function readJson(k,def){try{var d=JSON.parse(localStorage.getItem(k)||'null');return d&&typeof d==='object'?d:def;}catch(e){return def;}}
  function writeJson(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){toast('Local storage is full or blocked','warn');return false;}}
  function copyText(txt){try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(txt).then(function(){return true;},function(){return false;});}catch(e){}try{var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var ok=document.execCommand('copy');ta.remove();return Promise.resolve(ok);}catch(e){return Promise.resolve(false);}}
  function download(name,text,mime){try{var b=new Blob([text],{type:mime||'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){try{URL.revokeObjectURL(u);}catch(e){}},1500);}catch(e){}}
  async function sha256Hex(text){if(!(window.crypto&&window.crypto.subtle))return '';var buf=new TextEncoder().encode(String(text||''));var digest=await crypto.subtle.digest('SHA-256',buf);return Array.prototype.map.call(new Uint8Array(digest),function(b){return ('0'+b.toString(16)).slice(-2);}).join('');}
  function enc(v){return encodeURIComponent(String(v==null?'':v));}
  function engineUrl(engine,q){try{if(typeof window.buildEngineUrl==='function'){var u=window.buildEngineUrl(engine,q);if(u)return u;}}catch(e){}return 'https://www.google.com/search?q='+enc(q);}
  function openUrl(url){try{window.open(url,'_blank','noopener,noreferrer');}catch(e){}}
  function activeCaseId(){try{return window.huginCaseActiveId?window.huginCaseActiveId():null;}catch(e){return null;}}

  /* ===== Playbooks ===== */
  var PB={
    email:{label:'Email',steps:[
      {t:'Breach check (HIBP)',u:'https://haveibeenpwned.com/account/{v}'},
      {t:'Email reputation (EmailRep)',u:'https://emailrep.io/{v}'},
      {t:'Gravatar profile',engine:'gravatar'},
      {t:'Google dork: exact address',engine:'google',dork:'"{v}"'},
      {t:'GitHub code search',engine:'github'},
      {t:'Google dork: pastes and files',engine:'google',dork:'"{v}" (site:pastebin.com OR filetype:pdf)'}
    ]},
    domain:{label:'Domain',steps:[
      {t:'Certificate transparency (crt.sh)',engine:'crtsh'},
      {t:'Shodan host search',engine:'shodan'},
      {t:'SecurityTrails DNS',engine:'securitytrails'},
      {t:'URLScan search',engine:'urlscan'},
      {t:'Wayback Machine',engine:'wayback'},
      {t:'Google dork: site',engine:'google',dork:'site:{v} -site:www.{v}'}
    ]},
    username:{label:'Username',steps:[
      {t:'Google dork: profiles',engine:'google',dork:'"{v}" (site:github.com OR site:reddit.com OR site:x.com)'},
      {t:'GitHub user',engine:'githubuser',strip:true},
      {t:'IDCrawl username',engine:'idcrawl',strip:true},
      {t:'WhatsMyName',engine:'whatsmyname',strip:true},
      {t:'Reddit search',engine:'reddit',strip:true}
    ]},
    ip:{label:'IP',steps:[
      {t:'Shodan host',engine:'shodan'},
      {t:'Censys host',engine:'censys'},
      {t:'AbuseIPDB',engine:'abuseipdb'},
      {t:'IPinfo',engine:'ipinfo'},
      {t:'VirusTotal',engine:'virustotal'},
      {t:'AlienVault OTX',engine:'otx'},
      {t:'GreyNoise',engine:'greynoise'}
    ]},
    org:{label:'Organisation',steps:[
      {t:'Google dork: company',engine:'google',dork:'"{v}" (site:linkedin.com OR site:sec.gov OR site:opencorporates.com)'},
      {t:'OpenCorporates',engine:'opencorporates'},
      {t:'OpenSanctions',engine:'opensanctions'},
      {t:'GLEIF LEI',engine:'gleif'},
      {t:'CourtListener',engine:'courtlistener'},
      {t:'SEC EDGAR',engine:'edgar'},
      {t:'Aleph (OCCRP)',engine:'aleph'}
    ]}
  };
  function stepQuery(step,target){var q=String(target||'');if(step.strip)q=q.replace(/^@/,'');return step.dork?step.dork.replace(/\{v\}/g,q):q;}
  function stepUrl(step,target){if(step.u)return step.u.replace(/\{v\}/g,enc(target));return engineUrl(step.engine||'google',stepQuery(step,target));}
  function readPb(){var d=readJson(PBK,{runs:[]});if(!Array.isArray(d.runs))d.runs=[];return d;}
  function savePb(d){if(d.runs.length>40)d.runs.length=40;return writeJson(PBK,d);}
  function currentPbRun(){var d=readPb();if(window._odPbRunId){var r=d.runs.find(function(x){return x.id===window._odPbRunId;});if(r)return r;}var cid=activeCaseId();return d.runs.find(function(x){return x.caseId===cid;})||d.runs[0]||null;}
  function autoTarget(){
    var g=readJson(GK,{nodes:[]}),n=(g.nodes||[])[0];if(n&&n.name&&['email','domain','ip','person','org'].indexOf(n.type)>=0)return n.name;
    try{var t0=$('dork-quick');if(t0&&t0.value.trim())return t0.value.trim();}catch(e){}
    try{var o=$('dork-output');if(o&&o.hasAttribute('data-active')){var l=String(o.textContent||'').trim().split('\n')[0].replace(/^.*?:\s*/,'').slice(0,160);if(l)return l;}}catch(e){}
    return '';
  }
  window.huginPlaybookTypes=function(){return Object.keys(PB);};
  window.huginPlaybookRun=function(){
    var typeEl=$('od-pb-type'),targetEl=$('od-pb-target');
    var type=typeEl?String(typeEl.value||'email'):'email';if(!PB[type])type='email';
    var target=targetEl?String(targetEl.value||'').trim():'';
    if(!target){target=autoTarget();if(target&&targetEl)targetEl.value=target;}
    if(!target){toast('Enter a target first','warn');return null;}
    var pb=PB[type],ts=now();
    var steps=pb.steps.map(function(s,i){return {i:i,title:s.t,engine:s.engine||'',url:stepUrl(s,target),done:false,doneAt:null};});
    var detail='Playbook: '+pb.label+'\nTarget: '+target+'\nSteps:\n'+steps.map(function(s,i){return (i+1)+'. '+s.title+' — '+s.url;}).join('\n');
    try{if(window.huginCaseCapture)window.huginCaseCapture('Playbook '+pb.label,target,detail,'',true);}catch(e){}
    var run={id:'pb_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6),caseId:activeCaseId(),type:type,label:pb.label,target:target,createdAt:ts,updatedAt:ts,steps:steps};
    var d=readPb();d.runs.unshift(run);savePb(d);window._odPbRunId=run.id;
    window.huginEvidenceSave({title:'Playbook '+pb.label+' — '+target,tool:'Playbook '+pb.label,text:detail,url:'',kind:'playbook'});
    window.huginPlaybookRender();toast('Playbook started: '+pb.label+' ('+steps.length+' steps)','success');return run;
  };
  window.huginPlaybookToggle=function(id,idx,done){
    var d=readPb(),run=d.runs.find(function(x){return x.id===id;});if(!run)return false;
    var step=run.steps[idx];if(!step)return false;
    step.done=!!done;step.doneAt=step.done?now():null;run.updatedAt=now();
    if(step.done){
      var detail='Step: '+step.title+'\nTarget: '+run.target+'\nURL: '+step.url;
      try{if(window.huginCaseCapture)window.huginCaseCapture('Playbook '+run.label,run.target,detail,step.url,true);}catch(e){}
      window.huginEvidenceSave({title:'Playbook step: '+step.title,tool:'Playbook '+run.label,text:detail,url:step.url,kind:'playbook-step'});
    }
    if(run.steps.every(function(s){return s.done;})&&!run.completedAt){run.completedAt=now();savePb(d);toast('Playbook complete: '+run.label+' — '+run.target,'success');}
    else savePb(d);
    window.huginPlaybookRender();return true;
  };
  window.huginPlaybookOpen=function(id,idx){
    var d=readPb(),run=d.runs.find(function(x){return x.id===id;});if(!run)return '';
    var step=run.steps[idx];if(!step)return '';
    openUrl(step.url);if(!step.done)window.huginPlaybookToggle(id,idx,true);
    return step.url;
  };
  window.huginPlaybookNext=function(id){
    var d=readPb(),run=d.runs.find(function(x){return x.id===id;});if(!run)return '';
    var i=-1;run.steps.some(function(s,j){if(!s.done){i=j;return true;}return false;});
    if(i<0){toast('All playbook steps are complete','success');return '';}
    return window.huginPlaybookOpen(id,i);
  };
  window.huginPlaybookReset=function(id){
    var d=readPb(),run=d.runs.find(function(x){return x.id===id;});if(!run)return false;
    run.steps.forEach(function(s){s.done=false;s.doneAt=null;});delete run.completedAt;run.updatedAt=now();savePb(d);window.huginPlaybookRender();toast('Playbook reset','success');return true;
  };
  window.huginPlaybookRender=function(){
    var box=$('od-pb-run-box');if(!box)return;
    var cnt=$('od-pb-count');if(cnt)cnt.textContent=String(Object.keys(PB).length);
    var run=currentPbRun();
    if(!run){box.innerHTML='<div class="od-pb-empty">Choose a target type, enter a target and run a playbook. Steps open in new tabs and completed steps are captured to the case automatically.</div>';return;}
    var done=run.steps.filter(function(s){return s.done;}).length,total=run.steps.length,pct=total?Math.round(done*100/total):0;
    var html='<div class="od-pb-run" data-pb-run="'+esc(run.id)+'"><div class="od-pb-head"><div><strong>'+esc(run.label||run.type)+' · '+esc(run.target)+'</strong><small>'+esc(new Date(run.createdAt).toLocaleString())+'</small></div><div class="od-pb-actions"><button type="button" class="btn btn-primary btn-sm" data-pb-act="next">Open next step</button><button type="button" class="btn btn-secondary btn-sm" data-pb-act="reset">Reset</button></div></div>';
    html+='<div class="od-pb-progress"><div class="od-pb-bar" role="progressbar" aria-label="Playbook progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></div><span>'+done+'/'+total+'</span></div><ol class="od-pb-steps">';
    run.steps.forEach(function(s,i){
      html+='<li class="od-pb-step'+(s.done?' done':'')+'"><label class="od-pb-check"><input type="checkbox" data-pb-step="'+i+'"'+(s.done?' checked':'')+'><span>'+esc(s.title)+'</span></label><div class="od-pb-step-meta">'+(s.engine?'<span class="od-pb-eng">'+esc(s.engine)+'</span>':'')+'<button type="button" class="btn btn-secondary btn-sm" data-pb-open="'+i+'">Open ↗</button></div></li>';
    });
    html+='</ol>';
    if(run.completedAt)html+='<div class="od-pb-done">✓ Playbook complete — all steps captured to the case and evidence library.</div>';
    box.innerHTML=html+'</div>';
  };

  /* ===== Evidence library ===== */
  function readEv(){var d=readJson(EVK,{items:[]});if(!Array.isArray(d.items))d.items=[];return d;}
  function saveEvStore(d){if(d.items.length>200)d.items.length=200;return writeJson(EVK,d);}
  function shortUrl(u){var s=String(u||'').replace(/^https?:\/\//i,'');return s.length>42?s.slice(0,40)+'…':s;}
  function evDate(v){try{return new Date(v).toLocaleString();}catch(e){return String(v||'');}}
  window.huginEvidenceList=function(){return readEv().items.slice();};
  window.huginEvidenceSave=async function(rec){
    rec=rec||{};var text=String(rec.text!=null?rec.text:(rec.detail!=null?rec.detail:''));
    if(!text.trim())return null;
    var sha=rec.sha256||await sha256Hex(text);
    var tool=String(rec.tool||rec.engine||rec.source||'tool').slice(0,80),url=String(rec.url||'').slice(0,900);
    var d=readEv();
    var dup=d.items.find(function(x){return x.sha256===sha&&x.tool===tool&&(x.url||'')===url;});
    var caseId=rec.caseId||activeCaseId()||null;
    if(dup){if(!dup.caseId&&caseId){dup.caseId=caseId;saveEvStore(d);}return dup;}
    var item={id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:String(rec.title||tool||'Tool result').slice(0,180),tool:tool,engine:String(rec.engine||tool).slice(0,80),url:url,capturedAt:rec.capturedAt||now(),sha256:sha,size:text.length,text:text.slice(0,20000),kind:String(rec.kind||'tool-output').slice(0,40),tags:Array.isArray(rec.tags)?rec.tags.slice(0,10):[],caseId:caseId};
    d.items.unshift(item);saveEvStore(d);window.huginEvidenceRender();return item;
  };
  window.huginEvidenceRender=function(){
    var list=$('od-ev-list');if(!list)return;
    var d=readEv(),cnt=$('od-ev-count');if(cnt)cnt.textContent=String(d.items.length);
    var f=$('od-ev-filter'),q=String(f?f.value:'').toLowerCase().trim();
    var items=d.items.filter(function(x){return !q||((x.title||'')+' '+(x.tool||'')+' '+(x.url||'')+' '+(x.sha256||'')+' '+(x.tags||[]).join(' ')).toLowerCase().indexOf(q)!==-1;});
    if(!items.length){list.innerHTML='<div class="od-ev-empty">'+(d.items.length?'No evidence matches this filter.':'No evidence saved yet. Tool results captured to a case land here automatically, or use the Evidence button under any tool output.')+'</div>';return;}
    list.innerHTML=items.map(function(x){
      var urlHtml=/^https?:\/\//i.test(x.url||'')?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(shortUrl(x.url))+'</a>':'';
      return '<div class="od-ev-item" data-ev-id="'+esc(x.id)+'"><div class="od-ev-head"><strong>'+esc(x.title)+'</strong><span class="od-ev-tool">'+esc(x.tool)+'</span></div><div class="od-ev-meta"><span>'+esc(evDate(x.capturedAt))+'</span><code title="'+esc(x.sha256)+'">SHA-256 '+esc(String(x.sha256||'').slice(0,16))+'…</code>'+urlHtml+'</div><details class="od-ev-details"><summary>Content preview</summary><pre class="od-ev-text">'+esc(String(x.text||'').slice(0,1200))+'</pre></details><div class="od-ev-actions"><button type="button" class="btn btn-primary btn-sm" data-ev-act="attach">Attach to case</button><button type="button" class="btn btn-secondary btn-sm" data-ev-act="copy">Copy</button><button type="button" class="btn btn-secondary btn-sm" data-ev-act="verify">Verify</button><button type="button" class="btn btn-secondary btn-sm" data-ev-act="delete">Delete</button></div></div>';
    }).join('');
  };
  window.huginEvidenceCopy=function(id){
    var item=readEv().items.find(function(x){return x.id===id;});if(!item)return;
    copyText(item.text||'').then(function(ok){toast(ok?'Evidence copied':'Copy failed',ok?'success':'warn');});
  };
  window.huginEvidenceVerify=async function(id){
    var item=readEv().items.find(function(x){return x.id===id;});if(!item)return false;
    try{var h=await sha256Hex(item.text||'');var ok=h===item.sha256;toast((ok?'SHA-256 verified: ':'SHA-256 mismatch: ')+String(item.sha256||'').slice(0,16)+'…',ok?'success':'error');return ok;}catch(e){toast('Verify failed','error');return false;}
  };
  window.huginEvidenceDelete=function(id){
    var d=readEv();var before=d.items.length;d.items=d.items.filter(function(x){return x.id!==id;});if(d.items.length===before)return false;
    saveEvStore(d);window.huginEvidenceRender();toast('Evidence deleted','success');return true;
  };
  window.huginEvidenceAttach=async function(id){
    var d=readEv(),item=d.items.find(function(x){return x.id===id;});if(!item){toast('Evidence not found','warn');return false;}
    var ok=false;try{ok=window.huginCaseAttachEvidence?await window.huginCaseAttachEvidence(item):false;}catch(e){}
    if(ok){item.attachedAt=now();item.caseId=activeCaseId();saveEvStore(d);toast('Evidence attached to case','success');window.huginEvidenceRender();}
    return ok;
  };
  window.huginEvidenceExport=function(){
    var d=readEv();download('hugin-evidence-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({app:'HUGIN Evidence Library',version:1,exportedAt:now(),items:d.items},null,2),'application/json');toast('Evidence library exported','success');
  };
  function augmentBars(){
    document.querySelectorAll('.od-tool-out-actions').forEach(function(row){
      if(row.querySelector('.od-ev-save-btn'))return;
      var pre=row.nextElementSibling;if(!pre||!/^(PRE|DIV)$/.test(pre.tagName))return;
      var b=document.createElement('button');b.type='button';b.className='btn btn-secondary btn-sm od-ev-save-btn';b.textContent='Evidence';b.title='Save result to evidence library with SHA-256 provenance';
      b.addEventListener('click',function(){
        var txt=String(pre.textContent||'').trim();if(!txt){toast('Nothing to save','warn');return;}
        var card=pre.closest('.card'),head=card?card.querySelector('h3, summary'):null;
        var tool=((head?head.textContent:pre.id)||'Tool').replace(/\s+/g,' ').trim().slice(0,60);
        var url='';try{var inp=card?card.querySelector('input[type=url],input[id*="url"]'):null;if(inp&&/^https?:\/\//i.test(inp.value||''))url=inp.value.trim();}catch(e){}
        window.huginEvidenceSave({title:tool+' output',tool:tool,url:url,text:txt,kind:'tool-output'}).then(function(item){if(item)toast('Saved to evidence library · '+String(item.sha256||'').slice(0,12)+'…','success');});
      });
      row.appendChild(b);
    });
  }
  (function(){
    var orig=window.huginCaseCapture;if(typeof orig!=='function')return;
    window.huginCaseCapture=function(origin,term,detail,url,force){
      var res=orig.apply(this,arguments);
      if(res){var txt=String(detail==null?'':detail);if(txt.trim()){try{window.huginEvidenceSave({title:(String(origin||'Capture')+' → '+String(term||'')).slice(0,180),tool:String(origin||'capture'),url:String(url||''),text:txt,kind:'case-capture'});}catch(e){}}}
      return res;
    };
  })();

  /* ===== Graph pivot ===== */
  var PIVOT={
    email:['google','hibp','emailrep','gravatar','github'],
    domain:['crtsh','shodan','securitytrails','urlscan','virustotal','wayback','google'],
    ip:['shodan','censys','abuseipdb','ipinfo','virustotal','otx','greynoise'],
    person:['google','github','idcrawl','whatsmyname','reddit'],
    org:['google','opencorporates','opensanctions','gleif','courtlistener','edgar','aleph'],
    other:['google','shodan','crtsh','github']
  };
  var ENGINE_LABELS={google:'Google',github:'GitHub',githubuser:'GitHub',crtsh:'crt.sh',shodan:'Shodan',securitytrails:'SecurityTrails',urlscan:'URLScan',virustotal:'VirusTotal',wayback:'Wayback',hibp:'HIBP',emailrep:'EmailRep',gravatar:'Gravatar',abuseipdb:'AbuseIPDB',ipinfo:'IPinfo',otx:'OTX',greynoise:'GreyNoise',idcrawl:'IDCrawl',whatsmyname:'WhatsMyName',reddit:'Reddit',opencorporates:'OpenCorporates',opensanctions:'OpenSanctions',gleif:'GLEIF',courtlistener:'CourtListener',edgar:'EDGAR',aleph:'Aleph'};
  function typeName(t){return ({person:'Person',domain:'Domain',ip:'IP address',email:'Email',org:'Organisation',other:'Other'})[t]||'Other';}
  function engineLabel(e){return ENGINE_LABELS[e]||e;}
  function pivotEngines(t){return PIVOT[t]||PIVOT.other;}
  function pivotDorks(node){
    var v=String(node&&node.name||''),t=node&&node.type||'other',out=[];
    if(t==='email'){var dom=v.split('@')[1]||'';out.push('"'+v+'"');out.push('"'+v+'" -site:facebook.com');if(dom)out.push('site:'+dom+' "'+(v.split('@')[0]||'')+'"');out.push('"'+v+'" (site:pastebin.com OR filetype:pdf)');}
    else if(t==='domain'){out.push('site:'+v);out.push('site:'+v+' -site:www.'+v);out.push('site:'+v+' (filetype:pdf OR filetype:xlsx OR filetype:doc)');out.push('"'+v+'" "password" OR "api"');}
    else if(t==='ip'){out.push('"'+v+'"');out.push('"'+v+'" (server OR login OR api)');out.push('"'+v+'" filetype:log');}
    else if(t==='org'){out.push('"'+v+'"');out.push('"'+v+'" (site:sec.gov OR site:linkedin.com OR site:opencorporates.com)');out.push('"'+v+'" "beneficial owner"');out.push('"'+v+'" filetype:pdf');}
    else{out.push('"'+v+'"');out.push('"'+v+'" (site:github.com OR site:linkedin.com OR site:x.com)');out.push('"'+v+'" (filetype:pdf OR filetype:txt)');if(!/^@/.test(v))out.push('"@'+v+'"');}
    return out.slice(0,4);
  }
  var RX_EMAIL=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  var RX_IP=/\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
  var RX_URL=/https?:\/\/[^\s<>"']+/gi;
  var RX_DOMAIN=/\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}\b/gi;
  var RX_HANDLE=/(?:^|[\s(])@[A-Za-z0-9_]{2,30}/g;
  function pivotCandidates(node){
    var out=[],seen={},name=String(node&&node.name||'').toLowerCase();
    if(!name)return out;
    var g=readJson(GK,{nodes:[]});(g.nodes||[]).forEach(function(n){if(n&&n.name)seen[String(n.name).toLowerCase()]=1;});
    seen[name]=1;
    function add(type,value){value=String(value||'').trim().replace(/^www\./i,'');if(!value||value.length<2)return;var k=value.toLowerCase();if(seen[k])return;seen[k]=1;out.push({type:type,value:value});}
    if((node.type||'')==='email'){var d=String(node.name||'').split('@')[1];if(d)add('domain',d);}
    var texts=[String(node.notes||'')];
    try{var c=window.huginCaseActive&&window.huginCaseActive();if(c){
      (c.findings||[]).forEach(function(f){
        var blob=[f.title,f.value,f.description,f.source,f.url].filter(Boolean).join(' ');
        if(blob.toLowerCase().indexOf(name)!==-1){
          texts.push(blob);
          if(f.value&&['email','domain','ip','org','person'].indexOf(f.type)!==-1)add(f.type,f.value);
          else if(f.value&&['crypto','hash','phone'].indexOf(f.type)!==-1)add('other',f.value);
        }
      });
      (c.notes||[]).forEach(function(n){if(String(n.text||'').toLowerCase().indexOf(name)!==-1)texts.push(String(n.text||''));});
      (c.links||[]).forEach(function(l){var blob=[l.title,l.url].filter(Boolean).join(' ');if(blob.toLowerCase().indexOf(name)!==-1){texts.push(blob);try{add('domain',new URL(l.url).hostname);}catch(e){}}});
    }}catch(e){}
    var text=texts.join('\n'),m;
    (text.match(RX_EMAIL)||[]).forEach(function(v){add('email',v);});
    (text.match(RX_IP)||[]).forEach(function(v){var p=v.split('.');if(p.every(function(x){return +x<=255;}))add('ip',v);});
    (text.match(RX_URL)||[]).forEach(function(v){try{add('domain',new URL(v.replace(/[),.;]+$/,'')).hostname);}catch(e){}});
    (text.match(RX_DOMAIN)||[]).forEach(function(v){if(!/\.(?:png|jpe?g|gif|webp|pdf|html?|js|css|json|xml|txt)$/i.test(v))add('domain',v);});
    (text.match(RX_HANDLE)||[]).forEach(function(v){var h=v.replace(/^[\s(]*/,'');if(h.length>1)add('person',h);});
    return out.slice(0,24);
  }
  window.huginGraphPivotCandidates=function(){var n=window.huginERSelected?window.huginERSelected():null;return n?pivotCandidates(n):[];};
  window.huginGraphPivotEngines=function(t){return pivotEngines(t||'other').slice();};
  window.huginGraphPivotDorks=function(nodeId){var n=window.huginERNode?window.huginERNode(nodeId):(window.huginERSelected?window.huginERSelected():null);return n?pivotDorks(n):[];};
  function ensurePivotCard(){
    var col=document.querySelector('#er-map-tab .er-side-col');if(!col)return null;
    var card=$('er-pivot-card');
    if(!card){card=document.createElement('div');card.id='er-pivot-card';card.className='card er-pivot-card';card.hidden=true;var pslot=document.querySelector('[data-od-hub-slot="er-pivot-card"]');if(pslot)pslot.appendChild(card);else{var detail=col.querySelector('.er-detail-card');if(detail&&detail.parentNode===col)detail.insertAdjacentElement('afterend',card);else col.appendChild(card);}
      card.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('button'):null;if(!b)return;var act=b.getAttribute('data-pivot-act'),nid=b.getAttribute('data-node-id')||'';if(act==='lookup')window.huginGraphPivotLookup(nid,b.getAttribute('data-pivot-val'));else if(act==='expand')window.huginGraphPivotExpand(nid);else if(act==='dork-use')window.huginGraphPivotDork(nid,Number(b.getAttribute('data-dork-i')||0),'use');else if(act==='dork-copy')window.huginGraphPivotDork(nid,Number(b.getAttribute('data-dork-i')||0),'copy');});
    }
    return card;
  }
  window.huginGraphPivotRender=function(){
    var card=ensurePivotCard();if(!card)return;
    var node=window.huginERSelected?window.huginERSelected():null;
    if(!node){card.hidden=true;card.innerHTML='';return;}
    var nid=esc(node.id),type=node.type||'other',engines=pivotEngines(type),dorks=pivotDorks(node),cands=pivotCandidates(node);
    var h='<div class="er-pivot-head"><h3>Graph pivot</h3><span class="er-pivot-type">'+esc(typeName(type))+'</span></div><div class="er-pivot-target"><code>'+esc(node.name)+'</code></div>';
    h+='<div class="er-pivot-sec"><div class="er-pivot-lbl">Run additional lookups</div><div class="er-pivot-btns">'+engines.map(function(e){return '<button type="button" class="btn btn-secondary btn-sm er-pivot-btn" data-pivot-act="lookup" data-node-id="'+nid+'" data-pivot-val="'+esc(e)+'">'+esc(engineLabel(e))+' ↗</button>';}).join('')+'</div></div>';
    h+='<div class="er-pivot-sec"><div class="er-pivot-lbl">Generate dorks</div><ul class="er-pivot-dorks">'+dorks.map(function(d,i){return '<li><code>'+esc(d)+'</code><div><button type="button" class="btn btn-secondary btn-sm" data-pivot-act="dork-use" data-node-id="'+nid+'" data-dork-i="'+i+'">Use</button><button type="button" class="btn btn-secondary btn-sm" data-pivot-act="dork-copy" data-node-id="'+nid+'" data-dork-i="'+i+'">Copy</button></div></li>';}).join('')+'</ul></div>';
    h+='<div class="er-pivot-sec"><div class="er-pivot-lbl">Expand graph</div><button type="button" class="btn btn-primary btn-sm" data-pivot-act="expand" data-node-id="'+nid+'">Expand related entities ('+cands.length+')</button>';
    if(cands.length)h+='<div class="er-pivot-cands">'+cands.slice(0,6).map(function(c){return '<span>'+esc(c.type)+': '+esc(c.value)+'</span>';}).join('')+(cands.length>6?'<span>+'+(cands.length-6)+' more</span>':'')+'</div>';
    else h+='<small class="er-pivot-hint">No unlinked entities found in the selected node notes or related case findings.</small>';
    h+='</div>';card.innerHTML=h;card.hidden=false;
    try{if(window.odHubShowCard&&card.closest&&card.closest('.od-hub-panel'))window.odHubShowCard('er-pivot-card');}catch(e){}
  };
  window.huginGraphPivotLookup=function(nodeId,engine){
    var node=window.huginERNode?window.huginERNode(nodeId):null;if(!node)return '';
    var q=node.name;if(['githubuser','idcrawl','whatsmyname','reddit'].indexOf(engine)>=0)q=String(q).replace(/^@/,'');
    var url=engineUrl(engine,q);openUrl(url);toast(engineLabel(engine)+' lookup opened','success');return url;
  };
  function useDork(dork){
    var out=$('dork-output');
    if(out){out.textContent=dork;out.setAttribute('data-active','true');out.hidden=false;try{out.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}}
    if(typeof window.applyQuickSearch==='function'){try{window.applyQuickSearch(dork);}catch(e){}}
    if(typeof window.updateDork==='function'){try{window.updateDork();}catch(e){}}
    if(typeof window.odSwitchTab==='function'){try{window.odSwitchTab('generator-tab',document.querySelector('#tab-list li')||document.querySelector('.main-tabs li'));}catch(e){}}
  }
  window.huginGraphPivotDork=function(nodeId,idx,mode){
    var node=window.huginERNode?window.huginERNode(nodeId):null;if(!node)return '';
    var dorks=pivotDorks(node),d=dorks[idx||0]||dorks[0]||'';if(!d)return '';
    if(mode==='copy'){copyText(d).then(function(ok){toast(ok?'Dork copied':'Copy failed',ok?'success':'warn');});return d;}
    useDork(d);toast('Dork sent to generator','success');return d;
  };
  window.huginGraphPivotExpand=function(nodeId){
    var node=window.huginERNode?window.huginERNode(nodeId):null;if(!node){toast('Select a graph node first','warn');return 0;}
    var g=readJson(GK,{version:1,nodes:[],edges:[]});g.nodes=Array.isArray(g.nodes)?g.nodes:[];g.edges=Array.isArray(g.edges)?g.edges:[];g.version=g.version||1;
    var have={};g.nodes.forEach(function(n){if(n&&n.name)have[String(n.name).toLowerCase()]=1;});have[String(node.name||'').toLowerCase()]=1;
    var cands=pivotCandidates(node).filter(function(c){return !have[String(c.value).toLowerCase()];});
    if(!cands.length){toast('No related entities to add','warn');return 0;}
    var ts=now(),added=0;
    cands.forEach(function(c){
      if(added>=12)return;var k=String(c.value).toLowerCase();if(have[k])return;have[k]=1;
      var id='er_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
      g.nodes.push({id:id,name:c.value,type:c.type||'other',notes:'Expanded from '+node.name,createdAt:ts});
      g.edges.push({id:'rel_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),from:node.id,to:id,label:c.type==='domain'&&node.type==='email'?'uses domain':'related',createdAt:ts});
      added++;
    });
    g.updatedAt=ts;writeJson(GK,g);
    try{if(window.huginERReload)window.huginERReload();else if(window.huginERRender)window.huginERRender();}catch(e){}
    window.huginEvidenceSave({title:'Graph expand: '+node.name,tool:'Graph pivot',text:'Expanded '+added+' related entities from '+node.name+': '+cands.slice(0,12).map(function(c){return c.type+':'+c.value;}).join(', '),url:'',kind:'graph-expand'});
    toast('Added '+added+' related entities to the graph','success');return added;
  };
  function menuEl(){
    var m=$('er-pivot-menu');
    if(!m){m=document.createElement('div');m.id='er-pivot-menu';m.className='er-pivot-menu';m.hidden=true;m.setAttribute('role','menu');m.setAttribute('aria-label','Node actions');document.body.appendChild(m);
      m.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('button[data-menu-act]'):null;if(!b)return;var act=b.getAttribute('data-menu-act'),nid=b.getAttribute('data-node-id');window.huginGraphPivotClose();if(act==='lookup')window.huginGraphPivotLookup(nid,b.getAttribute('data-pivot-val'));else if(act==='expand')window.huginGraphPivotExpand(nid);else if(act==='dork')window.huginGraphPivotDork(nid,0,'use');else if(act==='copy'){var n=window.huginERNode?window.huginERNode(nid):null;if(n)copyText(n.name).then(function(ok){toast(ok?'Value copied':'Copy failed',ok?'success':'warn');});}});
    }
    return m;
  }
  window.huginGraphPivotClose=function(){var m=$('er-pivot-menu');if(m){m.hidden=true;m.innerHTML='';}};
  window.huginGraphPivotOpen=function(nodeId,x,y){
    var node=window.huginERNode?window.huginERNode(nodeId):null;if(!node)return false;
    try{if(window.huginERSelect)window.huginERSelect(nodeId);}catch(e){}
    var engines=pivotEngines(node.type||'other').slice(0,4),m=menuEl();
    m.innerHTML='<div class="er-pivot-menu-h">'+esc(node.name)+'</div>'+engines.map(function(e){return '<button type="button" role="menuitem" data-menu-act="lookup" data-node-id="'+esc(node.id)+'" data-pivot-val="'+esc(e)+'">Lookup: '+esc(engineLabel(e))+' ↗</button>';}).join('')+'<button type="button" role="menuitem" data-menu-act="dork" data-node-id="'+esc(node.id)+'">Generate dork → generator</button><button type="button" role="menuitem" data-menu-act="expand" data-node-id="'+esc(node.id)+'">Expand graph with related entities</button><button type="button" role="menuitem" data-menu-act="copy" data-node-id="'+esc(node.id)+'">Copy node value</button>';
    m.hidden=false;
    var w=m.offsetWidth||220,h=m.offsetHeight||240,vw=window.innerWidth||1024,vh=window.innerHeight||768;
    m.style.left=Math.max(8,Math.min(x||10,vw-w-8))+'px';m.style.top=Math.max(8,Math.min(y||10,vh-h-8))+'px';
    var first=m.querySelector('button');if(first)try{first.focus();}catch(e){}
    return true;
  };

  function ensureWorkflowCards(){
    if($('od-pb-card')&&$('od-ev-card'))return;
    var sec=$('case-tab');if(!sec)return;
    var host=$('od-wf-cards');
    if(!host){host=document.createElement('div');host.id='od-wf-cards';host.className='od-wf-cards';
      host.innerHTML='<details class="card od-wf-card" id="od-pb-card"><summary><h3>Playbooks <span class="od-wf-badge" id="od-pb-count">5</span></h3></summary><div class="od-wf-body"><p class="od-wf-intro">One-click investigation playlists for a target type. Each step opens a lookup; completed steps are captured to the active case and evidence library automatically.</p><div class="od-pb-form"><label for="od-pb-type">Target type<select id="od-pb-type"><option value="email">Email</option><option value="domain">Domain</option><option value="username">Username</option><option value="ip">IP address</option><option value="org">Organisation</option></select></label><label for="od-pb-target">Target<input id="od-pb-target" type="text" placeholder="name@example.com / example.com / 8.8.8.8" autocomplete="off" spellcheck="false"/></label><button type="button" class="btn btn-primary btn-sm" id="od-pb-run">Run playbook</button></div><div id="od-pb-run-box" aria-live="polite"></div></div></details>'+
      '<details class="card od-wf-card" id="od-ev-card"><summary><h3>Evidence library <span class="od-wf-badge" id="od-ev-count">0</span></h3></summary><div class="od-wf-body"><p class="od-wf-intro">Captured tool results and playbook steps are stored locally with a SHA-256 hash, source URL and capture time. Attach an item to preserve its hash as case evidence.</p><div class="od-ev-toolbar"><label class="od-sr-only" for="od-ev-filter">Filter evidence</label><input id="od-ev-filter" type="search" placeholder="Filter by title, tool, URL, hash or tag…"/><button type="button" class="btn btn-secondary btn-sm" id="od-ev-export">Export JSON</button></div><div id="od-ev-list" class="od-ev-list" aria-live="polite"></div></div></details>';
      var anchor=$('od-case-timeline-card');
      if(anchor&&anchor.parentNode===sec)sec.insertBefore(host,anchor);else sec.appendChild(host);
    }
  }
  function init(){
    ensureWorkflowCards();
    var runBtn=$('od-pb-run');if(runBtn)runBtn.addEventListener('click',function(){window.huginPlaybookRun();});
    var target=$('od-pb-target');if(target)target.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();window.huginPlaybookRun();}});
    var runBox=$('od-pb-run-box');
    if(runBox){
      runBox.addEventListener('change',function(ev){var cb=ev.target;if(cb&&cb.getAttribute('data-pb-step')!=null){var r=cb.closest('[data-pb-run]');if(r)window.huginPlaybookToggle(r.getAttribute('data-pb-run'),Number(cb.getAttribute('data-pb-step')),cb.checked);}});
      runBox.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('button'):null;if(!b)return;var r=b.closest('[data-pb-run]');if(!r)return;var id=r.getAttribute('data-pb-run'),open=b.getAttribute('data-pb-open'),act=b.getAttribute('data-pb-act');if(open!=null)window.huginPlaybookOpen(id,Number(open));else if(act==='next')window.huginPlaybookNext(id);else if(act==='reset')window.huginPlaybookReset(id);});
    }
    var f=$('od-ev-filter');if(f)f.addEventListener('input',window.huginEvidenceRender);
    var exp=$('od-ev-export');if(exp)exp.addEventListener('click',window.huginEvidenceExport);
    var list=$('od-ev-list');
    if(list)list.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('[data-ev-act]'):null;if(!b)return;var it=b.closest('[data-ev-id]');if(!it)return;var id=it.getAttribute('data-ev-id'),act=b.getAttribute('data-ev-act');if(act==='attach')window.huginEvidenceAttach(id);else if(act==='copy')window.huginEvidenceCopy(id);else if(act==='verify')window.huginEvidenceVerify(id);else if(act==='delete')window.huginEvidenceDelete(id);});
    var det=$('er-details');if(det&&window.MutationObserver)new MutationObserver(function(){window.huginGraphPivotRender();}).observe(det,{childList:true});
    var graphEl=$('er-graph');
    if(graphEl)graphEl.addEventListener('contextmenu',function(ev){
      if(graphEl.classList.contains('er-cy-on')){ev.preventDefault();return;}
      var g=ev.target&&ev.target.closest?ev.target.closest('.er-node'):null;if(!g)return;var id=g.getAttribute('data-er-id');if(!id)return;
      ev.preventDefault();window.huginGraphPivotOpen(id,ev.clientX,ev.clientY);
    });
    document.addEventListener('click',function(ev){
      var m=$('er-pivot-menu');if(m&&!m.hidden&&!(ev.target&&ev.target.closest&&ev.target.closest('#er-pivot-menu')))window.huginGraphPivotClose();
      var t=ev.target&&ev.target.closest?ev.target.closest('li[data-case-tab],li[data-er-i18n="tab"],[data-hc-id]'):null;
      if(t)setTimeout(function(){window.huginPlaybookRender();window.huginEvidenceRender();window.huginGraphPivotRender();},140);
    });
    document.addEventListener('keydown',function(ev){if(ev.key==='Escape')window.huginGraphPivotClose();});
    var pending=false;
    try{new MutationObserver(function(){if(pending)return;pending=true;setTimeout(function(){pending=false;augmentBars();},220);}).observe(document.body,{childList:true,subtree:true});}catch(e){}
    ensurePivotCard();augmentBars();window.huginPlaybookRender();window.huginEvidenceRender();window.huginGraphPivotRender();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
