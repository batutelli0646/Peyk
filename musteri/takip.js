// Kuryeyi haritada görme. Konum yalnız müşteri ekranı açınca ya da "Yenile"ye basınca okunur.
// Rota her gönderi aşaması için Google'dan bir kez istenir ve aynı rota saklanır; kurye noktası Google kotası harcamaz.
let tId=0,tHar,tKurye,tImler=[],tCizgi,tSayac,tCizilen='';
const tRotalar=new Map();
const rotaOku=k=>{if(tRotalar.has(k))return tRotalar.get(k);try{const v=JSON.parse(localStorage.getItem('peyk-rota:'+k));return v&&Date.now()-v.zaman<864e5?v.yol:null}catch(e){return null}};
const rotaYaz=(k,yol)=>{tRotalar.set(k,yol);try{localStorage.setItem('peyk-rota:'+k,JSON.stringify({yol,zaman:Date.now()}))}catch(e){}};
const ikon2=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// kalan süre yarım dakikada bir yenilenir
setInterval(()=>{if(!tId)return;const o=S.siparis.find(x=>x.id===tId),e=$('tKalan');if(o&&e)e.textContent=kalan(o)},15000);
const kalan=o=>{const dk=Math.round((enGec(o)-Date.now())/6e4);if(dk<0)return'Gecikti';return dk>=1440?Math.floor(dk/1440)+' gün':String(Math.floor(dk/60)).padStart(2,'0')+':'+String(dk%60).padStart(2,'0')};
function takipKur(){const e=document.createElement('div');e.id='takip';
  e.innerHTML=`<div class="tust"><button class="yuv" id="tKapat" aria-label="Geri">${GERI_OK}</button><b id="tBaslik"></b><button class="yuv" id="tYenile" aria-label="Konumu yenile">${ikon2('M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5')}</button></div><div class="tm" id="tMap"></div><div class="tb"><div id="tBilgi"></div><span class="mut" id="tDurum"></span></div>`;
  document.body.append(e);$('tKapat').onclick=takipKapat;$('tYenile').onclick=()=>{if(!tId)return;$('tDurum').textContent='Konum alınıyor…';clearTimeout(tSayac);takipYenile(tId,true)}}
function takipKapat(){tId=0;clearTimeout(tSayac);$('takip').style.display='none'}
function takipTemizle(){tImler.forEach(m=>m.setMap(null));tImler=[];tKurye?.setMap(null);tKurye=null;tCizgi?.setMap(null);tCizgi=null;tCizilen=''}
async function takipAc(id){if(!$('takip'))takipKur();clearTimeout(tSayac);tId=id;$('takip').style.display='flex';$('tBaslik').textContent='Gönderi No. '+id;$('tDurum').textContent='Harita açılıyor…';
  try{await gYukle()}catch(e){takipKapat();return toast('Harita açılamadı')}
  if(tId!==id)return;
  tHar??=new google.maps.Map($('tMap'),{center:{lat:41.03,lng:28.98},zoom:11,...gSecenek});takipTemizle();takipYenile(id,true)}
// kurye, bakıldığını görünce konumunu hemen yollar: eski konum geldiyse bir kez daha bakılır
async function takipYenile(id,tekrar){if(tId!==id)return;let eski=false;
  try{eski=await takipCiz(id)}catch(e){$('tDurum').textContent=cevir(e)}
  if(tId===id&&tekrar&&eski){clearTimeout(tSayac);tSayac=setTimeout(()=>takipYenile(id,false),12000)}}
