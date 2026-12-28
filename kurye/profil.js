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
const SIMGE={ayarlar:'ayar',destek:'chat',kisisel:'user',adres:'map',vergi:'isyeri',iban:'wallet',eposta:'mektup',sartlar:'bilgi',calisma:'motor',belge:'foto'};
const menu=l=>satirlar(l.map(([k,t,a])=>satir(SIMGE[k],t,a,'›',`data-a="alt" data-id="${k}"`)));
const satir=(s,t,a,sag='›',x='')=>`<button class="msatir" ${x}><i>${simgeK(s)}</i><span><b>${t}</b>${a?`<small>${a}</small>`:''}</span><em>${sag}</em></button>`;
const satirlar=l=>`<div class="satirlar">${l.join('')}</div>`;
const kimNo=()=>'PK-'+String(parseInt(S.me.id.replace(/-/g,'').slice(0,8),16)%1000000).padStart(6,'0');
const basHarf=()=>`<span class="bas-harf">${esc((S.me.ad||'?').trim().charAt(0).toLocaleUpperCase('tr'))}</span>`;
const cezalar=()=>(S.birakma||[]).filter(b=>b.kurye===S.me.id&&b.ceza>0);

function profilEkran(){return ust('Profil','')+`<main class="is">
<div class="koyu-kart kim">${basHarf()}<div><b>${esc(S.me.ad)}</b><span class="soluk">${S.me.arac==='araba'?'Arabalı':'Motorlu'} kurye · ${kimNo()}</span>${S.puan?.adet?`<b>★ ${S.puan.ort} (${S.puan.adet})</b>`:''}</div></div>
${bildirimKutu()}${surusMod?'<button class="btn" data-tab="kazanc">Kazanç</button>':''}${satirlar([satir('kart','Kimlik','Kimlik kartın','›','data-a="alt" data-id="kimlik"'),satir('chat','Destek','Mesajlar ve sık sorulan sorular','›','data-a="alt" data-id="destek"'),satir('ayar','Ayarlar','Bilgiler, sürüş modu, belgeler','›','data-a="alt" data-id="ayarlar"')])}</main>`}
function istatistik(){const k=S.donem||'ay',d=donem(k),gun=Math.max(0,Math.floor((Date.now()-new Date(S.me.olusturma))/864e5));
  const aylar=[...Array(6)].map((_,i)=>{const t=new Date(gunKey(Date.now()).slice(0,7)+'-15T12:00:00+03:00');t.setUTCMonth(t.getUTCMonth()-5+i);const a=gunKey(t).slice(0,7);return{ad:t.toLocaleDateString('tr-TR',{month:'short'}),v:toplam(bitenler().filter(o=>gunKey(o.teslim_zamani||o.olusturma).startsWith(a)),o=>o.ucret)}}),en=Math.max(1,...aylar.map(a=>a.v));
  return ust('İstatistik','Peyk ile '+gun+' gündür',{geri:'data-a="geri"'})+`<main><div class="cipler">${[['bugun','Bugün'],['hafta','Hafta'],['ay','Ay'],['tum','Tüm zamanlar']].map(([v,t])=>`<button class="${k===v?'on':''}" data-a="donem" data-id="${v}">${t}</button>`).join('')}</div>
  <div class="card"><span class="mut">Toplam gelir</span><span class="big">${tl(toplam(d.is,o=>o.ucret))}</span>${row('Komisyon',(k=>(k<0?'+':'−')+tl(Math.abs(k)))(toplam(d.is,o=>o.komisyon)))}${row('Sana kalan',tl(toplam(d.is,o=>o.ucret-o.komisyon)))}</div>
  <div class="koyu-kart"><b>Son 6 ay</b><div class="cubuklar">${aylar.map(a=>`<div title="${tl(a.v)}"><b style="height:${Math.round(a.v/en*100)}%"></b>${a.ad}</div>`).join('')}</div><span class="soluk">En yüksek ay: ${tl(Math.max(...aylar.map(a=>a.v)))}</span></div>${sayaclar(d)}</main>`}

