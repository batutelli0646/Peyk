// Yeni kurye ekranları: sık liste satırı, sıradaki adım, rota ve kazanç
const net=o=>o.ucret-o.komisyon;
const ilceYolu=o=>{const l=noktalar(o);return l.length?esc(l[0].ilce)+' → '+esc(l.at(-1).ilce):'Adres bilgisi yok'};
const telLink=d=>d.tel?`<a class="btn" href="tel:${esc(d.tel.replace(/[^\d+]/g,''))}">${d.sira?'Alıcıyı ara':'Göndericiyi ara'}</a>`:'';
const tarif=d=>`<a class="btn" href="${yol(d)}" target="_blank" rel="noopener">Yol tarifi</a>`;
// kuş uçuşu toplam yol (listede Google'a istek gitmez)
const isKm=o=>{const l=noktalar(o).filter(d=>d.lat);let t=0;for(let i=1;i<l.length;i++)t+=kusKm(l[i-1],l[i]);return t};
const kmBasi=o=>{const d=noktalar(o)[0],k=isKm(o)+(S.konum&&d?.lat?kusKm(S.konum,d):0);return k>.3?net(o)/k:0};

// 3 · sık liste: satıra dokununca ayrıntı; "Al" iki dokunuşta işi alır (bırakmanın cezası var)
function isSatiri(o){const l=noktalar(o),d=l[0],uzak=S.konum&&d?.lat?kmYaz(kusKm(S.konum,d))+' uzakta':'konum kapalı',km=isKm(o),kb=kmBasi(o),emin=S.draft.al===o.id;
  return `<div class="isk"><button class="satir" data-a="alt" data-id="is:${o.id}"><div class="fiyat">${tl(net(o))}<small>${kb?'~'+tl(kb)+'/km':'sana kalan'}</small></div><div class="govde"><b>${ilceYolu(o)}</b><small>${uzak}${km?' · yol ~'+kmYaz(km):''}${l.length>2?' · '+l.length+' adres':''}</small><small>${[o.planli&&'Alım '+zaman(o.planli),tahsil(o),o.yukleme&&'yükleme var'].filter(Boolean).join(' · ')}</small>${rozet(o)}</div></button><button class="al ${emin?'emin':''}" data-a="listeal" data-id="${o.id}">${emin?'Emin<br>misin?':'Al'}</button></div>`}

