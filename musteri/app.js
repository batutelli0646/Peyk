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
const yuk=({rota,...f})=>({...f,duraklar:f.duraklar.map(({sira0,...d})=>({...d,adres:mahEkle(d.mahalle,d.adres)})),agirlik:+f.agirlik||2,deger:+String(f.deger||'').replace(/\D/g,'').slice(0,7)||0,yukleme:f.arac==='araba'&&!!f.yukleme,planli:f.planli?f.planli+':00+03:00':''});
let fiyatAnahtar='',fiyatZaman;
const seciliFiyat=()=>S.fiyatlar?.bekle?{bekle:true}:S.fiyatlar?.[form().tur]||(S.fiyatlar?.hata?{hata:S.fiyatlar.hata}:null);
// dört teslimat türünün fiyatı birlikte hesaplanır ki kartlarda yan yana görünsün
function fiyatla(){if(!S.me)return;const p=yuk(form());const hazir=p.duraklar.every(d=>d.ilce);const k=hazir?JSON.stringify([p.arac,p.agirlik,p.yukleme,p.deger,p.kod,p.planli,p.duraklar.map(d=>[d.ilce,d.lat,d.lon,d.mahalle,d.adres,d.bina])]):'';if(k===fiyatAnahtar)return;fiyatAnahtar=k;clearTimeout(fiyatZaman);
// seçim değişince eski tutar ekranda kalmasın
const yaz=v=>{S.fiyatlar=v;const e=$('fiyat');if(e)e.innerHTML=fiyatHtml();for(const[t]of HIZMET){const x=$('fy-'+t);if(x)x.textContent=kartFiyati(t)}};yaz(k?{bekle:true}:null);if(!k)return;
fiyatZaman=setTimeout(async()=>{const q=await yolEkle(p),sonuc={};
  await Promise.all(HIZMET.map(async([t])=>{if(t==='ileri'&&!q.planli||t==='oncelikli'&&q.duraklar.length>2)return;
    const{data,error}=await sb.rpc('hesapla',{p:{...q,tur:t,...(t==='oncelikli'&&q.arac!=='motor'?{arac:'motor',agirlik:2}:{})}});if(error)sonuc.hata=cevir(error);else sonuc[t]=data}));
  if(k===fiyatAnahtar)yaz(sonuc)},1200)}

