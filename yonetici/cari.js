// Müşteriler ve işletmeler: iki sekme, işletme carisi, engelleme, günlük tekrarlar (telefon görünümü)
const DURUM_ISL={bekliyor:'Onay bekliyor',onayli:'Onaylı',red:'Reddedildi'};
const gunluk_=k=>(S.tekrarlar||[]).filter(t=>t.musteri===k);
const tekrarSatir=t=>{const d=t.veri.duraklar||[];return `<div class="row"><span>Her gün ${esc(t.saat.slice(0,5))} · ${esc(d[0]?.ilce||'')} → ${esc(d.at(-1)?.ilce||'')}${t.hata?`<br><span class="err">Son deneme açılamadı: ${esc(t.hata)}</span>`:''}</span>${btn('tekrarsil',S.draft.tsil===t.id?'Emin misin?':'Durdur',0,t.id)}</div>`};
const engelDugme=p=>btn('engel',S.draft.engel===p.id?'Emin misin? Tekrar dokun':p.engelli?'Engeli kaldır':'Müşteriyi engelle',0,p.id);
function isletmeOzet(k){const l=S.siparis.filter(o=>o.musteri===k),biten=l.filter(o=>o.durum==='teslim'),top=(x,f)=>x.reduce((t,o)=>t+f(o),0),
  veresiye=biten.filter(o=>o.veresiye),borc=veresiye.filter(o=>!o.tahsil_zamani).sort((a,b)=>new Date(a.teslim_zamani)-new Date(b.teslim_zamani)),
  yarin=gunu(Date.now()+86400000),acik=l.filter(o=>['bekliyor','kabul','alindi'].includes(o.durum));
  return{l,biten,borc,acik,alacak:top(borc,o=>o.ucret),odenen:top(veresiye.filter(o=>o.tahsil_zamani),o=>o.ucret),ciro:top(biten,o=>o.ucret),komisyon:top(biten,o=>o.komisyon),
    buAy:biten.filter(o=>gunu(o.teslim_zamani||o.olusturma).slice(0,7)===gunu(Date.now()).slice(0,7)),
    yarin:acik.filter(o=>o.planli&&gunu(o.planli)===yarin),tekrar:gunluk_(k)}}
function musteriEkran(){const sekme=S.draft.mtab||'m',q=String(val('mara')).toLocaleLowerCase('tr'),
  kisiler=S.profil.filter(p=>p.rol==='musteri'&&!p.silindi),isl=S.isletme.slice().sort((a,b)=>(a.durum==='bekliyor'?-1:0)-(b.durum==='bekliyor'?-1:0)||a.unvan.localeCompare(b.unvan,'tr'));
  const sekmeler=`<div class="secim cipler">${[['m','Müşteriler · '+kisiler.length],['i','İşletmeler · '+isl.length]].map(([k,t])=>`<button class="${k===sekme?'on':''}" data-a="mtab" data-id="${k}">${t}</button>`).join('')}</div>`;
  let ic;
  if(sekme==='i')ic=isl.map(i=>{const o=isletmeOzet(i.kullanici),y=o.yarin.length+o.tekrar.length;return `<div class="card"><div class="row"><b>${esc(i.unvan)}</b>${chip(DURUM_ISL[i.durum],i.durum!=='onayli')}</div>${row('Alacak',tl(o.alacak))}${row('Kargo',o.l.filter(x=>x.durum!=='iptal').length+' · süren '+o.acik.length)}${row('Yarın',y?y+' kargo':'yok')}${i.durum==='bekliyor'?`<div class="two">${btn('red','Reddet',0,i.kullanici)}${btn('isonay','Onayla',1,i.kullanici)}</div>`:''}${btn('alt','Cariyi aç',0,'isl:'+i.kullanici)}</div>`}).join('')||bos('Henüz işletme yok.');
  else{const l=kisiler.filter(p=>!q||(p.ad+' '+p.tel).toLocaleLowerCase('tr').includes(q));
    ic=`${field('mara','Ad veya telefon ara')}${btn('ara','Ara')}${l.slice(0,30).map(p=>{const is=S.siparis.filter(o=>o.musteri===p.id),t=gunluk_(p.id);return `<div class="card"><div class="row"><b>${esc(p.ad||'İsimsiz')}</b><span class="mut">${esc(p.tel||'')}</span></div>${S.isletme.some(i=>i.kullanici===p.id&&i.durum==='onayli')?chip('İşletme'):''}${p.engelli?chip('Engelli',1):''}${row('Gönderi',is.length)}${p.ozel_kalan>0?row('Özel indirim',(p.ozel_yuzde?'%'+p.ozel_yuzde:tl(p.ozel_tutar))+' · '+p.ozel_kalan+' gönderi')+(p.ozel_not?`<span class="mut">${esc(p.ozel_not)}</span>`:''):''}${t.map(tekrarSatir).join('')}${btn('alt',p.ozel_kalan>0?'İndirimi değiştir':'Özel indirim tanımla',0,'m:'+p.id)}${engelDugme(p)}</div>`}).join('')||bos('Müşteri bulunamadı.')}${l.length>30?`<span class="mut">${l.length-30} kişi daha var, aramayla daralt.</span>`:''}`}
  return geri('Müşteriler')+`<main>${sonIslem()}${sekmeler}${ic}</main>`}
