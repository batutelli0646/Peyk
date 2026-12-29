// İşler: bekleyen (havuz), aktif, tamamlanan ve iş ayrıntısı
const benimIs=()=>S.siparis.filter(o=>o.kurye===S.me.id);
const aktifler=()=>benimIs().filter(o=>['kabul','alindi'].includes(o.durum));
const bitenler=()=>benimIs().filter(o=>o.durum==='teslim');
const bul=id=>(S.havuz||[]).find(o=>o.id===id)||benimIs().find(o=>o.id===id);
const noktalar=o=>o.duraklar||duraklar(o).map(d=>{const i=S.ilce.find(x=>x.ad===d.ilce);return{...d,lat:d.lat??i?.lat,lon:d.lon??i?.lon,yaklasik:!d.lat,adresle:d.lat?'':d.adres+', '+d.ilce+', İstanbul'}});
const saat=t=>new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'});
const gunAdi=t=>new Date(t).toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'short',timeZone:'Europe/Istanbul'});
const alimZamani=o=>o.planli?zaman(o.planli):zaman(o.olusturma)+' siparişi';
// iş türü renkleri: [ad, zemin, yazı]
const TURLER={oncelikli:['Acil','#7A1F2B','#fff'],aynigun:['Aynı gün','#9ACD32','#12372A'],standart:['3 saat','#12372A','#fff'],ileri:['İleri tarih','#fff','#12372A']};
const turBilgi=t=>TURLER[t]||TURLER.standart;
const turRozet=t=>{const[ad,zemin,yazi]=turBilgi(t);return`<span class="rozet tur" style="background:${zemin};color:${yazi}">${ad}</span>`};
const rozet=o=>`<span class="rozetler">${turRozet(o.tur)}<span class="rozet ${o.arac}">${o.arac==='araba'?'Araba':'Motor'}</span></span>`;
const paket=o=>[o.agirlik+' kg’a kadar',o.arac==='motor'&&'en çok 40×40×40 cm',o.icerik,o.yukleme&&'Yükleme/boşaltma'].filter(Boolean).map(esc).join(' · ');
const adresYaz=d=>esc(d.bina!==undefined?tamAdres(d):d.adres+', '+d.ilce);
const noktaListe=(o,en=9)=>{const l=noktalar(o);return l.slice(0,en).map((d,i)=>`<div class="nokta ${d.bitis?'bitti':''}"><i>${d.bitis?'✓':i+1}</i><div><b>${adresYaz(d)}</b></div></div>`).join('')+(l.length>en?`<span class="mut">+${l.length-en} adres daha</span>`:'')};
const tahsil=o=>'Müşteriden tahsil edilecek tutar: '+tl(o.veresiye?0:o.ucret);
const kalan=o=>`<span class="kalan">Sana kalan ${tl(o.ucret-o.komisyon)}</span><span class="mut">${tahsil(o)}</span>`;

const sekmeler=()=>`<div class="sekme">${[['bekleyen','Bekleyen'],['onerilen','Önerilen'],['aktif','Aktif'],['biten','Tamamlanan']].map(([k,t])=>`<button class="${S.sekme===k?'on':''}" data-a="sekme" data-id="${k}">${t}${k==='onerilen'&&oneriSayisi()?' ('+oneriSayisi()+')':''}${k==='aktif'&&aktifler().length?' ('+aktifler().length+')':''}</button>`).join('')}</div>`;
const bitenKart=o=>`<div class="card biten"><div class="row"><b class="big2">${tl(net(o))}</b>${turRozet(o.tur)}</div><b>${ilceYolu(o)}</b><div class="row"><span class="mut">#${o.id}${o.teslim_zamani?' · teslim '+saat(o.teslim_zamani):''}</span><button class="hap" data-a="alt" data-id="is:${o.id}">Ayrıntı ›</button></div></div>`;
function gonderiEkran(){
  // açık iş ekranı ve haritalar kendi başlığıyla (ya da başlıksız, tam ekran) gelir
  if(S.sekme==='aktif'&&acikIs())return S.adimHarita?`<main class="harita">${isPaneli(acikIs())}</main>`:adimEkran(acikIs());
  const harita=S.sekme==='bekleyen'&&S.harita&&S.me.musait;
  if(harita)return `<main class="harita">${havuzHarita()}</main>`;
  let g='',alt='';
  if(S.sekme==='bekleyen'){
    alt=S.me.musait?(S.havuz||[]).length+' açık iş':'';
    g=S.me.musait?havuzListe():bosDurum('saat','Çalışıyor durumunda değilsin','Çevrimdışıyken açık işleri göremez, başvuramazsın.',btn('musait','Çalışmaya devam et',1));
  }else if(S.sekme==='onerilen'){alt='Yoluna ve hedefine göre';
    g=S.me.musait?oneriListe():bosDurum('saat','Çalışıyor durumunda değilsin','Çevrimdışıyken öneri gösterilmez.',btn('musait','Çalışmaya devam et',1));
  }else if(S.sekme==='aktif'){alt=aktifler().length?'En az süresi kalan üstte':'Aktif';
    g=isListesi()||bosDurum('box','Üzerinde aktif iş yok','Aldığın işler burada görünür.')}
  else{alt='Tamamlanan';let gun='';g=bitenler().slice().sort((a,b)=>new Date(b.teslim_zamani)-new Date(a.teslim_zamani)).map(o=>{const t=gunAdi(o.teslim_zamani||o.olusturma),b=t===gun?'':`<h3 class="gunbas">${t}</h3>`;gun=t;return b+bitenKart(o)}).join('')||bosDurum('tik','Henüz tamamlanan iş yok','Teslim ettiğin işler burada birikir.')}
  return ust('İşler',alt)+`<main class="is">${ehliyetUyari()}${sekmeler()}${g}</main><div class="yuzen">${S.sekme==='bekleyen'&&S.me.musait?yuvarlak('gorunum','harita','Haritada gör'):'<span></span>'}${anahtar()}</div>${hedefPencere()}`}
