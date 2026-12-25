// Haritadan adres seçme: Google Haritalar ve Google adres verisi. Arama yalnızca Enter ile yapılır.
let hm,hKod,hBitir,hSonuc,hBekle,hSira=0,hTam='',hSokak='',hOynadi=false,hYazi='',hUyarildi='';
const sade=s=>String(s||'').toLocaleLowerCase('tr').replace(/\b(mahallesi|mah\.?)(?=\s|$)/g,'').replace(/[^a-zçğıöşü0-9]/g,'');
function haritaKur(){const e=document.createElement('div');e.id='harita';e.innerHTML=`<div class="hm"><div id="hMap"></div><div class="igne"><i></i></div><button class="yuvarlak geri" id="hKapat" aria-label="Geri">←</button><button class="yuvarlak konum" id="hKonum" aria-label="Konumum"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6b7075" stroke-width="2" stroke-linejoin="round"><path d="M20 4L4 11l7 2 2 7z"/></svg></button></div>
<div class="yaprak"><span class="tut"></span><b class="yb" id="hBaslik"></b><div class="yadres"><textarea id="hAdres" rows="2" enterkeyhint="search" placeholder="Sokak veya yer ara"></textarea><button class="yuvarlak kucuk" id="hSil" aria-label="Temizle">×</button></div><div id="hListe"></div><span class="mut" id="hYer"></span>
<div class="ucu"><label>Apartman No.<input id="hBina"></label><label>Kat<input id="hKat"></label><label>Daire No.<input id="hDaire"></label></div><span class="mut" id="hUyari"></span><button class="btn p" id="hSec">Bu konumu seç</button></div>`;document.body.appendChild(e);
  $('hKapat').onclick=haritaKapat;
  $('hSil').onclick=()=>{$('hAdres').value='';$('hListe').innerHTML='';$('hAdres').focus()};
  $('hSec').onclick=async()=>{if(!hSonuc)return toast('Konum henüz hazır değil');if(await yaziUzakta())return;hBitir({...hSonuc,adres:$('hAdres').value===hTam?hSokak:$('hAdres').value.trim(),bina:$('hBina').value.trim(),kat:$('hKat').value.trim(),daire:$('hDaire').value.trim()});haritaKapat()};
  $('hKonum').onclick=()=>navigator.geolocation?.getCurrentPosition(p=>hGit(p.coords.latitude,p.coords.longitude),konumYok,{enableHighAccuracy:true,timeout:10000});
  $('hBina').oninput=()=>$('hUyari').textContent='';
  $('hAdres').onkeydown=async ev=>{if(ev.key!=='Enter')return;ev.preventDefault();const q=ev.target.value.trim();if(!q)return;ev.target.blur();
    try{const{results}=await hKod.geocode({address:q,componentRestrictions:{country:'TR'},bounds:{south:40.75,west:27.9,north:41.65,east:29.95}});
      $('hListe').innerHTML=results.slice(0,4).map(x=>`<button class="sonuc" data-h="${x.geometry.location.lat()},${x.geometry.location.lng()}">${esc(x.formatted_address)}</button>`).join('')}catch(e){$('hListe').innerHTML='<span class="mut">Bulunamadı</span>'}};
  $('hListe').onclick=ev=>{const b=ev.target.closest('[data-h]');if(!b)return;$('hListe').innerHTML='';hGit(...b.dataset.h.split(',').map(Number))};}
const konumYok=()=>toast('Konum alınamadı: tarayıcıda bu site için konum iznini aç');
// arama ve konum düğmesi: haritayı taşır ve adresi yeniden okur
function hGit(lat,lng){if(!hm)return;hYazi='';hOynadi=true;hSonuc=null;hm.setZoom(17);hm.setCenter({lat,lng});hPlanla()}
function hPlanla(){clearTimeout(hBekle);hBekle=setTimeout(()=>{hOynadi=false;coz()},900)}
// elle yazılan adres iğneden uzaksa harita oraya gider: yoksa fiyat eski noktadan hesaplanır
async function yaziUzakta(){const yazi=$('hAdres').value.trim(),n=hSira,p=hSonuc;if(!yazi||$('hAdres').value===hTam||yazi===hUyarildi)return false;
  let x;try{x=(await hKod.geocode({address:yazi,componentRestrictions:{country:'TR'},bounds:{south:40.75,west:27.9,north:41.65,east:29.95}})).results[0]}catch(e){}
  if(n!==hSira||p!==hSonuc)return true;
  // yalnız şehir ya da ilçe bulunduysa yer belli değildir
  if(!x||x.types?.some(t=>/^(country|locality|administrative_area)/.test(t))){hUyarildi=yazi;toast('Yazdığın adres bulunamadı. İğneyi o noktaya getirdiğinden emin ol, sonra tekrar seç');return true}
  const lat=x.geometry.location.lat(),lng=x.geometry.location.lng();
  if(Math.hypot(lat-p.lat,(lng-p.lon)*.75)*111<.5)return false;
  hGit(lat,lng);hYazi=yazi;hUyarildi=yazi;toast('Harita yazdığın adrese gitti. İğneyi kontrol edip tekrar seç');return true}