async function takipCiz(id){const o=S.siparis.find(x=>x.id===id);takipBilgi(o);
  if(!o||!['kabul','alindi'].includes(o.durum)){takipTemizle();$('tDurum').textContent=o?.durum==='teslim'?'Paketin teslim edildi.':'Bu gönderi şu an yolda değil.';return}
  const{data,error}=await sb.rpc('kurye_konumu',{p_id:id});if(tId!==id)return;
  if(error){$('tDurum').textContent=cevir(error);return}
  if(!data){$('tDurum').textContent='Kuryenin konumu henüz yok. Kuryenin uygulaması açık olunca görünür.';return true}
  const yer={lat:+data.lat,lng:+data.lon},hedefYazi=o.durum==='kabul'?'Kurye paketi almaya gidiyor.':'Paketin yolda.';
  $('tDurum').textContent=hedefYazi+(data.yas<60?' Konum güncel.':' Son konum '+Math.round(data.yas/60)+' dk önce.');
  if(tKurye)tKurye.setPosition(yer);
  else{tKurye=new google.maps.Marker({map:tHar,position:yer,title:'Kurye',label:{text:'K',color:'#12372A',fontWeight:'800'},zIndex:10});tHar.setCenter(yer);tHar.setZoom(14)}
  const l=duraklar(o),hedef=o.durum==='kabul'?l.slice(0,1):l.slice(1).filter(d=>!d.bitis),anahtar=id+':'+o.durum+':'+hedef.map(d=>d.id);
  const eski=data.yas>15;
  if(anahtar===tCizilen||!hedef.length)return eski;tCizilen=anahtar;
  const noktalar=[];for(const d of hedef){let y=null;try{y=await konumBul({...d,mahalle:d.lat?'':'-',adres:d.adres})}catch(e){}y??=S.ilce.find(x=>x.ad===d.ilce);if(y)noktalar.push({lat:+y.lat,lon:+y.lon})}
  if(tId!==id||!noktalar.length)return eski;
  tImler.forEach(m=>m.setMap(null));tImler=noktalar.map((n,i)=>new google.maps.Marker({map:tHar,position:{lat:n.lat,lng:n.lon},label:{text:String(i+1),color:'#fff'}}));
  let yol=rotaOku(anahtar);
  if(!yol){yol=[];try{const r=await yolRota([{lat:yer.lat,lon:yer.lng},...noktalar],['path']);yol=(r?.path||[]).map(n=>({lat:n.lat,lng:n.lng}))}catch(e){}
    if(yol.length)rotaYaz(anahtar,yol)}
  if(tId!==id)return;
  tCizgi?.setMap(null);tCizgi=new google.maps.Polyline({map:tHar,path:yol,strokeColor:'#5C9E1F',strokeWeight:4});
  const s=new google.maps.LatLngBounds();[yer,...noktalar.map(n=>({lat:n.lat,lng:n.lon})),...yol].forEach(n=>s.extend(n));tHar.fitBounds(s,60);return eski}

// söz verilen en geç teslim anı (kurye uygulamasındaki kuralın aynısı)
function enGec(o){const t=new Date(o.planli||o.olusturma),gun=x=>new Date(x).toLocaleDateString('en-CA',{timeZone:'Europe/Istanbul'});
  if(o.tur==='aynigun'){const s=+t.toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Europe/Istanbul'});return new Date(gun(+t+(s>=13&&!o.planli?864e5:0))+'T18:00:00+03:00')}
  return new Date(Math.max(Date.parse(o.kabul_zamani||o.olusturma),o.planli?Date.parse(o.planli):0)+(o.tur==='oncelikli'?1:3)*36e5)}
function takipBilgi(o){const e=$('tBilgi');if(!e)return;if(!o||!['kabul','alindi'].includes(o.durum)){e.innerHTML='';return}
  const son=enGec(o),l=duraklar(o),hedef=l.slice(1).find(d=>!d.bitis)||l.at(-1),tel=S.tel?.[o.id];
  const asama=o.durum==='kabul'?2:3,saat=son.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'}),bas=String(o.kurye_ad||'K').split(' ').map(x=>x[0]).join('').slice(0,2);
  e.innerHTML=`<div class="row"><div><h2>${o.durum==='kabul'?'Kuryen geliyor':'Kuryen yolda'}</h2><span class="mut">En geç teslime kalan süre (${saat})</span></div><span class="sayac-k" id="tKalan">${kalan(o)}</span></div>
  <div class="asama">${['Alındı','Kuryede','Yolda','Teslim'].map((a,i)=>`<span class="${i<=asama-1?'on':''}">${a}</span>`).join('')}</div>
  <div class="tsatir kurye"><i>${esc(bas)}</i><div><b>${esc(o.kurye_ad||'Kurye')}</b><span class="mut">${o.arac==='araba'?'Araba':'Motor'}</span></div>${tel?`<a class="btn yesil" href="tel:${esc(tel)}">Ara</a>`:''}</div>${hedef?`<div class="tsatir"><div><span class="mut">Teslimat adresi</span><b>${esc(tamAdres(hedef))}</b></div></div>`:''}`}
