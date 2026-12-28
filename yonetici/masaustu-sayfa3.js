// Bilgisayar görünümü: fiyat ayarları, rapor, yapılan işlemler, gizlilik, arama, giriş ve yönlendirme.

// 15 · fiyat ayarları
function pcAyar(){const y=S.ayar,kutu=([k,t])=>field('a.'+k,t,y[k],'inputmode="numeric"'),agir=([k,t])=>y.kg_ucret?field('g.'+k,t,y.kg_ucret[k],'inputmode="numeric"'):'',
    bolum_=(baslik,ic)=>`<div class="card ayar-b"><h3>${baslik}</h3><div class="alanlar">${ic}</div></div>`;
  return `<div class="card koyu-k ornek-pc"><div id="ornek">${ornekHtml()}</div>${dg('ayar','Fiyatları kaydet','lime')}</div>
  ${y.kg_ucret?'':'<span class="err">Kg fiyatları için guncelleme-3.sql çalıştırılmalı.</span>'}
  ${bolum_('Motor ve temel',[['acilis','Açılış (₺)'],['km','Km (₺)'],['km_sinir','Uzak sınırı (km)'],['km_uzak','Sonraki km (₺)'],['motor_ek','Motor eki (₺)'],['kopru_motor','Köprü (₺)']].map(kutu).join('')+[['m5','5 kg ek'],['m10','10 kg ek'],['m15','15 kg ek'],['m20','20 kg ek']].map(agir).join(''))}
  ${bolum_('Araba, hız, ek',[['araba_carpan','Araba (%)'],['kopru_araba','Köprü araba (₺)'],['yukleme_ucret','Yükleme (₺)'],['durak_ucret','Ek adres (₺)']].map(kutu).join('')+[['a50','Araba 50 kg'],['a100','Araba 100 kg'],['a200','Araba 200 kg']].map(agir).join('')+[['oncelik_carpan','Acil (%, 125 = çeyrek fazla)'],['aynigun_indirim','Aynı gün indirimi (%)'],['aynigun_indirim_araba','Aynı gün araba (%)'],['guvence_binde','Güvence (binde)'],['guvence_ust','Güvence üstü (₺)'],['bildirim_ucret','Bildirim (₺)']].map(kutu).join(''))}
  ${bolum_('Komisyon, ceza',[['komisyon','Normal (%)'],['acil_komisyon','Acil (%)'],['isletme_komisyon','İşletme (%)']].map(kutu).join('')+field('bc','Bırakma cezası (₺); 0 = yok',y.birakma_ceza??100,'inputmode="numeric"')+dg('cezakaydet','Cezayı kaydet'))}
  <div class="dortlu">${fiyatKurallari()}<div class="card"><h3>İndirim kodları</h3>${S.indirim.map(i=>`<div class="bsat"><div><b>${esc(i.kod)} · %${i.yuzde}</b><span class="mut">en çok ${tl(i.tavan)}${i.ilk_gonderi?', ilk gönderi':''} · ${i.aktif?'Açık':'Kapalı'}</span></div>${dg('kodac',i.aktif?'Kapat':'Aç','kucuk',i.kod)}</div>`).join('')}${field('k.kod','Yeni kod (örn. PEYK20)')}<div class="two">${field('k.yuzde','İndirim %','','inputmode="numeric"')}${field('k.tavan','En çok (₺)','','inputmode="numeric"')}</div>${onay('k.ilk','Yalnızca ilk gönderide')}${dg('kodekle','Kodu oluştur','p')}<span class="mut">İndirim kodu senin komisyonundan düşer; komisyondan büyük olamaz.</span></div>${temaKart()}</div>`}