// 4 · sıradaki adım: sayaç, adım çizgisi, altta tek büyük düğme
function adimEkran(o){const l=duraklar(o),sira=l.find(d=>!d.bitis);
  const govde=d=>`<span class="aralik">◷ ${aralik(o,d)}</span><div class="two">${tarif(d)}${telLink(d)||'<span></span>'}</div>${field('alan'+d.id,d.sira?'Teslim alanın adı soyadı':'Teslim edenin adı soyadı','','autocomplete="off" autocapitalize="words"')}${S.draft['foto'+d.id]?`<img class="onizleme" src="${S.draft['foto'+d.id]}" alt="Çekilen fotoğraf">`:''}<div class="two">${btn('cek',S.draft['foto'+d.id]?'Yeniden çek':'Fotoğraf çek',0,d.id)}${btn('bitir',d.sira?'Teslimatı tamamla':'Paketi teslim aldım',!!d.varis,d.id)}</div>`;
  const adim=d=>{const s=d===sira;return `<div class="adim ${d.bitis?'bitti':s?'simdi':''}"><i>${d.bitis?'✓':''}</i><div><b>${d.sira?(d.bitis?'Teslim edildi':'Teslimata git'):(d.bitis?'Paketi aldın':'Alıma git')}</b><span class="${s?'':'mut'}">${esc(tamAdres(d))}${d.ad?' · '+esc(d.ad):''}</span>${d.talimat?`<span class="mut">Not: ${esc(d.talimat)}</span>`:''}${d.bitis?`<span class="mut">${zaman(d.bitis)}</span>${kanit(d)}`:d.varis?`<span class="chip w">Adrestesin: ${zaman(d.varis)}</span>`:''}${s?govde(d):d.bitis?'':`<span class="aralik mut">◷ ${aralik(o,d)}</span>`}</div></div>`};
  const teslimde=o.durum==='alindi',cez=S.ayar.birakma_ceza??100;
  return ust(teslimde?'Teslim et.':'İş #'+o.id,(teslimde?'İş #'+o.id+' · ':'')+turBilgi(o.tur)[0]+' · '+(o.arac==='araba'?'Araba':'Motor'),{geri:aktifler().length>1?'data-a="isliste"':'data-a="sekme" data-id="bekleyen"',sag:turRozet(o.tur)})+`<main class="is">
  <div class="kalan-kutu"><div><span class="mut">Teslime kalan</span>${sayac(o)}</div><div><b>${tl(net(o))}</b><span class="mut">sana kalan</span></div></div>
  <div class="tahsil-kutu">${tahsil(o)}</div>
  <div class="two">${btn('surus','Sürüş modu')}${btn('adimharita','Haritada gör')}</div>
  <div class="card">${l.map(adim).join('')}</div>
  <details class="card" data-b="ayr:${o.id}" ${S.draft.ac?.['ayr:'+o.id]?'open':''}><summary><b>Ücret, paket ve iş işlemleri</b></summary>${mesafeSatiri(o)}<span class="mut">${paket(o)}</span>${ucretler(o)}</details>
  ${teslimde?`<button class="btn sil" data-a="ulasamadim" data-id="${o.id}">Alıcıya ulaşamadım, desteğe yaz</button>`:o.durum==='kabul'?`<button class="btn sil" data-a="birak" data-id="${o.id}">${S.draft.birak===o.id?(cez?tl(cez)+' ceza kesilecek. ':'')+'Onaylamak için tekrar dokun':cez?'İşi bırak ('+tl(cez)+' ceza)':'İşi bırak'}</button>`:''}
  <span class="mut">Müşteri seni haritada görebilsin diye uygulama açık kalsın.</span>
  <div class="dip sabit"><span class="mut">${sonYazi(o)}</span>${sira&&!sira.varis?`<button class="btn yesil" data-a="vardim" data-id="${sira.id}">Adrese vardım</button>`:''}</div></main>`}
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset?.b){(S.draft.ac||={})[d.dataset.b]=d.open}},true);

// 6 · rota: tüm aktif işlerin kalan durakları; bir işin durakları kendi sırasını korur
function rotaSirasi(){const kuyruk=aktifler().map(o=>({o,l:duraklar(o).filter(d=>!d.bitis)})).filter(x=>x.l.length),s=[];let yer=S.konum;
  while(kuyruk.some(x=>x.l.length)){const ad=kuyruk.filter(x=>x.l.length),konumu=x=>noktalar(x.o)[x.l[0].sira];
    ad.sort((a,b)=>{const p=konumu(a),q=konumu(b);return yer&&p?.lat&&q?.lat?kusKm(yer,p)-kusKm(yer,q):sonAn(a.o)-sonAn(b.o)});
    const x=ad[0],n=konumu(x);s.push({o:x.o,d:x.l.shift(),n});if(n?.lat)yer={lat:+n.lat,lon:+n.lon}}
  return s}
