/* v9.523: chronolocation – solar position/shadow, tide, distance & bearing. */
(function () {
  'use strict';
  var T = {
    da:{title:'Chronolocation',lat:'Breddegrad',lon:'Længdegrad',date:'Dato (UTC)',time:'Tid (UTC)',height:'Objekt-højde (m)',sun:'Sol & skygge',tide:'Tidevand',dist:'Afstand & retning',lat2:'Punkt B – bredde',lon2:'Punkt B – længde',calc:'Beregn',sunOut:'Solhøjde: {e}° · azimut: {a}° · skyggelængde: {s}',noShadow:'Solen er under horisonten.',tideOut:'Tidevand (næste 24 t):',distOut:'Afstand: {km} km · retning: {b}°',err:'Kunne ikke hente data.',loading:'Henter…',tz:'Tidszone: {tz}'},
    en:{title:'Chronolocation',lat:'Latitude',lon:'Longitude',date:'Date (UTC)',time:'Time (UTC)',height:'Object height (m)',sun:'Sun & shadow',tide:'Tide',dist:'Distance & bearing',lat2:'Point B – latitude',lon2:'Point B – longitude',calc:'Calculate',sunOut:'Solar elevation: {e}° · azimuth: {a}° · shadow length: {s}',noShadow:'The sun is below the horizon.',tideOut:'Tide (next 24 h):',distOut:'Distance: {km} km · bearing: {b}°',err:'Could not fetch data.',loading:'Loading…',tz:'Time zone: {tz}'},
    de:{title:'Chronolocation',lat:'Breite',lon:'Länge',date:'Datum (UTC)',time:'Zeit (UTC)',height:'Objekthöhe (m)',sun:'Sonne & Schatten',tide:'Gezeiten',dist:'Distanz & Richtung',lat2:'Punkt B – Breite',lon2:'Punkt B – Länge',calc:'Berechnen',sunOut:'Sonnenhöhe: {e}° · Azimut: {a}° · Schattenlänge: {s}',noShadow:'Die Sonne steht unter dem Horizont.',tideOut:'Gezeiten (nächste 24 h):',distOut:'Distanz: {km} km · Richtung: {b}°',err:'Daten konnten nicht geladen werden.',loading:'Lade…',tz:'Zeitzone: {tz}'},
    es:{title:'Cronolocalización',lat:'Latitud',lon:'Longitud',date:'Fecha (UTC)',time:'Hora (UTC)',height:'Altura del objeto (m)',sun:'Sol y sombra',tide:'Mareas',dist:'Distancia y rumbo',lat2:'Punto B – latitud',lon2:'Punto B – longitud',calc:'Calcular',sunOut:'Elevación solar: {e}° · azimut: {a}° · sombra: {s}',noShadow:'El sol está bajo el horizonte.',tideOut:'Mareas (próximas 24 h):',distOut:'Distancia: {km} km · rumbo: {b}°',err:'No se pudieron cargar los datos.',loading:'Cargando…',tz:'Zona horaria: {tz}'},
    zh:{title:'时间地理定位',lat:'纬度',lon:'经度',date:'日期（UTC）',time:'时间（UTC）',height:'物体高度（米）',sun:'太阳与阴影',tide:'潮汐',dist:'距离与方位',lat2:'B 点纬度',lon2:'B 点经度',calc:'计算',sunOut:'太阳高度：{e}° · 方位角：{a}° · 影长：{s}',noShadow:'太阳在地平线以下。',tideOut:'潮汐（未来 24 小时）：',distOut:'距离：{km} 公里 · 方位：{b}°',err:'无法获取数据。',loading:'加载中…',tz:'时区：{tz}'},
    ru:{title:'Хронолокация',lat:'Широта',lon:'Долгота',date:'Дата (UTC)',time:'Время (UTC)',height:'Высота объекта (м)',sun:'Солнце и тень',tide:'Приливы',dist:'Расстояние и азимут',lat2:'Точка B — широта',lon2:'Точка B — долгота',calc:'Рассчитать',sunOut:'Высота солнца: {e}° · азимут: {a}° · длина тени: {s}',noShadow:'Солнце ниже горизонта.',tideOut:'Приливы (следующие 24 ч):',distOut:'Расстояние: {km} км · азимут: {b}°',err:'Не удалось загрузить данные.',loading:'Загрузка…',tz:'Часовой пояс: {tz}'}
  };
  function lang(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&T[s])return s;}catch(e){}var e=document.getElementById('languageSelect');return (e&&T[e.value])?e.value:'da';}
  function t(k){var d=T[lang()]||T.en;return d[k]==null?(T.en[k]||k):d[k];}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function solar(lat,lon,date,time,height){
    var d=new Date(date+'T'+(time||'12:00')+':00Z'); if(isNaN(d)) return null;
    var jd=d.getTime()/86400000+2440587.5, n=jd-2451545.0;
    var L=(280.460+0.9856474*n)%360, g=((357.528+0.9856003*n)%360)*Math.PI/180;
    var lam=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*Math.PI/180;
    var eps=(23.439-0.0000004*n)*Math.PI/180;
    var dec=Math.asin(Math.sin(eps)*Math.sin(lam));
    var ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam));
    var T=(jd-2451545)/36525, gmst=(280.46061837+360.98564736629*(jd-2451545)+0.000387933*T*T)%360;
    var ha=((gmst+lon-ra*180/Math.PI)+540)%360-180, latr=lat*Math.PI/180;
    var el=Math.asin(Math.sin(latr)*Math.sin(dec)+Math.cos(latr)*Math.cos(dec)*Math.cos(ha*Math.PI/180));
    var az=Math.atan2(-Math.sin(ha*Math.PI/180),Math.tan(dec)*Math.cos(latr)-Math.sin(latr)*Math.cos(ha*Math.PI/180))*180/Math.PI;
    az=(az+360)%360;
    var sh=el>0?height/Math.tan(el):null;
    return {el:el*180/Math.PI,az:az,shadow:sh};
  }
  function hav(a,b,c,d){var R=6371,r=Math.PI/180;var dLat=(c-a)*r,dLon=(d-b)*r;var x=Math.sin(dLat/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x));}
  function bearing(a,b,c,d){var r=Math.PI/180;var y=Math.sin((d-b)*r)*Math.cos(c*r);var x=Math.cos(a*r)*Math.sin(c*r)-Math.sin(a*r)*Math.cos(c*r)*Math.cos((d-b)*r);return (Math.atan2(y,x)*180/Math.PI+360)%360;}
  function card(){
    if(document.getElementById('od-chrono-card'))return;
    var geo=document.getElementById('geo-tab'); if(!geo)return;
    var d=document.createElement('details'); d.className='card'; d.id='od-chrono-card';
    d.innerHTML='<summary><span>☀ '+esc(t('title'))+'</span></summary><div class="od-chrono-body">'+
      '<div class="od-chrono-grid"><label>'+esc(t('lat'))+' <input id="od-ch-lat" type="number" step="any" value="55.6761"/></label><label>'+esc(t('lon'))+' <input id="od-ch-lon" type="number" step="any" value="12.5683"/></label>'+
      '<label>'+esc(t('date'))+' <input id="od-ch-date" type="date"/></label><label>'+esc(t('time'))+' <input id="od-ch-time" type="time" value="12:00"/></label><label>'+esc(t('height'))+' <input id="od-ch-height" type="number" step="any" value="1.7"/></label>'+
      '<label>'+esc(t('lat2'))+' <input id="od-ch-lat2" type="number" step="any"/></label><label>'+esc(t('lon2'))+' <input id="od-ch-lon2" type="number" step="any"/></label></div>'+
      '<div class="od-chrono-actions"><button type="button" class="btn btn-primary btn-sm" id="od-ch-sun">'+esc(t('sun'))+'</button><button type="button" class="btn btn-secondary btn-sm" id="od-ch-tide">'+esc(t('tide'))+'</button><button type="button" class="btn btn-secondary btn-sm" id="od-ch-dist">'+esc(t('dist'))+'</button></div>'+
      '<pre id="od-ch-out" class="od-chrono-out"></pre></div>';
    geo.appendChild(d);
    var dateEl=document.getElementById('od-ch-date'); if(dateEl&&!dateEl.value) dateEl.value=new Date().toISOString().slice(0,10);
    function nums(){return {lat:Number(document.getElementById('od-ch-lat').value),lon:Number(document.getElementById('od-ch-lon').value),date:document.getElementById('od-ch-date').value,time:document.getElementById('od-ch-time').value,h:Number(document.getElementById('od-ch-height').value)||1.7};}
    function out(txt){document.getElementById('od-ch-out').textContent=txt;}
    document.getElementById('od-ch-sun').addEventListener('click',function(){var n=nums();var s=solar(n.lat,n.lon,n.date,n.time,n.h);if(!s){out(t('err'));return;}out(t('sunOut').replace('{e}',s.el.toFixed(2)).replace('{a}',s.az.toFixed(1)).replace('{s}',s.shadow==null?t('noShadow'):s.shadow.toFixed(2)+' m'));});
    document.getElementById('od-ch-tide').addEventListener('click',async function(){var n=nums();out(t('loading'));try{var url='https://marine-api.open-meteo.com/v1/marine?latitude='+n.lat+'&longitude='+n.lon+'&hourly=sea_level_height_msl&timezone=auto&forecast_days=2';var r=await fetch(url);var j=await r.json();var h=(j.hourly&&j.hourly.time)||[];var v=(j.hourly&&j.hourly.sea_level_height_msl)||[];var lines=[t('tz').replace('{tz}',j.timezone||'—'),t('tideOut')];for(var i=0;i<Math.min(24,h.length);i++){lines.push(h[i].slice(5,16).replace('T',' ')+'  '+(v[i]==null?'—':Number(v[i]).toFixed(2)+' m'));}out(lines.join('\n'));}catch(e){out(t('err'));}});
    document.getElementById('od-ch-dist').addEventListener('click',function(){var n=nums();var a=Number(document.getElementById('od-ch-lat2').value),b=Number(document.getElementById('od-ch-lon2').value);if(!isFinite(a)||!isFinite(b)){out(t('err'));return;}out(t('distOut').replace('{km}',hav(n.lat,n.lon,a,b).toFixed(2)).replace('{b}',bearing(n.lat,n.lon,a,b).toFixed(1)));});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
  window.odChronoApplyLang=function(){var d=document.getElementById('od-chrono-card');if(!d)return;var open=d.open;d.remove();card();var n=document.getElementById('od-chrono-card');if(n)n.open=open;};
})();
