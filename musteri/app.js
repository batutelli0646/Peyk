const isletmeli=()=>S.isletme.some(i=>i.kullanici===S.me.id&&i.durum==='onayli');
const benim=()=>S.siparis.filter(o=>o.musteri===S.me.id);
const d0=()=>({adres:'',ilce:''});
// yarım kalan form telefonda saklanır; uygulama yenilense de kalır
const taslakAnahtar=()=>'peyk-form:'+S.me?.id;
function taslakSakla(){try{if(S.me&&S.draft.f)localStorage.setItem(taslakAnahtar(),JSON.stringify(S.draft.f))}catch(e){}}
function taslakOku(){try{const f=JSON.parse(localStorage.getItem(taslakAnahtar()));return f?.duraklar?.length>1?f:null}catch(e){return null}}
function taslakSil(){delete S.draft.f;delete S.draft.acik;S.fiyat=null;S.fiyatlar=null;fiyatAnahtar='';try{localStorage.removeItem(taslakAnahtar())}catch(e){}}
addEventListener('pagehide',taslakSakla);document.addEventListener('visibilitychange',()=>{if(document.hidden)taslakSakla()});
const form=()=>{const f=S.draft.f??=taslakOku()||{tur:'standart',arac:'motor',agirlik:2,odeyen:'gonderen',duraklar:[d0(),d0()]};f.duraklar[0].ad??=S.me.ad;f.duraklar[0].tel??=S.me.tel;return f};
const yuk=f=>({...f,duraklar:f.duraklar.map(d=>({...d,adres:mahEkle(d.mahalle,d.adres)})),agirlik:+f.agirlik||2,deger:+String(f.deger||'').replace(/\D/g,'').slice(0,7)||0,yukleme:f.arac==='araba'&&!!f.yukleme,planli:f.planli?f.planli+':00+03:00':''});
let fiyatAnahtar='',fiyatZaman;
const seciliFiyat=()=>S.fiyatlar?.bekle?{bekle:true}:S.fiyatlar?.[form().tur]||(S.fiyatlar?.hata?{hata:S.fiyatlar.hata}:null);
const ekler=f=>[['Köprü',f.kopru],['Güvence',f.guvence],['Bildirim',f.bildirim_ucret]].filter(x=>x[1]).map(([t,v])=>t+' '+tl(v)).join(' · ');
function fiyatHtml(){const f=seciliFiyat();return f?.bekle?'<span class="mut">Ücret hesaplanıyor…</span>':f?.hata?`<span class="mut">${esc(f.hata)}</span>`:f?`<div class="row"><span class="mut">${f.km} km${f.indirim?' · indirim '+tl(f.indirim):''}</span><span class="big">${tl(f.ucret)}</span></div>${ekler(f)?`<span class="mut">Dahil: ${ekler(f)}</span>`:''}${f.kod_notu?`<span class="mut">${esc(f.kod_notu)}</span>`:''}`:`<span class="mut">${form().tur==='ileri'&&!form().planli?'Gün ve saati seçince ücret görünür.':'İlçeleri seçince ücret görünür.'}</span>`}
// dört teslimat türünün fiyatı birlikte hesaplanır ki kartlarda yan yana görünsün
function fiyatla(){if(!S.me)return;const p=yuk(form());const hazir=p.duraklar.every(d=>d.ilce);const k=hazir?JSON.stringify([p.arac,p.agirlik,p.yukleme,p.deger,p.kod,p.planli,p.duraklar.map(d=>[d.ilce,d.lat,d.lon,d.mahalle,d.adres,d.bina])]):'';if(k===fiyatAnahtar)return;fiyatAnahtar=k;clearTimeout(fiyatZaman);
// seçim değişince eski tutar ekranda kalmasın
const yaz=v=>{S.fiyatlar=v;const e=$('fiyat');if(e)e.innerHTML=fiyatHtml();for(const[t]of HIZMET){const x=$('fy-'+t);if(x)x.textContent=kartFiyati(t)}};yaz(k?{bekle:true}:null);if(!k)return;
fiyatZaman=setTimeout(async()=>{const q=await yolEkle(p),sonuc={};
  await Promise.all(HIZMET.map(async([t])=>{if(t==='ileri'&&!q.planli||t==='oncelikli'&&q.duraklar.length>2)return;
    const{data,error}=await sb.rpc('hesapla',{p:{...q,tur:t,...(t==='oncelikli'&&q.arac!=='motor'?{arac:'motor',agirlik:2}:{})}});if(error)sonuc.hata=cevir(error);else sonuc[t]=data}));
  if(k===fiyatAnahtar)yaz(sonuc)},1200)}