const bugunMu=t=>t&&gunKey(t)===gunKey(Date.now());
function rotamEkran(){const s=rotaSirasi(),n=aktifler().length,
  // bugün geçilen duraklar çizelgenin üstünde kalır
  gecen=benimIs().filter(o=>['kabul','alindi','teslim'].includes(o.durum)).flatMap(o=>duraklar(o).filter(d=>bugunMu(d.bitis)).map(d=>({o,d}))).sort((a,b)=>new Date(a.d.bitis)-new Date(b.d.bitis)),
  km=s.reduce((t,x,i)=>{const once=i?s[i-1].n:S.konum;return once?.lat&&x.n?.lat?t+kusKm(once,x.n):t},0),
  tahmin=toplam(bitenler().filter(o=>bugunMu(o.teslim_zamani)),net)+toplam(aktifler(),net);
  const bas=`<header class="mbas koyu"><div class="mbas-ust">${logo('#F4F4F0','#9ACD32',34)}</div><h1>Bugünkü rotan</h1><p class="alt-yazi">${n} iş · ${s.length} durak${km?' · ~'+kmYaz(km)+' (kuş uçuşu)':''}</p><div class="tahmin"><span>Gün sonu tahmini</span><b>${tl(tahmin)}</b></div></header>`;
  const eski=gecen.map(({o,d})=>`<div class="durak gecti"><time>${saat(d.bitis)}</time><i></i><div><b>${d.sira?'Teslim':'Alım'} · ${esc(d.ilce)}</b><span class="mut">${d.sira?'Teslim edildi':'Teslim alındı'} · #${o.id}</span></div></div>`).join('');
  const yeni=s.map(({o,d},i)=>`<div class="durak ${i?'':'simdi'}"><time>${saat(sonAn(o))}</time><i>${i+1}</i><div><b>${d.sira?'Teslim':'Alım'} · ${esc(d.ilce)}</b><span class="mut">${esc(d.adres)} · #${o.id}</span><span class="mut">Kalan süre ${sayac(o)}</span><span class="durak-tus">${i?'':tarif(d)}<button data-a="rotaac" data-id="${o.id}">İşi aç</button></span></div></div>`).join('');
  return bas+`<main class="is">${s.length?`<div id="yer" class="rotaharita"></div><span class="mut">Önerilen sıra: ${S.konum?'konumuna en yakın duraktan':'süresi en az kalandan'} başlar. Saat: en geç teslim.</span>`:bosDurum('map','Rotanda durak yok','İş alınca duraklar burada sıralanır.')}<div class="cizelge">${eski}${yeni}</div></main>`}
const rotaHaritasi=ben=>({ad:'rotam',imler:rotaSirasi().map((x,i)=>x.n?.lat?{lat:+x.n.lat,lon:+x.n.lon,yazi:String(i+1)}:null).filter(Boolean).concat(ben),cizgi:[]});

// 10 · kazanç önde
function kazancEkran(){const hafta=donem('hafta'),bugun=gunKey(Date.now()),g=Date.parse(bugun+'T12:00:00+03:00'),pzt=g-((new Date(g).getUTCDay()+6)%7)*864e5;
  const gunler=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map((ad,i)=>{const k=gunKey(pzt+i*864e5);return{ad,k,v:toplam(hafta.is.filter(o=>gunKey(o.teslim_zamani||o.olusturma)===k),net)}}),en=Math.max(1,...gunler.map(x=>x.v));
  const hareket=bitenler().map(o=>({z:o.teslim_zamani||o.olusturma,a:'#'+o.id+' · '+ilceYolu(o),b:o.veresiye||!o.ucret?'Payın bakiyene eklendi':'Nakit '+tl(o.ucret)+' · komisyon '+tl(o.komisyon),v:tl(net(o))}))
    .concat(cezalar().map(c=>({z:c.zaman,a:'#'+c.siparis_id,b:'İş bırakma cezası',v:'−'+tl(c.ceza),eksi:1}))).sort((a,b)=>new Date(b.z)-new Date(a.z)).slice(0,8);
  return ust('Kazancım','')+`<main class="is"><div class="koyu-kart kazanc-kart"><span class="soluk">Bu hafta sana kalan</span><b class="dev">${tl(toplam(hafta.is,net))}</b><span class="soluk">${hafta.is.length} teslimat · bugün ${tl(toplam(donem('bugun').is,net))}</span><div class="row"><span class="bakiye"><small>Cüzdan bakiyesi</small><b>${bakiyeYaz(bakiye(S.me.id))}</b></span><button class="btn yesil" data-a="alt" data-id="cuzdan">Cüzdan</button></div></div>
  <div class="card"><b>Günlere göre</b><div class="haftalik">${gunler.map(x=>`<div class="${x.k===bugun?'bugun':''}" title="${tl(x.v)}"><i style="height:${Math.round(x.v/en*100)}%"></i>${x.ad}</div>`).join('')}</div></div>
  ${btn('alt','İstatistikler',0,'istatistik')}
  <h2>Hareketler</h2>${hareket.map(h=>`<div class="hareket"><i>${simgeK(h.eksi?'uyari':'wallet')}</i><div><b>${h.a}</b><span class="mut">${h.b}</span></div><b class="${h.eksi?'eksi':'arti'}">${h.v}</b></div>`).join('')||bosDurum('wallet','Henüz hareket yok','Teslimat yaptıkça kazancın burada görünür.')}</main>`}