function isletmeEkran(k){const i=S.isletme.find(x=>x.kullanici===k),geriD=t=>`<header><button class="ikon" data-a="alt" data-id="musteriler" aria-label="Geri">←</button><h1 style="flex:1">${t}</h1></header>`;
  if(!i)return geriD('İşletme')+`<main>${bos('İşletme bulunamadı.')}</main>`;
  const p=S.profil.find(x=>x.id===k)||{id:k},o=isletmeOzet(k),
    satir=x=>`<div class="yap"><div><b>#${x.id} · ${ilceler(x)}</b><span class="mut">${zaman(x.planli&&x.durum!=='teslim'?x.planli:x.teslim_zamani||x.olusturma)} · ${tl(x.ucret)} · ${x.durum==='teslim'?(x.veresiye?(x.tahsil_zamani?'ödendi':'ödenmedi'):'nakit'):DURUM[x.durum]}</span></div><button data-a="alt" data-id="is:${x.id}">Aç</button></div>`,
    tel=p.tel?`<a class="btn" href="tel:${esc(p.tel.replace(/[^\d+]/g,''))}">Ara</a>`:'';
  return geriD(esc(i.unvan))+`<main>${sonIslem()}<div class="card">${row('Durum',DURUM_ISL[i.durum])}${row('Yetkili',esc(p.ad||'-'))}${row('Telefon',esc(p.tel||'-'))}${row('Vergi no',esc(i.vergi_no))}${row('Vergi dairesi',esc(i.vergi_dairesi||'-'))}${tel}</div>
  <div class="card"><b>Cari</b>${row('Alacak ('+o.borc.length+' iş)',tl(o.alacak))}${o.borc.length?row('En eski',zaman(o.borc[0].teslim_zamani))+btn('tahsilis',S.draft.tahsil===k?'Parayı aldın mı? Tekrar dokun':'Ödeme alındı',1,k):''}${row('Bugüne kadar ödenen',tl(o.odenen))}${row('Teslim edilen',o.biten.length+' kargo · '+tl(o.ciro))}${row('Bu ay',o.buAy.length+' kargo · '+tl(o.buAy.reduce((t,x)=>t+x.ucret,0)))}${row('Komisyonumuz',bakiyeYaz(o.komisyon))}</div>
  <b>Yarın · ${o.yarin.length+o.tekrar.length}</b>${o.yarin.map(satir).join('')}${o.tekrar.length?`<div class="card">${o.tekrar.map(tekrarSatir).join('')}</div>`:''}${o.yarin.length+o.tekrar.length?'':bos('Yarın için kargo yok.')}
  <b>Süren ve planlı · ${o.acik.length}</b>${o.acik.map(satir).join('')||bos('Süren kargo yok.')}
  <b>Son hareketler</b>${o.biten.slice().reverse().slice(0,20).map(satir).join('')||bos('Henüz teslim yok.')}
  <div class="card">${btn('alt','Özel indirim',0,'m:'+k)}${engelDugme(p)}${i.durum==='onayli'?btn('red','İşletme onayını kaldır',0,k):btn('isonay','İşletmeyi onayla',1,k)}</div></main>`}
