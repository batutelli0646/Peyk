// Tek harita nesnesi: ekran yeniden çizildikçe #yer içine geri takılır.
let kh,khKutu,khImler=[],khAnahtar='';
function haritaTak(){const yer=$('yer'),v=APP.haritaVerisi&&APP.haritaVerisi();if(!yer||!v)return;
  if(typeof maplibregl==='undefined'){yer.textContent='Harita yüklenemedi';return}
  if(!khKutu){khKutu=document.createElement('div');khKutu.className='hkutu'}
  yer.appendChild(khKutu);
  if(!kh){try{kh=new maplibregl.Map({container:khKutu,style:'https://tiles.openfreemap.org/styles/bright',center:[28.98,41.03],zoom:9.5,attributionControl:{compact:true}});kh.on('style.load',()=>{renklendir(kh);kh.hazir=true;cizgiCiz()})}catch(e){yer.textContent='Harita bu cihazda açılamadı';return}}
  kh.resize();
  const anahtar=v.ad+'|'+JSON.stringify(v);if(anahtar===khAnahtar)return;
  const yeni=khAnahtar.split('|')[0]!==v.ad;khAnahtar=anahtar;
  khImler.forEach(m=>m.remove());
  khImler=v.imler.map(i=>{const b=document.createElement('button');b.className='pin'+(i.ben?' ben':'');b.textContent=i.yazi;if(i.is){b.dataset.a='alt';b.dataset.id='is:'+i.is}return new maplibregl.Marker({element:b}).setLngLat([i.lon,i.lat]).addTo(kh)});
  kh.cizgi=v.cizgi||[];cizgiCiz();
  if(yeni&&v.imler.length){const s=new maplibregl.LngLatBounds();v.imler.forEach(i=>s.extend([i.lon,i.lat]));kh.fitBounds(s,{padding:50,maxZoom:14,duration:0})}}
// duraklar arası kuş uçuşu çizgi
function cizgiCiz(){if(!kh.hazir)return;const veri={type:'Feature',geometry:{type:'LineString',coordinates:kh.cizgi||[]}};
  const k=kh.getSource('rota');if(k)return k.setData(veri);
  kh.addSource('rota',{type:'geojson',data:veri});kh.addLayer({id:'rota',type:'line',source:'rota',paint:{'line-color':'#5C9E1F','line-width':4,'line-dasharray':[2,1]}})}
