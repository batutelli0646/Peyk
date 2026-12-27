// Telefon yönetici: giriş, ana ekran, bekleyenler, kuryeler, rapor. Bilgisayar görünümü değişmez.
const yres=(ad,w=44)=>`<img src="../ikonlar/${ad}.svg" alt="" width="${w}" height="${w}" draggable="false">`;
const ycizgi=d=>`<svg viewBox="0 0 24 24" width="66" height="66" fill="none" stroke="#12372A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const YCIZGI={tik:'M5 12.5l4.5 4.5L19 7.5',ara:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5'};
// boş ekran: yuvarlak içinde resim, başlık, kısa açıklama, varsa tek düğme
const ybos=(ik,baslik,metin,dugme='')=>`<div class="ybos"><i>${YCIZGI[ik]?ycizgi(YCIZGI[ik]):yres(ik,92)}</i><h2>${baslik}</h2><p>${metin}</p>${dugme}</div>`;

APP.giris=()=>{if(PC.matches)return pcGiris();
  return `<div class="ygiris"><div class="ust">${logo('#fff','#9ACD32',96)}<h1>peyk</h1><span class="chip">YÖNETİCİ</span></div>
  ${S.kayit?field('ad','Ad'):''}${field('eposta','E-posta','','type="email" autocomplete="email"')}${field('sifre','Şifre','',`type="password" autocomplete="${S.kayit?'new-password':'current-password'}"`)}
  ${S.hata?`<div class="err">${esc(S.hata)}</div>`:''}<button class="gir" data-a="giris">${S.kayit?'Kayıt ol':'Giriş yap'}</button><small>Yalnız yönetici hesabı girebilir</small><button class="mod" data-a="mod">${S.kayit?'Hesabım var':'Yeni hesap aç'}</button></div>`};

anaEkran=function(){const l=S.siparis,bugun=donemOzeti(l,g=>g===gunu(Date.now())),kur=kuryeHepsi().filter(k=>k.onay),n=bekleyenListe().length,ara=String(val('ara')).trim(),
    say=(v,a)=>`<span><b>${v}</b><small>${a}</small></span>`;
  return `<header class="yana">${logo('#12372A','#9ACD32',30)}<h1>Yönetim</h1></header><main><div class="ince-ara">${field('ara','İş no, isim ya da telefon','','type="search" placeholder="Ara: iş no, isim ya da telefon" aria-label="Ara"')}</div><div id="asonuc">${aramaSonuc()}</div><div class="evici" ${ara?'hidden':''}>
  <div class="yozet"><div class="row"><div><small>Bugün komisyon</small><strong>${tl(bugun.komisyon)}</strong></div><span class="chip">${new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'short',timeZone:'Europe/Istanbul'})}</span></div><div class="dort">${say(l.filter(o=>o.durum==='bekliyor').length,'bekliyor')}${say(l.filter(suren).length,'yolda')}${say(kur.filter(k=>k.musait).length+'/'+kur.length,'müsait kurye')}${say(bugun.teslim,'teslim')}</div></div>
  <button class="yserit" data-a="alt" data-id="bekleyen">${ycizgi(ZIL).replace(/66/g,'22').replace('#12372A','#9ACD32')}<b>${n?n+' iş seni bekliyor':'Seni bekleyen iş yok'}</b><i>›</i></button>
  ${bildirimKutu()}<div class="bento uclu3">${menuKutulari()}<button class="yeni-kutu" style="order:99" data-a="alt" data-id="yeni"><b>+</b>Yeni iş</button></div><span class="mut menu-ipucu">Yerini değiştirmek için kutuya basılı tut, sonra sürükle.</span>
  <div class="two"><button class="btn" data-a="alt" data-id="gizlilik">Gizlilik notu</button>${btn('cikis','Çıkış yap')}</div></div></main>`};

// bekleyen işler: iki grup, büyük kartlar, en altta son işlemi geri alma
function bekleyenEkran(){const l=bekleyenListe(),
  kart=([r,a,b,tur,hedef,yazi])=>{const no=hedef.startsWith('is:')?hedef.slice(3):'',o=no&&S.siparis.find(x=>x.id===+no),
    [ik,ad]=/Destek mesajı/.test(a)?['mesaj','Yanıtla']:/başvurusu/.test(a)?['belge','İncele']:/tahsilatı|borcu|Bakiye/.test(a)?['para',hedef==='para'?'Para ekranında gör':'Gör']:/puan/.test(a)?['uyari','Gör']:o?['uyari','İşi aç']:['belge',yazi],
    ac=`<button class="${o&&o.durum==='bekliyor'&&ad==='İşi aç'&&gecikme(o)>=15?'':'koyu-d'}" ${tur==='alt'?`data-a="alt" data-id="${hedef}"`:`data-tab="${hedef}"`}>${ad}</button>`,
    ata=o&&o.durum==='bekliyor'&&gecikme(o)>=15?`<button class="koyu-d" data-a="enyakin" data-id="${o.id}">${S.draft.yakin===o.id?'Emin misin?':'Kurye ata'}</button>`:'';
    return `<div class="card ybek ${r}"><div class="bas"><i>${ysim(ik,22)}</i><div><b>${a}</b><span class="mut">${b}</span></div></div><div class="tuslar2">${ata}${ac}</div></div>`},
  grup=(ad,x,c)=>x.length?`<h3 class="ygrup ${c}">${ad}</h3>${x.map(kart).join('')}`:'',
  son=(S.islemler||[]).find(i=>!i.geri);
  return geriBas('Seni<br>bekleyenler',l.length+' iş')+`<main>${grup('Hemen bak',l.filter(x=>x[0]==='k'),'k')}${grup('Gün içinde',l.filter(x=>x[0]!=='k'),'')}${l.length?'':ybos('tik','Her şey yolunda','Geciken iş, yanıtsız mesaj ya da bekleyen başvuru yok.')}
  ${son?`<div class="card ysonislem"><div><small>Son işlem</small><b>${esc(bitisik(son.metin))}</b></div><button data-a="gerial" data-id="${son.islem}">${S.draft.gerial===son.islem?'Emin misin?':'Geri al'}</button></div>`:''}</main>`}

// kuryeler: sayılar süzgeç, duruma göre gruplar, satıra dokununca kurye sayfası
kuryeEkran=function(){const f=S.draft.kf||'hepsi',hepsi=kuryeHepsi();
  if(!hepsi.length)return mgeri('Kuryeler')+`<main>${ybos('kask','Henüz kurye yok','Kurye uygulamasından kayıt olanlar onayın için buraya düşer.')}</main>`;
  const isi=k=>S.siparis.filter(o=>o.kurye===k.id),onayli=hepsi.filter(k=>k.onay),
    say={hepsi:hepsi.length,musait:onayli.filter(k=>k.musait&&!isi(k).some(suren)).length,borclu:hepsi.filter(k=>bakiye(k.id)<0).length,onay:hepsi.length-onayli.length},
    l=hepsi.filter(k=>f==='hepsi'||(f==='musait'?k.onay&&k.musait&&!isi(k).some(suren):f==='borclu'?bakiye(k.id)<0:!k.onay)),
    satir=k=>{const is=isi(k),s=is.filter(suren),b=bakiye(k.id);return `<div class="ksatir">${basHarfY(k.ad)}<button class="ad" data-a="alt" data-id="k:${k.id}"><b>${esc(k.ad)}</b><span class="mut">${s.length?s.map(o=>'#'+o.id).join(' ')+' · ':''}${is.filter(o=>o.durum==='teslim').length} teslim · ${k.arac==='araba'?'Araba':'Motor'}</span></button><b class="${b<0?'err':''}">${bakiyeYaz(b)}</b>${telBag(k.tel,ysim('tel',18),'yuv-y')}</div>`},
    grup=(ad,x)=>x.length?`<div class="card kgrup"><div class="row"><b>${ad}</b>${chip(x.length)}</div>${x.map(satir).join('')}</div>`:'',
    bekleyen=l.filter(k=>!k.onay),onl=l.filter(k=>k.onay),yolda=onl.filter(k=>isi(k).some(suren));
  return mgeri('Kuryeler',`<span class="sub">${hepsi.length} kayıtlı</span>`)+`<main><button class="btn" data-a="alt" data-id="karne">Kurye karnesi</button><div class="ksay">${[['hepsi','Hepsi'],['musait','Müsait'],['borclu','Borçlu'],['onay','Onay']].map(([k,t])=>`<button class="${k===f?'on':''}" data-a="kfiltre" data-id="${k}"><b>${say[k]}</b>${t}</button>`).join('')}</div>
  ${bekleyen.map(k=>`<div class="ksatir onaylik">${basHarfY(k.ad)}<button class="ad" data-a="alt" data-id="k:${k.id}"><b>${esc(k.ad)}</b><span class="mut">Onay bekliyor · ${belgeTamam(k)?'belgeler tamam':belgeler(k).length+'/5 belge'}</span></button><button class="incele" data-a="alt" data-id="k:${k.id}">İncele</button></div>`).join('')}
  ${grup('Yolda',yolda)}${grup('Müsait',onl.filter(k=>!yolda.includes(k)&&k.musait))}${grup('Molada',onl.filter(k=>!yolda.includes(k)&&!k.musait))}${l.length?'':bos('Bu süzgeçte kurye yok.')}</main>`};

// rapor: iki dönem yan yana, saat ısı haritası, günün birincileri
rakamEkran=function(){const l=S.siparis,tur=S.draft.donem||'gun',[[buAd,buUy],[onAd,onUy]]=donemler(tur),bu=donemOzeti(l,buUy),once=donemOzeti(l,onUy),bugunku=l.filter(o=>buUy(gunu(o.olusturma))),
    saatte=Array.from({length:24},(_,h)=>bugunku.filter(o=>+new Date(o.olusturma).toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Europe/Istanbul'})===h).length),en=Math.max(0,...saatte),
    say=f=>{const s={};for(const o of bugunku){const k=f(o);if(k)s[k]=(s[k]||0)+1}return Object.entries(s).sort((a,b)=>b[1]-a[1])[0]},ilce=say(o=>duraklar(o)[0]?.ilce),kurye=say(o=>o.durum==='teslim'&&o.kurye_ad),
    fark=(k,a,b)=>{const d=a-b,iyi=k==='iptal'?d<=0:d>=0,yazi=!d?'=':(d>0?'▲ ':'▼ ')+(k==='ciro'||k==='komisyon'?(b?'%'+Math.round(Math.abs(d)/b*100):tl(Math.abs(d))):Math.abs(d));return `<em class="${!d?'':iyi?'iyi':'kotu'}">${yazi}</em>`},
    satir=([t,k])=>{const f=k==='ciro'||k==='komisyon'?tl:x=>x;return `<div class="rsatir"><span>${t}</span><b>${f(bu[k])}</b><small>${f(once[k])}</small>${fark(k,bu[k],once[k])}</div>`},
    cipler=`<div class="secim cipler">${[['gun','Günlük'],['hafta','Haftalık'],['ay','Aylık']].map(([k,t])=>`<button class="${k===tur?'on':''}" data-a="donem" data-id="${k}">${t}</button>`).join('')}</div>`,
    bas=mgeri('Rapor',`<span class="sub">${new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',timeZone:'Europe/Istanbul'})}</span>`);
  if(tur==='gun'&&!bu.teslim&&!bu.gelen)return bas+`<main>${cipler}${ybos('rapor','Bugün henüz teslim yok','İlk teslimatla birlikte sayılar burada oluşur.')}</main>`;
  const kutu=(ik,a,v,n)=>`<div class="card ybirinci">${yres(ik)}<span class="mut">${a}</span><b>${v?esc(v[0]):'-'}</b><span class="mut">${v?v[1]+' '+n:''}</span></div>`;
  return bas+`<main>${cipler}<div class="card rtablo"><div class="rsatir bas"><span></span><b>${buAd}</b><small>${onAd}</small><em></em></div>${[['Komisyon','komisyon'],['Ciro','ciro'],['Gelen iş','gelen'],['Teslim','teslim'],['İptal','iptal']].map(satir).join('')}</div>
  <div class="card"><div class="row"><b>Saatlere göre iş</b>${en?chip('En yoğun '+String(saatte.indexOf(en)).padStart(2,'0')+':00'):''}</div><div class="isi">${saatte.map((v,h)=>`<i class="i${v?Math.max(1,Math.ceil(v/en*4)):0}" title="${h}:00 · ${v}">${String(h).padStart(2,'0')}</i>`).join('')}</div><span class="mut">Koyu kutu = o saatte daha çok iş</span></div>
  <div class="two">${kutu('harita','En yoğun ilçe',ilce,'iş')}${kutu('kask','En çok teslim',kurye,'teslim')}</div></main>`};

// duyuru yokken önce boş ekran; "Duyuru yaz" formu açar
const duyuruTum=duyuruEkran;
duyuruEkran=function(){if(!PC.matches&&!S.draft.dyaz&&!(S.duyurular||[]).length&&!(S.panolar||[]).some(p=>p.metin))
    return mgeri('Duyurular')+`<main>${ybos('duyuru','Henüz duyuru yok','Müşterilere ya da kuryelere ilk duyurunu yaz.',btn('dyaz','Duyuru yaz',1))}</main>`;
  return duyuruTum()};

const telSonEkran=APP.ekran,telSonIslem=APP.islem;
APP.ekran=()=>{if(!PC.matches&&S.alt==='bekleyen')return bekleyenEkran();return telSonEkran()};
APP.islem=async(a,id)=>{if(a==='aratemizle'){S.draft.ara='';return}
  if(a==='dyaz'){S.draft.dyaz=1;return}
  return telSonIslem(a,id)};
