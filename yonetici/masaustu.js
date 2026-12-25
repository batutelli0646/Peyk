// Bilgisayar görünümü: iskelet, özet ve siparişler. Veriler ve işlemler telefon paneliyle aynıdır.
const PC=matchMedia('(min-width:1000px)');
const pcSinif=()=>document.body.classList.toggle('pc',PC.matches);
pcSinif();PC.addEventListener('change',()=>{pcSinif();draw(true)});
const TEL_SEKME=['duyuru','ozet','atama','kurye','destek','ayar','harita','para','rakam','menu','ara'];
const MENU=[['ozet','home','Özet'],['operasyon','map','Harita'],['siparisler','box','Siparişler'],['atama','plus','Yeni iş'],['kurye','user','Kuryeler'],['belge','list','Belgeler'],['musteri','isyeri','Müşteri'],['komisyon','wallet','Para'],['rapor','grafik','Rapor'],['destek','chat','Destek'],['ayar','ayar','Ayar']];
const kisiAd=id=>S.profil.find(p=>p.id===id)?.ad||'?';
const kuryeler=()=>S.profil.filter(p=>p.rol==='kurye'&&!p.silindi);
const tablo=(basliklar,satirlar,yok)=>`<div class="card tablo">${satirlar.length?`<table><thead><tr>${basliklar.map(b=>`<th>${b}</th>`).join('')}</tr></thead><tbody>${satirlar.map(s=>`<tr>${s.map(h=>`<td>${h}</td>`).join('')}</tr>`).join('')}</tbody></table>`:`<span class="mut">${yok}</span>`}</div>`;
const ac=(hedef,yazi)=>`<button data-a="alt" data-id="${hedef}">${yazi}</button>`;
const guzergah=o=>{const d=duraklar(o);return d.length?esc(d[0].ilce)+' → '+esc(d[d.length-1].ilce)+(d.length>2?' (+'+(d.length-2)+')':''):'-'};
const durumCip=o=>chip(DURUM[o.durum],o.durum==='bekliyor');
const siparisTablo=l=>tablo(['No','Tarih','Müşteri','Güzergâh','Tür','Kurye','Durum','Ücret',''],
  l.map(o=>['#'+o.id,zaman(o.olusturma),esc(o.gonderen||duraklar(o)[0]?.ad||kisiAd(o.musteri)),guzergah(o),esc(TUR[o.tur]||''),esc(o.kurye_ad||'—'),durumCip(o),`<b>${tl(o.ucret)}</b>`,ac('d:'+o.id,'Aç')]),'Kayıt yok.');
// son n günün her biri için bir sayı (en eskiden bugüne)
function gunluk(say,n=7){return Array.from({length:n},(_,i)=>{const g=gunu(Date.now()-(n-1-i)*86400000);return{g,v:say(g)}})}
const cizgi=l=>{const m=Math.max(1,...l.map(x=>x.v));return `<svg viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#12372A" stroke-width="2" vector-effect="non-scaling-stroke" points="${l.map((x,i)=>i*120/(l.length-1)+','+(31-x.v/m*28)).join(' ')}"/></svg>`};
const sayac=(ad,deger,alt,seri)=>`<div class="card"><span class="mut">${ad}</span><b>${deger}</b><span class="mut">${alt}</span>${seri?cizgi(seri):''}</div>`;

