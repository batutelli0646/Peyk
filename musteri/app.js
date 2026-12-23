const benim=()=>S.siparis.filter(o=>o.musteri===S.me.id);
const d0=()=>({adres:'',ilce:''});
const form=()=>{const f=S.draft.f??={tur:'standart',arac:'motor',agirlik:2,odeyen:'gonderen',duraklar:[d0(),d0()]};f.duraklar[0].ad??=S.me.ad;f.duraklar[0].tel??=S.me.tel;return f};
const yuk=f=>({...f,duraklar:f.duraklar.map(d=>({...d,adres:mahEkle(d.mahalle,d.adres)})),agirlik:+f.agirlik||2,deger:Math.round(+f.deger)||0,planli:f.planli?f.planli+':00+03:00':''});
let fiyatAnahtar='',fiyatZaman;
function fiyatHtml(){const f=S.fiyat;return f?.hata?`<span class="mut">${esc(f.hata)}</span>`:f?`<div class="row"><span class="mut">${f.km} km${f.indirim?' · indirim '+tl(f.indirim):''}</span><span class="big">${tl(f.ucret)}</span></div>${f.kod_notu?`<span class="mut">${esc(f.kod_notu)}</span>`:''}`:'<span class="mut">İlçeleri seçince ücret görünür.</span>'}
function fiyatla(){clearTimeout(fiyatZaman);fiyatZaman=setTimeout(async()=>{if(!S.me)return;const p=yuk(form());const hazir=p.duraklar.every(d=>d.ilce);const k=hazir?JSON.stringify([p.tur,p.arac,p.agirlik,p.yukleme,p.kod,p.duraklar.map(d=>[d.ilce,d.lat,d.lon])]):'';if(k===fiyatAnahtar)return;fiyatAnahtar=k;if(!k)S.fiyat=null;else{const{data,error}=await sb.rpc('hesapla',{p});if(k!==fiyatAnahtar)return;S.fiyat=error?{hata:cevir(error)}:data}const e=$('fiyat');if(e)e.innerHTML=fiyatHtml()},500)}

const secim=(alan,liste)=>`<div class="secim">${liste.map(([v,t,a])=>`<button class="${form()[alan]===v?'on':''}" data-a="sec" data-id="${alan}:${v}">${t}<small>${a}</small></button>`).join('')}</div>`;
function durakKart(d,i,n){const k='f.duraklar.'+i+'.';return `<div class="card"><div class="row"><b>${i?'Teslimat adresi'+(n>2?' '+i:''):'Alım adresi'}</b>${i&&n>2?`<button class="ikon" data-a="sil" data-id="${i}" aria-label="Adresi kaldır">×</button>`:''}</div>${btn('harita',d.lat?'Haritada seçildi ✓ Değiştir':'Haritadan seç',0,i)}${field(k+'adres','Sokak / cadde ve diğer bilgiler')}${pick(k+'ilce','İlçe')}${pickMah(k+'mahalle',d.ilce)}<div class="ucu">${field(k+'bina','Apartman No')}${field(k+'kat','Kat')}${field(k+'daire','Daire No')}</div>${field(k+'ad',i?'Alıcı adı':'Gönderen adı')}${field(k+'tel',i?'Alıcı telefonu':'Telefonun','','inputmode="tel"')}${field(k+'talimat','Kurye için not')}</div>`}
function yeniEkran(){const f=form(),n=f.duraklar.length,y=S.ayar;
return head('Yeni gönderi','İstanbul içi')+`<main>${secim('tur',[['standart','1-2 saat','En yakın kurye'],['oncelikli','60 dakika','Sana özel kurye'],['aynigun','Aynı gün','13:00’e kadar ver, %'+y.aynigun_indirim+' indirimli'],['ileri','İleri tarih','Gün ve saat seç']])}
${f.tur==='aynigun'?'<span class="mut">13:00’ten sonra verilen aynı gün gönderileri ertesi gün teslim edilir.</span>':''}${f.tur==='ileri'?field('f.planli','Alım günü ve saati','','type="datetime-local"'):''}
${secim('arac',[['motor','Motor','20 kg’a kadar'],['araba','Araba','200 kg’a kadar']])}
${f.duraklar.map((d,i)=>durakKart(d,i,n)).join('')}
<div class="two">${n<6&&f.tur!=='oncelikli'?btn('ekle','+ Adres ekle'):'<span></span>'}${n>3?btn('sirala','Kısa rotaya diz'):n===2?btn('takas','Adresleri değiştir'):'<span></span>'}</div>
<b style="font-size:17px">Paket</b>${sec('f.agirlik','Ağırlık',(f.arac==='motor'?[2,5,10,15,20]:[20,50,100,200]).map(k=>{const u=y.kg_ucret?.[f.arac[0]+k];return[k,k+' kg’a kadar'+(u?' (+'+tl(u)+')':'')]}),2)}${field('f.icerik','İçinde ne var?')}<div class="secim cipler">${['Evrak','Koli','Yemek','Hediye','Çiçek','Giyim','Elektronik'].map(t=>`<button style="min-width:0;min-height:44px;flex:0 0 auto" class="${f.icerik===t?'on':''}" data-a="icerik" data-id="${t}">${t}</button>`).join('')}</div>${btn('alt','Gönderilemeyecek ürünler',0,'yasak')}${field('f.deger','Paketin değeri (₺)','','inputmode="numeric"')}${onay('f.yukleme','Yükleme / boşaltma gerekiyor (+'+tl(y.yukleme_ucret)+')')}
<b style="font-size:17px">Ödeme</b>${sec('f.odeyen','Nakit ödemeyi kim yapacak?',[['gonderen','Gönderen (alımda)'],['alici','Alıcı (teslimde)']],'gonderen')}${field('f.kod','İndirim kodu','','autocapitalize="characters"')}
<span class="mut">Adreste ilk ${y.bekleme_ucretsiz} dakika bekleme ücretsiz, sonrası dakikası ${tl(y.bekleme_dk)}.</span>
<div class="card alt"><div id="fiyat">${fiyatHtml()}</div>${btn('olustur','Gönderiyi oluştur',1)}</div>${btn('temizle','Formu temizle')}</main>`}

