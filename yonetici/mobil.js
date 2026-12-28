// Telefon görünümü: kutu menü + yapılacaklar, harita, rakamlar, iş panosu, kuryeler, kasa, telefonla iş.
// Bilgisayar görünümü (PC) bu dosyadan etkilenmez.
const suren=o=>['kabul','alindi'].includes(o.durum);
const bugunMu=t=>t&&gunu(t)===gunu(Date.now());
const kuryeHepsi=()=>S.profil.filter(p=>p.rol==='kurye'&&!p.silindi);
const alacakli=()=>S.isletme.map(i=>{const l=S.siparis.filter(o=>o.musteri===i.kullanici&&o.veresiye&&o.durum==='teslim'&&!o.tahsil_zamani);return{i,l,tutar:l.reduce((t,o)=>t+o.ucret,0)+cariEk(i.kullanici)}}).filter(x=>x.tutar>0);
const gecikme=o=>Math.floor((Date.now()-(o.planli?Date.parse(o.planli)-3600000:Date.parse(o.olusturma)))/60000);
// yöneticinin verdiği işi kurye 5 dakikadır açmadıysa
const gormedi=o=>suren(o)&&o.atandi&&!o.gordu&&Date.now()-Date.parse(o.atandi)>=5*60000;
const gorduCip=o=>!o.atandi||!suren(o)?'':o.gordu?'<span class="chip gordu">Gördü ✓</span>':`<span class="chip w">${gormedi(o)?'5 dakikadır açmadı':'Henüz görmedi'}</span>`;
const ilceler=o=>{const d=duraklar(o);return d.length?esc(d[0].ilce)+' → '+esc(d[d.length-1].ilce):'-'};
const git=(hedef,yazi,sinif='')=>`<button class="${sinif}" data-a="alt" data-id="${hedef}">${yazi}</button>`;
const mgeri=(t,sag='')=>`<header><div><h1>${t}</h1></div>${sag||logo(APP.logo[0],APP.logo[1],28)}</header>`;

// 1 · yapılacaklar
function bekleyenListe(){const son={};for(const m of S.mesaj)son[m.kullanici]=m;const l=olayListesi();
  for(const o of acilKuryesiz())l.push(['k','Acil iş: motorlu kurye yok','#'+o.id+' · '+ilceler(o)+' · '+tl(o.ucret),'alt','is:'+o.id,'Gör']);
  for(const o of S.siparis.filter(o=>o.durum==='bekliyor'&&gecikme(o)>=15))l.push(['k',gecikme(o)+' dakikadır alınmadı','#'+o.id+' · '+ilceler(o)+' · '+tl(o.ucret),'alt','is:'+o.id,'Ata']);
  for(const o of S.siparis.filter(gormedi))l.push(['k',esc(o.kurye_ad||'Kurye')+' işi açmadı','#'+o.id+' · '+Math.floor((Date.now()-Date.parse(o.atandi))/60000)+' dakika oldu','alt','is:'+o.id,'Ata']);
  for(const m of Object.values(son).filter(m=>!m.destekten))l.push(['k','Destek mesajı',esc((S.profil.find(p=>p.id===m.kullanici)?.ad||'?')+': '+m.metin.slice(0,40)),'alt','s:'+m.kullanici,'Yanıtla']);
  for(const k of kuryeHepsi().filter(k=>!k.onay&&belgeTamam(k)))l.push(['s','Kurye başvurusu',esc(k.ad)+' · belgeler tamam','alt','k:'+k.id,'İncele']);
  for(const k of kuryeHepsi().filter(k=>ehliyetKalan(k)!==null&&ehliyetKalan(k)<=30))l.push(['s',ehliyetBitti(k)?'Sürücü belgesi süresi doldu':'Sürücü belgesi bitiyor',esc(k.ad)+' · '+ehliyetDurum(k),'alt','k:'+k.id,'Gör']);
  for(const i of S.isletme.filter(i=>i.durum==='bekliyor'))l.push(['s','İşletme başvurusu',esc(i.unvan),'alt','isl:'+i.kullanici,'İncele']);
  for(const p of S.profil.filter(p=>p.silme_talebi&&!p.veri_silindi&&!p.saklandi&&!p.silinecek))l.push(['s','Silinen hesap: karar ver',esc(p.ad),'sekme','destek','Gör']);
  for(const k of kuryeHepsi().filter(k=>bakiye(k.id)<0))l.push(['s',bakiye(k.id)<=-80?'Bakiye sınıra yaklaştı':'Komisyon borcu',esc(k.ad)+' · '+tl(-bakiye(k.id)),'alt','k:'+k.id,'Gör']);
  for(const p of (S.puan||[]).filter(p=>p.yildiz<=2&&Date.now()-Date.parse(p.zaman)<3*864e5))l.push(['k','Düşük puan · '+p.yildiz+'★',esc((S.profil.find(x=>x.id===p.kurye)?.ad||'?')+(p.yorum?': '+p.yorum.slice(0,40):'')),'alt','k:'+p.kurye,'Gör']);
  const a=alacakli();if(a.length)l.push(['y','İşletme tahsilatı',a.length+' işletme · '+tl(a.reduce((t,x)=>t+x.tutar,0)),'sekme','para','Gör']);
  return l}
