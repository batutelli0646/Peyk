// Kurye karşılama, giriş, başvuru ve şartlar görünümü. İşlemler kayit.js'tedir.
const kGeri=a=>`<button class="yuv" data-a="${a}" aria-label="Geri">${GERI_OK}</button>`;
kayitEkran=function(){
  if(S.sartGor)return `<div class="gsayfa">${kGeri('k-kapat')}<h1>Şartlar<br>ve KVKK</h1>${sartMetni()}</div>`;
  const hata=S.hata?`<div class="err">${esc(S.hata)}</div>`:'',bilgi=S.bilgiNotu?`<div class="bilgi">${esc(S.bilgiNotu)}</div>`:'';
  const ep=field('eposta','E-posta','','type="email" autocomplete="email"');
  if(S.ekranK==='kayit')return `<div class="gsayfa">${kGeri('k-geri')}<h1>Aramıza<br>katıl.</h1><p class="alt-yazi">Şifre yok; e-postan yeterli.</p>${field('ad','Ad','','autocomplete="given-name" autocapitalize="words"')}${field('soyad','Soyad','','autocomplete="family-name" autocapitalize="words"')}${field('tel','Telefon','','inputmode="tel"')}${ep}${sartOnayKutusu()}${hata}<button class="btn p" data-a="k-gonder">Başvur</button></div>`;
  if(S.ekranK==='baglanti')return `<div class="gsayfa">${kGeri('k-geri')}<h1>Tekrar<br>hoş geldin.</h1><p class="alt-yazi">Kayıtlı e-postanı yaz, giriş bağlantısı gönderelim.</p>${ep}${hata}${bilgi}${kodKutu()}<button class="btn p" data-a="k-baglanti-gonder">Bağlantı gönder</button></div>`;
  return `<div class="kkarsi"><span class="marka">${logo('#12372A','#fff',34)}<b><span class="pyk">Peyk</span></b><span class="chip">KURYE</span></span><h1>Kendi işinin<br>kuryesi ol.</h1><img src="../musteri/sehir.svg" alt=""><button class="btn p" data-a="k-kayit">Kurye olarak başvur</button><button class="btn" data-a="k-zaten">Zaten kaydım var</button></div>`};

// sözleşme, kurallar ve KVKK: her madde dokununca açılır
sartKarti=x=>`<b>${x.baslik}</b>${x.m.map(([a,b],n)=>a?ackapa('s:'+x.baslik+n,`<b>${a}</b>`,`<p>${b}</p>`,'card'):`<div class="card"><span>${b}</span></div>`).join('')}`;
