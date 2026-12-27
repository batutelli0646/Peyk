// Müşteriler ve işletmeler: iki sekme, işletme carisi, engelleme, günlük tekrarlar (telefon görünümü)
const DURUM_ISL={bekliyor:'Onay bekliyor',onayli:'Onaylı',red:'Reddedildi'};
const cariEk=k=>(S.cari||[]).filter(h=>h.musteri===k&&!h.kapandi).reduce((t,h)=>t+h.tutar,0);
const CARI_AD={odeme:'Ödeme',ekle:'Borç eklendi',indirim:'İndirim'};
const gunluk_=k=>(S.tekrarlar||[]).filter(t=>t.musteri===k);
const tekrarSatir=t=>{const d=t.veri.duraklar||[];return `<div class="row"><span>Her gün ${esc(t.saat.slice(0,5))} · ${esc(d[0]?.ilce||'')} → ${esc(d.at(-1)?.ilce||'')}${t.hata?`<br><span class="err">Son deneme açılamadı: ${esc(t.hata)}</span>`:''}</span>${btn('tekrarsil',S.draft.tsil===t.id?'Emin misin?':'Durdur',0,t.id)}</div>`};
const engelDugme=p=>btn('engel',S.draft.engel===p.id?'Emin misin? Tekrar dokun':p.engelli?'Engeli kaldır':'Müşteriyi engelle',0,p.id);
function isletmeOzet(k){const l=S.siparis.filter(o=>o.musteri===k),biten=l.filter(o=>o.durum==='teslim'),top=(x,f)=>x.reduce((t,o)=>t+f(o),0),
  veresiye=biten.filter(o=>o.veresiye),borc=veresiye.filter(o=>!o.tahsil_zamani).sort((a,b)=>new Date(a.teslim_zamani)-new Date(b.teslim_zamani)),
  yarin=gunu(Date.now()+86400000),acik=l.filter(o=>['bekliyor','kabul','alindi'].includes(o.durum));
  return{l,biten,borc,acik,alacak:top(borc,o=>o.ucret)+cariEk(k),odenen:-top((S.cari||[]).filter(h=>h.musteri===k&&h.tur==='odeme'),h=>h.tutar),ciro:top(biten,o=>o.ucret),komisyon:top(biten,o=>o.komisyon),
    buAy:biten.filter(o=>gunu(o.teslim_zamani||o.olusturma).slice(0,7)===gunu(Date.now()).slice(0,7)),
    yarin:acik.filter(o=>o.planli&&gunu(o.planli)===yarin),tekrar:gunluk_(k)}}
function musteriEkran(){const sekme=S.draft.mtab||'m',q=String(val('mara')).toLocaleLowerCase('tr'),
  kisiler=S.profil.filter(p=>p.rol==='musteri'&&!p.silindi),isl=S.isletme.slice().sort((a,b)=>(a.durum==='bekliyor'?-1:0)-(b.durum==='bekliyor'?-1:0)||a.unvan.localeCompare(b.unvan,'tr'));
  const sekmeler=`<div class="secim cipler">${[['m','Müşteriler · '+kisiler.length],['i','İşletmeler · '+isl.length]].map(([k,t])=>`<button class="${k===sekme?'on':''}" data-a="mtab" data-id="${k}">${t}</button>`).join('')}</div>`;
  let ic;
  if(sekme==='i')ic=field('mara','Unvan, ad veya telefon ara')+btn('ara','Ara')+(isl.filter(i=>{const p=S.profil.find(x=>x.id===i.kullanici)||{};return !q||(i.unvan+' '+p.ad+' '+p.tel).toLocaleLowerCase('tr').includes(q)}).map(i=>{const o=isletmeOzet(i.kullanici),y=o.yarin.length+o.tekrar.length;return `<div class="card"><div class="row"><b>${esc(i.unvan)}</b>${chip(DURUM_ISL[i.durum],i.durum!=='onayli')}</div>${row('Alacak',tl(o.alacak))}${row('Kargo',o.l.filter(x=>x.durum!=='iptal').length+' · süren '+o.acik.length)}${row('Yarın',y?y+' kargo':'yok')}${i.durum==='bekliyor'?`<div class="two">${btn('red','Reddet',0,i.kullanici)}${btn('isonay','Onayla',1,i.kullanici)}</div>`:''}${btn('alt','Cariyi aç',0,'isl:'+i.kullanici)}</div>`}).join('')||bos(q?'İşletme bulunamadı.':'Henüz işletme yok.'));
  else{const l=kisiler.filter(p=>!q||(p.ad+' '+p.tel).toLocaleLowerCase('tr').includes(q));
    ic=`${field('mara','Ad veya telefon ara')}${btn('ara','Ara')}${l.slice(0,30).map(p=>{const is=S.siparis.filter(o=>o.musteri===p.id),t=gunluk_(p.id);return `<div class="card"><div class="row"><b>${esc(p.ad||'İsimsiz')}</b><span class="mut">${esc(p.tel||'')}</span></div>${S.isletme.some(i=>i.kullanici===p.id&&i.durum==='onayli')?chip('İşletme'):''}${p.engelli?chip('Engelli',1):''}${row('Gönderi',is.length)}${p.ozel_kalan>0?row('Özel indirim',(p.ozel_yuzde?'%'+p.ozel_yuzde:tl(p.ozel_tutar))+' · '+p.ozel_kalan+' gönderi')+(p.ozel_not?`<span class="mut">${esc(p.ozel_not)}</span>`:''):''}${t.map(tekrarSatir).join('')}${btn('alt','Müşteri kartı',0,'mk:'+p.id)}</div>`}).join('')||bos('Müşteri bulunamadı.')}${l.length>30?`<span class="mut">${l.length-30} kişi daha var, aramayla daralt.</span>`:''}`}
  if(sekme==='m'&&!kisiler.length&&!PC.matches)ic=ybos('musteri','Henüz müşteri yok','Müşteri uygulamasından kayıt olanlar burada listelenir.');
  return geri('Müşteriler')+`<main>${sonIslem()}${sekmeler}${ic}</main>`}
