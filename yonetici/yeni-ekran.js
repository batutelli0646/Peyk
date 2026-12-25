// Telefon: Özet (Y01), Harita (Y02), Menü (Y10) ve iş ekranı (Y16). Yardımcılar mobil.js'te.
const YSEKIL={uyari:'M12 3l10 18H2zM12 10v5M12 18h.1',mesaj:'M4 4h16v12H9l-5 4z',belge:'M6 3h9l4 4v14H6zM9 12h7M9 16h7',isyeri:'M4 21V8l8-5 8 5v13zM9 21v-6h6v6',para:'M3 7h18v13H3zM3 7V4h13v3M16 13.5h.1',
  tel:'M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 2-2z',harita:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',adres:'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',tik:'M4 12l5 5L20 6',iptal:'M6 6l12 12M18 6L6 18'};
const ysim=(k,s=24)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="${YSEKIL[k]}"/></svg>`;
const telBag=(tel,ic,sinif)=>tel?`<a class="${sinif}" href="tel:${esc(String(tel).replace(/[^\d+]/g,''))}">${ic}</a>`:`<button class="${sinif}" disabled>${ic}</button>`;

// Y01 · açılış: seni bekleyen işler ve dört rakam
function anaEkran(){const l=S.siparis,bek=l.filter(o=>o.durum==='bekliyor').length,yol=l.filter(suren).length,kur=kuryeHepsi().filter(k=>k.onay),bugun=donemOzeti(l,g=>g===gunu(Date.now())),y=yapilacaklar(),n=(y.match(/class="yap /g)||[]).length;
  const kutu=(tab,v,a)=>`<button class="ozet-kutu" data-tab="${tab}"><b>${v}</b><small>${a}</small></button>`;
  return `<header><div><h1>Yönetim</h1><span class="sub">${n?n+' şey seni bekliyor':'Her şey yolunda'}</span></div><button class="ekle-d" data-a="alt" data-id="yeni">+ İş</button></header><main>${sonIslem()}${bildirimKutu()}${y||'<div class="card mut">Bekleyen bir işin yok.</div>'}
  <div class="ozet-kutular">${kutu('atama',yol,'yolda')}${kutu('atama',bek,'bekleyen')}${kutu('kurye',kur.filter(k=>k.musait).length,'müsait')}${kutu('rakam',bakiyeYaz(bugun.komisyon),'komisyon')}</div></main>`}

// Y10 · menü kutuları
function menuEkran(){const l=S.siparis,bek=l.filter(o=>o.durum==='bekliyor').length,yol=l.filter(suren).length,kur=kuryeHepsi(),son={};for(const m of S.mesaj)son[m.kullanici]=m;
  const yanit=Object.values(son).filter(m=>!m.destekten).length,ko=kur.filter(k=>!k.onay&&belgeTamam(k)).length,io=S.isletme.filter(i=>i.durum==='bekliyor').length,bugun=donemOzeti(l,g=>g===gunu(Date.now()));
  const k=(tab,sinif,ad,deger,ik,tur='tab')=>`<button class="karo ${sinif}" ${tur==='tab'?`data-tab="${tab}"`:`data-a="alt" data-id="${tab}"`}><b>${ad}</b>${deger!==''?`<strong>${deger}</strong>`:''}${ik?`<img src="../ikonlar/${ik}.svg" alt="">`:''}</button>`;
  return mgeri('Menü')+`<main><div class="bento">${k('atama','buyuk','İşler',bek+' bekliyor · '+yol+' yolda','koli')}${k('harita','','Harita','','harita')}${k('kurye','','Kuryeler',kur.filter(x=>x.onay).length,'kask')}
  ${k('para','','Para',bakiyeYaz(bugun.komisyon),'para')}${k('destek','','Destek',yanit+' yanıtsız','')}${k(ko?'kurye':'destek','','Onaylar',ko+io,'onay')}${k('ayar','','Fiyat ve ayar',tl(S.ayar.acilis),'')}
  ${k('rakam','','Rapor',bugun.teslim+' teslim','rapor')}${k('musteriler','','Müşteriler',S.profil.filter(p=>p.rol==='musteri'&&!p.silindi).length,'','alt')}</div>${k('yeni','genis','Yeni iş (telefonla gelen)','','','alt')}
  ${icNot()}${btn('cikis','Çıkış yap')}</main>`}

// Y02 · harita ve altında geciken iş
const beklemeSirasi=()=>S.siparis.filter(o=>o.durum==='bekliyor').sort((a,b)=>gecikme(b)-gecikme(a));
function enYakin(o){const d=duraklar(o)[0];if(!d?.lat)return null;
  const uygun=kuryeHepsi().filter(k=>k.onay&&k.musait&&(o.tur!=='oncelikli'||k.arac==='motor')&&(o.arac!=='araba'||k.arac==='araba')&&!S.siparis.some(x=>x.kurye===k.id&&suren(x)));
  return uygun.map(k=>{const y=(S.konumlar||[]).find(x=>x.kurye===k.id&&Date.now()-Date.parse(x.zaman)<6e5);return y&&{k,u:Math.hypot(y.lat-d.lat,(y.lon-d.lon)*.75)}}).filter(Boolean).sort((a,b)=>a.u-b.u)[0]?.k||null}
function haritaEkran(){const o=beklemeSirasi()[0],kur=kuryeHepsi().filter(k=>k.onay),yolda=kur.filter(k=>S.siparis.some(x=>x.kurye===k.id&&suren(x))),gec=beklemeSirasi().filter(x=>gecikme(x)>15).length;
  const d=o?duraklar(o)[0]:null;
  return mgeri('Harita')+`<main class="hmain"><div class="row hcip">${chip('Yolda '+yolda.length)}${chip('Boşta '+kur.filter(k=>k.musait&&!yolda.includes(k)).length)}${chip('Bekleyen '+beklemeSirasi().length)}${gec?chip('Geciken '+gec,1):''}</div><div id="cyer"></div>
  ${o?`<div class="card altkart"><div class="row"><div><b>#${o.id} · ${ilceler(o)}</b><span class="${gecikme(o)>15?'err':'mut'}">${Math.max(0,gecikme(o))} dk bekliyor · ${tl(o.ucret)}</span></div></div>${btn('enyakin',S.draft.yakin===o.id?'Emin misin? En yakına ata':'En yakına ata',1,o.id)}
  <div class="uclu">${btn('alt','Düzenle',0,'is:'+o.id)}${telBag(d?.tel,'Ara','btn')}${btn('iptal',S.draft.iptal===o.id?'Emin misin?':'İptal',0,o.id)}</div></div>`:'<div class="card mut">Bekleyen iş yok.</div>'}
  <div class="piller">${kur.map(k=>{const is=S.siparis.filter(x=>x.kurye===k.id&&suren(x));return git(is.length?'is:'+is[0].id:'k:'+k.id,`<b>${esc(k.ad)}</b><small>${is.length?is.map(x=>'#'+x.id).join(' '):k.musait?'Müsait':'Molada'}</small>`)}).join('')||'<span class="mut">Onaylı kurye yok.</span>'}</div></main>`}

// Y16 · tek iş: her şeye buradan müdahale
function isEkran(id){const o=S.siparis.find(x=>x.id===id);if(!o)return geri('İş #'+id)+`<main>${bos('İş bulunamadı.')}</main>`;
  const d=duraklar(o),ilk=d[0],son=d[d.length-1],acik=['bekliyor','kabul','alindi'].includes(o.durum),adim={bekliyor:1,kabul:2,alindi:3,teslim:4}[o.durum]||0,
    kurye=S.profil.find(p=>p.id===o.kurye),mus=S.profil.find(p=>p.id===o.musteri);
  const t=(ic,yazi,oz)=>`<button class="mud" ${oz}>${ysim(ic)}<span>${yazi}</span></button>`;
  const para_=(a,v,s='')=>`<div class="row"><span class="mut">${a}</span><b class="${s}">${v}</b></div>`;
  return `<header><button class="ikon" data-a="geri" aria-label="Geri">←</button><div style="flex:1"><h1>İş #${o.id}</h1><span class="sub">${DURUM[o.durum]} · ${zaman(o.olusturma)}</span></div></header><main>${sonIslem()}
  <div class="adimlar">${[0,1,2,3].map(i=>`<i class="${i<adim?'on':''}"></i>`).join('')}</div>
  <div class="card">${d.map((x,i)=>`<div class="yer ${i?'varis':''}"><i></i><div><b>${i?'Teslim':'Alım'} · ${esc(x.ilce)}</b><span class="mut">${esc(tamAdres(x))}</span><span class="mut">${esc([x.ad,x.tel].filter(Boolean).join(' · '))}</span>${x.bitis?`<span class="chip">${zaman(x.bitis)}</span>${kanit(x)}`:x.varis?'<span class="chip w">Kurye adreste</span>':''}</div></div>`).join('')}<span class="mut">${ozet(o)}</span></div>
  <div class="card kisi"><div class="row"><div><b>${esc(o.kurye_ad||'Kurye atanmadı')}</b><span class="mut">${kurye?(kurye.arac==='araba'?'Araba':'Motor')+(kurye.tel?' · '+esc(kurye.tel):''):'Havuzda bekliyor'}</span></div>${acik?`<button class="kucuk-d" data-a="isduzen" data-id="${id}">${kurye?'Değiştir':'Ata'}</button>`:''}</div></div>
  <div class="card">${para_('Müşteri öder',tl(o.ucret))}${para_('Komisyon',bakiyeYaz(o.komisyon))}${para_('Kuryeye kalan',tl(o.ucret-o.komisyon),'kalan')}</div>
  <b>Müdahale</b><div class="mudlar">${telBag(kurye?.tel,ysim('tel')+'<span>Kurye</span>','mud')}${telBag(ilk?.tel||mus?.tel,ysim('tel')+'<span>Gönderen</span>','mud')}${telBag(son?.tel,ysim('tel')+'<span>Alıcı</span>','mud')}
  ${t('mesaj','Mesaj',`data-a="alt" data-id="s:${o.kurye||o.musteri}"`)}${t('harita','İzle','data-tab="harita"')}${acik?t('para','Ücret',`data-a="isduzen" data-id="${id}"`)+t('adres','Adres',`data-a="isduzen" data-id="${id}"`):''}
  ${['kabul','alindi'].includes(o.durum)?t('tik',S.draft.tsay===o.id?'Emin misin?':'Teslim say',`data-a="teslimsay" data-id="${id}"`):''}${acik?t('iptal',S.draft.iptal===o.id?'Emin misin?':'İptal',`data-a="iptal" data-id="${id}"`):''}</div>
  ${acik&&S.draft.duzAc===id?`<div id="duzalan">${duzenleEkran(id).split('<main>')[1].replace('</main>','').replace(sonIslem(),'')}</div>`:''}</main>`}