function pcOzet(){const l=S.siparis,tur=S.draft.donem||'gun',[[buAd,buUy],[onAd,onUy]]=donemler(tur),bu=donemOzeti(l,buUy),once=donemOzeti(l,onUy);
  const bekleyen=l.filter(o=>o.durum==='bekliyor'),yolda=l.filter(o=>['kabul','alindi'].includes(o.durum)),k=kuryeler().filter(x=>x.onay);
  const gelen=gunluk(g=>l.filter(o=>gunu(o.olusturma)===g).length),kom=gunluk(g=>donemOzeti(l,x=>x===g).komisyon),enCok=Math.max(1,...gelen.map(x=>x.v));
  const dikkat=[[bekleyen.length,'iş kurye bekliyor','operasyon'],[kuryeler().filter(x=>!x.onay&&belgeTamam(x)).length,'kurye onay bekliyor','belge'],[S.profil.filter(p=>p.silme_talebi&&!p.veri_silindi&&!p.saklandi&&!p.silinecek).length,'silinen hesap için karar','destek'],[S.isletme.filter(i=>i.durum==='bekliyor').length,'işletme onay bekliyor','musteri']].filter(x=>x[0]);
  const son={};for(const m of S.mesaj)son[m.kullanici]=m;const yanit=Object.values(son).filter(m=>!m.destekten).length;if(yanit)dikkat.push([yanit,'mesaj yanıt bekliyor','destek']);
  const secim=[['gun','Günlük'],['hafta','Haftalık'],['ay','Aylık']].map(([a,t])=>`<button class="btn ${a===tur?'p':''}" data-a="donem" data-id="${a}">${t}</button>`).join('');
  return `<div class="suz">${secim}${dikkat.map(([n,t,s])=>`<button class="btn uyari" data-tab="${s}">${n} ${t}</button>`).join('')}</div>
  <div class="kutu4">${sayac(buAd+': gelen iş',bu.gelen,onAd+': '+once.gelen,gelen)}${sayac('Bekleyen / yolda',bekleyen.length+' / '+yolda.length,'şu an')}${sayac('Müsait kurye',k.filter(x=>x.musait).length+' / '+k.length,'onaylı kuryeler')}${sayac(buAd+': komisyon',`<span class="vurgu">${bakiyeYaz(bu.komisyon)}</span>`,onAd+': '+bakiyeYaz(once.komisyon),kom)}</div>
  <div class="iki"><div class="card"><b>Son 7 günün iş sayısı</b><div class="sutunlar">${gelen.map(x=>`<div><b>${x.v||''}</b><i style="height:${x.v/enCok*80}%"></i>${x.g.slice(8)}.${x.g.slice(5,7)}</div>`).join('')}</div></div><div class="card mini"><b>Canlı harita</b><div id="cyer"></div></div></div>
  <div class="iki"><div class="sutun"><b>Son siparişler</b>${siparisTablo(l.slice().reverse().slice(0,10))}</div><div class="sutun"><div class="card">${row(buAd+': teslim',bu.teslim)}${row(buAd+': ciro',tl(bu.ciro))}${row(buAd+': iptal',bu.iptal)}${row(onAd+': ciro',tl(once.ciro))}</div>${acilKuryesiz().map(o=>`<div class="card"><b class="eksi">Acil iş: motorlu kurye yok</b><span class="mut">#${o.id} · ${tl(o.ucret)}</span></div>`).join('')}${bildirimKutu()}</div></div>`}

function pcSiparisler(){const f=S.draft.suz||'hepsi',l=S.siparis.slice().reverse(),grup={hepsi:['Tümü',()=>true],bekliyor:['Atama bekliyor',o=>o.durum==='bekliyor'],yolda:['Yolda',o=>['kabul','alindi'].includes(o.durum)],teslim:['Teslim edildi',o=>o.durum==='teslim'],iptal:['İptal',o=>o.durum==='iptal']};
  const sec=l.filter(grup[f][1]),n=S.draft.adet||50;
  return `<div class="suz">${Object.entries(grup).map(([a,[t,u]])=>`<button class="btn ${a===f?'p':''}" data-a="suz" data-id="${a}">${t} · ${l.filter(u).length}</button>`).join('')}</div>${siparisTablo(sec.slice(0,n))}${sec.length>n?btn('dahafazla','Daha fazla göster'):''}`}

function siparisAyrinti(id){const o=S.siparis.find(x=>x.id===id);if(!o)return geri('Sipariş')+`<main>${bos('Sipariş bulunamadı.')}</main>`;
  const islem=['bekliyor','kabul','alindi'].includes(o.durum)?`${duzenleDugme(o)}${o.durum!=='bekliyor'?btn('bitti','Teslim edildi olarak işaretle',1,o.id):''}${btn('iptal',S.draft.iptal===o.id?'Emin misin? Tekrar tıkla':'İşi iptal et',0,o.id)}`:'';
  return geri('Sipariş #'+id)+`<main><div class="iki"><div class="card">${rota(o)}<span class="mut">${ozet(o)}</span></div><div class="card">${row('Durum',DURUM[o.durum])}${row('Müşteri',esc(kisiAd(o.musteri)))}${row('Kurye',esc(o.kurye_ad||'Henüz yok'))}${row('Ücret',tl(o.ucret))}${row('Komisyon',bakiyeYaz(o.komisyon))}${row('Oluşturma',zaman(o.olusturma))}${o.teslim_zamani?row('Teslim',zaman(o.teslim_zamani)):''}${islem}</div></div></main>`}

function pcArama(){const q=String(val('pcq')).trim().toLocaleLowerCase('tr'),uy=s=>String(s||'').toLocaleLowerCase('tr').includes(q),no=q.replace('#','');
  const sip=q?S.siparis.filter(o=>String(o.id)===no||uy(o.gonderen)||uy(o.kurye_ad)||duraklar(o).some(d=>uy(d.ad)||uy(d.tel)||uy(d.ilce)||uy(d.adres))).reverse():[];
  const kisi=q?S.profil.filter(p=>!p.silindi&&(uy(p.ad)||uy(p.tel))):[];
  return geri('Arama: '+esc(q))+`<main><b>Kişiler</b>${tablo(['Ad','Telefon','Tür',''],kisi.slice(0,30).map(p=>[esc(p.ad),esc(p.tel||'-'),p.rol==='kurye'?'Kurye':p.rol==='musteri'?'Müşteri':'Yönetici',p.rol==='kurye'?ac('k:'+p.id,'Aç'):p.rol==='musteri'?ac('m:'+p.id,'İndirim'):'']),'Kişi bulunamadı.')}<b>Siparişler</b>${siparisTablo(sip.slice(0,50))}</main>`}

function pcKabuk(govde,sinif=''){const say={operasyon:S.siparis.filter(o=>o.durum==='bekliyor').length,belge:kuryeler().filter(x=>!x.onay&&belgeTamam(x)).length};
  const secili=S.alt.startsWith('d:')||S.alt.startsWith('is:')?'siparisler':S.alt.startsWith('k:')?'kurye':S.alt.startsWith('m:')?'musteri':S.tab,baslik={ozet:'Operasyon merkezi',operasyon:'Canlı operasyon',atama:'Yeni iş',belge:'Belge onayı',musteri:'Müşteriler',komisyon:'Komisyon',rapor:'Raporlar',ayar:'Ayarlar',kurye:'Kuryeler',siparisler:'Siparişler',destek:'Destek'}[secili]||'Yönetim';
  return `<div class="pk"><aside><div class="marka">${logo('#fff','#9ACD32',36)}</div>${MENU.map(([a,i,t])=>`<button data-tab="${a}" class="${a===secili?'on':''}">${ikon(i)}${t}${say[a]?`<span class="say">${say[a]}</span>`:''}</button>`).join('')}<button class="alta" data-a="cikis">${ikon('yasak')}Çıkış</button></aside>
  <div><div class="ust"><div><h1>${baslik}</h1><span>${new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long',timeZone:'Europe/Istanbul'})}</span></div><div class="ara"><input data-k="pcq" placeholder="Sipariş, kişi, telefon veya ilçe ara" value="${esc(val('pcq'))}" aria-label="Ara" autocomplete="peyk-kapali"><button class="btn" data-a="pcara">Ara</button><button class="btn" data-tab="atama">+ Yeni iş</button></div></div>
  <div class="govde ${sinif}">${govde}${secili==='ayar'?icNot():''}</div></div></div>`}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.k==='pcq'){e.target.blur();document.querySelector('[data-a=pcara]').click()}});
