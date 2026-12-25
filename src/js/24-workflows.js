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
    ]},
    person:{label:'Person / public record',steps:[
      {t:'Google dork: court records',engine:'google',dork:'"{v}" (convicted OR sentenced OR indictment OR "plea agreement") filetype:pdf'},
      {t:'CourtListener opinions',engine:'courtlistener'},
      {t:'DOJ cases & releases',engine:'google',dork:'site:justice.gov "{v}"'},
      {t:'NSOPW registry search',engine:'google',dork:'site:nsopw.gov "{v}"'},
      {t:'OpenSanctions',engine:'opensanctions'},
      {t:'LinkedIn / public profiles',engine:'google',dork:'site:linkedin.com "{v}"'}
    ]},
    court:{label:'Court / offender records',steps:[
      {t:'NSOPW national registry search',engine:'google',dork:'site:nsopw.gov "{v}"'},
      {t:'State offender registry dork',engine:'google',dork:'"{v}" ("sex offender registry" OR "offender search")'},
      {t:'Convictions & sentencing dork',engine:'google',dork:'"{v}" (convicted OR sentenced OR "found guilty") filetype:pdf'},
      {t:'CourtListener opinions',engine:'courtlistener'},
      {t:'DOJ indictments & releases',engine:'google',dork:'site:justice.gov "{v}" (indictment OR convicted OR sentenced)'},
      {t:'FBI Wanted',engine:'google',dork:'site:fbi.gov/wanted "{v}"'}
    ]},
    company:{label:'Company & ownership',steps:[
      {t:'GLEIF LEI',engine:'gleif'},
      {t:'OpenCorporates',engine:'opencorporates'},
      {t:'OpenSanctions',engine:'opensanctions'},
      {t:'SEC EDGAR',engine:'edgar'},
      {t:'Ownership & beneficial owners dork',engine:'google',dork:'"{v}" ("beneficial owner" OR "ownership structure" OR "annual report")'},
      {t:'CourtListener',engine:'courtlistener'}
    ]}
  };
  var CPBK='hugin_custom_playbooks_v1';
  function customPlaybooks(){
    var d=readJson(CPBK,[]);
    if(Array.isArray(d))return d;
    return (d&&Array.isArray(d.playbooks))?d.playbooks:[];
  }
  function allPlaybooks(){
    var all={};Object.keys(PB).forEach(function(k){all[k]=PB[k];});
    customPlaybooks().forEach(function(cp,idx){
      if(!cp||!cp.label)return;
      var id=String(cp.id||('cp'+(idx+1))).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60)||('cp'+(idx+1));
      var steps=(Array.isArray(cp.steps)?cp.steps:[]).map(function(st){
        return {t:String((st&&(st.t||st.title))||'Step').slice(0,120),u:String((st&&(st.u||st.url))||'').slice(0,500),engine:String((st&&st.engine)||'').slice(0,40),dork:String((st&&st.dork)||'').slice(0,500),strip:!!(st&&st.strip)};
      }).filter(function(st){return st.t||st.u||st.engine||st.dork;});
      if(steps.length)all['custom_'+id]={label:String(cp.label).slice(0,80),steps:steps,custom:true};
    });
    return all;
  }
  window.huginPlaybookSyncTypes=function(){
    var sel=$('od-pb-type');if(!sel)return;var cur=sel.value||'email',all=allPlaybooks(),html='';
    Object.keys(all).forEach(function(k){html+='<option value="'+esc(k)+'">'+esc(all[k].label)+'</option>';});
    sel.innerHTML=html;sel.value=all[cur]?cur:'email';
    var cnt=$('od-pb-count');if(cnt)cnt.textContent=String(Object.keys(all).length);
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
  window.huginPlaybookTypes=function(){return Object.keys(allPlaybooks());};
  window.huginPlaybookRun=function(){
    var typeEl=$('od-pb-type'),targetEl=$('od-pb-target');
    var all=allPlaybooks();var type=typeEl?String(typeEl.value||'email'):'email';if(!all[type])type='email';
    var target=targetEl?String(targetEl.value||'').trim():'';
    if(!target){target=autoTarget();if(target&&targetEl)targetEl.value=target;}
    if(!target){toast('Enter a target first','warn');return null;}
    var pb=all[type],ts=now();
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
    var cnt=$('od-pb-count');if(cnt)cnt.textContent=String(Object.keys(allPlaybooks()).length);
    var run=currentPbRun();
    if(!run){box.innerHTML='<div class="od-pb-empty">Choose a target type, enter a target and run a playbook. Steps open in new tabs and completed steps are captured to the case automatically.</div>';return;}
    var done=run.steps.filter(function(s){return s.done;}).length,total=run.steps.length,pct=total?Math.round(done*100/total):0;
    var html='<div class="od-pb-run" data-pb-run="'+esc(run.id)+'"><div class="od-pb-head"><div><strong>'+esc(run.label||run.type)+' · '+esc(run.target)+'</strong><small>'+esc(new Date(run.createdAt).toLocaleString())+'</small></div><div class="od-pb-actions"><button type="button" class="btn btn-secondary btn-sm" data-pb-act="next">Open next step</button><button type="button" class="btn btn-secondary btn-sm" data-pb-act="reset">Reset</button></div></div>';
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
  function typeName(t){return ({person:'Person',domain:'Domain',ip:'IP address',email:'Email',org:'Organisation',phone:'Phone',wallet:'Wallet',iban:'IBAN / bank account',passport:'Passport / ID',address:'Address',vehicle:'Vehicle',device:'Device',agency:'Agency / front company',travel:'Travel leg',other:'Other'})[t]||'Other';}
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

  /* ===== v9.714: dossier, local search ===== */
  function localCases(){var d=readJson('hugin_case_management_v1',{cases:[]});return Array.isArray(d.cases)?d.cases:[];}
  function activeCaseLocal(){var id='';try{id=localStorage.getItem('od-case-active')||'';}catch(e){}var cs=localCases();return cs.find(function(c){return c.id===id;})||cs[0]||null;}
  function noteItems(a){return (a||[]).map(function(n){if(typeof n==='string')return {text:n,when:''};if(!n)return null;var txt=n.text||n.note||n.description||'';if(!txt)return null;return {text:String(txt),when:String(n.createdAt||n.at||n.ts||n.updatedAt||'')};}).filter(Boolean);}
  function noteTextList(a){return noteItems(a).map(function(n){return n.text;});}
  function casePlainText(c){
    if(!c)return '';
    var p=[c.title||c.titleKey||'',c.summary||'',c.owner||'',c.status||'',c.priority||'',(c.tags||[]).join(' ')];
    p=p.concat(noteTextList(c.notes));
    (c.findings||[]).forEach(function(f){p.push(f.title||'',f.value||'',f.description||'',f.source||'',f.url||'',(f.tags||[]).join(' '));});
    (c.links||[]).forEach(function(l){p.push(l.title||'',l.url||'');});
    (c.tasks||[]).forEach(function(t){p.push(t.title||'',t.assignee||'',t.status||'',t.due||'');});
    (c.custody||[]).forEach(function(e){p.push(e.action||'',e.detail||'');});
    (c.reports||[]).forEach(function(r){p.push(r.title||'',r.template||'');});
    return p.filter(Boolean).join('\n');
  }
  function localGraphMatches(c){
    var g=readJson(GK,{nodes:[],edges:[]}),nodes=Array.isArray(g.nodes)?g.nodes:[],edges=Array.isArray(g.edges)?g.edges:[];
    var text=casePlainText(c).toLowerCase(), sel=nodes.filter(function(n){return n&&n.name&&(n.caseId===c.id||text.indexOf(String(n.name).toLowerCase())>=0);});
    var ids={};sel.forEach(function(n){ids[n.id]=1;});
    return {nodes:sel,edges:edges.filter(function(e){return e&&ids[e.from]&&ids[e.to];})};
  }
  function dossierHtml(c){
    if(!c)return '';
    var title=String(c.title||c.id||'Untitled case');
    var notes=noteItems(c.notes),findings=c.findings||[],links=c.links||[],tasks=c.tasks||[];
    var ev=readEv().items.filter(function(x){return x.caseId===c.id;});
    var pbr=readPb().runs.filter(function(r){return r.caseId===c.id;});
    var gm=localGraphMatches(c),watch=readJson('od_watchlist_v1',[]);
    var frows=findings.map(function(f){
      var evs=(f.evidence||[]).map(function(e){return esc((e.kind||e.title||'evidence')+' · '+String(e.sha256||'').slice(0,16));}).join('<br>');
      return '<tr><td>'+esc(f.type||'other')+'</td><td><strong>'+esc(f.title||f.value||'')+'</strong>'+(f.value?'<br><code>'+esc(f.value)+'</code>':'')+(f.description?'<br>'+esc(f.description):'')+'</td><td>'+esc(f.source||f.url||'')+'</td><td>'+esc(f.confidence||'')+'</td><td>'+esc(f.status||'')+'</td><td>'+esc((f.tags||[]).join(', '))+'</td><td>'+esc((f.createdAt||'').slice(0,10))+(evs?'<br><span class="mono">'+evs+'</span>':'')+'</td></tr>';
    }).join('');
    var nrows=notes.map(function(n){return '<li>'+esc(n.text)+(n.when?' <span class="dim">'+esc(n.when.slice(0,19).replace('T',' '))+'</span>':'')+'</li>';}).join('');
    var lrows=links.map(function(l){return '<li><strong>'+esc(l.title||'')+'</strong> — '+esc(l.url||'')+'</li>';}).join('');
    var trows=tasks.map(function(t){return '<tr><td>'+esc(t.title||'')+'</td><td>'+esc(t.assignee||'')+'</td><td>'+esc(t.due||'')+'</td><td>'+esc(t.status||'')+'</td></tr>';}).join('');
    var erows=ev.map(function(x){return '<tr><td>'+esc(x.title||'')+'</td><td>'+esc(x.tool||'')+'</td><td class="mono">'+esc(x.sha256||'')+'</td><td>'+esc(evDate(x.capturedAt))+'</td></tr>';}).join('');
    var prows=pbr.map(function(r){var done=r.steps.filter(function(s){return s.done;}).length;return '<tr><td>'+esc(r.label||r.type)+'</td><td>'+esc(r.target||'')+'</td><td>'+done+'/'+r.steps.length+'</td><td>'+esc((r.updatedAt||'').slice(0,16))+'</td></tr>';}).join('');
    var grows=gm.nodes.map(function(n){return '<tr><td>'+esc(n.name||'')+'</td><td>'+esc(n.type||'')+'</td><td>'+esc(n.notes||'')+'</td></tr>';}).join('');
    var eedges=gm.edges.map(function(e){var a=gm.nodes.find(function(n){return n.id===e.from;})||{},b=gm.nodes.find(function(n){return n.id===e.to;})||{};return '<li>'+esc(a.name||e.from)+' —['+esc(e.label||'')+']→ '+esc(b.name||e.to)+'</li>';}).join('');
    var wrows=(Array.isArray(watch)?watch:[]).map(function(w){return '<li>'+esc(w.query||w.url||'')+' · '+esc(w.engine||'url')+' · '+esc(w.state||'')+'</li>';}).join('');
    var crows=(c.custody||[]).map(function(e){return '<tr><td>'+esc(String(e.seq||''))+'</td><td>'+esc((e.ts||'').slice(0,19))+'</td><td>'+esc(e.action||'')+'</td><td>'+esc(e.detail||'')+'</td><td class="mono">'+esc(e.hash||'')+'</td></tr>';}).join('');
    var srows=(c.snapshots||[]).map(function(sn){return '<tr><td>'+esc((sn.createdAt||'').slice(0,19))+'</td><td class="mono">'+esc(sn.sha256||'')+'</td><td>'+esc(String(sn.size||0))+'</td></tr>';}).join('');
    var comm=[];
    (c.comments||[]).forEach(function(cm){
      if(!cm)return;var mentions=Array.isArray(cm.mentions)?cm.mentions:[];var atts=(cm.attachments||[]).map(function(a){return a&&a.name;}).filter(Boolean);
      var when=cm.at||cm.updatedAt||'';var target=cm.targetType==='finding'?('Finding: '+(cm.targetTitle||'finding')):('Case: '+title);
      comm.push({ts:Date.parse(when)||0,when:when,type:mentions.length?'Mention':'Comment',actor:cm.authorName||cm.authorId||'Member',target:target,detail:[String(cm.text||''),atts.length?'Attachments: '+atts.join(', '):''].filter(Boolean).join(' · ')});
    });
    (c.custody||[]).forEach(function(e){
      if(!e)return;var a=String(e.action||'');var label=a==='case.create'||a==='case.create.auto'?'New case':a==='case.status'?'Status change':a==='case.priority'?'Priority change':a==='finding.add'||a==='finding.auto.add'?'Finding added':a==='finding.auto.update'?'Finding updated':a==='note.add'?'Note added':a==='link.add'?'Source added':a==='evidence.add'?'Evidence added':a==='snapshot'?'Snapshot saved':a==='watch.change'?'Watch change':'Updated case';
      var when=e.ts||e.at||'';comm.push({ts:Date.parse(when)||0,when:when,type:label,actor:e.actor||c.owner||'',target:'Case',detail:[String(e.detail||''),a?'action: '+a:''].filter(Boolean).join(' · ')});
    });
    comm.sort(function(x,y){return y.ts-x.ts;});
    var commrows=comm.map(function(x){return '<tr><td>'+esc(String(x.when||'').slice(0,19).replace('T',' '))+'</td><td>'+esc(x.type)+'</td><td>'+esc(x.actor)+'</td><td>'+esc(x.target)+'</td><td>'+esc(x.detail)+'</td></tr>';}).join('');
    var meta=[c.status,c.priority,c.owner,(c.tags||[]).join(', ')].filter(Boolean).join(' · ');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>'+esc(title)+' — Dossier</title><style>'+
      'body{font:12px/1.55 -apple-system,Segoe UI,sans-serif;color:#14203a;margin:28px}h1{font-size:21px;margin:0 0 4px}h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#0b5f78;margin:22px 0 6px;border-bottom:1px solid #c8d4e4;padding-bottom:4px}.meta{color:#4a5b73;font-size:11px}.mono{font-family:ui-monospace,Consolas,monospace;font-size:9.5px;word-break:break-all}.dim{color:#4a5b73}table{width:100%;border-collapse:collapse;font-size:10.5px}th,td{border:1px solid #d5dfec;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eef3f9;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em}code{font-family:ui-monospace,Consolas,monospace;font-size:10.5px}ul{margin:4px 0 8px 18px;padding:0}.warn{background:#fff8e6;border:1px solid #e6c866;padding:8px 10px;font-size:10.5px;margin-top:14px}@media print{body{margin:12mm}h2{page-break-after:avoid}tr{page-break-inside:avoid}}'+
      '</style></head><body>'+
      '<h1>'+esc(title)+'</h1><div class="meta">CASE DOSSIER · '+esc(c.id||'')+' · generated '+esc(new Date().toISOString().slice(0,19).replace('T',' '))+' UTC</div>'+
      (meta?'<p class="meta">'+esc(meta)+'</p>':'')+(c.summary?'<p>'+esc(c.summary)+'</p>':'')+
      '<h2>Findings ('+findings.length+')</h2><table><tr><th>Type</th><th>Finding</th><th>Source</th><th>Confidence</th><th>Status</th><th>Tags</th><th>Created / Evidence</th></tr>'+frows+'</table>'+
      '<h2>Notes ('+notes.length+')</h2>'+(nrows?'<ul>'+nrows+'</ul>':'<p class="dim">No notes.</p>')+
      '<h2>Links ('+links.length+')</h2>'+(lrows?'<ul>'+lrows+'</ul>':'<p class="dim">No links.</p>')+
      '<h2>Tasks ('+tasks.length+')</h2>'+(trows?'<table><tr><th>Task</th><th>Assignee</th><th>Due</th><th>Status</th></tr>'+trows+'</table>':'<p class="dim">No tasks.</p>')+
      '<h2>Case communications &amp; updates ('+comm.length+')</h2>'+(commrows?'<table><tr><th>Time (UTC)</th><th>Type</th><th>Actor</th><th>Target</th><th>Detail</th></tr>'+commrows+'</table>':'<p class="dim">No comments, mentions or case updates yet.</p>')+
      '<h2>Evidence library ('+ev.length+')</h2>'+(erows?'<table><tr><th>Title</th><th>Tool</th><th>SHA-256</th><th>Captured</th></tr>'+erows+'</table>':'<p class="dim">No linked evidence.</p>')+
      '<h2>Playbooks ('+pbr.length+')</h2>'+(prows?'<table><tr><th>Playbook</th><th>Target</th><th>Done</th><th>Updated</th></tr>'+prows+'</table>':'<p class="dim">No playbooks linked.</p>')+
      '<h2>Related graph entities ('+gm.nodes.length+')</h2>'+(grows?'<table><tr><th>Entity</th><th>Type</th><th>Notes</th></tr>'+grows+'</table>':'<p class="dim">No graph entities referenced in the case text.</p>')+(eedges?'<ul>'+eedges+'</ul>':'')+
      '<h2>Monitoring ('+(Array.isArray(watch)?watch.length:0)+')</h2>'+(wrows?'<ul>'+wrows+'</ul>':'<p class="dim">No watchlist entries.</p>')+
      '<h2>Custody chain ('+((c.custody||[]).length)+')</h2>'+(crows?'<table><tr><th>#</th><th>Time</th><th>Action</th><th>Detail</th><th>SHA-256</th></tr>'+crows+'</table>':'<p class="dim">No custody entries.</p>')+
      '<h2>Snapshots ('+((c.snapshots||[]).length)+')</h2>'+(srows?'<table><tr><th>Created</th><th>SHA-256</th><th>Bytes</th></tr>'+srows+'</table>':'<p class="dim">No snapshots.</p>')+
      '<div class="warn">Generated locally by Hugin OSINT. Verify every result against official sources before relying on it.</div></body></html>';
  }
  window.huginCaseDossierHtml=function(c){c=c||activeCaseLocal();return c?dossierHtml(c):'';};
  window.huginCaseDossier=function(){
    var c=activeCaseLocal();if(!c){toast('No case to build a dossier for','warn');return null;}
    var old=$('hc-dossier-overlay');if(old)old.remove();
    var html=dossierHtml(c),over=document.createElement('div');over.id='hc-dossier-overlay';over.className='od-dossier-overlay';
    over.innerHTML='<div class="od-dossier-box" role="dialog" aria-modal="true" aria-labelledby="hc-dossier-title"><div class="od-dossier-head"><h3 id="hc-dossier-title">Case dossier · '+esc(c.title||c.id||'')+'</h3><div class="od-dossier-actions"><button type="button" class="btn btn-primary btn-sm" id="od-dossier-print">Print / Save PDF</button><button type="button" class="btn btn-secondary btn-sm" id="od-dossier-download">Download HTML</button><button type="button" class="btn btn-secondary btn-sm" id="od-dossier-close">Close</button></div></div><iframe id="od-dossier-frame" class="od-dossier-frame" title="Case dossier preview"></iframe></div>';
    document.body.appendChild(over);
    var frame=over.querySelector('#od-dossier-frame');frame.srcdoc=html;
    over.querySelector('#od-dossier-close').addEventListener('click',function(){over.remove();});
    over.addEventListener('click',function(ev){if(ev.target===over)over.remove();});
    over.querySelector('#od-dossier-print').addEventListener('click',function(){try{frame.contentWindow.focus();frame.contentWindow.print();}catch(e){}});
    over.querySelector('#od-dossier-download').addEventListener('click',function(){download('hugin-dossier-'+String(c.id||'case')+'.html',html,'text/html');toast('Dossier downloaded','success');});
    return over;
  };

  function localSearchRecords(){
    var out=[],cases=localCases();
    cases.forEach(function(c){var txt=casePlainText(c);out.push({type:'Case',title:String(c.title||c.id||'Untitled case'),text:txt,caseId:c.id||null});});
    readEv().items.forEach(function(x){out.push({type:'Evidence',title:String(x.title||x.tool||'Evidence'),text:[x.tool||'',x.url||'',x.text||'',x.sha256||''].join('\n'),caseId:x.caseId||null});});
    var g=readJson(GK,{nodes:[]});(Array.isArray(g.nodes)?g.nodes:[]).forEach(function(n){out.push({type:'Graph entity',title:String(n.name||''),text:[n.type||'',n.notes||''].join('\n'),caseId:null});});
    readPb().runs.forEach(function(r){out.push({type:'Playbook',title:String((r.label||r.type||'Playbook')+' · '+(r.target||'')),text:(r.steps||[]).map(function(s){return s.title+' '+(s.url||'');}).join('\n'),caseId:r.caseId||null});});
    var w=readJson('od_watchlist_v1',[]);(Array.isArray(w)?w:[]).forEach(function(x){out.push({type:'Watchlist',title:String(x.query||x.url||''),text:[x.engine||'',x.state||'',x.lastContent||''].join('\n').slice(0,20000),caseId:null});});
    return out.map(function(r){r.lowerTitle=r.title.toLowerCase();r.lowerText=String(r.text||'').toLowerCase();return r;});
  }
  function localSnippet(text,tokens){var s=String(text||'').replace(/\s+/g,' ').trim(),low=s.toLowerCase(),pos=-1;tokens.some(function(t){var p=low.indexOf(t);if(p>=0){pos=p;return true;}return false;});if(pos<0)return s.slice(0,180);var a=Math.max(0,pos-70);return (a?'…':'')+s.slice(a,a+220)+(s.length>a+220?'…':'');}
  var LS_STOP={a:1,an:1,and:1,any:1,are:1,as:1,at:1,be:1,by:1,can:1,could:1,did:1,do:1,does:1,find:1,for:1,from:1,has:1,have:1,how:1,i:1,in:1,is:1,it:1,me:1,my:1,of:1,on:1,or:1,our:1,please:1,show:1,should:1,tell:1,that:1,the:1,their:1,there:1,they:1,this:1,to:1,was:1,we:1,were:1,what:1,when:1,where:1,which:1,who:1,whom:1,why:1,will:1,with:1,would:1,you:1,your:1};
  function lsTokens(q){var raw=String(q==null?'':q).toLowerCase().split(/\s+/).map(function(t){return t.replace(/^[^a-z0-9@._-]+|[^a-z0-9@._-]+$/g,'');}).filter(Boolean);var useful=raw.filter(function(t){return !LS_STOP[t];});return useful.length?useful:raw;}
  window.huginLocalSearch=function(q,opts){
    q=String(q==null?'':q).trim();var tokens=lsTokens(q),results=[],any=!!(opts&&opts.any);
    if(tokens.length){localSearchRecords().forEach(function(r){
      var hits=0;tokens.forEach(function(t){if(r.lowerTitle.indexOf(t)>=0||r.lowerText.indexOf(t)>=0)hits++;});
      if(any?!hits:hits!==tokens.length)return;
      var score=0;tokens.forEach(function(t){var i=0,c=0;while((i=r.lowerTitle.indexOf(t,i))>=0){score+=6;c++;i+=t.length;if(c>30)break;}i=0;c=0;while((i=r.lowerText.indexOf(t,i))>=0){score+=1;c++;i+=t.length;if(c>300)break;}});
      results.push({type:r.type,title:r.title,caseId:r.caseId,score:score,snippet:localSnippet(r.text,tokens)});
    });results.sort(function(a,b){return b.score-a.score||a.title.localeCompare(b.title);});}
    var res={query:q,total:results.length,results:results.slice(0,40)};window._odLsLast=res;
    var st=$('od-ls-status'),box=$('od-ls-results');
    if(st)st.textContent=q?(res.total?res.total+' local match'+(res.total===1?'':'es'):'No local matches.'):'Enter a search term.';
    if(box)box.innerHTML=res.results.map(function(r){return '<div class="od-ls-item"><div class="od-ls-head"><span class="od-ls-type">'+esc(r.type)+'</span><strong>'+esc(r.title)+'</strong>'+(r.caseId?'<button type="button" class="btn btn-secondary btn-sm" data-ls-case="'+esc(r.caseId)+'">Open case</button>':'')+'</div><p>'+esc(r.snippet)+'</p></div>';}).join('');
    return res;
  };
  function localOllamaConfig(){var c={};try{c=JSON.parse(localStorage.getItem('od_agent_cfg_v1')||'{}')||{};}catch(e){}var base=String(c.base||''),local=false;try{var u=new URL(base);local=/^https?:$/.test(u.protocol)&&/^(127\.0\.0\.1|localhost|\[::1\])$/i.test(u.hostname);}catch(e){}if(!local){base='http://127.0.0.1:11434';}base=base.replace(/\/v1\/?$/,'');var localProv=c.provider==='ollama'||c.provider==='custom'||local;return {base:base,model:(localProv&&c.model)?c.model:'llama3.1'};}
  window.huginLocalAsk=async function(q){
    var input=$('od-ls-q'),st=$('od-ls-status'),box=$('od-ls-results');q=String(q==null?(input?input.value:''):q).trim();
    if(!q)return null;var res=window.huginLocalSearch(q,{any:true}),top=res.results.slice(0,8);
    if(!top.length){if(st)st.textContent='No local matches to send to the local model.';return null;}
    var prompt='You are a local OSINT assistant. Answer only from the local case and evidence excerpts below. Cite titles, separate facts from inference, and say when the excerpts are insufficient.\n\nQuestion: '+q+'\n\nExcerpts:\n'+top.map(function(r,i){return '['+(i+1)+'] '+r.type+' — '+r.title+'\n'+r.snippet;}).join('\n\n');
    var cfg=localOllamaConfig();if(st)st.textContent='Asking local Ollama ('+cfg.model+')…';
    try{var r=await fetch(cfg.base+'/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:cfg.model,prompt:prompt,stream:false})});if(!r.ok)throw new Error('HTTP '+r.status);var j=await r.json();var ans=String(j.response||j.message&&j.message.content||'').trim();if(!ans)throw new Error('empty response');if(st)st.textContent='Local Ollama answer based on '+top.length+' snippet'+(top.length===1?'':'s');
      if(box){var div=document.createElement('div');div.className='od-ls-ai';div.innerHTML='<strong>Local Ollama · '+esc(cfg.model)+'</strong><p>'+esc(ans)+'</p>';box.insertBefore(div,box.firstChild);}return ans;
    }catch(e){if(st)st.textContent='Local Ollama unavailable at '+cfg.base+' — keyword search still works.';return null;}
  };

  function ensureWorkflowCards(){
    if($('od-pb-card')&&$('od-ev-card'))return;
    var sec=$('case-tab');if(!sec)return;
    var host=$('od-wf-cards');
    if(!host){host=document.createElement('div');host.id='od-wf-cards';host.className='od-wf-cards';
      host.innerHTML='<details class="card od-wf-card" id="od-pb-card"><summary><h3>Playbooks <span class="od-wf-badge" id="od-pb-count">8</span></h3></summary><div class="od-wf-body"><p class="od-wf-intro">One-click investigation playlists for a target type. Each step opens a lookup; completed steps are captured to the active case and evidence library automatically.</p><div class="od-pb-form"><label for="od-pb-type">Target type<select id="od-pb-type"><option value="email">Email</option><option value="domain">Domain</option><option value="username">Username</option><option value="ip">IP address</option><option value="org">Organisation</option><option value="person">Person / public record</option><option value="court">Court / offender records</option><option value="company">Company &amp; ownership</option></select></label><label for="od-pb-target">Target<input id="od-pb-target" type="text" placeholder="name@example.com / example.com / 8.8.8.8" autocomplete="off" spellcheck="false"/></label><button type="button" class="btn btn-primary btn-sm" id="od-pb-run">Run playbook</button></div><div id="od-pb-run-box" aria-live="polite"></div></div></details>'+
      '<details class="card od-wf-card" id="od-ev-card"><summary><h3>Evidence library <span class="od-wf-badge" id="od-ev-count">0</span></h3></summary><div class="od-wf-body"><p class="od-wf-intro">Captured tool results and playbook steps are stored locally with a SHA-256 hash, source URL and capture time. Attach an item to preserve its hash as case evidence.</p><div class="od-ev-toolbar"><label class="od-sr-only" for="od-ev-filter">Filter evidence</label><input id="od-ev-filter" type="search" placeholder="Filter by title, tool, URL, hash or tag…"/><button type="button" class="btn btn-secondary btn-sm" id="od-ev-export">Export JSON</button></div><div class="od-ls-box" id="od-ls-box"><h4>Search all cases &amp; evidence</h4><p class="od-ls-hint">Offline keyword search across cases, notes, findings, evidence text, graph entities and playbooks. Optional local AI uses Ollama on 127.0.0.1:11434.</p><div class="od-ls-row"><label class="od-sr-only" for="od-ls-q">Search all cases and evidence</label><input id="od-ls-q" type="search" placeholder="Search cases, evidence, graph and playbooks…"/><button type="button" class="btn btn-secondary btn-sm" id="od-ls-run">Search</button><button type="button" class="btn btn-secondary btn-sm" id="od-ls-ask" title="Ask local Ollama using matching snippets only">Ask local AI</button></div><div id="od-ls-status" class="od-ls-status" role="status"></div><div id="od-ls-results" class="od-ls-results" aria-live="polite"></div></div><div id="od-ev-list" class="od-ev-list" aria-live="polite"></div></div></details>';
      var anchor=$('od-case-timeline-card');
      if(anchor&&anchor.parentNode===sec)sec.insertBefore(host,anchor);else sec.appendChild(host);
    }
  }
  function init(){
    ensureWorkflowCards();
    try{window.huginPlaybookSyncTypes();}catch(e){}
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
    var lsBtn=$('od-ls-run'),lsQ=$('od-ls-q'),lsAsk=$('od-ls-ask'),lsRes=$('od-ls-results');
    if(lsBtn)lsBtn.addEventListener('click',function(){window.huginLocalSearch(lsQ?lsQ.value:'');});
    if(lsQ)lsQ.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();window.huginLocalSearch(lsQ.value);}});
    if(lsAsk)lsAsk.addEventListener('click',function(){window.huginLocalAsk();});
    if(lsRes)lsRes.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('[data-ls-case]'):null;if(!b)return;var id=b.getAttribute('data-ls-case');if(window.huginCaseSetActive)window.huginCaseSetActive(id);var li=document.querySelector('li[data-case-tab]');if(li)li.click();});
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
