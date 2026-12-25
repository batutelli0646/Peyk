// Fiyatlandırma: saat dilimine ve ilçeye göre yüzde farkı (eksi yazılırsa indirim)
const yuzdeYaz=n=>(n>0?'+':'')+'%'+n;
function fiyatKurallari(){const s=S.ayar.saat_zam||[],il=Object.entries(S.ayar.ilce_zam||{}).sort((a,b)=>a[0].localeCompare(b[0],'tr'));
  return bolum('saat','Saate göre fiyat',`${s.map((d,i)=>`<div class="card">${row(esc(d.bas+' – '+d.bit),yuzdeYaz(d.yuzde))}${btn('saatsil','Kaldır',0,i)}</div>`).join('')}<div class="card"><div class="two">${field('sz.bas','Başlangıç','','type="time"')}${field('sz.bit','Bitiş','','type="time"')}</div>${field('sz.yuzde','Fark % (indirim için eksi)','','inputmode="text"')}${btn('saatekle','Saat dilimini ekle')}</div>`,s.length+' dilim')+
  bolum('ilce','İlçeye göre fiyat',`${il.length?`<div class="card">${il.map(([ad,y])=>`<div class="row"><span>${esc(ad)} · ${yuzdeYaz(y)}</span><button class="ikon" data-a="ilcesil" data-id="${esc(ad)}" aria-label="${esc(ad)} farkını kaldır">×</button></div>`).join('')}</div>`:''}<div class="card">${pick('iz.ilce','İlçe')}${field('iz.yuzde','Fark % (indirim için eksi)','','inputmode="text"')}${btn('ilcekaydet','İlçe farkını kaydet')}<span class="mut">Adreslerden farkı en yüksek ilçe uygulanır. Yalnız yeni gönderileri etkiler.</span></div>`,il.length+' ilçe')}
async function fiyatIslem(a,id){
  const s=S.ayar.saat_zam||[];
  if(a==='saatekle'){const f=S.draft.sz||{},y=tamSayi(f.yuzde);if(!f.bas||!f.bit)return toast('Başlangıç ve bitiş saatini seç');if(y===null)return toast(SAYI_HATA);const r=await cagir('saat_fiyat_kaydet',{p:{dilimler:[...s,{bas:f.bas,bit:f.bit,yuzde:y}]}},'Saat dilimi eklendi');if(!r.error)delete S.draft.sz}
  if(a==='saatsil')await cagir('saat_fiyat_kaydet',{p:{dilimler:s.filter((d,i)=>i!==+id)}},'Kaldırıldı');
  if(a==='ilcekaydet'){const f=S.draft.iz||{},y=tamSayi(f.yuzde);if(!f.ilce)return toast('İlçe seç');if(y===null)return toast(SAYI_HATA);const r=await cagir('ilce_fiyat_kaydet',{p_ilce:f.ilce,p_yuzde:y},'Kaydedildi');if(!r.error)delete S.draft.iz}
  if(a==='ilcesil')await cagir('ilce_fiyat_kaydet',{p_ilce:id,p_yuzde:0},'Kaldırıldı')}

// örnek fiyat: yazılan değerlerle 10 km'lik gönderi (kaydetmeden)
let ornekIz='',ornek=null;
const ornekHtml=()=>`<b>Örnek fiyat · 10 km, aynı yaka</b>${ornek?`<div class="row"><span>Motor ${tl(ornek.motor)}</span><span>Acil ${tl(ornek.acil)}</span></div><div class="row"><span>Aynı gün ${tl(ornek.aynigun)}</span><span>Araba ${tl(ornek.araba)}</span></div>`:'<span class="mut">Hesaplanıyor…</span>'}`;
async function ornekBak(){if(!$('ornek'))return;const p={},kg={};
  for(const[hedef,kaynak]of[[p,S.draft.a],[kg,S.draft.g]])for(const[k,v]of Object.entries(kaynak||{}))if(String(v).trim()!==''&&tamSayi(v)>=0)hedef[k]=tamSayi(v);
  if(Object.keys(kg).length)p.kg=kg;const iz=JSON.stringify([p,S.ayar]);if(iz===ornekIz)return;ornekIz=iz;
  const r=await sb.rpc('ornek_fiyat',{p});if(iz!==ornekIz)return;if(r.error){ornekIz='';return}ornek=r.data;const e=$('ornek');if(e)e.innerHTML=ornekHtml()}
