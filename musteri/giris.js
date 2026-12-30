// Karşılama, e-posta ile giriş, kayıt ve şartlar ekranları (müşteri görünümü). İşlemler kayit.js'tedir.
const mGeri=a=>`<button class="yuv" data-a="${a}" aria-label="Geri"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>`;
const marka=(c,a)=>`<span class="marka">${logo(c,a,34)}<b><span class="pyk">Peyk</span></b></span>`;
kayitEkran=function(){
  if(S.sartGor)return sartEkran();
  const hata=S.hata?`<div class="err">${esc(S.hata)}</div>`:'',bilgi=S.bilgiNotu?`<div class="bilgi">${esc(S.bilgiNotu)}</div>`:'';
  const ep=field('eposta','E-posta','','type="email" autocomplete="email"');
  if(S.ekranK==='kayit')return `<div class="gsayfa">${mGeri('k-geri')}<h1>Seni<br>tanıyalım.</h1><p class="alt-yazi">Şifre yok; e-postan yeterli.</p>${field('ad','Ad','','autocomplete="given-name" autocapitalize="words"')}${field('soyad','Soyad','','autocomplete="family-name" autocapitalize="words"')}${field('tel','Telefon','','inputmode="tel"')}${ep}${sartOnayKutusu()}${hata}<button class="btn p" data-a="k-gonder">Kayıt ol</button></div>`;
  if(S.ekranK==='baglanti')return `<div class="giris"><div class="giris-ust"><div class="row">${mGeri('k-geri')}${marka('#F4F4F0','#9ACD32')}</div><h1>Tekrar<br>hoş geldin.</h1><img src="sehir.svg" alt=""></div><div class="giris-yaprak"><h2>E-postanla gir</h2>${ep}${hata}${bilgi}${kodKutu()}<button class="btn p" data-a="k-baglanti-gonder">Giriş bağlantısı gönder</button><ol class="adimlar"><li>E-postanı yaz</li><li>E-postadaki kodu yaz ya da bağlantıya dokun</li><li>Uygulama açılır, şifre gerekmez</li></ol><button class="duz" data-a="k-kayit">Hesabın yok mu? <u>Kayıt ol</u></button></div></div>`;
  return `<div class="karsilama">${marka('#fff','#9ACD32')}<div class="kalt"><h1>İstanbul’un her yerine,<br><em>hızlı teslimat.</em></h1><p>Motorla ya da arabayla, kapıdan kapıya.</p><button class="btn yesil" data-a="k-kayit">Hemen başla</button><button class="btn cam" data-a="k-zaten">Giriş yap</button></div></div>`};
const sartEkran=()=>`<div class="gsayfa">${mGeri('k-kapat')}<h1>Şartlar<br>ve KVKK</h1>${sartMetni()}</div>`;

sartKarti=x=>`<h2>${x.baslik}</h2>${x.m.map(([a,b],n)=>`<div class="card sartkart"><div class="sartbas"><i>${n+1}</i>${a?`<b>${a}</b>`:''}</div><span>${b}</span></div>`).join('')}`;
// bir kez onay vermemiş hesaplar
sartKapisi=()=>S.sartGor?sartEkran():`<div class="gsayfa onay-kapi">${logo('#12372A','#9ACD32',40)}<h1>${S.me?.sartlar?'Sözleşme<br>güncellendi':'Devam etmeden<br>önce'}</h1><p class="alt-yazi">Bir kez onay vermen yeterli.</p><div class="card">${onay('sartlar','Kullanım şartlarını ve KVKK metnini okudum, kabul ediyorum')}<button class="btn" data-a="k-oku">Metni oku ›</button></div><span class="bosluk"></span><button class="btn p" data-a="k-onayla">Onayla ve devam et</button>${btn('cikis','Çıkış yap')}</div>`;
