// Canlı harita: kuryelerin son bildirdiği konum (kurye uygulaması açıkken, çevrimiçiyken ya da işi varken gönderir)
let ch,chKutu,chImler=[],chSigdi=false,chIz='';
const dakika=t=>{const d=Math.round((Date.now()-Date.parse(t))/60000);return d<1?'az önce':d<60?d+' dk önce':Math.floor(d/60)+' sa önce'};
function canliListe(){return(S.konumlar||[]).map(k=>({...k,p:S.profil.find(x=>x.id===k.kurye),is:S.siparis.filter(o=>o.kurye===k.kurye&&['kabul','alindi'].includes(o.durum))})).filter(k=>k.p).sort((a,b)=>b.zaman.localeCompare(a.zaman))}
function canliEkran(){const l=canliListe();
  return geri('Canlı harita')+`<main><div id="cyer"></div><span class="mut">Konum, kuryenin uygulaması ekranda açıkken, çevrimiçiyken ya da üzerinde iş varken güncellenir.</span>${l.map((k,i)=>`<div class="card"><div class="row"><b>${i+1}. ${esc(k.p.ad)}</b>${chip(dakika(k.zaman),Date.now()-Date.parse(k.zaman)>300000)}</div>${k.is.map(o=>btn('alt',(o.durum==='kabul'?'Alıma gidiyor':'Paket yolda')+' · #'+o.id,0,'is:'+o.id)).join('')||'<span class="mut">Üzerinde iş yok.</span>'}</div>`).join('')||bos('Henüz konum bildiren kurye yok.')}</main>`}
async function canliTak(){const yer=$('cyer');if(!yer)return;
  try{await gYukle()}catch(e){yer.textContent='Harita yüklenemedi';return}
  if(!yer.isConnected)return;
  if(!chKutu){chKutu=document.createElement('div');chKutu.style.cssText='width:100%;height:100%'}
  yer.appendChild(chKutu);
  ch??=new google.maps.Map(chKutu,{center:{lat:41.03,lng:28.98},zoom:10,...gSecenek});
  const l=canliListe(),iz=JSON.stringify(l.map(k=>[k.lat,k.lon,k.p.ad]));if(iz===chIz)return;chIz=iz;
  chImler.forEach(m=>m.setMap(null));
  chImler=l.map((k,i)=>new google.maps.Marker({map:ch,position:{lat:+k.lat,lng:+k.lon},label:{text:String(i+1),color:'#fff',fontWeight:'800'},title:k.p.ad}));
  if(!chSigdi&&l.length){chSigdi=true;if(l.length===1){ch.setCenter({lat:+l[0].lat,lng:+l[0].lon});ch.setZoom(13)}else{const s=new google.maps.LatLngBounds();l.forEach(k=>s.extend({lat:+k.lat,lng:+k.lon}));ch.fitBounds(s,50)}}}
async function konumOku(){if(!S.me||S.alt!=='harita'||document.hidden)return;const r=await sb.rpc('yonetici_konumlar');if(!r.error){S.konumlar=r.data;draw()}}
setInterval(konumOku,10000);
