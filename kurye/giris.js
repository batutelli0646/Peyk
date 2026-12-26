// Kurye karşılama, giriş, başvuru ve şartlar görünümü. İşlemler kayit.js'tedir.
const kGeri=a=>`<button class="yuv" data-a="${a}" aria-label="Geri">${GERI_OK}</button>`;
kayitEkran=function(){
  if(S.sartGor)return `<div class="gsayfa">${kGeri('k-kapat')}<h1>Şartlar<br>ve KVKK</h1>${sartMetni()}</div>`;
  const hata=S.hata?`<div class="err">${esc(S.hata)}</div>`:'',bilgi=S.bilgiNotu?`<div class="bilgi">${esc(S.bilgiNotu)}</div>`:'';
  const ep=field('eposta','E-posta','','type="email" autocomplete="email"');
  if(S.ekranK==='kayit')return `<div class="gsayfa">${kGeri('k-geri')}<h1>Aramıza<br>katıl.</h1><p class="alt-yazi">Şifre yok; e-postan yeterli.</p>${field('ad','Ad','','autocomplete="given-name" autocapitalize="words"')}${field('soyad','Soyad','','autocomplete="family-name" autocapitalize="words"')}${field('tel','Telefon','','inputmode="tel"')}${ep}${sartOnayKutusu()}${hata}<button class="btn p" data-a="k-gonder">Başvur</button></div>`;
  if(S.ekranK==='baglanti')return `<div class="gsayfa">${kGeri('k-geri')}<h1>Tekrar<br>hoş geldin.</h1><p class="alt-yazi">Kayıtlı e-postanı yaz, giriş bağlantısı gönderelim.</p>${ep}${hata}${bilgi}<button class="btn p" data-a="k-baglanti-gonder">Bağlantı gönder</button></div>`;
  return `<div class="kkarsi"><span class="marka">${logo('#12372A','#fff',34)}<b>peyk</b><span class="chip">KURYE</span></span><h1>Kendi işinin<br>kuryesi ol.</h1><img src="../musteri/sehir.svg" alt=""><button class="btn p" data-a="k-kayit">Kurye olarak başvur</button><button class="btn" data-a="k-zaten">Zaten kaydım var</button></div>`};
// şartlar üç sekmede: sözleşme, kurallar, KVKK
const tumSartlar=sartMetni;
sartMetni=function(){const i=S.sartSekme||0,m=[metinKarti(METIN.kuryeSoz),metinKarti({baslik:'Uygulama kuralları',m:EK.kurye}),metinKarti({baslik:METIN.kuryeKvkk.baslik,m:[...METIN.kuryeKvkk.m,YER]})];
  return `<span class="mut">Taslak metin: gerçek kullanımdan önce avukat tarafından gözden geçirilecek. Şimdilik deneme bilgisi gir.</span><div class="cipler">${['Sözleşme','Kurallar','KVKK'].map((t,n)=>`<button class="${i===n?'on':''}" data-a="k-sek${n}">${t}</button>`).join('')}</div>${m[i]}`};
const ortakKayitIslem=kayitIslem;
kayitIslem=async function(a){if(a.startsWith('k-sek'))S.sartSekme=+a.slice(5);else await ortakKayitIslem(a)};