// 16 · rapor: rakamlarla son 30 gün, altında dönem karşılaştırması
function pcRapor(){const G=86400000,ilkGun=gunu(Date.now()-29*G),oncekiIlk=gunu(Date.now()-59*G),l=S.siparis,
    t=l.filter(o=>o.durum==='teslim'&&o.teslim_zamani),son=t.filter(o=>gunu(o.teslim_zamani)>=ilkGun),once=t.filter(o=>gunu(o.teslim_zamani)>=oncekiIlk&&gunu(o.teslim_zamani)<ilkGun),
    gelen=l.filter(o=>gunu(o.olusturma)>=ilkGun),iptal=gelen.filter(o=>o.durum==='iptal').length,top=(x,f)=>x.reduce((a,o)=>a+f(o),0),
    sure=son.filter(o=>!o.planli).map(o=>(Date.parse(o.teslim_zamani)-Date.parse(o.olusturma))/60000),ort=sure.length?Math.round(top(sure,x=>x)/sure.length):0,
    ilce={},kur={},iz=Array.from({length:7},()=>Array(8).fill(0)),gunAd=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
  for(const o of gelen){const a=duraklar(o)[0]?.ilce;if(a)ilce[a]=(ilce[a]||0)+1;const g=(new Date(gunu(o.olusturma)).getUTCDay()+6)%7;iz[g][Math.min(7,Math.max(0,Math.floor((saatNo(o.olusturma)-8)/2)))]++}
  for(const o of son)if(o.kurye_ad)kur[o.kurye_ad]=(kur[o.kurye_ad]||0)+1;
  const en=Math.max(1,...iz.flat()),sira=(x,n)=>Object.entries(x).sort((a,b)=>b[1]-a[1]).slice(0,n),ilceler_=sira(ilce,6),ilceEn=ilceler_[0]?.[1]||1,
    seri=gunluk(g=>donemOzeti(l,x=>x===g),30),sm=Math.max(1,...seri.map(x=>x.v.ciro)),cizgiP=f=>seri.map((x,i)=>i*300/29+','+(96-f(x.v)/sm*90)).join(' '),
    tur=S.draft.donem||'gun',[[buAd,buUy],[onAd,onUy]]=donemler(tur),bu=donemOzeti(l,buUy),on_=donemOzeti(l,onUy),fark=son.length-once.length;
  if(!l.length)return pcBos('rapor','Rapor henüz boş','İlk işle birlikte sayılar burada oluşur.');
  return `<div class="rapor-ust"><div class="card lime-k stat"><span>Teslim edilen iş · son 30 gün</span><b class="dev">${son.length}</b><small>${fark?'Önceki 30 güne göre '+Math.abs(fark)+(fark>0?' fazla':' az'):'Önceki 30 günle aynı'}</small></div>
    <div class="card"><h3>Gün ve saat yoğunluğu</h3><div class="yogun">${iz.map((s,g)=>`<em>${gunAd[g]}</em>${s.map((v,i)=>`<i class="i${v?Math.max(1,Math.ceil(v/en*4)):0}" title="${8+i*2}:00 · ${v} iş"></i>`).join('')}`).join('')}<em></em>${[8,10,12,14,16,18,20,22].map(h=>`<small>${h}</small>`).join('')}</div></div>
    <div class="card koyu-k stat"><span>Ortalama teslim</span><b class="dev">${ort||'-'}</b><small>dakika · siparişten teslime</small></div></div>
  <div class="kutu4">${stat('Gelen iş',gelen.length,'son 30 gün')}${stat('Ciro',tl(top(son,o=>o.ucret)),'son 30 gün')}${stat('Komisyon',bakiyeYaz(top(son,o=>o.komisyon)),'son 30 gün')}${stat('İptal oranı',gelen.length?'%'+Math.round(iptal*100/gelen.length):'-',iptal+' iptal')}</div>
  <div class="ucluk ust-hiza"><div class="card"><h3>İlçeler</h3>${ilceler_.map(([a,n])=>`<div class="yatay"><span>${esc(a)}</span><i style="width:${n/ilceEn*100}%"></i><b>${n}</b></div>`).join('')||'<span class="mut">Henüz veri yok.</span>'}</div>
    <div class="card"><h3>Ciro ve komisyon</h3><svg class="grafik" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${cizgiP(v=>v.ciro)}" vector-effect="non-scaling-stroke"/><polyline class="k" points="${cizgiP(v=>v.komisyon)}" vector-effect="non-scaling-stroke"/></svg><span class="mut">Koyu çizgi ciro, yeşil çizgi komisyon · son 30 gün</span></div>
    <div class="card"><h3>En iyi kuryeler</h3>${sira(kur,5).map(([a,n])=>`<div class="ksat">${harf(a)}<div><b>${esc(a)}</b><span class="mut">teslim</span></div><b class="buyuk">${n}</b></div>`).join('')||'<span class="mut">Henüz teslim yok.</span>'}</div></div>
  <div class="card"><div class="row"><h3>Dönem karşılaştırması</h3><div class="suz">${[['gun','Günlük'],['hafta','Haftalık'],['ay','Aylık']].map(([a,x])=>`<button class="${a===tur?'on':''}" data-a="donem" data-id="${a}">${x}</button>`).join('')}</div></div>
    <div class="kiyas"><span></span><b>${buAd}</b><small>${onAd}</small>${[['Komisyon','komisyon'],['Ciro','ciro'],['Gelen iş','gelen'],['Teslim','teslim'],['İptal','iptal']].map(([x,k])=>{const f=k==='ciro'||k==='komisyon'?tl:v=>v;return `<span>${x}</span><b>${f(bu[k])}</b><small>${f(on_[k])}</small>`}).join('')}</div></div>${dokumKutu()}`}

