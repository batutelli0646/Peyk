// Profil, kimlik, cüzdan, istatistik ve ayarlar
const gunKey=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Europe/Istanbul'});
const toplam=(l,f)=>l.reduce((t,o)=>t+f(o),0);
// söz verilen en geç teslim anı
function sonAn(o){const t=new Date(o.planli||o.olusturma);
  if(o.tur==='aynigun'){const s=+t.toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Europe/Istanbul'});return new Date(gunKey(+t+(s>=13&&!o.planli?864e5:0))+'T18:00:00+03:00')}
  // süre kurye işi alınca (randevuluysa randevu saatinde) başlar: acil 60 dakika, diğerleri 3 saat
  const bas=Math.max(Date.parse(o.kabul_zamani||o.olusturma),o.planli?Date.parse(o.planli):0);
  return new Date(bas+(o.tur==='oncelikli'?1:3)*36e5)}
const zamaninda=o=>o.teslim_zamani&&new Date(o.teslim_zamani)<=sonAn(o);
function donem(k){const bugun=gunKey(Date.now()),g=new Date(bugun+'T12:00:00+03:00'),pzt=gunKey(+g-((g.getUTCDay()+6)%7)*864e5);
  const uyar=t=>{const x=gunKey(t);return k==='tum'||(k==='bugun'?x===bugun:k==='hafta'?x>=pzt:x.slice(0,7)===bugun.slice(0,7))};
  return{is:bitenler().filter(o=>uyar(o.teslim_zamani||o.olusturma)),birakilan:(S.birakma||[]).filter(b=>b.kurye===S.me.id&&uyar(b.zaman)).length}}
const sayaclar=d=>`<div class="card">${row('Tamamlanan gönderiler',d.is.length)}${row('Zamanında teslim',d.is.filter(zamaninda).length)}${row('Bırakılan gönderiler',d.birakilan)}</div>`;
const geriAlt=(t,hedef)=>`<header><button class="ikon" data-a="alt" data-id="${hedef}" aria-label="Geri">←</button><h1 style="flex:1">${t}</h1></header>`;
const SIMGE={bilgi:'bilgi',ayarlar:'ayar',destek:'chat',kisisel:'user',adres:'map',vergi:'list',iban:'wallet',eposta:'chat',calisma:'box',belge:'kart'};
const menu=l=>`<div class="liste">${l.map(([k,t])=>`<button data-a="alt" data-id="${k}">${ikon(SIMGE[k]||'list')}<span>${t}</span><span>›</span></button>`).join('')}</div>`;
const kimNo=()=>'PK-'+String(parseInt(S.me.id.replace(/-/g,'').slice(0,8),16)%1000000).padStart(6,'0');
const basHarf=()=>`<span class="bas-harf">${esc((S.me.ad||'?').trim().charAt(0).toLocaleUpperCase('tr'))}</span>`;
const cezalar=()=>(S.birakma||[]).filter(b=>b.kurye===S.me.id&&b.ceza>0);

function profilEkran(){const d=donem('bugun');return `<div class="ust"><h1>Profil</h1><button class="ikon" data-a="alt" data-id="ayarlar" aria-label="Ayarlar">⚙</button></div><main class="is">
<div class="kim">${basHarf()}<div><b style="font-size:17px">${esc(S.me.ad)}</b><br><span class="mut">${S.me.arac==='araba'?'Arabalı':'Motorlu'} kurye · ${kimNo()}</span></div></div>
<div class="kutular">${[['kimlik','kart','Kimlik'],['cuzdan','wallet','Cüzdan'],['istatistik','grafik','İstatistikler']].map(([k,i,t])=>`<button data-a="alt" data-id="${k}">${ikon(i)}${t}</button>`).join('')}</div>
${bildirimKutu()}<div class="card"><b style="font-size:15px">Bugün</b><span class="mut">Sana kalan</span><span class="big">${tl(toplam(d.is,o=>o.ucret-o.komisyon))}</span></div>${S.puan?.adet?`<div class="card">${row('Ortalama puanın','★ '+S.puan.ort+' ('+S.puan.adet+')')}</div>`:''}<div class="card">${row('Bakiyen',bakiyeYaz(bakiye(S.me.id)))}</div>${sayaclar(d)}${menu([['destek','Destek'],['bilgi','Bilgi ve kurallar'],['ayarlar','Ayarlar']])}</main>`}

function istatistik(){const k=S.donem||'ay',d=donem(k),gun=Math.max(0,Math.floor((Date.now()-new Date(S.me.olusturma))/864e5));
  const aylar=[...Array(6)].map((_,i)=>{const t=new Date(gunKey(Date.now()).slice(0,7)+'-15T12:00:00+03:00');t.setUTCMonth(t.getUTCMonth()-5+i);const a=gunKey(t).slice(0,7);return{ad:t.toLocaleDateString('tr-TR',{month:'short'}),v:toplam(bitenler().filter(o=>gunKey(o.teslim_zamani||o.olusturma).startsWith(a)),o=>o.ucret)}}),en=Math.max(1,...aylar.map(a=>a.v));
  return geri('İstatistikler')+`<main><div class="secim cipler">${[['bugun','Bugün'],['hafta','Hafta'],['ay','Ay'],['tum','Tüm zamanlar']].map(([v,t])=>`<button style="min-height:44px" class="${k===v?'on':''}" data-a="donem" data-id="${v}">${t}</button>`).join('')}</div>
  <div class="card">${row('Peyk ile',gun+' gündür')}<span class="mut">Toplam gelir</span><span class="big">${tl(toplam(d.is,o=>o.ucret))}</span>${row('Komisyon',(k=>(k<0?'+':'−')+tl(Math.abs(k)))(toplam(d.is,o=>o.komisyon)))}${row('Sana kalan',tl(toplam(d.is,o=>o.ucret-o.komisyon)))}</div>
  <div class="card"><b>Son 6 ay</b><div class="cubuklar">${aylar.map(a=>`<div title="${tl(a.v)}"><b style="height:${Math.round(a.v/en*100)}%"></b>${a.ad}</div>`).join('')}</div><span class="mut">En yüksek ay: ${tl(Math.max(...aylar.map(a=>a.v)))}</span></div>${sayaclar(d)}</main>`}

function cuzdan(){let gun='';
  const l=bitenler().concat(aktifler()).map(o=>({zaman:o.teslim_zamani||o.olusturma,o})).concat(cezalar().map(c=>({zaman:c.zaman,c})),(S.yukleme||[]).map(y=>({zaman:y.zaman,y}))).sort((a,b)=>new Date(b.zaman)-new Date(a.zaman)).slice(0,60);
  const kart=({o,c,y})=>y?`<div class="card"><div class="row"><b>${y.tutar>0?'Bakiye yükleme':'Sana ödeme / düzeltme'}</b><span class="${y.tutar>0?'arti':'eksi'}">${y.tutar>0?'+':''}${bakiyeYaz(y.tutar)}</span></div></div>`
    :c?`<div class="card"><div class="row"><b>Gönderi #${c.siparis_id}</b><span class="eksi">−${tl(c.ceza)}</span></div><span class="mut">İş bırakma cezası</span></div>`
    :o.veresiye?`<div class="card"><div class="row"><b>Gönderi #${o.id}</b><span class="arti">${o.durum==='teslim'?'+'+tl(o.ucret-o.komisyon):'teslimde'}</span></div><span class="mut">İşletme işi · senin payın</span></div>`
    :`<div class="card"><div class="row"><b>Gönderi #${o.id}</b><span class="${o.komisyon<0?'':'eksi'}">${o.komisyon<0?'+':'−'}${tl(Math.abs(o.komisyon))}</span></div><span class="mut">Komisyon · ücret ${tl(o.ucret)}</span></div>`;
  return geri('Cüzdan')+`<main><div class="card"><span class="mut">Bakiyen</span><span class="big">${bakiyeYaz(bakiye(S.me.id))}</span><span class="mut">Komisyon bu bakiyeden düşer; en fazla eksi 100 liraya inebilir. Yükleme için destekten yaz.</span></div>
  ${l.map(x=>{const t=gunAdi(x.zaman),b=t===gun?'':`<span class="gun">${t}</span>`;gun=t;return b+kart(x)}).join('')||bos('Henüz hareket yok.')}</main>`}

const kimlik=()=>geri('Kimlik')+`<main><div class="card kimlik"><b style="font-size:20px">peyk</b>${basHarf()}<b style="font-size:20px">${esc(S.me.ad)}</b><span class="mut">Kurye</span></div><div class="card">${row('Kimlik no',kimNo())}${row('Bölge','İstanbul')}${row('Telefon',esc(S.me.tel||'-'))}${row('Araç',S.me.arac==='araba'?'Araba':'Motor')}</div></main>`;

function ayarEkran(alt){const b=(S.bilgi||[]).find(x=>x.kullanici===S.me.id)||{},geri_=t=>geriAlt(t,'ayarlar');
  if(alt==='ayarlar')return geri('Ayarlar')+`<main>${menu([['kisisel','Kişisel bilgiler'],['adres','Adres bilgileri'],['vergi','Vergi bilgileri'],['iban','IBAN numarası'],['eposta','E-posta'],['sartlar','Şartlar ve KVKK'],['calisma','Çalışma şekli'],['belge','Belgelerim']])}<div class="card">${row('Şehir','İstanbul')}</div>${btn('cikis','Çıkış yap')}</main>`;
  if(alt==='kisisel')return geri_('Kişisel bilgiler')+`<main>${field('p_ad','Ad soyad',S.me.ad)}${field('p_tel','Telefon',S.me.tel,'inputmode="tel"')}${btn('kaydet','Kaydet',1)}${btn('hesapsil',S.draft.silOnay?'Emin misin? Hesabın kapanır, tekrar dokun':'Hesabımı sil')}</main>`;
  if(alt==='adres')return geri_('Adres bilgileri')+`<main>${btn('adressec','Haritadan seç / konumumu bul')}${field('b.adres','Açık adresin',b.adres)}${btn('bilgikaydet','Kaydet',1)}</main>`;
  if(alt==='vergi')return geri_('Vergi bilgileri')+`<main>${field('b.vergi_no','Vergi veya T.C. kimlik no',b.vergi_no,'inputmode="numeric" maxlength="11"')}${field('b.vergi_dairesi','Vergi dairesi',b.vergi_dairesi)}${btn('bilgikaydet','Kaydet',1)}</main>`;
  if(alt==='iban')return geri_('IBAN numarası')+`<main>${field('b.iban','IBAN',b.iban,'placeholder="TR…" autocapitalize="characters" maxlength="32"')}${btn('bilgikaydet','Kaydet',1)}</main>`;
  if(alt==='eposta')return geri_('E-posta')+`<main><div class="card">${row('E-posta',esc(S.oturum.user.email||''))}</div><span class="mut">Şifre yok: bu telefonda oturumun açık kalır. Telefon değişirse bu e-postaya giriş bağlantısı istersin.</span></main>`;
  if(alt==='sartlar')return geri_('Şartlar ve KVKK')+`<main>${sartMetni()}</main>`;
  if(alt==='calisma')return geri_('Çalışma şekli')+`<main>${[['motor','Moto kurye'],['araba','Arabalı kurye']].map(([v,t])=>btn('aracsec',t+(S.me.arac===v?' ✓':''),S.me.arac===v,v)).join('')}<span class="mut">Arabalı kurye hem araba hem motor işlerini görür. Açık işin varken değiştirilemez.</span></main>`;
  if(alt==='belge')return geri_('Belgelerim')+`<main>${belgeListe()}</main>`}
