
(function(){
 function clean(t){return (t||'').replace(/[^\p{L}\p{N}&\s]/gu,'').replace(/\s+/g,' ').trim();}
 function sync(){
  var lis=[].slice.call(document.querySelectorAll('#tab-list li'));
  document.querySelectorAll('.cy-banner').forEach(function(b){
   var sec=b.closest('section'),id=sec&&sec.id;
   var li=lis.filter(function(l){return (l.getAttribute('onclick')||'').indexOf("'"+id+"'")>-1})[0];
   var t=li?clean(li.textContent):'';
   if(!t){var sl=document.getElementById('languageSelect');var lg=sl?String(sl.value||'da').slice(0,2):'da';var dct=(typeof translations==='object'&&translations[lg])||{};t={'om-tab':'HUGIN // KONTROL','user-tab':(dct['user-banner']||'My Pins')}[id]||'HUGIN';}
   var el=b.querySelector('.cy-title'); if(el&&el.textContent!==t)el.textContent=t;
  });
 }
 /* v9.464: i stedet for ur vises oppetid - og nedetid naar forbindelsen er nede */
 var odNet={online:navigator.onLine!==false,since:Date.now(),acc:0,offAt:0};
 if(!odNet.online){odNet.since=0;odNet.offAt=Date.now();}
 window.addEventListener('online',function(){if(!odNet.online){odNet.online=true;odNet.since=Date.now();}});
 window.addEventListener('offline',function(){if(odNet.online){odNet.acc+=Date.now()-odNet.since;odNet.online=false;odNet.offAt=Date.now();}});
 function odFmtDur(ms){var s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),p=function(n){return ('0'+n).slice(-2)};return p(h)+':'+p(m)+':'+p(s%60);}
 var odClockLbl={da:['OPPETID','NEDETID'],en:['UPTIME','DOWNTIME'],de:['LAUFZEIT','AUSFALLZEIT'],es:['TIEMPO ACTIVO','TIEMPO INACTIVO'],zh:['\u8fd0\u884c\u65f6\u95f4','\u505c\u673a\u65f6\u95f4'],ru:['\u0410\u041f\u0422\u0410\u0419\u041c','\u0414\u0410\u0423\u041d\u0422\u0410\u0419\u041c']};
 function odClockLang(){var sl=document.getElementById('languageSelect');var v=sl?String(sl.value||'da').slice(0,2):'da';return odClockLbl[v]?v:'da';}
 function tick(){var now=Date.now(),down=!odNet.online,lbl=odClockLbl[odClockLang()];
  var s=down?(lbl[1]+' '+odFmtDur(now-odNet.offAt)):(lbl[0]+' '+odFmtDur(odNet.acc+(now-odNet.since)));
  document.querySelectorAll('.cy-clock').forEach(function(c){c.textContent=s;c.classList.toggle('is-down',down);});}
 function init(){sync();tick();setInterval(tick,1000);var l=document.getElementById('tab-list');
  if(l&&window.MutationObserver)new MutationObserver(sync).observe(l,{subtree:true,childList:true,characterData:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
