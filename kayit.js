// Şifresiz kayıt, e-posta bağlantısıyla geri giriş, kullanım şartları ve kişisel veri metni (müşteri ve kurye)
const kuryeMi=()=>APP.ad==='kurye';
const SARTLAR={
musteri:[['Hizmet','Peyk, İstanbul içinde gönderini bağımsız çalışan kuryelere ulaştırır. Bu sürüm denemedir.'],
['İptal','Paket kuryeye teslim edilene kadar ücretsiz iptal edebilirsin. Teslim edildikten sonra iptal edilmez; sorun olursa destekten yaz.'],
['Bildirim ve e-posta','İzin verirsen iş durumunu telefonuna bildiririz. Teslimat bitince gönderi özeti e-posta adresine gider.'],['Ödeme','Ücreti kuryeye nakit ödersin. Onaylı işletme hesapları haftalık toplu öder. Uygulamada kartla ödeme yoktur.'],
['Senin sorumluluğun','Adres ve telefonları doğru yazarsın. “Gönderilemeyecek ürünler” listesindeki hiçbir şeyi göndermezsin.']],
kurye:[['Çalışma','Bağımsız çalışırsın; vergi, fatura ve gerekli belgeler senin sorumluluğundadır. Belgelerin onaylanmadan hesabın açılmaz.'],
['İş bırakma cezası','Aldığın işi paketi teslim almadan bırakırsan bakiyenden 100 ₺ ceza düşer. Paketi teslim aldıktan sonra iş bırakılamaz.'],
['Bakiye ve komisyon','Komisyon bakiyenden düşer. Bakiye en fazla eksi 100 ₺ olabilir.'],
['Gizlilik','Müşteri adı, adresi ve telefonunu yalnız o teslimat için kullanırsın.']]};
const KVKK=[['Hangi bilgiler','Ad, soyad, telefon, e-posta, gönderi adresleri, alıcı bilgileri, teslimatta ad ve fotoğraf. Kuryelerde ayrıca kimlik, adli sicil, vergi, ehliyet ve ruhsat belgeleri, IBAN ve iş sırasındaki konum.'],
['Ne için','Hesap açmak, gönderiyi taşımak, teslimatı kanıtlamak, destek vermek ve yasal yükümlülükler için.'],
['Kim görür','Süren işte müşteri ile kurye birbirinin telefonunu görür; iş bitince gizlenir. Belgeleri yalnız sahibi ve yönetici görür.'],
['Nerede tutulur','Veriler yurt dışındaki sunucularda (Supabase, Frankfurt) tutulur; harita ve adres işlemleri için Google Haritalar kullanılır.'],
['Hakların','Bilgilerini öğrenme, düzeltme ve silinmesini isteme hakkın vardır. Destek ekranından yazabilirsin.']];
const sartMetni=()=>{const blok=(t,l)=>`<div class="card"><b>${t}</b>${l.map(([a,b])=>`<span><b>${a}:</b> ${b}</span>`).join('')}</div>`;
return`<span class="mut">Taslak metin: gerçek kullanımdan önce avukat tarafından gözden geçirilecek. Şimdilik deneme bilgisi gir.</span>${blok('Kullanım şartları',SARTLAR[kuryeMi()?'kurye':'musteri'])}${blok('Kişisel veriler (KVKK)',KVKK)}`};
const sartOnayKutusu=()=>`${onay('sartlar','Kullanım şartlarını ve KVKK metnini okudum, kabul ediyorum')}${btn('k-oku','Metni oku')}`;

