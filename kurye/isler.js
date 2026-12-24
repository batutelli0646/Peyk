// Gönderiler: bekleyen (havuz), aktif, tamamlanan, davetler ve iş ayrıntısı
const benimIs=()=>S.siparis.filter(o=>o.kurye===S.me.id);
const aktifler=()=>benimIs().filter(o=>['kabul','alindi'].includes(o.durum));
const davetler=()=>benimIs().filter(o=>o.durum==='teklif');
const bitenler=()=>benimIs().filter(o=>o.durum==='teslim');
const istek=id=>(S.basvuru||[]).some(b=>b.siparis_id===id&&b.kurye===S.me.id);
const bul=id=>(S.havuz||[]).find(o=>o.id===id)||benimIs().find(o=>o.id===id);
const noktalar=o=>o.duraklar||duraklar(o).map(d=>{const i=S.ilce.find(x=>x.ad===d.ilce);return{...d,lat:d.lat??i?.lat,lon:d.lon??i?.lon,yaklasik:!d.lat}});
const km=(a,b)=>Math.hypot(b.lat-a.lat,(b.lon-a.lon)*Math.cos(a.lat*Math.PI/180))*111.2;
const saat=t=>new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'});
const gunAdi=t=>new Date(t).toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'short',timeZone:'Europe/Istanbul'});
const alimZamani=o=>o.planli?zaman(o.planli):zaman(o.olusturma)+' siparişi';
const rozet=o=>`<span class="rozet ${o.arac}">${o.arac==='araba'?'Araba':'Motor'}</span>`;
const paket=o=>[o.agirlik+' kg’a kadar',o.icerik,o.yukleme&&'Yükleme/boşaltma'].filter(Boolean).map(esc).join(' · ');
const adresYaz=d=>esc(d.bina!==undefined?tamAdres(d):d.adres+', '+d.ilce);
function uzaklik(l,i){const once=i?l[i-1]:S.konum,d=l[i];if(!once||!d.lat||!once.lat)return'';
  return `<span class="mut">${i?'Önceki adrese':'Konumuna'} yaklaşık ${km(once,d).toFixed(1).replace('.',',')} km (kuş uçuşu)</span>`}
const noktaListe=(o,en=9)=>{const l=noktalar(o);return l.slice(0,en).map((d,i)=>`<div class="nokta ${d.bitis?'bitti':''}"><i>${d.bitis?'✓':i+1}</i><div><b>${adresYaz(d)}</b>${uzaklik(l,i)}</div></div>`).join('')+(l.length>en?`<span class="mut">+${l.length-en} adres daha</span>`:'')};
const isOzet=(o,alt='')=>`<div class="card"><div class="row"><b class="big2">${tl(o.ucret)}</b>${rozet(o)}</div><div class="bas"><div class="row"><b>${noktalar(o).length} adres</b><span class="mut">#${o.id} · ${TUR[o.tur]}</span></div><span class="mut">Alım: ${alimZamani(o)}</span></div>${noktaListe(o,3)}<span class="mut">${paket(o)}</span>${alt}</div>`;

const sekmeler=()=>`<div class="sekme">${[['bekleyen','Bekleyen'],['aktif','Aktif'],['biten','Tamamlanan']].map(([k,t])=>`<button class="${S.sekme===k?'on':''}" data-a="sekme" data-id="${k}">${t}${k==='aktif'&&aktifler().length?' ('+aktifler().length+')':''}</button>`).join('')}</div>`;
const ust=t=>`<div class="ust"><h1>${t}</h1><button class="ikon" data-a="alt" data-id="bilgi" aria-label="Yardım">?</button></div>`;
function gonderiEkran(){let g='';
  if(S.sekme==='bekleyen'){
    if(!S.me.musait)g=`<div class="orta"><b style="font-size:18px">Çalışıyor durumunda değilsin</b><span class="mut">Çevrimdışıyken açık işleri göremez, başvuramazsın.</span>${btn('musait','Çalışmaya devam et',1)}</div>`;
    else{const l=S.havuz||[];
      g=btn('gorunum',S.harita?'Listeye dön':'Haritada gör ('+l.length+')')+(S.harita?'<div id="yer"></div>':l.map(o=>isOzet(o,`${istek(o.id)?chip('Başvurdun, onay bekleniyor',1):''}${btn('alt','İncele',!istek(o.id),'is:'+o.id)}`)).join('')||bos('Şu an açık iş yok. Yeni iş geldiğinde burada görünür.'))}
  }else if(S.sekme==='aktif')g=aktifler().map(isKarti).join('')||bos('Üzerinde aktif iş yok.');
  else{let gun='';g=bitenler().slice().sort((a,b)=>new Date(b.teslim_zamani)-new Date(a.teslim_zamani)).map(o=>{const t=gunAdi(o.teslim_zamani||o.olusturma),b=t===gun?'':`<span class="gun">${t}</span>`;gun=t;return b+isOzet(o,btn('alt','Ayrıntı',0,'is:'+o.id))}).join('')||bos('Henüz tamamlanan iş yok.')}
  return ust('Gönderiler')+sekmeler()+`<main class="is">${g}</main>`}