const paylas=(d,o)=>!d.sira||!S.kod[d.id]||d.bitis||['iptal','teslim'].includes(o.durum)?'':`<div class="row" style="align-self:stretch"><span class="mut">Teslimat kodu</span><span class="big" style="letter-spacing:5px">${S.kod[d.id]}</span></div><a class="btn" href="https://wa.me/${waNo(d.tel)}?text=${encodeURIComponent('Peyk gönderin yolda. Kuryeye söyleyeceğin teslimat kodu: '+S.kod[d.id])}" target="_blank" rel="noopener">Kodu alıcıya WhatsApp’tan gönder</a>`;
const waNo=t=>{const n=String(t).replace(/\D/g,'');return n.length===10?'90'+n:n.replace(/^0/,'90')};
function liste(){const hepsi=benim(),bitti=S.alt==='biten',q=String(val('ara')).toLocaleLowerCase('tr');
const l=hepsi.filter(o=>['teslim','iptal'].includes(o.durum)===bitti).filter(o=>!bitti||!q||(o.id+' '+duraklar(o).map(tamAdres).join(' ')+' '+o.icerik).toLocaleLowerCase('tr').includes(q)).reverse();
return head('Gönderiler',bitti?'Tamamlanan':'Aktif')+`<main><div class="two">${btn('geri','Aktif',!bitti)}${btn('alt','Tamamlanan',bitti,'biten')}</div>${bitti?field('ara','Gönderi ara')+btn('yenile','Ara'):''}
${l.map(o=>{if(bitti)return kart(o,btn('tekrar','Aynısını tekrar gönder',0,o.id));const n={bekliyor:1,teklif:1,kabul:2,alindi:3}[o.durum],k=['bekliyor','teklif'].includes(o.durum);return `<div class="card">${steps(n)}<div class="row"><b style="font-size:17px">${k?'Kurye aranıyor':DURUM[o.durum]}</b><span class="mut">No. ${o.id}</span></div>${o.kurye_ad&&!k?row('Kurye',esc(o.kurye_ad)):''}${rota(o,paylas)}<span class="mut">${ozet(o)}</span>${row('Ücret ('+(o.odeyen==='alici'?'alıcı':'gönderen')+' nakit öder)',tl(o.ucret))}${o.bekleme?row('Bunun bekleme ücreti',tl(o.bekleme)):''}${k?btn('iptal','İptal et',0,o.id):''}</div>`}).join('')||bos(bitti?'Kayıt yok.':'Yolda gönderin yok.')}${!bitti&&!S.isletme.some(i=>i.kullanici===S.me.id)?`<div class="card"><b>İşletme misin?</b><span class="mut">Vergi bilgini ekle, düzenli gönderilerin için kayıt açalım.</span>${btn('isletmeye','İşletme hesabı başvurusu',1)}</div>`:''}</main>`}