const secim=(alan,liste,d)=>`<div class="secim">${liste.map(([v,t,a,s])=>`<button class="${(form()[alan]||d)===v?'on':''}" data-a="sec" data-id="${alan}:${v}">${s?ikon(s):''}<b>${t}</b><small>${a}</small></button>`).join('')}</div>`;
function durakKart(d,i){const k='f.duraklar.'+i+'.';return `<div class="two">${btn('harita',d.lat?'Haritada seçildi ✓ Değiştir':'Haritadan seç',1,i)}${adresDugme(i)}</div>${adresListe(i)}${field(k+'adres','Sokak / cadde ve diğer bilgiler')}<div class="two">${pick(k+'ilce','İlçe')}${pickMah(k+'mahalle',d.ilce)}</div><div class="ucu">${field(k+'bina','Apartman No')}${field(k+'kat','Kat')}${field(k+'daire','Daire No')}</div>${field(k+'ad',i?'Alıcı adı':'Gönderen adı')}${field(k+'tel',i?'Alıcı telefonu':'Telefonun','','inputmode="tel"')}${field(k+'talimat','Kurye için not')}${S.draft.adresKaydet===i?field('adresBaslik','Adres başlığı (Ev, İş…)')+btn('adresonay','Kaydet',1):btn('adreskaydet','Adresi kaydet',0,i)}${btn('durakkapat','Tamam',1,i)}`}
const adresDugme=i=>(S.adresler||[]).length?btn('adreslerim','Kayıtlı adreslerim ('+S.adresler.length+')',0,i):'<span></span>';
const adresListe=i=>S.draft.adresAc===i?(S.adresler||[]).map(a=>`<div class="kayitli"><button class="btn" data-a="adressec" data-id="${i}:${a.id}"><b>${esc(a.baslik)}</b> <span class="mut">${esc([a.veri.adres,a.veri.ilce].filter(Boolean).join(', '))}</span></button><button class="ikon" data-a="adressil" data-id="${a.id}" aria-label="Kayıtlı adresi sil">×</button></div>`).join(''):'';
function adresSayfa(i){const f=form(),n=f.duraklar.length;return ust(durakAdi(i,n).replace(' adresi','<br>adresi'),'Haritadan seç ya da elle yaz',{geri:`data-a="durakkapat" data-id="${i}"`,sag:i&&n>2?btn('sil','Adresi kaldır',0,i):''})+`<main>${durakKart(f.duraklar[i],i)}</main>`}
// teslim edilmiş gönderide kart açık durur; diğer durumlarda önce düğme görünür
function tekrarKutu(o){if(!isletmeli())return'';if(o.durum!=='teslim'&&S.draft.tekrar!==o.id)return btn('gunluk','Her gün tekrarla',0,o.id);
return `<div class="card"><b class="kart-bas">Her gün tekrarla</b><span class="mut">İşletme hesabı: gönderi her gün bu saatte kendiliğinden açılır.</span>${field('tsaat','Saat','','type="time"')}${btn('gunlukkaydet','Kaydet',1,o.id)}</div>`}
const tekrarListe=()=>(S.tekrarlar||[]).map(t=>`<div class="card">${row('Her gün',esc(t.saat.slice(0,5)))}<span class="mut">${t.veri.duraklar.length-1} teslimat · ${esc(t.veri.duraklar[0].ilce)} → ${esc(t.veri.duraklar.at(-1).ilce)}</span>${t.hata?`<span class="err">Son deneme açılamadı: ${esc(t.hata)}</span>`:''}${btn('gunluksil','Tekrarı durdur',0,t.id)}</div>`).join('');
function puanKutu(o){const p=(S.puanlar||[]).find(x=>x.siparis_id===o.id);if(p)return row('Puanın','★'.repeat(p.yildiz)+'☆'.repeat(5-p.yildiz));const n=val('yildiz'+o.id,0);
return`<div class="yildizlar">${[1,2,3,4,5].map(v=>`<button class="${v<=n?'on':''}" data-a="yildiz" data-id="${o.id}:${v}" aria-label="${v} yıldız">★</button>`).join('')}</div>${n?field('yorum'+o.id,'Yorumun (isteğe bağlı)')+btn('puanla','Puanı gönder',1,o.id):''}`}
function yeniEkran(){const f=form();if(f.tur==='oncelikli'&&f.arac!=='motor'){f.arac='motor';f.agirlik=2}const n=f.duraklar.length,y=S.ayar;
const acik=f.duraklar.findIndex((d,i)=>acikMi(i));if(acik>=0)return adresSayfa(acik);
return ust('Yeni<br>gönderi','İstanbul içi',{sag:`<button class="temizle" data-a="temizle">${S.draft.temizOnay?'Silinsin mi? Tekrar dokun':'Formu temizle'}</button>`})+`<main>
<h2>Ne zaman?</h2>${zamanKartlari()}
<h2>Nereden nereye?</h2>${f.duraklar.map((d,i)=>durakSatir(d,i,n)).join('')}
<div class="two">${n<(isletmeli()?51:6)&&f.tur!=='oncelikli'?btn('ekle','+ Adres ekle'):'<span></span>'}${n>3?btn('sirala','Kısa rotaya diz'):n===2?btn('takas','Yerlerini değiştir'):'<span></span>'}</div>
<h2>Ne gönderiyorsun?</h2><div class="cipler">${['Evrak','Koli','Yemek','Hediye','Çiçek','Giyim','Elektronik'].map(t=>`<button class="${f.icerik===t?'on':''}" data-a="icerik" data-id="${t}">${t}</button>`).join('')}</div>${field('f.icerik','İçinde ne var?')}
${field('f.deger','Ürünün değeri (₺)','','inputmode="numeric"')}<span class="mut">Güvence bedeli değerin %${String((y.guvence_binde??16)/10).replace('.',',')}’sı. En çok ${tl(y.guvence_ust??20000)} güvenceye alınır; değer yazmazsan güvence olmaz.</span>
${secim('arac',[['motor','Motor','20 kg, 40×40×40 cm','box'],...(f.tur==='oncelikli'?[]:[['araba','Araba','200 kg’a kadar','isyeri']])])}${sec('f.agirlik','Ağırlık',(f.arac==='motor'?[2,5,10,15,20]:[20,50,100,200]).map(k=>[k,k+' kg’a kadar']),2)}<button class="yasak-bag" data-a="alt" data-id="yasak">${ikon('yasak')}Gönderilemeyecek ürünler</button>${f.arac==='araba'?onay('f.yukleme','Yükleme / boşaltma gerekiyor'):''}
<h2>Ödeme</h2>${isletmeli()?'<div class="card mut">İşletme hesabı: nakit ödemezsin, ücret haftalık hesabına yazılır.</div>':secim('odeyen',[['gonderen','Gönderen','Alımda nakit','box'],['alici','Alıcı','Teslimde nakit','home']],'gonderen')}${field('f.kod','İndirim kodu','','autocapitalize="characters"')}
<div class="alt tutar"><div id="fiyat">${fiyatHtml()}</div>${btn('olustur','Kurye çağır',1)}</div></main>`}

