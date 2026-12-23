// Haritadan adres seçme (OpenStreetMap). Arama yalnızca düğmeye basınca yapılır.
let hm,hBitir,hSonuc,hBekle,hSira=0;
const NOM='https://nominatim.openstreetmap.org/';
function haritaKur(){const e=document.createElement('div');e.id='harita';e.innerHTML=`<div class="ust"><div class="row"><button class="ikon" id="hKapat" aria-label="Kapat">←</button><label style="flex:1">Adres ara<input id="hAra" enterkeyhint="search"></label><button class="ikon" id="hBul" aria-label="Ara">🔍</button></div><div id="hListe"></div></div><div class="hm"><div id="hMap" style="position:absolute;inset:0"></div><div class="igne"></div></div><div class="dip"><b id="hAdres">Haritayı kaydırıp iğneyi konuma getir</b><button class="btn" id="hKonum">Konumumu kullan</button><button class="btn p" id="hSec">Bu konumu seç</button></div>`;document.body.appendChild(e);
  $('hKapat').onclick=haritaKapat;
  $('hSec').onclick=()=>{if(!hSonuc)return toast('Adres henüz bulunamadı');hBitir(hSonuc);haritaKapat()};
  $('hKonum').onclick=()=>navigator.geolocation?.getCurrentPosition(p=>hm.setView([p.coords.latitude,p.coords.longitude],17),()=>toast('Konum alınamadı'));
  const ara=async()=>{const q=$('hAra').value.trim();if(!q)return;try{const r=await(await fetch(NOM+'search?format=jsonv2&limit=4&countrycodes=tr&accept-language=tr&viewbox=27.9,41.65,29.95,40.75&bounded=1&q='+encodeURIComponent(q))).json();$('hListe').innerHTML=r.map(x=>`<button class="btn" style="min-height:44px;font-size:13px;margin-top:4px" data-h="${x.lat},${x.lon}">${esc(x.display_name.split(',').slice(0,4).join(','))}</button>`).join('')||'<span class="mut">Bulunamadı</span>'}catch(e){toast('Arama yapılamadı')}};
  $('hBul').onclick=ara;$('hAra').onkeydown=e=>{if(e.key==='Enter')ara()};
  $('hListe').onclick=e=>{const b=e.target.closest('[data-h]');if(!b)return;e.stopPropagation();$('hListe').innerHTML='';hm.setView(b.dataset.h.split(',').map(Number),17)};}
async function coz(){const c=hm.getCenter(),n=++hSira;hSonuc=null;$('hAdres').textContent='Adres bulunuyor…';
  let adres='',ilce='';
  try{const r=await(await fetch(`${NOM}reverse?format=jsonv2&accept-language=tr&zoom=18&lat=${c.lat}&lon=${c.lng}`)).json(),a=r.address||{};
    adres=[a.neighbourhood||a.suburb||a.quarter,a.road,a.house_number&&'No:'+a.house_number].filter(Boolean).join(', ');
    const aday=[a.town,a.city_district,a.county,a.district,a.municipality,a.suburb,a.city];ilce=(S.ilce.find(i=>aday.includes(i.ad))||{}).ad||''}catch(e){}
  if(n!==hSira)return;
  hSonuc={lat:+c.lat.toFixed(6),lon:+c.lng.toFixed(6),...(adres&&{adres}),...(ilce&&{ilce})};
  $('hAdres').textContent=[adres,ilce].filter(Boolean).join(', ')||'Konum seçildi, adresi formda yaz';}
function haritaAc(d,bitir){if(!window.L)return toast('Harita yüklenemedi, adresi elle yaz');if(!$('harita'))haritaKur();hBitir=bitir;hSonuc=null;$('harita').style.display='flex';$('hListe').innerHTML='';$('hAra').value='';
  const i=S.ilce.find(x=>x.ad===d.ilce),m=d.lat?[+d.lat,+d.lon]:i?[+i.lat,+i.lon]:[41.015,28.98];
  if(!hm){hm=L.map('hMap',{zoomControl:false});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(hm);hm.on('movestart',()=>hSonuc=null);hm.on('moveend',()=>{clearTimeout(hBekle);hBekle=setTimeout(coz,1100)})}
  setTimeout(()=>{hm.invalidateSize();hm.setView(m,d.lat?17:14)},30);}
function haritaKapat(){$('harita').style.display='none';clearTimeout(hBekle);hSira++}