const YASAK=['Patlayıcı, yanıcı ve parlayıcı maddeler','Ateşli silah, mühimmat, silah taklidi, kesici aletler','Uyuşturucu, kaçak ve satışı yasak ürünler','Canlı hayvan','Tehlikeli kimyasallar ve biyolojik materyal','Tütün, elektronik sigara ve alkol','Nakit para ve kıymetli maden','Sızdıran veya güvenli paketlenmemiş ürünler'];
const SSS=[['Kurye ne zaman atanır?','Gönderin oluşunca operasyon ekibi uygun kuryeye teklif eder. Kurye kabul edince adı Gönderiler ekranında görünür.'],['Teslimat kodu ne işe yarar?','Her teslimat adresinin ayrı kodu vardır. Alıcı kodu kuryeye söyler; kod girilmeden teslimat kapanmaz.'],['Bekleme ücreti nasıl işler?','Kurye adrese vardığını işaretledikten sonra ücretsiz süre aşılırsa dakika başına ücret eklenir.'],['Gönderimi iptal edebilir miyim?','Kurye kabul edene kadar uygulamadan iptal edebilirsin. Sonrası için destekten yaz.']];
const metin=(t,p)=>geri(t)+`<main>${p}</main>`;
function profilAlt(){const b=benim().filter(o=>o.durum==='teslim'),top=b.reduce((t,o)=>t+o.ucret,0),isl=S.isletme.find(i=>i.kullanici===S.me.id);
if(S.alt==='bilgi')return metin('Kişisel bilgiler',`${field('p_ad','Ad veya firma',S.me.ad)}${field('p_tel','Telefon',S.me.tel,'inputmode="tel"')}${btn('kaydet','Kaydet',1)}<div class="card mut">${esc(S.oturum.user.email||'')}</div>${field('p_sifre','Yeni şifre','','type="password" autocomplete="new-password"')}${btn('sifre','Şifreyi değiştir')}${S.me.silme_talebi?bos('Hesap silme talebin alındı.'):btn('silme',S.draft.silOnay?'Emin misin? Tekrar dokun':'Hesabımı silme talebi gönder')}`);
if(S.alt==='istatistik')return metin('İstatistikler',`<div class="card">${row('Teslim edilen gönderi',b.length)}${row('Toplam tutar',tl(top))}${row('Gönderi başına ortalama',tl(b.length?top/b.length:0))}</div>`);
if(S.alt==='isletme')return metin('İşletme hesabı',`${isl?`<div class="card">${row('Unvan',esc(isl.unvan))}${row('Vergi no',esc(isl.vergi_no))}${row('Durum',{bekliyor:'İncelemede',onayli:'Onaylı',red:'Reddedildi'}[isl.durum])}</div>`:''}${field('i_unvan','Ticari unvan',isl?.unvan)}${field('i_no','Vergi veya T.C. kimlik no',isl?.vergi_no,'inputmode="numeric" maxlength="11"')}${field('i_daire','Vergi dairesi',isl?.vergi_dairesi)}${btn('basvur',isl?'Bilgileri güncelle':'Başvur',1)}`);
if(S.alt==='yasak')return metin('Gönderilemeyecek ürünler',`<div class="card">${YASAK.map(x=>`<span>• ${x}</span>`).join('')}</div>${btn('forma','Forma dön',1)}`);
if(S.alt==='hakkinda')return metin('Hakkında',`<div class="card"><b>Peyk · deneme sürümü</b><span class="mut">Kullanım koşulları ve gizlilik (KVKK) metinleri henüz hazırlanmadı. Yayına çıkmadan önce hukukçu tarafından yazılacak. Bu sürümde gerçek kişi bilgisi girme.</span></div>`);
return ''}
function destek(){return head('Destek','Bize yaz')+`<main>${SSS.map(([s,c])=>`<details class="card"><summary><b>${s}</b></summary><p class="mut">${c}</p></details>`).join('')}${sohbet(S.me.id)}</main>`}