const durumAdi=o=>['bekliyor','teklif'].includes(o.durum)?'Kurye aranıyor':DURUM[o.durum];
const cipSinif=o=>({teslim:'ac',iptal:'kirmizi',bekliyor:'w',teklif:'w'}[o.durum]||'');
function liste(){const hepsi=benim(),acikKart=hepsi.find(o=>o.id===S.draft.kartAcik);if(acikKart)return ayrinti(acikKart);
const bitti=S.alt==='biten',q=String(val('ara')).toLocaleLowerCase('tr');
const l=hepsi.filter(o=>['teslim','iptal'].includes(o.durum)===bitti).filter(o=>!bitti||!q||(o.id+' '+duraklar(o).map(tamAdres).join(' ')+' '+o.icerik).toLocaleLowerCase('tr').includes(q)).reverse();
return ust('Gönderiler',bitti?'Tamamlanan':l.length?l.length+' gönderin sürüyor':'Aktif')+`<main><div class="sekme"><button class="${bitti?'':'on'}" data-a="geri">Aktif</button><button class="${bitti?'on':''}" data-a="alt" data-id="biten">Tamamlanan</button></div>${bitti?field('ara','Gönderi ara'):bildirimKutu()}<div id="gliste">
${l.map(o=>`<button class="ozet-kart" data-a="kartac" data-id="${o.id}"><span><u class="chip ${cipSinif(o)}">${durumAdi(o)}</u><b>${esc(kisa(o))}</b><small>No. ${o.id} · ${bitti?zaman(o.teslim_zamani||o.olusturma):TUR[o.tur]}</small></span><strong>${tl(o.ucret)}</strong><i>›</i></button>`).join('')||(bitti?bos('Kayıt yok.'):mbos(I.box,'Yolda gönderin yok','Paketini vermek için birkaç dokunuş yeter.'))}</div></main>`}
// tek gönderinin sayfası: aşama, kurye, adresler, ücret ve işlemler
function ayrinti(o){const bitti=['teslim','iptal'].includes(o.durum),k=['bekliyor','teklif'].includes(o.durum),sor=S.draft.iptal===o.id;
const baslik={bekliyor:'Kurye<br>aranıyor.',teklif:'Kurye<br>aranıyor.',kabul:'Kurye<br>geliyor.',alindi:'Paket<br>yolda.',teslim:'Teslim<br>edildi.',iptal:'İptal<br>edildi.'}[o.durum];
const tel=S.tel?.[o.id];
return ust(baslik,`No. ${o.id} · ${o.durum==='teslim'&&o.teslim_zamani?zaman(o.teslim_zamani):o.durum==='iptal'?zaman(o.olusturma):ozet(o)}`,{geri:`data-a="kartac" data-id="${o.id}"`})+`<main>
${bitti?'':steps({bekliyor:1,teklif:1,kabul:2,alindi:3}[o.durum])}
${k?durumKart(MYOL.ara,'Yakındaki kuryelere soruluyor','Kurye alınca adı burada görünür.'):''}
${o.durum==='iptal'?durumKart(MYOL.x,'Gönderi iptal edildi','Senden ücret alınmaz.'):''}
${o.durum==='teslim'&&o.kurye?`<div class="card orta-kart"><h2>Kuryen nasıldı?</h2>${puanKutu(o)}</div>`:''}
${o.kurye_ad&&!k&&o.durum!=='iptal'?`<div class="card kurye-satir"><i>${esc(o.kurye_ad.split(' ').map(x=>x[0]).join('').slice(0,2))}</i><span><b>${esc(o.kurye_ad)}</b><small>${o.arac==='araba'?'Arabalı':'Motorlu'} kurye</small></span>${tel?`<a class="ara-tus" href="tel:${esc(tel)}" aria-label="Kuryeyi ara">${mciz(MYOL.tel)}</a>`:''}</div>`:''}
<div class="card">${rota(o)}</div>
<div class="tutar-kutu"><span>${o.durum==='iptal'?'Ücret (alınmadı)':o.veresiye?'Ücret (haftalık hesaba)':'Ücret ('+(o.odeyen==='alici'?'alıcı':'gönderen')+' nakit öder)'}</span><b>${tl(o.ucret)}</b></div>
${!bitti&&!k?btn('takip','Kuryenin konumunu gör',1,o.id):''}
${bitti?btn('tekrar','Aynısını tekrar gönder',o.durum==='iptal'||!isletmeli(),o.id):''}${tekrarKutu(o)}
${o.durum==='alindi'?'<span class="mut">Paket teslim alındı, iptal için destekten yaz.</span>':bitti?'':sor?`${durumKart(MYOL.uyari,'İptal edilsin mi?','Paket alınmadan iptal ücretsiz.','kirmizi')}<button class="btn kirmizi-d" data-a="iptal" data-id="${o.id}">Evet, iptal et</button>`:`<button class="btn sil" data-a="iptal" data-id="${o.id}">İptal et</button>`}</main>`}

