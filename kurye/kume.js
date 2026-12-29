// Birbirine yakın işler tek pinde toplanır; pinde en yüksek ücret, solundaki kutuda iş sayısı yazar.
const dunyaPx=(p,z)=>{const s=256*2**z,y=Math.sin(p.lat*Math.PI/180);return[(p.lon+180)/360*s,(.5-Math.log((1+y)/(1-y))/(4*Math.PI))*s]};
function kumele(imler,z){const kumeler=[];
  for(const i of imler.filter(x=>x.is).sort((a,b)=>b.ucret-a.ucret)){const p=dunyaPx(i,z),k=kumeler.find(k=>Math.abs(k.px[0]-p[0])<44&&Math.abs(k.px[1]-p[1])<28);
    k?k.uye.push(i):kumeler.push({px:p,uye:[i]})}
  return kumeler.map(({uye})=>uye.length>1?{...uye[0],adet:uye.length,kume:uye}:uye[0]).concat(imler.filter(x=>!x.is))}
// pine dokunma: yakınlaşınca ayrılacaksa yakınlaş, aynı noktadaysalar listele
function kumeAc(uye){const yayilim=k=>Math.max(...uye.map(u=>u[k]))-Math.min(...uye.map(u=>u[k]));
  if(kh.getZoom()<16&&Math.max(yayilim('lat'),yayilim('lon'))>.001){const s=new google.maps.LatLngBounds();uye.forEach(u=>s.extend({lat:u.lat,lng:u.lon}));kh.fitBounds(s,90)}
  else{S.kume=uye.map(u=>u.is);draw(true)}}
// harita işaretleri: konum (yuvarlak), iş ücreti (kuyruklu), durak sırası ve km
function isaretCiz(i){const kutu=i.adet?26:0,ikon=(w,h,ic,ax,ay)=>({url:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${ic}</svg>`),anchor:new google.maps.Point(ax,ay),labelOrigin:new google.maps.Point((w+kutu)/2,15)});
  const o={map:kh,position:{lat:+i.lat,lng:+i.lon}};
  if(i.ben)return new google.maps.Marker({...o,zIndex:1,title:'Konumun',icon:ikon(36,36,'<circle cx="18" cy="18" r="15" fill="#9ACD32" stroke="#fff" stroke-width="4"/><path d="M25 11L10 17.500l6.500 2 2 6.500z" fill="#12372A"/>',18,18)});
  if(i.oneri)return new google.maps.Marker({...o,zIndex:8,label:{text:i.yazi,color:'#12372A',fontSize:'13px',fontWeight:'800'},icon:ikon(32,32,'<circle cx="16" cy="16" r="13" fill="#9ACD32" stroke="#12372A" stroke-width="3"/>',16,16)});
  const en=Math.max(30,i.yazi.length*9+18)+kutu,[,tz,ty]=turBilgi(i.tur),zemin=i.acik?'#fff':i.is?tz:'#12372A',renk=i.acik?'#12372A':i.is?ty:'#fff';
  const hap=`<rect x="1" y="1" width="${en-2}" height="28" rx="14" fill="${zemin}" stroke="${zemin==='#fff'&&i.is?'#12372A':'#fff'}" stroke-width="2"/>`;
  const kuyruk=i.is?`<path d="M${en/2-7} 27L${en/2} 37L${en/2+7} 27z" fill="${zemin}"/>`:'';
  const sayi=kutu?`<rect x="4" y="4" width="24" height="22" rx="7" fill="#fff" stroke="#12372A" stroke-width="1.5"/><text x="16" y="20" text-anchor="middle" font-family="Arial" font-size="13" font-weight="800" fill="#12372A">${i.adet}</text>`:'';
  return new google.maps.Marker({...o,zIndex:i.is?10:5,label:{text:i.yazi,color:renk,fontSize:'12px',fontWeight:'800'},icon:ikon(en,i.is?38:30,kuyruk+hap+sayi,en/2,i.is?37:15)})}