function kayitEkran(){
  if(S.sartGor)return geri_k('Şartlar ve KVKK')+`<main>${sartMetni()}</main>`;
  const hata=S.hata?`<div class="err">${esc(S.hata)}</div>`:'',bilgi=S.bilgiNotu?`<div class="card">${esc(S.bilgiNotu)}</div>`:'';
  const ust=`<div class="row"><h1 style="font-size:30px">peyk</h1>${APP.rozet?chip(APP.rozet):''}</div>`,koyu='style="background:#12372A;color:#fff;border-color:#12372A"';
  const tus=(a,t)=>`<button class="btn" ${koyu} data-a="${a}">${t}</button>`,ep=field('eposta','E-posta','','type="email" autocomplete="email"');
  let ic;
  if(S.ekranK==='kayit')ic=ust+field('ad','Ad','','autocomplete="given-name" autocapitalize="words"')+field('soyad','Soyad','','autocomplete="family-name" autocapitalize="words"')+field('tel','Telefon','','inputmode="tel"')+ep+sartOnayKutusu()+hata+tus('k-gonder',kuryeMi()?'Başvur':'Kayıt ol')+btn('k-geri','Geri');
  else if(S.ekranK==='baglanti')ic=ust+'<b>Kayıtlı e-postanı yaz, giriş bağlantısı gönderelim.</b>'+ep+hata+bilgi+tus('k-baglanti-gonder','Bağlantı gönder')+btn('k-geri','Geri');
  else ic=ust+`<div style="display:flex;justify-content:center">${logo(APP.hos[0],APP.hos[1],130)}</div><h1>${APP.slogan}</h1>${tus('k-kayit',kuryeMi()?'Kurye olarak başvur':'Kayıt ol')}${btn('k-zaten','Zaten kaydım var')}`;
  return`<div class="welcome" style="${APP.zemin||''}">${ic}</div>`}
const geri_k=t=>`<header><button class="ikon" data-a="k-kapat" aria-label="Geri">←</button><h1 style="flex:1">${t}</h1></header>`;
// bir kez onay vermemiş hesaplar için
const sartKapisi=()=>S.sartGor?geri_k('Şartlar ve KVKK')+`<main>${sartMetni()}</main>`:`<div class="welcome"><h1>Devam etmeden önce</h1>${sartOnayKutusu()}${btn('k-onayla','Onayla ve devam et',1)}${btn('cikis','Çıkış yap')}</div>`;

async function kayitIslem(a){
  S.hata='';
  if(a==='k-kayit'){S.ekranK='kayit';S.bilgiNotu=''}
  else if(a==='k-zaten'){S.ekranK='baglanti';S.bilgiNotu=''}
  else if(a==='k-geri'){S.ekranK='';S.bilgiNotu=''}
  else if(a==='k-oku'){S.sartGor=true;scrollTo(0,0)}
  else if(a==='k-kapat')S.sartGor=false;
  else if(a==='k-onayla'){if(!val('sartlar'))return toast('Onay kutusunu işaretle');await cagir('sartlar_onayla',{})}
  else if(a==='k-gonder'){
    const email=val('eposta').trim(),ad=val('ad').trim(),soyad=val('soyad').trim(),tel=val('tel');
    if(!ad||!soyad)return S.hata='Adını ve soyadını yaz';
    if(!/^0\d{10}$/.test(tel))return S.hata='Telefon 0 ile başlayan 11 hane olmalı';
    if(!/^\S+@\S+\.\S+$/.test(email))return S.hata='Geçerli bir e-posta yaz';
    if(!val('sartlar'))return S.hata='Devam etmek için onay kutusunu işaretle';
    // kullanıcı şifre görmez ve yazmaz: sunucu istediği için rastgele üretilip atılır
    const password=crypto.randomUUID()+'Aa1!';
    const{data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:location.href.split(/[?#]/)[0],data:{ad:ad+' '+soyad,tel,sartlar:true,rol:kuryeMi()?'kurye':'musteri'}}});
    if(error)return S.hata=error.message==='User already registered'?'Bu e-posta zaten kayıtlı. Geri dönüp “Zaten kaydım var” de.':cevir(error);
    if(!data.session){S.ekranK='baglanti';S.bilgiNotu='E-postana onay bağlantısı gönderdik. Bu telefonda dokun. Daha önce kayıt olduysan aşağıdan giriş bağlantısı iste.';return}
    S.oturum=data.session;S.draft={};S.ekranK='';draw(true);await yukle();
  }
  else if(a==='k-baglanti-gonder'){
    const email=val('eposta').trim();if(!/^\S+@\S+\.\S+$/.test(email))return S.hata='Geçerli bir e-posta yaz';
    const{error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:location.href.split(/[?#]/)[0]}});
    if(error)return S.hata=/not allowed|not found/i.test(error.message)?'Bu e-postayla kayıt yok.':/not authorized|rate limit|sending/i.test(error.message)?'Bağlantı şu an gönderilemiyor: e-posta servisi henüz bağlanmadı.':cevir(error);
    S.bilgiNotu='Bağlantı gönderildi. E-postandaki bağlantıya bu telefonda dokun.';
  }
}
