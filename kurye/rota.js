// Yol mesafesi ve rota (Google Routes). Sonuçlar yalnızca bellekte tutulur; her yeni hesap kotadan düşer.
const rotalar=new Map();let rotaHata='',rotaHataZamani=0;
const rNokta=d=>d.adresle||{lat:+d.lat,lng:+d.lon};
// l: en az iki durak. Hazırsa {bacak:[km],yol:[{lat,lng}]} döner; değilse null döner ve arkada hesaplanır.
// anahtar verilirse aynı hedef için konum değiştikçe yeni istek gitmez; omur (ms) dolunca tazelenir
function rotaAl(l,anahtar,omur){const p=l.map(rNokta),k=anahtar||JSON.stringify(p),e=rotalar.get(k);
  if(e&&(!omur||!e.zaman||Date.now()-e.zaman<omur))return e.v;
  if(Date.now()-rotaHataZamani<60000)return e?e.v:null;
  rotalar.set(k,{v:e?e.v:null});
  const sakla=v=>rotalar.set(k,{v,zaman:Date.now()});
  (async()=>{try{await gYukle();const{Route}=await google.maps.importLibrary('routes');
    // Google tek istekte en çok 25 ara nokta alır: uzun rota parçalanır
    const r={legs:[],path:[]};
    for(let i=0;i<p.length-1;i+=26){const q=p.slice(i,i+27),{routes}=await Route.computeRoutes({origin:q[0],destination:q.at(-1),intermediates:q.slice(1,-1).map(x=>({location:x})),travelMode:'DRIVING',fields:['path','legs']});
      if(!routes?.[0]){sakla({bacak:[],yol:[]});draw();return}r.legs.push(...routes[0].legs);r.path.push(...routes[0].path)}
    sakla({bacak:r.legs.map(b=>b.distanceMeters/1000),yol:r.path.map(n=>({lat:n.lat,lng:n.lng}))});rotaHata=''}
  catch(e){rotalar.delete(k);rotaHataZamani=Date.now();rotaHata='Yol mesafesi alınamadı. Google: '+esc(String(e?.message||e).slice(0,220))}
  draw()})();
  return e?e.v:null}
// konum ~200 m'lik karelere yuvarlanır ki her adımda yeniden hesaplanmasın
const benNerede=()=>S.konum?{lat:Math.round(S.konum.lat*500)/500,lon:Math.round(S.konum.lon*500)/500}:null;
const kmYaz=x=>x.toFixed(1).replace('.',',')+' km';
// bir işin mesafeleri: alıma (konumdan) ve alımdan son teslimata
function mesafe(o){const l=noktalar(o).filter(d=>d.lat),ben=benNerede();if(!l.length)return{};
  const alindi=o.durum==='alindi'||o.durum==='teslim';
  const yol=l.length>1?rotaAl(l):null,bas=ben&&!alindi?rotaAl([ben,l[0]],'bas:'+JSON.stringify(rNokta(l[0])),600000):null;
  return{l,yol,bas,alim:bas?.bacak[0],teslim:yol?.bacak.length?yol.bacak.reduce((a,b)=>a+b,0):undefined}}
function mesafeSatiri(o){const m=mesafe(o),alindi=o.durum==='alindi'||o.durum==='teslim';
  const yaz=x=>x!=null?kmYaz(x):rotaHata?'—':'…';
  return `<div class="mesafe">${alindi?'':`<span>Alıma<b>${S.konum?yaz(m.alim):'konum kapalı'}</b></span>`}<span>Alım → teslim<b>${yaz(m.teslim)}</b></span></div>${rotaHata?`<span class="err">${rotaHata}</span>`:''}`}
// haritada çizilecek yol: konumdan alıma, sonra duraklar boyunca
function rotaCizgisi(o){const m=mesafe(o),bitti=o.durum==='teslim';
  return[...(!bitti&&o.durum!=='alindi'&&m.bas?m.bas.yol:[]),...(m.yol?.yol||[])]}