const yol=d=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(d.lat&&!d.yaklasik?d.lat+','+d.lon:d.adres+', '+d.ilce+', İstanbul');
const ucretler=o=>`${row('Teslimat ücreti',tl(o.ucret))}${o.bekleme?row('İçindeki bekleme ücreti',tl(o.bekleme)):''}${(k=>row('Komisyon',(k<0?'+':'−')+tl(Math.abs(k))))(o.komisyon-(o.guvence||0)-(o.bildirim_ucret||0))}${o.guvence+o.bildirim_ucret>0?row('Güvence ve bildirim (Peyk)','−'+tl(o.guvence+o.bildirim_ucret)):''}${o.kopru?row('Köprü (sana kalır)',tl(o.kopru)):''}${row('Sana kalan',tl(o.ucret-o.komisyon))}${!o.ucret&&!o.veresiye?row('Nakit alma','Ücretsiz gönderi: payın bakiyene eklenir'):o.veresiye?row('Nakit alma','İşletme hesabı: payın bakiyene eklenir'):row('Nakdi ödeyen',o.odeyen==='alici'?'Alıcı (teslimde)':'Gönderen (alımda)')}`;
function ayrinti(id){const o=bul(id),kapat='data-a="geri"';
  if(!o)return ust('İş ayrıntısı','',{geri:kapat})+`<main>${bosDurum('iptal','Bu iş artık açık değil','Açık işler listesinden başka bir iş seçebilirsin.',btn('anagit','Açık işlere dön',1,'bekleyen'))}</main>`;
  const l=noktalar(o),acik=!!o.duraklar,m=mesafe(o);
  return ust(tl(o.ucret),'Gönderi #'+o.id+' · '+turBilgi(o.tur)[0]+' · '+(o.arac==='araba'?'Araba':'Motor'),{geri:kapat,sag:turRozet(o.tur)})+`<main><div id="yer" class="ufak"></div><div class="card">${ucretler(o)}<span class="mut">${paket(o)}</span><span class="mut">Alım: ${alimZamani(o)}</span></div>
  ${rotaHata?`<span class="err">${rotaHata}</span>`:''}<div class="card">${l.map((d,i)=>`<div class="nokta ${d.bitis?'bitti':''}"><i>${d.bitis?'✓':i+1}</i><div><b>${adresYaz(d)}</b>${d.bitis?'':mesafeNotu(m,i)}${d.talimat?`<span>Not: ${esc(d.talimat)}</span>`:''}${d.bitis?`<span class="mut">${i?'Teslim':'Alım'}: ${zaman(d.bitis)}</span>${kanit(d)}`:''}</div></div>`).join('')}</div>
  ${acik?`<span class="mut">Kapı numaraları ve telefonlar iş sana atanınca açılır.</span>${btn('basvur','İşi al',1,o.id)}`:''}</main>`}
function haritaBilgi(){const ben=S.konum?[{...S.konum,yazi:'Sen',ben:1}]:[];
  if(S.alt.startsWith('is:')){const o=bul(+S.alt.slice(3));if(!o)return;const l=noktalar(o).filter(d=>d.lat);
    return{ad:S.alt,imler:l.map((d,i)=>({lat:+d.lat,lon:+d.lon,yazi:String(i+1)})).concat(ben),cizgi:rotaCizgisi(o)}}
  if(S.tab==='rotam')return rotaHaritasi(ben);
  if(S.tab==='isler'&&S.sekme==='aktif'){const o=acikIs();if(!o||!S.adimHarita)return;const l=noktalar(o).filter(d=>d.lat);
    return{ad:'aktif:'+o.id,imler:l.map((d,i)=>({lat:+d.lat,lon:+d.lon,yazi:String(i+1)})).concat(ben),cizgi:rotaCizgisi(o),alt:200}}
  return havuzHaritaBilgi(ben)}
