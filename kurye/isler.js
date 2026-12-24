// Gönderiler: bekleyen (havuz), aktif, tamamlanan ve iş ayrıntısı
const benimIs=()=>S.siparis.filter(o=>o.kurye===S.me.id);
const aktifler=()=>benimIs().filter(o=>['kabul','alindi'].includes(o.durum));
const bitenler=()=>benimIs().filter(o=>o.durum==='teslim');
const bul=id=>(S.havuz||[]).find(o=>o.id===id)||benimIs().find(o=>o.id===id);
const noktalar=o=>o.duraklar||duraklar(o).map(d=>{const i=S.ilce.find(x=>x.ad===d.ilce);return{...d,lat:d.lat??i?.lat,lon:d.lon??i?.lon,yaklasik:!d.lat,adresle:d.lat?'':d.adres+', '+d.ilce+', İstanbul'}});
const saat=t=>new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'});
const gunAdi=t=>new Date(t).toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'short',timeZone:'Europe/Istanbul'});
const alimZamani=o=>o.planli?zaman(o.planli):zaman(o.olusturma)+' siparişi';
// iş türü renkleri: [ad, zemin, yazı]
const TURLER={oncelikli:['Acil','#7A1F2B','#fff'],aynigun:['Gün içi','#9ACD32','#12372A'],standart:['Normal','#12372A','#fff'],ileri:['İleri tarih','#fff','#12372A']};
const turBilgi=t=>TURLER[t]||TURLER.standart;
const turRozet=t=>{const[ad,zemin,yazi]=turBilgi(t);return`<span class="rozet tur" style="background:${zemin};color:${yazi}">${ad}</span>`};
const rozet=o=>`<span class="rozetler">${turRozet(o.tur)}<span class="rozet ${o.arac}">${o.arac==='araba'?'Araba':'Motor'}</span></span>`;
const paket=o=>[o.agirlik+' kg’a kadar',o.icerik,o.yukleme&&'Yükleme/boşaltma'].filter(Boolean).map(esc).join(' · ');
const adresYaz=d=>esc(d.bina!==undefined?tamAdres(d):d.adres+', '+d.ilce);
const noktaListe=(o,en=9)=>{const l=noktalar(o);return l.slice(0,en).map((d,i)=>`<div class="nokta ${d.bitis?'bitti':''}"><i>${d.bitis?'✓':i+1}</i><div><b>${adresYaz(d)}</b></div></div>`).join('')+(l.length>en?`<span class="mut">+${l.length-en} adres daha</span>`:'')};
const kalan=o=>`<span class="kalan">Sana kalan ${tl(o.ucret-o.komisyon)}${o.veresiye?' · nakit alma':''}</span>`;
const isOzet=(o,alt='')=>`<div class="card"><div class="row"><b class="big2">${tl(o.ucret)}</b>${rozet(o)}</div>${kalan(o)}<div class="bas"><div class="row"><b>${noktalar(o).length} adres</b><span class="mut">#${o.id}</span></div><span class="mut">Alım: ${alimZamani(o)}</span></div>${noktaListe(o,3)}<span class="mut">${paket(o)}</span>${alt}</div>`;

const sekmeler=()=>`<div class="sekme">${[['bekleyen','Bekleyen'],['aktif','Aktif'],['biten','Tamamlanan']].map(([k,t])=>`<button class="${S.sekme===k?'on':''}" data-a="sekme" data-id="${k}">${t}${k==='aktif'&&aktifler().length?' ('+aktifler().length+')':''}</button>`).join('')}</div>`;
const ust=t=>`<div class="ust"><h1>${t}</h1><button class="ikon" data-a="alt" data-id="bilgi" aria-label="Yardım">?</button></div>`;
function gonderiEkran(){let g='';
  if(S.sekme==='bekleyen'){
    if(!S.me.musait)g=`<div class="orta"><b style="font-size:18px">Çalışıyor durumunda değilsin</b><span class="mut">Çevrimdışıyken açık işleri göremez, başvuramazsın.</span>${btn('musait','Çalışmaya devam et',1)}</div>`;
    else g=S.harita?havuzHarita():havuzListe();
  }else if(S.sekme==='aktif')g=aktifler().map(isKarti).join('')||bos('Üzerinde aktif iş yok.');
  else{let gun='';g=bitenler().slice().sort((a,b)=>new Date(b.teslim_zamani)-new Date(a.teslim_zamani)).map(o=>{const t=gunAdi(o.teslim_zamani||o.olusturma),b=t===gun?'':`<span class="gun">${t}</span>`;gun=t;return b+isOzet(o,btn('alt','Ayrıntı',0,'is:'+o.id))}).join('')||bos('Henüz tamamlanan iş yok.')}
  const tam=S.sekme==='bekleyen'&&S.harita&&S.me.musait;
  return ust('Gönderiler')+sekmeler()+`<main class="${tam?'harita':'is'}">${g}</main>`}
