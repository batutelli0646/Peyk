// Haritadan adres seçme: OpenFreeMap karoları, OpenStreetMap adres verisi. Arama yalnızca Enter ile yapılır.
let hm,hBitir,hSonuc,hBekle,hSira=0,hTam='',hSokak='';
const NOM='https://nominatim.openstreetmap.org/';
const sade=s=>String(s||'').toLocaleLowerCase('tr').replace(/\b(mahallesi|mah\.?)(?=\s|$)/g,'').replace(/[^a-zçğıöşü0-9]/g,'');
function haritaKur(){const e=document.createElement('div');e.id='harita';e.innerHTML=`<div class="hm"><div id="hMap"></div><div class="igne"><i></i></div><button class="yuvarlak geri" id="hKapat" aria-label="Geri">←</button><button class="yuvarlak konum" id="hKonum" aria-label="Konumum"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7075" stroke-width="2" stroke-linejoin="round"><path d="M20 4L4 11l7 2 2 7z"/></svg></button></div>
<div class="yaprak"><span class="tut"></span><b class="yb" id="hBaslik"></b><div class="yadres"><textarea id="hAdres" rows="2" enterkeyhint="search" placeholder="Sokak veya yer ara"></textarea><button class="yuvarlak kucuk" id="hSil" aria-label="Temizle">×</button></div><div id="hListe"></div><span class="mut" id="hYer"></span>
<div class="ucu"><label>Apartman No.<input id="hBina"></label><label>Kat<input id="hKat"></label><label>Daire No.<input id="hDaire"></label></div><span class="mut" id="hUyari"></span><button class="btn p" id="hSec">Bu konumu seç</button></div>`;document.body.appendChild(e);
  $('hKapat').onclick=haritaKapat;
  $('hSil').onclick=()=>{$('hAdres').value='';$('hListe').innerHTML='';$('hAdres').focus()};
  $('hSec').onclick=()=>{if(!hSonuc)return toast('Konum henüz hazır değil');hBitir({...hSonuc,adres:$('hAdres').value===hTam?hSokak:$('hAdres').value.trim(),bina:$('hBina').value.trim(),kat:$('hKat').value.trim(),daire:$('hDaire').value.trim()});haritaKapat()};
  $('hKonum').onclick=()=>navigator.geolocation?.getCurrentPosition(p=>hm.jumpTo({center:[p.coords.longitude,p.coords.latitude],zoom:16},{kullanici:true}),()=>toast('Konum alınamadı'));
  $('hBina').oninput=()=>$('hUyari').textContent='';
  $('hAdres').onkeydown=async ev=>{if(ev.key!=='Enter')return;ev.preventDefault();const q=ev.target.value.trim();if(!q)return;ev.target.blur();
    try{const r=await(await fetch(NOM+'search?format=jsonv2&limit=4&countrycodes=tr&accept-language=tr&viewbox=27.9,41.65,29.95,40.75&bounded=1&q='+encodeURIComponent(q))).json();$('hListe').innerHTML=r.map(x=>`<button class="sonuc" data-h="${+x.lon},${+x.lat}">${esc(x.display_name.split(',').slice(0,4).join(','))}</button>`).join('')||'<span class="mut">Bulunamadı</span>'}catch(e){toast('Arama yapılamadı')}};
  $('hListe').onclick=ev=>{const b=ev.target.closest('[data-h]');if(!b)return;$('hListe').innerHTML='';hm.jumpTo({center:b.dataset.h.split(',').map(Number),zoom:16},{kullanici:true})};}
// hazır stili Google Haritalar'a yakın renklere çevirir
function renklendir(){for(const l of hm.getStyle().layers){const id=l.id,k=l['source-layer'],boya=(o)=>{for(const[a,v]of Object.entries(o))hm.setPaintProperty(id,a,v)};
  if(l.type==='background')boya({'background-color':'#f3f3f4'});
  else if(k==='water'&&l.type==='fill')boya({'fill-color':'#90daee'});
  else if(k==='waterway'&&l.type==='line')boya({'line-color':'#90daee'});
  else if(k==='park'||/wood|grass|cemetery/.test(id)){if(l.type==='fill')boya({'fill-color':'#c3ecd2','fill-opacity':1})}
  else if(/commercial/.test(id))boya({'fill-color':'#fdf3d3','fill-opacity':1});
  else if(k==='landuse'&&l.type==='fill')boya({'fill-color':'#f1f2f4'});
  else if(k==='building'){boya({'fill-color':'#e9eaed','fill-outline-color':'#dfe1e6','fill-opacity':.8});if(id==='building-top')boya({'fill-translate':[0,0]})}
  else if(k==='transportation'&&l.type==='line'&&!/rail|path|ferry|pier|cable/.test(id))boya({'line-color':/casing/.test(id)?'#cfd6de':/motorway|trunk|primary/.test(id)?'#b9c6d3':/minor|service|link/.test(id)?'#ffffff':'#d5dde5'});
  else if(l.type==='symbol'&&['transportation_name','place','poi'].includes(k)){hm.setLayoutProperty(id,'text-font',['Noto Sans Regular']);boya({'text-color':k==='poi'?'#5f6b75':'#3c4650','text-halo-color':'#fff','text-halo-width':1.5});if(k==='poi'&&id!=='poi_transit')hm.setLayerZoomRange(id,16.5,24)}}}
