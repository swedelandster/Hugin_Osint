
/* HUGIN Entity Relationship Mapping – self-contained module */
(function(){
  'use strict';
  const STORE='hugin_entity_graph_v1';
  const I18N={ en:{kicker:'INTELLIGENCE GRAPH',kickerBanner:'HUGIN // ENTITY INTELLIGENCE',tab:' Graph',heading:'Entity Relationship Mapping',intro:'Bring people, domains, IP addresses, emails and organisations into one visual network. Create links and explore how entities relate.',entities:'Entities',relations:'Relations',graphTitle:'Relationship graph',graphHint:'Select a node to view details. The graph updates automatically.',search:'Filter entities…',export:'Export JSON',import:'Import',emptyTitle:'Your graph is ready',emptyText:'Create your first entity in the panel on the right to begin.',person:'Person',domain:'Domain',org:'Organisation',other:'Other',addEntity:'＋ Add entity',entityName:'Name / value',entityType:'Entity type',notes:'Notes / source',createEntity:'Create entity',connectEntities:'↔ Connect entities',from:'From entity',relation:'Relationship',to:'To entity',createRelation:'Create relationship',selectedEntity:'Selected entity',delete:'Delete',selectHint:'Select a node in the graph to view its details.',privacy:'Your data is stored locally in this browser on this device. Export JSON to carry the investigation with you or create a backup.',none:'None',created:'Entity created',connected:'Relationship created',duplicate:'This entity already exists',needTwo:'Create at least two entities first',chooseDifferent:'Choose two different entities',confirmDelete:'Delete this entity and its relationships?',emptyGraph:'No entities match this filter',typePerson:'Person',typeDomain:'Domain',typeIp:'IP address',typeEmail:'Email',typeOrg:'Organisation',typeOther:'Other',linked:'Connected entities',createdAt:'Created',noNotes:'No notes',noLinks:'No connections',importOk:'Investigation imported',importErr:'Could not import file. Check the JSON format.',storageFull:'Local storage is full or blocked. Export your graph.',exportName:'hugin-relationship-graph.json',phName:'e.g. example.com',phNotes:'Where does this information come from?',phRelation:'e.g. owns, hosts, uses',deleteMulti:'Delete several',deleteAll:'Delete all',delSelTitle:'Delete the selected entity',delMultiTitle:'Select several entities to delete',delAllTitle:'Delete all entities and relationships',engSvgTitle:"Built-in SVG graph",cypherTitle:"Download Cypher for Neo4j Browser",graphDbBtn:"Graph DB",graphDbTitle:"Graph database: Neo4j / Memgraph, Cypher, GraphML",analyzeIpBtn:"Analyze IPs",analyzeIpTitle:"Find and analyze IP addresses in the graph (geo/ISP)",engineAria:"Graph engine",graphAria:"Interactive relationship diagram",engineCyToast:"Graph engine: Cytoscape.js",engineSvgToast:"Graph engine: SVG",layoutLbl:"Layout",cyFallback:"Cytoscape.js could not be loaded. Switching to SVG.",deletedOne:"Entity deleted",nothingToDelete:"No entities to delete",confirmDeleteAll:"Delete ALL {n} entities and {m} relationships? This cannot be undone.",confirmAgainAll:"Confirm again: delete the entire relationship graph?",allDeleted:"All entities deleted",pickOne:"Select at least one entity",confirmDeleteMulti:"Delete {n} entit(ies) and their relationships?",deletedCount:"{n} entit(ies) deleted",selectedCount:"{n} selected",nothingToExport:"No entities to export",nothingToSend:"No entities to send",delMultiHint:"Check the entities to delete. Their relationships are removed automatically.",selectAll:"Select all",deselectAll:"Deselect all",deleteSelected:"Delete selected",cancel:"Cancel",ipTitle:"IP analysis in the graph",ipIntro:"Scans entities for IPv4/IPv6 (type “IP address” or an IP in name/notes). Public IPs are looked up via the same geo sources as the Geo tab. Results can be written into the entity notes.",ipApplyBtn:"Write to notes",ipToGeoBtn:"Send to Geo tab",close:"Close",ipPanelMissing:"IP panel missing",noIpTag:"No IP",noIpHint:"Create entities of type “IP address”, or put an IP in the name/notes.",scanning:"Scanning",ipRefs:"IP reference(s)…",privLabel:"Private",errLabel:"Error",pubLabel:"Public",privSummary:"Private/reserved — {k} (no external geo lookup).",lookupFailed:"Lookup failed: ",geoUnavailable:"Geo module (gtResolve) unavailable — local classification only: ",sourceLbl:"source",cachedLbl:"(cached)",ipDone:"IP analysis done ({n})",noPublicIps:"No public IPs",notesUpdated:"Notes updated ({n})",neoTitle:"Graph database",neoIntro:"Sync the HUGIN entity graph with Neo4j or Memgraph (HTTP/Cypher), or export standard formats for Gephi/yEd etc. Credentials are stored only in this browser.",lblEngine:"Engine",lblUser:"User",lblPass:"Password",lblDb:"Database (Neo4j 4+ / Memgraph: typically neo4j or memgraph)",clearLbl:"Clear existing :HuginEntity before push",stTesting:"Testing connection…",stConnOk:"Connection OK",stErr:"Error: ",nodesLbl:"nodes",relLbl:"relationships",stLastSync:"Last sync: ",stPushing:"Pushing ",stClearing:"Clearing old :HuginEntity …",stPushDone:"Push complete: ",stPushed:"Graph pushed to graph DB",stPushFail:"Push failed: ",stPulling:"Fetching HuginEntity nodes from Neo4j…",stNoNodes:"No :HuginEntity nodes found",stPullOk:"Pull OK: ",stPulled:"Graph pulled from graph DB",stPullFail:"Pull failed: ",legendIp:"IP",legendEmail:"Email"} };
  const state={nodes:[],edges:[],selected:null};
  const $=id=>document.getElementById(id);
  const lang=()=>{const el=$('languageSelect');const v=el?String(el.value||'en').slice(0,2):'en';return I18N[v]?v:'en'};
  const tr=k=>(I18N.en&&I18N.en[k])||k;
  function load(){try{const d=JSON.parse(localStorage.getItem(STORE)||'{}');if(Array.isArray(d.nodes)&&Array.isArray(d.edges)){state.nodes=d.nodes.filter(n=>n&&n.id&&n.name);state.edges=d.edges.filter(e=>e&&state.nodes.some(n=>n.id===e.from)&&state.nodes.some(n=>n.id===e.to));}}catch(e){state.nodes=[];state.edges=[];}}
  function save(){try{localStorage.setItem(STORE,JSON.stringify({version:1,nodes:state.nodes,edges:state.edges,updatedAt:new Date().toISOString()}));}catch(e){if(window.odToast)odToast(tr('storageFull'),'warn');}}
  var esc = window.odEsc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  function typeName(t){return tr(({person:'typePerson',domain:'typeDomain',ip:'typeIp',email:'typeEmail',org:'typeOrg',other:'typeOther'})[t]||'typeOther');}
  function updateSelects(){['er-from','er-to'].forEach(id=>{const el=$(id);if(!el)return;const old=el.value;el.innerHTML='';state.nodes.forEach(n=>{const o=document.createElement('option');o.value=n.id;o.textContent=n.name;el.appendChild(o);});if(state.nodes.some(n=>n.id===old))el.value=old;});const disabled=state.nodes.length<2;const form=$('er-edge-form');if(form)form.querySelector('button').disabled=disabled;}
  function details(){const box=$('er-details'),del=$('er-delete-node');if(!box)return;const n=state.nodes.find(x=>x.id===state.selected);if(!n){box.innerHTML='<p class="muted">'+esc(tr('selectHint'))+'</p>';if(del)del.disabled=true;return;}if(del)del.disabled=false;const links=state.edges.filter(e=>e.from===n.id||e.to===n.id).map(e=>{const other=state.nodes.find(x=>x.id===(e.from===n.id?e.to:e.from));return other?{other,label:e.label}:null;}).filter(Boolean);const typeOpts=['person','domain','ip','email','org','other'];const typeSel='<select id="er-detail-type" style="width:100%;margin-top:4px;border-color:'+erTypeColor(n.type)+';box-shadow:0 0 0 1px '+erTypeColor(n.type)+'">'+typeOpts.map(function(t){return '<option value="'+t+'"'+(t===n.type?' selected':'')+'>'+esc(typeName(t))+'</option>'}).join('')+'</select>';box.innerHTML='<div class="er-detail-row"><small>'+esc(tr('entityType'))+'</small>'+typeSel+'</div><div class="er-detail-row"><small>'+esc(tr('entityName'))+'</small><strong>'+esc(n.name)+'</strong></div><div class="er-detail-row"><small>'+esc(tr('notes'))+'</small><p>'+esc(n.notes||tr('noNotes'))+'</p></div><div class="er-detail-row"><small>'+esc(tr('createdAt'))+'</small><p>'+esc(new Date(n.createdAt||Date.now()).toLocaleString())+'</p></div><div class="er-detail-row"><small>'+esc(tr('linked'))+'</small><div class="er-linked">'+(links.length?links.map(x=>'<button type="button" data-er-jump="'+esc(x.other.id)+'">↔ '+esc(x.label)+' · '+esc(x.other.name)+'</button>').join(''):'<p>'+esc(tr('noLinks'))+'</p>')+'</div></div>';
    box.querySelectorAll('[data-er-jump]').forEach(b=>b.addEventListener('click',()=>{state.selected=b.getAttribute('data-er-jump');render();}));var ts=box.querySelector('#er-detail-type');if(ts)ts.addEventListener('change',function(){var node=state.nodes.find(function(x){return x.id===state.selected});if(!node)return;node.type=ts.value;save();render();if(window.odToast)odToast(typeName(node.type),'success');});}
  function renderSvg(){const graph=$('er-graph');if(!graph)return;const filter=String($('er-search')?.value||'').trim().toLowerCase();const nodes=state.nodes.filter(n=>!filter||(n.name+' '+n.type+' '+(n.notes||'')).toLowerCase().includes(filter));$('er-node-count').textContent=state.nodes.length;$('er-edge-count').textContent=state.edges.length;updateSelects();details();if(!nodes.length){graph.innerHTML='<div class="er-empty"><div class="er-empty-icon">◎</div><strong>'+esc(state.nodes.length?tr('emptyGraph'):tr('emptyTitle'))+'</strong><span>'+esc(state.nodes.length?'':tr('emptyText'))+'</span></div>';return;}
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 900 560');svg.setAttribute('role','img');svg.setAttribute('aria-label',tr('graphTitle'));const cx=450,cy=270,rx=Math.min(330,130+nodes.length*15),ry=Math.min(205,95+nodes.length*9),pos={};nodes.forEach((n,i)=>{const a=-Math.PI/2+(2*Math.PI*i/nodes.length);pos[n.id]={x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry};});
    state.edges.filter(e=>pos[e.from]&&pos[e.to]).forEach(e=>{const a=pos[e.from],b=pos[e.to],line=document.createElementNS(ns,'line');line.setAttribute('x1',a.x);line.setAttribute('y1',a.y);line.setAttribute('x2',b.x);line.setAttribute('y2',b.y);line.setAttribute('class','er-edge-line');svg.appendChild(line);const tx=document.createElementNS(ns,'text');tx.setAttribute('x',(a.x+b.x)/2);tx.setAttribute('y',(a.y+b.y)/2-7);tx.setAttribute('class','er-edge-label');tx.setAttribute('text-anchor','middle');tx.textContent=e.label;svg.appendChild(tx);});
    nodes.forEach(n=>{const p=pos[n.id],g=document.createElementNS(ns,'g');g.setAttribute('data-er-id',n.id);g.setAttribute('class','er-node'+(state.selected===n.id?' selected':''));g.setAttribute('transform','translate('+p.x+' '+p.y+')');g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',n.name+' '+typeName(n.type));const c=document.createElementNS(ns,'circle');c.setAttribute('r','25');var _tc={person:'#a78bfa',domain:'#22d3ee',ip:'#4ade80',email:'#fbbf24',org:'#f472b6',other:'#94a3b8'};c.setAttribute('class','er-type-'+(n.type||'other'));c.setAttribute('fill',_tc[n.type]||_tc.other);g.appendChild(c);const t=document.createElementNS(ns,'text');t.setAttribute('y','43');t.textContent=n.name.length>25?n.name.slice(0,23)+'…':n.name;g.appendChild(t);const sub=document.createElementNS(ns,'text');sub.setAttribute('y','-34');sub.setAttribute('class','er-node-type');sub.textContent=typeName(n.type);g.appendChild(sub);g.addEventListener('click',()=>{state.selected=n.id;render();});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();state.selected=n.id;render();}});svg.appendChild(g);});graph.innerHTML='';graph.appendChild(svg);}

  /* ===== v9.231 dual engine: SVG + Cytoscape (v9.262: fcose + degree + animations) ===== */
  var erEngine=(function(){try{return localStorage.getItem('hugin_er_engine')||'svg'}catch(e){return'svg'}})();
  var erLayoutName=(function(){try{return localStorage.getItem('hugin_er_layout')||'auto'}catch(e){return'auto'}})();
  var cyInst=null;
  function erSyncEngineButtons(){var s=$('er-eng-svg'),c=$('er-eng-cy');if(s)s.classList.toggle('er-eng-active',erEngine==='svg');if(c)c.classList.toggle('er-eng-active',erEngine==='cy')}
  function destroyCy(){try{if(cyInst)cyInst.destroy()}catch(e){}cyInst=null;var g=$('er-graph');if(g)g.classList.remove('er-cy-on')}
  var ER_TYPE_COLOR={person:'#a78bfa',domain:'#22d3ee',ip:'#4ade80',email:'#fbbf24',org:'#f472b6',other:'#94a3b8'};
  function erTypeColor(t){return ER_TYPE_COLOR[t]||ER_TYPE_COLOR.other;}
  function erResolveLayoutName(){
    if(erLayoutName&&erLayoutName!=='auto')return erLayoutName;
    try{if(typeof cytoscape!=='undefined'&&cytoscape('layout','fcose'))return'fcose'}catch(e){}
    return'cose';
  }
  function erLayoutOpts(animate){
    var name=erResolveLayoutName();
    var base={name:name,animate:!!animate,animationDuration:animate?420:0,fit:true,padding:48};
    if(name==='fcose'){
      base.quality='default';
      base.randomize=!animate;
      base.nodeRepulsion=function(){return 4500};
      base.idealEdgeLength=function(){return 78};
      base.edgeElasticity=function(){return 0.45};
      base.numIter=1800;
      base.packComponents=true;
    }else if(name==='circle'){
      base.avoidOverlap=true;
      base.spacingFactor=1.15;
    }else{
      base.nodeRepulsion=4500;
      base.idealEdgeLength=70;
      base.edgeElasticity=100;
      base.nestingFactor=1.2;
      base.gravity=0.25;
      base.numIter=1200;
      base.initialTemp=1000;
      base.coolingFactor=0.95;
      base.minTemp=1.0;
    }
    return base;
  }
  function huginCyStyle(){
    var C = ER_TYPE_COLOR;
    return [
      {selector:'node', style:{
        'label':'data(label)',
        'text-valign':'bottom',
        'text-halign':'center',
        'text-margin-y':10,
        'font-size':12,
        'font-weight':700,
        'color':'#f8fafc',
        'text-outline-width':3,
        'text-outline-color':'#020617',
        'background-color':'data(color)',
        'background-opacity':1,
        'background-fill':'solid',
        'width':'mapData(degree, 0, 12, 36, 64)',
        'height':'mapData(degree, 0, 12, 36, 64)',
        'border-width':5,
        'border-color':'data(color)',
        'border-opacity':1,
        'underlay-color':'data(color)',
        'underlay-padding':6,
        'underlay-opacity':0.35,
        'underlay-shape':'ellipse',
        'min-zoomed-font-size':7,
        'z-index':10
      }},
      {selector:'node[type="person"]', style:{'background-color':C.person,'border-color':C.person,'underlay-color':C.person}},
      {selector:'node[type="domain"]', style:{'background-color':C.domain,'border-color':C.domain,'underlay-color':C.domain}},
      {selector:'node[type="ip"]', style:{'background-color':C.ip,'border-color':C.ip,'underlay-color':C.ip}},
      {selector:'node[type="email"]', style:{'background-color':C.email,'border-color':C.email,'underlay-color':C.email}},
      {selector:'node[type="org"]', style:{'background-color':C.org,'border-color':C.org,'underlay-color':C.org}},
      {selector:'node[type="other"]', style:{'background-color':C.other,'border-color':C.other,'underlay-color':C.other}},
      {selector:'node:selected', style:{
        'border-color':'#fbbf24',
        'border-width':7,
        'underlay-color':'#fbbf24',
        'underlay-opacity':0.45,
        'z-index':999
      }},
      {selector:'edge', style:{
        'label':'data(label)',
        'font-size':10,
        'color':'#cbd5e1',
        'text-outline-width':2,
        'text-outline-color':'#020617',
        'curve-style':'bezier',
        'control-point-step-size':40,
        'target-arrow-shape':'triangle',
        'target-arrow-color':'#64748b',
        'line-color':'#64748b',
        'width':2,
        'text-rotation':'autorotate',
        'text-margin-y':-6,
        'min-zoomed-font-size':7
      }},
      {selector:'.dim', style:{'opacity':0.18}},
      {selector:'.hi', style:{'opacity':1,'z-index':998}},
      {selector:'node.hi', style:{'border-color':'#fbbf24','border-width':7}},
      {selector:'edge.hi', style:{'line-color':'#22d3ee','target-arrow-color':'#22d3ee','width':3}}
    ];
  }
  function highlightCy(id){if(!cyInst)return;cyInst.elements().addClass('dim').removeClass('hi');erApplyDegrees(cyInst);if(!id){cyInst.elements().removeClass('dim');return;}var n=cyInst.getElementById(id);if(!n||n.empty())return;n.closedNeighborhood().removeClass('dim').addClass('hi');n.addClass('hi');n.closedNeighborhood('node').forEach(function(node){var col=erTypeColor(node.data('type'));node.style({'background-color':col,'border-color':'#fbbf24','border-width':6});});}
  function erApplyDegrees(cy){if(!cy)return;cy.batch(function(){cy.nodes().forEach(function(n){var tp=String(n.data('type')||'other').toLowerCase();if(!ER_TYPE_COLOR[tp])tp='other';var col=erTypeColor(tp);n.data({degree:n.degree(),type:tp,color:col});try{n.removeStyle()}catch(e){}n.style({'background-color':col,'border-color':col,'underlay-color':col,'background-opacity':1,'border-opacity':1,'underlay-opacity':0.35,'border-width':5});});});}
  function erPulseNode(id){
    if(!cyInst||!id)return;
    var n=cyInst.getElementById(id);
    if(!n||n.empty())return;
    try{
      var col=erTypeColor(n.data('type'));
      n.style({'background-color':col,'border-color':'#ffffff','border-width':8});
      setTimeout(function(){erApplyDegrees(cyInst);highlightCy(state.selected||null)},400);
    }catch(e){try{erApplyDegrees(cyInst)}catch(e2){}}
  }
  function renderCy(){
    var graph=$('er-graph');if(!graph)return;
    var filter=String($('er-search')&&$('er-search').value||'').trim().toLowerCase();
    var nodes=state.nodes.filter(function(n){return !filter||(n.name+' '+n.type+' '+(n.notes||'')).toLowerCase().indexOf(filter)!==-1});
    var idSet={};nodes.forEach(function(n){idSet[n.id]=1});
    var edges=state.edges.filter(function(e){return idSet[e.from]&&idSet[e.to]});
    $('er-node-count').textContent=state.nodes.length;$('er-edge-count').textContent=state.edges.length;updateSelects();details();
    if(typeof cytoscape==='undefined'){destroyCy();graph.innerHTML='<div class="cy-fallback">Cytoscape.js kunne ikke indlæses. Skifter til SVG.</div>';erEngine='svg';try{localStorage.setItem('hugin_er_engine','svg')}catch(e){}erSyncEngineButtons();setTimeout(function(){renderSvg()},300);return}
    if(!nodes.length){destroyCy();graph.innerHTML='<div class="er-empty"><div class="er-empty-icon">◎</div><strong>'+esc(state.nodes.length?tr('emptyGraph'):tr('emptyTitle'))+'</strong><span>'+esc(state.nodes.length?'':tr('emptyText'))+'</span></div>';return}
    var elements=nodes.map(function(n){var tp=n.type||'other';return{data:{id:n.id,label:n.name,type:tp,color:erTypeColor(tp),notes:n.notes||'',degree:0}}}).concat(edges.map(function(e){return{data:{id:e.id,source:e.from,target:e.to,label:e.label||''}}}));
    graph.classList.add('er-cy-on');
    // Altid genopbyg Cytoscape-instans så typefarver ikke kan "sætte sig fast" fra gamle bypass/styles
    var hadCy = !!cyInst;
    destroyCy();
    graph.innerHTML='';
    graph.classList.add('er-cy-on');
    cyInst=cytoscape({
      container:graph,
      elements:elements,
      style:huginCyStyle(),
      layout:{name:'preset'},
      wheelSensitivity:0.22,
      minZoom:0.12,
      maxZoom:4,
      boxSelectionEnabled:true,
      pixelRatio:'auto'
    });
    erApplyDegrees(cyInst);
    cyInst.layout(erLayoutOpts(hadCy)).one('layoutstop',function(){
      erApplyDegrees(cyInst);
      highlightCy(state.selected||null);
    }).run();
    cyInst.on('tap','node',function(evt){state.selected=evt.target.id();details();highlightCy(state.selected)});
    cyInst.on('tap',function(evt){if(evt.target===cyInst){state.selected=null;details();highlightCy(null)}});
    cyInst.on('cxttap','node',function(evt){try{var r=graph.getBoundingClientRect(),p=evt.renderedPosition?evt.renderedPosition():{x:0,y:0};if(window.huginGraphPivotOpen)window.huginGraphPivotOpen(evt.target.id(),r.left+p.x,r.top+p.y)}catch(e){}});
    cyInst.on('cxttap',function(evt){if(evt.target===cyInst&&window.huginGraphPivotClose)window.huginGraphPivotClose()});
    cyInst.on('dbltap','node',function(evt){
      try{
        cyInst.animate({fit:{eles:evt.target.closedNeighborhood(),padding:56},duration:360,easing:'ease-out'});
      }catch(e){}
    });
    // Sikkerhedsnet: farver igen efter kort delay (efter layout/animation)
    setTimeout(function(){ if(cyInst){ erApplyDegrees(cyInst); highlightCy(state.selected||null);} }, 500);
  }
  function render(){erSyncEngineButtons();if(erEngine==='cy'){try{renderCy()}catch(e){console.warn(e);erEngine='svg';try{localStorage.setItem('hugin_er_engine','svg')}catch(e2){}destroyCy();renderSvg()}}else{destroyCy();renderSvg()}}
  window.huginERSetEngine=function(mode){erEngine=mode==='cy'?'cy':'svg';try{localStorage.setItem('hugin_er_engine',erEngine)}catch(e){}destroyCy();render();if(window.odToast)odToast(erEngine==='cy'?'Graf-motor: Cytoscape.js':'Graf-motor: SVG','success')};
  window.huginERSetLayout=function(name){
    var allowed={auto:1,fcose:1,cose:1,circle:1};
    erLayoutName=allowed[name]?name:'auto';
    try{localStorage.setItem('hugin_er_layout',erLayoutName)}catch(e){}
    if(cyInst&&erEngine==='cy'){erApplyDegrees(cyInst);cyInst.layout(erLayoutOpts(true)).run()}
    if(window.odToast)odToast('Layout: '+erResolveLayoutName(),'success');
  };
  window.huginERFit=function(){ if(cyInst){ try{ cyInst.fit(undefined,30); }catch(e){} } else { var g=document.getElementById('er-graph'); if(g&&g.scrollIntoView){ try{ g.scrollIntoView({block:'center',behavior:'smooth'}); }catch(e){ g.scrollIntoView(); } } } };
  window.huginERRender=render;
  window.huginERReload=function(){load();render();};
  window.huginERSelected=function(){return state.nodes.find(function(x){return x.id===state.selected})||null;};
  window.huginERNode=function(id){return state.nodes.find(function(x){return x.id===id})||null;};
  window.huginERSelect=function(id){if(!state.nodes.some(function(x){return x.id===id}))return false;state.selected=id;details();if(erEngine==='cy'){highlightCy(id);}else{try{renderSvg();}catch(e){}}return true;};

  /* ===== IP analysis in graph (v9.267) ===== */
  var erIPLastResults=[];
  function erIsIPv4(s){
    var m=String(s||'').trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if(!m)return false;
    for(var i=1;i<=4;i++){var n=+m[i];if(n>255)return false;}
    return true;
  }
  function erIsIPv6(s){
    var t=String(s||'').trim();
    if(t.indexOf(':')===-1)return false;
    // rough but practical
    return /^[0-9a-fA-F:]+$/.test(t) && t.split(':').length>=3;
  }
  function erIsIP(s){return erIsIPv4(s)||erIsIPv6(s)}
  function erExtractIPs(text){
    var out=[], seen={};
    String(text||'').replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g,function(m){
      if(erIsIPv4(m)&&!seen[m]){seen[m]=1;out.push(m)}
      return m;
    });
    String(text||'').replace(/\b(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}\b/g,function(m){
      if(erIsIPv6(m)&&!seen[m]){seen[m]=1;out.push(m)}
      return m;
    });
    return out;
  }
  function erIPPrivateInfo(ip){
    if(erIsIPv4(ip)){
      var p=ip.split('.').map(Number);
      if(p[0]===10) return {priv:true,kind:'RFC1918 10.0.0.0/8'};
      if(p[0]===172&&p[1]>=16&&p[1]<=31) return {priv:true,kind:'RFC1918 172.16.0.0/12'};
      if(p[0]===192&&p[1]===168) return {priv:true,kind:'RFC1918 192.168.0.0/16'};
      if(p[0]===127) return {priv:true,kind:'Loopback'};
      if(p[0]===169&&p[1]===254) return {priv:true,kind:'Link-local'};
      if(p[0]===0) return {priv:true,kind:'Unspecified'};
      if(p[0]>=224) return {priv:true,kind:'Multicast/reserved'};
    }
    if(erIsIPv6(ip)){
      var low=ip.toLowerCase();
      if(low==='::1') return {priv:true,kind:'Loopback'};
      if(low.indexOf('fc')===0||low.indexOf('fd')===0) return {priv:true,kind:'ULA'};
      if(low.indexOf('fe80:')===0) return {priv:true,kind:'Link-local'};
    }
    return {priv:false,kind:'public'};
  }
  function erCollectGraphIPs(){
    var items=[], seen={};
    state.nodes.forEach(function(n){
      var candidates=[];
      if(n.type==='ip'||erIsIP(n.name)) candidates.push(String(n.name).trim());
      erExtractIPs(n.name+' '+(n.notes||'')).forEach(function(ip){candidates.push(ip)});
      candidates.forEach(function(ip){
        if(!erIsIP(ip)||seen[ip+'|'+n.id])return;
        seen[ip+'|'+n.id]=1;
        items.push({nodeId:n.id,nodeName:n.name,nodeType:n.type||'other',ip:ip,priv:erIPPrivateInfo(ip)});
      });
    });
    return items;
  }
  function erIPClose(){var o=$('er-ip-overlay');if(o)o.classList.remove('er-ip-open')}
  window.huginERIPClose=erIPClose;
  window.huginERAnalyzeIPs=async function(){
    var items=erCollectGraphIPs();
    var box=$('er-ip-results');
    var overlay=$('er-ip-overlay');
    var applyBtn=$('er-ip-apply');
    if(!overlay||!box){if(window.odToast)odToast(odCaseI18N('er-ip-panel-missing', 'IP-panel mangler'),'error');return}
    erIPLastResults=[];
    if(applyBtn)applyBtn.disabled=true;
    if(!items.length){
      box.innerHTML='<div class="er-ip-row"><span class="tag warn">Ingen IP</span><div class="meta">Opret enheder med type «IP-adresse», eller skriv en IP i navn/noter.</div></div>';
      overlay.classList.add('er-ip-open');
      return;
    }
    box.innerHTML='<div class="er-ip-row"><span class="tag ok">Scanner</span> '+items.length+' IP-reference(r)…</div>';
    overlay.classList.add('er-ip-open');
    var html=[];
    for(var i=0;i<items.length;i++){
      var it=items[i];
      var row={nodeId:it.nodeId,nodeName:it.nodeName,ip:it.ip,priv:it.priv,geo:null,error:null};
      if(it.priv.priv){
        row.summary='Privat/reserveret — '+it.priv.kind+' (intet eksternt geo-opslag).';
      } else if(typeof gtResolve==='function'){
        try{
          var data=await gtResolve(it.ip);
          row.geo=data;
          var loc=[data.city,data.region,data.country].filter(Boolean).join(', ');
          var isp=(data.connection&& (data.connection.isp||data.connection.org))||data.org||data.isp||'';
          row.summary=(data.ip||it.ip)+(loc?' · '+loc:'')+(isp?' · '+isp:'')+(data.latitude!=null?' · '+data.latitude+', '+data.longitude:'')+(data.source?' · kilde: '+data.source:'')+(data.cached?' (cache)':'');
        }catch(e){
          row.error=e.message||String(e);
          row.summary='Opslag fejlede: '+row.error;
        }
      } else {
        row.summary='Geo-modul (gtResolve) ikke tilgængeligt — kun lokal klassifikation: '+it.priv.kind;
      }
      erIPLastResults.push(row);
      var tag=it.priv.priv?'priv':(row.error?'err':'ok');
      var tagTxt=it.priv.priv?'Privat':(row.error?'Fejl':'Offentlig');
      html.push(
        '<div class="er-ip-row">'
        +'<div><span class="tag '+tag+'">'+tagTxt+'</span> <strong>'+esc(it.ip)+'</strong>'
        +' <span style="color:#94a3b8;font-size:12px">← '+esc(it.nodeName)+' ('+esc(typeName(it.nodeType))+')</span></div>'
        +'<div class="meta">'+esc(row.summary||'')+'</div></div>'
      );
      box.innerHTML=html.join('')||'';
    }
    if(applyBtn)applyBtn.disabled=!erIPLastResults.some(function(r){return r.geo||r.priv.priv});
    if(window.odToast)odToast(odCaseI18N('er-ip-done', 'IP-analyse færdig (')+items.length+')','success');
  };
  window.huginERIPApplyNotes=function(){
    if(!erIPLastResults.length)return;
    var nMap={};
    state.nodes.forEach(function(n){nMap[n.id]=n});
    var updated=0;
    erIPLastResults.forEach(function(r){
      var n=nMap[r.nodeId]; if(!n)return;
      var line='[IP-analyse] '+r.ip+' — '+(r.summary||'');
      var notes=String(n.notes||'');
      if(notes.indexOf('[IP-analyse] '+r.ip)!==-1){
        // replace existing analysis line for this IP
        notes=notes.replace(new RegExp('(?:^|\\n)\\[IP-analyse\\] '+r.ip.replace(/\./g,'\\.')+'[^\\n]*', 'g'),'').trim();
      }
      n.notes=(notes?notes+'\n':'')+line;
      // promote type to ip if pure IP name
      if(erIsIP(n.name)) n.type='ip';
      updated++;
    });
    save(); render();
    if(window.odToast)odToast('Noter opdateret ('+updated+')','success');
  };
  window.huginERIPToGeo=function(){
    var ips=[];
    var seen={};
    erIPLastResults.forEach(function(r){if(r.ip&&!r.priv.priv&&!seen[r.ip]){seen[r.ip]=1;ips.push(r.ip)}});
    if(!ips.length){
      // fallback collect
      erCollectGraphIPs().forEach(function(it){if(!it.priv.priv&&!seen[it.ip]){seen[it.ip]=1;ips.push(it.ip)}});
    }
    if(!ips.length){if(window.odToast)odToast(odCaseI18N('er-ip-none', 'Ingen offentlige IP’er'),'warn');return}
    var batch=document.getElementById('gt-batch');
    var input=document.getElementById('gt-input');
    if(batch) batch.value=ips.join('\n');
    if(input) input.value=ips[0];
    var btn=document.querySelector('[onclick*="geo-tab"]');
    if(typeof skiftFane==='function'&&btn) skiftFane('geo-tab',btn);
    setTimeout(function(){if(typeof gtBatch==='function'&&ips.length>1)gtBatch(); else if(typeof gtLookup==='function')gtLookup();},200);
    erIPClose();
  };
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){erIPClose();if(window.huginERDeleteMultiClose)huginERDeleteMultiClose();}});

  /* v9.698: bulk add indicators from Paste & Triage, deduplicated by name. */
  window.huginERAddNodes=function(items){
    if(!Array.isArray(items))return {added:0,skipped:0,total:state.nodes.length};
    var mapType=function(t){return t==='domain'||t==='url'?'domain':(t==='ip'||t==='email'||t==='person'||t==='org')?t:'other';};
    var have={};state.nodes.forEach(function(n){have[String(n.name||'').toLowerCase()]=1;});
    var added=0,skipped=0,now=new Date().toISOString();
    items.forEach(function(it){
      var raw=it&&(it.value!=null?it.value:it.name),name=String(raw==null?'':raw).trim();
      if(!name)return;
      var k=name.toLowerCase();
      if(have[k]){skipped++;return;}
      have[k]=1;
      state.nodes.push({id:'er_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),name:name.slice(0,300),type:mapType(it&&it.type),notes:'Added from Paste & Triage',createdAt:now});
      added++;
    });
    if(added){state.selected=state.nodes[state.nodes.length-1].id;save();render();updateSelects();}
    return {added:added,skipped:skipped,total:state.nodes.length};
  };
  window.huginERAddNode=function(e){e.preventDefault();const name=$('er-node-name').value.trim();if(!name)return;if(state.nodes.some(n=>n.name.toLowerCase()===name.toLowerCase())){window.odToast?odToast(tr('duplicate'),'warn'):alert(tr('duplicate'));return;}const n={id:'er_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),name,type:$('er-node-type').value,notes:$('er-node-notes').value.trim(),createdAt:new Date().toISOString()};state.nodes.push(n);state.selected=n.id;save();var keepType=n.type;$('er-node-form').reset();if($('er-node-type'))$('er-node-type').value=keepType;render();if(erEngine==='cy'){setTimeout(function(){erPulseNode(n.id)},480)}window.odToast&&odToast(tr('created'),'success');};
  window.huginERAddEdge=function(e){e.preventDefault();const from=$('er-from').value,to=$('er-to').value,label=$('er-relation').value.trim();if(!from||!to||!label)return;if(from===to){window.odToast&&odToast(tr('chooseDifferent'),'warn');return;}if(state.edges.some(x=>x.from===from&&x.to===to&&x.label.toLowerCase()===label.toLowerCase())){window.odToast&&odToast(tr('duplicate'),'warn');return;}state.edges.push({id:'rel_'+Date.now().toString(36),from,to,label,createdAt:new Date().toISOString()});state.selected=from;save();$('er-relation').value='';render();window.odToast&&odToast(tr('connected'),'success');};
  window.huginERDeleteSelected=async function(){if(!state.selected)return;var odDelMsg=tr('confirmDelete')||'Slet denne enhed?';if(!(window.odAsk?await window.odAsk(odDelMsg,{danger:true,title:'Delete entity'}):confirm(odDelMsg)))return;const id=state.selected;state.nodes=state.nodes.filter(n=>n.id!==id);state.edges=state.edges.filter(e=>e.from!==id&&e.to!==id);state.selected=null;save();render();if(window.odToast)odToast(odCaseI18N('er-node-deleted', 'Enhed slettet'),'success');};

  window.huginERDeleteAll=async function(){
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-nodes-delete', 'Ingen enheder at slette'),'warn');return;}
    var msg='Slet ALLE '+state.nodes.length+' enheder og '+state.edges.length+' relationer? Dette kan ikke fortrydes.';
    if(!(window.odAsk?await window.odAsk(msg,{danger:true,title:'Delete all entities'}):confirm(msg)))return;
    var msg2=odCaseI18N('er-del-all-confirm', 'Bekræft igen: slet hele forbindelsesgrafen?');
    if(!(window.odAsk?await window.odAsk(msg2,{danger:true,title:'Confirm delete all'}):confirm(msg2)))return;
    state.nodes=[];state.edges=[];state.selected=null;save();render();
    if(window.odToast)odToast(odCaseI18N('er-all-deleted', 'Alle enheder slettet'),'success');
  };

  window.huginERDeleteMultiClose=function(){
    var o=$('er-del-overlay');if(o)o.classList.remove('open');
  };
  window.huginERDeleteMultiSelectAll=function(on){
    document.querySelectorAll('#er-del-list input[type=checkbox]').forEach(function(cb){cb.checked=!!on});
    huginERDeleteMultiUpdateCount();
  };
  window.huginERDeleteMultiUpdateCount=function(){
    var n=document.querySelectorAll('#er-del-list input[type=checkbox]:checked').length;
    var el=$('er-del-count');if(el)el.textContent=n+' valgt';
  };
  window.huginERDeleteMultiOpen=function(){
    var list=$('er-del-list'), overlay=$('er-del-overlay');
    if(!list||!overlay)return;
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-nodes-delete', 'Ingen enheder at slette'),'warn');return;}
    var C=typeof ER_TYPE_COLOR!=='undefined'?ER_TYPE_COLOR:{person:'#a78bfa',domain:'#22d3ee',ip:'#4ade80',email:'#fbbf24',org:'#f472b6',other:'#94a3b8'};
    list.innerHTML=state.nodes.map(function(n){
      var col=C[n.type]||C.other;
      var checked=state.selected===n.id?' checked':'';
      return '<label class="er-del-item"><input type="checkbox" value="'+esc(n.id)+'"'+checked+' onchange="huginERDeleteMultiUpdateCount()"/><span class="dot" style="background:'+col+'"></span><span>'+esc(n.name)+'</span><span class="meta">'+esc(typeName(n.type))+'</span></label>';
    }).join('');
    huginERDeleteMultiUpdateCount();
    overlay.classList.add('open');
  };
  window.huginERDeleteMultiConfirm=async function(){
    var ids=[];
    document.querySelectorAll('#er-del-list input[type=checkbox]:checked').forEach(function(cb){ids.push(cb.value)});
    if(!ids.length){if(window.odToast)odToast(odCaseI18N('er-pick-one', 'Vælg mindst én enhed'),'warn');return;}
    var odMultiMsg='Slet '+ids.length+' enhed(er) og deres relationer?';
    if(!(window.odAsk?await window.odAsk(odMultiMsg,{danger:true,title:'Delete entities'}):confirm(odMultiMsg)))return;
    var set={};ids.forEach(function(id){set[id]=1});
    state.nodes=state.nodes.filter(function(n){return !set[n.id]});
    state.edges=state.edges.filter(function(e){return !set[e.from]&&!set[e.to]});
    if(state.selected&&set[state.selected])state.selected=null;
    save();render();
    huginERDeleteMultiClose();
    if(window.odToast)odToast(ids.length+' enhed(er) slettet','success');
  };

  window.huginERExport=function(){const data={app:'HUGIN Entity Relationship Mapping',version:1,exportedAt:new Date().toISOString(),nodes:state.nodes,edges:state.edges};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=tr('exportName');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);};

  /* ===== Neo4j integration (v9.264) ===== */
  const ER_NEO_KEY='hugin_neo4j_cfg_v1';
  const ER_NEO_LABEL={person:'Person',domain:'Domain',ip:'IP',email:'Email',org:'Organization',other:'Entity'};
  function erNeoEsc(s){return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");}
  function erNeoRelType(label){
    var t=String(label||'RELATED_TO').toUpperCase().replace(/[^A-Z0-9_]+/g,'_').replace(/^_+|_+$/g,'');
    if(!t||/^[0-9]/.test(t)) t='R_'+t;
    return t||'RELATED_TO';
  }
  function erNeoCypher(opts){
    opts=opts||{};
    var clear=!!opts.clear;
    var lines=[];
    lines.push('// HUGIN Entity Graph → Neo4j');
    lines.push('// Generated '+new Date().toISOString());
    lines.push('// Nodes: '+state.nodes.length+'  Rels: '+state.edges.length);
    if(clear){
      lines.push('// OPTIONAL: clear previous HUGIN entities (uncomment if desired)');
      lines.push('// MATCH (n:HuginEntity) DETACH DELETE n;');
    }
    state.nodes.forEach(function(n){
      var lab=ER_NEO_LABEL[n.type]||'Entity';
      var props="{huginId:'"+erNeoEsc(n.id)+"', name:'"+erNeoEsc(n.name)+"', type:'"+erNeoEsc(n.type||'other')+"'";
      if(n.notes) props+=", notes:'"+erNeoEsc(n.notes)+"'";
      if(n.createdAt) props+=", createdAt:'"+erNeoEsc(n.createdAt)+"'";
      props+="}";
      lines.push("MERGE (n:HuginEntity:"+lab+" {huginId:'"+erNeoEsc(n.id)+"'}) SET n += "+props+";");
    });
    state.edges.forEach(function(e){
      var rt=erNeoRelType(e.label);
      lines.push(
        "MATCH (a:HuginEntity {huginId:'"+erNeoEsc(e.from)+"'}), (b:HuginEntity {huginId:'"+erNeoEsc(e.to)+"'}) "+
        "MERGE (a)-[r:"+rt+" {huginId:'"+erNeoEsc(e.id)+"'}]->(b) "+
        "SET r.label='"+erNeoEsc(e.label||'')+"'"+(e.createdAt?", r.createdAt='"+erNeoEsc(e.createdAt)+"'":"")+";"
      );
    });
    return lines.join('\n');
  }
  function erNeoDownload(filename, content, mime){
    var blob=new Blob([content],{type:mime||'text/plain'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;
    document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},1500);
  }
  window.huginERExportCypher=function(){
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-export', 'Ingen enheder at eksportere'),'warn');return;}
    erNeoDownload('hugin-graph.cypher', erNeoCypher({clear:true}), 'text/plain');
    if(window.odToast)odToast('Cypher downloadet','success');
  };
  function erXmlEsc(s){
    return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  window.huginERExportGraphML=function(){
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-export', 'Ingen enheder at eksportere'),'warn');return;}
    var lines=[];
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
    lines.push('<graphml xmlns="http://graphml.graphdrawing.org/xmlns"');
    lines.push('  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"');
    lines.push('  xsi:schemaLocation="http://graphml.graphdrawing.org/xmlns http://graphml.graphdrawing.org/xmlns/1.0/graphml.xsd">');
    lines.push(' <key id="label" for="node" attr.name="label" attr.type="string"/>');
    lines.push(' <key id="type" for="node" attr.name="type" attr.type="string"/>');
    lines.push(' <key id="notes" for="node" attr.name="notes" attr.type="string"/>');
    lines.push(' <key id="rel" for="edge" attr.name="label" attr.type="string"/>');
    lines.push(' <graph id="HUGIN" edgedefault="directed">');
    state.nodes.forEach(function(n){
      lines.push(' <node id="'+erXmlEsc(n.id)+'">');
      lines.push(' <data key="label">'+erXmlEsc(n.name)+'</data>');
      lines.push(' <data key="type">'+erXmlEsc(n.type||'other')+'</data>');
      lines.push(' <data key="notes">'+erXmlEsc(n.notes||'')+'</data>');
      lines.push(' </node>');
    });
    state.edges.forEach(function(e){
      lines.push(' <edge id="'+erXmlEsc(e.id)+'" source="'+erXmlEsc(e.from)+'" target="'+erXmlEsc(e.to)+'">');
      lines.push(' <data key="rel">'+erXmlEsc(e.label||'')+'</data>');
      lines.push(' </edge>');
    });
    lines.push(' </graph>');
    lines.push('</graphml>');
    erNeoDownload('hugin-graph.graphml', lines.join('\n'), 'application/graphml+xml');
    if(window.odToast)odToast('GraphML downloadet','success');
  };
  function erNeoLoadCfg(){
    try{return JSON.parse(localStorage.getItem(ER_NEO_KEY)||'{}')}catch(e){return {}}
  }
  function erNeoSaveCfg(){
    var cfg={
      engine:($('er-neo-engine')&&$('er-neo-engine').value)||'neo4j',
      url:($('er-neo-url')&&$('er-neo-url').value||'').trim(),
      user:($('er-neo-user')&&$('er-neo-user').value||'').trim(),
      pass:($('er-neo-pass')&&$('er-neo-pass').value||''),
      db:($('er-neo-db')&&$('er-neo-db').value||'').trim(),
      clear:!!($('er-neo-clear')&&$('er-neo-clear').checked)
    };
    try{localStorage.setItem(ER_NEO_KEY,JSON.stringify(cfg))}catch(e){}
    return cfg;
  }
  window.huginERNeo4jEngineChange=function(){
    var eng=$('er-neo-engine')&&$('er-neo-engine').value;
    var url=$('er-neo-url');
    if(!url)return;
    if(eng==='memgraph' && (!url.value || url.value.indexOf('7474')!==-1)){
      url.value='http://localhost:7444';
      if($('er-neo-db'))$('er-neo-db').value='memgraph';
      if($('er-neo-user'))$('er-neo-user').value='';
    }
    if(eng==='neo4j' && (!url.value || url.value.indexOf('7444')!==-1)){
      url.value='http://localhost:7474';
      if($('er-neo-db'))$('er-neo-db').value='neo4j';
      if($('er-neo-user'))$('er-neo-user').value='neo4j';
    }
  };
  function erNeoStatus(msg, kind){
    var el=$('er-neo-status'); if(!el)return;
    el.className='er-neo-status'+(kind?' '+kind:'');
    el.textContent=msg||'';
  }
  window.huginERNeo4jOpen=function(){
    var o=$('er-neo-overlay'); if(!o)return;
    var cfg=erNeoLoadCfg();
    if($('er-neo-engine')) $('er-neo-engine').value=cfg.engine||'neo4j';
    if($('er-neo-url')) $('er-neo-url').value=cfg.url||'http://localhost:7474';
    if($('er-neo-user')) $('er-neo-user').value=cfg.user!=null?cfg.user:'neo4j';
    if($('er-neo-pass')) $('er-neo-pass').value=cfg.pass||'';
    if($('er-neo-db')) $('er-neo-db').value=cfg.db||'neo4j';
    if($('er-neo-clear')) $('er-neo-clear').checked=!!cfg.clear;
    var last='';
    try{ last=localStorage.getItem('hugin_neo_last_sync')||''; }catch(e){}
    erNeoStatus(last?tr('stLastSync')+last:'','');
    o.classList.add('er-neo-open');
  };
  window.huginERNeo4jClose=function(){
    var o=$('er-neo-overlay'); if(o) o.classList.remove('er-neo-open');
  };
  function erNeoAuthHeader(cfg){
    return 'Basic '+btoa(unescape(encodeURIComponent((cfg.user||'neo4j')+':'+(cfg.pass||''))));
  }
  function erNeoTxUrl(cfg){
    var base=(cfg.url||'http://localhost:7474').replace(/\/$/,'');
    var db=(cfg.db||'neo4j').trim()||'neo4j';
    // Neo4j 4+/5 transactional endpoint
    return base+'/db/'+encodeURIComponent(db)+'/tx/commit';
  }
  async function erNeoRun(statements){
    var cfg=erNeoSaveCfg();
    if(!cfg.url) throw new Error('Angiv Neo4j HTTP URL');
    var body={statements:(statements||[]).map(function(s){
      return typeof s==='string'?{statement:s}:{statement:s.statement,parameters:s.parameters||{}};
    })};
    var res=await fetch(erNeoTxUrl(cfg),{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'Accept':'application/json',
        'Authorization':erNeoAuthHeader(cfg)
      },
      body:JSON.stringify(body)
    });
    var data=null;
    try{data=await res.json()}catch(e){}
    if(!res.ok){
      var msg=(data&&data.errors&&data.errors[0]&&data.errors[0].message)||('HTTP '+res.status);
      throw new Error(msg);
    }
    if(data&&data.errors&&data.errors.length){
      throw new Error(data.errors[0].message||'Neo4j error');
    }
    return data;
  }
  window.huginERNeo4jTest=async function(){
    erNeoStatus(tr('stTesting'),'');
    try{
      var data=await erNeoRun(['RETURN 1 AS ok']);
      erNeoStatus(tr('stConnOk'),'ok');
      if(window.odToast)odToast('Neo4j: '+tr('stConnOk'),'success');
      return data;
    }catch(e){
      erNeoStatus(tr('stErr')+e.message,'err');
      if(window.odToast)odToast('Neo4j: '+e.message,'error');
    }
  };
  window.huginERNeo4jPush=async function(){
    if(!state.nodes.length){erNeoStatus('Ingen enheder at sende','err');return;}
    erNeoStatus(tr('stPushing')+state.nodes.length+' '+tr('nodesLbl')+' + '+state.edges.length+' '+tr('relLbl')+'…','');
    try{
      var cfg0=erNeoSaveCfg();
      if(cfg0.clear){
        erNeoStatus(tr('stClearing'),'');
        await erNeoRun(['MATCH (n:HuginEntity) DETACH DELETE n']);
      }
      // Parameterized batches for safety & size
      var stmts=[];
      state.nodes.forEach(function(n){
        var lab=ER_NEO_LABEL[n.type]||'Entity';
        stmts.push({
          statement:
            'MERGE (n:HuginEntity:'+lab+' {huginId:$id}) '+
            'SET n.name=$name, n.type=$type, n.notes=$notes, n.createdAt=$createdAt, n.updatedAt=datetime()',
          parameters:{id:n.id,name:n.name,type:n.type||'other',notes:n.notes||null,createdAt:n.createdAt||null}
        });
      });
      state.edges.forEach(function(e){
        var rt=erNeoRelType(e.label);
        stmts.push({
          statement:
            'MATCH (a:HuginEntity {huginId:$from}), (b:HuginEntity {huginId:$to}) '+
            'MERGE (a)-[r:'+rt+' {huginId:$id}]->(b) '+
            'SET r.label=$label, r.createdAt=$createdAt',
          parameters:{from:e.from,to:e.to,id:e.id,label:e.label||'',createdAt:e.createdAt||null}
        });
      });
      // chunk to avoid huge payloads
      var chunk=50;
      for(var i=0;i<stmts.length;i+=chunk){
        await erNeoRun(stmts.slice(i,i+chunk));
        erNeoStatus('Push… '+Math.min(i+chunk,stmts.length)+'/'+stmts.length,'');
      }
      var syncMsg='Push '+new Date().toLocaleString()+' · '+state.nodes.length+' noder / '+state.edges.length+' rel';
      try{localStorage.setItem('hugin_neo_last_sync',syncMsg)}catch(e){}
      erNeoStatus(tr('stPushDone')+state.nodes.length+' '+tr('nodesLbl')+', '+state.edges.length+' '+tr('relLbl'),'ok');
      if(window.odToast)odToast('Graf pushet til graf-DB','success');
    }catch(e){
      erNeoStatus(tr('stPushFail')+e.message,'err');
      if(window.odToast)odToast('Neo4j push: '+e.message,'error');
    }
  };
  window.huginERNeo4jPull=async function(){
    erNeoStatus(tr('stPulling'),'');
    try{
      var data=await erNeoRun([
        {statement:'MATCH (n:HuginEntity) RETURN n.huginId AS id, n.name AS name, n.type AS type, n.notes AS notes, n.createdAt AS createdAt'},
        {statement:'MATCH (a:HuginEntity)-[r]->(b:HuginEntity) RETURN r.huginId AS id, a.huginId AS from, b.huginId AS to, coalesce(r.label, type(r)) AS label, r.createdAt AS createdAt'}
      ]);
      var results=(data&&data.results)||[];
      var nodeRows=(results[0]&&results[0].data)||[];
      var edgeRows=(results[1]&&results[1].data)||[];
      var nodes=nodeRows.map(function(row){
        var r=row.row||[];
        return {id:r[0]||('er_neo_'+Math.random().toString(36).slice(2,8)), name:r[1]||'(unnamed)', type:r[2]||'other', notes:r[3]||'', createdAt:r[4]||new Date().toISOString()};
      }).filter(function(n){return n.name;});
      var idset={}; nodes.forEach(function(n){idset[n.id]=1});
      var edges=edgeRows.map(function(row){
        var r=row.row||[];
        return {id:r[0]||('rel_neo_'+Math.random().toString(36).slice(2,8)), from:r[1], to:r[2], label:r[3]||'RELATED_TO', createdAt:r[4]||new Date().toISOString()};
      }).filter(function(e){return e.from&&e.to&&idset[e.from]&&idset[e.to]});
      if(!nodes.length){erNeoStatus(tr('stNoNodes'),'err');return;}
      state.nodes=nodes; state.edges=edges; state.selected=null; save(); render();
      var syncMsg='Pull '+new Date().toLocaleString()+' · '+nodes.length+' noder / '+edges.length+' rel';
      try{localStorage.setItem('hugin_neo_last_sync',syncMsg)}catch(e){}
      erNeoStatus(tr('stPullOk')+nodes.length+' '+tr('nodesLbl')+', '+edges.length+' '+tr('relLbl'),'ok');
      if(window.odToast)odToast('Graf hentet fra graf-DB','success');
    }catch(e){
      erNeoStatus(tr('stPullFail')+e.message,'err');
      if(window.odToast)odToast('Neo4j pull: '+e.message,'error');
    }
  };
  document.addEventListener('keydown',function(e){if(e.key==='Escape')huginERNeo4jClose()});

  window.huginERImportClick=function(){$('er-import-file')?.click();};
  window.huginERImport=function(e){const f=e.target.files&&e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.nodes)||!Array.isArray(d.edges))throw Error('invalid');const ids=new Set(d.nodes.map(n=>n.id));if(d.nodes.some(n=>!n.id||!n.name)||d.edges.some(x=>!x.id||!ids.has(x.from)||!ids.has(x.to)||!x.label))throw Error('invalid');state.nodes=d.nodes;state.edges=d.edges;state.selected=null;save();render();window.odToast&&odToast(tr('importOk'),'success');}catch(err){window.odToast?odToast(tr('importErr'),'error'):alert(tr('importErr'));}e.target.value='';};r.readAsText(f);};
  function translate(){document.querySelectorAll('[data-er-i18n]').forEach(el=>{const k=el.getAttribute('data-er-i18n');if(I18N.en[k]){const svg=el.querySelector(':scope > svg');if(svg){[...el.childNodes].forEach(n=>{if(n.nodeType===3)n.textContent=' '+tr(k);});}else el.textContent=tr(k);}});document.querySelectorAll('[data-er-i18n-placeholder]').forEach(el=>{el.placeholder=tr(el.getAttribute('data-er-i18n-placeholder'));});document.querySelectorAll('[data-er-i18n-title]').forEach(el=>{const k=el.getAttribute('data-er-i18n-title');if(I18N.en[k])el.title=tr(k);});document.querySelectorAll('[data-er-i18n-aria]').forEach(el=>{const k=el.getAttribute('data-er-i18n-aria');if(I18N.en[k])el.setAttribute('aria-label',tr(k));});const sel=$('er-node-type');if(sel){[...sel.options].forEach(o=>o.textContent=typeName(o.value));}render();}
  window.huginERTranslate = translate;
  function init(){load();translate();const l=$('languageSelect');if(l)l.addEventListener('change',translate);const tab=$('er-map-tab');if(tab){new MutationObserver(()=>{if(tab.classList.contains('active'))render();}).observe(tab,{attributes:true,attributeFilter:['class']});}}
  (function(){ var s=document.getElementById('er-layout-sel'); if(s){ try{ s.value=localStorage.getItem('hugin_er_layout')||'auto'; }catch(e){} } })();
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