function cuzdan(){let gun='';
  const l=bitenler().concat(aktifler()).map(o=>({zaman:o.teslim_zamani||o.olusturma,o})).concat(cezalar().map(c=>({zaman:c.zaman,c})),(S.yukleme||[]).map(y=>({zaman:y.zaman,y}))).sort((a,b)=>new Date(b.zaman)-new Date(a.zaman)).slice(0,60);
  const kart=({o,c,y})=>y?`<div class="card"><div class="row"><b>${y.tutar>0?'Bakiye yükleme':'Sana ödeme / düzeltme'}</b><span class="${y.tutar>0?'arti':'eksi'}">${y.tutar>0?'+':''}${bakiyeYaz(y.tutar)}</span></div></div>`
    :c?`<div class="card"><div class="row"><b>Gönderi #${c.siparis_id}</b><span class="eksi">−${tl(c.ceza)}</span></div><span class="mut">İş bırakma cezası</span></div>`
    :o.veresiye?`<div class="card"><div class="row"><b>Gönderi #${o.id}</b><span class="arti">${o.durum==='teslim'?'+'+tl(o.ucret-o.komisyon):'teslimde'}</span></div><span class="mut">${ilceYolu(o)} · işletme işi · senin payın</span></div>`
    :`<div class="card"><div class="row"><b>Gönderi #${o.id}</b><span class="${o.komisyon<0?'':'eksi'}">${o.komisyon<0?'+':'−'}${tl(Math.abs(o.komisyon))}</span></div><span class="mut">${ilceYolu(o)} · ücret ${tl(o.ucret)} · komisyon</span></div>`;
  return ust('Cüzdan','',{geri:'data-a="geri"'})+`<main><div class="koyu-kart"><span class="soluk">Bakiyen</span><b class="dev">${bakiyeYaz(bakiye(S.me.id))}</b><span class="soluk">Komisyon buradan düşer; en fazla eksi 100₺.</span><button class="btn yesil" data-a="alt" data-id="mesajlar">Yükleme için destekten yaz</button></div>
  ${(S.birakma||[]).filter(b=>b.kurye===S.me.id&&b.karar==='bekliyor').map(b=>`<div class="card"><div class="row"><b>Gönderi #${b.siparis_id}</b><span class="mut">Karar bekliyor</span></div><span class="mut">İş bırakma: ${b.neden==='kaza'?'kaza':'arıza'} bildirimin yönetici onayında.</span></div>`).join('')}
  ${l.map(x=>{const t=gunAdi(x.zaman),b=t===gun?'':`<h3 class="gunbas">${t}</h3>`;gun=t;return b+kart(x)}).join('')||bosDurum('wallet','Henüz hareket yok','Yüklemeler ve komisyonlar burada görünür.')}</main>`}

const kimlik=()=>ust('Kimlik','',{geri:'data-a="geri"'})+`<main><div class="koyu-kart kimlik">${logo('#F4F4F0','#9ACD32',46)}<b><span class="pyk">Peyk</span></b>${basHarf()}<b>${esc(S.me.ad)}</b><span class="chip">KURYE</span></div><div class="card">${row('Kimlik no',kimNo())}${row('Bölge','İstanbul')}${row('Telefon',esc(S.me.tel||'-'))}${row('Araç',S.me.arac==='araba'?'Araba':'Motor')}</div></main>`;

function ayarEkran(alt){const b=(S.bilgi||[]).find(x=>x.kullanici===S.me.id)||{},bas=(t,s)=>ust(t,s,{geri:'data-a="alt" data-id="ayarlar"'}),kaydet=btn('bilgikaydet','Kaydet',1);
  if(alt==='ayarlar'){const n=BELGELER.filter(([t])=>belgem(t)).length;
    return ust('Ayarlar','',{geri:'data-a="geri"'})+`<main>${menu([['kisisel','Kişisel bilgiler'],['adres','Adres bilgileri'],['vergi','Vergi bilgileri'],['iban','IBAN numarası'],['eposta','E-posta'],['sartlar','Şartlar ve KVKK'],['calisma','Çalışma şekli',S.me.arac==='araba'?'Arabalı kurye':'Moto kurye'],['belge','Belgelerim',n+' belge · '+(S.me.onay?'onaylı':'onay bekliyor')]])}${satirlar([satir('motor','Sürüş modu','',`<span class="chip ${surusMod?'':'kapali'}">${surusMod?'Açık':'Kapalı'}</span>`,'data-a="surusayar"')])}<div class="card">${row('Şehir','İstanbul')}</div><button class="btn sil" data-a="cikis">Çıkış yap</button></main>`}
  if(alt==='kisisel')return bas('Kişisel<br>bilgiler')+`<main>${field('p_ad','Ad soyad',S.me.ad)}${field('p_tel','Telefon',S.me.tel,'inputmode="tel"')}${btn('kaydet','Kaydet',1)}<button class="btn sil uzak" data-a="hesapsil">${S.draft.silOnay?'Emin misin? Hesabın kapanır, tekrar dokun':'Hesabımı sil'}</button></main>`;
  if(alt==='adres')return bas('Adres<br>bilgileri')+`<main>${btn('adressec','Haritadan seç / konumumu bul')}${field('b.adres','Açık adresin',b.adres)}${kaydet}</main>`;
  if(alt==='vergi')return bas('Vergi<br>bilgileri','Şahıs şirketi bilgilerin')+`<main>${field('b.vergi_no','Vergi veya T.C. kimlik no',b.vergi_no,'inputmode="numeric" maxlength="11"')}${field('b.vergi_dairesi','Vergi dairesi',b.vergi_dairesi)}${kaydet}</main>`;
  if(alt==='iban')return bas('IBAN','Ödemelerin bu hesaba yapılır')+`<main>${field('b.iban','IBAN',b.iban,'placeholder="TR…" autocapitalize="characters" maxlength="32"')}${kaydet}</main>`;
  if(alt==='eposta')return bas('E-posta')+`<main><div class="card">${row('E-posta',esc(S.oturum.user.email||''))}</div><span class="mut">Şifre yok: bu telefonda oturumun açık kalır. Telefon değişirse bu e-postaya giriş bağlantısı istersin.</span></main>`;
  if(alt==='sartlar')return bas('Şartlar<br>ve KVKK','Taslak metin · avukat incelemesinden geçecek')+`<main>${sartMetni()}</main>`;
  if(alt==='calisma')return bas('Çalışma<br>şekli')+`<main>${[['motor','Moto kurye','Motor işlerini görür','motor'],['araba','Arabalı kurye','Araba ve motor işlerini görür','aynigun']].map(([v,t,a,s])=>`<button class="calis ${S.me.arac===v?'on':''}" data-a="aracsec" data-id="${v}"><i>${simgeK(s)}</i><span><b>${t}${S.me.arac===v?' ✓':''}</b><small>${a}</small></span></button>`).join('')}<span class="mut">Açık işin varken değiştirilemez.</span></main>`;
  if(alt==='belge')return bas('Belgelerim',BELGELER.filter(([t])=>belgem(t)).length+' belge · '+(S.me.onay?'onaylı':'onay bekliyor'))+`<main>${belgeListe()}</main>`}
