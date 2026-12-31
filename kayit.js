// Şifresiz kayıt, e-posta bağlantısıyla geri giriş, kullanım şartları ve kişisel veri metni (müşteri ve kurye)
const kuryeMi=()=>APP.ad==='kurye';
// sunucudaki sartlar_surumu() ile aynı tarih: metin değişince herkes bir kez daha onaylar
const SARTLAR_SURUMU='2026-12-28';
// metinler.js'te olmayan, uygulamanın işleyişine ait kurallar
const EK={
musteri:[['Ödeme','Ücreti kuryeye nakit ödersin. Onaylı işletme hesapları haftalık toplu öder. Uygulamada kartla ödeme yoktur.'],['Bekleme ücreti','Kurye her adreste 15 dakika ücretsiz bekler; sonrası dakikası 5₺, en çok 75₺.'],['Bildirim ve e-posta','İzin verirsen iş durumunu telefonuna bildiririz. Teslimat bitince gönderi özeti e-posta adresine gider.']],
kurye:[['İş bırakma cezası','Aldığın işi paketi teslim almadan bırakırsan bakiyenden 100₺ ceza düşer. Arıza ya da kazayı fotoğrafla bildirirsen ve yönetici onaylarsa ceza kesilmez. Paketi teslim aldıktan sonra iş bırakılamaz.'],['Bekleme ücreti','Adrese gelince “Adrese geldim” de. 15 dakika ücretsiz; sonrası dakikası 5₺, adres başına en çok 75₺. Tamamı sana kalır.'],['Bakiye ve komisyon','Komisyon bakiyenden düşer. Bakiye en fazla eksi 100₺ olabilir.']]};
const YER=['Verilerin tutulduğu yer','Veriler yurt dışındaki sunucularda (Supabase, Frankfurt) tutulur; harita ve adres işlemleri için Google Haritalar kullanılır.'];
// üç sekme: iki uygulama aynı işlevi kullanır, yalnız kart görünümü (sartKarti) ve sekme sırası değişir
let sartKarti=metinKarti;
function sartMetni(){const k=kuryeMi()?'kurye':'musteri',kv=METIN[k+'Kvkk'],
  l=[[kuryeMi()?'Sözleşme':'Kullanıcı sözleşmesi',METIN[k+'Soz']],['KVKK',{baslik:kv.baslik,m:[...kv.m,YER]}],['Kurallar',{baslik:'Uygulama kuralları',m:EK[k]}]];
  if(kuryeMi())l.splice(1,0,l.pop());
  const i=S.sartSekme||0;
  return `<span class="mut">Taslak metin · avukat incelemesinden geçecek. Şimdilik deneme bilgisi gir.</span><div class="cipler">${l.map(([t],n)=>`<button class="${i===n?'on':''}" data-a="k-sek${n}">${t}</button>`).join('')}</div>${sartKarti(l[i][1])}`}
const sartOnayKutusu=()=>`${onay('sartlar','Kullanım şartlarını ve KVKK metnini okudum, kabul ediyorum')}${btn('k-oku','Metni oku')}`;

function kayitEkran(){
  if(S.sartGor)return geri_k('Şartlar ve KVKK')+`<main>${sartMetni()}</main>`;
  const hata=S.hata?`<div class="err">${esc(S.hata)}</div>`:'',bilgi=S.bilgiNotu?`<div class="card">${esc(S.bilgiNotu)}</div>`:'';
  const ust=`<div class="row"><h1 style="font-size:28px"><span class="pyk">Peyk</span></h1>${APP.rozet?chip(APP.rozet):''}</div>`,koyu='style="background:#12372A;color:#fff;border-color:#12372A"';
  const tus=(a,t)=>`<button class="btn" ${koyu} data-a="${a}">${t}</button>`,ep=field('eposta','E-posta','','type="email" autocomplete="email"');
  let ic;
  if(S.ekranK==='kayit')ic=ust+field('ad','Ad','','autocomplete="given-name" autocapitalize="words"')+field('soyad','Soyad','','autocomplete="family-name" autocapitalize="words"')+field('tel','Telefon','','inputmode="tel"')+ep+sartOnayKutusu()+hata+tus('k-gonder',kuryeMi()?'Başvur':'Kayıt ol')+btn('k-geri','Geri');
  else if(S.ekranK==='baglanti')ic=ust+'<b>Kayıtlı e-postanı yaz, giriş kodu gönderelim.</b>'+ep+hata+bilgi+kodAlani()+btn('k-geri','Geri');
  else ic=ust+`<div style="display:flex;justify-content:center">${logo(APP.hos[0],APP.hos[1],130)}</div><h1>${APP.slogan}</h1>${tus('k-kayit',kuryeMi()?'Kurye olarak başvur':'Kayıt ol')}${btn('k-zaten','Zaten kaydım var')}`;
  return`<div class="welcome" style="${APP.zemin||''}">${ic}</div>`}