// 17 · canlı akış: güne göre zaman çizgisi (telefondaki akışla aynı liste)
function pcGecmis(){const tum=akisListe(),l=tum.slice(0,S.draft.akis||60);if(!l.length)return pcBos('standart','Henüz hareket yok','Yeni işler ve yaptığın işlemler burada sırayla görünür.');
  let gun='';const baslik=g=>g===gunu(Date.now())?'Bugün':g===gunu(Date.now()-86400000)?'Dün':pcGun(g+'T12:00:00+03:00');
  return `<div class="zaman-pc">${l.map(x=>{const g=gunu(x.z),h=g===gun?'':`<h3>${baslik(g)}</h3>`;gun=g;return `${h}<div class="card olay-pc ${x.r}"><time>${pcSaat(x.z)}</time><i></i><div><b>${x.a}</b><span class="mut">${x.b}</span></div>${x.tus}</div>`}).join('')}${tum.length>l.length?dg('akisdaha','Daha eskiler'):''}</div>`}

// 20 · gizlilik notu
const pcGizlilik=()=>`<div class="ucluk">${[['musteri','Yalnız operasyon için','Müşteri ve kurye bilgileri yalnız operasyon için kullanılır.'],['onay','Paylaşılmaz','Belgeler ve telefonlar başkalarıyla paylaşılmaz.'],['standart','Çıkış yap','Ortak bilgisayarda işin bitince çıkış yap.']].map(([ik,a,b])=>`<div class="card ucgen">${yres(ik,56)}<h3>${a}</h3><span class="mut">${b}</span></div>`).join('')}</div><details class="card"><summary>Metnin tamamı</summary>${metinKarti(METIN.yonetici)}</details>`;

// arama sonuçları
function pcArama(){const q=String(val('pcq')).trim().toLocaleLowerCase('tr'),uy=s=>String(s||'').toLocaleLowerCase('tr').includes(q),no=q.replace('#','');
  const sip=q?S.siparis.filter(o=>String(o.id)===no||uy(o.gonderen)||uy(o.kurye_ad)||duraklar(o).some(d=>uy(d.ad)||uy(d.tel)||uy(d.ilce)||uy(d.adres))).reverse().slice(0,50):[];
  const kisi=q?S.profil.filter(p=>!p.silindi&&p.rol!=='yonetici'&&(uy(p.ad)||uy(p.tel))).slice(0,30):[];
  if(!sip.length&&!kisi.length)return pcBos('ara','Sonuç bulunamadı','İş numarasını, adı ya da telefonu kontrol et.',dg('pcsil','Aramayı temizle','p'));
  return `${kisi.length?`<h3>Kişiler · ${kisi.length}</h3>${tablo(['Ad','Telefon','Tür',''],kisi.map(p=>[esc(p.ad),esc(p.tel||'-'),p.rol==='kurye'?'Kurye':'Müşteri',ac((p.rol==='kurye'?'k:':'mk:')+p.id,'Aç')]),'')}`:''}${sip.length?`<h3>İşler · ${sip.length}</h3>${isTablosu(sip,acSatir)}`:''}`}

// 01 · giriş
const pcGiris=()=>`<div class="pgiris">${logo('#fff','#9ACD32',92)}<h1><span class="pyk">Peyk</span></h1><span class="chip">YÖNETİCİ</span><div class="card"><h2>${S.kayit?'Yeni hesap':'Giriş'}</h2>${S.kayit?field('ad','Ad'):''}${field('eposta','E-posta','','type="email" autocomplete="email"')}${field('sifre','Şifre','',`type="password" autocomplete="${S.kayit?'new-password':'current-password'}"`)}${S.hata?`<div class="err">${esc(S.hata)}</div>`:''}<button class="btn p" data-a="giris">${S.kayit?'Kayıt ol':'Giriş yap'}</button></div></div>`;