function davetEkran(){const l=davetler();return ust('Davetler')+`<main class="is">${l.map(o=>isOzet(o,`<span class="mut">Operasyon bu işi sana teklif etti.</span><div class="two">${btn('gec','Geç',0,o.id)}${btn('kabul','Kabul et',1,o.id)}</div>`)).join('')||bos('Bekleyen davet yok. Operasyon sana iş teklif edince burada görünür.')}</main>`}

const yol=d=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(d.lat&&!d.yaklasik?d.lat+','+d.lon:d.adres+', '+d.ilce+', İstanbul');
const ucretler=o=>`${row('Teslimat ücreti',tl(o.ucret-(o.bekleme||0)))}${o.bekleme?row('Bekleme ücreti',tl(o.bekleme)):''}${row('Komisyon','−'+tl(o.komisyon))}${row('Sana kalan',tl(o.ucret-o.komisyon))}${row('Nakdi ödeyen',o.odeyen==='alici'?'Alıcı (teslimde)':'Gönderen (alımda)')}`;
function isKarti(o){const l=duraklar(o),sira=l.find(d=>!d.bitis);
  const eylem=d=>d!==sira?'':`<div class="two"><a class="btn" href="${yol(d)}" target="_blank" rel="noopener">Yol tarifi</a>${d.tel?`<a class="btn" href="tel:${esc(d.tel.replace(/[^\d+]/g,''))}">Ara</a>`:'<span></span>'}</div>${d.varis?'':btn('vardim','Adrese vardım',0,d.id)}${d.sira?field('alan'+d.id,'Teslim alanın adı soyadı','','autocomplete="off" autocapitalize="words"')+(S.draft['foto'+d.id]?`<img class="onizleme" src="${S.draft['foto'+d.id]}" alt="Çekilen fotoğraf">`:'')+btn('cek',S.draft['foto'+d.id]?'Fotoğrafı yeniden çek':'Fotoğraf çek',0,d.id)+btn('bitir','Teslimatı tamamla',1,d.id):btn('bitir','Paketi teslim aldım',1,d.id)}`;
  return `<div class="card">${steps(o.durum==='kabul'?1:2)}<div class="row"><b style="font-size:17px">${o.durum==='kabul'?'Alıma git':'Teslimata git'}</b>${rozet(o)}</div>${rota(o,eylem)}<span class="mut">#${o.id} · ${paket(o)}</span>${ucretler(o)}${o.deger?row('Beyan edilen değer',tl(o.deger)):''}${btn('alt','Haritada gör',0,'is:'+o.id)}${o.durum==='kabul'?btn('birak',S.draft.birak===o.id?'Emin misin? Tekrar dokun':'İşi bırak',0,o.id):''}</div>`}
function ayrinti(id){const o=bul(id);if(!o)return geri('Gönderi')+`<main>${bos('Bu iş artık açık değil.')}</main>`;
  const l=noktalar(o),acik=!!o.duraklar;
  return geri('Gönderi #'+o.id)+`<main><div id="yer" class="ufak"></div><div class="card"><div class="row"><b class="big">${tl(o.ucret)}</b>${rozet(o)}</div>${ucretler(o)}<b>${paket(o)}</b><span class="mut">${TUR[o.tur]} · Alım: ${alimZamani(o)}</span></div>
  <div class="card">${l.map((d,i)=>`<div class="nokta ${d.bitis?'bitti':''}"><i>${d.bitis?'✓':i+1}</i><div><b>${adresYaz(d)}</b>${uzaklik(l,i)}${d.talimat?`<span>Not: ${esc(d.talimat)}</span>`:''}${d.bitis?`<span class="mut">${i?'Teslim':'Alım'}: ${zaman(d.bitis)}</span>${kanit(d)}`:''}</div></div>`).join('')}</div>
  ${acik?`<span class="mut">Kapı numaraları ve telefonlar iş sana atanınca açılır.</span>${istek(o.id)?chip('Başvurun alındı, operasyon onayı bekleniyor',1)+btn('vazgec','Başvurudan vazgeç',0,o.id):btn('basvur','Başvur',1,o.id)}`:''}</main>`}
function haritaBilgi(){const ben=S.konum?[{...S.konum,yazi:'Sen',ben:1}]:[];
  if(S.alt.startsWith('is:')){const o=bul(+S.alt.slice(3));if(!o)return;const l=noktalar(o).filter(d=>d.lat);
    return{ad:S.alt,imler:l.map((d,i)=>({lat:+d.lat,lon:+d.lon,yazi:String(i+1)})).concat(ben),cizgi:l.map(d=>[+d.lon,+d.lat])}}
  return{ad:'havuz',imler:(S.havuz||[]).map(o=>{const d=o.duraklar[0];return{lat:+d.lat,lon:+d.lon,yazi:tl(o.ucret),is:o.id}}).concat(ben),cizgi:[]}}
