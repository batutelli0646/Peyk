// Rota düzenleme anahtarı ve açılır fiyat dökümü
const durakYeri=d=>d.lat?[+d.lat,+d.lon]:(i=>i?[+i.lat,+i.lon]:null)(S.ilce.find(i=>i.ad===d.ilce));
// Yol mesafesi tablosu Google'dan alınır (aynı noktalar için bir kez). Alınamazsa kuş uçuşu + Boğaz geçişi payı kullanılır.
const tablolar=new Map();
const asyaMi=(la,lo)=>lo>29.06||(lo>29&&la<41.06);
const kus=(a,b)=>Math.hypot(b[0]-a[0],(b[1]-a[1])*.75)*111+(asyaMi(...a)!==asyaMi(...b)?15:0);
async function mesafeTablosu(yerler){const yedek=yerler.map(a=>yerler.map(b=>kus(a,b)));if(yerler.length>25)return yedek;
  const k=JSON.stringify(yerler);if(tablolar.has(k))return tablolar.get(k);
  try{const is_=(async()=>{await gYukle();const{RouteMatrix}=await google.maps.importLibrary('routes'),n=yerler.map(a=>({lat:a[0],lng:a[1]}));
      const{matrix}=await RouteMatrix.computeRouteMatrix({origins:n,destinations:n,travelMode:'DRIVING',fields:['distanceMeters','condition']});
      return matrix.rows.map((r,i)=>r.items.map((x,j)=>x.condition==='ROUTE_EXISTS'&&x.distanceMeters!=null?x.distanceMeters/1000:i===j?0:yedek[i][j]))})();
    const t=await Promise.race([is_,new Promise((_,h)=>setTimeout(h,6000))]);tablolar.set(k,t);return t}catch(e){return yedek}}
// alım sabit (0), teslimatlar en kısa toplam yola göre: 7 teslimata kadar tüm sıralar denenir, fazlasında en yakın komşu
function enKisaSira(t){const n=t.length,boy=s=>s.slice(1).reduce((x,v,i)=>x+t[s[i]][v],0),asil=[...Array(n).keys()];let en=asil,enBoy=boy(asil);
  if(n<=8){const gez=(s,kalan,x)=>{if(x>=enBoy-.05)return;if(!kalan.length){en=s;enBoy=x;return}for(const v of kalan)gez([...s,v],kalan.filter(y=>y!==v),x+t[s.at(-1)][v])};gez([0],asil.slice(1),0)}
  else{const kalan=asil.slice(1),s=[0];while(kalan.length){kalan.sort((a,b)=>t[s.at(-1)][a]-t[s.at(-1)][b]);s.push(kalan.shift())}if(boy(s)<enBoy)en=s}
  return en}
async function rotaDiz(){const f=form();if(!f.rota||f.duraklar.length<3||f.duraklar.some(d=>!durakYeri(d)))return;
  f.duraklar.forEach((d,i)=>d.sira0??=i);
  const asil=[...f.duraklar].sort((a,b)=>a.sira0-b.sira0),imza=()=>JSON.stringify(f.duraklar.map(durakYeri)),once=imza();
  const yerler=await Promise.all(asil.map(async d=>{try{const y=await konumBul({...d,adres:mahEkle(d.mahalle,d.adres)});if(y)return[y.lat,y.lon]}catch(e){}return durakYeri(d)}));
  const t=await mesafeTablosu(yerler);
  // beklerken adres değiştiyse ya da anahtar kapandıysa sonuç kullanılmaz
  if(form()!==f||!f.rota||imza()!==once||Object.values(S.draft.acik||{}).some(Boolean))return;
  f.duraklar=enKisaSira(t).map(i=>asil[i]);taslakSakla();draw(true);fiyatla()}
// kapatınca adresler eklendiği sıraya döner
function rotaAcKapa(){const f=form();
  if(f.rota){delete f.rota;f.duraklar.sort((a,b)=>(a.sira0??99)-(b.sira0??99));f.duraklar.forEach(d=>delete d.sira0);return}
  if(f.duraklar.some(d=>!durakYeri(d)))return toast('Önce tüm ilçeleri seç');
  f.duraklar.forEach((d,i)=>d.sira0=i);f.rota=true;setTimeout(rotaDiz)}
const rotaAnahtari=f=>`<button class="rota-anahtar ${f.rota?'on':''}" data-a="rota" role="switch" aria-checked="${!!f.rota}"><span><b>Rotayı düzenle</b><small>${!f.rota?'Sıra önemli değilse teslimat adreslerini en kısa yola göre dizeriz.':f.duraklar.some((d,i)=>d.sira0!==i)?'Adresler en kısa yola göre dizildi.':'Sıralaman zaten en kısa yol.'}</small></span><i></i></button>`;

// fiyata dokununca döküm açılır, tekrar dokununca kapanır
function fiyatHtml(){const f=seciliFiyat();
  if(f?.bekle)return'<span class="mut">Ücret hesaplanıyor…</span>';
  if(f?.hata)return`<span class="mut">${esc(f.hata)}</span>`;
  if(!f)return`<span class="mut">${form().tur==='ileri'&&!form().planli?'Gün ve saati seçince ücret görünür.':'İlçeleri seçince ücret görünür.'}</span>`;
  const acik=!!S.draft.dokum,satir=(a,b)=>`<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const dokum=acik?`<div class="dokum">${satir('Teslimat bedeli',tl(f.ucret-(f.kopru||0)-(f.guvence||0)-(f.bildirim_ucret||0)+(f.indirim||0)))}${f.indirim?satir('İndirim','−'+tl(f.indirim)):''}${f.kopru?satir('Köprü geçişi',tl(f.kopru)):''}${f.guvence?satir('Güvence bedeli',tl(f.guvence)):''}${f.bildirim_ucret?satir('Bildirim ücreti',tl(f.bildirim_ucret)):''}</div>`:'';
  return`${dokum}<button class="fiyat-ac" data-a="dokum" aria-expanded="${acik}"><span class="mut">${f.km} km · ${acik?'dökümü kapat':'döküm için dokun'}</span><span class="big">${tl(f.ucret)} <i>${acik?'▴':'▾'}</i></span></button>${f.kod_notu?`<span class="mut">${esc(f.kod_notu)}</span>`:''}`}