// yönlendirme
function pcEkran(){
  if(S.alt==='musteriler'){S.tab='musteri';S.alt=''}
  if(S.alt==='harita'){S.tab='operasyon';S.alt=''}
  if(S.alt==='yeni'){S.tab='atama';S.alt=''}
  if(S.alt==='karne'){S.tab='karne';S.alt=''}
  S.tab={menu:'ozet',ara:'ozet',harita:'operasyon',para:'komisyon',rakam:'rapor',belge:'kurye'}[S.tab]||S.tab;
  const a=S.alt,arg=a.slice(a.indexOf(':')+1);
  if(a.startsWith('is:'))return pcKabuk(pcIs(+arg),'İş #'+arg,'İş ayrıntısı ve düzeltme','siparisler','genis');
  if(a.startsWith('k:')){const k=S.profil.find(p=>p.id===arg);return pcKabuk(pcKurye(arg),k&&!k.onay?esc(k.ad):'Kurye kartı',k&&!k.onay?(k.arac==='araba'?'Araba':'Motor')+' · '+esc(k.tel||'-')+' · Onay bekliyor':'Kuryeler › '+esc(k?.ad||''),'kurye')}
  if(a.startsWith('isl:')){const i=S.isletme.find(x=>x.kullanici===arg);return pcKabuk(pcCari(arg),esc(i?.unvan||'İşletme'),i?DURUM_ISL[i.durum]+' işletme · Yetkili '+esc(kisiAd(arg)):'','musteri')}
  if(a.startsWith('mk:'))return pcKabuk(musteriKartIc(arg),esc(kisiAd(arg)),'Müşteri kartı','musteri','dar');
  if(a.startsWith('eks:'))return pcKabuk(ekstreIc(arg),'Aylık ekstre',esc(S.isletme.find(x=>x.kullanici===arg)?.unvan||''),'musteri','dar');
  if(a.startsWith('m:'))return pcKabuk(indirimEkran(arg).replace(/<header>.*?<\/header>/,''),esc(kisiAd(arg)),'Kişiye özel indirim','musteri','dar');
  if(a.startsWith('s:'))return pcKabuk(pcDestek(),'Destek','Gelen mesajlar','destek');
  if(a==='ara')return pcKabuk(pcArama(),'Arama',esc(val('pcq')),'');
  if(a==='gecmis')return pcKabuk(pcGecmis(),'Canlı akış','Olanlar ve yaptığın işlemler','gecmis');
  if(a==='gizlilik')return pcKabuk(pcGizlilik(),'Gizlilik ve veri güvenliği','Taslak metin · yönetici panelini kullananlar için','gizlilik');
  if(a)S.alt='';
  const s={ozet:[pcOzet,'Operasyon özeti'],siparisler:[pcPano,'İş panosu','Satıra tıkla, sağda açılır'],atama:[pcYeni,'Yeni iş'],operasyon:[pcHarita,'Harita','Canlı kurye konumları'],kurye:[pcKuryeler,'Kurye çizelgesi','Kim, ne zaman, hangi işte'],karne:[()=>`<div class="suz"><button data-tab="kurye">← Kuryeler</button></div>${pcKarne()}`,'Kurye raporu','Sana kazandırdığına göre sıralı'],
    musteri:[pcMusteri,'Müşteriler'],komisyon:[pcPara,'Para ve cari'],destek:[pcDestek,'Destek','Gelen mesajlar'],duyuru:[pcDuyuru,'Duyurular','Mesaj ve üst bant'],ayar:[pcAyar,'Fiyat ayarları','Örnek: 10 km, aynı yaka'],rapor:[pcRapor,'Rapor','Rakamlarla']}[S.tab];
  if(!s){S.tab='ozet';return pcEkran()}
  return pcKabuk((S.tab==='ozet'&&sonIslem()?`<div class="serit">${sonIslem()}</div>`:'')+s[0](),s[1],s[2]||'',S.tab==='atama'?'siparisler':S.tab==='karne'?'kurye':S.tab,S.tab==='operasyon'?'genis':'')}
const telEkran=APP.ekran,telIslem=APP.islem;
APP.ekran=()=>{if(PC.matches)return pcEkran();if(!TEL_SEKME.includes(S.tab))S.tab='ozet';
  const a=S.alt;return a==='ara'?((S.alt=''),telEkran()):telEkran()};
APP.islem=async(a,id)=>{
  if(a==='suz'){S.draft.suz=id;delete S.draft.adet;return}
  if(a==='pcsec'){S.draft.sec=+id;return}
  if(a==='ksec'){S.draft.ksec=id;return}
  if(a==='psil'){S.draft.psil=id;S.alt='';return}
  if(a==='pcsil'){delete S.draft.pcq;S.alt='';return}
  if(a==='akisdaha'){S.draft.akis=(S.draft.akis||60)+60;return}
  if(a==='bonizle'){const[k,t]=id.split(':'),{data,error}=await sb.rpc('belge_getir',{p_kurye:k,p_tur:t});if(error||!data)return toast('Belge açılamadı');S.draft.on={k,t,veri:data};return}
  if(a==='pctema'){S.draft.tema=+id;try{localStorage.setItem(TEMA_AD,id)}catch{}temaUygula(+id);return}
  if(a==='pcara'){if(String(val('pcq')).trim()){S.alt='ara';scrollTo(0,0)}return}
  return telIslem(a,id);
};
// harita gösteren ekranlarda kurye konumları 10 saniyede bir yenilenir
let pcKonum=0;
async function pcKonumOku(){if(!S.me||!PC.matches||document.hidden||!(S.alt.startsWith('is:')||!S.alt&&['ozet','operasyon','atama','siparisler'].includes(S.tab))||Date.now()-pcKonum<9000)return;pcKonum=Date.now();const r=await sb.rpc('yonetici_konumlar');if(!r.error){S.konumlar=r.data;draw()}}
setInterval(pcKonumOku,1000);