async function coz(){const c=hm.getCenter(),n=++hSira;hSonuc=null;$('hYer').textContent='Adres bulunuyor…';
  let adres='',ilce='',mahalle='',bina='';
  try{const r=await(await fetch(`${NOM}reverse?format=jsonv2&accept-language=tr&zoom=18&addressdetails=1&extratags=1&lat=${c.lat}&lon=${c.lng}`)).json(),a=r.address||{};
    adres=a.road||a.pedestrian||'';bina=a.house_number||r.extratags?.['addr:housenumber']||'';
    const aday=[a.town,a.city_district,a.county,a.district,a.municipality,a.suburb,a.city];ilce=(S.ilce.find(i=>aday.includes(i.ad))||{}).ad||'';
    const m=[a.neighbourhood,a.suburb,a.quarter,a.village].map(sade).filter(Boolean);mahalle=(MAH[ilce]||[]).find(x=>m.includes(sade(x)))||''}catch(e){}
  if(n!==hSira)return;
  hSonuc={lat:+c.lat.toFixed(6),lon:+c.lng.toFixed(6),ilce,mahalle};
  hSokak=adres;hTam=[mahalle,adres&&adres+(bina?' No:'+bina:''),ilce?ilce+'/İstanbul':''].filter(Boolean).join(', ');$('hAdres').value=hTam;$('hBina').value=bina;$('hKat').value='';$('hDaire').value='';
  $('hYer').textContent=ilce&&mahalle?'':'İlçe ve mahalleyi formda seç';
  $('hUyari').textContent=bina?'':'Apartman numarasını aşağıya yaz.';}
function haritaAc(d,baslik,bitir){if(!window.maplibregl)return toast('Harita yüklenemedi, adresi elle yaz');if(!$('harita'))haritaKur();hBitir=bitir;hSonuc=null;hSira++;clearTimeout(hBekle);$('harita').style.display='flex';$('hListe').innerHTML='';$('hBaslik').textContent=baslik;
  for(const[id,k]of[['hAdres','adres'],['hBina','bina'],['hKat','kat'],['hDaire','daire']])$(id).value=d[k]||'';hTam='';$('hUyari').textContent='';$('hYer').textContent='Haritayı kaydırıp iğneyi konuma getir';
  const i=S.ilce.find(x=>x.ad===d.ilce),m=d.lat?[+d.lon,+d.lat]:i?[+i.lon,+i.lat]:[28.98,41.015],z=d.lat?16:14.5;
  const hazirla=()=>{if(d.lat){hSonuc={lat:+d.lat,lon:+d.lon,ilce:d.ilce,mahalle:d.mahalle||''};$('hYer').textContent='';hSokak=d.adres||'';hTam=[d.mahalle,hSokak,d.ilce&&d.ilce+'/İstanbul'].filter(Boolean).join(', ');$('hAdres').value=hTam}};
  try{if(!hm){hm=new maplibregl.Map({container:'hMap',style:'https://tiles.openfreemap.org/styles/bright',center:m,zoom:z,attributionControl:{compact:true},dragRotate:false,pitchWithRotate:false});hm.touchZoomRotate.disableRotation();hm.on('style.load',renklendir);
      // yalnızca kullanıcının veya düğmelerin yaptığı hareket adresi değiştirir
      const benim=e=>e.originalEvent||e.kullanici;hm.on('movestart',e=>{if(benim(e)){hSonuc=null;clearTimeout(hBekle)}});hm.on('moveend',e=>{if(!benim(e))return;clearTimeout(hBekle);hBekle=setTimeout(coz,1100)})}
    hm.resize();hm.jumpTo({center:m,zoom:z});hazirla()}catch(e){haritaKapat();toast('Bu cihazda harita açılamadı, adresi elle yaz')}}
function haritaKapat(){$('harita').style.display='none';clearTimeout(hBekle);hSira++}
