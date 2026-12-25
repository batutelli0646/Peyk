// Çevrimiçiyken ya da aktif iş varken konum sunucuya yazılır: izleyen müşteri varsa 10 sn'de bir, yoksa dakikada bir.
// Tarayıcı kapalı ya da arka plandaki uygulamadan konum alamaz.
let konumSon=0,konumMesgul=false;
async function konumGonder(){
  if(konumMesgul||document.hidden||!S.me||S.me.rol!=='kurye')return;
  if(!aktifler().length&&!(S.me.musait&&S.me.onay)){konumSon=0;return}
  konumMesgul=true;
  try{const{data}=await sb.rpc('izleniyor');
    if(Date.now()-konumSon<(data?9000:59000))return;
    const p=await new Promise((tamam,red)=>navigator.geolocation.getCurrentPosition(tamam,red,{enableHighAccuracy:true,maximumAge:5000,timeout:8000}));
    S.konum={lat:p.coords.latitude,lon:p.coords.longitude};
    const{error}=await sb.rpc('konum_yaz',{p_lat:S.konum.lat,p_lon:S.konum.lon});if(!error)konumSon=Date.now()}
  catch(e){}
  finally{konumMesgul=false}}
setInterval(konumGonder,5000);