const APP={ad:'musteri',tab:'liste',renk:'#12372A',logo:['#12372A','#9ACD32'],hos:['#12372A','#9ACD32'],slogan:'Paketin yola çıksın.',nav:[['liste','box','Gönderiler'],['yeni','plus','Yeni gönderi'],['destek','chat','Destek'],['profil','user','Profil']],
degisti(){if(S.tab==='yeni')fiyatla()},
ekran(){if(S.alt&&S.alt!=='biten'){const h=profilAlt();if(h)return h}
if(S.tab==='yeni'){fiyatla();return yeniEkran()}
if(S.tab==='liste')return liste();if(S.tab==='destek')return destek();
return head('Profil',esc(S.me.tel||'Müşteri hesabı'))+`<main><b style="font-size:20px">${esc(S.me.ad)}</b><div class="liste">${[['bilgi','Kişisel bilgiler'],['istatistik','İstatistikler'],['isletme','İşletme hesabı'],['yasak','Gönderilemeyecek ürünler'],['hakkinda','Hakkında']].map(([k,t])=>`<button data-a="alt" data-id="${k}">${t}<span>›</span></button>`).join('')}</div>${btn('cikis','Çıkış yap')}</main>`},
async islem(a,id){
if(a==='sec'){const[k,v]=id.split(':'),f=form();f[k]=v;if(k==='arac')f.agirlik=v==='motor'?2:20;if(v==='oncelikli')f.duraklar.length=2}
else if(a==='icerik')form().icerik=id;
else if(a==='ekle')form().duraklar.push(d0());
else if(a==='sil')form().duraklar.splice(+id,1);
else if(a==='takas'){const d=form().duraklar;d.reverse()}
else if(a==='sirala')sirala();
else if(a==='temizle'){delete S.draft.f;S.fiyat=null;fiyatAnahtar=''}
else if(a==='harita'){const d=form().duraklar[+id];haritaAc(d,+id?'Teslimat adresi':'Alım adresi',r=>{if(!r.ilce){delete r.ilce;delete r.mahalle}else if(!r.mahalle&&r.ilce===d.ilce)delete r.mahalle;Object.assign(d,r);draw(true);fiyatla()})}
else if(a==='forma'){S.alt='';draw(true)}
else if(a==='isletmeye'){S.tab='profil';S.alt='isletme'}
else if(a==='olustur'){const eksik=form().duraklar.findIndex(d=>!d.mahalle||!String(d.adres||'').trim());if(eksik>=0)return toast((eksik?'Teslimat':'Alım')+' adresinde mahalle ve sokak gerekli');const r=await cagir('yeni_gonderi',{p:yuk(form())},'Gönderi oluşturuldu');if(!r.error){delete S.draft.f;S.fiyat=null;fiyatAnahtar='';S.tab='liste';S.alt=''}}
else if(a==='iptal')await cagir('iptal_et',{p_id:+id},'İptal edildi');
else if(a==='tekrar'){const o=S.siparis.find(x=>x.id===+id);S.draft.f={tur:o.tur==='ileri'?'standart':o.tur,arac:o.arac,agirlik:o.agirlik,icerik:o.icerik,odeyen:o.odeyen,yukleme:o.yukleme,duraklar:duraklar(o).map(({adres,ilce,lat,lon,bina,kat,daire,ad,tel,talimat})=>{const m=adres.match(/^(.+?) Mah\., (.*)$/);return{adres:m?m[2]:adres,mahalle:m?m[1]:'',ilce,lat,lon,bina,kat,daire,ad,tel,talimat}})};S.tab='yeni';S.alt='';scrollTo(0,0)}
else if(a==='kaydet'){const r=await cagir('profil_guncelle',{p_ad:val('p_ad',S.me.ad),p_tel:val('p_tel',S.me.tel)},'Kaydedildi');if(!r.error){delete S.draft.p_ad;delete S.draft.p_tel}}
else if(a==='sifre'){const s=val('p_sifre');if(s.length<6)return toast('En az 6 karakter yaz');const{error}=await sb.auth.updateUser({password:s});toast(error?cevir(error):'Şifre değişti');if(!error)delete S.draft.p_sifre}
else if(a==='silme'){if(!S.draft.silOnay)S.draft.silOnay=true;else{delete S.draft.silOnay;await cagir('silme_iste',{},'Talebin alındı')}}
else if(a==='basvur'){const i=S.isletme.find(x=>x.kullanici===S.me.id);await cagir('isletme_basvur',{p_unvan:val('i_unvan',i?.unvan||''),p_vergi_no:val('i_no',i?.vergi_no||''),p_daire:val('i_daire',i?.vergi_dairesi||'')},'Başvurun alındı')}}};
// teslimat duraklarını en yakın komşu sırasıyla diz
function sirala(){const f=form(),yer=d=>d.lat?[+d.lat,+d.lon]:(i=>i?[+i.lat,+i.lon]:null)(S.ilce.find(i=>i.ad===d.ilce));if(f.duraklar.some(d=>!yer(d)))return toast('Önce tüm ilçeleri seç');const kalan=f.duraklar.slice(1),sira=[f.duraklar[0]];while(kalan.length){const a=yer(sira.at(-1)),u=d=>{const b=yer(d);return Math.hypot(b[0]-a[0],(b[1]-a[1])*.75)};kalan.sort((x,y)=>u(x)-u(y));sira.push(kalan.shift())}f.duraklar=sira;toast('Rota sıralandı')}
