
 window.__odErrors = window.__odErrors || [];
 (function(){
   function rec(type,msg,src,line,col){ try{ window.__odErrors.push({t:Date.now(),type:type,msg:String(msg||''),src:String(src||''),line:line||0,col:col||0}); if(window.__odErrors.length>200) window.__odErrors.shift(); }catch(e){} }
   window.addEventListener('error', function(e){
     var t=e && e.target;
     if(t && t!==window && t.tagName && /^(SCRIPT|LINK|IMG|IFRAME|VIDEO|AUDIO|SOURCE)$/.test(t.tagName)){ rec('resource', t.src||t.href||t.getAttribute('src')||'', '',0,0); return; }
     rec('error', e && e.message ? e.message : 'Script error', e && e.filename, e && e.lineno, e && e.colno);
   }, true);
   window.addEventListener('unhandledrejection', function(e){ var r=e && e.reason; rec('promise', r && (r.stack||r.message) || r || 'Unhandled rejection','',0,0); });
 })();
 