// Tek Google harita nesnesi: ekran yeniden çizildikçe #yer içine geri takılır.
let kh,khKutu,khImler=[],khCizgi,khAnahtar='',khSigdir='';
async function haritaTak(){const yer=$('yer'),v=APP.haritaVerisi&&APP.haritaVerisi();if(!yer||!v)return;
  try{await gYukle()}catch(e){yer.textContent='Harita yüklenemedi';return}
  if(!yer.isConnected)return;
  if(!khKutu){khKutu=document.createElement('div');khKutu.className='hkutu'}
  yer.appendChild(khKutu);
  kh??=new google.maps.Map(khKutu,{center:{lat:41.03,lng:28.98},zoom:10,...gSecenek});
  const anahtar=v.ad+'|'+JSON.stringify(v);if(anahtar===khAnahtar)return;
  // yeni görünümde ya da rota ilk geldiğinde harita sığdırılır
  const sigdir=v.ad+(v.cizgi.length?'+yol':''),yeni=khSigdir!==sigdir;khSigdir=sigdir;khAnahtar=anahtar;
  khImler.forEach(m=>m.setMap(null));
  khImler=v.imler.map(i=>{const en=Math.max(30,i.yazi.length*9+18);
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${en}" height="30"><rect x="1" y="1" width="${en-2}" height="28" rx="14" fill="${i.ben?'#9ACD32':i.acik?'#fff':'#12372A'}" stroke="#fff" stroke-width="2"/></svg>`;
    const m=new google.maps.Marker({map:kh,position:{lat:+i.lat,lng:+i.lon},label:{text:i.yazi,color:i.ben||i.acik?'#12372A':'#fff',fontSize:'12px',fontWeight:'800'},icon:{url:'data:image/svg+xml,'+encodeURIComponent(svg),anchor:new google.maps.Point(en/2,15),labelOrigin:new google.maps.Point(en/2,15)}});
    if(i.is)m.addListener('click',()=>{S.secili=i.is;draw(true)});return m});
  // yol üzerinden rota (kurye/rota.js)
  khCizgi?.setMap(null);khCizgi=new google.maps.Polyline({map:kh,path:v.cizgi||[],strokeColor:'#5C9E1F',strokeWeight:4});
  if(yeni&&v.imler.length){const s=new google.maps.LatLngBounds();v.imler.forEach(i=>s.extend({lat:+i.lat,lng:+i.lon}));v.cizgi.forEach(n=>s.extend(n));kh.fitBounds(s,{top:50,left:40,right:40,bottom:v.alt||60});google.maps.event.addListenerOnce(kh,'idle',()=>{if(kh.getZoom()>14)kh.setZoom(14)})}}
