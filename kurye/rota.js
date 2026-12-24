// Yol mesafesi ve rota (Google Routes). Sonuçlar yalnızca bellekte tutulur; her yeni hesap kotadan düşer.
const rotalar=new Map();let rotaHata='',rotaHataZamani=0;
const rNokta=d=>d.adresle||{lat:+d.lat,lng:+d.lon};
// l: en az iki durak. Hazırsa {bacak:[km],yol:[{lat,lng}]} döner; değilse null döner ve arkada hesaplanır.
function rotaAl(l){const p=l.map(rNokta),k=JSON.stringify(p),v=rotalar.get(k);
  if(v!==undefined)return v;
  if(Date.now()-rotaHataZamani<60000)return null;
  rotalar.set(k,null);
  (async()=>{try{await gYukle();const{Route}=await google.maps.importLibrary('routes');
    const{routes}=await Route.computeRoutes({origin:p[0],destination:p.at(-1),intermediates:p.slice(1,-1).map(x=>({location:x})),travelMode:'DRIVING',fields:['path','legs']});
    const r=routes?.[0];if(!r){rotalar.set(k,{bacak:[],yol:[]});draw();return}
    rotalar.set(k,{bacak:r.legs.map(b=>b.distanceMeters/1000),yol:r.path.map(n=>({lat:n.lat,lng:n.lng}))});rotaHata=''}
  catch(e){rotalar.delete(k);rotaHataZamani=Date.now();rotaHata='Yol mesafesi alınamadı. Google: '+esc(String(e?.message||e).slice(0,220))}
  draw()})();
  return null}
// konum ~200 m'lik karelere yuvarlanır ki her adımda yeniden hesaplanmasın
const benNerede=()=>S.konum?{lat:Math.round(S.konum.lat*500)/500,lon:Math.round(S.konum.lon*500)/500}:null;
const kmYaz=x=>x.toFixed(1).replace('.',',')+' km';
// bir işin mesafeleri: alıma (konumdan) ve alımdan son teslimata
function mesafe(o){const l=noktalar(o).filter(d=>d.lat),ben=benNerede();if(!l.length)return{};
  const yol=l.length>1?rotaAl(l):null,bas=ben?rotaAl([ben,l[0]]):null;
  return{l,yol,bas,alim:bas?.bacak[0],teslim:yol?.bacak.length?yol.bacak.reduce((a,b)=>a+b,0):undefined}}
function mesafeSatiri(o){const m=mesafe(o),alindi=o.durum==='alindi'||o.durum==='teslim';
  const yaz=x=>x!=null?kmYaz(x):rotaHata?'—':'…';
  return `<div class="mesafe">${alindi?'':`<span>Alıma<b>${S.konum?yaz(m.alim):'konum kapalı'}</b></span>`}<span>Alım → teslim<b>${yaz(m.teslim)}</b></span></div>${rotaHata?`<span class="err">${rotaHata}</span>`:''}`}
// haritada çizilecek yol: konumdan alıma, sonra duraklar boyunca
function rotaCizgisi(o){const m=mesafe(o),bitti=o.durum==='teslim';
  return[...(!bitti&&o.durum!=='alindi'&&m.bas?m.bas.yol:[]),...(m.yol?.yol||[])]}