// ilçe: önce adres parçaları, yoksa "Zeytinburnu/İstanbul" gibi metin
function ilceBul(results){const par=results.flatMap(r=>r.address_components||[]).map(p=>sade(p.long_name));
  for(const ad of par){const i=S.ilce.find(x=>sade(x.ad)===ad);if(i)return i.ad}
  for(const r of results)for(const parca of String(r.formatted_address||'').split(/[,\/]/)){const i=S.ilce.find(x=>sade(x.ad)===sade(parca.replace(/\d{5}/,'')));if(i)return i.ad}
  return''}
async function coz(){const c=hm.getCenter(),n=++hSira;hSonuc=null;$('hYer').textContent='Adres bulunuyor…';
  let adres='',ilce='',mahalle='',bina='',hata='',tam='';
  try{const{results}=await hKod.geocode({location:c});tam=results[0]?.formatted_address||'';const par=results.slice(0,4).flatMap(r=>r.address_components);
    const ilk=t=>par.find(p=>p.types.includes(t))?.long_name||'';
    adres=ilk('route');bina=results[0]?.address_components.find(p=>p.types.includes('street_number'))?.long_name||'';
    ilce=ilceBul(results);bina=bina.replace(/^\s*no\s*[:.]?\s*/i,'');
    const adlar=par.map(p=>p.long_name).concat(results.slice(0,4).flatMap(r=>String(r.formatted_address||'').split(/[,\/]/)));
    const m=adlar.map(sade).filter(Boolean);mahalle=(MAH[ilce]||[]).find(x=>m.includes(sade(x)))||''}catch(e){if(e.code!=='ZERO_RESULTS')hata=e.code==='REQUEST_DENIED'?'Adres okunamıyor: Google’da Geocoding API kapalı ya da anahtara izin verilmemiş.':'Adres okunamadı ('+(e.code||'bağlantı')+')'}
  if(n!==hSira)return;
  hSonuc={lat:+c.lat().toFixed(6),lon:+c.lng().toFixed(6),ilce,mahalle};
  hSokak=adres;hTam=[mahalle,adres&&adres+(bina?' No:'+bina:''),ilce?ilce+'/İstanbul':''].filter(Boolean).join(', ');$('hAdres').value=hYazi||hTam;hYazi='';$('hBina').value=bina;$('hKat').value='';$('hDaire').value='';
  $('hYer').textContent=hata||(!ilce?'İlçe okunamadı, formda seç. Google: '+tam:mahalle?'':'Mahalleyi formda seç');
  $('hUyari').textContent=bina?'':'Apartman numarasını aşağıya yaz.';}
async function haritaAc(d,baslik,bitir){if(!$('harita'))haritaKur();hBitir=bitir;hSonuc=null;const n=++hSira;clearTimeout(hBekle);$('harita').style.display='flex';hYazi=hUyarildi='';$('hListe').innerHTML='';$('hBaslik').textContent=baslik;
  for(const[id,k]of[['hAdres','adres'],['hBina','bina'],['hKat','kat'],['hDaire','daire']])$(id).value=d[k]||'';hTam='';$('hUyari').textContent='';$('hYer').textContent='Haritayı kaydırıp iğneyi konuma getir';
  const i=S.ilce.find(x=>x.ad===d.ilce),m=d.lat?{lat:+d.lat,lng:+d.lon}:i?{lat:+i.lat,lng:+i.lon}:{lat:41.015,lng:28.98},z=d.lat?17:15;
  try{await gYukle();if(n!==hSira)return;
    if(!hm){hm=new google.maps.Map($('hMap'),{center:m,zoom:z,...gSecenek});hKod=new google.maps.Geocoder();
      // yalnızca kullanıcının sürüklemesi veya yakınlaştırması adresi değiştirir
      const oynat=()=>{hYazi='';hOynadi=true;hSonuc=null;clearTimeout(hBekle)};hm.addListener('dragstart',oynat);hm.addListener('zoom_changed',()=>{if(!hm.sessiz)oynat()});
      hm.addListener('idle',()=>{if(hOynadi)hPlanla()})}
    hm.sessiz=true;hm.setZoom(z);hm.setCenter(m);hm.sessiz=false;hOynadi=false;
    if(d.lat){hSonuc={lat:+d.lat,lon:+d.lon,ilce:d.ilce,mahalle:d.mahalle||''};$('hYer').textContent='';hSokak=d.adres||'';hTam=[d.mahalle,hSokak,d.ilce&&d.ilce+'/İstanbul'].filter(Boolean).join(', ');$('hAdres').value=hTam}
    // yeni adreste telefonun konumundan başla (teslimatta ilçe seçilmişse oradan)
    else if(!d.ilce||baslik!=='Teslimat adresi')navigator.geolocation?.getCurrentPosition(p=>{if(n===hSira&&!hOynadi)hGit(p.coords.latitude,p.coords.longitude)},konumYok,{enableHighAccuracy:true,timeout:10000});
  }catch(e){haritaKapat();toast('Harita açılamadı, adresi elle yaz')}}
function haritaKapat(){$('harita').style.display='none';clearTimeout(hBekle);hOynadi=false;hSira++}
