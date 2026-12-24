// Açık işler: liste, tam ekran harita ve seçilen işin alt paneli
const ikonYol={harita:'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',liste:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  yenile:'M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5',konum:'M21 3L3 10.5l7 3 3 7z',kapat:'M6 6l12 12M18 6L6 18'};
const yIkon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${ikonYol[k]}"/></svg>`;
const yuvarlak=(a,k,ad,sinif='')=>`<button class="yuvarlak ${sinif}" data-a="${a}" aria-label="${ad}">${yIkon(k)}</button>`;
// her adresin altında yol mesafesi
function mesafeNotu(m,i){const x=i?m.yol?.bacak[i-1]:m.alim;
  if(!i&&!S.konum)return'<small>Alıma uzaklık için konum iznini aç</small>';
  return`<small>${i?'Bir önceki adresten':'Konumundan bu adrese'} ${x!=null?'yaklaşık '+kmYaz(x):rotaHata?'—':'…'}</small>`}
// listede Google'a istek gitmez: kuş uçuşu uzaklık (41. enlemde boylam farkı .755 ile çarpılır)
const kusKm=(a,b)=>Math.hypot(b.lat-a.lat,(b.lon-a.lon)*.755)*111;
const mesafeliAdresler=o=>{const l=noktalar(o);
  return l.map((d,i)=>{const once=i?l[i-1]:S.konum,not=once&&once.lat&&d.lat?(i?'Önceki adresten':'Konumundan')+' kuş uçuşu '+kmYaz(kusKm(once,d)):!i&&!S.konum?'Alıma uzaklık için konum iznini aç':'';
    return`<div class="nokta"><i>${i+1}</i><div><b>${adresYaz(d)}</b><small>${not}</small></div></div>`}).join('')};
// satıra dokununca iş ayrıntısı açılır; yol mesafesi yalnız orada hesaplanır (Google kotası)
const isSatiri=o=>`<button class="satir" data-a="alt" data-id="is:${o.id}"><div class="fiyat">${tl(o.ucret)}${kalan(o)}</div><div class="govde"><div class="bas"><div class="row"><b>${noktalar(o).length} adres</b>${rozet(o)}</div><span class="mut">#${o.id}</span><span>Alım: ${alimZamani(o)}</span></div>${mesafeliAdresler(o)}<span class="paket">${paket(o)}</span></div></button>`;
// sıralama: varsayılan en yakın alım; konum yoksa yeni işler önce
const uzaklik=o=>{const d=noktalar(o)[0];return S.konum&&d?.lat?kusKm(S.konum,d):1e9};
const siraliIsler=()=>[...(S.havuz||[])].sort((a,b)=>S.sira==='ucret'?b.ucret-a.ucret:uzaklik(a)-uzaklik(b));
function havuzListe(){
  const dugme=(k,t)=>`<button style="min-height:44px" class="${(S.sira||'yakin')===k?'on':''}" data-a="sirala" data-id="${k}">${t}</button>`;
  const satirlar=siraliIsler().map(isSatiri).join('');
  const acil=aktifler().some(o=>o.tur==='oncelikli')?'<span class="mut">Elinde acil iş var: yalnız gün içi ve ileri tarihli işler görünür.</span>':'';
  return `<div class="secim cipler">${dugme('yakin','En yakın')}${dugme('ucret','En yüksek ücret')}</div><span class="mut">Bakiyen: <b>${bakiyeYaz(bakiye(S.me.id))}</b></span>`+acil+(satirlar||bos('Şu an açık iş yok. Yeni iş geldiğinde burada görünür.'))+yuvarlak('gorunum','harita','Haritada gör','yuzen')}
const seciliIs=()=>(S.havuz||[]).find(o=>o.id===S.secili);
function havuzHarita(){const o=seciliIs();
  return`<div class="hcerceve"><div id="yer" class="tam"></div><div class="renkler">${Object.values(TURLER).map(([ad,zemin])=>`<span><i style="background:${zemin}"></i>${ad}</span>`).join('')}</div>${o?secimPaneli(o):kumedekiler().length?kumePaneli():`${yuvarlak('gorunum','liste','Listeye dön','sol')}<div class="sagdugme">${yuvarlak('yenile','yenile','Yenile')}${yuvarlak('konumum','konum','Konumuma git')}</div>`}</div>`}
function secimPaneli(o){const l=noktalar(o);
  return`<div class="altpanel">${yuvarlak('secimkapat','kapat','Kapat','kapat')}<div class="row"><b class="big2">${tl(o.ucret)}</b>${rozet(o)}</div>${kalan(o)}<span><b>${l.length} adres</b> · ${esc(l[0].ilce)} → ${esc(l.at(-1).ilce)}</span>${mesafeSatiri(o)}<div class="eylem">${yuvarlak('alt" data-id="is:'+o.id,'liste','İş ayrıntısı','cerceve')}${btn('basvur','İşi al',1,o.id)}</div></div>`}
const kumedekiler=()=>(S.havuz||[]).filter(o=>S.kume?.includes(o.id));
function kumePaneli(){return`<div class="altpanel">${yuvarlak('secimkapat','kapat','Kapat','kapat')}<b>Bu noktada ${kumedekiler().length} iş</b><div class="kumeliste">${kumedekiler().sort((a,b)=>b.ucret-a.ucret).map(o=>`<button data-a="kumesec" data-id="${o.id}" style="border-left-color:${o.tur==='ileri'?'#12372A':turBilgi(o.tur)[1]}"><b>${tl(o.ucret)}</b><span>${esc(o.duraklar[0].ilce)} → ${esc(o.duraklar.at(-1).ilce)}${o.planli?'<small>'+zaman(o.planli)+'</small>':''}</span>${rozet(o)}</button>`).join('')}</div></div>`}
// haritada gösterilecekler: seçili iş varsa rotası, yoksa tüm açık işler
function havuzHaritaBilgi(ben){const o=seciliIs();
  if(o){const l=noktalar(o),yol=rotaCizgisi(o),m=mesafe(o),toplam=m.teslim!=null?m.teslim+(m.alim||0):null;
    const imler=l.map((d,i)=>({lat:+d.lat,lon:+d.lon,yazi:String(i+1)})).concat(ben);
    if(toplam!=null&&yol.length){const orta=yol[Math.floor(yol.length/2)];imler.push({lat:orta.lat,lon:orta.lng,yazi:kmYaz(toplam),acik:1})}
    return{ad:'sec:'+o.id,imler,cizgi:yol,alt:260}}
  return{ad:'havuz',imler:(S.havuz||[]).filter(x=>x.duraklar).map(x=>{const d=x.duraklar[0];return{lat:+d.lat,lon:+d.lon,yazi:tl(x.ucret),ucret:x.ucret,tur:x.tur,is:x.id}}).concat(ben),cizgi:[]}}
