// Üst şerit ve bildirim kutusu (müşteri ve kurye uygulaması)
let duyuruZaman=0;
async function duyuruOku(zorla){if(APP.ad==='yonetici'||!S.oturum||(!zorla&&Date.now()-duyuruZaman<30000))return;duyuruZaman=Date.now();
  const[p,b]=await Promise.all([sb.from('pano').select('*').eq('uygulama',APP.ad),sb.from('bildirim').select('id,baslik,metin,olusturma').eq('kullanici',S.oturum.user.id).order('id',{ascending:false}).limit(30)]);
  if(!p.error)S.pano=p.data[0];if(!b.error)S.bildirimler=b.data}
const seritHtml=p=>`<div class="serit" style="font-size:${+p.boyut}px;color:${esc(p.yazi)};background:${esc(p.zemin)}">${esc(p.metin)}</div>`;
// Bildirim kutusu: telefona giden her bildirim (duyuru, iş durumu, indirim) burada da durur
const okunanAd=()=>'peyk-okunan-'+APP.ad;
function okunan(){try{return +localStorage.getItem(okunanAd())||0}catch{return S.okunan||0}}
function okunduYap(){const son=S.bildirimler?.[0]?.id;if(!son)return;S.okunan=son;try{localStorage.setItem(okunanAd(),son)}catch{}}
const ZIL='M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4';
function zil(){const n=(S.bildirimler||[]).filter(b=>b.id>okunan()).length;
  return `<button class="zil" data-a="alt" data-id="bildirimler" aria-label="Bildirimler${n?' ('+n+' yeni)':''}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ZIL}"/></svg>${n?`<i>${n>9?'9+':n}</i>`:''}</button>`}
function bildirimEkran(){const eski=okunan(),l=S.bildirimler||[];
  return `${geri('Bildirimler')}<main>${l.map(b=>`<div class="card bil${b.id>eski?' yeni':''}">${b.baslik&&b.baslik!=='Peyk'?`<b>${esc(b.baslik)}</b>`:''}<span>${esc(b.metin)}</span><span class="mut">${zaman(b.olusturma)}</span></div>`).join('')||bos('Henüz bildirim yok.')}</main>`}
function duyuruEkle(h){if(APP.ad==='yonetici')return h;
  if(S.alt==='bildirimler'){h=bildirimEkran();setTimeout(()=>{if(S.alt==='bildirimler')okunduYap()},1500)}
  else if(S.tab==='ana'&&!S.alt)h=h.replace('</header>',zil()+'</header>');
  return (S.pano?.acik?seritHtml(S.pano):'')+h}
// zile dokununca liste tazelenir
document.addEventListener('click',e=>{if(e.target.closest('[data-id=bildirimler]'))duyuruOku(true).then(()=>draw(true))});