const YASAK=['Patlayıcı, yanıcı ve parlayıcı maddeler','Ateşli silah, mühimmat, silah taklidi, kesici aletler','Uyuşturucu, kaçak ve satışı yasak ürünler','Canlı hayvan','Tehlikeli kimyasallar ve biyolojik materyal','Tütün, elektronik sigara ve alkol','Nakit para ve kıymetli maden','Sızdıran veya güvenli paketlenmemiş ürünler'];
const metin=(t,p,s='',sag='')=>ust(t,s,{geri:'data-a="geri"',sag})+`<main>${p}</main>`;
const YASAK_SIMGE=['oncelikli','yasak','yasak','user','yasak','yasak','wallet','box'];
const DURUM_IS={bekliyor:'İncelemede',onayli:'Onaylı',red:'Reddedildi'};
function isletmeEkran(){const isl=S.isletme.find(i=>i.kullanici===S.me.id),onayli=isl?.durum==='onayli',red=isl?.durum==='red';
const borc=benim().filter(o=>o.veresiye&&o.durum==='teslim'&&!o.tahsil_zamani).reduce((t,o)=>t+o.ucret,0);
const tekrar=tekrarListe(),form_=!isl||S.draft.isduzen;
const no=v=>onayli?v:'•••••• '+String(v||'').slice(-4);
const ust_=onayli?`<div class="koyu-kart"><span class="soluk">Ödenecek tutar</span><b class="dev">${tl(borc)}</b><span class="soluk">Ödeme haftalık toplanır.</span></div>`
  :!isl?'<ol class="adimlar kutu"><li>Unvan ve vergi bilgisini gönder</li><li>Yönetici inceleyip onaylar</li><li>Ücretler hesabında toplanır, haftalık ödersin</li></ol>'
  :red?durumKart(MYOL.x,'Başvurun reddedildi','Bilgilerini düzeltip yeniden gönderebilirsin.','kirmizi'):durumKart(MYOL.saat,'Başvurun inceleniyor','Onaylanınca ücretler haftalık toplanır.');
return metin('İşletme<br>hesabı',`${ust_}
${isl&&!form_?`<div class="card">${row('Unvan',esc(isl.unvan))}${row('Vergi no',esc(no(isl.vergi_no)))}${row('Vergi dairesi',esc(isl.vergi_dairesi||'-'))}</div>`:''}${tekrar?'<h2>Her gün tekrar eden gönderiler</h2>'+tekrar:''}
${form_?`${field('i_unvan','Ticari unvan',isl?.unvan)}${field('i_no','Vergi veya T.C. kimlik no',isl?.vergi_no,'inputmode="numeric" maxlength="11"')}${field('i_daire','Vergi dairesi',isl?.vergi_dairesi)}${btn('basvur',isl?'Bilgileri kaydet':'Başvur',1)}`:btn('isduzen','Bilgileri güncelle',red)}`,'',isl?`<span class="chip ${red?'kirmizi':onayli?'':'w'}">${DURUM_IS[isl.durum]}</span>`:'')}
function profilAlt(){
if(S.alt==='bilgi')return metin('Kişisel<br>bilgiler',`${field('p_ad','Ad veya firma',S.me.ad)}${field('p_tel','Telefon',S.me.tel,'inputmode="tel"')}<div class="card"><span class="mut">E-posta · değiştirilemez</span><b>${esc(S.oturum.user.email||'')}</b></div>${btn('kaydet','Kaydet',1)}<button class="btn sil" data-a="silme">${S.draft.silOnay?'Emin misin? Hesabın kapanır, tekrar dokun':'Hesabımı sil'}</button>`);
if(S.alt==='adresler'){const l=S.adresler||[],k='yeniAdres.';return metin(S.draft.adresEkle?'Yeni<br>adres':'Adreslerim',S.draft.adresEkle?`${field(k+'baslik','Adres başlığı (Ev, İş…)')}${btn('yeniharita',val(k+'lat')?'Haritada seçildi ✓ Değiştir':'Haritadan seç')}${field(k+'adres','Sokak / cadde ve diğer bilgiler')}<div class="two">${pick(k+'ilce','İlçe')}${pickMah(k+'mahalle',val(k+'ilce'))}</div><div class="ucu">${field(k+'bina','Apartman No')}${field(k+'kat','Kat')}${field(k+'daire','Daire No')}</div>${btn('yenikaydet','Adresi kaydet',1)}`:`${l.map(a=>`<div class="msatir tek"><i>${ikon('map')}</i><span><b>${esc(a.baslik)}</b><small>${esc(tamAdres({...a.veri,adres:mahEkle(a.veri.mahalle,a.veri.adres)}))}</small></span><button class="ikon" data-a="adressil" data-id="${a.id}" aria-label="Kayıtlı adresi sil">×</button></div>`).join('')||mbos(I.home,'Kayıtlı adresin yok','Evini ya da iş yerini kaydet, bir daha yazma.')}${btn('yeniadres',l.length?'+ Yeni adres':'Yeni adres',1)}`,S.draft.adresEkle?'':l.length+' kayıtlı adres')}
if(S.alt==='isletme')return isletmeEkran();
if(S.alt==='yasak')return metin('Bunları<br>taşımıyoruz',`${satirlar(YASAK.map((x,i)=>satir(YASAK_SIMGE[i],x,'','<u>✕</u>')))}${btn('forma','Forma dön',1)}`,'Gönderilemeyecek ürünler');
if(S.alt==='hakkinda')return metin('Hakkında',`<div class="card"><b>Peyk · deneme sürümü</b></div>${sartMetni()}`);
return ''}
function destek(){return ust('Destek','Bize yaz')+`<main>${sohbet(S.me.id)}<h2>Sık sorulan sorular</h2>${sssListe()}</main>`}
function profil(){const ad=String(S.me.ad||'');return ust('Profil','')+`<main><div class="koyu-kart kisi"><i>${esc(ad.charAt(0).toLocaleUpperCase('tr'))}</i><span><b>${esc(ad)}</b><span class="soluk">${esc(S.me.tel||'Müşteri hesabı')}</span></span></div>${satirlar([['bilgi','Kişisel bilgiler','Ad, telefon, e-posta','user'],['adresler','Adreslerim',(S.adresler||[]).length+' kayıtlı adres','map'],['isletme','İşletme hesabı','Haftalık ödeme','isyeri'],['yasak','Gönderilemeyecek ürünler','','yasak'],['hakkinda','Hakkında','Şartlar ve gizlilik','bilgi']].map(([k,t,a,s])=>satir(s,t,a,'›',`data-a="alt" data-id="${k}"`)))}<button class="btn sil" data-a="cikis">Çıkış yap</button></main>`}