function yapilacaklar(){return bekleyenListe().map(([r,a,b,tur,hedef,yazi])=>`<div class="yap ${r}"><div><b>${a}</b><span class="mut">${b}</span></div><button ${tur==='alt'?`data-a="alt" data-id="${hedef}"`:`data-tab="${hedef}"`}>${yazi}</button></div>`).join('')}

const icNot=()=>`<details class="card"><summary>Gizlilik ve veri güvenliği notu</summary>${metinKarti(METIN.yonetici)}</details>`;
// 3 · rakam paneli
function rakamEkran(){const l=S.siparis,tur=S.draft.donem||'gun',[[buAd,buUy],[onAd,onUy]]=donemler(tur),bu=donemOzeti(l,buUy),once=donemOzeti(l,onUy),fark=bu.komisyon-once.komisyon,
  bugunku=l.filter(o=>buUy(gunu(o.olusturma))),saatler=Array.from({length:24},(_,h)=>bugunku.filter(o=>+new Date(o.olusturma).toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Europe/Istanbul'})===h).length),en=Math.max(1,...saatler),
  say=(f)=>{const s={};for(const o of bugunku){const k=f(o);if(k)s[k]=(s[k]||0)+1}return Object.entries(s).sort((a,b)=>b[1]-a[1])[0]},ilce=say(o=>duraklar(o)[0]?.ilce),kurye=say(o=>o.durum==='teslim'&&o.kurye_ad),
  kutu=(a,v,b)=>`<div class="card"><span class="mut">${a}</span><b class="big">${v}</b><span class="mut">${onAd}: ${b}</span></div>`;
  return mgeri('Rakamlar')+`<main><div class="secim cipler">${[['gun','Günlük'],['hafta','Haftalık'],['ay','Aylık']].map(([k,t])=>`<button class="${k===tur?'on':''}" data-a="donem" data-id="${k}">${t}</button>`).join('')}</div>
  <div class="mhero"><span>${buAd}: komisyon</span><b>${bakiyeYaz(bu.komisyon)}</b><span>${{'Dün':'Düne','Geçen hafta':'Geçen haftaya','Geçen ay':'Geçen aya'}[onAd]} göre ${fark<0?tl(-fark)+' az':tl(fark)+' fazla'}</span></div>
  <div class="two">${kutu('Ciro',tl(bu.ciro),tl(once.ciro))}${kutu('Teslim',bu.teslim,once.teslim)}</div><div class="two">${kutu('Gelen iş',bu.gelen,once.gelen)}${kutu('İptal',bu.iptal,once.iptal)}</div>
  <div class="card"><b>Saatlere göre iş</b><div class="saatler">${saatler.map((v,h)=>`<i title="${h}:00 · ${v}" style="height:${Math.round(v/en*100)}%"></i>`).join('')}</div><div class="row mut"><span>00</span><span>12</span><span>23</span></div></div>
  <div class="card">${row('En yoğun ilçe',ilce?esc(ilce[0])+' · '+ilce[1]:'-')}${row('En çok teslim',kurye?esc(kurye[0])+' · '+kurye[1]:'-')}</div></main>`}

// arama: iş numarası, isim, telefon, ilçe ya da adres
function aramaSonuc(){const q=String(val('ara')).trim().toLocaleLowerCase('tr');if(!q)return '';
  const no=q.replace(/^#/,''),rakam=/^[\d\s+()#-]+$/.test(q)?q.replace(/\D/g,'').replace(/^90/,'0'):'',uy=s=>String(s||'').toLocaleLowerCase('tr').includes(q),tel=s=>rakam.length>=4&&String(s||'').replace(/\D/g,'').includes(rakam);
  const isler=S.siparis.filter(o=>String(o.id)===no||uy(o.gonderen)||uy(o.kurye_ad)||duraklar(o).some(d=>uy(d.ad)||tel(d.tel)||uy(d.ilce)||uy(d.adres))).reverse(),
    kisi=S.profil.filter(p=>!p.silindi&&p.rol!=='yonetici'&&(uy(p.ad)||tel(p.tel)));
  const satir=(a,b,hedef)=>`<div class="yap"><div><b>${a}</b><span class="mut">${b}</span></div><button data-a="alt" data-id="${hedef}">Aç</button></div>`;
  return (isler.length?`<b>İşler · ${isler.length}</b>`+isler.slice(0,30).map(o=>satir('#'+o.id+' · '+ilceler(o),DURUM[o.durum]+' · '+tl(o.ucret)+' · '+esc(o.gonderen||duraklar(o)[0]?.ad||''),'is:'+o.id)).join(''):'')
    +(kisi.length?`<b>Kişiler · ${kisi.length}</b>`+kisi.slice(0,20).map(p=>satir(esc(p.ad),(p.rol==='kurye'?'Kurye':'Müşteri')+' · '+esc(p.tel||'-'),(p.rol==='kurye'?'k:':'mk:')+p.id)).join(''):'')
    ||(PC.matches?bos('Sonuç yok.'):ybos('ara','Sonuç bulunamadı','İş numarasını, adı ya da telefonu kontrol et.',btn('aratemizle','Aramayı temizle',1)))}
const aramaKutu=()=>field('ara','İş no, isim ya da telefon','','type="search"');

// 4 · iş panosu
function panoEkran(){const l=S.siparis.slice().reverse(),sut=(ad,liste)=>`<section class="sutun-m"><div class="row"><b>${ad}</b>${chip(liste.length)}</div>${liste.slice(0,S.draft.adet||20).map(isSatiri).join('')||'<span class="mut">İş yok.</span>'}${liste.length>(S.draft.adet||20)?btn('dahafazla','Daha fazla'):''}</section>`;
  return mgeri('İş panosu')+`<main>${sonIslem()}<div class="pano">${sut('Bekleyen',l.filter(o=>o.durum==='bekliyor'))}${sut('Yolda',l.filter(suren))}${sut('Bugün biten',l.filter(o=>o.durum==='teslim'&&bugunMu(o.teslim_zamani)||o.durum==='iptal'&&bugunMu(o.olusturma)))}</div><span class="mut" style="text-align:center">Sütunlar arasında yana kaydır</span></main>`}

// 5 · kurye merkezli
function kuryeEkran(){const f=S.draft.kf||'hepsi',l=kuryeHepsi().filter(k=>f==='hepsi'||(f==='musait'?k.onay&&k.musait:bakiye(k.id)<0));
  return mgeri('Kuryeler · '+kuryeHepsi().length)+`<main>${sonIslem()}<div class="secim cipler">${[['hepsi','Hepsi'],['musait','Müsait'],['borclu','Borçlu']].map(([k,t])=>`<button class="${k===f?'on':''}" data-a="kfiltre" data-id="${k}">${t}</button>`).join('')}</div>
  ${l.map(k=>{const is=S.siparis.filter(o=>o.kurye===k.id),b=bakiye(k.id),durum=!k.onay?'Onay bekliyor':is.some(suren)?'Yolda':k.musait?'Müsait':'Molada';
    return bolum('kr:'+k.id,`<i class="avatar">${esc((k.ad||'?').trim().charAt(0).toLocaleUpperCase('tr'))}</i>${esc(k.ad)}`,`${k.tel?`<a class="btn" href="tel:${esc(k.tel.replace(/[^\d+]/g,''))}">Ara</a>`:''}${kuryeKart(k)}`,`${durum}<br>${is.filter(o=>o.durum==='teslim').length} teslim · ${bakiyeYaz(b)}`,!k.onay&&belgeTamam(k))}).join('')||bos('Kurye yok.')}</main>`}

// 8 · kasa
function paraEkran(){const hafta=donemOzeti(S.siparis,donemler('hafta')[0][1]),al=alacakli(),borc=kuryeHepsi().filter(k=>bakiye(k.id)<0),ode=kuryeHepsi().filter(k=>bakiye(k.id)>0),
  t=al.reduce((x,a)=>x+a.tutar,0)-borc.reduce((x,k)=>x+bakiye(k.id),0),satir=(a,b,d,r)=>`<div class="yap ${r}"><div><b>${a}</b><span class="mut">${b}</span></div>${d}</div>`;
  return mgeri('Para')+`<main>${sonIslem()}<div class="mhero"><span>Bu hafta komisyon</span><b>${bakiyeYaz(hafta.komisyon)}</b><span>ciro ${tl(hafta.ciro)} · ${hafta.teslim} teslim</span></div>
  <b>Alınacaklar · ${tl(t)}</b>${al.map(({i,l,tutar})=>satir(esc(i.unvan),l.length+' iş · '+tl(tutar)+(l.length?' · en eski '+zaman(l[0].teslim_zamani):''),btn('tahsilis',S.draft.tahsil===i.kullanici?'Aldın mı?':'Ödeme alındı',0,i.kullanici),'y')).join('')}${borc.map(k=>satir(esc(k.ad),'Komisyon borcu',git('k:'+k.id,tl(-bakiye(k.id))),'k')).join('')||(al.length?'':bos('Alacak yok.'))}
  <b>Kuryelere ödenecek · ${tl(ode.reduce((x,k)=>x+bakiye(k.id),0))}</b>${ode.map(k=>satir(esc(k.ad),'Bakiye',git('k:'+k.id,tl(bakiye(k.id))),'s')).join('')||bos('Ödeme yok.')}</main>`}

// 10 · telefonla iş girişi
const yeniP=(tur)=>{const f=S.draft.y||{},d=k=>({adres:mahEkle(f[k]?.mahalle,f[k==='a'?'a1':'a2']),ilce:f[k]?.ilce||''});
  return{arac:tur==='oncelikli'?'motor':f.arac||'motor',tur,planli:tur==='ileri'&&f.planli?f.planli+':00+03:00':'',duraklar:[{...d('a'),ad:f.who||'',tel:f.gtel||''},{...d('b'),tel:f.alici||''}]}};
let fiyatIz='',fiyatlar={};
// yeni iş formu: telefonda ayrı sayfa, bilgisayarda "Yeni iş" sekmesi
const yeniAcik=()=>S.alt==='yeni'||PC.matches&&S.tab==='atama'&&!S.alt;
async function fiyatBak(){const f=S.draft.y||{};if(!yeniAcik()||!f.a?.ilce||!f.b?.ilce)return;const iz=JSON.stringify([f.a.ilce,f.b.ilce,f.arac,f.planli]);if(iz===fiyatIz)return;fiyatIz=iz;fiyatlar={};
  await Promise.all(['standart','oncelikli','aynigun',...(f.planli?['ileri']:[])].map(async t=>{const r=await sb.rpc('hesapla',{p:yeniP(t)});if(!r.error)fiyatlar[t]=r.data.ucret}));
  // ekran yeniden çizilmez: açık tarih seçici ya da yazılan kutu kapanmasın
  if(iz===fiyatIz)for(const b of document.querySelectorAll('.hizlar button'))b.querySelector('b').textContent=fiyatlar[b.dataset.id]?tl(fiyatlar[b.dataset.id]):'—'}
function eskiMusteri(){const tel=S.draft.y?.gtel||'';if(tel.length<10)return null;return S.siparis.slice().reverse().map(o=>duraklar(o)[0]).find(d=>d&&d.tel===tel)}
function yeniEkran(){const f=S.draft.y||{},tur=f.tur||'standart',es=eskiMusteri(),kur=kuryeHepsi().filter(k=>k.onay&&k.musait);
  return geri('Yeni iş')+`<main>${sonIslem()}<div class="two">${field('y.gtel','Gönderici telefonu','','inputmode="tel"')}${field('y.who','Firma veya kişi')}</div>
  ${es&&f.a1!==es.adres?`<div class="yap y"><div><b>${esc(es.ad||'Daha önce aradı')}</b><span class="mut">${esc(tamAdres(es))}</span></div><button data-a="doldur">Doldur</button></div>`:''}
  <div class="two">${pick('y.a.ilce','Alım ilçesi')}${pickMah('y.a.mahalle',val('y.a.ilce'))}</div>${field('y.a1','Alım adresi')}
  <div class="two">${pick('y.b.ilce','Teslim ilçesi')}${pickMah('y.b.mahalle',val('y.b.ilce'))}</div>${field('y.a2','Teslim adresi')}
  <div class="two">${field('y.alici','Alıcı telefonu','','inputmode="tel"')}${sec('y.arac','Araç',[['motor','Motor'],['araba','Araba']],'motor')}</div>
  <b>Hız</b><div class="hizlar">${[['oncelikli','Acil'],['standart','3 saat'],['aynigun','Aynı gün'],['ileri','İleri tarih']].map(([k,t])=>`<button class="${k===tur?'on':''}" data-a="hiz" data-id="${k}"><span>${t}</span><b>${fiyatlar[k]?tl(fiyatlar[k]):'—'}</b></button>`).join('')}</div>${tur==='ileri'?field('y.planli','Alım günü ve saati','','type="datetime-local"'):''}
  <div class="two">${sec('y.kurye','Kurye',[['','Havuza at'],...kur.filter(k=>tur!=='oncelikli'||k.arac==='motor').map(k=>[k.id,esc(k.ad)])],'')}${field('y.ucret','Ücret (boşsa otomatik)','','inputmode="numeric"')}</div>
  ${btn('ekle','İşi oluştur',1)}</main>`}

const masaEkran=APP.ekran,masaIslem=APP.islem,masaSonra=APP.sonra;
const masaDegisti=APP.degisti;
APP.degisti=()=>{const e=$('asonuc');if(!PC.matches&&e&&!S.alt){const q=String(val('ara')).trim();e.innerHTML=aramaSonuc();document.querySelectorAll('.evici').forEach(x=>x.hidden=!!q)}if(yeniAcik())fiyatBak();masaDegisti&&masaDegisti()};
APP.ekran=()=>{if(PC.matches)return masaEkran();
  if(S.alt==='harita'){S.alt='';S.tab='harita'}
  if(S.alt==='yeni')return yeniEkran();
  if(S.alt==='karne')return karneEkran();
  if(S.tab==='duyuru'&&!S.alt)return menuyeDon(duyuruEkran());
  if(S.alt.startsWith('isl:'))return isletmeEkran(S.alt.slice(4));
  if(S.alt.startsWith('mk:')){const i=S.alt.slice(3);return rBas(esc(S.profil.find(p=>p.id===i)?.ad||'Müşteri'),'musteriler')+`<main>${sonIslem()}${musteriKartIc(i)}</main>`}
  if(S.alt.startsWith('eks:')){const i=S.alt.slice(4);return rBas('Aylık ekstre','isl:'+i)+`<main>${ekstreIc(i)}</main>`}
  if(S.alt.startsWith('is:'))return isEkran(+S.alt.slice(3));
  if(S.alt)return masaEkran();
  const e={ozet:anaEkran,menu:anaEkran,rakam:rakamEkran,harita:haritaEkran,atama:panoEkran,kurye:kuryeEkran,para:paraEkran}[S.tab];
  const h=e?e():masaEkran();return S.tab==='ozet'||S.tab==='menu'?h:menuyeDon(h)};
APP.sonra=()=>{masaSonra&&masaSonra();fiyatBak();if(!PC.matches){if(S.tab==='harita'&&!S.alt&&!S.konumlar)konumAlYonetici()}};
async function konumAlYonetici(){S.konumlar=[];const r=await sb.rpc('yonetici_konumlar');if(!r.error){S.konumlar=r.data;draw()}}
setInterval(()=>{if(S.me&&!PC.matches&&S.tab==='harita'&&!S.alt&&!document.hidden)konumAlYonetici()},10000);
APP.islem=async(a,id)=>{
  if(a==='bkarar'||a==='bfoto'||a==='gelsay')return olayYonet(a,id);
  if(a==='isduzen'||a==='iskurye'){const h=a==='iskurye'?'k'+id:+id;S.draft.duzAc=S.draft.duzAc===h?0:h;if(S.draft.duzAc){draw(true);$('duzalan')?.scrollIntoView({block:'start'})}return}
  if(a==='teslimsay'){if(S.draft.tsay!==+id){S.draft.tsay=+id;return}delete S.draft.tsay;return masaIslem('bitti',id)}
  if(a==='enyakin'){if(S.draft.yakin!==+id){S.draft.yakin=+id;await konumAlYonetici();return}delete S.draft.yakin;const o=S.siparis.find(x=>x.id===+id),k=o&&enYakin(o);
    if(!k)return toast('Konumu bilinen boş kurye yok; Düzenle’den seç');await cagir('kurye_degistir',{p_id:+id,p_kurye:k.id},k.ad+' atandı');return}
  if(a==='kfiltre'){S.draft.kf=id;return}
  if(a==='hiz'){koy('y.tur',id);return}
  if(a==='doldur'){const d=eskiMusteri();if(d){koy('y.who',d.ad||'');koy('y.a.ilce',d.ilce);const m=String(d.adres).match(/^(.*?) Mah\., (.*)$/);koy('y.a.mahalle',m?m[1]:'');koy('y.a1',m?m[2]:d.adres)}return}
  if(a==='ekle'&&yeniAcik()){const f=S.draft.y||{};
    if(!f.who?.trim()||!f.a1?.trim()||!f.a2?.trim()||!f.a?.mahalle||!f.b?.mahalle)return toast('Müşteri, adresler, ilçe ve mahalle gerekli');
    if(![f.gtel,f.alici].every(t=>/^0\d{10}$/.test(t||'')))return toast('Gönderici ve alıcı telefonu 0 ile başlayan 11 hane olmalı');
    if(String(f.ucret||'').trim()&&!(tamSayi(f.ucret)>0))return toast(SAYI_HATA);
    if(f.tur==='ileri'&&!f.planli)return toast('Alım günü ve saatini seç');
    const r=await cagir('yeni_gonderi',{p:{...yeniPK(f.tur||'standart'),ucret:String(f.ucret||'').trim()?String(tamSayi(f.ucret)):''}},'İş oluşturuldu');
    if(r.error)return;if(f.kurye)await cagir('kurye_degistir',{p_id:r.data,p_kurye:f.kurye},'Kurye atandı');
    delete S.draft.y;fiyatIz='';fiyatlar={};S.alt='';S.tab=PC.matches?'siparisler':'atama';return}
  return masaIslem(a,id)};
