
/* HUGIN Case Management – isolated local case store – i18n: English only */
(function(){
 'use strict';
 const KEY='hugin_case_management_v1';
 const $=id=>document.getElementById(id);
 const state={cases:[],selected:null,bulk:false,bulkSel:new Set()};
 /* v9.590: undo/redo – snapshots of the case list around every save */
 const undoStack=[], redoStack=[]; let lastSnap=null;
 let lastFieldKey=null, lastFieldAt=0;
 function resetFieldCoalesce(){ lastFieldKey=null; lastFieldAt=0; }
 function saveClock(){ try{ return new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit'}); }catch(e){ return ''; } }
 function setSaveStatus(msg, isError){ var el=$('hc-save-status'); if(!el) return; el.textContent=msg; el.classList.toggle('is-error',!!isError); }
 function updateUndoUI(){ var u=$('hc-undo'), r=$('hc-redo'); if(u) u.disabled=!undoStack.length; if(r) r.disabled=!redoStack.length; }
 /* v9.598: case templates and folder/tag filters */
 var CASE_TEMPLATES = {
   blank: {},
   investigation: { title: 'New investigation', priority: 'normal', tags: ['investigation'], note: 'Scope:\nSources to check:\nNext steps:' },
   breach: { title: 'Data breach response', priority: 'high', tags: ['breach'], note: 'Affected systems:\nIndicators:\nNotification requirements:' },
   due: { title: 'Due diligence', priority: 'normal', tags: ['due-diligence'], note: 'Entity:\nOwnership:\nRed flags:' },
   person: { title: 'Person of interest', priority: 'normal', tags: ['person'], note: 'Identity:\nAccounts:\nAssociates:' },
   phishing: { title: 'Phishing / domain review', priority: 'high', tags: ['phishing', 'domain'], note: 'Suspected domain:\nLookalike evidence:\nHosting / DNS:\nNext steps:' }
 };
 var hcTagFilter = '';
 function snap(){ return JSON.stringify(state.cases); }
 function persist(){ try{ localStorage.setItem(KEY,JSON.stringify({version:2,cases:state.cases,updatedAt:stamp()})); return true; }catch(e){ notify(tr('storageFail'),'warn'); return false; } }
 function restoreSnap(json){ try{ state.cases=JSON.parse(json)||[]; }catch(e){ state.cases=[]; } if(!state.cases.some(c=>c.id===state.selected)) state.selected=state.cases[0]?state.cases[0].id:null; if(state.selected) syncActive(state.selected); resetFieldCoalesce(); persist(); updateUndoUI(); render(); }
 window.huginCaseUndo=function(){ if(!undoStack.length)return; const prev=undoStack.pop(); redoStack.push(snap()); lastSnap=prev; restoreSnap(prev); setSaveStatus('Undone · Saved '+saveClock(), false); };
 window.huginCaseRedo=function(){ if(!redoStack.length)return; const next=redoStack.pop(); undoStack.push(snap()); lastSnap=next; restoreSnap(next); setSaveStatus('Redone · Saved '+saveClock(), false); };
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const stamp=()=>new Date().toISOString();
 const I18N={ en:{kickerCase:'HUGIN // INVESTIGATION WORKSPACE',navTab:' Cases',headTitle:'Case Management',headSub:'Keep investigations, findings, notes, sources and next steps together in one case workspace.',statCases:'Cases',statOpen:'Active',statClosed:'Closed',btnExportAll:'Export cases',btnImport:'Import',invContext:'Investigation context',btnInvestLink:'Link active session + graph',btnInvestUnlink:'Remove link',btnInvestExport:'Investigation package',btnInvestImport:'Import package',investTitle:'Session + cases + graph + dashboard',listTitle:'Investigations',btnNew:'＋ New case',searchPh:'Search cases…',privacy:'Privacy: cases are stored only locally in this browser. Export a JSON backup regularly if you want to move or archive your cases.',autoCapture:'Send searches to active case',capToastOn:'Searches are now saved to the active case',capToastOff:'Automatic saving is off',capCaseTitle:'Search findings',capKicker:'Search',newCaseTitle:'New investigation',statusActive:'Active',statusPaused:'Paused',statusClosed:'Closed',noMatch:'No cases match the search.',emptyList:'No cases yet. Create a case to begin.',welcomeTitle:'Your investigation archive',welcomeText:'Create a case to collect purpose, status, notes, links and documented findings. Data is stored locally in the browser.',welcomeTextSelect:'Pick a case or create a new one to collect purpose, status, notes, links and findings.',btnCreate:'＋ Create case',welcomeBtnFirst:'Create first case',createdLbl:'Created',updatedLbl:'Last changed',btnExportCase:'Export case',btnDeleteCase:'Delete case',lblTitle:'Case title',lblStatus:'Status',lblPriority:'Priority',lblOwner:'Owner / analyst',ownerPh:'Name or initials',lblSummary:'Purpose and summary',summaryPh:'What is being investigated, and what is the working hypothesis?',prioLow:'Low',prioNormal:'Normal',prioHigh:'High',prioUrgent:'Critical',secNotes:'Notes and work log',cntNotes:'{n} entries',notePh:'Add an observation, decision or next step…',btnAddNote:'Add note',secSources:'Sources and links',cntLinks:'{n} links',srcTitlePh:'Source name / description',btnAddSource:'Add source',secFindings:'Findings and observations',cntFindings:'{n} findings',findingTitlePh:'Short title of the finding',findingDescPh:'Describe the finding, source and confidence level…',btnAddFinding:'Record finding',entryCreated:'Created',entryAdded:'Added to case',entryUpdated:'Updated',noEntries:'No entries yet.',entryFallback:'Entry',delEntryTip:'Delete entry',delEntryConfirm:'Delete this entry?',delCaseConfirm:'Delete the case "{r}" and all its notes, links and findings?',invalidUrl:'Enter a valid http/https address.',imported:'Cases imported.',importFailed:'Import failed. The file is not a valid HUGIN case export.',storageFail:'Local storage failed. Export your cases.',btnDemo:'Try a demo case'} };
 const lang=()=>{const el=$('languageSelect');const v=el?String(el.value||'en').slice(0,2):'en';return I18N[v]?v:'en';};
 const tr=k=>(I18N.en&&I18N.en[k])||k;
 const trN=(k,n)=>tr(k).replace('{n}',n);
 const trC=(k,n)=>{if(n===1){var k1=k+'One';var d=(I18N.en&&I18N.en[k1])||'';if(d)return d.replace('{n}',n);}return trN(k,n);};
const I18N_EXT = {"findingType":{"en":"Type"},"findingValue":{"en":"Value"},"findingSource":{"en":"Source"},"findingConfidence":{"en":"Confidence"},"findingStatus":{"en":"Status"},"findingTags":{"en":"Tags"},"findingRelTo":{"en":"Relate to"},"findingRelType":{"en":"Relation type"},"findingDesc":{"en":"Description"},"findingFile":{"en":"Attach file (hash + optional embedding)"},"findingValuePh":{"en":"e.g. IP, domain, email, wallet…"},"findingSourcePh":{"en":"Source URL or description"},"findingTagsPh":{"en":"e.g. malware, dk, verified"},"relNone":{"en":"– none –"},"type_person":{"en":"Person"},"type_domain":{"en":"Domain"},"type_ip":{"en":"IP address"},"type_email":{"en":"Email"},"type_phone":{"en":"Phone"},"type_crypto":{"en":"Crypto"},"type_hash":{"en":"Hash"},"type_document":{"en":"Document"},"type_search":{"en":"Search"},"type_other":{"en":"Other"},"conf_low":{"en":"Low"},"conf_medium":{"en":"Medium"},"conf_high":{"en":"High"},"status_unverified":{"en":"Unverified"},"status_verified":{"en":"Verified"},"status_rejected":{"en":"Rejected"},"rel_related":{"en":"related"},"rel_confirms":{"en":"confirms"},"rel_contradicts":{"en":"contradicts"},"rel_derived":{"en":"derived from"},"secCustody":{"en":"Chain of custody"},"cntCustody":{"en":"{n} entries"},"btnVerifyChain":{"en":"Verify chain"},"btnSnapshot":{"en":"Take snapshot"},"btnVerifyFile":{"en":"Verify file"},"btnVerify":{"en":"Verify"},"btnRelate":{"en":"Relate"},"secSnapshots":{"en":"Snapshots"},"cntSnapshots":{"en":"{n} snapshots"},"noSnapshots":{"en":"No snapshots yet."},"noCustody":{"en":"No chain yet."},"evText":{"en":"Finding content"},"evFile":{"en":"Attached file"},"evSnapshot":{"en":"Snapshot"},"evAdd":{"en":"Evidence"},"findingAdded":{"en":"Finding added and hashed"},"fileTooBig":{"en":"File too large (max 512 KB embedded)"},"fileHashOnly":{"en":"File too large – only SHA-256 is stored"},"cryptoFail":{"en":"SHA-256 is not available in this browser"},"hashOk":{"en":"Hash matches"},"hashFail":{"en":"Hash does NOT match"},"snapshotSaved":{"en":"Snapshot saved"},"chainOk":{"en":"Chain is intact ({n} entries)"},"chainFail":{"en":"Chain is broken at entry {n}"},"sigOk":{"en":"Signature and hash are valid"},"sigFail":{"en":"Signature or hash is invalid"},"unsignedImport":{"en":"The file is unsigned. Import anyway?"},"unsignedFile":{"en":"The file is unsigned"},"exportedSigned":{"en":"Signed export saved"},"signFail":{"en":"Signing failed – export without signature"},"verifyWithFile":{"en":"Choose the original file to verify"},"secIntegrity":{"en":"Integrity"},"trustKey":{"en":"Trusted signing key"},"trustNone":{"en":"not pinned"},"trustPin":{"en":"Pin key"},"trustClear":{"en":"Clear pin"},"trustPinned":{"en":"Key pinned"},"trustMatch":{"en":"signed with trusted key"},"trustNotPinned":{"en":"the key is not pinned"},"trustMismatch":{"en":"WARNING: signed with a DIFFERENT key than the pinned one"},"trustMismatchImport":{"en":"The file is signed with a different key than the pinned one. Import anyway?"},"trustCleared":{"en":"Pin cleared"},"extTime":{"en":"External time"},"extTimeFetch":{"en":"Fetch external time"},"extTimeNone":{"en":"no attestation yet"},"extTimeOk":{"en":"External time fetched"},"extTimeFail":{"en":"Could not fetch external time (offline/CORS)"},"extTimeCustomPh":{"en":"Optional JSON time URL"},"secStandard":{"en":"Standard export"},"expStix":{"en":"STIX 2.1"},"expMisp":{"en":"MISP JSON"},"expGraphml":{"en":"GraphML"},"expCsv":{"en":"CSV"},"expDone":{"en":"Export saved"},"expManifest":{"en":"SHA-256 manifest"},"vaultLockedSign":{"en":"Vault is locked – export without signature"},"findingTitle":{"en":"Finding title"},"caseFileKicker":{"en":"CASE FILE //"},"act_case_create":{"en":"Case created"},"act_case_create_auto":{"en":"Case created automatically"},"act_case_status":{"en":"Status changed"},"act_case_priority":{"en":"Priority changed"},"act_finding_add":{"en":"Finding added"},"act_finding_auto_add":{"en":"Search finding added"},"act_finding_auto_update":{"en":"Search finding updated"},"act_finding_remove":{"en":"Finding removed"},"act_note_add":{"en":"Note added"},"act_note_remove":{"en":"Note removed"},"act_link_add":{"en":"Source added"},"act_link_remove":{"en":"Source removed"},"act_evidence_add":{"en":"Evidence added"},"act_relation_add":{"en":"Relation added"},"act_snapshot":{"en":"Snapshot taken"},"act_case_export":{"en":"Case exported"},"act_case_import":{"en":"Case imported"},"act_time_external":{"en":"External time fetched"},"act_other":{"en":"Action"},"cntNotesOne":{"en":"1 entry"},"cntLinksOne":{"en":"1 link"},"cntFindingsOne":{"en":"1 finding"},"cntCustodyOne":{"en":"1 entry"},"cntSnapshotsOne":{"en":"1 snapshot"},"impStandard":{"en":"Import standard"},"expPdf":{"en":"PDF report"},"trustExport":{"en":"Export key"},"trustImport":{"en":"Register key"},"trustRemoveExternal":{"en":"Remove external"},"trustExported":{"en":"Signing key exported"},"trustRegistered":{"en":"External key registered"},"trustImportFail":{"en":"Could not register the key (format or signature)"},"trustLabelPrompt":{"en":"Label for this key (e.g. recipient or colleague):"},"trustPickRemove":{"en":"Number of the external key to remove:"},"trustNoneExternal":{"en":"No external keys registered"},"trustExternal":{"en":"external keys"},"extTimeExportFile":{"en":"Save time attestation"},"extTimeImportFile":{"en":"Load time attestation"},"extTimeImported":{"en":"imported"},"extTimeVerified":{"en":"signature verified"},"extTimeVerifyFail":{"en":"The time attestation could not be verified"},"extTimeManual":{"en":"Record manually"},"extTimeManualSource":{"en":"Source (e.g. TSA receipt, letter, system clock):"},"extTimeManualTs":{"en":"Timestamp (ISO 8601, e.g. 2026-12-03T10:00:00Z):"},"extTimeManualNeed":{"en":"Enter a source for the manual attestation"},"extTimeManualBadTs":{"en":"The timestamp is not a valid ISO 8601 date"},"trustCopy":{"en":"Copy"},"trustCopied":{"en":"Fingerprint copied"},"outCopied":{"en":"Result copied"},"exportCsv":{"en":"CSV"},"exportJson":{"en":"JSON"},"exportDone":{"en":"Exported"},"sendAll":{"en":"Send all results"},"sendAllDone":{"en":"{n} results sent to case"},"secGovernance":{"en":"Governance & GDPR"},"actorNone":{"en":"no actor"},"actorPh":{"en":"Actor (name/initials)"},"actorSave":{"en":"Save actor"},"actorSaved":{"en":"Actor saved"},"days":{"en":"days"},"retentionOffLbl":{"en":"No retention"},"retentionSet":{"en":"Retention set to {n} days"},"retentionOff":{"en":"Retention disabled"},"retentionExpired":{"en":"retention expired"},"retentionNone":{"en":"No cases exceed retention"},"retentionPurgeConfirm":{"en":"Purge {n} case(s) past retention? This cannot be undone."},"retentionPurged":{"en":"{n} case(s) purged"},"btnAnonymize":{"en":"Anonymize case"},"btnPurge":{"en":"Purge case"},"btnRetentionPurge":{"en":"Purge expired"},"anonConfirm":{"en":"Anonymize the case? Personal data in notes, findings and sources is removed. The chain is kept. This cannot be undone."},"anonDone":{"en":"Case anonymized"},"anonBadge":{"en":"anonymized"},"redacted":{"en":"redacted"},"purgeConfirm":{"en":"Permanently purge the case? All data is deleted. This cannot be undone."},"purgeDone":{"en":"Case purged"},"act_case_anonymize":{"en":"Case anonymized"}};
  Object.keys(I18N_EXT).forEach(function(k){ if(I18N.en&&I18N_EXT[k]&&I18N_EXT[k].en) I18N.en[k]=I18N_EXT[k].en; });

  /* v9.478: evidence integrity – SHA-256, chain, snapshots and signed export */
  const SIGNK='hugin_evidence_signing_v1';
  const MAX_EMBED=512*1024;
  function canon(v){
    if(v===null||typeof v!=='object')return JSON.stringify(v);
    if(Array.isArray(v))return '['+v.map(canon).join(',')+']';
    var ks=Object.keys(v).filter(function(k){return v[k]!==undefined;}).sort();
    return '{'+ks.map(function(k){return JSON.stringify(k)+':'+canon(v[k]);}).join(',')+'}';
  }
  async function sha256Hex(data){
    if(!(window.crypto&&window.crypto.subtle))throw new Error('crypto-unavailable');
    var buf;
    if(typeof data==='string')buf=new TextEncoder().encode(data);
    else if(data instanceof ArrayBuffer)buf=data;
    else buf=new Uint8Array(data);
    var digest=await crypto.subtle.digest('SHA-256',buf);
    return Array.prototype.map.call(new Uint8Array(digest),function(b){return ('0'+b.toString(16)).slice(-2);}).join('');
  }
  function toB64(buf){var a=new Uint8Array(buf),s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);}
  function fromB64(v){var b=atob(v),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
  function readAsDataURL(file){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsDataURL(file);});}
  async function getSignKey(){
    if(window.odVaultEnabled&&window.odVaultEnabled()){
      var vk=window.odVaultGetSigningKey?window.odVaultGetSigningKey():null;
      if(!vk||!vk.privateJwk)throw new Error('vault-locked');
      var vp=await crypto.subtle.importKey('jwk',vk.privateJwk,{name:'ECDSA',namedCurve:'P-256'},true,['sign']);
      return {priv:vp,pub:vk.publicJwk};
    }
    var raw=null;try{raw=localStorage.getItem(SIGNK);}catch(e){}
    if(raw){try{var j=JSON.parse(raw);var p=await crypto.subtle.importKey('jwk',j.privateJwk,{name:'ECDSA',namedCurve:'P-256'},true,['sign']);return {priv:p,pub:j.publicJwk};}catch(e){}}
    var kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
    var privJ=await crypto.subtle.exportKey('jwk',kp.privateKey);
    var pubJ=await crypto.subtle.exportKey('jwk',kp.publicKey);
    if(window.odVaultEnabled&&window.odVaultEnabled()&&window.odVaultSetSigningKey){window.odVaultSetSigningKey({privateJwk:privJ,publicJwk:pubJ,createdAt:stamp()});}
    else{try{localStorage.setItem(SIGNK,JSON.stringify({privateJwk:privJ,publicJwk:pubJ,createdAt:stamp()}));}catch(e){}}
    return {priv:kp.privateKey,pub:pubJ};
  }
  async function signPayload(payload){
    var data=canon(payload);var k=await getSignKey();
    var signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k.priv,new TextEncoder().encode(data));
    return {algorithm:'ECDSA-P256-SHA256',payloadSha256:await sha256Hex(data),signature:toB64(signature),publicKey:k.pub,keyId:await sha256Hex(canon(k.pub)),signedAt:stamp()};
  }
  async function verifyPayload(payload,integrity){
    try{
      var pub=await crypto.subtle.importKey('jwk',integrity.publicKey,{name:'ECDSA',namedCurve:'P-256'},true,['verify']);
      var data=canon(payload),hash=await sha256Hex(data),keyId=await sha256Hex(canon(integrity.publicKey));
      var ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,fromB64(integrity.signature),new TextEncoder().encode(data));
      return {ok:ok,hashOk:hash===integrity.payloadSha256,hash:hash,keyId:keyId};
    }catch(e){return {ok:false,hashOk:false,error:String(e)};}
  }
  function buildPayload(d){
    if(d.file&&d.sha256)return {file:d.file,sha256:d.sha256,exportedAt:d.exportedAt};
    if(Array.isArray(d.cases))return {app:d.app,version:d.version,exportedAt:d.exportedAt,cases:d.cases};
    return {app:d.app,version:d.version,exportedAt:d.exportedAt,case:d.case};
  }
  /* v9.501: audit actor – who performs the action (case owner or global actor) */
  const ACTORK='hugin_actor_v1';
  function getActor(){try{return String(localStorage.getItem(ACTORK)||'').trim();}catch(e){return '';}}
  function actorFor(c){return String((c&&c.owner)||getActor()||'').trim().slice(0,100);}
  async function custodyAdd(c,action,detail){
    c.custody=Array.isArray(c.custody)?c.custody:[];
    var prev=c.custody.length?c.custody[c.custody.length-1].hash:'GENESIS';
    var actor=actorFor(c);
    var body={seq:c.custody.length+1,ts:stamp(),action:String(action||''),detail:String(detail||'').slice(0,500),prevHash:prev};
    if(actor)body.actor=actor;
    var hash=await sha256Hex(canon(body));
    c.custody.push(Object.assign({},body,{hash:hash,at:body.ts}));
    return hash;
  }
  async function custodyVerify(c){
    var arr=Array.isArray(c&&c.custody)?c.custody:[],prev='GENESIS';
    for(var i=0;i<arr.length;i++){
      var e=arr[i];
      if(e.seq!==i+1||e.prevHash!==prev)return {ok:false,at:i+1,count:arr.length};
      var body={seq:e.seq,ts:e.ts,action:e.action,detail:e.detail,prevHash:e.prevHash};
      if(e.actor)body.actor=e.actor;
      if(await sha256Hex(canon(body))!==e.hash)return {ok:false,at:i+1,count:arr.length};
      prev=e.hash;
    }
    return {ok:true,count:arr.length};
  }
  function snapshotCase(c){
    var o=JSON.parse(JSON.stringify(c));delete o.custody;delete o.snapshots;
    (o.findings||[]).forEach(function(f){(f.evidence||[]).forEach(function(e){delete e.dataUrl;});});
    return o;
  }

  /* v9.479: trusted key, external time and standard export */
  const TRUSTK='hugin_case_trusted_key_v1';
  const EXTTRUSTK='hugin_case_external_trust_v1';
  function trustedKey(){try{var t=JSON.parse(localStorage.getItem(TRUSTK)||'null');return (t&&t.fingerprint)?t:null;}catch(e){return null;}}
  function externalTrust(){try{var a=JSON.parse(localStorage.getItem(EXTTRUSTK)||'[]');return Array.isArray(a)?a.filter(function(x){return x&&x.fingerprint;}):[];}catch(e){return [];}}
  function saveExternalTrust(a){try{localStorage.setItem(EXTTRUSTK,JSON.stringify(a.slice(0,100)));}catch(e){}}
  function trustStatus(keyId){
    if(!keyId)return {state:'none'};
    var t=trustedKey();
    if(t)return {state:(t.fingerprint===keyId)?'match':'mismatch',pinned:t.fingerprint,actual:keyId,scope:'local'};
    var ext=externalTrust().filter(function(x){return x.fingerprint===keyId;});
    if(ext.length)return {state:'match',pinned:keyId,actual:keyId,scope:'external',label:ext[0].label||''};
    return {state:'none',actual:keyId};
  }
  function trustFingerprintHtml(){
    var t=trustedKey();
    if(t)return '<code class="hc-fp" title="'+esc(t.fingerprint)+'">'+esc(t.fingerprint)+'</code>';
    var ext=externalTrust();
    if(ext.length)return '<span class="hc-tag">'+esc(tr('trustExternal'))+' '+ext.length+'</span>';
    return esc(tr('trustNone'));
  }
  window.huginCopyText=function(txt){try{navigator.clipboard.writeText(txt);}catch(e){}notify(tr('trustCopied'),'success');};
  function lastTimeAtt(c){var a=(c&&c.timeAttestations)||[];return a.length?a[0]:null;}
  function timeAttHtml(c){
    var a=lastTimeAtt(c);
    if(!a)return esc(tr('extTimeNone'));
    var src=a.sourceLabel||a.source||'';
    var flags=[];
    if(a.imported)flags.push(tr('extTimeImported'));
    if(a.verifiedAt)flags.push(tr('extTimeVerified'));
    if(a.origin&&a.origin!=='network')flags.push(a.origin);
    return '<code>'+esc(a.ts)+'</code> <small>'+esc(src)+(flags.length?' · '+esc(flags.join(' · ')):'')+'</small>';
  }
  window.huginTrustPin=async function(){
    try{var k=await getSignKey();var fp=await sha256Hex(canon(k.pub));localStorage.setItem(TRUSTK,JSON.stringify({publicKey:k.pub,fingerprint:fp,pinnedAt:stamp()}));render();notify(tr('trustPinned')+' '+fp.slice(0,16)+'…','success');}
    catch(e){notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('cryptoFail'),'error');}
  };
  window.huginTrustClear=function(){try{localStorage.removeItem(TRUSTK);}catch(e){}render();notify(tr('trustCleared'),'success');};
  window.huginTrustStatus=function(id){return trustStatus(id);};
  window.huginExternalTrustList=function(){return externalTrust();};
  window.huginTrustExport=async function(){
    try{
      var k=await getSignKey();
      var fp=await sha256Hex(canon(k.pub));
      var payload={type:'hugin-signing-key',version:1,fingerprint:fp,publicKey:k.pub,exportedAt:stamp()};
      var integrity=await signPayload(payload);
      downloadText(JSON.stringify(Object.assign({},payload,{integrity:integrity}),null,2),'hugin-signing-key.json','application/json');
      notify(tr('trustExported')+' '+fp.slice(0,16)+'…','success');
    }catch(e){notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('cryptoFail'),'error');}
  };
  window.huginTrustImport=async function(e){
    var f=e.target.files&&e.target.files[0]; e.target.value='';
    if(!f)return;
    try{
      var d=JSON.parse(await f.text());
      if(!d||!d.fingerprint||!d.publicKey)throw new Error('format');
      if(d.integrity){
        var r=await verifyPayload({type:d.type,version:d.version,fingerprint:d.fingerprint,publicKey:d.publicKey,exportedAt:d.exportedAt},d.integrity);
        if(!r.ok||!r.hashOk)throw new Error('signature');
      }
      var fp=await sha256Hex(canon(d.publicKey));
      if(fp!==d.fingerprint)throw new Error('fingerprint');
      var label=window.odAskPrompt?await window.odAskPrompt(tr('trustLabelPrompt'), d.label||'', {title:'Trust key label'}):window.prompt(tr('trustLabelPrompt'), d.label||'') ;
      if(label===null)return;
      var list=externalTrust().filter(function(x){return x.fingerprint!==fp;});
      list.unshift({fingerprint:fp,publicKey:d.publicKey,label:String(label||'').slice(0,80),addedAt:stamp()});
      saveExternalTrust(list);
      render();
      notify(tr('trustRegistered')+' '+fp.slice(0,16)+'…','success');
    }catch(err){notify(tr('trustImportFail'),'error');}
  };
  window.huginTrustRemoveExternal=async function(){
    var ext=externalTrust();
    if(!ext.length){notify(tr('trustNoneExternal'),'warn');return;}
    window._odTrustPick=ext;
    var idx=-1;
    try{ idx=Number(window.odAskPrompt?await window.odAskPrompt(tr('trustPickRemove'),'1',{title:'Remove trusted key'}):window.prompt(tr('trustPickRemove'),'1')); }catch(e){}
    if(!idx||idx<1||idx>ext.length)return;
    ext.splice(idx-1,1);
    saveExternalTrust(ext);
    render();
    notify(tr('trustCleared'),'success');
  };
  function externalTrustList(){
    var ext=externalTrust();
    if(!ext.length)return '';
    return '<div class="hc-int-list">'+ext.map(function(x,i){
      return '<div class="hc-int-item"><span class="hc-int-idx">'+(i+1)+'</span><div class="hc-int-main"><code class="hc-fp" title="'+esc(x.fingerprint)+'">'+esc(x.fingerprint)+'</code><div class="hc-int-meta"><small>'+esc(x.label||'')+' · '+esc(date(x.addedAt))+'</small><button type="button" class="hc-mini" data-copy-fp="'+esc(x.fingerprint)+'">'+esc(tr('trustCopy'))+'</button></div></div></div>';
    }).join('')+'</div>';
  }

  function timeSourceLabel(url){
    if(/worldtimeapi/.test(url))return 'worldtimeapi.org';
    if(/timeapi\.io/.test(url))return 'timeapi.io';
    if(/time\.google/.test(url))return 'time.google.com';
    return url.replace(/^https?:\/\//,'').split('/')[0];
  }
  window.huginTimeAttestationManual=async function(){
    var c=current(); if(!c)return;
    var src=window.odAskPrompt?await window.odAskPrompt(tr('extTimeManualSource'),'',{title:'Time attestation – source'}):window.prompt(tr('extTimeManualSource'),'');
    if(src===null)return;
    src=String(src||'').trim();
    if(!src){notify(tr('extTimeManualNeed'),'warn');return;}
    var ts=window.odAskPrompt?await window.odAskPrompt(tr('extTimeManualTs'),new Date().toISOString(),{title:'Time attestation – timestamp'}):window.prompt(tr('extTimeManualTs'),new Date().toISOString());
    if(ts===null)return;
    ts=String(ts||'').trim();
    if(!ts||isNaN(Date.parse(ts))){notify(tr('extTimeManualBadTs'),'warn');return;}
    try{
      var body=canon({source:src,ts:ts,recordedAt:stamp(),caseId:c.id});
      var h=await sha256Hex(body);
      var att={id:'time_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),
        source:src,sourceLabel:src,ts:new Date(ts).toISOString(),capturedAt:stamp(),
        responseSha256:h,origin:'manual',manual:true};
      c.timeAttestations=c.timeAttestations||[];
      c.timeAttestations.unshift(att);
      if(c.timeAttestations.length>20)c.timeAttestations.length=20;
      c.updatedAt=stamp();
      await custodyAdd(c,'time.external','manual · '+src+' · '+ts);
      save(); render();
      notify(tr('extTimeOk')+' · '+ts,'success');
    }catch(e){notify(tr('cryptoFail'),'error');}
  };
  window.huginTimeAttestationFile=async function(){
    var c=current(); if(!c)return;
    if(!(c.timeAttestations||[]).length){notify(tr('extTimeNone'),'warn');return;}
    try{
      var payload={type:'hugin-time-attestation',version:1,caseId:c.id,requestedAt:stamp(),localTime:new Date().toISOString(),attestations:(c.timeAttestations||[]).slice(0,1)};
      var integrity=await signPayload(payload);
      downloadText(JSON.stringify(Object.assign({},payload,{integrity:integrity}),null,2),'hugin-time-'+c.id+'.json','application/json');
      notify(tr('expDone')+' · '+tr('extTime'),'success');
    }catch(e){notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('cryptoFail'),'error');}
  };
  window.huginTimeAttestationImport=async function(e){
    var f=e.target.files&&e.target.files[0]; e.target.value='';
    if(!f)return;
    var c=current(); if(!c)return;
    try{
      var d=JSON.parse(await f.text());
      if(!d||d.type!=='hugin-time-attestation')throw new Error('format');
      if(!d.integrity||!d.attestations||!d.attestations.length)throw new Error('incomplete');
      var r=await verifyPayload({type:d.type,version:d.version,caseId:d.caseId,requestedAt:d.requestedAt,localTime:d.localTime,attestations:d.attestations},d.integrity);
      if(!r.ok||!r.hashOk)throw new Error('signature');
      var st=trustStatus(r.keyId);
      if(st.state==='mismatch'&&!(window.odAsk?await window.odAsk(tr('trustMismatchImport'),{danger:true,title:'Trust mismatch'}):window.confirm(tr('trustMismatchImport'))))return;
      var a=d.attestations[0];
      c.timeAttestations=c.timeAttestations||[];
      var same=c.timeAttestations.filter(function(x){return x&&(x.id===a.id||(x.ts===a.ts&&x.source===a.source&&x.responseSha256===a.responseSha256));});
      if(same.length){
        same[0].verifiedAt=stamp();
        same[0].verifiedBy=r.keyId;
        same[0].imported=true;
        a=same[0];
        if(same.length>1){ c.timeAttestations=c.timeAttestations.filter(function(x){return !(x&&x.id===a.id&&x!==a);}); }
      } else {
        a.verifiedAt=stamp();
        a.verifiedBy=r.keyId;
        a.imported=true;
        c.timeAttestations.unshift(a);
        if(c.timeAttestations.length>20)c.timeAttestations.length=20;
      }
      c.updatedAt=stamp();
      await custodyAdd(c,'time.external','file · '+(a.ts||'')+' · '+String(a.responseSha256||'').slice(0,12));
      save(); render();
      notify(tr('extTimeVerified')+' · '+(a.ts||''),'success');
    }catch(err){notify(tr('extTimeVerifyFail'),'error');}
  };
  window.huginExternalTime=async function(){
    var c=current();if(!c)return;
    var custom=($('hc-time-url')&&$('hc-time-url').value||'').trim();
    var sources=[];
    if(custom)sources.push({url:custom,parse:function(j){return j.utc_datetime||j.datetime||j.dateTime||j.currentDateTime||j.time||j.utc||j.now;}});
    sources.push({url:'https://worldtimeapi.org/api/timezone/Etc/UTC',parse:function(j){return j.utc_datetime||j.datetime;}});
    sources.push({url:'https://timeapi.io/api/Time/current/zone?timeZone=UTC',parse:function(j){return j.dateTime||j.currentDateTime;}});
    for(var i=0;i<sources.length;i++){
      try{
        var ctrl=typeof AbortController!=='undefined'?new AbortController():null;
        var timer=ctrl?setTimeout(function(){ctrl.abort();},6000):null;
        var r=await fetch(sources[i].url,{cache:'no-store',signal:ctrl?ctrl.signal:undefined});
        if(timer)clearTimeout(timer);
        if(!r.ok)continue;
        var txt=await r.text();var j={};try{j=JSON.parse(txt);}catch(e){}
        var ts=String(sources[i].parse(j)||'').trim();if(!ts)continue;
        var h=await sha256Hex(txt);
        var att={id:'time_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),source:sources[i].url,sourceLabel:timeSourceLabel(sources[i].url),ts:ts,capturedAt:stamp(),responseSha256:h,localDeltaMs:Date.now()-(Date.parse(ts)||Date.now()),origin:'network'};
        c.timeAttestations=c.timeAttestations||[];c.timeAttestations.unshift(att);if(c.timeAttestations.length>20)c.timeAttestations.length=20;
        c.updatedAt=stamp();await custodyAdd(c,'time.external',sources[i].url+' · '+ts+' · '+h.slice(0,12));
        save();render();notify(tr('extTimeOk')+' · '+ts,'success');return;
      }catch(e){}
    }
    notify(tr('extTimeFail'),'warn');
  };
  function downloadText(text,name,mime){var blob=new Blob([text],{type:mime||'application/octet-stream'});var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},1500);}
  async function downloadWithManifest(text,name,mime){
    var h=await sha256Hex(text);downloadText(text,name,mime);
    var exp=stamp();
    try{var integ=await signPayload({file:name,sha256:h,exportedAt:exp});downloadText(JSON.stringify({file:name,sha256:h,exportedAt:exp,integrity:integ},null,2),name+'.manifest.json','application/json');}
    catch(e){downloadText(h+'  '+name+'\n',name+'.sha256','text/plain');}
    notify(tr('expDone')+' · '+tr('expManifest')+' '+h.slice(0,16)+'…','success');
  }
  function uuid4(){try{return crypto.randomUUID();}catch(e){var b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;var s='';for(var i=0;i<16;i++)s+=(i===4||i===6||i===8||i===10?'-':'')+('0'+b[i].toString(16)).slice(-2);return s;}}
  function stixEsc(v){return String(v==null?'':v).replace(/\\/g,'\\\\').replace(/'/g,"\\'");}
  function confScore(v){return v==='high'?85:(v==='low'?25:50);}
  function stixPattern(f){
    var v=String(f.value||'').trim();if(!v)return '';
    if(f.type==='domain')return "[domain-name:value = '"+stixEsc(v)+"']";
    if(f.type==='ip')return (v.indexOf(':')>=0?"[ipv6-addr:value = '":"[ipv4-addr:value = '")+stixEsc(v)+"']";
    if(f.type==='email')return "[email-addr:value = '"+stixEsc(v)+"']";
    if(f.type==='hash'&&/^[a-f0-9]{64}$/i.test(v))return "[file:hashes.'SHA-256' = '"+stixEsc(v.toLowerCase())+"']";
    return '';
  }
  function stixBundle(c){
    var now=stamp(),objs=[],refs=[];
    var identity={type:'identity',spec_version:'2.1',id:'identity--'+uuid4(),created:now,modified:now,name:'Hugin OSINT',identity_class:'system'};
    objs.push(identity);
    (c.findings||[]).forEach(function(f){
      var base={spec_version:'2.1',created:f.createdAt||now,modified:f.updatedAt||f.createdAt||now,name:f.title||'',description:[f.description,f.value,f.source].filter(Boolean).join('\n'),labels:(f.tags||[]).slice(0,20),confidence:confScore(f.confidence)};
      if(f.url)base.external_references=[{source_name:'source',url:f.url}];
      var pat=stixPattern(f);
      if(pat){var ind=Object.assign({type:'indicator',id:'indicator--'+uuid4(),pattern:pat,pattern_type:'stix',valid_from:f.createdAt||now},base);objs.push(ind);refs.push(ind.id);}
      else{var note={type:'note',spec_version:'2.1',id:'note--'+uuid4(),created:base.created,modified:base.modified,content:[f.title,f.value,f.description,f.source].filter(Boolean).join('\n')};objs.push(note);refs.push(note.id);}
    });
    objs.push({type:'report',spec_version:'2.1',id:'report--'+uuid4(),created:now,modified:now,name:c.title,published:now,report_types:['threat-report'],object_refs:refs.length?refs:[identity.id],description:c.summary||''});
    return {type:'bundle',id:'bundle--'+uuid4(),objects:objs};
  }
  function mispType(f){var t=f.type;if(t==='domain')return 'domain';if(t==='ip')return 'ip-dst';if(t==='email')return 'email-src';if(t==='hash')return 'sha256';if(t==='phone')return 'phone-number';if(t==='crypto')return 'btc';return 'text';}
  function mispEvent(c){
    var attrs=(c.findings||[]).map(function(f){return {uuid:uuid4(),timestamp:String(Math.floor((Date.parse(f.createdAt||stamp())||Date.now())/1000)),type:mispType(f),category:(f.type==='domain'||f.type==='ip')?'Network activity':'Other',value:f.value||f.title||'',to_ids:false,comment:[f.title,f.description,f.source].filter(Boolean).join(' | ').slice(0,500)};});
    return {Event:{info:c.title,date:(c.createdAt||stamp()).slice(0,10),uuid:uuid4(),distribution:'0',threat_level_id:'4',analysis:'0',published:false,Attribute:attrs,Object:[]}};
  }
  function xmlEsc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c];});}
  function graphml(c){
    var lines=['<?xml version="1.0" encoding="UTF-8"?>','<graphml xmlns="http://graphml.graphdrawing.org/xmlns">','<key id="label" for="node" attr.name="label" attr.type="string"/>','<key id="kind" for="node" attr.name="kind" attr.type="string"/>','<graph id="G" edgedefault="directed">'];
    var cid='case_'+c.id;lines.push('<node id="'+xmlEsc(cid)+'"><data key="label">'+xmlEsc(c.title)+'</data><data key="kind">case</data></node>');
    (c.findings||[]).forEach(function(f){lines.push('<node id="'+xmlEsc(f.id)+'"><data key="label">'+xmlEsc(f.title||f.value||'')+'</data><data key="kind">'+xmlEsc(f.type||'other')+'</data></node>');lines.push('<edge source="'+xmlEsc(cid)+'" target="'+xmlEsc(f.id)+'"><data key="label">contains</data></edge>');});
    (c.findings||[]).forEach(function(f){(f.relations||[]).forEach(function(r){lines.push('<edge source="'+xmlEsc(f.id)+'" target="'+xmlEsc(r.to)+'"><data key="label">'+xmlEsc(r.type||'related')+'</data></edge>');});});
    lines.push('</graph>','</graphml>');return lines.join('\n');
  }
  function csvEsc(v){v=String(v==null?'':v);if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
  function caseCsv(c){
    var head=['case_id','case_title','finding_id','type','title','value','description','source','confidence','status','tags','relations','evidence_sha256','created_at'];
    var rows=[head.join(',')];
    (c.findings||[]).forEach(function(f){
      var rel=(f.relations||[]).map(function(r){return (r.type||'related')+':'+r.to;}).join(';');
      var ev=(f.evidence||[]).map(function(e){return e.sha256||'';}).filter(Boolean).join(';');
      rows.push([c.id,c.title,f.id,f.type||'',f.title||'',f.value||'',f.description||'',f.source||f.url||'',f.confidence||'',f.status||'',(f.tags||[]).join(';'),rel,ev,f.createdAt||''].map(csvEsc).join(','));
    });
    return rows.join('\n')+'\n';
  }
  window.huginCaseExportStix=async function(){var c=current();if(!c)return;await downloadWithManifest(JSON.stringify(stixBundle(c),null,2),'hugin-'+c.id+'.stix.json','application/json');};
  window.huginCaseExportMisp=async function(){var c=current();if(!c)return;await downloadWithManifest(JSON.stringify(mispEvent(c),null,2),'hugin-'+c.id+'.misp.json','application/json');};
  window.huginCaseExportGraphml=async function(){var c=current();if(!c)return;await downloadWithManifest(graphml(c),'hugin-'+c.id+'.graphml','application/xml');};
  window.huginCaseExportCsv=async function(){var c=current();if(!c)return;await downloadWithManifest(caseCsv(c),'hugin-'+c.id+'.csv','text/csv');};

  /* v9.492: import of standard formats + PDF report with hash manifest */
  function impFinding(c, f, srcLabel){
    var now=stamp();
    f.id=f.id||('entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5));
    f.type=f.type||'other'; f.confidence=f.confidence||'medium'; f.status=f.status||'unverified';
    f.tags=f.tags||[]; f.relations=f.relations||[]; f.evidence=f.evidence||[];
    f.createdAt=f.createdAt||now; f.addedAt=f.addedAt||f.createdAt;
    f.importedFrom=srcLabel;
    if((c.findings||[]).some(function(x){return x.id===f.id;})) f.id=f.id+'_'+Math.random().toString(36).slice(2,6);
    c.findings=c.findings||[]; c.findings.unshift(f);
    return f;
  }
  function parseStixBundle(d, c){
    var objs=(d&&d.objects)||[], n=0, map={};
    objs.forEach(function(o){
      var title='', value='', type='other';
      if(o.type==='indicator'&&o.pattern){
        var m=/\[([a-z0-9-]+):value\s*=\s*'([^']+)'\]/i.exec(o.pattern);
        var mh=/hashes\.'SHA-256'\s*=\s*'([a-f0-9]{64})'/i.exec(o.pattern);
        if(mh){ type='hash'; value=mh[1]; }
        else if(m){ var k=m[1].toLowerCase(); value=m[2]; type=(k==='domain-name')?'domain':(k.indexOf('ipv')===0?'ip':(k==='email-addr'?'email':'other')); }
        title=o.name||value||'STIX indicator';
      } else if(o.type==='note'&&o.content){
        title=String(o.content).split('\n')[0].slice(0,160);
        value='';
      } else return;
      var f=impFinding(c,{title:title,value:value,description:o.description||'',type:type,
        confidence:(o.confidence>=70?'high':(o.confidence&&o.confidence<40?'low':'medium')),
        source:(o.external_references&&o.external_references[0]&&o.external_references[0].url)||'',
        url:(o.external_references&&o.external_references[0]&&o.external_references[0].url)||'',
        tags:(o.labels||[]).slice(0,20), createdAt:o.created||undefined}, 'STIX 2.1');
      map[o.id]=f.id; n++;
    });
    return n;
  }
  function parseMispEvent(d, c){
    var ev=(d&&d.Event)||d||{};
    var attrs=ev.Attribute||(ev.Object||[]).reduce(function(a,o){return a.concat(o.Attribute||[]);},[]);
    var map={'domain':'domain','hostname':'domain','ip-dst':'ip','ip-src':'ip','email-src':'email','email-dst':'email','sha256':'hash','md5':'hash','phone-number':'phone','btc':'crypto'};
    var n=0;
    attrs.forEach(function(a){
      if(!a||!a.value)return;
      impFinding(c,{title:(a.comment||a.value).slice(0,160),value:a.value,description:a.comment||'',
        type:map[a.type]||'other',source:a.comment&&/^https?:/.test(a.comment)?a.comment:'',
        tags:ev.info?[ev.info]:[], createdAt:a.timestamp?new Date(Number(a.timestamp)*1000).toISOString():undefined},'MISP');
      n++;
    });
    return n;
  }
  function parseGraphml(text, c){
    var doc=null;
    try{doc=new DOMParser().parseFromString(text,'application/xml');}catch(e){return 0;}
    if(!doc||doc.querySelector('parsererror'))return 0;
    var nodes={}, n=0;
    Array.prototype.forEach.call(doc.querySelectorAll('node'),function(el){
      var id=el.getAttribute('id'); var label='', kind='other';
      Array.prototype.forEach.call(el.querySelectorAll('data'),function(d){
        var k=d.getAttribute('key'), v=(d.textContent||'').trim();
        if(k==='label')label=v; else if(k==='kind')kind=v;
      });
      if(kind==='case'||!label)return;
      var f=impFinding(c,{title:label,value:'',description:'',type:kind||'other',tags:[]},'GraphML');
      nodes[id]=f.id; n++;
    });
    Array.prototype.forEach.call(doc.querySelectorAll('edge'),function(el){
      var src=nodes[el.getAttribute('source')], dst=nodes[el.getAttribute('target')];
      if(!src||!dst)return;
      var label='related';
      Array.prototype.forEach.call(el.querySelectorAll('data'),function(d){ if(d.getAttribute('key')==='label')label=(d.textContent||'').trim()||'related'; });
      var f=(c.findings||[]).find(function(x){return x.id===src;});
      if(f&&['related','confirms','contradicts','derived'].indexOf(label)>=0){ f.relations=f.relations||[]; f.relations.push({to:dst,type:label}); }
    });
    return n;
  }
  function parseCsvFindings(text, c){
    var lines=text.split(/\r?\n/).filter(function(l){return l.trim();});
    if(lines.length<2)return 0;
    function cells(line){var out=[],cur='',q=false;for(var i=0;i<line.length;i++){var ch=line[i];if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}else if(ch==='"'){q=true;}else if(ch===','){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return out;}
    var head=cells(lines[0]).map(function(h){return h.trim().toLowerCase();});
    var idx=function(k){return head.indexOf(k);};
    var n=0, idMap={}, pending=[];
    for(var i=1;i<lines.length;i++){
      var row=cells(lines[i]); if(!row.length)continue;
      var get=function(k){var j=idx(k);return j>=0?(row[j]||'').trim():'';};
      var title=get('title')||get('value')||get('finding_id');
      if(!title)continue;
      var f=impFinding(c,{title:title,value:get('value'),description:get('description'),type:get('type')||'other',
        confidence:get('confidence')||'medium',status:get('status')||'unverified',
        source:get('source'),url:/^https?:\/\//i.test(get('source'))?get('source'):'',
        tags:get('tags')?get('tags').split(/[;|]/).map(function(x){return x.trim();}).filter(Boolean):[],
        createdAt:get('created_at')||undefined},'CSV');
      if(get('finding_id')) idMap[get('finding_id')]=f.id;
      if(get('relations')) pending.push({f:f,raw:get('relations')});
      n++;
    }
    pending.forEach(function(p){
      p.raw.split(';').forEach(function(part){
        var m=/^([^:]+):(.+)$/.exec(part.trim()); if(!m)return;
        var type=m[1].trim()||'related', target=idMap[m[2].trim()]||m[2].trim();
        if(['related','confirms','contradicts','derived'].indexOf(type)<0) type='related';
        if(target) p.f.relations.push({to:target,type:type});
      });
    });
    return n;
  }
  function importStatus(msg, isError){ var el=$('hc-std-import-status'); if(!el)return; el.textContent=msg||''; el.classList.toggle('is-error',!!isError); }
  window.huginCaseImportStandard=async function(e){
    var f=e.target.files&&e.target.files[0]; e.target.value='';
    if(!f)return;
    var c=current(); if(!c){ notify(tr('importFailed'),'error'); importStatus('Import failed – no active case',true); return; }
    var text=await f.text(), n=0, kind='';
    try{
      if(/^\s*[{[]/.test(text)){
        var d=JSON.parse(text);
        if(Array.isArray(d)) d={type:'bundle',objects:d};
        if(d&&d.type==='bundle'){ kind='STIX 2.1'; n=parseStixBundle(d,c); }
        else if(d&&(d.Event||d.Attribute)){ kind='MISP'; n=parseMispEvent(d,c); }
        else if(d&&(d.cases||d.case)){ e.target.files=null; return window.huginCaseImport({target:{files:[f],value:''}}); }
        else { notify(tr('importFailed'),'error'); importStatus('Import failed – unsupported JSON format',true); return; }
      } else if(/<graphml/i.test(text)){ kind='GraphML'; n=parseGraphml(text,c); }
      else if(/^[^;]*case_id|^case_id|finding_id/i.test(text.split(/\r?\n/)[0])){ kind='CSV'; n=parseCsvFindings(text,c); }
      else { notify(tr('importFailed'),'error'); importStatus('Import failed – expected STIX 2.1, MISP, GraphML or CSV',true); return; }
      if(!n){ notify(tr('importFailed'),'error'); importStatus('Import failed – no findings found in '+f.name,true); return; }
      c.updatedAt=stamp();
      try{ await custodyAdd(c,'case.import',kind+' · '+n); }catch(err){}
      save(); render();
      importStatus('Imported '+kind+' · '+n+' finding'+(n===1?'':'s')+' from '+f.name,false);
      notify(tr('imported')+' · '+kind+' · '+n,'success');
    }catch(err){ notify(tr('importFailed'),'error'); importStatus('Import failed – could not read '+f.name,true); }
  };

  function manifestRows(c){
    var rows=[];
    (c.findings||[]).forEach(function(f){
      (f.evidence||[]).forEach(function(ev){ rows.push([f.title||'',ev.kind||'',ev.title||'',ev.sha256||'',ev.size||'',ev.capturedAt||'']); });
    });
    return rows;
  }
  function reportHtml(c){
    var lang=(function(){var el=document.getElementById('languageSelect');return (el&&el.value)||'en';})();
    var t=function(k){return tr(k);};
    var rows=(c.findings||[]).map(function(f){
      return '<tr><td>'+esc(t('type_'+(f.type||'other')))+'</td><td><strong>'+esc(f.title||'')+'</strong>'
        +(f.value?'<br><code>'+esc(f.value)+'</code>':'')
        +(f.description?'<br><span class="dim">'+esc(f.description)+'</span>':'')
        +'</td><td>'+esc(f.source||f.url||'')+'</td><td>'+esc(t('conf_'+(f.confidence||'medium')))+'</td>'
        +'<td>'+esc(t('status_'+(f.status||'unverified')))+'</td><td>'+esc((f.tags||[]).join(', '))+'</td>'
        +'<td>'+esc(date(f.createdAt))+'</td></tr>';
    }).join('');
    var man=manifestRows(c).map(function(r){
      return '<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td>'+esc(r[2])+'</td><td class="mono">'+esc(r[3])+'</td><td>'+esc(String(r[4]))+'</td><td>'+esc(date(r[5]))+'</td></tr>';
    }).join('');
    var cust=(c.custody||[]).map(function(e){
      return '<tr><td>'+esc(e.seq)+'</td><td>'+esc(date(e.ts))+'</td><td>'+esc(actLabel(e.action))+'</td><td>'+esc(e.detail||'')+'</td><td class="mono">'+esc(e.hash||'')+'</td></tr>';
    }).join('');
    var snaps=(c.snapshots||[]).map(function(sn){
      return '<tr><td>'+esc(date(sn.createdAt))+'</td><td class="mono">'+esc(sn.sha256||'')+'</td><td>'+esc(String(sn.size||0))+'</td></tr>';
    }).join('');
    return '<!DOCTYPE html><html lang="'+esc(lang)+'"><head><meta charset="utf-8"><title>'+esc(caseTitle(c))+'</title><style>'
      +'body{font:12px/1.55 -apple-system,Segoe UI,sans-serif;color:#14203a;margin:28px}h1{font-size:20px;margin:0 0 4px}'
      +'h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#0b5f78;margin:22px 0 6px;border-bottom:1px solid #c8d4e4;padding-bottom:4px}'
      +'.meta{color:#4a5b73;font-size:11px}.dim{color:#4a5b73}.mono{font-family:ui-monospace,Consolas,monospace;font-size:9.5px;word-break:break-all}'
      +'table{width:100%;border-collapse:collapse;font-size:10.5px}th,td{border:1px solid #d5dfec;padding:4px 6px;text-align:left;vertical-align:top}'
      +'th{background:#eef3f9;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em}code{font-family:ui-monospace,Consolas,monospace;font-size:10.5px}'
      +'.warn{background:#fff8e6;border:1px solid #e6c866;padding:8px 10px;font-size:10.5px;margin-top:14px}'
      +'@media print{body{margin:12mm}h2{page-break-after:avoid}tr{page-break-inside:avoid}}'
      +'</style></head><body>'
      +'<h1>'+esc(caseTitle(c))+'</h1>'
      +'<div class="meta">'+esc(t('createdLbl'))+' '+esc(date(c.createdAt))+' · '+esc(t('updatedLbl'))+' '+esc(date(c.updatedAt))+' · '+esc(c.id)+'</div>'
      +(c.summary?'<p>'+esc(c.summary)+'</p>':'')
      +'<h2>'+esc(t('secFindings'))+' ('+((c.findings||[]).length)+')</h2>'
      +'<table><tr><th>'+esc(t('findingType'))+'</th><th>'+esc(t('findingTitle'))+'</th><th>'+esc(t('findingSource'))+'</th><th>'+esc(t('findingConfidence'))+'</th><th>'+esc(t('findingStatus'))+'</th><th>'+esc(t('findingTags'))+'</th><th>'+esc(t('entryCreated'))+'</th></tr>'+rows+'</table>'
      +'<h2>'+esc(t('expManifest'))+'</h2>'
      +'<table><tr><th>'+esc(t('findingTitle'))+'</th><th>'+esc(t('evAdd'))+'</th><th>&nbsp;</th><th>SHA-256</th><th>&nbsp;</th><th>'+esc(t('entryCreated'))+'</th></tr>'+man+'</table>'
      +'<h2>'+esc(t('secCustody'))+' ('+((c.custody||[]).length)+')</h2>'
      +'<table><tr><th>#</th><th>'+esc(t('entryCreated'))+'</th><th>'+esc(t('act_other'))+'</th><th>&nbsp;</th><th>SHA-256</th></tr>'+cust+'</table>'
      +'<h2>'+esc(t('secSnapshots'))+' ('+((c.snapshots||[]).length)+')</h2>'
      +'<table><tr><th>'+esc(t('entryCreated'))+'</th><th>SHA-256</th><th>Bytes</th></tr>'+snaps+'</table>'
      +'<div class="warn">'+esc(t('sigOk'))+': The SHA-256 values above are computed on the stored content. Verify them against '.replace('{v}','')+'Hugin → '+esc(t('secIntegrity'))+' → '+esc(t('btnVerifyChain'))+'.</div>'
      +'</body></html>';
  }
  /* v9.593: read-only diff between two cases or two snapshots. */
  function caseEntries(c){
    var out=[];
    (c.findings||[]).forEach(function(f){ out.push('Finding: '+(f.title||f.value||'')+' | '+(f.source||f.url||'')); });
    (c.notes||[]).forEach(function(n){ out.push('Note: '+(n.text||'')); });
    (c.links||[]).forEach(function(l){ out.push('Link: '+(l.title||'')+' '+(l.url||'')); });
    (c.custody||[]).forEach(function(e){ out.push('Custody #'+e.seq+': '+(e.action||'')+' '+(e.detail||'')); });
    (c.snapshots||[]).forEach(function(s){ out.push('Snapshot: '+(s.sha256||s.id||'')); });
    return out;
  }
  function diffLines(a,b){
    var left={}, adds=[], removals=[];
    a.forEach(function(x){ left[x]=(left[x]||0)+1; });
    b.forEach(function(x){ if(left[x]) left[x]--; else adds.push({k:'add',t:x}); });
    a.forEach(function(x){ if(left[x]){ left[x]--; removals.push({k:'del',t:x}); } });
    return {rows:adds.concat(removals), same:a.length-removals.length};
  }
  function diffModal(){
    var over=document.getElementById('hc-diff-overlay');
    if(over){ over.remove(); return; }
    over=document.createElement('div'); over.id='hc-diff-overlay'; over.className='er-del-overlay open';
    over.addEventListener('click',function(e){ if(e.target===over) over.remove(); });
    var cases=state.cases;
    var opts=cases.map(function(c){ return '<option value="'+esc(c.id)+'">'+esc(caseTitle(c))+'</option>'; }).join('');
    over.innerHTML='<div class="er-del-box"><h3>Compare cases</h3><p>Read-only diff of findings, notes, links, custody and snapshots.</p>'
      +'<div class="od-ct-row"><label>A <select id="hc-diff-a">'+opts+'</select></label><label>B <select id="hc-diff-b">'+opts+'</select></label><button type="button" class="btn btn-primary btn-sm" id="hc-diff-run">Compare</button></div>'
      +'<div id="hc-diff-out" class="hc-diff-out"></div></div>';
    document.body.appendChild(over);
    var selA=over.querySelector('#hc-diff-a'), selB=over.querySelector('#hc-diff-b');
    if(cases.length>1) selB.value=cases[1].id;
    over.querySelector('#hc-diff-run').addEventListener('click',function(){
      var a=cases.find(function(c){return c.id===selA.value}), b=cases.find(function(c){return c.id===selB.value});
      var out=over.querySelector('#hc-diff-out');
      if(!a||!b){ out.textContent='Pick two cases.'; return; }
      var d=diffLines(caseEntries(a),caseEntries(b));
      out.innerHTML='<div class="hc-diff-sum">'+d.rows.filter(function(r){return r.k==='add';}).length+' only in B · '+d.rows.filter(function(r){return r.k==='del';}).length+' only in A · '+d.same+' shared</div>'
        +(d.rows.length?d.rows.map(function(r){ return '<div class="hc-diff-row '+r.k+'"><b>'+(r.k==='add'?'+':'−')+'</b> '+esc(r.t)+'</div>'; }).join(''):'<div class="hc-diff-row">No differences.</div>');
    });
  }
  window.huginCaseDiff=diffModal;
  /* v9.597: find findings/notes/links that appear in more than one case. */
  function normKey(v){ return String(v||'').toLowerCase().replace(/\s+/g,' ').trim(); }
  function dupModal(){
    var over=document.getElementById('hc-dup-overlay');
    if(over){ over.remove(); return; }
    over=document.createElement('div'); over.id='hc-dup-overlay'; over.className='er-del-overlay open';
    over.addEventListener('click',function(e){ if(e.target===over) over.remove(); });
    var groups={};
    function add(kind,key,label,cid){
      if(!key)return;
      var k=kind+'|'+key;
      groups[k]=groups[k]||{kind:kind,label:label,ids:{}};
      groups[k].ids[cid]=1;
    }
    state.cases.forEach(function(c){
      (c.findings||[]).forEach(function(f){ add('Finding',normKey(f.value||f.title),f.title||f.value||'',c.id); });
      (c.notes||[]).forEach(function(n){ add('Note',normKey(n.text).slice(0,160),String(n.text||'').slice(0,100),c.id); });
      (c.links||[]).forEach(function(l){ add('Link',normKey(l.url),l.url||'',c.id); });
    });
    var rows=Object.keys(groups).map(function(k){return groups[k];}).filter(function(g){return Object.keys(g.ids).length>1;}).sort(function(a,b){return Object.keys(b.ids).length-Object.keys(a.ids).length;});
    var titles={}; state.cases.forEach(function(c){titles[c.id]=caseTitle(c);});
    over.innerHTML='<div class="er-del-box"><h3>Duplicate entries across cases</h3><p>Read-only. The same value appears in more than one case.</p>'
      +(rows.length?rows.slice(0,200).map(function(g){
        return '<div class="hc-dup-row"><span class="hc-dup-kind">'+esc(g.kind)+'</span><strong>'+esc(g.label)+'</strong><div class="hc-dup-cases">'+Object.keys(g.ids).map(function(id){return '<button type="button" class="hc-mini" data-dup-open="'+esc(id)+'">'+esc(titles[id]||id)+'</button>';}).join('')+'</div></div>';
      }).join(''):'<div class="hc-diff-row">No duplicates found.</div>')
      +'</div>';
    document.body.appendChild(over);
    over.querySelectorAll('[data-dup-open]').forEach(function(btn){ btn.addEventListener('click',function(){ var id=btn.getAttribute('data-dup-open'); if(window.huginCaseSetActive)window.huginCaseSetActive(id); over.remove(); }); });
  }
  window.huginCaseDuplicates=dupModal;
  /* v9.700: related cases scored by shared tags, findings, links and title words. */
  function relatedModal(){
    var c=current(); if(!c)return;
    var over=document.getElementById('hc-rel-overlay');
    if(over){ over.remove(); return; }
    var tags=new Set(c.tags||[]);
    var vals=new Set((c.findings||[]).map(function(f){return normKey(f.value||f.title)}).filter(Boolean));
    var urls=new Set((c.links||[]).map(function(l){return normKey(l.url)}).filter(Boolean));
    var words=new Set(String(caseTitle(c)+' '+(c.summary||'')).toLowerCase().split(/[^a-z0-9]+/).filter(function(w){return w.length>3}));
    var rows=state.cases.filter(function(x){return x.id!==c.id}).map(function(x){
      var score=0, why=[];
      (x.tags||[]).forEach(function(t){ if(tags.has(t)){score+=2;why.push('#'+t);} });
      (x.findings||[]).forEach(function(f){ if(vals.has(normKey(f.value||f.title))){score+=3;why.push('finding');} });
      (x.links||[]).forEach(function(l){ if(urls.has(normKey(l.url))){score+=2;why.push('link');} });
      String(caseTitle(x)+' '+(x.summary||'')).toLowerCase().split(/[^a-z0-9]+/).forEach(function(w){ if(w.length>3&&words.has(w))score+=1; });
      return {id:x.id,title:caseTitle(x),score:score,why:[...new Set(why)].join(', ')};
    }).filter(function(x){return x.score>0}).sort(function(a,b){return b.score-a.score}).slice(0,20);
    over=document.createElement('div'); over.id='hc-rel-overlay'; over.className='er-del-overlay open';
    over.addEventListener('click',function(e){ if(e.target===over) over.remove(); });
    over.innerHTML='<div class="er-del-box"><h3>Related cases</h3><p>Scored by shared tags, findings, links and title words – read-only.</p>'
      +(rows.length?rows.map(function(x){ return '<div class="hc-dup-row"><span class="hc-dup-kind">'+x.score+'</span><strong>'+esc(x.title)+'</strong> <span style="color:var(--text-muted);font-size:11px;">'+esc(x.why)+'</span> <button type="button" class="hc-mini" data-rel-open="'+esc(x.id)+'">Open</button></div>'; }).join(''):'<div class="hc-diff-row">No related cases found.</div>')
      +'</div>';
    document.body.appendChild(over);
    over.querySelectorAll('[data-rel-open]').forEach(function(btn){ btn.addEventListener('click',function(){ var id=btn.getAttribute('data-rel-open'); if(window.huginCaseSetActive)window.huginCaseSetActive(id); over.remove(); }); });
  }
  window.huginCaseRelated=relatedModal;
  /* v9.593: print-friendly view of the existing report. */
  window.huginCasePrintReport=function(){
    var c=current(); if(!c)return;
    var w=window.open('','_blank');
    if(!w){ notify('Popup blocked','error'); return; }
    w.document.write(reportHtml(c)); w.document.close();
    setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} },400);
  };
  /* v9.704: portfolio report across selected (bulk) or all cases */
  function portfolioCases(){
    if(state.bulkSel && state.bulkSel.size) return state.cases.filter(function(c){return state.bulkSel.has(c.id);});
    return state.cases.slice();
  }
  window.huginCasePortfolioHtml=function(){
    var list=portfolioCases();
    if(!list.length) return '';
    var e=function(v){return esc(v==null?'':v);};
    var rows=list.map(function(c){
      var top=(c.findings||[]).slice(0,6).map(function(f){return '<li><b>'+e(f.title||f.value||'')+'</b>'+(f.value?' — <code>'+e(f.value)+'</code>':'')+(f.source?' <span class="dim">('+e(f.source)+')</span>':'')+'</li>';}).join('');
      return '<section class="pf-case"><h2>'+e(caseTitle(c))+'</h2>'+
        '<p class="meta">'+e(tr('lblStatus'))+': '+e(c.status||'open')+' · '+e(tr('lblPriority'))+': '+e(c.priority||'normal')+' · '+e(tr('lblOwner'))+': '+e(c.owner||'—')+' '+((c.tags||[]).map(function(t){return '#'+e(t);}).join(' '))+'</p>'+
        (c.summary?'<p>'+e(c.summary)+'</p>':'')+
        '<p class="meta">'+e(tr('secFindings'))+': '+(c.findings||[]).length+' · '+e(tr('secNotes'))+': '+(c.notes||[]).length+' · '+e(tr('secSources'))+': '+(c.links||[]).length+' · '+e(tr('secCustody'))+': '+(c.custody||[]).length+'</p>'+
        (top?'<ul>'+top+'</ul>':'<p class="dim">No findings recorded.</p>')+'</section>';
    }).join('');
    var counts={open:0,paused:0,closed:0}; list.forEach(function(c){var st=c.status||'open';if(counts[st]!=null)counts[st]++;});
    var nf=list.reduce(function(a,c){return a+(c.findings||[]).length;},0);
    var nn=list.reduce(function(a,c){return a+(c.notes||[]).length;},0);
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>HUGIN portfolio report</title><style>'+
      'body{font:12px/1.55 -apple-system,Segoe UI,sans-serif;color:#14203a;margin:28px}h1{font-size:22px;margin:0 0 4px}h2{font-size:14px;margin:0 0 4px;color:#0b5f78}'+
      '.meta{color:#4a5b73;font-size:11px}.dim{color:#4a5b73}code{font-family:ui-monospace,Consolas,monospace;font-size:10.5px}'+
      '.pf-sum{margin:10px 0 18px;padding:8px 10px;border:1px solid #d5dfec;border-radius:6px;background:#f4f8fc}'+
      '.pf-case{border:1px solid #d5dfec;border-radius:6px;padding:10px 12px;margin:0 0 12px;page-break-inside:avoid}'+
      'ul{margin:4px 0 0 18px;padding:0}li{margin:1px 0}@media print{body{margin:12mm}}'+
      '</style></head><body><h1>HUGIN portfolio report</h1>'+
      '<p class="meta">Generated '+e(new Date().toISOString().replace('T',' ').slice(0,19))+' UTC · '+list.length+' case(s)</p>'+
      '<div class="pf-sum"><b>Summary:</b> open '+counts.open+' · paused '+counts.paused+' · closed '+counts.closed+' · findings '+nf+' · notes '+nn+'</div>'+
      rows+'</body></html>';
  };
  window.huginCasePortfolioReport=function(){
    var html=window.huginCasePortfolioHtml();
    if(!html){ notify('No cases for the portfolio','warn'); return; }
    var w=window.open('','_blank');
    if(!w){ notify('Popup blocked','error'); return; }
    w.document.write(html); w.document.close();
    setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} },400);
  };
  /* v9.705: Kanban board and task calendar across all cases */
  window.huginCaseKanban=function(){
    return ['open','paused','closed'].map(function(st){
      return { status:st, title: st==='open'?tr('statusActive'):st==='paused'?tr('statusPaused'):tr('statusClosed'),
        cases: state.cases.filter(function(c){ return (c.status||'open')===st; }).map(function(c){ return { id:c.id, title:caseTitle(c), priority:c.priority||'normal', owner:c.owner||'', tasks:(c.tasks||[]).length }; }) };
    });
  };
  window.huginCaseCalendar=function(){
    var items=[];
    state.cases.forEach(function(c){ (c.tasks||[]).forEach(function(t){ if(t.due) items.push({ caseId:c.id, caseTitle:caseTitle(c), title:t.title||'', due:String(t.due), status:t.status||'todo', assignee:t.assignee||'' }); }); });
    items.sort(function(a,b){ return a.due<b.due?-1:a.due>b.due?1:0; });
    var groups=[];
    items.forEach(function(it){ var k=it.due.slice(0,7), g=groups.filter(function(x){return x.month===k;})[0]; if(!g){ g={month:k,items:[]}; groups.push(g); } g.items.push(it); });
    return groups;
  };
  window.huginCaseBoardMove=function(id,st){ var c=state.cases.filter(function(x){return x.id===id;})[0]; if(!c)return; if(['open','paused','closed'].indexOf(st)<0)return; c.status=st; c.updatedAt=stamp(); save(); render(); };
  window.huginCaseViewsHtml=function(mode){
    mode=mode==='calendar'?'calendar':'kanban';
    var html='<div style="display:flex;gap:8px;margin-bottom:10px;"><button type="button" class="hc-mini" data-hc-view="kanban">Kanban</button><button type="button" class="hc-mini" data-hc-view="calendar">Calendar</button></div>';
    if(mode==='kanban'){
      html+='<div class="hc-kb">'+window.huginCaseKanban().map(function(col){
        return '<div class="hc-kb-col"><h4>'+esc(col.title)+' <span class="hc-kb-count">'+col.cases.length+'</span></h4>'+col.cases.map(function(c){
          return '<div class="hc-kb-card hc-prio-'+esc(c.priority)+'" data-kb-open="'+esc(c.id)+'"><strong>'+esc(c.title)+'</strong><small>'+esc(c.owner||'No owner')+' · '+(c.tasks||0)+' task(s)</small><select data-kb-move="'+esc(c.id)+'" aria-label="Case status">'+['open','paused','closed'].map(function(st){return '<option value="'+st+'"'+(col.status===st?' selected':'')+'>'+esc(st)+'</option>';}).join('')+'</select></div>';
        }).join('')+(col.cases.length?'':'<div class="hc-empty-small">No cases</div>')+'</div>';
      }).join('')+'</div>';
    } else {
      var groups=window.huginCaseCalendar();
      html+=groups.length?groups.map(function(g){
        return '<div class="hc-cal-month"><h4>'+esc(g.month)+'</h4>'+g.items.map(function(it){
          var done=it.status==='done'; var overdue=!done&&it.due<new Date().toISOString().slice(0,10);
          return '<div class="hc-cal-item'+(done?' done':'')+(overdue?' overdue':'')+'"><b>'+esc(it.due)+(overdue?' · overdue':'')+'</b> '+esc(it.title)+' <span class="dim">— '+esc(it.caseTitle)+'</span></div>';
        }).join('')+'</div>';
      }).join(''):'<div class="hc-empty-small">No tasks with a due date yet. Add tasks in the task card.</div>';
    }
    return html;
  };
  window.huginCaseViewsOpen=function(mode){
    var over=document.getElementById('hc-views-overlay');
    if(over){ over.remove(); }
    if(mode===false) return;
    mode=mode==='calendar'?'calendar':'kanban';
    over=document.createElement('div'); over.id='hc-views-overlay'; over.className='er-del-overlay open';
    over.addEventListener('click',function(e){ if(e.target===over) over.remove(); });
    function paint(m){
      over.innerHTML='<div class="er-del-box hc-views-box"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><h3>Case board &amp; calendar</h3><button type="button" class="hc-mini" data-hc-view-close>Close</button></div>'+window.huginCaseViewsHtml(m)+'</div>';
      over.querySelectorAll('[data-hc-view]').forEach(function(b){ b.addEventListener('click',function(){ paint(b.getAttribute('data-hc-view')); }); });
      var cl=over.querySelector('[data-hc-view-close]'); if(cl)cl.addEventListener('click',function(){ over.remove(); });
      over.querySelectorAll('[data-kb-move]').forEach(function(sel){ sel.addEventListener('change',function(){ window.huginCaseBoardMove(sel.getAttribute('data-kb-move'),sel.value); paint('kanban'); }); });
      over.querySelectorAll('[data-kb-open]').forEach(function(card){ card.addEventListener('click',function(e){ if(e.target&&e.target.tagName==='SELECT')return; var id=card.getAttribute('data-kb-open'); if(window.huginCaseSetActive)window.huginCaseSetActive(id); over.remove(); }); });
    }
    paint(mode);
    document.body.appendChild(over);
    return over;
  };

  /* v9.705: explicit relations between cases with a reason */
  var CASE_LINKS_KEY='hugin_case_links_v1';
  function caseLinksLoad(){ try { var a=JSON.parse(localStorage.getItem(CASE_LINKS_KEY)||'[]'); return Array.isArray(a)?a:[]; } catch(e){ return []; } }
  function caseLinksSave(a){ try { localStorage.setItem(CASE_LINKS_KEY, JSON.stringify(a.slice(0,200))); } catch(e){} }
  window.huginCaseLinksList=function(id){
    var a=caseLinksLoad(); var out=[];
    a.forEach(function(l){ if(l.a===id||l.b===id){ var oid=l.a===id?l.b:l.a; var oc=state.cases.filter(function(x){return x.id===oid;})[0]; out.push({ id:l.id, caseId:oid, title:oc?caseTitle(oc):oid, reason:l.reason||'', createdAt:l.createdAt||'' }); } });
    return out;
  };
  window.huginCaseLinkAdd=function(otherId,reason){ var c=current(); if(!c||!otherId||otherId===c.id)return null; var a=caseLinksLoad(); if(a.some(function(l){return (l.a===c.id&&l.b===otherId)||(l.a===otherId&&l.b===c.id);}))return null; var l={id:'lk_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),a:c.id,b:otherId,reason:String(reason||'').slice(0,240),createdAt:stamp()}; a.unshift(l); caseLinksSave(a); return l; };
  window.huginCaseLinkRemove=function(linkId){ caseLinksSave(caseLinksLoad().filter(function(l){return l.id!==linkId;})); };
  window.huginCaseLinksOpen=function(){
    var c=current(); if(!c){ notify('No active case','warn'); return null; }
    var over=document.getElementById('hc-links-overlay'); if(over){ over.remove(); return null; }
    over=document.createElement('div'); over.id='hc-links-overlay'; over.className='er-del-overlay open';
    over.addEventListener('click',function(e){ if(e.target===over) over.remove(); });
    function paint(){
      var links=window.huginCaseLinksList(c.id);
      var others=state.cases.filter(function(x){return x.id!==c.id;});
      over.innerHTML='<div class="er-del-box"><h3>Case links</h3><p>Link this case to another case and note why they are related.</p>'+
        '<div class="hc-add-row"><select id="hc-link-target" class="hc-mini-sel">'+others.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(caseTitle(x))+'</option>';}).join('')+'</select><input id="hc-link-reason" type="text" maxlength="240" placeholder="Reason (e.g. same actor, shared infrastructure)"/><button type="button" class="btn btn-primary btn-sm" id="hc-link-add">Link case</button></div>'+
        '<div id="hc-link-list">'+(links.length?links.map(function(l){return '<div class="hc-dup-row"><strong>'+esc(l.title)+'</strong> <span class="dim">'+esc(l.reason)+'</span> <button type="button" class="hc-mini" data-link-open="'+esc(l.caseId)+'">Open</button> <button type="button" class="hc-mini" data-link-del="'+esc(l.id)+'">Remove</button></div>';}).join(''):'<div class="hc-empty-small">No linked cases yet.</div>')+'</div>'+
        '<div style="margin-top:8px;"><button type="button" class="hc-mini" id="hc-links-close">Close</button></div></div>';
      var add=over.querySelector('#hc-link-add'); if(add)add.addEventListener('click',function(){ var tgt=over.querySelector('#hc-link-target'), rs=over.querySelector('#hc-link-reason'); if(tgt&&tgt.value){ window.huginCaseLinkAdd(tgt.value, rs?rs.value:''); paint(); } });
      over.querySelectorAll('[data-link-open]').forEach(function(b){ b.addEventListener('click',function(){ if(window.huginCaseSetActive)window.huginCaseSetActive(b.getAttribute('data-link-open')); over.remove(); }); });
      over.querySelectorAll('[data-link-del]').forEach(function(b){ b.addEventListener('click',function(){ window.huginCaseLinkRemove(b.getAttribute('data-link-del')); paint(); }); });
      var cc=over.querySelector('#hc-links-close'); if(cc)cc.addEventListener('click',function(){ over.remove(); });
    }
    paint(); document.body.appendChild(over); return over;
  };
  window.huginCasePdfReport=async function(){
    var c=current(); if(!c)return;
    var html=reportHtml(c);
    var frame=document.createElement('iframe');
    frame.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;';
    document.body.appendChild(frame);
    try{
      await custodyAdd(c,'case.export','pdf'); save(); render();
    }catch(e){}
    frame.onload=function(){
      try{ frame.contentWindow.focus(); frame.contentWindow.print(); }catch(e){}
      setTimeout(function(){ try{frame.remove();}catch(e){} }, 60000);
    };
    frame.srcdoc=html;
    notify(tr('expDone')+' · PDF','success');
  };
 function normEntry(x,caseTs){
    if(!x||typeof x!=='object')return x;
    const ts=x.createdAt||x.addedAt||caseTs||stamp();
    if(!x.createdAt)x.createdAt=ts;
    if(!x.addedAt)x.addedAt=x.createdAt||ts;
    if(x.updatedAt===undefined&&x.captureTs&&x.captureTs!==Date.parse(x.createdAt))x.updatedAt=new Date(x.captureTs).toISOString();
    if(!Array.isArray(x.tags))x.tags=[];
    if(!Array.isArray(x.relations))x.relations=[];
    if(!Array.isArray(x.evidence))x.evidence=[];
    if(!x.type)x.type='other';
    if(!x.confidence)x.confidence='medium';
    if(!x.status)x.status='unverified';
    x.evidence.forEach(function(e){if(!e.id)e.id='ev_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);if(!e.capturedAt)e.capturedAt=x.createdAt;});
    return x;
  }
  function normCase(c){
    if(!c||typeof c!=='object')return c;
    const ts=c.createdAt||c.updatedAt||stamp();
    ['notes','links','findings'].forEach(k=>{if(Array.isArray(c[k]))c[k]=c[k].map(x=>normEntry(x,ts));});
    if(!Array.isArray(c.custody))c.custody=[];
    if(!Array.isArray(c.snapshots))c.snapshots=[];
    if(!Array.isArray(c.timeAttestations))c.timeAttestations=[];
    if(!Array.isArray(c.tags))c.tags=[];
    if(typeof c.folder!=='string')c.folder='';
    return c;
  }
  function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||'{}');state.cases=Array.isArray(d.cases)?d.cases.filter(x=>x&&x.id&&x.title).map(normCase):[];}catch(e){state.cases=[];}lastSnap=snap();let id=linkLoad().caseId;if(!id){try{id=localStorage.getItem('od-case-active');}catch(e){}}if(id&&state.cases.some(x=>x.id===id)){state.selected=id;syncActive(id);}resetFieldCoalesce();updateUndoUI();}
 function caseUndoKey(e){const t=e.target||{},tag=t.tagName||'';if(/^(INPUT|TEXTAREA|SELECT)$/.test(tag)||t.isContentEditable===true)return;if((e.ctrlKey||e.metaKey)&&!e.altKey&&String(e.key).toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)window.huginCaseRedo();else window.huginCaseUndo();}}
 document.addEventListener('keydown',caseUndoKey);
 function save(opts){ const cur=snap(); const key=opts&&opts.coalesce?String(opts.coalesce):''; const now=Date.now(); if(lastSnap!==null && cur!==lastSnap){ const same=!!key&&lastFieldKey===key&&(now-lastFieldAt)<1000; if(!same){ undoStack.push(lastSnap); if(undoStack.length>50) undoStack.shift(); } redoStack.length=0; if(key){ lastFieldKey=key; lastFieldAt=now; } else { resetFieldCoalesce(); } } else if(!key){ resetFieldCoalesce(); } lastSnap=cur; const ok=persist(); updateUndoUI(); if(ok) setSaveStatus('Saved · '+saveClock(),false); else setSaveStatus('Not saved – storage full',true); }
 const LINKK='hugin_invest_link_v1';
 const CAPK='hugin_case_capture_v1';
 function linkLoad(){try{const d=JSON.parse(localStorage.getItem(LINKK)||'{}');return d&&typeof d==='object'?d:{};}catch(e){return{};}}
 function linkSave(d){d.updatedAt=stamp();try{localStorage.setItem(LINKK,JSON.stringify(d));}catch(e){}}
 function capOn(){try{return localStorage.getItem(CAPK)!=='0';}catch(e){return true;}}
 function capSet(on){try{localStorage.setItem(CAPK,on?'1':'0');}catch(e){}}
 function syncActive(id){try{localStorage.setItem('od-case-active',id);}catch(e){}const L=linkLoad();if(L.caseId!==id){L.caseId=id;linkSave(L);}}
 function SaveSoon(caseId,field){try{save(caseId&&field?{coalesce:caseId+':'+field}:undefined);}catch(e){}}
 function notify(m,t){if(window.odToast)window.odToast(m,t||'success');else if(t==='error')alert(m);}
 function caseTitle(c){return (c&&c.titleKey)?tr(c.titleKey):((c&&c.title)||'');}
 function current(){return state.cases.find(x=>x.id===state.selected)||null;}
 function date(v){try{return new Date(v).toLocaleString();}catch(e){return '';}}
 window.huginCaseNew=function(tplName){const tpl=CASE_TEMPLATES[tplName]||{};const now=stamp();const c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:tpl.title||tr('newCaseTitle'),titleKey:tpl.title?undefined:'newCaseTitle',status:'open',priority:tpl.priority||'normal',summary:'',owner:'',folder:'',tags:(tpl.tags||[]).slice(),createdAt:now,updatedAt:now,notes:tpl.note?[{id:'entry_'+Date.now().toString(36),text:tpl.note,createdAt:now,addedAt:now}]:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};state.cases.unshift(c);state.selected=c.id;syncActive(c.id);save();custodyAdd(c,'case.create',c.title).catch(function(){}).then(function(){save();render();});render();const t=$('hc-title');if(t){t.focus();t.select();}};
 window.huginCaseTemplateNew=function(sel){ if(sel&&sel.value) window.huginCaseNew(sel.value); if(sel) sel.value=''; };
 window.huginCaseTagFilter=function(v){ hcTagFilter=String(v||''); render(); };
 /* v9.700: bulk selection and saved views */
 const VIEW_KEY='hugin_case_views_v1';
 function viewsLoad(){try{const a=JSON.parse(localStorage.getItem(VIEW_KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
 function viewsSave(a){try{localStorage.setItem(VIEW_KEY,JSON.stringify(a.slice(0,30)))}catch(e){}}
 function renderViews(){const sel=$('hc-view-sel');if(!sel)return;const cur=sel.value;const a=viewsLoad();sel.innerHTML='<option value="">Saved views…</option>'+a.map(v=>'<option value="'+esc(v.name)+'"'+(v.name===cur?' selected':'')+'>'+esc(v.name)+'</option>').join('');}
 window.huginCaseSaveView=function(){const q=String($('hc-search')?.value||'').trim();const name=prompt('Name of the saved view:',q||'View');if(!name)return;const a=viewsLoad().filter(v=>v.name!==name);a.unshift({name:name,q:q,tag:hcTagFilter});viewsSave(a);renderViews();};
 window.huginCaseApplyView=function(name){const v=viewsLoad().find(x=>x.name===name);if(!v)return;const s=$('hc-search');if(s)s.value=v.q||'';hcTagFilter=v.tag||'';const tf=$('hc-tag-filter');if(tf)tf.value=hcTagFilter;render();};
 window.huginCaseDeleteView=function(){const sel=$('hc-view-sel');const name=sel?sel.value:'';if(!name)return;viewsSave(viewsLoad().filter(v=>v.name!==name));renderViews();};
 window.huginCaseBulkToggle=function(){state.bulk=!state.bulk;state.bulkSel.clear();const b=$('hc-bulk-toggle');if(b)b.textContent=state.bulk?'Cancel':'Select';const bar=$('hc-bulk-bar');if(bar)bar.style.display=state.bulk?'flex':'none';render();};
 window.huginCaseBulkClear=function(){state.bulkSel.clear();render();};
 window.huginCaseBulkDelete=async function(){const ids=[...state.bulkSel];if(!ids.length)return;const msg='Delete '+ids.length+' case(s) and all their content?';if(!(window.odAsk?await window.odAsk(msg,{danger:true,title:'Delete cases'}):confirm(msg)))return;state.cases=state.cases.filter(c=>ids.indexOf(c.id)<0);if(ids.indexOf(state.selected)>=0)state.selected=state.cases[0]?.id||null;state.bulkSel.clear();save();};
 window.huginCaseBulkStatus=function(){const ids=[...state.bulkSel];if(!ids.length)return;const v=prompt('New status (open, paused, closed):','closed');if(!v)return;const st=['open','paused','closed'].indexOf(v.trim())>=0?v.trim():'open';state.cases.forEach(c=>{if(ids.indexOf(c.id)>=0){c.status=st;c.updatedAt=stamp();}});save();};
 window.huginCaseBulkTag=function(){const ids=[...state.bulkSel];if(!ids.length)return;const tag=prompt('Tag to add:');if(!tag)return;state.cases.forEach(c=>{if(ids.indexOf(c.id)>=0){c.tags=c.tags||[];if(c.tags.indexOf(tag)<0)c.tags.push(tag);c.updatedAt=stamp();}});save();};
 window.huginCaseTagsSave=function(id,val){ const c=state.cases.find(x=>x.id===id); if(!c)return; c.tags=String(val||'').split(',').map(t=>t.trim()).filter(Boolean); c.updatedAt=stamp(); save(); render(); };
 window.huginCaseFolderSave=function(id,val){ const c=state.cases.find(x=>x.id===id); if(!c)return; c.folder=String(val||'').trim(); c.updatedAt=stamp(); save(); render(); };
 window.huginCaseRender=render;
 function pendingReviewCount(c){ return (Array.isArray(c&&c.findings)?c.findings:[]).filter(function(f){ return !!(f&&f.review&&f.review.requested===true); }).length; }
 window.huginCasePendingReviewCount=pendingReviewCount;
 function render(){const list=$('hc-list'),work=$('hc-workspace');if(!list||!work)return;if(!work.__hcCopyDelegated){work.__hcCopyDelegated=true;work.addEventListener('click',function(e){const b=e.target&&e.target.closest?e.target.closest('[data-copy-fp]'):null;if(b&&window.huginCopyText){try{window.huginCopyText(b.getAttribute('data-copy-fp'));}catch(err){}}});}renderViews();const bc=$('hc-bulk-count');if(bc)bc.textContent=state.bulkSel.size+' selected';const q=String($('hc-search')?.value||'').toLowerCase().trim();const cases=state.cases.filter(c=>(caseTitle(c)+' '+(c.summary||'')+' '+(c.owner||'')+' '+(c.folder||'')+' '+(c.tags||[]).join(' ')).toLowerCase().includes(q)).filter(c=>!hcTagFilter||(c.tags||[]).indexOf(hcTagFilter)>=0);$('hc-count').textContent=state.cases.length;$('hc-open').textContent=state.cases.filter(c=>c.status==='open').length;$('hc-closed').textContent=state.cases.filter(c=>c.status==='closed').length;var tf=$('hc-tag-filter');if(tf){var tags={};state.cases.forEach(x=>(x.tags||[]).forEach(g=>tags[g]=1));var cur=tf.value;tf.innerHTML='<option value="">All tags</option>'+Object.keys(tags).sort().map(g=>'<option value="'+esc(g)+'"'+(g===cur?' selected':'')+'>#'+esc(g)+'</option>').join('');}
 list.innerHTML=cases.length?cases.map(c=>'<button type="button" class="hc-case-item hc-prio-'+(['low','normal','high','urgent'].indexOf(c.priority)>=0?c.priority:'low')+(c.id===state.selected?' active':'')+(state.bulk?' hc-bulk-mode':'')+(state.bulkSel.has(c.id)?' hc-bulk-sel':'')+'" data-hc-id="'+esc(c.id)+'">'+(state.bulk?'<span class="hc-bulk-mark">'+(state.bulkSel.has(c.id)?'✓':'○')+'</span>':'')+'<strong>'+esc(caseTitle(c))+'</strong><div class="hc-case-meta"><span class="hc-status '+(c.status==='closed'?'closed':c.status==='paused'?'paused':'')+'">'+(c.status==='closed'?tr('statusClosed'):c.status==='paused'?tr('statusPaused'):tr('statusActive'))+'</span><span>'+esc(date(c.updatedAt))+'</span></div>'+(function(){var n=pendingReviewCount(c);return n?'<span class="hc-review-badge" data-hc-review-pending="'+n+'" title="Findings with an open review request">Review pending: '+n+'</span>':'';})()+(typeof window.odCollabCasePending==='function'&&window.odCollabCasePending(c.id)?'<span class="hc-sync-pending">Pending sync</span>':'')+((c.folder||(c.tags||[]).length)?'<div class="hc-case-tags">'+(c.folder?'<span class="hc-tag">'+esc(c.folder)+'</span>':'')+(c.tags||[]).map(t=>'<span class="hc-tag">#'+esc(t)+'</span>').join('')+'</div>':'')+'</button>').join(''):'<div class="hc-empty-small">'+(state.cases.length?tr('noMatch'):tr('emptyList'))+'</div>';
 list.querySelectorAll('[data-hc-id]').forEach(b=>b.addEventListener('click',()=>{if(state.bulk){const id=b.dataset.hcId;if(state.bulkSel.has(id))state.bulkSel.delete(id);else state.bulkSel.add(id);render();return;}state.selected=b.dataset.hcId;syncActive(state.selected);render();}));const c=current();if(!c){work.innerHTML='<div class="hc-welcome"><div class="hc-welcome-icon">⌕</div><h3>'+esc(tr('welcomeTitle'))+'</h3><p>'+esc(tr('welcomeTextSelect'))+'</p><div class="hc-welcome-actions"><button class="btn btn-success" type="button" onclick="huginCaseNew()">'+esc(tr('btnCreate'))+'</button><button class="btn btn-secondary" type="button" onclick="huginCaseDemoLoad()" title="Loads a fictional seeded investigation. Existing cases are kept.">'+esc(tr('btnDemo'))+'</button></div></div>';return;}
 work.innerHTML=`<div class="hc-editor-head"><div><div class="hc-kicker">${esc(tr('caseFileKicker'))} ${esc(c.id.slice(-8).toUpperCase())}</div><h3>${esc(caseTitle(c))}</h3><small>${esc(tr('createdLbl'))} ${esc(date(c.createdAt))} · ${esc(tr('updatedLbl'))} ${esc(date(c.updatedAt))}</small></div><div class="hc-editor-actions">${window.odCaseInboxFollowHtml?window.odCaseInboxFollowHtml(c.id):''}<button class="btn btn-secondary btn-sm" type="button" onclick="huginCaseExportOne()">${esc(tr('btnExportCase'))}</button><button class="btn btn-secondary btn-sm" type="button" onclick="huginCaseSnapshot()">${esc(tr('btnSnapshot'))}</button><button class="btn btn-secondary btn-sm" type="button" onclick="document.getElementById('hc-verify-file').click()">${esc(tr('btnVerifyFile'))}</button><input id="hc-verify-file" type="file" accept="application/json,.json" hidden onchange="huginCaseVerifyFile(event)"><button class="btn btn-danger btn-sm" type="button" onclick="huginCaseDelete()">${esc(tr('btnDeleteCase'))}</button></div></div>
 <div class="hc-form-grid"><div class="hc-field full"><label for="hc-title">${esc(tr('lblTitle'))}</label><input id="hc-title" maxlength="160" value="${esc(caseTitle(c))}" oninput="huginCaseField('title',this.value)"></div><div class="hc-field"><label for="hc-status">${esc(tr('lblStatus'))}</label><select id="hc-status" onchange="huginCaseField('status',this.value)"><option value="open" ${c.status==='open'?'selected':''}>${esc(tr('statusActive'))}</option><option value="paused" ${c.status==='paused'?'selected':''}>${esc(tr('statusPaused'))}</option><option value="closed" ${c.status==='closed'?'selected':''}>${esc(tr('statusClosed'))}</option></select></div><div class="hc-field"><label for="hc-priority">${esc(tr('lblPriority'))}</label><select id="hc-priority" class="hc-prio hc-prio-${['low','normal','high','urgent'].indexOf(c.priority)>=0?c.priority:'low'}" onchange="huginCaseField('priority',this.value);this.className='hc-prio hc-prio-'+this.value"><option value="low" ${c.priority==='low'?'selected':''}>${esc(tr('prioLow'))}</option><option value="normal" ${c.priority==='normal'?'selected':''}>${esc(tr('prioNormal'))}</option><option value="high" ${c.priority==='high'?'selected':''}>${esc(tr('prioHigh'))}</option><option value="urgent" ${c.priority==='urgent'?'selected':''}>${esc(tr('prioUrgent'))}</option></select></div><div class="hc-field"><label for="hc-owner">${esc(tr('lblOwner'))}</label><input id="hc-owner" maxlength="100" value="${esc(c.owner||'')}" oninput="huginCaseField('owner',this.value)" placeholder="${esc(tr('ownerPh'))}"></div><div class="hc-field"><label for="hc-folder">Folder</label><input id="hc-folder" maxlength="80" value="${esc(c.folder||'')}" onchange="huginCaseFolderSave('${esc(c.id)}',this.value)" placeholder="e.g. Clients / 2026"></div><div class="hc-field"><label for="hc-tags">Tags (comma separated)</label><input id="hc-tags" maxlength="200" value="${esc((c.tags||[]).join(', '))}" onchange="huginCaseTagsSave('${esc(c.id)}',this.value)" placeholder="breach, urgent, review"></div><div class="hc-field full"><label for="hc-summary">${esc(tr('lblSummary'))}</label><textarea id="hc-summary" maxlength="5000" oninput="huginCaseField('summary',this.value)" placeholder="${esc(tr('summaryPh'))}">${esc(c.summary||'')}</textarea></div></div>
 <div class="hc-section-title"><h4>${esc(tr('secNotes'))}</h4><span class="hc-priority">${esc(trC('cntNotes',(c.notes||[]).length))}</span></div><div class="hc-add-row"><textarea id="hc-note-text" rows="2" maxlength="5000" placeholder="${esc(tr('notePh'))}"></textarea><button class="btn btn-primary btn-sm" type="button" onclick="huginCaseAdd('notes')">${esc(tr('btnAddNote'))}</button></div><div id="hc-notes">${entries(c.notes,'note')}</div>
 <div class="hc-section-title"><h4>${esc(tr('secSources'))}</h4><span class="hc-priority">${esc(trC('cntLinks',(c.links||[]).length))}</span></div><div class="hc-add-row"><input id="hc-link-title" maxlength="160" placeholder="${esc(tr('srcTitlePh'))}"><input id="hc-link-url" type="url" placeholder="https://…"><button class="btn btn-secondary btn-sm" type="button" onclick="huginCaseAdd('links')">${esc(tr('btnAddSource'))}</button></div><div id="hc-links">${entries(c.links,'link')}</div>
 <div class="hc-section-title"><h4>${esc(tr('secFindings'))}</h4><span class="hc-priority">${esc(trC('cntFindings',(c.findings||[]).length))}</span></div><div class="hc-add-row hc-finding-form"><div class="hc-field"><label>${esc(tr('findingType'))}</label><select id="hc-finding-type">${typeOptions()}</select></div><div class="hc-field"><label>${esc(tr('findingTitle'))}</label><input id="hc-finding-title" maxlength="180" placeholder="${esc(tr('findingTitlePh'))}"></div><div class="hc-field"><label>${esc(tr('findingValue'))}</label><input id="hc-finding-value" maxlength="300" placeholder="${esc(tr('findingValuePh'))}"></div><div class="hc-field"><label>${esc(tr('findingSource'))}</label><input id="hc-finding-source" maxlength="400" placeholder="${esc(tr('findingSourcePh'))}"></div><div class="hc-field"><label>${esc(tr('findingConfidence'))}</label><select id="hc-finding-confidence">${confOptions()}</select></div><div class="hc-field"><label>${esc(tr('findingStatus'))}</label><select id="hc-finding-status">${statusOptions()}</select></div><div class="hc-field"><label>${esc(tr('findingTags'))}</label><input id="hc-finding-tags" maxlength="200" placeholder="${esc(tr('findingTagsPh'))}"></div><div class="hc-field"><label>${esc(tr('findingRelTo'))}</label><select id="hc-finding-rel-to">${relOptions(c)}</select></div><div class="hc-field"><label>${esc(tr('findingRelType'))}</label><select id="hc-finding-rel-type">${relTypeOptions()}</select></div><div class="hc-field full"><label>${esc(tr('findingDesc'))}</label><textarea id="hc-finding-desc" rows="2" maxlength="3000" placeholder="${esc(tr('findingDescPh'))}"></textarea></div><div class="hc-field full"><label>${esc(tr('findingFile'))}</label><label class="od-file-pick hc-file-pick"><span id="hc-finding-file-label">Choose file</span><input type="file" id="hc-finding-file" class="od-file-native" onchange="huginFindingFilePick(this)"></label></div><button class="btn btn-secondary btn-sm" type="button" onclick="huginFindingAdd()">${esc(tr('btnAddFinding'))}</button></div><div id="hc-findings">${findingEntries(c)}</div><div class="hc-section-title"><h4>${esc(tr('secCustody'))}</h4><span class="hc-priority">${esc(trC('cntCustody',(c.custody||[]).length))}</span></div><div class="hc-add-row"><button class="btn btn-secondary btn-sm" type="button" onclick="huginCustodyVerifyUI()">${esc(tr('btnVerifyChain'))}</button></div><div id="hc-custody">${custodyEntries(c)}</div>${governancePanel(c)}<div class="hc-section-title"><h4>${esc(tr('secSnapshots'))}</h4><span class="hc-priority">${esc(trC('cntSnapshots',(c.snapshots||[]).length))}</span></div><div id="hc-snapshots">${snapshotEntries(c)}</div><div class="hc-section-title"><h4>${esc(tr('secIntegrity'))}</h4></div><div class="hc-integrity"><div class="hc-int-row"><strong>${esc(tr('trustKey'))}:</strong> <span class="hc-int-val">${trustFingerprintHtml()}</span></div><div class="hc-int-row hc-int-sub hc-int-actions"><button type="button" class="hc-mini" onclick="huginTrustPin()">${esc(tr('trustPin'))}</button> <button type="button" class="hc-mini" onclick="huginTrustClear()">${esc(tr('trustClear'))}</button> <button type="button" class="hc-mini" onclick="huginTrustExport()">${esc(tr('trustExport'))}</button> <button type="button" class="hc-mini" onclick="document.getElementById('hc-trust-import').click()">${esc(tr('trustImport'))}</button> <button type="button" class="hc-mini" onclick="huginTrustRemoveExternal()">${esc(tr('trustRemoveExternal'))}</button><input id="hc-trust-import" type="file" accept=".json,application/json" hidden onchange="huginTrustImport(event)"></div>${externalTrustList()}<div class="hc-int-row"><strong>${esc(tr('extTime'))}:</strong> <span class="hc-int-val">${timeAttHtml(c)}</span></div><div class="hc-int-row hc-int-sub"><input id="hc-time-url" placeholder="${esc(tr('extTimeCustomPh'))}"><button type="button" class="hc-mini" onclick="huginExternalTime()">${esc(tr('extTimeFetch'))}</button> <button type="button" class="hc-mini" onclick="huginTimeAttestationFile()">${esc(tr('extTimeExportFile'))}</button> <button type="button" class="hc-mini" onclick="huginTimeAttestationManual()">${esc(tr('extTimeManual'))}</button> <button type="button" class="hc-mini" onclick="document.getElementById('hc-time-import').click()">${esc(tr('extTimeImportFile'))}</button><input id="hc-time-import" type="file" accept=".json,application/json" hidden onchange="huginTimeAttestationImport(event)"></div><div class="hc-int-row hc-std-export"><strong>${esc(tr('secStandard'))}:</strong> <button type="button" class="hc-mini" onclick="huginCaseExportStix()">${esc(tr('expStix'))}</button> <button type="button" class="hc-mini" onclick="huginCaseExportMisp()">${esc(tr('expMisp'))}</button> <button type="button" class="hc-mini" onclick="huginCaseExportGraphml()">${esc(tr('expGraphml'))}</button> <button type="button" class="hc-mini" onclick="huginCaseExportCsv()">${esc(tr('expCsv'))}</button> <button type="button" class="hc-mini" onclick="document.getElementById('hc-std-import').click()">${esc(tr('impStandard'))}</button> <button type="button" class="hc-mini" onclick="huginCasePdfReport()">${esc(tr('expPdf'))}</button><input id="hc-std-import" type="file" accept=".json,.csv,.graphml,.xml,application/json,text/csv" hidden onchange="huginCaseImportStandard(event)"></div><span id="hc-std-import-status" class="hc-import-status" role="status" aria-live="polite"></span></div>`;
 }
  function typeOptions(){return [['person','type_person'],['domain','type_domain'],['ip','type_ip'],['email','type_email'],['phone','type_phone'],['crypto','type_crypto'],['hash','type_hash'],['document','type_document'],['search','type_search'],['other','type_other']].map(function(p){return '<option value="'+p[0]+'">'+esc(tr(p[1]))+'</option>';}).join('');}
  function confOptions(){return [['low','conf_low'],['medium','conf_medium'],['high','conf_high']].map(function(p){return '<option value="'+p[0]+'"'+(p[0]==='medium'?' selected':'')+'>'+esc(tr(p[1]))+'</option>';}).join('');}
  function statusOptions(){return [['unverified','status_unverified'],['verified','status_verified'],['rejected','status_rejected']].map(function(p){return '<option value="'+p[0]+'">'+esc(tr(p[1]))+'</option>';}).join('');}
  function relTypeOptions(){return [['related','rel_related'],['confirms','rel_confirms'],['contradicts','rel_contradicts'],['derived','rel_derived']].map(function(p){return '<option value="'+p[0]+'">'+esc(tr(p[1]))+'</option>';}).join('');}
  function relOptions(c){var fs=c.findings||[];return '<option value="">'+esc(tr('relNone'))+'</option>'+fs.map(function(f){return '<option value="'+esc(f.id)+'">'+esc((f.title||tr('entryFallback')).slice(0,70))+'</option>';}).join('');}
  function findingEntries(c){
    var fs=(c.findings||[]).slice().reverse();
    if(!fs.length)return '<div class="hc-empty-small">'+esc(tr('noEntries'))+'</div>';
    return fs.map(function(f){
      var type=f.type||'other',conf=f.confidence||'medium',st=f.status||'unverified';
      var badges='<span class="hc-badge">'+esc(tr('type_'+type))+'</span><span class="hc-badge hc-b-'+esc(conf)+'">'+esc(tr('conf_'+conf))+'</span><span class="hc-badge hc-s-'+esc(st)+'">'+esc(tr('status_'+st))+'</span>';
      var tags=(f.tags||[]).map(function(t){return '<span class="hc-tag">#'+esc(t)+'</span>';}).join(' ');
      var rels=(f.relations||[]).map(function(r){var t=(c.findings||[]).find(function(x){return x.id===r.to;});return '<span class="hc-rel">↳ '+esc(t?t.title:r.to)+' <em>('+esc(tr('rel_'+(r.type||'related')))+')</em></span>';}).join(' ');
      var evs=(f.evidence||[]).map(function(e){var evt=e.kind==='text'?'':(e.title||(e.kind==='snapshot'?tr('evSnapshot'):''));return '<div class="hc-ev"><span class="hc-ev-kind">'+esc(tr(e.kind==='file'?'evFile':e.kind==='snapshot'?'evSnapshot':'evText'))+'</span><code>'+esc((e.sha256||'').slice(0,16))+'…</code><small>'+esc(evt)+' · '+esc(date(e.capturedAt))+'</small><button type="button" class="hc-mini" onclick="huginEvidenceVerify(\''+esc(f.id)+'\',\''+esc(e.id)+'\')">'+esc(tr('btnVerify'))+'</button></div>';}).join('');
      var others=(c.findings||[]).filter(function(x){return x.id!==f.id;});
      var relAdd=others.length?'<div class="hc-rel-add"><select id="hc-rel-'+esc(f.id)+'">'+others.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.title||tr('entryFallback'))+'</option>';}).join('')+'</select><button type="button" class="hc-mini" onclick="huginFindingRelate(\''+esc(f.id)+'\')">'+esc(tr('btnRelate'))+'</button></div>':'';
      return '<div class="hc-entry hc-finding"><div class="hc-entry-row"><strong>'+esc(f.title||tr('entryFallback'))+'</strong><button type="button" title="'+esc(tr('delEntryTip'))+'" onclick="huginCaseRemove(\'findings\',\''+esc(f.id)+'\')"></button></div><div class="hc-badges">'+badges+'</div>'+(f.value?'<p class="hc-value"><code>'+esc(f.value)+'</code></p>':'')+(f.url?'<a href="'+odCaseSafeHref(f.url)+'" target="_blank" rel="noopener noreferrer">'+esc(f.url)+'</a>':'')+(f.source&&f.source!==f.url?'<p class="hc-src">'+esc(tr('findingSource'))+': '+esc(f.source)+'</p>':'')+(f.description?'<p>'+esc(f.description)+'</p>':'')+(tags?'<div class="hc-tags">'+tags+'</div>':'')+(rels?'<div class="hc-rels">'+rels+'</div>':'')+'<div class="hc-ev-list">'+evs+'<button type="button" class="hc-mini" onclick="huginEvidenceAttach(\''+esc(f.id)+'\')">+ '+esc(tr('evAdd'))+'</button></div>'+relAdd+entryTs(f)+'</div>';
    }).join('');
  }
  function actLabel(a){
    var map={'case.create':'act_case_create','case.create.auto':'act_case_create_auto','case.status':'act_case_status','case.priority':'act_case_priority','finding.add':'act_finding_add','finding.auto.add':'act_finding_auto_add','finding.auto.update':'act_finding_auto_update','findings.remove':'act_finding_remove','notes.remove':'act_note_remove','links.remove':'act_link_remove','note.add':'act_note_add','link.add':'act_link_add','evidence.add':'act_evidence_add','relation.add':'act_relation_add','snapshot':'act_snapshot','case.export':'act_case_export','case.import':'act_case_import','time.external':'act_time_external','case.anonymize':'act_case_anonymize'};
    var k=map[a]||'act_other';
    var d=(I18N.en&&I18N.en[k])||'';
    return d||a;
  }
  function custodyEntries(c){
    var arr=(c.custody||[]).slice().reverse();
    if(!arr.length)return '<div class="hc-empty-small">'+esc(tr('noCustody'))+'</div>';
    return arr.map(function(e){return '<div class="hc-custody-row"><span class="hc-custody-seq">#'+esc(e.seq)+'</span><span class="hc-custody-act">'+esc(actLabel(e.action))+'</span>'+(e.actor?'<span class="hc-custody-actor">'+esc(e.actor)+'</span>':'')+'<small>'+esc(date(e.ts))+' · '+esc(e.detail||'')+'</small><code>'+esc((e.hash||'').slice(0,20))+'…</code></div>';}).join('');
  }
  function snapshotEntries(c){
    var arr=(c.snapshots||[]).slice().reverse();
    if(!arr.length)return '<div class="hc-empty-small">'+esc(tr('noSnapshots'))+'</div>';
    return arr.map(function(s){return '<div class="hc-snapshot-row"><span>'+esc(date(s.createdAt))+'</span><code>'+esc((s.sha256||'').slice(0,20))+'…</code><small>'+esc(String(s.size||0))+' B</small><button type="button" class="hc-mini" onclick="huginSnapshotVerify(\''+esc(s.id)+'\')">'+esc(tr('btnVerify'))+'</button></div>';}).join('');
  }
  /* v9.501: audit actor + GDPR panel */
  function governancePanel(c){
    var rd=retentionDays();
    var expired=retentionExpired(c);
    var actor=actorFor(c);
    return '<div class="hc-int-row"><strong>'+esc(tr('secGovernance'))+':</strong> <span class="hc-int-val"><code>'+esc(actor||tr('actorNone'))+'</code>'+(c.anonymizedAt?' <span class="hc-tag">'+esc(tr('anonBadge'))+'</span>':'')+(expired?' <span class="hc-tag hc-tag-warn">'+esc(tr('retentionExpired'))+'</span>':'')+'</span></div>'
      +'<div class="hc-int-row hc-int-sub">'
      +'<input id="hc-actor" maxlength="100" placeholder="'+esc(tr('actorPh'))+'" value="'+esc(getActor())+'">'
      +'<button type="button" class="hc-mini" onclick="huginActorSet(document.getElementById(\'hc-actor\').value)">'+esc(tr('actorSave'))+'</button>'
      +'<select id="hc-retention" onchange="huginRetentionSet(this.value)">'
      +'<option value="0"'+(rd===0?' selected':'')+'>'+esc(tr('retentionOffLbl'))+'</option>'
      +'<option value="30"'+(rd===30?' selected':'')+'>30 '+esc(tr('days'))+'</option>'
      +'<option value="90"'+(rd===90?' selected':'')+'>90 '+esc(tr('days'))+'</option>'
      +'<option value="180"'+(rd===180?' selected':'')+'>180 '+esc(tr('days'))+'</option>'
      +'<option value="365"'+(rd===365?' selected':'')+'>365 '+esc(tr('days'))+'</option>'
      +'</select>'
      +'<button type="button" class="hc-mini" onclick="huginCaseAnonymize()">'+esc(tr('btnAnonymize'))+'</button>'
      +'<button type="button" class="hc-mini" onclick="huginCasePurge(\''+esc(c.id)+'\')">'+esc(tr('btnPurge'))+'</button>'
      +'<button type="button" class="hc-mini" onclick="huginRetentionPurge()">'+esc(tr('btnRetentionPurge'))+'</button>'
      +'</div>';
  }
 function entryTs(x){
    const parts=[];
    const created=x.createdAt||x.addedAt;
    if(created)parts.push(esc(tr('entryCreated'))+': '+esc(date(created)));
    if(x.addedAt&&x.addedAt!==x.createdAt)parts.push(esc(tr('entryAdded'))+': '+esc(date(x.addedAt)));
    if(x.updatedAt&&x.updatedAt!==x.createdAt&&x.updatedAt!==x.addedAt)parts.push(esc(tr('entryUpdated'))+': '+esc(date(x.updatedAt)));
    return parts.length?'<small class="hc-entry-ts">'+parts.join(' · ')+'</small>':'';
  }
  function odCaseSafeHref(value){try{var u=new URL(String(value||''),window.location.href);return (u.protocol==='http:'||u.protocol==='https:')?esc(u.href):'#';}catch(e){return '#';}}
  function entries(arr,type){if(!arr||!arr.length)return '<div class="hc-empty-small">'+esc(tr('noEntries'))+'</div>';return arr.slice().reverse().map(x=>'<div class="hc-entry"><div class="hc-entry-row"><strong>'+esc(x.title||x.text||tr('entryFallback'))+'</strong><button type="button" title="'+esc(tr('delEntryTip'))+'" onclick="huginCaseRemove(\''+type+'\',\''+esc(x.id)+'\')"></button></div>'+(x.url?'<a href="'+odCaseSafeHref(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.url)+'</a>':'')+(x.text?'<p>'+esc(x.text)+'</p>':'')+(x.description?'<p>'+esc(x.description)+'</p>':'')+entryTs(x)+'</div>').join('');}
 window.huginCaseField=function(k,v){const c=current();if(!c)return;c[k]=v;if(k==='title')delete c.titleKey;c.updatedAt=stamp();if(k==='status'||k==='priority'){save({coalesce:c.id+':'+k});custodyAdd(c,'case.'+k,String(v)).then(function(){save();}).catch(function(){});}else{SaveSoon(c.id,k);}const head=$('hc-list');if(head){const active=head.querySelector('.active strong');if(active&&k==='title')active.textContent=v;}};
 window.huginCaseAdd=async function(type){
   if(type==='findings')return window.huginFindingAdd();
   const c=current();if(!c)return;const now=stamp();let x={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),createdAt:now,addedAt:now};
   if(type==='notes'){x.text=$('hc-note-text').value.trim();if(!x.text)return;$('hc-note-text').value='';}
   else if(type==='links'){x.title=$('hc-link-title').value.trim();x.url=$('hc-link-url').value.trim();if(!x.url)return;try{const u=new URL(x.url);if(!['http:','https:'].includes(u.protocol))throw 0;}catch(e){notify(tr('invalidUrl'),'warn');return;}$('hc-link-title').value='';$('hc-link-url').value='';}
   else return;
   c[type]=c[type]||[];c[type].push(x);c.updatedAt=now;
   try{await custodyAdd(c,type==='notes'?'note.add':'link.add',(x.title||x.text||'').slice(0,120));}catch(e){}
   save();render();
 };
 window.huginCaseRemove=async function(type,id){const c=current();if(!c||!(window.odAsk?await window.odAsk(tr('delEntryConfirm'),{danger:true,title:'Delete entry'}):confirm(tr('delEntryConfirm'))))return;c[type]=(c[type]||[]).filter(x=>x.id!==id);c.updatedAt=stamp();try{await custodyAdd(c,type+'.remove',id);}catch(e){}save();render();};

 /* v9.698 fix: custom English file picker for case findings (no native localized control). */
 window.huginFindingFilePick=function(inp){
   var lbl=$('hc-finding-file-label');if(!lbl)return;
   var f=inp&&inp.files&&inp.files[0];
   lbl.textContent=f?f.name:'Choose file';
   lbl.title=f?f.name:'';
 };
 window.huginFindingAdd=async function(){
   const c=current();if(!c)return;
   const v=function(id){const el=$(id);return el?String(el.value||'').trim():'';};
   const title=v('hc-finding-title'),desc=v('hc-finding-desc'),value=v('hc-finding-value'),source=v('hc-finding-source');
   if(!title&&!desc&&!value){notify(tr('entryFallback'),'warn');return;}
   const type=v('hc-finding-type')||'other',conf=v('hc-finding-confidence')||'medium',st=v('hc-finding-status')||'unverified';
   const tags=v('hc-finding-tags').split(',').map(function(t){return t.trim();}).filter(Boolean);
   const relTo=v('hc-finding-rel-to'),relType=v('hc-finding-rel-type')||'related';
   const now=stamp();
   const f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:title||(value||desc).slice(0,120),description:desc,value:value,source:source,url:/^https?:\/\//i.test(source)?source:'',type:type,confidence:conf,status:st,tags:tags,relations:relTo?[{to:relTo,type:relType}]:[],evidence:[],createdAt:now,addedAt:now};
   try{
     const payload=canon({title:f.title,description:f.description,value:f.value,source:f.source,type:f.type,confidence:f.confidence});
     const h=await sha256Hex(payload);
     f.evidence.push({id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:tr('evText'),sha256:h,size:payload.length,capturedAt:now,value:payload});
     const fi=$('hc-finding-file');
     if(fi&&fi.files&&fi.files[0]){
       const file=fi.files[0];const fh=await sha256Hex(await file.arrayBuffer());
       const ev={id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'file',title:file.name,sha256:fh,size:file.size,mime:file.type||'application/octet-stream',capturedAt:now};
       if(file.size<=MAX_EMBED)ev.dataUrl=await readAsDataURL(file);else notify(tr('fileHashOnly'),'warn');
       f.evidence.push(ev);
     }
     c.findings=c.findings||[];c.findings.unshift(f);c.updatedAt=now;
     await custodyAdd(c,'finding.add',(f.title+' · '+f.evidence[0].sha256.slice(0,12)).slice(0,200));
     save();render();notify(tr('findingAdded'),'success');
     ['hc-finding-title','hc-finding-desc','hc-finding-value','hc-finding-source','hc-finding-tags'].forEach(function(id){const el=$(id);if(el)el.value='';});
     const ff=$('hc-finding-file');if(ff){ff.value='';if(window.huginFindingFilePick)window.huginFindingFilePick(ff);}
   }catch(e){notify(tr('cryptoFail'),'error');}
 };

 window.huginEvidenceAttach=function(fid){
   const c=current();if(!c)return;const f=(c.findings||[]).find(function(x){return x.id===fid;});if(!f)return;
   const inp=document.createElement('input');inp.type='file';
   inp.onchange=async function(){
     const file=inp.files&&inp.files[0];if(!file)return;
     try{
       const now=stamp();const fh=await sha256Hex(await file.arrayBuffer());
       const ev={id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'file',title:file.name,sha256:fh,size:file.size,mime:file.type||'application/octet-stream',capturedAt:now};
       if(file.size<=MAX_EMBED)ev.dataUrl=await readAsDataURL(file);else notify(tr('fileHashOnly'),'warn');
       f.evidence=f.evidence||[];f.evidence.push(ev);f.updatedAt=now;c.updatedAt=now;
       await custodyAdd(c,'evidence.add',file.name+' · '+fh.slice(0,12));save();render();
     }catch(e){notify(tr('cryptoFail'),'error');}
   };
   inp.click();
 };

 window.huginEvidenceVerify=async function(fid,eid){
   const c=current();if(!c)return;const f=(c.findings||[]).find(function(x){return x.id===fid;});if(!f)return;const e=(f.evidence||[]).find(function(x){return x.id===eid;});if(!e)return;
   try{
     if(e.kind==='file'&&!e.dataUrl){
       notify(tr('verifyWithFile'),'warn');
       const inp=document.createElement('input');inp.type='file';
       inp.onchange=async function(){const file=inp.files&&inp.files[0];if(!file)return;const h=await sha256Hex(await file.arrayBuffer());notify((h===e.sha256?tr('hashOk'):tr('hashFail'))+' '+(e.sha256||'').slice(0,16)+'…',h===e.sha256?'success':'error');};
       inp.click();return;
     }
     let data;
     if(e.kind==='file'&&e.dataUrl){const r=await fetch(e.dataUrl);data=new Uint8Array(await r.arrayBuffer());}
     else data=String(e.value||'');
     const h=await sha256Hex(data);
     notify((h===e.sha256?tr('hashOk'):tr('hashFail'))+' '+(e.sha256||'').slice(0,16)+'…',h===e.sha256?'success':'error');
   }catch(err){notify(tr('cryptoFail'),'error');}
 };

 window.huginFindingRelate=async function(fid){
   const c=current();if(!c)return;const f=(c.findings||[]).find(function(x){return x.id===fid;});if(!f)return;
   const sel=$('hc-rel-'+fid);if(!sel||!sel.value)return;
   f.relations=f.relations||[];
   if(f.relations.some(function(r){return r.to===sel.value;}))return;
   f.relations.push({to:sel.value,type:'related'});f.updatedAt=stamp();c.updatedAt=stamp();
   try{await custodyAdd(c,'relation.add',fid+' → '+sel.value);}catch(e){}
   save();render();
 };

 window.huginCaseAttachEvidence=async function(item){
   if(!item||!item.sha256)return false;
   var id=linkLoad().caseId;if(!id){try{id=localStorage.getItem('od-case-active');}catch(e){}}
   var c=state.cases.find(function(x){return x.id===id;})||current()||state.cases.find(function(x){return x.status==='open';})||state.cases[0];
   var nowIso=stamp();
   if(!c){
     c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:tr('capCaseTitle')||'Evidence case',status:'open',priority:'normal',summary:'',owner:'',createdAt:nowIso,updatedAt:nowIso,notes:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};
     state.cases.unshift(c);
     try{await custodyAdd(c,'case.create.auto',c.title);}catch(e){}
   }
   state.selected=c.id;syncActive(c.id);
   c.findings=c.findings||[];
   if(c.findings.some(function(f){return (f.evidence||[]).some(function(e){return e.sha256===item.sha256;});})){notify('Evidence already attached to case','warn');return false;}
   var text=String(item.text==null?'':item.text);
   var f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:('Evidence: '+(item.title||item.tool||'tool')).slice(0,180),description:text.slice(0,3000),value:'',url:String(item.url||'').slice(0,900),source:String(item.tool||'evidence-library').slice(0,60),type:'other',confidence:'medium',status:'unverified',tags:['evidence'],relations:[],evidence:[{id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:String(item.title||'Evidence').slice(0,120),sha256:item.sha256,size:Number(item.size||text.length),capturedAt:item.capturedAt||nowIso,value:text.slice(0,20000)}],createdAt:nowIso,addedAt:nowIso};
   c.findings.unshift(f);if(c.findings.length>250)c.findings.length=250;c.updatedAt=nowIso;
   try{await custodyAdd(c,'evidence.add',(f.title+' · '+item.sha256.slice(0,12)).slice(0,200));}catch(e){}
   save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();
   return true;
 };
 window.huginCaseImportFinding=async function(finding){
   if(!finding||typeof finding!=='object')return {ok:false,error:'Invalid finding'};
   var explicitCaseId=finding&&finding.caseId?String(finding.caseId):'';
   var explicitCase=explicitCaseId?state.cases.find(function(x){return String(x.id)===explicitCaseId;}):null;
   var id=linkLoad().caseId;
   if(!id){try{id=localStorage.getItem('od-case-active');}catch(e){}}
   var c=explicitCase||state.cases.find(function(x){return x.id===id;})||current()||state.cases.find(function(x){return x.status==='open';})||state.cases[0];
   var created=false,nowIso=stamp();
   if(!c){
     c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:String(finding.caseTitle||'Node handoff case').slice(0,120),status:'open',priority:'normal',summary:'Created from a Hugin Nodes handoff.',owner:'',folder:'',tags:['nodes'],createdAt:nowIso,updatedAt:nowIso,notes:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};
     state.cases.unshift(c);created=true;
     try{await custodyAdd(c,'case.create',c.title);}catch(e0){}
   }
   if(!explicitCase){state.selected=c.id;syncActive(c.id);}
   c.findings=Array.isArray(c.findings)?c.findings:[];
   var title=String(finding.title||'Node output').trim().slice(0,180)||'Node output';
   var value=String(finding.value==null?'':finding.value).slice(0,300);
   var description=String(finding.description==null?'':finding.description).slice(0,3000);
   var source=String(finding.source||'Hugin Nodes').trim().slice(0,120)||'Hugin Nodes';
   var url=/^https?:\/\//i.test(String(finding.url||''))?String(finding.url).slice(0,900):'';
   var allowed=['person','domain','ip','email','phone','crypto','hash','document','search','other'];
   var ftype=allowed.indexOf(String(finding.type||'').toLowerCase())>=0?String(finding.type).toLowerCase():'other';
   var conf=['low','medium','high'].indexOf(String(finding.confidence||'').toLowerCase())>=0?String(finding.confidence).toLowerCase():'medium';
   var tags=(Array.isArray(finding.tags)?finding.tags:String(finding.tags||'').split(',')).map(function(x){return String(x||'').trim();}).filter(Boolean).slice(0,12);
   var text=String(finding.evidenceText==null?(finding.description||finding.value||''):finding.evidenceText);
   var f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:title,description:description,value:value,source:source,url:url,type:ftype,confidence:conf,status:'unverified',tags:tags,relations:[],evidence:[],createdAt:nowIso,addedAt:nowIso};
   var hash='';
   if(finding.includeEvidence!==false&&text.trim()!==''){
     try{
       hash=await sha256Hex(text);
       f.evidence.push({id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:String(finding.evidenceTitle||'Node output').slice(0,120),sha256:hash,size:text.length,capturedAt:nowIso,value:text.slice(0,20000)});
     }catch(e1){}
   }
   c.findings.unshift(f);
   if(c.findings.length>250)c.findings.length=250;
   c.updatedAt=nowIso;
   try{await custodyAdd(c,'finding.add',(f.title+' · '+(hash||'no evidence').slice(0,12)).slice(0,200));}catch(e2){}
   if(hash){try{await custodyAdd(c,'evidence.add',(f.title+' · '+hash.slice(0,12)).slice(0,200));}catch(e3){}}
   save();render();
   try{var tab=$('case-tab'),li=document.querySelector('#tab-list li[data-case-tab]');if(li&&tab&&!tab.classList.contains('active'))li.click();if(window.odCaseToolsRender)window.odCaseToolsRender();}catch(e4){}
   notify('Finding added to '+caseTitle(c)+' with hash '+(hash?hash.slice(0,12)+'…':'skipped'),'success');
   return {ok:true,caseId:c.id,caseTitle:caseTitle(c),findingId:f.id,sha256:hash,created:created};
 };
 window.huginCaseSnapshot=async function(){
   const c=current();if(!c)return;
   try{
     const data={case:snapshotCase(c),createdAt:stamp()};
     const text=canon(data);const h=await sha256Hex(text);
     c.snapshots=c.snapshots||[];
     c.snapshots.unshift({id:'snap_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),createdAt:data.createdAt,sha256:h,size:text.length,data:data});
     if(c.snapshots.length>20)c.snapshots.length=20;
     c.updatedAt=stamp();await custodyAdd(c,'snapshot',h.slice(0,16));save();render();notify(tr('snapshotSaved')+' '+h.slice(0,16)+'…','success');
   }catch(e){notify(tr('cryptoFail'),'error');}
 };

 window.huginSnapshotVerify=async function(id){
   const c=current();if(!c)return;const s=(c.snapshots||[]).find(function(x){return x.id===id;});if(!s)return;
   try{const h=await sha256Hex(canon(s.data));const ok=h===s.sha256;notify((ok?tr('hashOk'):tr('hashFail'))+' '+(s.sha256||'').slice(0,16)+'…',ok?'success':'error');}catch(e){notify(tr('cryptoFail'),'error');}
 };

 window.huginCustodyVerify=function(c){return custodyVerify(c||current());};
window.huginCustodyVerifyUI=async function(){
   const c=current();if(!c)return;
   try{const r=await custodyVerify(c);notify(r.ok?tr('chainOk').replace('{n}',r.count):tr('chainFail').replace('{n}',r.at),r.ok?'success':'error');}catch(e){notify(tr('cryptoFail'),'error');}
 };

 window.huginCaseVerifyFile=async function(e){
   const f=e.target.files&&e.target.files[0];if(!f)return;
   try{
     const d=JSON.parse(await f.text());
     if(!d.integrity){notify(tr('unsignedFile'),'warn');return;}
     const r=await verifyPayload(buildPayload(d),d.integrity);
     if(d.file&&d.sha256){
       const mts=trustStatus(r.keyId);
       notify(r.ok&&r.hashOk?(mts.state==='match'?tr('sigOk')+' · '+tr('trustMatch'):(mts.state==='mismatch'?tr('trustMismatch'):tr('sigOk')+' · '+tr('trustNotPinned'))):tr('sigFail'),r.ok&&r.hashOk&&mts.state!=='mismatch'?'success':'error');
       e.target.value='';return;
     }
     if(!r.ok||!r.hashOk){notify(tr('sigFail'),'error');e.target.value='';return;}
     const cs=Array.isArray(d.cases)?d.cases:(d.case?[d.case]:[]);
     for(const c of cs){if((c.custody||[]).length){const cr=await custodyVerify(c);if(!cr.ok){notify(tr('chainFail').replace('{n}',cr.at),'error');e.target.value='';return;}}}
     const ts=trustStatus(r.keyId);
     notify(ts.state==='match'?tr('sigOk')+' · '+tr('trustMatch'):(ts.state==='mismatch'?tr('trustMismatch'):tr('sigOk')+' · '+tr('trustNotPinned')),ts.state==='mismatch'?'error':'success');
   }catch(err){notify(tr('sigFail'),'error');}
   e.target.value='';
 };
 window.huginCaseDuplicate=async function(){
   const c=current(); if(!c) return;
   const msg='Duplicate "'+(c.title||c.id)+'" as a new case? Evidence and the custody chain are not copied.';
   const ok=window.odAsk?await window.odAsk(msg,{title:'Duplicate case'}):confirm(msg);
   if(!ok) return;
   const copy=JSON.parse(JSON.stringify(c));
   copy.id='case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
   copy.title=(c.title||'Case')+' (copy)';
   delete copy.titleKey;
   copy.createdAt=stamp(); copy.updatedAt=stamp();
   copy.custody=[];
   state.cases.unshift(copy);
   state.selected=copy.id;
   syncActive(copy.id);
   save(); render();
   if(typeof notify==='function') notify('Case duplicated','success');
 };
 function deleteCaseCore(id){if(typeof window.huginNodesVaultLocked==='function'&&window.huginNodesVaultLocked()){if(window.odToast)window.odToast('Unlock Case Vault before deleting cases','warn');return false;}const removed=state.cases.find(x=>x.id===id)||null;state.cases=state.cases.filter(x=>x.id!==id);if(state.selected===id||!state.cases.some(x=>x.id===state.selected)){state.selected=state.cases[0]?.id||null;if(state.selected){syncActive(state.selected);}else{try{localStorage.removeItem('od-case-active');}catch(e0){}const L=linkLoad();if(L.caseId){delete L.caseId;linkSave(L);}}}save();render();if(removed){try{if(typeof window.huginNodesCaseDeleted==='function')window.huginNodesCaseDeleted(removed);}catch(e1){}}return true;}
 window.huginCaseDeleteById=async function(id,skipConfirm){const c=state.cases.find(x=>x.id===id)||null;if(!c)return false;if(!skipConfirm){const ok=window.odAsk?await window.odAsk(tr('delCaseConfirm').replace('{r}',c.title),{danger:true,title:'Delete case'}):confirm(tr('delCaseConfirm').replace('{r}',c.title));if(!ok)return false;}return deleteCaseCore(c.id);};
 window.huginCaseDelete=async function(){const c=current();if(!c)return false;return window.huginCaseDeleteById(c.id,false);};
 function download(data,name){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1200);}
 window.huginCaseExport=async function(){
   const payload={app:'HUGIN Case Management',version:2,exportedAt:stamp(),cases:state.cases};
   try{const integrity=await signPayload(payload);download(Object.assign({},payload,{integrity}),'hugin-cases.json');notify(tr('exportedSigned'),'success');}
   catch(e){download(payload,'hugin-cases.json');notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('signFail'),'warn');}
 };
 window.huginCaseExportOne=async function(){
   const c=current();if(!c)return;
   try{await custodyAdd(c,'case.export','signed');}catch(e){}
   save();render();
   const payload={app:'HUGIN Case',version:2,exportedAt:stamp(),case:c};
   try{const integrity=await signPayload(payload);download(Object.assign({},payload,{integrity}),'hugin-case-'+c.id+'.json');notify(tr('exportedSigned'),'success');}
   catch(e){download(payload,'hugin-case-'+c.id+'.json');notify(e&&e.message==='vault-locked'?tr('vaultLockedSign'):tr('signFail'),'warn');}
 };
 window.huginCaseImport=async function(e){
   const f=e.target.files&&e.target.files[0];if(!f)return;
   try{
     const d=JSON.parse(await f.text());
     let unsigned=false;
     if(d.integrity){const r=await verifyPayload(buildPayload(d),d.integrity);if(!r.ok||!r.hashOk){notify(tr('sigFail'),'error');e.target.value='';return;}
       const ts=trustStatus(r.keyId);if(ts.state==='mismatch'&&!(window.odAsk?await window.odAsk(tr('trustMismatchImport'),{danger:true,title:'Trust mismatch'}):confirm(tr('trustMismatchImport')))){e.target.value='';return;}}
     else unsigned=true;
     if(unsigned&&!(window.odAsk?await window.odAsk(tr('unsignedImport'),{danger:true,title:'Unsigned case file'}):confirm(tr('unsignedImport')))){e.target.value='';return;}
     const incoming=Array.isArray(d.cases)?d.cases:(d.case?[d.case]:null);
     if(!incoming||incoming.some(c=>!c||!c.id||!c.title))throw Error('format');
     incoming.forEach(normCase);
     for(const c of incoming){if((c.custody||[]).length){const cr=await custodyVerify(c);if(!cr.ok){notify(tr('chainFail').replace('{n}',cr.at),'error');e.target.value='';return;}}}
     const map=new Map(state.cases.map(c=>[c.id,c]));incoming.forEach(c=>map.set(c.id,c));
     state.cases=[...map.values()].sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
     state.selected=incoming[0]?.id||state.cases[0]?.id||null;
     for(const c of incoming){try{await custodyAdd(c,'case.import',unsigned?'unsigned':'signed');}catch(e){}}
     save();render();notify(tr('imported'),'success');
   }catch(err){notify(tr('importFailed'),'error');}
   e.target.value='';
 };
 const tt=(k,f)=>{try{return (window.odCaseI18N?window.odCaseI18N(k,f):f)||f;}catch(e){return f;}};
 function translateStatic(){document.querySelectorAll('[data-hc-i18n]').forEach(el=>{const k=el.getAttribute('data-hc-i18n');if(I18N.en[k]){const svg=el.querySelector(':scope > svg');if(svg){[...el.childNodes].forEach(n=>{if(n.nodeType===3)n.textContent=' '+tr(k);});}else el.textContent=tr(k);}});document.querySelectorAll('[data-hc-i18n-placeholder]').forEach(el=>{el.placeholder=tr(el.getAttribute('data-hc-i18n-placeholder'));});document.querySelectorAll('[data-hc-i18n-title]').forEach(el=>{const k=el.getAttribute('data-hc-i18n-title');if(I18N.en[k])el.title=tr(k);});document.querySelectorAll('[data-case-title-key]').forEach(el=>{const k=el.getAttribute('data-case-title-key');if(k)el.setAttribute('aria-label',tt(k,k));});document.querySelectorAll('[data-case-capture]').forEach(el=>{el.title=tt('case-send',' To case');});}
 function onLangChange(){const keep={};['hc-note-text','hc-link-title','hc-link-url','hc-finding-title','hc-finding-desc','hc-finding-value','hc-finding-source','hc-finding-tags'].forEach(id=>{const el=$(id);if(el&&el.value)keep[id]=el.value;});translateStatic();render();Object.keys(keep).forEach(id=>{const el=$(id);if(el&&keep[id])el.value=keep[id];});}
 window.huginCaseTranslate = onLangChange;
 window.huginCaseSendLast=function(){
   let last=window.huginCaseLast;
   if(!last){try{last=JSON.parse(localStorage.getItem('od-case-last')||'null');}catch(e){}}
   if(!last||(!last.text&&!last.detail)){notify(tt('case-nothing','Nothing to send'),'warn');return false;}
   const ok=window.huginCaseCapture(last.source||tr('capKicker'),last.text||'',last.detail||'','',true);
   notify(tt('case-sent','Sent to case'),'success');return ok;
 };
 window.huginCaseSendGeo=function(){
   const out=$('gt-batch-out'), txt=out?String(out.textContent||'').trim():'';
   if(!txt){notify(tt('case-nothing','Nothing to send'),'warn');return false;}
   window.huginCaseCapture('Geo',txt.split('\n')[0].slice(0,200),txt.slice(0,900),'',true);
   notify(tt('case-sent','Sent to case'),'success');return true;
 };
 window.huginCaseSendAll=function(){
   const skip={'gt-batch-out':1,'up-out':1};
   let n=0;
   document.querySelectorAll('pre[id$="-out"], pre#gt-details, div[id$="-out"]').forEach(function(o){
     if(skip[o.id])return;
     const txt=String(o.textContent||'').trim();if(!txt)return;
     const card=o.closest('.card'),head=card?card.querySelector('h3, summary'):null;
     const src=((head?head.textContent:o.id)||'Tool').replace(/\s+/g,' ').trim().slice(0,60);
     try{if(window.huginCaseCapture(src,txt.split('\n')[0].slice(0,200),txt.slice(0,9000),'',true))n++;}catch(e){}
   });
   notify(tt('sendAllDone','{n} results sent to case').replace('{n}',n),n?'success':'warn');
   return n;
 };
  window.huginCaseActiveId=function(){const id=linkLoad().caseId;if(id&&state.cases.some(x=>x.id===id))return id;const c=current();return c?c.id:null;};
  window.huginCaseActive=function(){const id=linkLoad().caseId;const c=state.cases.find(x=>x.id===id)||current();return c||null;};
  window.huginCaseAddShot=function(shot){
    let id=linkLoad().caseId;let c=state.cases.find(x=>x.id===id)||current()||state.cases[0];
    if(!c){notify('Create a case first','warn');return false;}
    state.selected=c.id;syncActive(c.id);c.findings=c.findings||[];
    const nowIso=stamp();const embed=(shot.dataUrl&&shot.dataUrl.length<512*1024)?shot.dataUrl:'';
    const f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:String(shot.name||'Screenshot').slice(0,180),description:String(shot.note||'').slice(0,3000),url:String(shot.sourceUrl||'').slice(0,900),source:'screenshot-archive',type:'image',confidence:'low',status:'unverified',tags:['screenshot'],relations:[],evidence:[{id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'file',title:String(shot.name||'screenshot'),sha256:shot.sha256||'',size:shot.size||0,capturedAt:shot.capturedAt||nowIso,value:embed}],createdAt:nowIso,addedAt:nowIso};
    c.findings.unshift(f);if(c.findings.length>250)c.findings.length=250;c.updatedAt=stamp();
    custodyAdd(c,'finding.add',(f.title+' · '+String(shot.sha256||'').slice(0,12)).slice(0,200)).then(function(){save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();}).catch(function(){save();});
    save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();
    notify('Screenshot added to case','success');return true;
  };
 window.huginCaseNoteAdd=function(text){const c=current();if(!c)return false;const v=String(text||'').trim();if(!v)return false;const now=stamp();c.notes=c.notes||[];c.notes.push({id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),text:v.slice(0,5000),createdAt:now,addedAt:now});c.updatedAt=now;save();render();return true;};
 window.huginCaseSetActive=function(id,title){if(!id)return;syncActive(id);if(title){const L=linkLoad();L.sessionName=String(title).slice(0,120);linkSave(L);}if(state.selected!==id){state.selected=id;if($('case-tab')&&$('case-tab').classList.contains('active'))render();}};
 window.huginCaseCapture=function(origin,term,detail,url,force){
   if(!capOn()&&force!==true)return false;
   const src=String(origin||tr('capKicker')).slice(0,60), q=String(term||'').slice(0,200), det=String(detail||'').slice(0,900), u=String(url||'').slice(0,900);
   if(!src&&!q&&!det&&!u)return false;
   let id=linkLoad().caseId;if(!id){try{id=localStorage.getItem('od-case-active');}catch(e){}}
   let c=state.cases.find(x=>x.id===id)||current()||state.cases.find(x=>x.status==='open')||state.cases[0];
   if(!c){c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:tr('capCaseTitle'),titleKey:'capCaseTitle',status:'open',priority:'normal',summary:'',owner:'',createdAt:stamp(),updatedAt:stamp(),notes:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};state.cases.unshift(c);save();custodyAdd(c,'case.create.auto',c.title).then(function(){save();}).catch(function(){});}
   state.selected=c.id;syncActive(c.id);
   c.findings=c.findings||[];
   const key=src+'|'+q, now=Date.now();
   const desc=(q||src)+(det&&det!==q?'\n'+det:'')+(u?'\n'+u:'');
   const dup=c.findings.find(f=>f.captureKey===key&&now-(f.captureTs||0)<60000);
   const nowIso=stamp();
   function addEvidence(f,text,isUpdate){
     sha256Hex(text).then(function(h){
       f.evidence=[{id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:tr('evText'),sha256:h,size:text.length,capturedAt:nowIso,value:text}];
       return custodyAdd(c,isUpdate?'finding.auto.update':'finding.auto.add',(f.title+' · '+h.slice(0,12)).slice(0,200));
     }).then(function(){save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();}).catch(function(){save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();});
   }
   if(dup){const changed=dup.description!==desc.slice(0,3000)||(u&&dup.url!==u);dup.description=desc.slice(0,3000);dup.url=u||dup.url||'';dup.captureTs=now;if(!dup.createdAt)dup.createdAt=nowIso;if(!dup.addedAt)dup.addedAt=dup.createdAt;if(changed){dup.updatedAt=nowIso;addEvidence(dup,desc.slice(0,3000),true);}}
   else{const f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:(src+' → '+(q||det)).slice(0,180),description:desc.slice(0,3000),url:u,source:src,type:'search',confidence:'low',status:'unverified',tags:['auto'],relations:[],evidence:[],captureKey:key,captureTs:now,createdAt:nowIso,addedAt:nowIso};c.findings.unshift(f);addEvidence(f,desc.slice(0,3000),false);}
   if(c.findings.length>250)c.findings.length=250;
   c.updatedAt=stamp();save();if($('case-tab')&&$('case-tab').classList.contains('active'))render();
   return true;
 };
 window.huginCaseCaptureToggle=function(on){capSet(!!on);notify(tr(on?'capToastOn':'capToastOff'),'success');};
 document.addEventListener('click',function(ev){
   try{const b=ev.target&&ev.target.closest&&ev.target.closest('[data-case-capture]');if(!b)return;
   ev.preventDefault();
   window.huginCaseCapture(b.getAttribute('data-case-src')||'',b.getAttribute('data-case-q')||'',b.getAttribute('data-case-title')||'',b.getAttribute('data-case-url')||'',true);
   }catch(e){}
 });
  /* v9.501: GDPR – retention, anonymisation and purge */
  const RETK='hugin_retention_days_v1';
  function retentionDays(){try{var n=Number(localStorage.getItem(RETK)||0);return (n>0&&n<=3650)?n:0;}catch(e){return 0;}}
  window.huginActorGet=function(){return getActor();};
  window.huginActorSet=function(v){try{localStorage.setItem(ACTORK,String(v||'').trim().slice(0,100));}catch(e){}notify(tr('actorSaved'),'success');};
  window.huginRetentionSet=function(v){var n=Math.max(0,Math.min(3650,Number(v)||0));try{localStorage.setItem(RETK,String(n));}catch(e){}notify(tr(n?'retentionSet':'retentionOff').replace('{n}',n),'success');};
  window.huginRetentionDays=retentionDays;
  window.huginCaseReload=function(){load();render();};
  function retentionExpired(c){var d=retentionDays();if(!d)return false;var t=Date.parse(c.updatedAt||c.createdAt||0);if(!t)return false;return (Date.now()-t)>d*86400000;}
  window.huginRetentionList=function(){return state.cases.filter(retentionExpired).map(function(c){return {id:c.id,title:caseTitle(c),updatedAt:c.updatedAt};});};
  window.huginCaseAnonymize=async function(id){
    var c=state.cases.find(function(x){return x.id===id;})||current();if(!c)return;
    if(!(window.odAsk?await window.odAsk(tr('anonConfirm'),{danger:true,title:'Anonymise case'}):window.confirm(tr('anonConfirm'))))return;
    c.owner='';c.summary='';
    (c.notes||[]).forEach(function(n){n.text='['+tr('redacted')+']';n.title='';});
    (c.links||[]).forEach(function(l){l.title='';l.url='';});
    (c.findings||[]).forEach(function(f){
      f.title='['+tr('redacted')+']';f.description='';f.value='';f.source='';f.url='';f.tags=[];
      (f.evidence||[]).forEach(function(e){delete e.dataUrl;delete e.value;});
    });
    (c.snapshots||[]).forEach(function(s){delete s.data;delete s.dataUrl;});
    c.anonymizedAt=stamp();c.updatedAt=stamp();
    try{await custodyAdd(c,'case.anonymize',tr('redacted'));}catch(e){}
    save();render();notify(tr('anonDone'),'success');
  };
  window.huginCasePurge=async function(id){
    var c=state.cases.find(function(x){return x.id===id;});if(!c)return;
    if(!(window.odAsk?await window.odAsk(tr('purgeConfirm'),{danger:true,title:'Purge case'}):window.confirm(tr('purgeConfirm'))))return;
    state.cases=state.cases.filter(function(x){return x.id!==id;});
    if(state.selected===id)state.selected=state.cases[0]?state.cases[0].id:null;
    save();render();notify(tr('purgeDone'),'success');
  };
  window.huginRetentionPurge=async function(){
    var list=window.huginRetentionList();
    if(!list.length){notify(tr('retentionNone'),'warn');return;}
    if(!(window.odAsk?await window.odAsk(tr('retentionPurgeConfirm').replace('{n}',list.length),{danger:true,title:'Retention purge'}):window.confirm(tr('retentionPurgeConfirm').replace('{n}',list.length))))return;
    for(var i=0;i<list.length;i++){await window.huginCasePurge(list[i].id);}
    notify(tr('retentionPurged').replace('{n}',list.length),'success');
  };

  /* v9.698: Paste & Triage import + fictional demo case. */
  window.huginCaseImportIndicators=async function(items,opts){
    opts=opts||{};
    var list=(Array.isArray(items)?items:[]).map(function(it){
      var value=String(it&&(it.value!=null?it.value:it.name)||'').trim();
      if(!value)return null;
      return {type:String(it&&it.type||'other').toLowerCase(),value:value.slice(0,300),title:String(it&&it.title||'').slice(0,180),summary:String(it&&it.summary||'').slice(0,1200)};
    }).filter(Boolean);
    if(!list.length)return {added:0,skipped:0,caseId:null,caseTitle:'',created:false};
    var id=linkLoad().caseId;
    var c=state.cases.find(function(x){return x.id===id;})||current()||state.cases.find(function(x){return x.status==='open';})||state.cases[0];
    var created=false;
    if(!c){
      var now0=stamp();
      c={id:'case_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:opts.title||'Triage inbox',status:'open',priority:'normal',summary:opts.caseSummary||'Indicators imported from Paste & Triage.',owner:'',folder:'',tags:[opts.tag||'triage'],createdAt:now0,updatedAt:now0,notes:[],links:[],findings:[],custody:[],snapshots:[],timeAttestations:[]};
      state.cases.unshift(c);created=true;
      try{await custodyAdd(c,'case.create',c.title);}catch(e){}
    }
    state.selected=c.id;syncActive(c.id);
    c.findings=Array.isArray(c.findings)?c.findings:[];
    var mapType=function(t){t=String(t||'').toLowerCase();if(t==='url')return'domain';if(t==='btc'||t==='eth')return'crypto';if(['domain','ip','email','hash','cve','person','org','phone','wallet','iban','passport','address','vehicle','device','agency','travel','crypto','other'].indexOf(t)>=0)return t;return'other';};
    var labels={url:'URL',domain:'Domain',ip:'IP address',email:'Email',hash:'Hash',cve:'CVE',btc:'Bitcoin address',eth:'Ethereum address',person:'Person',org:'Organisation',phone:'Phone',wallet:'Wallet',iban:'IBAN',passport:'Passport / ID',address:'Address',vehicle:'Vehicle',device:'Device',agency:'Agency',travel:'Travel leg',crypto:'Crypto'};
    var have={};c.findings.forEach(function(f){var v=String(f.value||'').trim().toLowerCase();if(v)have[v]=1;});
    var added=0,skipped=0,now=stamp();
    for(var i=0;i<list.length;i++){
      var it=list[i],k=it.value.toLowerCase();
      if(have[k]){skipped++;continue;}
      have[k]=1;
      var ftype=mapType(it.type),label=labels[it.type]||it.type;
      var title=it.title||(label+': '+it.value).slice(0,180);
      var desc=it.summary||opts.description||'Imported from Paste & Triage.';
      var source=opts.source||'Paste & Triage';
      var tag=opts.tag||'triage';
      var payload=canon({title:title,description:desc,value:it.value,source:source,type:ftype,confidence:'medium'});
      var h='';try{h=await sha256Hex(payload);}catch(e){}
      var f={id:'entry_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title:title,description:desc,value:it.value,source:source,url:/^https?:\/\//i.test(it.value)?it.value:'',type:ftype,confidence:'medium',status:'unverified',tags:[tag],relations:[],evidence:h?[{id:'ev_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),kind:'text',title:'Triage import',sha256:h,size:payload.length,capturedAt:now,value:payload}]:[],createdAt:now,addedAt:now};
      c.findings.unshift(f);added++;
    }
    if(c.findings.length>250)c.findings.length=250;
    c.updatedAt=stamp();
    if(added){try{await custodyAdd(c,'finding.add',(opts.source||'Paste & Triage')+' · '+added+' indicator'+(added===1?'':'s'));}catch(e){}}
    save();render();
    try{if(window.odCaseToolsRender&&$('case-tab')&&$('case-tab').classList.contains('active'))window.odCaseToolsRender();}catch(e){}
    notify(added+' indicator'+(added===1?'':'s')+' added to '+caseTitle(c)+(skipped?' · '+skipped+' duplicate'+(skipped===1?'':'s')+' skipped':''),added?'success':'warn');
    return {added:added,skipped:skipped,caseId:c.id,caseTitle:caseTitle(c),created:created};
  };
  function demoFocusTab(){
    try{
      var tab=$('case-tab'),li=document.querySelector('#tab-list li[data-case-tab]');
      if(li&&tab&&!tab.classList.contains('active'))li.click();
    }catch(e){}
  }
  window.huginCaseDemoLoad=async function(){
    var id='case_demo_northwind';
    var existing=state.cases.find(function(x){return x.id===id;});
    if(existing){
      state.selected=id;syncActive(id);render();demoFocusTab();
      try{if(window.odCaseToolsRender)window.odCaseToolsRender();}catch(e){}
      notify('Demo case selected','success');
      return existing;
    }
    if(window.__huginDemoLoading)return null;
    window.__huginDemoLoading=true;
    try{
      var now=Date.now();
      function ago(days,hours){return new Date(now-days*86400000-(hours||0)*3600000).toISOString();}
      var t0=ago(2,3),t1=ago(1,5),t2=ago(0,2),nowIso=stamp();
      var c={id:id,title:'Demo case · Northwind Maritime',status:'open',priority:'high',summary:'Fictional demo investigation for trying Case Management, evidence hashing and the custody chain. All names, domains, IPs and hashes are reserved examples.',owner:'Demo analyst',folder:'Demo',tags:['demo','fictional','maritime'],createdAt:t0,updatedAt:nowIso,notes:[
        {id:'demo_note_1',text:'Scope: fictional demo investigation. Nothing here refers to a real person, company or system.',createdAt:t0,addedAt:t0},
        {id:'demo_note_2',text:'Pivot: check the lookalike portal domain, contact email and staging IP. The demo snapshot can be verified from the Snapshots section.',createdAt:t1,addedAt:t1}
      ],links:[
        {id:'demo_link_1',title:'Northwind Maritime portal (fictional)',url:'https://portal-northwind.example',createdAt:t1,addedAt:t1},
        {id:'demo_link_2',title:'Demo advisory note (fictional)',url:'https://northwind.example/advisory',createdAt:t2,addedAt:t2}
      ],findings:[],custody:[],snapshots:[],timeAttestations:[]};
      var artifact='Northwind Maritime demo artifact';
      var artifactHash=await sha256Hex(artifact);
      var base=[
        {id:'demo_f_domain',title:'Lookalike portal domain',value:'portal-northwind.example',description:'Fictional lookalike domain mimicking the demo maritime portal. Seeded for triage practice.',source:'Demo seed · registry excerpt',url:'https://portal-northwind.example',type:'domain',confidence:'high',status:'verified',tags:['demo','domain','phishing'],createdAt:t1},
        {id:'demo_f_ip',title:'Staging host IP',value:'198.51.100.24',description:'Reserved documentation IP used as a fictional hosting indicator.',source:'Demo seed · passive DNS',url:'',type:'ip',confidence:'medium',status:'unverified',tags:['demo','infrastructure'],createdAt:t1},
        {id:'demo_f_email',title:'Contact email',value:'ops@northwind.example',description:'Fictional contact address seen in the demo portal footer.',source:'Demo seed · portal footer',url:'',type:'email',confidence:'medium',status:'unverified',tags:['demo','contact'],createdAt:t1},
        {id:'demo_f_hash',title:'Demo artifact SHA-256',value:artifactHash,description:'SHA-256 of the fictional demo artifact used to demonstrate evidence verification.',source:'Demo seed · artifact',url:'',type:'hash',confidence:'high',status:'verified',tags:['demo','hash'],createdAt:t1}
      ];
      for(var i=0;i<base.length;i++){
        var f=base[i];f.relations=i>0?[{to:'demo_f_domain',type:'related'}]:[];f.addedAt=f.createdAt;
        var payload=canon({title:f.title,description:f.description,value:f.value,source:f.source,type:f.type,confidence:f.confidence});
        var h=await sha256Hex(payload);
        f.evidence=[{id:'demo_ev_'+f.id,kind:'text',title:'Demo text capture',sha256:h,size:payload.length,capturedAt:f.createdAt,value:payload}];
        c.findings.push(f);
      }
      try{await custodyAdd(c,'case.create',c.title);}catch(e){}
      for(var j=0;j<c.findings.length;j++){
        var ff=c.findings[j];
        try{await custodyAdd(c,'finding.add',(ff.title+' · '+String(ff.evidence[0].sha256||'').slice(0,12)).slice(0,200));}catch(e){}
      }
      var snapAt=stamp();
      var snapData={case:snapshotCase(c),createdAt:snapAt};
      var snapText=canon(snapData);
      var snapHash=await sha256Hex(snapText);
      c.snapshots.push({id:'demo_snap_1',createdAt:snapAt,sha256:snapHash,size:snapText.length,data:snapData});
      try{await custodyAdd(c,'snapshot',snapHash.slice(0,16));}catch(e){}
      c.updatedAt=stamp();
      state.cases.unshift(c);state.selected=c.id;syncActive(c.id);save();render();demoFocusTab();
      try{if(window.odCaseToolsRender)window.odCaseToolsRender();}catch(e){}
      notify('Demo case loaded — fictional data only. Existing cases are kept.','success');
      return c;
    } finally { window.__huginDemoLoading=false; }
  };
  function init(){const cb=$('hc-auto-capture');if(cb)cb.checked=capOn();load();translateStatic();render();const sel=$('languageSelect');if(sel)sel.addEventListener('change',onLangChange);const tab=$('case-tab');if(tab&&window.MutationObserver)new MutationObserver(()=>{if(tab.classList.contains('active'))render();}).observe(tab,{attributes:true,attributeFilter:['class']});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* SYS//ONLINE -> OFFLINE on connectivity change */
(function(){
  function odSetNetState(){
    var on = navigator.onLine !== false;
    document.body.classList.toggle('offline', !on);
    document.querySelectorAll('.cy-net-state').forEach(function(el){
      el.textContent = on ? 'ONLINE' : 'OFFLINE';
      el.classList.toggle('is-offline', !on);
    });
  }
  window.addEventListener('online', odSetNetState);
  window.addEventListener('offline', odSetNetState);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', odSetNetState);
  else odSetNetState();
})();