const geri_k=t=>`<header><button class="ikon" data-a="k-kapat" aria-label="Geri">←</button><h1 style="flex:1">${t}</h1></header>`;
// bir kez onay vermemiş hesaplar için
let sartKapisi=()=>S.sartGor?geri_k('Şartlar ve KVKK')+`<main>${sartMetni()}</main>`:`<div class="welcome"><h1>${S.me?.sartlar?'Sözleşme güncellendi':'Devam etmeden önce'}</h1>${sartOnayKutusu()}${btn('k-onayla','Onayla ve devam et',1)}${btn('cikis','Çıkış yap')}</div>`;

// 6 haneli kodla giriş (e-posta şablonunda {{ .Token }} var): kod istenmeden tek düğme, istendikten sonra kutu
const kodAlani=()=>S.kodEposta?`${field('kod','E-postadaki kod','','inputmode="numeric" autocomplete="one-time-code" maxlength="8"')}<button class="btn p" data-a="k-kod">Kodla gir</button><button data-a="k-baglanti-gonder" style="background:none;border:0;min-height:44px;color:inherit;font:inherit;font-weight:700;text-decoration:underline">Kodu tekrar gönder</button>`:'<button class="btn p" data-a="k-baglanti-gonder">Kod gönder</button>';

async function kayitIslem(a){
  S.hata='';
  if(a.startsWith('k-sek'))S.sartSekme=+a.slice(5);
  else if(a==='k-kayit'){S.ekranK='kayit';S.bilgiNotu=''}
  else if(a==='k-zaten'){S.ekranK='baglanti';S.bilgiNotu='';S.kodEposta=''}
  else if(a==='k-geri'){S.ekranK='';S.bilgiNotu='';S.kodEposta=''}
  else if(a==='k-oku'){S.sartGor=true;scrollTo(0,0)}
  else if(a==='k-kapat')S.sartGor=false;
  else if(a==='k-onayla'){if(!val('sartlar'))return toast('Onay kutusunu işaretle');await cagir('sartlar_onayla',{})}
  else if(a==='k-kuryeol'){if(!val('sartlar'))return toast('Onay kutusunu işaretle');await cagir('kurye_ol',{},'Başvurun alındı')}
  else if(a==='k-gonder'){
    const email=val('eposta').trim(),ad=val('ad').trim(),soyad=val('soyad').trim(),tel=val('tel');
    if(!ad||!soyad)return S.hata='Adını ve soyadını yaz';
    if(!/^0\d{10}$/.test(tel))return S.hata='Telefon 0 ile başlayan 11 hane olmalı';
    if(!/^\S+@\S+\.\S+$/.test(email))return S.hata='Geçerli bir e-posta yaz';
    if(!val('sartlar'))return S.hata='Devam etmek için onay kutusunu işaretle';
    // kullanıcı şifre görmez ve yazmaz: sunucu istediği için rastgele üretilip atılır
    const password=crypto.randomUUID()+'Aa1!';
    const{data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:location.href.split(/[?#]/)[0],data:{ad:ad+' '+soyad,tel,sartlar:true,rol:kuryeMi()?'kurye':'musteri'}}});
    // sunucu kayıtlı adreste hata vermeden boş kimlik döndürür
    if(error?.message==='User already registered'||data?.user?.identities?.length===0)return S.hata='Bu e-posta zaten kayıtlı. Geri dönüp “Zaten kaydım var” de.'+(kuryeMi()?' Müşteri hesabınsa girince kurye başvurusu yapabilirsin.':'');
    if(error)return S.hata=cevir(error);
    if(!data.session){S.ekranK='baglanti';S.bilgiNotu='E-postana onay bağlantısı gönderdik. Bu telefonda dokun. Daha önce kayıt olduysan aşağıdan giriş kodu iste.';return}
    S.oturum=data.session;S.draft={};S.ekranK='';draw(true);await yukle();
  }
  else if(a==='k-baglanti-gonder'){
    const email=val('eposta').trim();if(!/^\S+@\S+\.\S+$/.test(email))return S.hata='Geçerli bir e-posta yaz';
    const{error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:location.href.split(/[?#]/)[0]}});
    if(error)return S.hata=/not allowed|not found/i.test(error.message)?'Bu e-postayla kayıt yok.':/not authorized|rate limit|sending/i.test(error.message)?'Kod şu an gönderilemiyor. Bir dakika bekleyip tekrar dene.':cevir(error);
    S.kodEposta=email;S.bilgiNotu='E-posta gönderildi. İçindeki kodu aşağıya yaz.';
  }
  else if(a==='k-kod'){
    const token=String(val('kod')).replace(/\D/g,'');if(token.length<6)return S.hata='Koddaki rakamların hepsini yaz';
    const{data,error}=await sb.auth.verifyOtp({email:S.kodEposta,token,type:'email'});
    if(error||!data.session)return S.hata='Kod yanlış ya da süresi dolmuş. Yeniden iste.';
    S.oturum=data.session;S.draft={};S.ekranK='';S.kodEposta='';S.bilgiNotu='';draw(true);await yukle();
  }
}
