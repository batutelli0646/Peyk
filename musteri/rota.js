// Rota düzenleme anahtarı ve açılır fiyat dökümü
const durakYeri=d=>d.lat?[+d.lat,+d.lon]:(i=>i?[+i.lat,+i.lon]:null)(S.ilce.find(i=>i.ad===d.ilce));
const rotaBoyu=l=>l.slice(1).reduce((t,d,i)=>{const a=durakYeri(l[i]),b=durakYeri(d);return t+Math.hypot(b[0]-a[0],(b[1]-a[1])*.75)},0);
// teslimat duraklarını en yakın komşu sırasıyla diz; daha kısa çıkmazsa eklenen sıra kalır
function rotaDiz(){const f=form();if(!f.rota||f.duraklar.length<3||f.duraklar.some(d=>!durakYeri(d)))return;
  f.duraklar.forEach((d,i)=>d.sira0??=i);
  const asil=[...f.duraklar].sort((a,b)=>a.sira0-b.sira0),kalan=asil.slice(1),sira=[asil[0]];
  while(kalan.length){const a=durakYeri(sira.at(-1)),u=d=>{const b=durakYeri(d);return Math.hypot(b[0]-a[0],(b[1]-a[1])*.75)};kalan.sort((x,y)=>u(x)-u(y));sira.push(kalan.shift())}
  f.duraklar=rotaBoyu(sira)<rotaBoyu(asil)?sira:asil}
// kapatınca adresler eklendiği sıraya döner
function rotaAcKapa(){const f=form();
  if(f.rota){delete f.rota;f.duraklar.sort((a,b)=>(a.sira0??99)-(b.sira0??99));f.duraklar.forEach(d=>delete d.sira0);return}
  if(f.duraklar.some(d=>!durakYeri(d)))return toast('Önce tüm ilçeleri seç');
  f.duraklar.forEach((d,i)=>d.sira0=i);f.rota=true;rotaDiz()}
const rotaAnahtari=f=>`<button class="rota-anahtar ${f.rota?'on':''}" data-a="rota" role="switch" aria-checked="${!!f.rota}"><span><b>Rotayı düzenle</b><small>${!f.rota?'Sıra önemli değilse teslimat adreslerini en kısa yola göre dizeriz.':f.duraklar.some((d,i)=>d.sira0!==i)?'Adresler en kısa yola göre dizildi.':'Sıralaman zaten en kısa yol.'}</small></span><i></i></button>`;

// fiyata dokununca döküm açılır, tekrar dokununca kapanır
function fiyatHtml(){const f=seciliFiyat();
  if(f?.bekle)return'<span class="mut">Ücret hesaplanıyor…</span>';
  if(f?.hata)return`<span class="mut">${esc(f.hata)}</span>`;
  if(!f)return`<span class="mut">${form().tur==='ileri'&&!form().planli?'Gün ve saati seçince ücret görünür.':'İlçeleri seçince ücret görünür.'}</span>`;
  const acik=!!S.draft.dokum,satir=(a,b)=>`<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const dokum=acik?`<div class="dokum">${satir('Teslimat bedeli',tl(f.ucret-(f.kopru||0)-(f.guvence||0)-(f.bildirim_ucret||0)+(f.indirim||0)))}${f.indirim?satir('İndirim','−'+tl(f.indirim)):''}${f.kopru?satir('Köprü geçişi',tl(f.kopru)):''}${f.guvence?satir('Güvence bedeli',tl(f.guvence)):''}${f.bildirim_ucret?satir('Bildirim ücreti',tl(f.bildirim_ucret)):''}</div>`:'';
  return`${dokum}<button class="fiyat-ac" data-a="dokum" aria-expanded="${acik}"><span class="mut">${f.km} km · ${acik?'dökümü kapat':'döküm için dokun'}</span><span class="big">${tl(f.ucret)} <i>${acik?'▴':'▾'}</i></span></button>${f.kod_notu?`<span class="mut">${esc(f.kod_notu)}</span>`:''}`}
