// Aktif iş: harita üstte, altta büyüyüp küçülen bilgi paneli ve teslim süresi sayacı
const acikIs=()=>{const l=aktifler();return l.find(o=>o.id===S.isAcik)||(l.length===1?l[0]:null)};
const sonYazi=o=>{const t=sonAn(o),gun=gunKey(t)===gunKey(Date.now())?'bugün':gunAdi(t);return `Teslim: ${gun} en geç ${saat(t)}`};
const sayac=o=>`<b class="sayac" data-son="${+sonAn(o)}"></b>`;
// sayaç ekrana doğrudan yazılır: her saniye sayfa yeniden çizilmez
function sayacYaz(){for(const e of document.querySelectorAll('[data-son]')){const k=Math.round((e.dataset.son-Date.now())/1000),s=Math.abs(k),
  y=Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  e.textContent=k<0?'Süre doldu: +'+y:y;e.classList.toggle('gec',k<0)}}
setInterval(()=>{if(!document.hidden)sayacYaz()},1000);
// her adresin altındaki saat aralığı: gün içinde alım 17:00'ye, teslim 12:00–18:00; diğerlerinde işi alıştan süre sonuna
function aralik(o,d){const son=sonAn(o),gun=gunKey(son)===gunKey(Date.now())?'Bugün':gunAdi(son),bas=o.planli||o.kabul_zamani||o.olusturma;
  if(o.tur!=='aynigun')return `${gun} ${saat(bas)} – ${saat(son)} arası`;
  if(d.sira)return `${gun} 12:00 – 18:00 arası`;
  return gunKey(bas)===gunKey(son)&&saat(bas)<'17:00'?`${gun} ${saat(bas)} – 17:00 arası`:`${gun} en geç 17:00`}
function isPaneli(o){const l=duraklar(o),sira=l.find(d=>!d.bitis);
  const eylem=d=>(d.bitis?'':`<span class="aralik">◷ ${aralik(o,d)}</span>`)+(d!==sira?'':`<div class="two"><a class="btn" href="${yol(d)}" target="_blank" rel="noopener">Yol tarifi</a>${d.tel?`<a class="btn" href="tel:${esc(d.tel.replace(/[^\d+]/g,''))}">${d.sira?'Alıcıyı ara':'Göndericiyi ara'}</a>`:'<span></span>'}</div>${field('alan'+d.id,d.sira?'Teslim alanın adı soyadı':'Teslim edenin adı soyadı','','autocomplete="off" autocapitalize="words"')+(S.draft['foto'+d.id]?`<img class="onizleme" src="${S.draft['foto'+d.id]}" alt="Çekilen fotoğraf">`:'')+btn('cek',S.draft['foto'+d.id]?'Fotoğrafı yeniden çek':'Fotoğraf çek',0,d.id)+btn('bitir',d.sira?'Teslimatı tamamla':'Paketi teslim aldım',1,d.id)}`);
  return `<div class="hcerceve"><div id="yer" class="tam"></div><section class="ispanel ${S.panelKucuk?'kucuk':''}">
  <button class="tutamac" aria-label="Paneli büyüt veya küçült" aria-expanded="${!S.panelKucuk}"><i></i><span class="row"><b>${o.durum==='kabul'?'Alıma git':'Teslimata git'} · #${o.id}</b>${rozet(o)}</span></button>
  <div class="icerik">${btn('adimharita','‹ Adım görünümü')}${aktifler().length>1?btn('isliste','‹ Tüm aktif işler'):''}${steps(o.durum==='kabul'?1:2)}${rota(o,eylem)}${mesafeSatiri(o)}<span class="mut">${paket(o)}</span>${ucretler(o)}<span class="mut">Müşteri seni haritada görebilsin diye bu uygulama açık kalsın.</span>${o.durum==='alindi'?btn('ulasamadim','Alıcıya ulaşamadım, desteğe yaz',0,o.id):''}${o.durum==='kabul'?(c=>btn('birak',S.draft.birak===o.id?(c?tl(c)+' ceza kesilecek. ':'')+'Onaylamak için tekrar dokun':c?'İşi bırak ('+tl(c)+' ceza)':'İşi bırak',0,o.id))(S.ayar.birakma_ceza??100):''}</div>
  <div class="dip"><div class="row"><span class="mut">${sonYazi(o)}</span><span class="sure">${sayac(o)}</span></div>${sira&&!sira.varis?btn('vardim','Adrese vardım',1,sira.id):''}</div></section></div>`}
// birden çok iş varsa önce kısa liste: en az süresi kalan üstte
const isListesi=()=>aktifler().slice().sort((a,b)=>sonAn(a)-sonAn(b)).map(o=>{const d=duraklar(o).find(x=>!x.bitis);return `<div class="card"><div class="row"><b>${o.durum==='kabul'?'Alıma git':'Teslimata git'} · #${o.id}</b>${rozet(o)}</div>${d?`<b>${adresYaz(d)}</b>`:''}<div class="row"><span class="mut">${sonYazi(o)}</span><span class="sure">${sayac(o)}</span></div>${btn('isac','İşi aç',1,o.id)}</div>`}).join('');
// tutamaç: dokununca değişir, aşağı/yukarı sürükleyince küçülür/büyür
let tutY=null,suruklendi=false,kaydirma={};
function panelAyarla(kucuk){S.panelKucuk=kucuk;const p=document.querySelector('.ispanel');if(!p)return;p.classList.toggle('kucuk',kucuk);p.querySelector('.tutamac').setAttribute('aria-expanded',!kucuk)}
addEventListener('pointerdown',e=>{suruklendi=false;tutY=e.target.closest?.('.tutamac')?e.clientY:null});
addEventListener('pointerup',e=>{if(tutY===null)return;const f=e.clientY-tutY;tutY=null;if(Math.abs(f)>30){suruklendi=true;panelAyarla(f>0)}});
addEventListener('click',e=>{if(!e.target.closest?.('.tutamac'))return;if(suruklendi)suruklendi=false;else panelAyarla(!S.panelKucuk)});
addEventListener('scroll',e=>{if(e.target.classList?.contains('icerik'))kaydirma[S.isAcik||0]=e.target.scrollTop},true);
function panelSonra(){const i=document.querySelector('.ispanel .icerik');if(i)i.scrollTop=kaydirma[S.isAcik||0]||0;sayacYaz()}
