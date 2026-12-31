// Kurye karşılama, giriş, başvuru ve şartlar görünümü. İşlemler kayit.js'tedir.
const kGeri=a=>`<button class="yuv" data-a="${a}" aria-label="Geri">${GERI_OK}</button>`;
kayitEkran=function(){
  if(S.sartGor)return `<div class="gsayfa">${kGeri('k-kapat')}<h1>Şartlar<br>ve KVKK</h1>${sartMetni()}</div>`;
  const hata=S.hata?`<div class="err">${esc(S.hata)}</div>`:'',bilgi=S.bilgiNotu?`<div class="bilgi">${esc(S.bilgiNotu)}</div>`:'';
  const ep=field('eposta','E-posta','','type="email" autocomplete="email"');
  if(S.ekranK==='kayit')return `<div class="gsayfa">${kGeri('k-geri')}<h1>Aramıza<br>katıl.</h1><p class="alt-yazi">Şifre yok; e-postan yeterli.</p>${field('ad','Ad','','autocomplete="given-name" autocapitalize="words"')}${field('soyad','Soyad','','autocomplete="family-name" autocapitalize="words"')}${field('tel','Telefon','','inputmode="tel"')}${ep}${sartOnayKutusu()}${hata}<button class="btn p" data-a="k-gonder">Başvur</button></div>`;
  if(S.ekranK==='baglanti')return `<div class="gsayfa">${kGeri('k-geri')}<h1>Tekrar<br>hoş geldin.</h1><p class="alt-yazi">Kayıtlı e-postanı yaz, giriş kodu gönderelim.</p>${ep}${hata}${bilgi}${kodAlani()}</div>`;
  return `<div class="kkarsi"><div class="korta">${logo('#12372A','#fff',150)}<b><span class="pyk">Peyk</span></b><small>Kendi işinin kuryesi ol.</small><span class="chip">KURYE</span></div><button class="btn p" data-a="k-kayit">Kurye olarak başvur</button><button class="btn cerceve" data-a="k-zaten">Zaten kaydım var</button></div>`};

// sözleşme, kurallar ve KVKK: her madde dokununca açılır
sartKarti=x=>`<b>${x.baslik}</b>${x.m.map(([a,b],n)=>a?ackapa('s:'+x.baslik+n,`<b>${a}</b>`,`<p>${b}</p>`,'card'):`<div class="card"><span>${b}</span></div>`).join('')}`;

// müşteri hesabı aynı e-postayla kurye başvurusu yapar; yönetici onayından geçer
const kuryeOlKapi=()=>S.me.rol==='yonetici'?'<h1>Bu yönetici hesabı.</h1><span class="mut">Kurye olmak için başka bir e-posta kullan.</span>'
  :S.sartGor?`${kGeri('k-kapat')}<h1>Şartlar<br>ve KVKK</h1>${sartMetni()}`
  :`<h1>Kurye de ol.</h1><span>Bu e-posta müşteri hesabı. Aynı hesapla kurye başvurusu yapabilirsin; müşteri uygulaman da çalışmaya devam eder.</span>${S.hata?`<div class="err">${esc(S.hata)}</div>`:''}${sartOnayKutusu()}<button class="btn p" data-a="k-kuryeol">Kurye başvurusu yap</button>`;