const yol=d=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(d.lat&&!d.yaklasik?d.lat+','+d.lon:d.adres+', '+d.ilce+', İstanbul');
const ucretler=o=>`${row('Teslimat ücreti',tl(o.ucret))}${row('Komisyon','−'+tl(o.komisyon))}${row('Sana kalan',tl(o.ucret-o.komisyon))}${o.veresiye?row('Nakit alma','İşletme hesabı: payın bakiyene eklenir'):row('Nakdi ödeyen',o.odeyen==='alici'?'Alıcı (teslimde)':'Gönderen (alımda)')}`;
function isKarti(o){const l=duraklar(o),sira=l.find(d=>!d.bitis);
  const eylem=d=>d!==sira?'':`<div class="two"><a class="btn" href="${yol(d)}" target="_blank" rel="noopener">Yol tarifi</a>${d.tel?`<a class="btn" href="tel:${esc(d.tel.replace(/[^\d+]/g,''))}">${d.sira?'Alıcıyı ara':'Göndericiyi ara'}</a>`:'<span></span>'}</div>${d.varis?'':btn('vardim','Adrese vardım',0,d.id)}${field('alan'+d.id,d.sira?'Teslim alanın adı soyadı':'Teslim edenin adı soyadı','','autocomplete="off" autocapitalize="words"')+(S.draft['foto'+d.id]?`<img class="onizleme" src="${S.draft['foto'+d.id]}" alt="Çekilen fotoğraf">`:'')+btn('cek',S.draft['foto'+d.id]?'Fotoğrafı yeniden çek':'Fotoğraf çek',0,d.id)+btn('bitir',d.sira?'Teslimatı tamamla':'Paketi teslim aldım',1,d.id)}`;
  return `<div class="card">${steps(o.durum==='kabul'?1:2)}<div class="row"><b style="font-size:17px">${o.durum==='kabul'?'Alıma git':'Teslimata git'}</b>${rozet(o)}</div>${rota(o,eylem)}${mesafeSatiri(o)}<span class="mut">Müşteri seni haritada görebilsin diye bu uygulama açık kalsın.</span><span class="mut">#${o.id} · ${paket(o)}</span>${ucretler(o)}${btn('alt','Rotayı haritada gör',0,'is:'+o.id)}${o.durum==='alindi'?btn('ulasamadim','Alıcıya ulaşamadım, desteğe yaz',0,o.id):''}${o.durum==='kabul'?btn('birak',S.draft.birak===o.id?'100 ₺ ceza kesilecek. Onaylamak için tekrar dokun':'İşi bırak (100 ₺ ceza)',0,o.id):''}</div>`}
function ayrinti(id){const o=bul(id);if(!o)return geri('Gönderi')+`<main>${bos('Bu iş artık açık değil.')}</main>`;
  const l=noktalar(o),acik=!!o.duraklar,m=mesafe(o);
  return geri('Gönderi #'+o.id)+`<main><div id="yer" class="ufak"></div><div class="card"><div class="row"><b class="big">${tl(o.ucret)}</b>${rozet(o)}</div>${ucretler(o)}<b>${paket(o)}</b><span class="mut">Alım: ${alimZamani(o)}</span></div>
  ${rotaHata?`<span class="err">${rotaHata}</span>`:''}<div class="card">${l.map((d,i)=>`<div class="nokta ${d.bitis?'bitti':''}"><i>${d.bitis?'✓':i+1}</i><div><b>${adresYaz(d)}</b>${d.bitis?'':mesafeNotu(m,i)}${d.talimat?`<span>Not: ${esc(d.talimat)}</span>`:''}${d.bitis?`<span class="mut">${i?'Teslim':'Alım'}: ${zaman(d.bitis)}</span>${kanit(d)}`:''}</div></div>`).join('')}</div>
  ${acik?`<span class="mut">Kapı numaraları ve telefonlar iş sana atanınca açılır.</span>${btn('basvur','İşi al',1,o.id)}`:''}</main>`}
function haritaBilgi(){const ben=S.konum?[{...S.konum,yazi:'Sen',ben:1}]:[];
  if(S.alt.startsWith('is:')){const o=bul(+S.alt.slice(3));if(!o)return;const l=noktalar(o).filter(d=>d.lat);
    return{ad:S.alt,imler:l.map((d,i)=>({lat:+d.lat,lon:+d.lon,yazi:String(i+1)})).concat(ben),cizgi:rotaCizgisi(o)}}
  return havuzHaritaBilgi(ben)}
