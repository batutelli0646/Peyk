// Sürüş modu: açıkken Ana sekmesi sıradaki durağı koyu zeminde, büyük yazıyla gösterir
// bu dosya ortak.js'ten önce yüklenir: S henüz yok
let surusMod=false;try{surusMod=localStorage.getItem('peyk-surus')==='1'}catch(e){}
function surusAyarla(acik){surusMod=acik;try{localStorage.setItem('peyk-surus',acik?'1':'0')}catch(e){}}
// seçili iş, yoksa önerilen rotanın ilk durağındaki iş
const surusIsi=()=>aktifler().find(o=>o.id===S.surus)||rotaSirasi()[0]?.o;
const surusAnda=()=>!!(surusMod&&S.tab==='ana'&&!S.alt&&!!surusIsi());

// sürüş ekranı açıkken telefon ekranı kapanmasın (desteklemeyen telefonda sessizce geçilir)
let uyanik=null,uyanikIstendi=false;
async function ekranAcikTut(){const lazim=!!S.me&&surusAnda()&&!document.hidden;
  if(!lazim){uyanik?.release().catch(()=>{});uyanik=null;return}
  if(uyanik||uyanikIstendi||!navigator.wakeLock)return;uyanikIstendi=true;
  try{uyanik=await navigator.wakeLock.request('screen');uyanik.addEventListener('release',()=>uyanik=null)}catch(e){}
  uyanikIstendi=false}
setInterval(()=>ekranAcikTut(),2000);document.addEventListener('visibilitychange',()=>ekranAcikTut());

// kilometre satırı: alıma kuş uçuşu (konumdan, canlı), alım→teslim yol mesafesi işe bir kez sorulur
function surusKm(o){const d=duraklar(o).find(x=>!x.bitis);if(!d)return'';
  const l=noktalar(o),uzak=n=>S.konum&&n?.lat?kusKm(S.konum,n):null,yaz=x=>x==null?'—':x.toFixed(1).replace('.',',');
  if(o.durum==='alindi')return`<span>Teslime ${yaz(uzak(l[d.sira]))} km</span>`;
  const n=l.filter(x=>x.lat),y=n.length>1?rotaAl(n):null,
    teslim=y?.bacak.length?y.bacak.reduce((a,b)=>a+b,0):null,alim=uzak(l[0]),ayrac='<i>|</i>';
  return`<span>Alıma ${yaz(alim)}</span>${ayrac}<span>Teslime ${yaz(teslim)}</span>${ayrac}<span class="top">Toplam ${yaz(alim!=null&&teslim!=null?alim+teslim:null)} km</span>`}
// satır hep tek kalır: sığana kadar yazı küçülür
function surusSigdir(){const e=document.querySelector('.skm');if(!e)return;let b=18;e.style.fontSize=b+'px';
  while(e.scrollWidth>e.clientWidth&&b>11)e.style.fontSize=(b-=.5)+'px'}
addEventListener('resize',surusSigdir);
setInterval(()=>{if(document.hidden||!S.me||!surusAnda())return;
  navigator.geolocation?.getCurrentPosition(p=>{S.konum={lat:p.coords.latitude,lon:p.coords.longitude};
    const e=document.querySelector('.skm'),o=surusIsi();if(e&&o){e.innerHTML=surusKm(o);surusSigdir()}},()=>{},{enableHighAccuracy:true,maximumAge:5000,timeout:8000})},8000);

function surusEkran(o){const d=duraklar(o).find(x=>!x.bitis);if(!d)return kuryeAna();
  const ek=[d.bina&&'No '+d.bina,d.kat&&'Kat '+d.kat,d.daire&&'Daire '+d.daire].filter(Boolean).join(' · '),
    tel=String(d.tel||'').replace(/[^\d+]/g,'');
  return`<section class="sekran"><div class="sbas"><span>${d.sira?'TESLİM':'ALIM'}</span>${sayac(o)}</div>
  <h1>${esc(d.ilce)}</h1><div class="sadres">${esc(d.adres)}${ek?'<br>'+esc(ek):''}${d.talimat?`<small>Not: ${esc(d.talimat)}</small>`:''}</div>
  <div class="skm">${surusKm(o)}</div>
  <div class="stahsil"><span>Tahsil edilecek</span><b>${tl(o.veresiye?0:o.ucret)}</b></div>
  <a class="stus beyaz" href="${yol(d)}" target="_blank" rel="noopener">Yol tarifi</a>
  ${tel?`<a class="stus" href="tel:${esc(tel)}">Müşteriyi ara</a>`:''}
  <div class="kaydir" role="button" tabindex="0" data-durak="${d.id}" data-varis="${d.varis?1:''}"><i aria-hidden="true">›</i><span>Kaydır: ${d.varis?(d.sira?'teslim et':'paketi al'):'adrese geldim'}</span></div>
  ${beklemeKutu(o,d)}
  <button class="skapat" data-a="surusbit" aria-label="Sürüş modunu kapat"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></section>`}

// kaydırarak onay: yanlışlıkla dokunmayla tetiklenmez
async function surusOnay(k){const o=surusIsi();if(!o)return;
  if(k.dataset.varis){S.tab='isler';S.sekme='aktif';S.isAcik=o.id;S.adimHarita=false;draw(true);scrollTo(0,0);return}
  navigator.vibrate&&navigator.vibrate(60);const r=await geldim(k.dataset.durak);
  if(r.error&&S.draft.uzak){S.tab='isler';S.sekme='aktif';S.isAcik=o.id;S.adimHarita=false;draw(true);scrollTo(0,0)}}
let kay=null;
addEventListener('pointerdown',e=>{const i=e.target.closest?.('.kaydir i');if(!i)return;const k=i.parentElement;
  kay={k,i,x:e.clientX,f:0,son:k.clientWidth-i.offsetWidth-12};i.setPointerCapture?.(e.pointerId)});
addEventListener('pointermove',e=>{if(!kay)return;kay.f=Math.max(0,Math.min(kay.son,e.clientX-kay.x));kay.i.style.transform=`translateX(${kay.f}px)`});
addEventListener('pointerup',()=>{if(!kay)return;const{k,i,f,son}=kay;kay=null;i.style.transform='';if(k.isConnected&&f>son*.8)surusOnay(k)});
addEventListener('pointercancel',()=>{if(kay)kay.i.style.transform='';kay=null});
addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList?.contains('kaydir'))surusOnay(e.target)});
