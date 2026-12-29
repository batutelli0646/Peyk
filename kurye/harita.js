// Tek Google harita nesnesi: ekran yeniden çizildikçe #yer içine geri takılır.
let kh,khKutu,khImler=[],khCizgi,khAnahtar='',khSigdir='';
async function haritaTak(){const yer=$('yer'),v=APP.haritaVerisi&&APP.haritaVerisi();if(!yer||!v)return;
  try{await gYukle()}catch(e){yer.textContent='Harita yüklenemedi';return}
  if(!yer.isConnected)return;
  if(!khKutu){khKutu=document.createElement('div');khKutu.className='hkutu'}
  yer.appendChild(khKutu);
  kh??=new google.maps.Map(khKutu,{center:{lat:41.03,lng:28.98},zoom:10,...gSecenek});
  // yakınlık değişince kümeler yeniden kurulur
  if(!kh.dinliyor){kh.dinliyor=true;kh.addListener('idle',()=>haritaTak())}
  const imler=v.ad==='havuz'?kumele(v.imler,kh.getZoom()):v.imler;
  const anahtar=v.ad+'|'+JSON.stringify([imler,v.cizgi]);if(anahtar===khAnahtar)return;
  // yeni görünümde ya da rota ilk geldiğinde harita sığdırılır
  const sigdir=v.ad+(v.cizgi.length?'+yol':''),yeni=khSigdir!==sigdir;khSigdir=sigdir;khAnahtar=anahtar;
  khImler.forEach(m=>m.setMap(null));
  khImler=imler.map(i=>{const m=isaretCiz(i);
    if(i.oneri)m.addListener('click',()=>{S.alt='is:'+i.oneri;draw(true)});
    if(i.is)m.addListener('click',()=>{if(i.kume)return kumeAc(i.kume);S.secili=i.is;S.kume=null;draw(true)});return m});
  // yol üzerinden rota (kurye/rota.js)
  khCizgi?.setMap(null);khCizgi=new google.maps.Polyline({map:kh,path:v.cizgi||[],strokeColor:'#5C9E1F',strokeWeight:4});
  if(yeni&&v.imler.length){const s=new google.maps.LatLngBounds();v.imler.forEach(i=>s.extend({lat:+i.lat,lng:+i.lon}));v.cizgi.forEach(n=>s.extend(n));kh.fitBounds(s,{top:50,left:40,right:40,bottom:v.alt||60});google.maps.event.addListenerOnce(kh,'idle',()=>{if(kh.getZoom()>14)kh.setZoom(14)})}}
