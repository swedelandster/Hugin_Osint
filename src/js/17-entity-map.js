
/* HUGIN Entity Relationship Mapping – self-contained module */
(function(){
  'use strict';
  const STORE='hugin_entity_graph_v1';
  const I18N={ en:{kicker:'INTELLIGENCE GRAPH',kickerBanner:'HUGIN // ENTITY INTELLIGENCE',tab:' Graph',heading:'Entity Relationship Mapping',intro:'Bring people, domains, IP addresses, emails and organisations into one visual network. Create links and explore how entities relate.',entities:'Entities',relations:'Relations',graphTitle:'Relationship graph',graphHint:'Select a node to view details. The graph updates automatically.',search:'Filter entities…',export:'Export JSON',import:'Import',emptyTitle:'Your graph is ready',emptyText:'Create your first entity in the panel on the right to begin.',person:'Person',domain:'Domain',org:'Organisation',other:'Other',addEntity:'＋ Add entity',entityName:'Name / value',entityType:'Entity type',notes:'Notes / source',createEntity:'Create entity',connectEntities:'↔ Connect entities',from:'From entity',relation:'Relationship',to:'To entity',createRelation:'Create relationship',selectedEntity:'Selected entity',delete:'Delete',selectHint:'Select a node in the graph to view its details.',privacy:'Your data is stored locally in this browser on this device. Export JSON to carry the investigation with you or create a backup.',none:'None',created:'Entity created',connected:'Relationship created',duplicate:'This entity already exists',needTwo:'Create at least two entities first',chooseDifferent:'Choose two different entities',confirmDelete:'Delete this entity and its relationships?',emptyGraph:'No entities match this filter',typePerson:'Person',typeDomain:'Domain',typeIp:'IP address',typeEmail:'Email',typeOrg:'Organisation',typePhone:'Phone',typeWallet:'Wallet',typeIban:'IBAN / bank account',typePassport:'Passport / ID',typeAddress:'Address',typeVehicle:'Vehicle',typeDevice:'Device',typeAgency:'Agency / front company',typeTravel:'Travel leg',typeOther:'Other',linked:'Connected entities',createdAt:'Created',noNotes:'No notes',noLinks:'No connections',importOk:'Investigation imported',importErr:'Could not import file. Check the JSON format.',storageFull:'Local storage is full or blocked. Export your graph.',exportName:'hugin-relationship-graph.json',phName:'e.g. example.com',phNotes:'Where does this information come from?',phRelation:'e.g. owns, hosts, uses',deleteMulti:'Delete several',deleteAll:'Delete all',delSelTitle:'Delete the selected entity',delMultiTitle:'Select several entities to delete',delAllTitle:'Delete all entities and relationships',engSvgTitle:"Built-in SVG graph",cypherTitle:"Download Cypher for Neo4j Browser",graphDbBtn:"Graph DB",graphDbTitle:"Graph database: Neo4j / Memgraph, Cypher, GraphML",analyzeIpBtn:"Analyze IPs",analyzeIpTitle:"Find and analyze IP addresses in the graph (geo/ISP)",engineAria:"Graph engine",graphAria:"Interactive relationship diagram",engineCyToast:"Graph engine: Cytoscape.js",engineSvgToast:"Graph engine: SVG",layoutLbl:"Layout",cyFallback:"Cytoscape.js could not be loaded. Switching to SVG.",deletedOne:"Entity deleted",nothingToDelete:"No entities to delete",confirmDeleteAll:"Delete ALL {n} entities and {m} relationships? This cannot be undone.",confirmAgainAll:"Confirm again: delete the entire relationship graph?",allDeleted:"All entities deleted",pickOne:"Select at least one entity",confirmDeleteMulti:"Delete {n} entit(ies) and their relationships?",deletedCount:"{n} entit(ies) deleted",selectedCount:"{n} selected",nothingToExport:"No entities to export",nothingToSend:"No entities to send",delMultiHint:"Check the entities to delete. Their relationships are removed automatically.",selectAll:"Select all",deselectAll:"Deselect all",deleteSelected:"Delete selected",cancel:"Cancel",ipTitle:"IP analysis in the graph",ipIntro:"Scans entities for IPv4/IPv6 (type “IP address” or an IP in name/notes). Public IPs are looked up via the same geo sources as the Geo tab. Results can be written into the entity notes.",ipApplyBtn:"Write to notes",ipToGeoBtn:"Send to Geo tab",close:"Close",ipPanelMissing:"IP panel missing",noIpTag:"No IP",noIpHint:"Create entities of type “IP address”, or put an IP in the name/notes.",scanning:"Scanning",ipRefs:"IP reference(s)…",privLabel:"Private",errLabel:"Error",pubLabel:"Public",privSummary:"Private/reserved — {k} (no external geo lookup).",lookupFailed:"Lookup failed: ",geoUnavailable:"Geo module (gtResolve) unavailable — local classification only: ",sourceLbl:"source",cachedLbl:"(cached)",ipDone:"IP analysis done ({n})",noPublicIps:"No public IPs",notesUpdated:"Notes updated ({n})",neoTitle:"Graph database",neoIntro:"Sync the HUGIN entity graph with Neo4j or Memgraph (HTTP/Cypher), or export standard formats for Gephi/yEd etc. Credentials are stored only in this browser.",lblEngine:"Engine",lblUser:"User",lblPass:"Password",lblDb:"Database (Neo4j 4+ / Memgraph: typically neo4j or memgraph)",clearLbl:"Clear existing :HuginEntity before push",stTesting:"Testing connection…",stConnOk:"Connection OK",stErr:"Error: ",nodesLbl:"nodes",relLbl:"relationships",stLastSync:"Last sync: ",stPushing:"Pushing ",stClearing:"Clearing old :HuginEntity …",stPushDone:"Push complete: ",stPushed:"Graph pushed to graph DB",stPushFail:"Push failed: ",stPulling:"Fetching HuginEntity nodes from Neo4j…",stNoNodes:"No :HuginEntity nodes found",stPullOk:"Pull OK: ",stPulled:"Graph pulled from graph DB",stPullFail:"Pull failed: ",legendIp:"IP",legendEmail:"Email"} };
  const state={nodes:[],edges:[],selected:null};
  const $=id=>document.getElementById(id);
  const lang=()=>{const el=$('languageSelect');const v=el?String(el.value||'en').slice(0,2):'en';return I18N[v]?v:'en'};
  const tr=k=>(I18N.en&&I18N.en[k])||k;
  function load(){try{const d=JSON.parse(localStorage.getItem(STORE)||'{}');if(Array.isArray(d.nodes)&&Array.isArray(d.edges)){state.nodes=d.nodes.filter(n=>n&&n.id&&n.name);state.edges=d.edges.filter(e=>e&&state.nodes.some(n=>n.id===e.from)&&state.nodes.some(n=>n.id===e.to));}}catch(e){state.nodes=[];state.edges=[];}erUndo=[];erRedo=[];erCommitted=erSnap();}
  /* v9.705: undo/redo and named snapshots */
  var erUndo=[], erRedo=[], erCommitted='';
  function erSnap(){return JSON.stringify({nodes:state.nodes,edges:state.edges});}
  function erApplySnap(t){try{var d=JSON.parse(t);state.nodes=Array.isArray(d.nodes)?d.nodes:[];state.edges=Array.isArray(d.edges)?d.edges:[];if(!state.nodes.some(function(n){return n.id===state.selected;}))state.selected=null;}catch(e){}}
  function erWrite(){try{localStorage.setItem(STORE,JSON.stringify({version:1,nodes:state.nodes,edges:state.edges,updatedAt:new Date().toISOString()}));return true;}catch(e){if(window.odToast)odToast(tr('storageFull'),'warn');return false;}}
  function save(){var now=erSnap();if(erCommitted&&now!==erCommitted){erUndo.push(erCommitted);if(erUndo.length>20)erUndo.shift();erRedo=[];}erWrite();erCommitted=now;}
  var esc = window.odEsc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  function typeName(t){return tr(({person:'typePerson',domain:'typeDomain',ip:'typeIp',email:'typeEmail',org:'typeOrg',phone:'typePhone',wallet:'typeWallet',iban:'typeIban',passport:'typePassport',address:'typeAddress',vehicle:'typeVehicle',device:'typeDevice',agency:'typeAgency',travel:'typeTravel',other:'typeOther'})[t]||'typeOther');}
  function updateSelects(){['er-from','er-to'].forEach(id=>{const el=$(id);if(!el)return;const old=el.value;el.innerHTML='';state.nodes.forEach(n=>{const o=document.createElement('option');o.value=n.id;o.textContent=n.name;el.appendChild(o);});if(state.nodes.some(n=>n.id===old))el.value=old;});const disabled=state.nodes.length<2;const form=$('er-edge-form');if(form)form.querySelector('button').disabled=disabled;}
  function details(){const box=$('er-details'),del=$('er-delete-node');if(!box)return;const n=state.nodes.find(x=>x.id===state.selected);if(!n){box.innerHTML='<p class="muted">'+esc(tr('selectHint'))+'</p>';if(del)del.disabled=true;return;}if(del)del.disabled=false;const links=state.edges.filter(e=>e.from===n.id||e.to===n.id).map(e=>{const other=state.nodes.find(x=>x.id===(e.from===n.id?e.to:e.from));return other?{other,label:e.label}:null;}).filter(Boolean);const typeOpts=['person','domain','ip','email','org','phone','wallet','iban','passport','address','vehicle','device','agency','travel','other'];const typeSel='<select id="er-detail-type" style="width:100%;margin-top:4px;border-color:'+erTypeColor(n.type)+';box-shadow:0 0 0 1px '+erTypeColor(n.type)+'">'+typeOpts.map(function(t){return '<option value="'+t+'"'+(t===n.type?' selected':'')+'>'+esc(typeName(t))+'</option>'}).join('')+'</select>';box.innerHTML='<div class="er-detail-row"><small>'+esc(tr('entityType'))+'</small>'+typeSel+'</div><div class="er-detail-row"><small>'+esc(tr('entityName'))+'</small><strong>'+esc(n.name)+'</strong></div><div class="er-detail-row"><small>'+esc(tr('notes'))+'</small><p>'+esc(n.notes||tr('noNotes'))+'</p></div><div class="er-detail-row"><small>'+esc(tr('createdAt'))+'</small><p>'+esc(new Date(n.createdAt||Date.now()).toLocaleString())+'</p></div><div class="er-detail-row"><small>'+esc(tr('linked'))+'</small><div class="er-linked">'+(links.length?links.map(x=>'<button type="button" data-er-jump="'+esc(x.other.id)+'">↔ '+esc(x.label)+' · '+esc(x.other.name)+'</button>').join(''):'<p>'+esc(tr('noLinks'))+'</p>')+'</div></div>';
    box.querySelectorAll('[data-er-jump]').forEach(b=>b.addEventListener('click',()=>{state.selected=b.getAttribute('data-er-jump');render();}));var ts=box.querySelector('#er-detail-type');if(ts)ts.addEventListener('change',function(){var node=state.nodes.find(function(x){return x.id===state.selected});if(!node)return;node.type=ts.value;save();render();if(window.odToast)odToast(typeName(node.type),'success');});}
  function renderSvg(){const graph=$('er-graph');if(!graph)return;const _hl=erHighlight,_hasHL=Object.keys(_hl.nodes).length>0;const filter=String($('er-search')?.value||'').trim().toLowerCase();const tf=String($('er-type-filter')?.value||'');const yr=String($('er-year-filter')?.value||'');const nodes=state.nodes.filter(n=>(!yr||String(n.createdAt||'').slice(0,4)===yr)&&(!window.__odGraphCutoff||(Date.parse(n.createdAt||n.addedAt||0)||0)<=window.__odGraphCutoff)&&(!tf||n.type===tf)&&(!filter||(n.name+' '+n.type+' '+(n.notes||'')).toLowerCase().includes(filter)));$('er-node-count').textContent=state.nodes.length;$('er-edge-count').textContent=state.edges.length;updateSelects();details();if(!nodes.length){graph.innerHTML='<div class="er-empty"><div class="er-empty-icon">◎</div><strong>'+esc(state.nodes.length?tr('emptyGraph'):tr('emptyTitle'))+'</strong><span>'+esc(state.nodes.length?'':tr('emptyText'))+'</span></div>';return;}
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 900 560');svg.setAttribute('role','img');svg.setAttribute('aria-label',tr('graphTitle'));const cx=450,cy=270,rx=Math.min(330,130+nodes.length*15),ry=Math.min(205,95+nodes.length*9),pos={};nodes.forEach((n,i)=>{const a=-Math.PI/2+(2*Math.PI*i/nodes.length);pos[n.id]={x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry};});
    state.edges.filter(e=>pos[e.from]&&pos[e.to]).forEach(e=>{const a=pos[e.from],b=pos[e.to],line=document.createElementNS(ns,'line');line.setAttribute('x1',a.x);line.setAttribute('y1',a.y);line.setAttribute('x2',b.x);line.setAttribute('y2',b.y);line.setAttribute('class','er-edge-line'+(_hl.edges[erEdgeKey(e)]?' er-edge-hi':(_hasHL?' er-edge-dim':'')));svg.appendChild(line);const tx=document.createElementNS(ns,'text');tx.setAttribute('x',(a.x+b.x)/2);tx.setAttribute('y',(a.y+b.y)/2-7);tx.setAttribute('class','er-edge-label');tx.setAttribute('text-anchor','middle');tx.textContent=e.label;svg.appendChild(tx);});
    nodes.forEach(n=>{const p=pos[n.id],g=document.createElementNS(ns,'g');g.setAttribute('data-er-id',n.id);g.setAttribute('class','er-node'+(state.selected===n.id?' selected':'')+(_hl.nodes[n.id]?' er-hi':(_hasHL?' er-dim':'')));g.setAttribute('transform','translate('+p.x+' '+p.y+')');g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',n.name+' '+typeName(n.type));const c=document.createElementNS(ns,'circle');c.setAttribute('r','25');var _tc=ER_TYPE_COLOR;c.setAttribute('class','er-type-'+(n.type||'other'));c.setAttribute('fill',_tc[n.type]||_tc.other);g.appendChild(c);const t=document.createElementNS(ns,'text');t.setAttribute('y','43');t.textContent=n.name.length>25?n.name.slice(0,23)+'…':n.name;g.appendChild(t);const sub=document.createElementNS(ns,'text');sub.setAttribute('y','-34');sub.setAttribute('class','er-node-type');sub.textContent=typeName(n.type);g.appendChild(sub);g.addEventListener('click',()=>{state.selected=n.id;render();});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();state.selected=n.id;render();}});svg.appendChild(g);});graph.innerHTML='';graph.appendChild(svg);}

  /* ===== v9.231 dual engine: SVG + Cytoscape (v9.262: fcose + degree + animations) ===== */
  var erEngine=(function(){try{return localStorage.getItem('hugin_er_engine')||'svg'}catch(e){return'svg'}})();
  var erLayoutName=(function(){try{return localStorage.getItem('hugin_er_layout')||'auto'}catch(e){return'auto'}})();
  var cyInst=null;
  function erSyncEngineButtons(){var s=$('er-eng-svg'),c=$('er-eng-cy');if(s)s.classList.toggle('er-eng-active',erEngine==='svg');if(c)c.classList.toggle('er-eng-active',erEngine==='cy')}
  function destroyCy(){try{if(cyInst)cyInst.destroy()}catch(e){}cyInst=null;var g=$('er-graph');if(g)g.classList.remove('er-cy-on')}
  var ER_TYPE_COLOR={person:'#a78bfa',domain:'#22d3ee',ip:'#4ade80',email:'#fbbf24',org:'#f472b6',phone:'#fb7185',wallet:'#f59e0b',iban:'#2dd4bf',passport:'#c084fc',address:'#a3e635',vehicle:'#38bdf8',device:'#e879f9',agency:'#f97316',travel:'#34d399',other:'#94a3b8'};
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
      {selector:'edge.hi', style:{'line-color':'#22d3ee','target-arrow-color':'#22d3ee','width':3}},
      {selector:'.er-cy-dim', style:{'opacity':0.18}},
      {selector:'.er-cy-hi', style:{'opacity':1,'z-index':998}},
      {selector:'node.er-cy-hi', style:{'border-color':'#fbbf24','border-width':7}},
      {selector:'edge.er-cy-hi', style:{'line-color':'#22d3ee','target-arrow-color':'#22d3ee','width':3}}
    ];
  }
  function erApplyCyHighlight(){ if(!cyInst)return; cyInst.elements().removeClass('er-cy-dim er-cy-hi'); if(!Object.keys(erHighlight.nodes).length)return; cyInst.elements().addClass('er-cy-dim'); Object.keys(erHighlight.nodes).forEach(function(id){ var n=cyInst.getElementById(id); if(n&&!n.empty())n.removeClass('er-cy-dim').addClass('er-cy-hi'); }); cyInst.edges().forEach(function(e){ var d=e.data(); if(erHighlight.edges[(d.source||'')+'|'+(d.target||'')+'|'+(d.label||'')]){ e.removeClass('er-cy-dim').addClass('er-cy-hi'); } }); }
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
    var tf=String(($('er-type-filter')||{}).value||'');
    var yr=String(($('er-year-filter')||{}).value||'');
    var nodes=state.nodes.filter(function(n){return (!yr||String(n.createdAt||'').slice(0,4)===yr)&&(!window.__odGraphCutoff||(Date.parse(n.createdAt||n.addedAt||0)||0)<=window.__odGraphCutoff)&&(!tf||n.type===tf)&&(!filter||(n.name+' '+n.type+' '+(n.notes||'')).toLowerCase().indexOf(filter)!==-1)});
    var idSet={};nodes.forEach(function(n){idSet[n.id]=1});
    var edges=state.edges.filter(function(e){return idSet[e.from]&&idSet[e.to]});
    $('er-node-count').textContent=state.nodes.length;$('er-edge-count').textContent=state.edges.length;updateSelects();details();
    if(typeof cytoscape==='undefined'){destroyCy();graph.innerHTML='<div class="cy-fallback">Cytoscape.js could not be loaded. Switching to SVG.</div>';erEngine='svg';try{localStorage.setItem('hugin_er_engine','svg')}catch(e){}erSyncEngineButtons();setTimeout(function(){renderSvg()},300);return}
    if(!nodes.length){destroyCy();graph.innerHTML='<div class="er-empty"><div class="er-empty-icon">◎</div><strong>'+esc(state.nodes.length?tr('emptyGraph'):tr('emptyTitle'))+'</strong><span>'+esc(state.nodes.length?'':tr('emptyText'))+'</span></div>';return}
    var elements=nodes.map(function(n){var tp=n.type||'other';return{data:{id:n.id,label:n.name,type:tp,color:erTypeColor(tp),notes:n.notes||'',degree:0}}}).concat(edges.map(function(e){return{data:{id:e.id,source:e.from,target:e.to,label:e.label||''}}}));
    graph.classList.add('er-cy-on');
    // Always rebuild the Cytoscape instance so type colours cannot get stuck from old bypass/styles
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
      erApplyCyHighlight();
    }).run();
    cyInst.on('tap','node',function(evt){state.selected=evt.target.id();details();highlightCy(state.selected);erApplyCyHighlight();});
    cyInst.on('tap',function(evt){if(evt.target===cyInst){state.selected=null;details();highlightCy(null);erApplyCyHighlight();}});
    cyInst.on('cxttap','node',function(evt){try{var r=graph.getBoundingClientRect(),p=evt.renderedPosition?evt.renderedPosition():{x:0,y:0};if(window.huginGraphPivotOpen)window.huginGraphPivotOpen(evt.target.id(),r.left+p.x,r.top+p.y)}catch(e){}});
    cyInst.on('cxttap',function(evt){if(evt.target===cyInst&&window.huginGraphPivotClose)window.huginGraphPivotClose()});
    cyInst.on('dbltap','node',function(evt){
      try{
        cyInst.animate({fit:{eles:evt.target.closedNeighborhood(),padding:56},duration:360,easing:'ease-out'});
      }catch(e){}
    });
    // Safety net: recolour after a short delay (after layout/animation)
    setTimeout(function(){ if(cyInst){ erApplyDegrees(cyInst); highlightCy(state.selected||null); erApplyCyHighlight();} }, 500);
  }
  function render(){erSyncEngineButtons();if(erEngine==='cy'){try{renderCy()}catch(e){console.warn(e);erEngine='svg';try{localStorage.setItem('hugin_er_engine','svg')}catch(e2){}destroyCy();renderSvg()}}else{destroyCy();renderSvg()}}
  window.huginERSetEngine=function(mode){erEngine=mode==='cy'?'cy':'svg';try{localStorage.setItem('hugin_er_engine',erEngine)}catch(e){}destroyCy();render();if(window.odToast)odToast(erEngine==='cy'?'Graph engine: Cytoscape.js':'Graph engine: SVG','success')};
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
  window.huginERSelect=function(id){if(!state.nodes.some(function(x){return x.id===id}))return false;state.selected=id;details();if(erEngine==='cy'){highlightCy(id);if(window.huginERApplyCyHighlight)window.huginERApplyCyHighlight();}else{try{renderSvg();}catch(e){}}return true;};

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
    if(!overlay||!box){if(window.odToast)odToast(odCaseI18N('er-ip-panel-missing', 'IP panel missing'),'error');return}
    erIPLastResults=[];
    if(applyBtn)applyBtn.disabled=true;
    if(!items.length){
      box.innerHTML='<div class="er-ip-row"><span class="tag warn">No IP</span><div class="meta">Create entities of type “IP address”, or put an IP in the name/notes.</div></div>';
      overlay.classList.add('er-ip-open');
      return;
    }
    box.innerHTML='<div class="er-ip-row"><span class="tag ok">Scanning</span> '+items.length+' IP reference(s)…</div>';
    overlay.classList.add('er-ip-open');
    var html=[];
    for(var i=0;i<items.length;i++){
      var it=items[i];
      var row={nodeId:it.nodeId,nodeName:it.nodeName,ip:it.ip,priv:it.priv,geo:null,error:null};
      if(it.priv.priv){
        row.summary='Private/reserved — '+it.priv.kind+' (no external geo lookup).';
      } else if(typeof gtResolve==='function'){
        try{
          var data=await gtResolve(it.ip);
          row.geo=data;
          var loc=[data.city,data.region,data.country].filter(Boolean).join(', ');
          var isp=(data.connection&& (data.connection.isp||data.connection.org))||data.org||data.isp||'';
          row.summary=(data.ip||it.ip)+(loc?' · '+loc:'')+(isp?' · '+isp:'')+(data.latitude!=null?' · '+data.latitude+', '+data.longitude:'')+(data.source?' · source: '+data.source:'')+(data.cached?' (cache)':'');
        }catch(e){
          row.error=e.message||String(e);
          row.summary='Lookup failed: '+row.error;
        }
      } else {
        row.summary='Geo module (gtResolve) unavailable — local classification only: '+it.priv.kind;
      }
      erIPLastResults.push(row);
      var tag=it.priv.priv?'priv':(row.error?'err':'ok');
      var tagTxt=it.priv.priv?'Private':(row.error?'Error':'Public');
      html.push(
        '<div class="er-ip-row">'
        +'<div><span class="tag '+tag+'">'+tagTxt+'</span> <strong>'+esc(it.ip)+'</strong>'
        +' <span style="color:#94a3b8;font-size:12px">← '+esc(it.nodeName)+' ('+esc(typeName(it.nodeType))+')</span></div>'
        +'<div class="meta">'+esc(row.summary||'')+'</div></div>'
      );
      box.innerHTML=html.join('')||'';
    }
    if(applyBtn)applyBtn.disabled=!erIPLastResults.some(function(r){return r.geo||r.priv.priv});
    if(window.odToast)odToast(odCaseI18N('er-ip-done', 'IP analysis complete (')+items.length+')','success');
  };
  window.huginERIPApplyNotes=function(){
    if(!erIPLastResults.length)return;
    var nMap={};
    state.nodes.forEach(function(n){nMap[n.id]=n});
    var updated=0;
    erIPLastResults.forEach(function(r){
      var n=nMap[r.nodeId]; if(!n)return;
      var line='[IP analysis] '+r.ip+' — '+(r.summary||'');
      var notes=String(n.notes||'');
      if(notes.indexOf('[IP analysis] '+r.ip)!==-1){
        // replace existing analysis line for this IP
        notes=notes.replace(new RegExp('(?:^|\\n)\\[IP-analyse\\] '+r.ip.replace(/\./g,'\\.')+'[^\\n]*', 'g'),'').trim();
      }
      n.notes=(notes?notes+'\n':'')+line;
      // promote type to ip if pure IP name
      if(erIsIP(n.name)) n.type='ip';
      updated++;
    });
    save(); render();
    if(window.odToast)odToast('Notes updated ('+updated+')','success');
  };
  window.huginERIPToGeo=function(){
    var ips=[];
    var seen={};
    erIPLastResults.forEach(function(r){if(r.ip&&!r.priv.priv&&!seen[r.ip]){seen[r.ip]=1;ips.push(r.ip)}});
    if(!ips.length){
      // fallback collect
      erCollectGraphIPs().forEach(function(it){if(!it.priv.priv&&!seen[it.ip]){seen[it.ip]=1;ips.push(it.ip)}});
    }
    if(!ips.length){if(window.odToast)odToast(odCaseI18N('er-ip-none', 'No public IPs'),'warn');return}
    var batch=document.getElementById('gt-batch');
    var input=document.getElementById('gt-input');
    if(batch) batch.value=ips.join('\n');
    if(input) input.value=ips[0];
    var btn=document.querySelector('[onclick*="geo-tab"]');
    if(typeof odSwitchTab==='function'&&btn) odSwitchTab('geo-tab',btn);
    setTimeout(function(){if(typeof gtBatch==='function'&&ips.length>1)gtBatch(); else if(typeof gtLookup==='function')gtLookup();},200);
    erIPClose();
  };
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){erIPClose();if(window.huginEREnrichClose)window.huginEREnrichClose();if(window.huginERDeleteMultiClose)huginERDeleteMultiClose();}});

  /* v9.699: batch enrichment of graph entities */
  var E_SEL={},E_ROWS={},E_ORDER=[],E_SEQ=0,E_BUSY=false,E_DONE=false,E_RET=null;
  var E_LBL={ip:'IP',domain:'Domain',email:'Email',org:'Organisation',person:'Person',other:'Other'},E_HINT={ip:'geo + InternetDB',domain:'RDAP + DNS',email:'MX + SPF/DMARC',org:'GLEIF LEI',person:'local only',other:'local only'},E_ST={working:'Working…',ok:'Enriched',partial:'Partial',error:'Failed',local:'Local',none:'No data'};
  function eOv(){return $('er-enrich-overlay')}
  function eDom(v){var s=String(v==null?'':v).trim().toLowerCase();if(!s)return '';s=s.replace(/^[a-z][a-z0-9+.-]*:\/\//,'').replace(/^www\./,'').split(/[\/?#]/)[0].split(':')[0].replace(/\.$/,'');return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(s)?s:'';}
  function eResDom(d){d=String(d==null?'':d).toLowerCase().replace(/\.$/,'');return /(^|\.)(example|test|invalid|localhost)$/.test(d);}
  function eIpCls(ip){var p=erIPPrivateInfo(ip);if(!p.priv&&erIsIPv4(ip)){var o=ip.split('.').map(Number);if(o[0]===192&&o[1]===0&&o[2]===2)p={priv:1,kind:'Documentation TEST-NET-1'};else if(o[0]===198&&o[1]===51&&o[2]===100)p={priv:1,kind:'Documentation TEST-NET-2'};else if(o[0]===203&&o[1]===0&&o[2]===113)p={priv:1,kind:'Documentation TEST-NET-3'};else if(o[0]===100&&o[1]>=64&&o[1]<=127)p={priv:1,kind:'Carrier-grade NAT'};}if(!p.priv&&erIsIPv6(ip)&&/^2001:db8:/i.test(ip))p={priv:1,kind:'Documentation 2001:db8::/32'};return p;}
  function eKind(n){var v=String(n&&n.name||'').trim(),t=String(n&&n.type||'other').toLowerCase();if(erIsIP(v))return 'ip';if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return 'email';if(eDom(v))return 'domain';return ['ip','domain','email','org','person','phone','wallet','iban','passport','address','vehicle','device','agency','travel'].indexOf(t)>=0?t:'other';}
  function eHint(n){var k=eKind(n),v=String(n.name||'').trim(),h=E_HINT[k]||'local only';if(k==='ip'&&erIsIP(v)&&eIpCls(v).priv)h='reserved · local';else if((k==='domain'||k==='email')&&eResDom(k==='email'?v.split('@').pop():v))h='reserved · local';return h;}
  function eDot(k){return ['ip','domain','email','person','org'].indexOf(k)>=0?k:'other';}
  function eFetch(u,o){var f=typeof window.odFetch==='function'?window.odFetch:fetch;return f(u,Object.assign({cache:'no-store',timeout:12000},o||{}));}
  async function eJson(u,o){var r=await eFetch(u,o);if(!r)throw Error('No response');if(r.status===404)return {__none:1};if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
  async function eDoh(name,type){var us=['https://dns.google/resolve?name='+encodeURIComponent(name)+'&type='+encodeURIComponent(type),'https://cloudflare-dns.com/dns-query?name='+encodeURIComponent(name)+'&type='+encodeURIComponent(type)],last;for(var i=0;i<2;i++){try{var r=await eFetch(us[i],{headers:{Accept:'application/dns-json'}});if(!r||!r.ok){last=Error('HTTP '+(r&&r.status));continue;}return await r.json()||{};}catch(e){last=e;}}throw last||Error('DNS lookup failed');}
  function eVals(j,type){var o=[];((j&&j.Answer)||[]).forEach(function(a){if(!a||a.type!==type)return;var v=String(a.data==null?'':a.data).trim();if(type===16)v=v.replace(/^"/,'').replace(/"$/,'').replace(/"\s+"/g,'').replace(/\s+/g,' ');if(type===15)v=v.replace(/\.$/,'');if(v&&o.indexOf(v)<0)o.push(v);});return o;}
  function eRNames(es,role){var o=[];(function w(l){(l||[]).forEach(function(e){if(!e)return;if(!role||(e.roles||[]).indexOf(role)>=0){var vc=e.vcardArray&&e.vcardArray[1];if(Array.isArray(vc))vc.forEach(function(x){if(x&&x[0]==='fn'&&x[3]){var v=String(x[3]).trim();if(v&&o.indexOf(v)<0)o.push(v);}});}if(e.entities)w(e.entities);});})(es);return o.slice(0,2);}
  function eRDate(d,a){var e=(d&&d.events||[]).filter(function(x){return x&&x.eventAction===a;})[0];return e&&e.eventDate?String(e.eventDate).slice(0,10):'';}
  function eLocal(n,r){var v=String(n.name||'').trim();r.status='local';if(r.kind==='person')r.lines.push('Person name — no key-free lookup; use the Graph pivot for search engines and username checks');else if(/^CVE-\d{4}-\d{4,7}$/i.test(v))r.lines.push('CVE identifier — use the CVE lookup or OSV tools');else if(/^[a-f0-9]{32}$/i.test(v))r.lines.push('MD5 hash — no key-free lookup');else if(/^[a-f0-9]{40}$/i.test(v))r.lines.push('SHA-1 hash — no key-free lookup');else if(/^[a-f0-9]{64}$/i.test(v))r.lines.push('SHA-256 hash — no key-free lookup');else r.lines.push('Local only — no key-free lookup for this entity type');}
  async function eIP(n,r){
    var ip=String(n.name||'').trim();
    if(!erIsIP(ip)){r.status='error';r.errors.push('Invalid IP address');return;}
    var c=eIpCls(ip);
    if(c.priv){r.status='local';r.lines.push('Reserved/private: '+c.kind+' — no external lookup');return;}
    if(navigator.onLine===false){r.status='local';r.lines.push('Offline — public IP lookups skipped');return;}
    var rs=await Promise.all([
      eJson('https://ipwho.is/'+encodeURIComponent(ip)).catch(function(e){return {__err:e.message||String(e)};}),
      eJson('https://internetdb.shodan.io/'+encodeURIComponent(ip)).catch(function(e){return {__err:e.message||String(e)};})
    ]),g=rs[0]||{},d=rs[1]||{};
    if(g.__err)r.errors.push('Geo lookup failed ('+g.__err+')');else if(g.__none)r.errors.push('Geo lookup returned no data');else if(g.success===false){if(g.message)r.errors.push('Geo: '+g.message);}else if(g.city||g.country||g.connection||g.latitude!=null){var loc=[g.city,g.region,g.country].filter(Boolean).join(', '),cn=g.connection||{},as=cn.asn?'AS'+String(cn.asn).replace(/^AS/i,''):'',isp=cn.isp||cn.org||'',p=[];if(loc)p.push(loc+(g.country_code?' ('+g.country_code+')':''));if(as||isp)p.push([as,isp].filter(Boolean).join(' · '));if(p.length)r.lines.push('Geo/ISP: '+p.join(' · '));}
    if(d.__err)r.errors.push('InternetDB failed ('+d.__err+')');else if(!d.__none){var q=[];function ls(k,arr,limit){if(Array.isArray(arr)&&arr.length)q.push(k+' '+arr.slice(0,limit).join(', ')+(arr.length>limit?' (+'+(arr.length-limit)+')':''));}ls('ports',d.ports,12);ls('hostnames',d.hostnames,3);ls('tags',d.tags,4);ls('CPEs',d.cpes,2);ls('vulns',d.vulns,4);if(q.length)r.lines.push('InternetDB: '+q.join(' · '));}
    if(r.lines.length)r.status=r.errors.length?'partial':'ok';else if(r.errors.length)r.status='error';else{r.status='none';r.lines.push('No public geo/InternetDB data found');}
  }
  function eDnsLines(r,a,mx,txt){
    if(a.__err)r.errors.push('DNS A failed ('+a.__err+')');else{var ips=eVals(a,1);if(ips.length)r.lines.push('DNS A: '+ips.slice(0,4).join(', ')+(ips.length>4?' (+'+(ips.length-4)+')':''));}
    if(mx.__err)r.errors.push('DNS MX failed ('+mx.__err+')');else{var mv=eVals(mx,15);if(mv.length)r.lines.push('MX: '+mv.slice(0,4).join(', ')+(mv.length>4?' (+'+(mv.length-4)+')':''));}
    if(txt.__err)r.errors.push('DNS TXT failed ('+txt.__err+')');else{var sp=eVals(txt,16).filter(function(x){return /^v=spf1/i.test(x);})[0];if(sp)r.lines.push('SPF: '+sp.slice(0,160));}
  }
  async function eDomain(n,r){
    var dom=eDom(n.name);if(!dom){r.status='error';r.errors.push('Invalid domain name');return;}r.domain=dom;
    if(eResDom(dom)){r.status='local';r.lines.push('Reserved/fictional domain ('+dom+') — no external lookup');return;}
    if(navigator.onLine===false){r.status='local';r.lines.push('Offline — RDAP/DNS lookups skipped');return;}
    var o=await Promise.all([
      eJson('https://rdap.org/domain/'+encodeURIComponent(dom)).catch(function(e){return {__err:e.message||String(e)};}),
      eDoh(dom,'A').catch(function(e){return {__err:e.message||String(e)};}),
      eDoh(dom,'MX').catch(function(e){return {__err:e.message||String(e)};}),
      eDoh(dom,'TXT').catch(function(e){return {__err:e.message||String(e)};})
    ]),rd=o[0]||{};
    eDnsLines(r,o[1]||{},o[2]||{},o[3]||{});
    if(rd.__err)r.errors.push('RDAP failed ('+rd.__err+')');else if(!rd.__none){
      var p=[],reg=eRNames(rd.entities,'registrar');if(reg.length)p.push('registrar '+reg.join('/'));
      var st=(rd.status||[]).slice(0,3).join(', ');if(st)p.push(st);
      var cr=eRDate(rd,'registration');if(cr)p.push('created '+cr);
      var ex=eRDate(rd,'expiration');if(ex)p.push('expires '+ex);
      var up=eRDate(rd,'last changed');if(up)p.push('updated '+up);
      if(p.length)r.lines.push('RDAP: '+p.join(' · '));
      var ns=(rd.nameservers||[]).map(function(x){return String(x&&x.ldhName||'').toLowerCase().replace(/\.$/,'');}).filter(Boolean);
      if(ns.length)r.lines.push('Nameservers: '+ns.slice(0,4).join(', ')+(ns.length>4?' (+'+(ns.length-4)+')':''));
    }
    if(r.lines.length)r.status=r.errors.length?'partial':'ok';else if(r.errors.length)r.status='error';else{r.status='none';r.lines.push('No DNS/RDAP records found for '+dom);}
  }
  async function eEmail(n,r){
    var em=String(n.name||'').trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){r.status='error';r.errors.push('Invalid email address');return;}
    var lp=em.split('@')[0].toLowerCase(),dom=em.split('@').pop().toLowerCase();r.domain=dom;
    if(/^(admin|info|ops|support|security|sales|contact|hello|abuse|postmaster|webmaster|noreply|no-reply)$/.test(lp))r.lines.push('Mailbox: role-style address ('+lp+')');
    if(eResDom(dom)){r.status='local';r.lines.push('Reserved/fictional domain ('+dom+') — no external lookup');return;}
    if(navigator.onLine===false){r.status='local';r.lines.push('Offline — MX/SPF/DMARC lookups skipped');return;}
    var o=await Promise.all([
      eDoh(dom,'MX').catch(function(e){return {__err:e.message||String(e)};}),
      eDoh(dom,'TXT').catch(function(e){return {__err:e.message||String(e)};}),
      eDoh('_dmarc.'+dom,'TXT').catch(function(e){return {__err:e.message||String(e)};})
    ]);
    if(o[0].__err)r.errors.push('MX lookup failed ('+o[0].__err+')');else{var mv=eVals(o[0],15);if(mv.length)r.lines.push('MX: '+mv.slice(0,4).join(', ')+(mv.length>4?' (+'+(mv.length-4)+')':''));}
    if(o[1].__err)r.errors.push('SPF/TXT lookup failed ('+o[1].__err+')');else{var sp=eVals(o[1],16).filter(function(x){return /^v=spf1/i.test(x);})[0];if(sp)r.lines.push('SPF: '+sp.slice(0,160));}
    if(o[2].__err)r.errors.push('DMARC lookup failed ('+o[2].__err+')');else{var dm=eVals(o[2],16).filter(function(x){return /^v=DMARC1/i.test(x);})[0];if(dm)r.lines.push('DMARC: '+dm.slice(0,160));}
    var ml=r.lines.filter(function(x){return x.indexOf('Mailbox:')!==0;});
    if(ml.length)r.status=r.errors.length?'partial':'ok';else if(r.errors.length)r.status='error';else{r.status='none';r.lines.push('No MX/SPF/DMARC records found for '+dom);}
  }
  async function eOrg(n,r){
    var name=String(n.name||'').trim();if(!name){r.status='error';r.errors.push('Empty organisation name');return;}
    if(navigator.onLine===false){r.status='local';r.lines.push('Offline — GLEIF lookup skipped');return;}
    var lei=/^[0-9A-Z]{20}$/i.test(name)&&/[0-9]/.test(name);
    var url=lei?'https://api.gleif.org/api/v1/lei-records/'+encodeURIComponent(name.toUpperCase()):'https://api.gleif.org/api/v1/lei-records?filter%5Bentity.legalName%5D='+encodeURIComponent(name)+'&page%5Bsize%5D=3',d;
    try{d=await eJson(url);}catch(e){r.status='error';r.errors.push('GLEIF lookup failed ('+(e.message||String(e))+')');return;}
    if(!d||d.__none){r.status='none';r.lines.push('No GLEIF LEI record found');return;}
    var list=Array.isArray(d.data)?d.data:(d.data?[d.data]:[]);
    if(!list.length){r.status='none';r.lines.push('No GLEIF LEI match found for "'+name+'"');return;}
    var a=list[0].attributes||{},ent=a.entity||{},adr=ent.legalAddress||{},reg=a.registration||{},legal=ent.legalName&&(ent.legalName.name||ent.legalName)||'',lid=a.lei||list[0].id||'',p=[];
    if(lid)p.push('LEI '+lid);if(legal)p.push(legal);if(p.length)r.lines.push(p.join(' · '));
    var meta=[];if(ent.jurisdiction)meta.push('jurisdiction '+ent.jurisdiction);if(adr.country)meta.push('country '+adr.country);var stat=ent.status||reg.status;if(stat)meta.push('status '+stat);if(meta.length)r.lines.push('Registry: '+meta.join(' · '));
    if(list.length>1)r.lines.push('Matches: '+list.length+' (showing first)');
    if(r.lines.length)r.status='ok';else{r.status='none';r.lines.push('GLEIF record has no displayable details');}
  }
  async function eNode(n){
    var r={nodeId:n.id,name:n.name,type:n.type||'other',kind:eKind(n),status:'working',lines:[],errors:[],at:new Date().toISOString()};
    try{if(r.kind==='ip')await eIP(n,r);else if(r.kind==='domain')await eDomain(n,r);else if(r.kind==='email')await eEmail(n,r);else if(r.kind==='org')await eOrg(n,r);else eLocal(n,r);}catch(e){r.status='error';r.errors.push('Lookup failed: '+(e.message||String(e)));}
    return r;
  }
  function eStat(m){var el=$('er-enrich-status');if(el)el.textContent=m||'';}
  function eCount(){
    var t=state.nodes.length,s=state.nodes.filter(function(n){return E_SEL[n.id]!==false;}).length;
    var c=$('er-enrich-count');if(c)c.textContent=t?(s+' of '+t+' selected'):'No entities';
    var run=$('er-enrich-run');if(run)run.disabled=!s||E_BUSY;
    var sum=$('er-enrich-summary');if(sum)sum.textContent='Local classification plus key-free lookups: IP geo + Shodan InternetDB, domain RDAP + DoH DNS, email MX/SPF/DMARC, org GLEIF LEI. Results stay in this browser until you apply them.';
  }
  function eList(){
    var list=$('er-enrich-list');if(!list)return;
    if(!state.nodes.length){list.innerHTML='<div class="er-enrich-empty">No entities in the graph yet. Create entities in the right-hand panel first.</div>';eCount();return;}
    var h='';state.nodes.forEach(function(n){var k=eKind(n),on=E_SEL[n.id]!==false;h+='<label class="er-enrich-item"><input type="checkbox" data-er-enrich-node="'+esc(n.id)+'"'+(on?' checked':'')+'><i class="er-dot '+esc(eDot(k))+'"></i><span class="er-enrich-name">'+esc(n.name)+'</span><span class="er-enrich-kind">'+esc(E_LBL[k]||k)+'</span><span class="er-enrich-hint">'+esc(eHint(n))+'</span></label>';});
    list.innerHTML=h;eCount();
  }
  function eView(show){
    [['er-enrich-select',!show],['er-enrich-results',show],['er-enrich-back',show],['er-enrich-run',!show],['er-enrich-apply',show],['er-enrich-case',show],['er-enrich-copy',show],['er-enrich-summary',!show]].forEach(function(p){var el=$(p[0]);if(el)el.hidden=!p[1];});
  }
  function eUpdate(n,r){
    var el=null;Array.prototype.forEach.call(document.querySelectorAll('[data-er-enrich-row]'),function(x){if(x.getAttribute('data-er-enrich-row')===n.id)el=x;});
    if(!el)return;var tag=el.querySelector('[data-er-enrich-tag]');if(tag){tag.className='er-enrich-tag '+r.status;tag.textContent=E_ST[r.status]||r.status;}
    var out=el.querySelector('[data-er-enrich-out]');if(!out)return;var h='';
    (r.lines||[]).forEach(function(l){h+='<div class="er-enrich-line">'+esc(l)+'</div>';});
    (r.errors||[]).forEach(function(l){h+='<div class="er-enrich-line err">'+esc(l)+'</div>';});
    out.innerHTML=h||'<div class="er-enrich-line muted">No details</div>';
  }
  window.huginEREnrichOpen=function(){
    var ov=eOv();if(!ov)return false;E_RET=document.activeElement||null;
    E_BUSY=false;E_DONE=false;E_ROWS={};E_ORDER=[];eView(false);
    var res=$('er-enrich-list-results');if(res)res.innerHTML='';var pr=$('er-enrich-progress');if(pr)pr.textContent='';var bar=$('er-enrich-prog-bar');if(bar)bar.style.width='0%';
    ['er-enrich-apply','er-enrich-case','er-enrich-copy'].forEach(function(id){var b=$(id);if(b)b.disabled=true;});
    eList();eStat('Choose entities, then run key-free lookups.');ov.classList.add('er-enrich-open');
    try{var run=$('er-enrich-run');if(run&&!run.disabled)run.focus();else{var f=ov.querySelector('input,button');if(f)f.focus();}}catch(e){}
    return true;
  };
  window.huginEREnrichClose=function(){
    var ov=eOv();if(!ov)return false;if(E_BUSY){E_SEQ++;E_BUSY=false;}ov.classList.remove('er-enrich-open');
    var f=E_RET;E_RET=null;if(f&&f.focus){try{f.focus();}catch(e){}}return true;
  };
  window.huginEREnrichSelectAll=function(mode){
    state.nodes.forEach(function(n){if(mode==='all')E_SEL[n.id]=true;else if(mode==='none')E_SEL[n.id]=false;else E_SEL[n.id]=['ip','domain','email','org'].indexOf(eKind(n))>=0;});
    eList();eStat('');return state.nodes.filter(function(n){return E_SEL[n.id]!==false;}).length;
  };
  window.huginEREnrichRun=async function(){
    if(E_BUSY)return null;
    var nodes=state.nodes.filter(function(n){return E_SEL[n.id]!==false;});
    if(!nodes.length){eStat('Select at least one entity.');if(window.odToast)odToast('Select at least one entity','warn');return null;}
    var seq=++E_SEQ;E_BUSY=true;E_DONE=false;E_ROWS={};E_ORDER=nodes.map(function(n){return n.id;});
    eView(true);
    var list=$('er-enrich-list-results');
    if(list)list.innerHTML=nodes.map(function(n){var k=eKind(n);return '<div class="er-enrich-row" data-er-enrich-row="'+esc(n.id)+'"><div class="er-enrich-rowh"><i class="er-dot '+esc(eDot(k))+'"></i><strong>'+esc(n.name)+'</strong><span class="er-enrich-kind">'+esc(E_LBL[k]||k)+'</span><span class="er-enrich-tag working" data-er-enrich-tag>Working…</span></div><div class="er-enrich-out" data-er-enrich-out>Queued…</div></div>';}).join('');
    var done=0;
    function prog(){var pr=$('er-enrich-progress');if(pr)pr.textContent='Enriching '+done+'/'+nodes.length+'…';var bar=$('er-enrich-prog-bar');if(bar)bar.style.width=(nodes.length?Math.round(done/nodes.length*100):0)+'%';}
    prog();eCount();eStat('Running key-free lookups…');
    var idx=0;
    async function worker(){while(idx<nodes.length){var n=nodes[idx++],r=await eNode(n);if(seq!==E_SEQ)return;E_ROWS[n.id]=r;done++;eUpdate(n,r);prog();}}
    var ws=[];for(var w=0;w<Math.min(3,nodes.length);w++)ws.push(worker());
    await Promise.all(ws);if(seq!==E_SEQ)return null;
    E_BUSY=false;E_DONE=true;var cnt={ok:0,partial:0,error:0,local:0,none:0};
    E_ORDER.forEach(function(id){var r=E_ROWS[id];if(r&&cnt[r.status]!=null)cnt[r.status]++;});
    var pr=$('er-enrich-progress');if(pr)pr.textContent='Done · '+nodes.length+' entit'+(nodes.length===1?'y':'ies')+': '+cnt.ok+' enriched'+(cnt.partial?', '+cnt.partial+' partial':'')+(cnt.local?', '+cnt.local+' local':'')+(cnt.none?', '+cnt.none+' no data':'')+(cnt.error?', '+cnt.error+' failed':'');
    var bar=$('er-enrich-prog-bar');if(bar)bar.style.width='100%';
    ['er-enrich-apply','er-enrich-case','er-enrich-copy'].forEach(function(id){var b=$(id);if(b)b.disabled=false;});
    eCount();eStat('Results ready. Apply to notes, save to case or copy the report.');
    if(window.odToast)odToast('Enrichment complete ('+nodes.length+')','success');return {count:nodes.length,counts:cnt};
  };
  window.huginEREnrichBack=function(){if(E_BUSY){E_SEQ++;E_BUSY=false;}eView(false);eList();eStat('Choose entities, then run key-free lookups.');return true;};
  window.huginEREnrichApply=function(){
    if(!E_DONE&&!Object.keys(E_ROWS).length)return {updated:0};
    var day=new Date().toISOString().slice(0,10),updated=0;
    state.nodes.forEach(function(n){
      var r=E_ROWS[n.id];if(!r)return;var text=(r.lines&&r.lines.length?r.lines:(r.errors||[])).join(' | ');if(!text)return;
      var kept=String(n.notes||'').split('\n').filter(function(l){return l.indexOf('[Enrichment')!==0;}).join('\n').trim();
      n.notes=(kept?kept+'\n':'')+('[Enrichment '+day+'] '+r.kind+': '+text).slice(0,900);
      if(r.kind==='ip'&&erIsIP(n.name))n.type='ip';else if(r.kind==='email'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(n.name))n.type='email';else if(r.kind==='domain'&&eDom(n.name)&&n.type!=='person'&&n.type!=='org')n.type='domain';
      n.enrichedAt=new Date().toISOString();updated++;
    });
    if(updated){save();render();if(window.odToast)odToast('Notes updated ('+updated+')','success');}
    eStat(updated?'Wrote enrichment to '+updated+' '+(updated===1?'entity note.':'entity notes.'):'Nothing to write.');return {updated:updated};
  };
  function eReport(){
    var L=['Enrichment report ('+new Date().toISOString().replace('T',' ').slice(0,19)+' UTC)',''];
    E_ORDER.forEach(function(id){var r=E_ROWS[id];if(!r)return;L.push(r.name+' ['+(E_LBL[r.kind]||r.kind)+'] — '+(E_ST[r.status]||r.status));(r.lines||[]).forEach(function(x){L.push('  '+x);});(r.errors||[]).forEach(function(x){L.push('  ! '+x);});L.push('');});
    return L.join('\n').trim();
  }
  function eCopy(t){try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).then(function(){return true;},function(){return false;});}catch(e){}try{var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var ok=document.execCommand('copy');ta.remove();return Promise.resolve(ok);}catch(e){return Promise.resolve(false);}}
  window.huginEREnrichCopy=async function(){var text=eReport(),ok=await eCopy(text);if(window.odToast)odToast(ok?'Enrichment report copied':'Copy failed',ok?'success':'warn');eStat(ok?'Report copied to clipboard.':'Could not copy report.');return {ok:ok,text:text};};
  window.huginEREnrichSaveCase=async function(){
    if(typeof window.huginCaseImportIndicators!=='function'){if(window.odToast)odToast('Case management unavailable','error');return {added:0,skipped:0};}
    var items=[];E_ORDER.forEach(function(id){var r=E_ROWS[id];if(!r)return;var sum=(r.lines&&r.lines.length?r.lines:(r.errors||[])).join(' · ');if(!sum)return;items.push({type:['ip','domain','email'].indexOf(r.kind)>=0?r.kind:'other',value:r.name,title:'Enrichment: '+r.name,summary:'Batch enrichment ('+r.kind+'): '+sum});});
    if(!items.length){eStat('Nothing to save to case.');return {added:0,skipped:0};}
    var res=await window.huginCaseImportIndicators(items,{source:'Batch enrichment',tag:'enrichment',title:'Enrichment inbox',description:'Imported from Batch enrichment.',caseSummary:'Graph entities enriched with key-free lookups.'});
    eStat(res.added+' added to case'+(res.skipped?' · '+res.skipped+' skipped':'')+(res.caseTitle?' ('+res.caseTitle+')':''));return res;
  };
  window.huginEREnrichState=function(){return {busy:E_BUSY,done:E_DONE,order:E_ORDER.slice(),rows:E_ORDER.map(function(id){return E_ROWS[id]||null;})};};
  window.huginEREnrichKind=function(n){return eKind(typeof n==='string'?{name:n}:n);};

  /* v9.698: bulk add indicators from Paste & Triage, deduplicated by name. */
  window.huginERAddNodes=function(items){
    if(!Array.isArray(items))return {added:0,skipped:0,total:state.nodes.length};
    var allowed={domain:1,url:1,ip:1,email:1,person:1,org:1,phone:1,wallet:1,iban:1,passport:1,address:1,vehicle:1,device:1,agency:1,travel:1,other:1};
    var mapType=function(t){t=String(t||'').toLowerCase();if(t==='url')return'domain';return allowed[t]?t:'other';};
    var have={};state.nodes.forEach(function(n){have[String(n.name||'').toLowerCase()]=1;});
    var added=0,skipped=0,now=new Date().toISOString();
    items.forEach(function(it){
      var raw=it&&(it.value!=null?it.value:it.name),name=String(raw==null?'':raw).trim();
      if(!name)return;
      var k=name.toLowerCase();
      if(have[k]){skipped++;return;}
      have[k]=1;
      state.nodes.push({id:'er_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),name:name.slice(0,300),type:mapType(it&&it.type),notes:(it&&it.notes)||'Added from Paste & Triage',createdAt:now});
      added++;
    });
    if(added){state.selected=state.nodes[state.nodes.length-1].id;save();render();updateSelects();}
    return {added:added,skipped:skipped,total:state.nodes.length};
  };
  window.huginERAddEdges=function(items){
    if(!Array.isArray(items))return {added:0,skipped:0};
    var byName={};state.nodes.forEach(function(n){byName[String(n.name||'').toLowerCase()]=n;});
    var existing={};state.edges.forEach(function(e){existing[e.from+'|'+e.to+'|'+String(e.label||'').toLowerCase()]=1;});
    var added=0,skipped=0,now=new Date().toISOString();
    items.forEach(function(it){
      if(!it)return;
      var a=byName[String(it.from||'').toLowerCase()],b=byName[String(it.to||'').toLowerCase()];
      if(!a||!b||a.id===b.id){skipped++;return;}
      var label=String(it.label||'related').slice(0,100),k=a.id+'|'+b.id+'|'+label.toLowerCase();
      if(existing[k]){skipped++;return;}
      existing[k]=1;
      state.edges.push({id:'rel_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),from:a.id,to:b.id,label:label,createdAt:now,provenance:{source:String(it.source||'Document parser').slice(0,120),evidenceHash:String(it.evidenceHash||''),confidence:String(it.confidence||'medium'),observedAt:String(it.observedAt||now),updatedAt:now}});
      added++;
    });
    if(added){save();render();}
    return {added:added,skipped:skipped,total:state.edges.length};
  };
  window.huginERAddNode=function(e){e.preventDefault();const name=$('er-node-name').value.trim();if(!name)return;if(state.nodes.some(n=>n.name.toLowerCase()===name.toLowerCase())){window.odToast?odToast(tr('duplicate'),'warn'):alert(tr('duplicate'));return;}const n={id:'er_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),name,type:$('er-node-type').value,notes:$('er-node-notes').value.trim(),createdAt:new Date().toISOString()};state.nodes.push(n);state.selected=n.id;save();var keepType=n.type;$('er-node-form').reset();if($('er-node-type'))$('er-node-type').value=keepType;render();if(erEngine==='cy'){setTimeout(function(){erPulseNode(n.id)},480)}window.odToast&&odToast(tr('created'),'success');};
  window.huginERAddEdge=function(e){e.preventDefault();const from=$('er-from').value,to=$('er-to').value,label=$('er-relation').value.trim();if(!from||!to||!label)return;if(from===to){window.odToast&&odToast(tr('chooseDifferent'),'warn');return;}if(state.edges.some(x=>x.from===from&&x.to===to&&x.label.toLowerCase()===label.toLowerCase())){window.odToast&&odToast(tr('duplicate'),'warn');return;}state.edges.push({id:'rel_'+Date.now().toString(36),from,to,label,createdAt:new Date().toISOString(),provenance:{source:'Manual entry',evidenceHash:'',confidence:'medium',observedAt:new Date().toISOString()}});state.selected=from;save();$('er-relation').value='';render();window.odToast&&odToast(tr('connected'),'success');};
  window.huginERDeleteSelected=async function(){if(!state.selected)return;var odDelMsg=tr('confirmDelete')||'Delete this entity?';if(!(window.odAsk?await window.odAsk(odDelMsg,{danger:true,title:'Delete entity'}):confirm(odDelMsg)))return;const id=state.selected;state.nodes=state.nodes.filter(n=>n.id!==id);state.edges=state.edges.filter(e=>e.from!==id&&e.to!==id);state.selected=null;save();render();if(window.odToast)odToast(odCaseI18N('er-node-deleted', 'Entity deleted'),'success');};

  window.huginERDeleteAll=async function(){
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-nodes-delete', 'No entities to delete'),'warn');return;}
    var msg='Delete ALL '+state.nodes.length+' entities and '+state.edges.length+' relationships? This cannot be undone.';
    if(!(window.odAsk?await window.odAsk(msg,{danger:true,title:'Delete all entities'}):confirm(msg)))return;
    var msg2=odCaseI18N('er-del-all-confirm', 'Confirm again: delete the entire connection graph?');
    if(!(window.odAsk?await window.odAsk(msg2,{danger:true,title:'Confirm delete all'}):confirm(msg2)))return;
    state.nodes=[];state.edges=[];state.selected=null;save();render();
    if(window.odToast)odToast(odCaseI18N('er-all-deleted', 'All entities deleted'),'success');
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
    var el=$('er-del-count');if(el)el.textContent=n+' selected';
  };
  window.huginERDeleteMultiOpen=function(){
    var list=$('er-del-list'), overlay=$('er-del-overlay');
    if(!list||!overlay)return;
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-nodes-delete', 'No entities to delete'),'warn');return;}
    var C=typeof ER_TYPE_COLOR!=='undefined'?ER_TYPE_COLOR:{person:'#a78bfa',domain:'#22d3ee',ip:'#4ade80',email:'#fbbf24',org:'#f472b6',phone:'#fb7185',wallet:'#f59e0b',iban:'#2dd4bf',passport:'#c084fc',address:'#a3e635',vehicle:'#38bdf8',device:'#e879f9',agency:'#f97316',travel:'#34d399',other:'#94a3b8'};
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
    if(!ids.length){if(window.odToast)odToast(odCaseI18N('er-pick-one', 'Select at least one entity'),'warn');return;}
    var odMultiMsg='Delete '+ids.length+' entity(ies) and their relationships?';
    if(!(window.odAsk?await window.odAsk(odMultiMsg,{danger:true,title:'Delete entities'}):confirm(odMultiMsg)))return;
    var set={};ids.forEach(function(id){set[id]=1});
    state.nodes=state.nodes.filter(function(n){return !set[n.id]});
    state.edges=state.edges.filter(function(e){return !set[e.from]&&!set[e.to]});
    if(state.selected&&set[state.selected])state.selected=null;
    save();render();
    huginERDeleteMultiClose();
    if(window.odToast)odToast(ids.length+' entity(ies) deleted','success');
  };

  /* v9.700: merge entities that share the same name (case-insensitive), keeping the
     best-typed node and combining notes, types and relations. */
  window.huginERMergeDuplicates=function(){
    var groups={};
    state.nodes.forEach(function(n){
      var k=String(n.name||'').trim().toLowerCase();
      if(!k)return;
      (groups[k]=groups[k]||[]).push(n);
    });
    var mergedGroups=0, removed=0;
    Object.keys(groups).forEach(function(k){
      var g=groups[k];
      if(g.length<2)return;
      var keep=g.filter(function(n){return n.type&&n.type!=='other';})[0]||g[0];
      var drop=g.filter(function(n){return n!==keep;});
      var notes=[];
      String(keep.notes||'').split('\n').forEach(function(l){if(l.trim())notes.push(l);});
      drop.forEach(function(o){
        String(o.notes||'').split('\n').forEach(function(l){if(l.trim()&&notes.indexOf(l)<0)notes.push(l);});
        if((keep.type==='other'||!keep.type)&&o.type&&o.type!=='other')keep.type=o.type;
        state.edges.forEach(function(e){
          if(e.from===o.id)e.from=keep.id;
          if(e.to===o.id)e.to=keep.id;
        });
        if(state.selected===o.id)state.selected=keep.id;
      });
      keep.notes=notes.join('\n').slice(0,4000);
      var dropIds={};drop.forEach(function(o){dropIds[o.id]=1;});
      state.nodes=state.nodes.filter(function(n){return !dropIds[n.id];});
      removed+=drop.length;mergedGroups++;
    });
    var seen={};
    state.edges=state.edges.filter(function(e){
      if(e.from===e.to)return false;
      var k=e.from+'|'+e.to+'|'+String(e.label||'').toLowerCase();
      if(seen[k])return false;
      seen[k]=1;return true;
    });
    if(!mergedGroups){if(window.odToast)odToast('No duplicate entities found','info');return;}
    save();render();
    if(window.odToast)odToast(mergedGroups+' duplicate group(s) merged ('+removed+' entities removed)','success');
    if(window.odActivity)try{window.odActivity('graph','Merged duplicates',removed+' entities removed');}catch(e){}
  };

  /* v9.700: graph tools - shortest path and connected components */
  var erHighlight={nodes:{},edges:{}}, erLastClusters=[];
  function erEdgeKey(e){return (e.from||'')+'|'+(e.to||'')+'|'+(e.label||'');}
  function erName(id){ var n=state.nodes.find(function(x){return x.id===id}); return n?n.name:id; }
  window.huginERApplyCyHighlight=erApplyCyHighlight;
  window.huginERClearHighlight=function(){ erHighlight={nodes:{},edges:{}}; if($('er-cluster-out'))$('er-cluster-out').textContent=''; render(); };
  window.huginERShortestPath=function(){
    var from=$('er-from')?$('er-from').value:'', to=$('er-to')?$('er-to').value:'';
    var out=$('er-cluster-out');
    if(!from||!to||from===to){ if(out)out.textContent='Pick two different entities in the From / To dropdowns.'; return null; }
    var adj={};
    state.edges.forEach(function(e){ (adj[e.from]=adj[e.from]||[]).push(e); (adj[e.to]=adj[e.to]||[]).push(e); });
    var prev={}, seen={}, q=[from]; seen[from]=1;
    while(q.length){ var x=q.shift(); if(x===to)break; (adj[x]||[]).forEach(function(e){ var nb=(e.from===x?e.to:e.from); if(!seen[nb]){ seen[nb]=1; prev[nb]={from:x,edge:e}; q.push(nb); } }); }
    if(!seen[to]){ if(out)out.textContent='No path between '+erName(from)+' and '+erName(to)+'.'; return null; }
    var path=[], cur=to;
    while(cur!==from){ var p=prev[cur]; path.unshift({id:cur,via:p.edge.label||''}); cur=p.from; }
    path.unshift({id:from,via:''});
    erHighlight={nodes:{},edges:{}};
    path.forEach(function(p){ erHighlight.nodes[p.id]=1; });
    for(var i=1;i<path.length;i++){ var a=path[i-1].id, b=path[i].id; state.edges.forEach(function(e){ if((e.from===a&&e.to===b)||(e.from===b&&e.to===a)) erHighlight.edges[erEdgeKey(e)]=1; }); }
    var txt=erName(from);
    path.slice(1).forEach(function(p){ txt+=' →'+(p.via?' ['+p.via+']':'')+' '+erName(p.id); });
    render();
    if(out)out.textContent='Shortest path ('+(path.length-1)+' hop): '+txt;
    return path;
  };
  window.huginERClusters=function(){
    var seen={}, comps=[];
    state.nodes.forEach(function(n){
      if(seen[n.id])return;
      var comp=[], q=[n.id]; seen[n.id]=1;
      while(q.length){ var x=q.shift(); comp.push(x); state.edges.forEach(function(e){ if(e.from===x&&!seen[e.to]){seen[e.to]=1;q.push(e.to);} else if(e.to===x&&!seen[e.from]){seen[e.from]=1;q.push(e.from);} }); }
      comps.push(comp);
    });
    comps.sort(function(a,b){return b.length-a.length});
    erLastClusters=comps;
    var out=$('er-cluster-out');
    if(out)out.innerHTML=comps.map(function(c,i){ return '<button type="button" class="er-cluster-link" data-er-cluster="'+i+'">Cluster '+(i+1)+': '+c.length+' entit'+(c.length===1?'y':'ies')+'</button> <span>'+esc(c.slice(0,6).map(erName).join(', '))+(c.length>6?'…':'')+'</span>'; }).join('<br>');
    return comps;
  };
  function erShowCluster(i){
    var c=erLastClusters[i]; if(!c)return;
    erHighlight={nodes:{},edges:{}};
    var set={}; c.forEach(function(id){ set[id]=1; erHighlight.nodes[id]=1; });
    state.edges.forEach(function(e){ if(set[e.from]&&set[e.to])erHighlight.edges[erEdgeKey(e)]=1; });
    render();
  }
  document.addEventListener('click',function(ev){ var b=ev.target&&ev.target.closest?ev.target.closest('[data-er-cluster]'):null; if(!b)return; erShowCluster(Number(b.getAttribute('data-er-cluster'))); });
  function erDownload(blob,name){ var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){try{URL.revokeObjectURL(a.href)}catch(e){}},1500); }
  function erSvgStandalone(svg){
    var clone=svg.cloneNode(true); clone.setAttribute('xmlns','http://www.w3.org/2000/svg'); clone.setAttribute('width','900'); clone.setAttribute('height','560');
    var light=document.body.classList.contains('light-theme');
    var st=document.createElementNS('http://www.w3.org/2000/svg','style');
    st.textContent=light
      ? '.er-edge-line{stroke:#475569;stroke-width:1.7;opacity:.7}.er-edge-line.er-edge-hi{stroke:#0284c7;stroke-width:2.4;opacity:.95}.er-edge-line.er-edge-dim{opacity:.12}.er-edge-label{font:10px sans-serif;fill:#475569;paint-order:stroke;stroke:#fff;stroke-width:4px}.er-node circle{stroke:#0f172a;stroke-width:2.5}.er-node text{fill:#0f172a;font:700 11px sans-serif;text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-width:4px}.er-node .er-node-type{font-size:8px;fill:#475569;font-weight:500}.er-node.er-dim{opacity:.22}.er-node.selected circle,.er-node.er-hi circle{stroke:#0284c7;stroke-width:5}'
      : '.er-edge-line{stroke:#94a3b8;stroke-width:1.7;opacity:.7}.er-edge-line.er-edge-hi{stroke:#22d3ee;stroke-width:2.4;opacity:.95}.er-edge-line.er-edge-dim{opacity:.12}.er-edge-label{font:10px sans-serif;fill:#94a3b8;paint-order:stroke;stroke:#0b1220;stroke-width:4px}.er-node circle{stroke:rgba(15,23,42,.85);stroke-width:2.5}.er-node text{fill:#f8fafc;font:700 11px sans-serif;text-anchor:middle;paint-order:stroke;stroke:#0b1220;stroke-width:4px}.er-node .er-node-type{font-size:8px;fill:#94a3b8;font-weight:500}.er-node.er-dim{opacity:.22}.er-node.selected circle,.er-node.er-hi circle{stroke:#22d3ee;stroke-width:5}';
    clone.insertBefore(st,clone.firstChild);
    return clone;
  }
  window.huginERExportSvg=function(){
    var svg=document.querySelector('#er-graph svg'), restore=false;
    if(!svg&&erEngine==='cy'){ erEngine='svg'; destroyCy(); try{renderSvg();}catch(e){} svg=document.querySelector('#er-graph svg'); restore=true; }
    if(!svg){ if(window.odToast)odToast('No graph to export','warn'); return; }
    var xml=new XMLSerializer().serializeToString(erSvgStandalone(svg));
    erDownload(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}),'hugin-graph.svg');
    if(restore){ erEngine='cy'; try{localStorage.setItem('hugin_er_engine','cy');}catch(e){} render(); }
    if(window.odToast)odToast('Graph exported: hugin-graph.svg','success');
  };
  window.huginERExportPng=function(){
    if(erEngine==='cy'&&cyInst){ try{ var uri=cyInst.png({full:true,scale:2,bg:document.body.classList.contains('light-theme')?'#ffffff':'#0b1220'}); var a=document.createElement('a'); a.href=uri; a.download='hugin-graph.png'; document.body.appendChild(a); a.click(); a.remove(); if(window.odToast)odToast('Graph exported: hugin-graph.png','success'); return; }catch(e){} }
    var svg=document.querySelector('#er-graph svg');
    if(!svg){ if(window.odToast)odToast('No graph to export','warn'); return; }
    var xml=new XMLSerializer().serializeToString(erSvgStandalone(svg));
    var img=new Image();
    img.onload=function(){ try{ var c=document.createElement('canvas'); c.width=1800; c.height=1120; var ctx=c.getContext('2d'); ctx.drawImage(img,0,0,1800,1120); c.toBlob(function(blob){ if(blob){ erDownload(blob,'hugin-graph.png'); if(window.odToast)odToast('Graph exported: hugin-graph.png','success'); } },'image/png'); }catch(e){ if(window.odToast)odToast('PNG export failed','warn'); } };
    img.onerror=function(){ if(window.odToast)odToast('PNG export failed','warn'); };
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
  };

  /* v9.705: graph undo/redo and snapshots with diff */
  window.huginERUndo=function(){ if(!erUndo.length){ if(window.odToast)odToast('Nothing to undo','info'); return false; } var cur=erSnap(), prev=erUndo.pop(); erRedo.push(cur); erApplySnap(prev); erWrite(); erCommitted=erSnap(); render(); return true; };
  window.huginERRedo=function(){ if(!erRedo.length){ if(window.odToast)odToast('Nothing to redo','info'); return false; } var cur=erSnap(), nxt=erRedo.pop(); erUndo.push(cur); erApplySnap(nxt); erWrite(); erCommitted=erSnap(); render(); return true; };
  var ER_SNAPS_KEY='hugin_er_snaps_v1';
  function erSnaps(){ try { var a=JSON.parse(localStorage.getItem(ER_SNAPS_KEY)||'[]'); return Array.isArray(a)?a:[]; } catch(e){ return []; } }
  function erSnapsSave(a){ try { localStorage.setItem(ER_SNAPS_KEY, JSON.stringify(a.slice(0,8))); } catch(e){} }
  window.huginERSnapshot=function(){
    var a=erSnaps();
    a.unshift({ id:'sn_'+Date.now().toString(36), ts:new Date().toISOString(), nodes:JSON.parse(JSON.stringify(state.nodes)), edges:JSON.parse(JSON.stringify(state.edges)) });
    erSnapsSave(a);
    if(window.odToast)odToast('Graph snapshot saved ('+state.nodes.length+' entities)','success');
    return { id:a[0].id, ts:a[0].ts, nodes:a[0].nodes.length, edges:a[0].edges.length };
  };
  window.huginERAddSnapNode=function(n){ return ((n.createdAt||'').slice(0,4)); };
  window.huginERDiffSnapshot=function(){
    var a=erSnaps(); var out=$('er-cluster-out');
    if(!a.length){ if(out)out.textContent='No graph snapshot yet – save one first.'; return null; }
    var base=a[0], bn={}, be={}, cn={}, ce={};
    (base.nodes||[]).forEach(function(n){bn[n.id]=n;});
    (base.edges||[]).forEach(function(e){be[e.id||(e.from+'|'+e.to+'|'+(e.label||''))]=e;});
    state.nodes.forEach(function(n){cn[n.id]=n;});
    state.edges.forEach(function(e){ce[e.id||(e.from+'|'+e.to+'|'+(e.label||''))]=e;});
    var addedN=Object.keys(cn).filter(function(id){return !bn[id];}), removedN=Object.keys(bn).filter(function(id){return !cn[id];});
    var changedN=Object.keys(cn).filter(function(id){return bn[id]&&(bn[id].name!==cn[id].name||bn[id].type!==cn[id].type||String(bn[id].notes||'')!==String(cn[id].notes||''));});
    var addedE=Object.keys(ce).filter(function(id){return !be[id];}), removedE=Object.keys(be).filter(function(id){return !ce[id];});
    var txt=function(id,map){return (map[id]&&map[id].name)||map[id]&&(map[id].from+' → '+map[id].to)||id;};
    var lines=['Diff since snapshot '+String(base.ts||'').slice(0,19).replace('T',' ')+' UTC:','+ '+addedN.length+' entities: '+addedN.slice(0,6).map(function(id){return txt(id,cn);}).join(', ')+(addedN.length>6?'…':''),'- '+removedN.length+' entities: '+removedN.slice(0,6).map(function(id){return txt(id,bn);}).join(', ')+(removedN.length>6?'…':''),'~ '+changedN.length+' changed: '+changedN.slice(0,6).map(function(id){return txt(id,cn);}).join(', ')+(changedN.length>6?'…':''),'+ '+addedE.length+' relations, - '+removedE.length+' relations'];
    if(out)out.innerHTML=lines.map(function(l){return esc(l);}).join('<br>');
    return { addedNodes:addedN.length, removedNodes:removedN.length, changedNodes:changedN.length, addedEdges:addedE.length, removedEdges:removedE.length };
  };

  window.huginERExport=function(){const data={app:'HUGIN Entity Relationship Mapping',version:1,exportedAt:new Date().toISOString(),nodes:state.nodes,edges:state.edges};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=tr('exportName');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);};

  /* ===== Neo4j integration (v9.264) ===== */
  const ER_NEO_KEY='hugin_neo4j_cfg_v1';
  const ER_NEO_LABEL={person:'Person',domain:'Domain',ip:'IP',email:'Email',org:'Organization',phone:'Phone',wallet:'Wallet',iban:'BankAccount',passport:'Document',address:'Address',vehicle:'Vehicle',device:'Device',agency:'Organization',travel:'TravelLeg',other:'Entity'};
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
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-export', 'No entities to export'),'warn');return;}
    erNeoDownload('hugin-graph.cypher', erNeoCypher({clear:true}), 'text/plain');
    if(window.odToast)odToast('Cypher downloaded','success');
  };
  function erXmlEsc(s){
    return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  window.huginERExportGraphML=function(){
    if(!state.nodes.length){if(window.odToast)odToast(odCaseI18N('er-no-export', 'No entities to export'),'warn');return;}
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
    if(window.odToast)odToast('GraphML downloaded','success');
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
    if(!cfg.url) throw new Error('Enter Neo4j HTTP URL');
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
    if(!state.nodes.length){erNeoStatus('No entities to send','err');return;}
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
      var syncMsg='Push '+new Date().toLocaleString()+' · '+state.nodes.length+' nodes / '+state.edges.length+' rel';
      try{localStorage.setItem('hugin_neo_last_sync',syncMsg)}catch(e){}
      erNeoStatus(tr('stPushDone')+state.nodes.length+' '+tr('nodesLbl')+', '+state.edges.length+' '+tr('relLbl'),'ok');
      if(window.odToast)odToast('Graph pushed to graph DB','success');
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
      var syncMsg='Pull '+new Date().toLocaleString()+' · '+nodes.length+' nodes / '+edges.length+' rel';
      try{localStorage.setItem('hugin_neo_last_sync',syncMsg)}catch(e){}
      erNeoStatus(tr('stPullOk')+nodes.length+' '+tr('nodesLbl')+', '+edges.length+' '+tr('relLbl'),'ok');
      if(window.odToast)odToast('Graph pulled from graph DB','success');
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
  function init(){load();translate();const l=$('languageSelect');if(l)l.addEventListener('change',translate);const tab=$('er-map-tab');if(tab){new MutationObserver(()=>{if(tab.classList.contains('active'))render();}).observe(tab,{attributes:true,attributeFilter:['class']});}var el=$('er-enrich-list');if(el)el.addEventListener('change',function(ev){var cb=ev.target&&ev.target.closest?ev.target.closest('input[data-er-enrich-node]'):null;if(!cb)return;E_SEL[cb.getAttribute('data-er-enrich-node')]=!!cb.checked;eCount();eStat('');});}
  (function(){ var s=document.getElementById('er-layout-sel'); if(s){ try{ s.value=localStorage.getItem('hugin_er_layout')||'auto'; }catch(e){} } })();
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
