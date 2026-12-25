// Üst şerit ve duyurular (müşteri ve kurye uygulaması)
let duyuruZaman=0;
async function duyuruOku(zorla){if(APP.ad==='yonetici'||!S.oturum||(!zorla&&Date.now()-duyuruZaman<30000))return;duyuruZaman=Date.now();
  const[p,d]=await Promise.all([sb.from('pano').select('*').eq('uygulama',APP.ad),sb.from('duyuru').select('*').gte('gonderildi',new Date(Date.now()-7*864e5).toISOString()).order('gonderildi',{ascending:false}).limit(3)]);
  if(!p.error)S.pano=p.data[0];if(!d.error)S.duyurular=d.data}
const seritHtml=p=>`<div class="serit" style="font-size:${+p.boyut}px;color:${esc(p.yazi)};background:${esc(p.zemin)}">${esc(p.metin)}</div>`;
function duyuruEkle(h){if(APP.ad==='yonetici')return h;
  if(S.tab==='ana'&&!S.alt&&S.duyurular?.length){const i=h.indexOf('<main');if(i>=0){const j=h.indexOf('>',i)+1;h=h.slice(0,j)+`<div class="card duyurular"><b>Duyurular</b>${S.duyurular.map(d=>`<div><b>${esc(d.baslik)}</b><br><span class="mut">${esc(d.metin)} · ${zaman(d.gonderildi)}</span></div>`).join('')}</div>`+h.slice(j)}}
  return (S.pano?.acik?seritHtml(S.pano):'')+h}