const secim=(alan,liste,d)=>`<div class="secim">${liste.map(([v,t,a,s])=>`<button class="${(form()[alan]||d)===v?'on':''}" data-a="sec" data-id="${alan}:${v}">${s?ikon(s):''}<b>${t}</b><small>${a}</small></button>`).join('')}</div>`;
function durakKart(d,i){const k='f.duraklar.'+i+'.';return `<div class="two">${btn('harita',d.lat?'Haritada seçildi ✓ Değiştir':'Haritadan seç',1,i)}${adresDugme(i)}</div>${adresListe(i)}<div class="two">${pick(k+'ilce','İlçe')}${pickMah(k+'mahalle',d.ilce)}</div>${field(k+'adres','Sokak / cadde ve diğer bilgiler')}${sokakAlani(k)}<div class="ucu">${field(k+'bina','Apartman No')}${field(k+'kat','Kat')}${field(k+'daire','Daire No')}</div>${field(k+'ad',i?'Alıcı adı':'Gönderen adı')}${field(k+'tel',i?'Alıcı telefonu':'Telefonun','','inputmode="tel"')}${field(k+'talimat','Kurye için not')}${S.draft.adresKaydet===i?field('adresBaslik','Adres başlığı (Ev, İş…)')+btn('adresonay','Kaydet',1):btn('adreskaydet','Adresi kaydet',0,i)}${btn('durakkapat','Tamam',1,i)}`}
const adresDugme=i=>(S.adresler||[]).length?btn('adreslerim','Kayıtlı adreslerim ('+S.adresler.length+')',0,i):'<span></span>';
const adresListe=i=>S.draft.adresAc===i?(S.adresler||[]).map(a=>`<div class="kayitli"><button class="btn" data-a="adressec" data-id="${i}:${a.id}"><b>${esc(a.baslik)}</b> <span class="mut">${esc([a.veri.adres,a.veri.ilce].filter(Boolean).join(', '))}</span></button><button class="ikon" data-a="adressil" data-id="${a.id}" aria-label="Kayıtlı adresi sil">×</button></div>`).join(''):'';
function adresSayfa(i){const f=form(),n=f.duraklar.length;return ust(durakAdi(i,n).replace(' adresi','<br>adresi'),'Haritadan seç ya da elle yaz',{geri:`data-a="durakkapat" data-id="${i}"`,sag:i&&n>2?btn('sil','Adresi kaldır',0,i):''})+`<main>${durakKart(f.duraklar[i],i)}</main>`}
// teslim edilmiş gönderide kart açık durur; diğer durumlarda önce düğme görünür
function tekrarKutu(o){if(!isletmeli())return'';if(o.durum!=='teslim'&&S.draft.tekrar!==o.id)return btn('gunluk','Her gün tekrarla',0,o.id);
return `<div class="card"><b class="kart-bas">Her gün tekrarla</b><span class="mut">İşletme hesabı: gönderi her gün bu saatte kendiliğinden açılır.</span>${field('tsaat','Saat','','type="time"')}${btn('gunlukkaydet','Kaydet',1,o.id)}</div>`}
const tekrarListe=()=>(S.tekrarlar||[]).map(t=>`<div class="card">${row('Her gün',esc(t.saat.slice(0,5)))}<span class="mut">${t.veri.duraklar.length-1} teslimat · ${esc(t.veri.duraklar[0].ilce)} → ${esc(t.veri.duraklar.at(-1).ilce)}</span>${t.hata?`<span class="err">Son deneme açılamadı: ${esc(t.hata)}</span>`:''}${btn('gunluksil','Tekrarı durdur',0,t.id)}</div>`).join('');
function puanKutu(o){const p=(S.puanlar||[]).find(x=>x.siparis_id===o.id);if(p)return row('Puanın','★'.repeat(p.yildiz)+'☆'.repeat(5-p.yildiz));const n=val('yildiz'+o.id,0);
return`<div class="yildizlar">${[1,2,3,4,5].map(v=>`<button class="${v<=n?'on':''}" data-a="yildiz" data-id="${o.id}:${v}" aria-label="${v} yıldız">★</button>`).join('')}</div>${n?field('yorum'+o.id,'Yorumun (isteğe bağlı)')+btn('puanla','Puanı gönder',1,o.id):''}`}
const durumAdi=o=>['bekliyor','teklif'].includes(o.durum)?'Kurye aranıyor':DURUM[o.durum];
const cipSinif=o=>({teslim:'ac',iptal:'kirmizi',bekliyor:'w',teklif:'w'}[o.durum]||'');
function liste(){const hepsi=benim(),acikKart=hepsi.find(o=>o.id===S.draft.kartAcik);if(acikKart)return ayrinti(acikKart);
const bitti=S.alt==='biten',q=String(val('ara')).toLocaleLowerCase('tr');
const l=hepsi.filter(o=>['teslim','iptal'].includes(o.durum)===bitti).filter(o=>!bitti||!q||(o.id+' '+duraklar(o).map(tamAdres).join(' ')+' '+o.icerik).toLocaleLowerCase('tr').includes(q)).reverse();
return ust('Gönderiler',bitti?'Geçmiş':l.length?l.length+' gönderin sürüyor':'Aktif')+`<main><div class="sekme"><button class="${bitti?'':'on'}" data-a="geri">Aktif</button><button class="${bitti?'on':''}" data-a="alt" data-id="biten">Geçmiş</button></div>${bitti?field('ara','Gönderi ara'):bildirimKutu()}<div id="gliste">
${l.map(o=>`<button class="ozet-kart" data-a="kartac" data-id="${o.id}"><span><u class="chip ${cipSinif(o)}">${durumAdi(o)}</u><b>${esc(kisa(o))}</b><small>No. ${o.id} · ${bitti?zaman(o.teslim_zamani||o.olusturma):TUR[o.tur]}</small></span><strong>${tl(o.ucret)}</strong><i>›</i></button>`).join('')||(bitti?bos('Kayıt yok.'):mbos('box','Yolda gönderin yok','Paketini vermek için birkaç dokunuş yeter.'))}</div></main>`}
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
<div class="tutar-kutu"><span>${o.durum==='iptal'?'Ücret (alınmadı)':o.veresiye?'Ücret (haftalık hesaba)':'Ücret ('+(o.odeyen==='alici'?'alıcı':'gönderen')+' nakit öder)'}</span><b>${tl(o.ucret)}</b></div>${beklemeNotu(o)}
${!bitti&&!k?btn('takip','Kuryenin konumunu gör',1,o.id):''}
${tekrarKutu(o)}
${o.durum==='alindi'?'<span class="mut">Paket teslim alındı, iptal için destekten yaz.</span>':bitti?'':sor?`${durumKart(MYOL.uyari,'İptal edilsin mi?','Paket alınmadan iptal ücretsiz.','kirmizi')}<button class="btn kirmizi-d" data-a="iptal" data-id="${o.id}">Evet, iptal et</button>`:`<button class="btn sil" data-a="iptal" data-id="${o.id}">İptal et</button>`}</main>`}

// kurye adresteyken bekleme kuralı, ücret eklendiyse tutarı
const beklemeNotu=o=>{const b=o.bekleme?row('İçindeki bekleme ücreti',tl(o.bekleme)):'',d=['kabul','alindi'].includes(o.durum)&&duraklar(o).find(x=>x.varis&&!x.bitis);
  return b+(d?`<span class="mut">Kurye ${d.sira?'teslimat':'alım'} adresinde. 15 dakika ücretsiz bekler, sonrası dakikası ${tl(S.ayar.bekleme_dk??5)}.</span>`:'')};
const YASAK=['Patlayıcı, yanıcı ve parlayıcı maddeler','Ateşli silah, mühimmat, silah taklidi, kesici aletler','Uyuşturucu, kaçak ve satışı yasak ürünler','Canlı hayvan','Tehlikeli kimyasallar ve biyolojik materyal','Tütün, elektronik sigara ve alkol','Nakit para, döviz, çek, değerli evrak ve kıymetli maden','Sıcaktan bozulan ürünler','Sızdıran veya güvenli paketlenmemiş ürünler'];
const metin=(t,p,s='',sag='')=>ust(t,s,{geri:'data-a="geri"',sag})+`<main>${p}</main>`;
// yasak ürün çizimleri (Phosphor, MIT)
const YASAK_CIZIM=["<path fill=\"currentColor\" d=\"M183.89 153.34a57.6 57.6 0 0 1-46.56 46.55a9 9 0 0 1-1.33.11a8 8 0 0 1-1.32-15.89c16.57-2.79 30.63-16.85 33.44-33.45a8 8 0 0 1 15.78 2.68ZM216 144a88 88 0 0 1-176 0c0-27.92 11-56.47 32.66-84.85a8 8 0 0 1 11.93-.89l24.12 23.41l22-60.41a8 8 0 0 1 12.63-3.41C165.21 36 216 84.55 216 144m-16 0c0-46.09-35.79-85.92-58.21-106.33l-22.27 61.07a8 8 0 0 1-13.09 3L80.06 76.16C64.09 99.21 56 122 56 144a72 72 0 0 0 144 0\"/>", "<path fill=\"currentColor\" d=\"M231.87 32.13a27.84 27.84 0 0 0-39.32 0L18.34 206.4a8 8 0 0 0 3.86 13.45A160.7 160.7 0 0 0 58.4 224c32.95 0 65.92-10.2 96.95-30.23c31.76-20.5 50.19-43.82 51-44.81a8 8 0 0 0-.64-10.59L185.32 118l46.55-46.56a27.85 27.85 0 0 0 0-39.31M189.1 144.44a220.4 220.4 0 0 1-42.86 36.16c-34.43 22.1-69.94 30.92-105.77 26.3L146 101.33Zm31.46-84.3L174 106.7L157.32 90l46.55-46.56a11.8 11.8 0 0 1 16.69 16.69Z\"/>", "<path fill=\"currentColor\" d=\"M216.42 39.6a53.26 53.26 0 0 0-75.32 0L39.6 141.09a53.26 53.26 0 0 0 75.32 75.31l101.51-101.49a53.31 53.31 0 0 0-.01-75.31M103.61 205.09a37.26 37.26 0 0 1-52.7-52.69L96 107.31L148.7 160Zm101.5-101.49L160 148.69L107.32 96l45.1-45.09a37.26 37.26 0 0 1 52.69 52.69m-15.43-21.26a8 8 0 0 1 0 11.32l-24 24a8 8 0 1 1-11.31-11.32l24-24a8 8 0 0 1 11.31 0\"/>", "<path fill=\"currentColor\" d=\"M212 80a28 28 0 1 0 28 28a28 28 0 0 0-28-28m0 40a12 12 0 1 1 12-12a12 12 0 0 1-12 12M72 108a28 28 0 1 0-28 28a28 28 0 0 0 28-28m-28 12a12 12 0 1 1 12-12a12 12 0 0 1-12 12m48-32a28 28 0 1 0-28-28a28 28 0 0 0 28 28m0-40a12 12 0 1 1-12 12a12 12 0 0 1 12-12m72 40a28 28 0 1 0-28-28a28 28 0 0 0 28 28m0-40a12 12 0 1 1-12 12a12 12 0 0 1 12-12m23.12 100.86a35.3 35.3 0 0 1-16.87-21.14a44 44 0 0 0-84.5 0A35.25 35.25 0 0 1 69 148.82A40 40 0 0 0 88 224a39.5 39.5 0 0 0 15.52-3.13a64.1 64.1 0 0 1 48.87 0a40 40 0 0 0 34.73-72ZM168 208a24 24 0 0 1-9.45-1.93a80.14 80.14 0 0 0-61.19 0a24 24 0 0 1-20.71-43.26a51.22 51.22 0 0 0 24.46-30.67a28 28 0 0 1 53.78 0a51.27 51.27 0 0 0 24.53 30.71A24 24 0 0 1 168 208\"/>", "<path fill=\"currentColor\" d=\"M221.69 199.77L160 96.92V40h8a8 8 0 0 0 0-16H88a8 8 0 0 0 0 16h8v56.92L34.31 199.77A16 16 0 0 0 48 224h160a16 16 0 0 0 13.72-24.23Zm-110.83-96.52a7.93 7.93 0 0 0 1.14-4.11V40h32v59.14a7.93 7.93 0 0 0 1.14 4.11L183.36 167c-12 2.37-29.07 1.37-51.75-10.11c-15.91-8.05-31.05-12.32-45.22-12.81ZM48 208l28.54-47.58c14.25-1.74 30.31 1.85 47.82 10.72c19 9.61 35 12.88 48 12.88a69.9 69.9 0 0 0 19.55-2.7L208 208Z\"/>", "<path fill=\"currentColor\" d=\"m205.33 103.67l-21.77-73.93a8 8 0 0 0-7.67-5.74H80.11a8 8 0 0 0-7.67 5.74l-21.77 73.93a63.46 63.46 0 0 0 17.42 64.67A87.4 87.4 0 0 0 120 191.63V232H88a8 8 0 1 0 0 16h80a8 8 0 1 0 0-16h-32v-40.37a87.4 87.4 0 0 0 51.91-23.29a63.46 63.46 0 0 0 17.42-64.67M86.09 40h83.82L190 108.19c.09.3.17.6.25.9c-21.42 7.68-45.54-1.6-58.63-8.23c-25.19-12.75-45.19-14.37-59.94-11.93ZM177 156.65a71.69 71.69 0 0 1-98 0a47.55 47.55 0 0 1-13-48.46l.45-1.52c12-4.06 31.07-5.14 57.93 8.47c11.15 5.65 29.16 12.85 48.43 12.85a68.6 68.6 0 0 0 19.05-2.6A47.2 47.2 0 0 1 177 156.65\"/>", "<path fill=\"currentColor\" d=\"M128 88a40 40 0 1 0 40 40a40 40 0 0 0-40-40m0 64a24 24 0 1 1 24-24a24 24 0 0 1-24 24m112-96H16a8 8 0 0 0-8 8v128a8 8 0 0 0 8 8h224a8 8 0 0 0 8-8V64a8 8 0 0 0-8-8m-46.35 128H62.35A56.78 56.78 0 0 0 24 145.65v-35.3A56.78 56.78 0 0 0 62.35 72h131.3A56.78 56.78 0 0 0 232 110.35v35.3A56.78 56.78 0 0 0 193.65 184M232 93.37A40.8 40.8 0 0 1 210.63 72H232ZM45.37 72A40.8 40.8 0 0 1 24 93.37V72ZM24 162.63A40.8 40.8 0 0 1 45.37 184H24ZM210.63 184A40.8 40.8 0 0 1 232 162.63V184Z\"/>", "<path fill=\"currentColor\" d=\"M128 153V48a8 8 0 0 0-16 0v105a32 32 0 1 0 16 0m-8 47a16 16 0 1 1 16-16a16 16 0 0 1-16 16m40-66V48a40 40 0 0 0-80 0v86a64 64 0 1 0 80 0m-40 98a48 48 0 0 1-27.42-87.4A8 8 0 0 0 96 138V48a24 24 0 0 1 48 0v90a8 8 0 0 0 3.42 6.56A48 48 0 0 1 120 232m57.3-151.23a8 8 0 0 1 2.33-11.07c15-9.79 26.87-4.75 35.51-1.06c7.86 3.36 12.62 5.36 20.49.25a8 8 0 0 1 8.74 13.41C237.88 86.53 232 88 226.69 88c-7 0-12.92-2.54-17.83-4.63C201 80 196.24 78 188.37 83.11a8 8 0 0 1-11.07-2.34m69.4 22.46a8 8 0 0 1-2.33 11.07c-6.49 4.23-12.37 5.7-17.68 5.7c-7 0-12.92-2.54-17.83-4.63c-7.87-3.36-12.62-5.38-20.49-.25a8 8 0 0 1-8.74-13.41c15-9.79 26.87-4.75 35.51-1.06c7.87 3.36 12.62 5.39 20.49.25a8 8 0 0 1 11.07 2.33\"/>", "<path fill=\"currentColor\" d=\"M174 47.75a254.2 254.2 0 0 0-41.45-38.3a8 8 0 0 0-9.18 0A254.2 254.2 0 0 0 82 47.75C54.51 79.32 40 112.6 40 144a88 88 0 0 0 176 0c0-31.4-14.51-64.68-42-96.25M128 216a72.08 72.08 0 0 1-72-72c0-57.23 55.47-105 72-118c16.53 13 72 60.75 72 118a72.08 72.08 0 0 1-72 72m55.89-62.66a57.6 57.6 0 0 1-46.56 46.55a9 9 0 0 1-1.33.11a8 8 0 0 1-1.32-15.89c16.57-2.79 30.63-16.85 33.44-33.45a8 8 0 0 1 15.78 2.68Z\"/>"];
const yasakSatir=(x,i)=>`<div class="msatir yasak"><i><svg viewBox="0 0 256 256" width="26" height="26" aria-hidden="true">${YASAK_CIZIM[i]}</svg></i><span><b>${x}</b></span><em><u>✕</u></em></div>`;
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
if(S.alt==='adresler'){const l=S.adresler||[],k='yeniAdres.';return metin(S.draft.adresEkle?'Yeni<br>adres':'Adreslerim',S.draft.adresEkle?`${field(k+'baslik','Adres başlığı (Ev, İş…)')}${btn('yeniharita',val(k+'lat')?'Haritada seçildi ✓ Değiştir':'Haritadan seç')}<div class="two">${pick(k+'ilce','İlçe')}${pickMah(k+'mahalle',val(k+'ilce'))}</div>${field(k+'adres','Sokak / cadde ve diğer bilgiler')}${sokakAlani(k)}<div class="ucu">${field(k+'bina','Apartman No')}${field(k+'kat','Kat')}${field(k+'daire','Daire No')}</div>${btn('yenikaydet','Adresi kaydet',1)}`:`${l.map(a=>`<div class="msatir tek"><i>${ikon('map')}</i><span><b>${esc(a.baslik)}</b><small>${esc(tamAdres({...a.veri,adres:mahEkle(a.veri.mahalle,a.veri.adres)}))}</small></span><button class="ikon" data-a="adressil" data-id="${a.id}" aria-label="Kayıtlı adresi sil">×</button></div>`).join('')||mbos('home','Kayıtlı adresin yok','Evini ya da iş yerini kaydet, bir daha yazma.')}${btn('yeniadres',l.length?'+ Yeni adres':'Yeni adres',1)}`,S.draft.adresEkle?'':l.length+' kayıtlı adres')}
if(S.alt==='isletme')return isletmeEkran();
if(S.alt==='yasak')return metin('Bunları<br>taşımıyoruz',`${satirlar(YASAK.map(yasakSatir))}${btn('forma','Forma dön',1)}`,'Gönderilemeyecek ürünler');
if(S.alt==='hakkinda')return metin('Hakkında',`<div class="card"><b>Peyk · deneme sürümü</b><span class="mut">Sokak adları: © OpenStreetMap katkıda bulunanlar (ODbL).</span></div>${sartMetni()}`);
return ''}
function destek(){return ust('Destek','Bize yaz')+`<main>${DESTEK_SAATI}${sohbet(S.me.id)}<h2>Sık sorulan sorular</h2>${sssListe()}</main>`}
function profil(){const ad=String(S.me.ad||'');return ust('Profil','')+`<main><div class="koyu-kart kisi"><i>${esc(ad.charAt(0).toLocaleUpperCase('tr'))}</i><span><b>${esc(ad)}</b><span class="soluk">${esc(S.me.tel||'Müşteri hesabı')}</span></span></div>${satirlar([['bilgi','Kişisel bilgiler','Ad, telefon, e-posta','user'],['adresler','Adreslerim',(S.adresler||[]).length+' kayıtlı adres','map'],['isletme','İşletme hesabı','Haftalık ödeme','isyeri'],['yasak','Gönderilemeyecek ürünler','','yasak'],['hakkinda','Hakkında','Şartlar ve gizlilik','bilgi']].map(([k,t,a,s])=>satir(s,t,a,'›',`data-a="alt" data-id="${k}"`)))}<button class="btn sil" data-a="cikis">Çıkış yap</button>${instaBag()}</main>`}

const APP={ad:'musteri',
async ek(){const r=await Promise.all([hepsi('adres','id'),hepsi('puan','siparis_id'),sb.rpc('kurye_telleri'),sb.rpc('gizli_teller'),hepsi('tekrar','id')]);const h=r.find(x=>x.error);if(h)throw h.error;const[a,p,t,g,tk]=r.map(x=>x.data);Object.assign(S,{adresler:a,puanlar:p,tel:t,gizli:g,tekrarlar:tk.filter(x=>x.musteri===S.oturum.user.id)})},
tab:'ana',renk:'#12372A',logo:['#12372A','#9ACD32'],hos:['#12372A','#9ACD32'],slogan:'Paketin yola çıksın.',nav:[['ana','home','Ana sayfa'],['liste','box','Gönderiler'],['yeni','plus','Yeni'],['destek','chat','Destek'],['profil','user','Profil']],
degisti(){if(S.alt==='eskiler'&&$('eliste')){$('eliste').innerHTML=eskiListe()}else if(S.tab==='yeni'){taslakSakla();fiyatla()}else if(S.alt==='biten'&&$('gliste')){const d=document.createElement('div');d.innerHTML=liste();$('gliste').innerHTML=d.querySelector('#gliste').innerHTML}},
ekran(){if(S.alt&&S.alt!=='biten'&&S.alt!=='eskiler'){const h=profilAlt();if(h)return h}
if(S.tab==='yeni'){if(S.alt==='eskiler')return eskiEkran();fiyatla();return yeniEkran()}
if(S.tab==='ana')return anaEkran();if(S.tab==='liste')return liste();if(S.tab==='destek')return destek();
return profil()},
async islem(a,id){
if(a==='sec'){const[k,v]=id.split(':'),f=form();f[k]=v;if(k==='arac')f.agirlik=v==='motor'?2:20;if(v==='oncelikli')f.duraklar.length=2}
else if(a==='icerik')form().icerik=id;
 else if(a==='dokum')S.draft.dokum=!S.draft.dokum;
else if(a==='gunluk'){S.draft.tekrar=+id;delete S.draft.tsaat}
else if(a==='gunlukkaydet'){if(!val('tsaat'))return toast('Saat seç');const r=await cagir('tekrar_ekle',{p_siparis:+id,p_saat:val('tsaat')},'Her gün bu saatte açılacak');if(!r.error){delete S.draft.tekrar;delete S.draft.tsaat}}
else if(a==='gunluksil')await cagir('tekrar_sil',{p_id:+id},'Tekrar durduruldu');
else if(a==='ekle'){const l=form().duraklar;l.push(d0());durakAc(l.length-1)}
else if(a==='durakac'){durakAc(+id);scrollTo(0,0)}
else if(a==='durakkapat'){durakAc(+id,false);rotaDiz()}
else if(a==='hizmet'){const f=form();f.tur=id;if(id==='ileri')acikSoru.add('zaman');if(id==='oncelikli'){f.duraklar.length=2;f.arac='motor';f.agirlik=2}S.tab='yeni';S.alt='';scrollTo(0,0)}
else if(a==='sil'){if(!await secimPenceresi('Bu adres kaldırılsın mı?','',['Evet, kaldır']))return;form().duraklar.splice(+id,1);delete S.draft.acik;rotaDiz();scrollTo(0,0)}
else if(a==='takas'){form().duraklar.reverse();delete S.draft.acik}
else if(a==='rota'){rotaAcKapa();delete S.draft.acik}
else if(a==='temizle'){if(!S.draft.temizOnay)S.draft.temizOnay=1;else{delete S.draft.temizOnay;taslakSil()}}
else if(a==='harita'){const d=form().duraklar[+id];haritaAc(d,+id?'Teslimat adresi':'Alım adresi',r=>{if(!r.ilce){delete r.ilce;delete r.mahalle}else if(!r.mahalle&&r.ilce===d.ilce)delete r.mahalle;Object.assign(d,r);durakAc(+id);taslakSakla();draw(true);fiyatla()})}
else if(a==='forma'){S.alt='';draw(true)}
else if(a==='isletmeye'){S.tab='profil';S.alt='isletme'}
else if(a==='olustur'){const eksik=form().duraklar.findIndex(d=>!d.mahalle||!String(d.adres||'').trim());if(eksik>=0){durakAc(eksik);return toast((eksik?'Teslimat':'Alım')+' adresinde mahalle ve sokak gerekli')}const tel=form().duraklar.findIndex(d=>!/^0\d{10}$/.test(d.tel||''));if(tel>=0){durakAc(tel);return toast((tel?'Alıcı':'Gönderen')+' telefonu 0 ile başlayan 11 hane olmalı')}const r=await cagir('yeni_gonderi',{p:await yolEkle(yuk(form()))},'Gönderi oluşturuldu');if(!r.error){taslakSil();S.tab='liste';S.alt=''}}
else if(a==='takip')takipAc(+id);
else if(a==='gor'){delete S.draft.iptal;S.tab='liste';S.alt='';S.draft.kartAcik=+id;scrollTo(0,0)}
else if(a==='kartac'){delete S.draft.iptal;S.draft.kartAcik=S.draft.kartAcik===+id?0:+id;scrollTo(0,0)}
else if(a==='iptal'){delete S.draft.iptal;await iptalSor(id,IPTAL_MUSTERI)}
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

// alt menüden sekmeye dokununca açık gönderi ve adres sayfası kapanır
document.addEventListener('click',e=>{if(e.target.closest('[data-tab]')){S.draft.kartAcik=0;S.draft.acik={}}},true);
