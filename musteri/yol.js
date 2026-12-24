// Adresi konuma çevirir ve yol mesafesini bulur. Google'a aynı adres ve rota için yalnız bir kez sorulur.
const yerler=new Map(),kmler=new Map();
async function konumBul(d){if(d.lat)return{lat:+d.lat,lon:+d.lon};
  if(!d.mahalle||String(d.adres||'').replace(/^.*Mah\., /,'').trim().length<3)return null;
  const a=[d.adres,d.bina&&'No '+d.bina,d.ilce,'İstanbul'].filter(Boolean).join(', ');
  if(yerler.has(a))return yerler.get(a);
  await gYukle();const{results}=await new google.maps.Geocoder().geocode({address:a,componentRestrictions:{country:'TR'}});
  const x=results[0]?.geometry.location,v=x?{lat:+x.lat().toFixed(6),lon:+x.lng().toFixed(6)}:null;yerler.set(a,v);return v}
async function yolRota(noktalar,alanlar){await gYukle();const{Route}=await google.maps.importLibrary('routes');
  const n=noktalar.map(d=>({lat:+d.lat,lng:+d.lon}));
  const{routes}=await Route.computeRoutes({origin:n[0],destination:n.at(-1),intermediates:n.slice(1,-1).map(x=>({location:x})),travelMode:'DRIVING',fields:alanlar});return routes?.[0]}
// Google yanıt vermezse gönderi yine oluşur: sunucu kuş uçuşuyla hesaplar
async function yolEkle(p){const is_=async()=>{
    p.duraklar=await Promise.all(p.duraklar.map(async d=>{try{const y=await konumBul(d);return y?{...d,...y}:d}catch(e){return d}}));
    if(p.duraklar.some(d=>!d.lat))return;
    const k=JSON.stringify(p.duraklar.map(d=>[d.lat,d.lon]));
    if(!kmler.has(k)){const r=await yolRota(p.duraklar,['legs']);if(!r)return;kmler.set(k,r.legs.reduce((t,b)=>t+b.distanceMeters,0)/1000)}
    p.yol_km=kmler.get(k)};
  try{await Promise.race([is_(),new Promise(t=>setTimeout(t,6000))])}catch(e){}
  return p}