function isletmeEkran(k){const i=S.isletme.find(x=>x.kullanici===k),geriD=t=>`<header><button class="ikon" data-a="alt" data-id="musteriler" aria-label="Geri">←</button><h1 style="flex:1">${t}</h1></header>`;
  if(!i)return geriD('İşletme')+`<main>${bos('İşletme bulunamadı.')}</main>`;
  const p=S.profil.find(x=>x.id===k)||{id:k},o=isletmeOzet(k),
    satir=x=>`<div class="yap"><div><b>#${x.id} · ${ilceler(x)}</b><span class="mut">${zaman(x.planli&&x.durum!=='teslim'?x.planli:x.teslim_zamani||x.olusturma)} · ${tl(x.ucret)} · ${x.durum==='teslim'?(x.veresiye?(x.tahsil_zamani?'ödendi':'ödenmedi'):'nakit'):DURUM[x.durum]}</span></div><button data-a="alt" data-id="is:${x.id}">Aç</button></div>`,
    tel=p.tel?`<a class="btn" href="tel:${esc(p.tel.replace(/[^\d+]/g,''))}">Ara</a>`:'';
  return geriD(esc(i.unvan))+`<main>${sonIslem()}<div class="mhero borc"><span>Borcu</span><b>${tl(o.alacak)}</b><span>${o.borc.length} ödenmemiş iş${o.borc.length?' · en eski '+zaman(o.borc[0].teslim_zamani):''}</span>${o.alacak>0?btn('tahsilis',S.draft.tahsil===k?tl(o.alacak)+' aldın mı? Tekrar dokun':'Borcun tamamı alındı',1,k):''}</div><div class="card">${row('Durum',DURUM_ISL[i.durum])}${row('Yetkili',esc(p.ad||'-'))}${row('Telefon',esc(p.tel||'-'))}${row('Vergi no',esc(i.vergi_no))}${row('Vergi dairesi',esc(i.vergi_dairesi||'-'))}${tel}</div>
  <div class="card"><b>Cari işlem</b>${row('Alınan ödemeler',tl(o.odenen))}
  ${field('cr.tutar','Tutar (₺)','','inputmode="numeric"')}${field('cr.not','Not (isteğe bağlı)','','maxlength="100"')}<div class="uclu">${[['odeme','Ödeme al'],['ekle','Borç ekle'],['indirim','İndirim yap']].map(([t,a])=>btn('cari',S.draft.cariOnay===k+':'+t?'Emin misin?':a,0,k+':'+t)).join('')}</div></div>
  <div class="card">${row('Teslim edilen',o.biten.length+' kargo · '+tl(o.ciro))}${row('Bu ay',o.buAy.length+' kargo · '+tl(o.buAy.reduce((t,x)=>t+x.ucret,0)))}${row('Komisyonumuz',bakiyeYaz(o.komisyon))}${p.ozel_kalan>0?row('Özel indirim',(p.ozel_yuzde?'%'+p.ozel_yuzde:tl(p.ozel_tutar))+' · '+p.ozel_kalan+' gönderi kaldı')+(p.ozel_not?`<span class="mut">${esc(p.ozel_not)}</span>`:''):''}</div>
  ${btn('alt','Aylık ekstre',1,'eks:'+k)}
  <b>Cari geçmişi</b><div class="card">${(S.cari||[]).filter(h=>h.musteri===k).slice().reverse().slice(0,30).map(h=>row(CARI_AD[h.tur]+'<br><span class="mut">'+zaman(h.zaman)+(h.aciklama?' · '+esc(h.aciklama):'')+'</span>',(h.tutar<0?'−':'+')+tl(Math.abs(h.tutar)))).join('')||'<span class="mut">Henüz hareket yok.</span>'}</div>
  <b>Yarın · ${o.yarin.length+o.tekrar.length}</b>${o.yarin.map(satir).join('')}${o.tekrar.length?`<div class="card">${o.tekrar.map(tekrarSatir).join('')}</div>`:''}${o.yarin.length+o.tekrar.length?'':bos('Yarın için kargo yok.')}
  <b>Süren ve planlı · ${o.acik.length}</b>${o.acik.map(satir).join('')||bos('Süren kargo yok.')}
  <b>Son hareketler</b>${o.biten.slice().reverse().slice(0,20).map(satir).join('')||bos('Henüz teslim yok.')}
  <div class="card">${btn('alt','Özel indirim',0,'m:'+k)}${engelDugme(p)}${i.durum==='onayli'?btn('red','İşletme onayını kaldır',0,k):btn('isonay','İşletmeyi onayla',1,k)}</div></main>`}