const APP={ad:'musteri',
async ek(){const r=await Promise.all([hepsi('adres','id'),hepsi('puan','siparis_id'),sb.rpc('kurye_telleri'),sb.rpc('gizli_teller'),hepsi('tekrar','id')]);const h=r.find(x=>x.error);if(h)throw h.error;const[a,p,t,g,tk]=r.map(x=>x.data);Object.assign(S,{adresler:a,puanlar:p,tel:t,gizli:g,tekrarlar:tk.filter(x=>x.musteri===S.oturum.user.id)})},
tab:'ana',renk:'#12372A',logo:['#12372A','#9ACD32'],hos:['#12372A','#9ACD32'],slogan:'Paketin yola çıksın.',nav:[['ana','home','Ana sayfa'],['liste','box','Gönderiler'],['yeni','plus','Yeni'],['destek','chat','Destek'],['profil','user','Profil']],
sonra(){zamanKaydir()},
degisti(){if(S.tab==='yeni'){taslakSakla();fiyatla()}else if(S.alt==='biten'&&$('gliste')){const d=document.createElement('div');d.innerHTML=liste();$('gliste').innerHTML=d.querySelector('#gliste').innerHTML}},
ekran(){if(S.alt&&S.alt!=='biten'){const h=profilAlt();if(h)return h}
if(S.tab==='yeni'){fiyatla();return yeniEkran()}
if(S.tab==='ana')return anaEkran();if(S.tab==='liste')return liste();if(S.tab==='destek')return destek();
return profil()},
async islem(a,id){
if(a==='sec'){const[k,v]=id.split(':'),f=form();f[k]=v;if(k==='arac')f.agirlik=v==='motor'?2:20;if(v==='oncelikli')f.duraklar.length=2}
else if(a==='icerik')form().icerik=id;
else if(a==='gunluk'){S.draft.tekrar=+id;delete S.draft.tsaat}
else if(a==='gunlukkaydet'){if(!val('tsaat'))return toast('Saat seç');const r=await cagir('tekrar_ekle',{p_siparis:+id,p_saat:val('tsaat')},'Her gün bu saatte açılacak');if(!r.error){delete S.draft.tekrar;delete S.draft.tsaat}}
else if(a==='gunluksil')await cagir('tekrar_sil',{p_id:+id},'Tekrar durduruldu');
else if(a==='ekle'){const l=form().duraklar;l.push(d0());durakAc(l.length-1)}
else if(a==='durakac'){durakAc(+id);scrollTo(0,0)}
else if(a==='durakkapat')durakAc(+id,false);
else if(a==='hizmet'){const f=form();f.tur=id;if(id==='oncelikli'){f.duraklar.length=2;f.arac='motor';f.agirlik=2}S.tab='yeni';S.alt='';scrollTo(0,0)}
else if(a==='sil'){form().duraklar.splice(+id,1);delete S.draft.acik;scrollTo(0,0)}
else if(a==='takas'){form().duraklar.reverse();delete S.draft.acik}
else if(a==='sirala'){sirala();delete S.draft.acik}
else if(a==='temizle'){if(!S.draft.temizOnay)S.draft.temizOnay=1;else{delete S.draft.temizOnay;taslakSil()}}
else if(a==='harita'){const d=form().duraklar[+id];haritaAc(d,+id?'Teslimat adresi':'Alım adresi',r=>{if(!r.ilce){delete r.ilce;delete r.mahalle}else if(!r.mahalle&&r.ilce===d.ilce)delete r.mahalle;Object.assign(d,r);durakAc(+id);taslakSakla();draw(true);fiyatla()})}
else if(a==='forma'){S.alt='';draw(true)}
else if(a==='isletmeye'){S.tab='profil';S.alt='isletme'}
else if(a==='olustur'){const eksik=form().duraklar.findIndex(d=>!d.mahalle||!String(d.adres||'').trim());if(eksik>=0){durakAc(eksik);return toast((eksik?'Teslimat':'Alım')+' adresinde mahalle ve sokak gerekli')}const tel=form().duraklar.findIndex(d=>!/^0\d{10}$/.test(d.tel||''));if(tel>=0){durakAc(tel);return toast((tel?'Alıcı':'Gönderen')+' telefonu 0 ile başlayan 11 hane olmalı')}const r=await cagir('yeni_gonderi',{p:await yolEkle(yuk(form()))},'Gönderi oluşturuldu');if(!r.error){taslakSil();S.tab='liste';S.alt=''}}
else if(a==='takip')takipAc(+id);
else if(a==='gor'){delete S.draft.iptal;S.tab='liste';S.alt='';S.draft.kartAcik=+id;scrollTo(0,0)}
else if(a==='kartac'){delete S.draft.iptal;S.draft.kartAcik=S.draft.kartAcik===+id?0:+id;scrollTo(0,0)}
else if(a==='iptal'){if(S.draft.iptal!==+id)S.draft.iptal=+id;else{delete S.draft.iptal;await cagir('iptal_et',{p_id:+id},'İptal edildi')}}
else if(a==='yildiz'){const[s,n]=id.split(':');koy('yildiz'+s,+n)}
else if(a==='puanla'){if(!val('yildiz'+id))return toast('Önce yıldız seç');await cagir('puan_ver',{p_id:+id,p_yildiz:val('yildiz'+id),p_yorum:val('yorum'+id)},'Teşekkürler')}
else if(a==='adreskaydet'){if(!String(form().duraklar[+id].adres||'').trim())return toast('Önce adresi yaz');S.draft.adresKaydet=+id;S.draft.adresAc=null}
else if(a==='adresonay'){const d=form().duraklar[S.draft.adresKaydet];const r=await cagir('adres_kaydet',{p_baslik:val('adresBaslik'),p:d},'Adres kaydedildi');if(!r.error){delete S.draft.adresKaydet;delete S.draft.adresBaslik}}
else if(a==='adreslerim'){S.draft.adresAc=S.draft.adresAc===+id?null:+id;S.draft.adresKaydet=null}
else if(a==='adressec'){const[i,n]=id.split(':'),k=S.adresler.find(x=>x.id===+n);if(k){form().duraklar[+i]={...k.veri};S.draft.adresAc=null;durakAc(+i);taslakSakla()}}
else if(a==='yeniadres')S.draft.adresEkle=true;
else if(a==='yeniharita'){const d=S.draft.yeniAdres??={};haritaAc(d,'Kayıtlı adres',r=>{if(!r.ilce){delete r.ilce;delete r.mahalle}else if(!r.mahalle&&r.ilce===d.ilce)delete r.mahalle;Object.assign(d,r);draw(true)})}
else if(a==='yenikaydet'){const{baslik,...d}=S.draft.yeniAdres||{};if(!String(baslik||'').trim())return toast('Adres başlığı yaz');if(!d.ilce||!d.mahalle||!String(d.adres||'').trim())return toast('İlçe, mahalle ve sokak gerekli');const r=await cagir('adres_kaydet',{p_baslik:baslik,p:d},'Adres kaydedildi');if(!r.error){delete S.draft.yeniAdres;delete S.draft.adresEkle}}
else if(a==='adressil')await cagir('adres_sil',{p_id:+id},'Silindi');
else if(a==='tekrar'){const o=S.siparis.find(x=>x.id===+id);delete S.draft.acik;S.draft.f={tur:o.tur==='ileri'?'standart':o.tur,arac:o.arac,agirlik:o.agirlik,icerik:o.icerik,odeyen:o.odeyen,yukleme:o.yukleme,deger:o.deger||'',duraklar:duraklar(o).map(({adres,ilce,lat,lon,bina,kat,daire,ad,tel,talimat})=>{const m=adres.match(/^(.+?) Mah\., (.*)$/);return{adres:m?m[2]:adres,mahalle:m?m[1]:'',ilce,lat,lon,bina,kat,daire,ad,tel,talimat}})};S.tab='yeni';S.alt='';scrollTo(0,0)}
else if(a==='kaydet'){const r=await cagir('profil_guncelle',{p_ad:val('p_ad',S.me.ad),p_tel:val('p_tel',S.me.tel)},'Kaydedildi');if(!r.error){delete S.draft.p_ad;delete S.draft.p_tel}}
else if(a==='silme'){if(!S.draft.silOnay)S.draft.silOnay=true;else{delete S.draft.silOnay;await cagir('silme_iste',{},'Hesabın silindi')}}
else if(a==='basvur'){const i=S.isletme.find(x=>x.kullanici===S.me.id);const r=await cagir('isletme_basvur',{p_unvan:val('i_unvan',i?.unvan||''),p_vergi_no:val('i_no',i?.vergi_no||''),p_daire:val('i_daire',i?.vergi_dairesi||'')},'Başvurun alındı');if(!r.error)delete S.draft.isduzen}
 else if(a==='isduzen'){S.draft.isduzen=1}}};
// teslimat duraklarını en yakın komşu sırasıyla diz
function sirala(){const f=form(),yer=d=>d.lat?[+d.lat,+d.lon]:(i=>i?[+i.lat,+i.lon]:null)(S.ilce.find(i=>i.ad===d.ilce));if(f.duraklar.some(d=>!yer(d)))return toast('Önce tüm ilçeleri seç');const kalan=f.duraklar.slice(1),sira=[f.duraklar[0]];while(kalan.length){const a=yer(sira.at(-1)),u=d=>{const b=yer(d);return Math.hypot(b[0]-a[0],(b[1]-a[1])*.75)};kalan.sort((x,y)=>u(x)-u(y));sira.push(kalan.shift())}f.duraklar=sira;toast('Rota sıralandı')}

// alt menüden sekmeye dokununca açık gönderi ve adres sayfası kapanır
document.addEventListener('click',e=>{if(e.target.closest('[data-tab]')){S.draft.kartAcik=0;S.draft.acik={}}},true);
