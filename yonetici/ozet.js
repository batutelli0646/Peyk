// Yönetici özeti: dikkat isteyenler, günlük / haftalık / aylık rakamlar (önceki dönemle)
const gunu=t=>new Date(t).toLocaleDateString('sv',{timeZone:'Europe/Istanbul'});
// uy(gün): o gün (yyyy-aa-gg, İstanbul) döneme giriyor mu
function donemOzeti(liste,uy){
  const t=liste.filter(o=>o.durum==='teslim'&&o.teslim_zamani&&uy(gunu(o.teslim_zamani)));
  return{gelen:liste.filter(o=>uy(gunu(o.olusturma))).length,teslim:t.length,
    iptal:liste.filter(o=>o.durum==='iptal'&&uy(gunu(o.olusturma))).length,
    ciro:t.reduce((x,o)=>x+o.ucret,0),komisyon:t.reduce((x,o)=>x+o.komisyon,0)};
}
// hafta pazartesiden, ay ayın birinden başlar: [bu dönem, önceki dönem]
function donemler(tur){
  const bugun=gunu(Date.now()),G=86400000,d=Date.parse(bugun),ileri=(t,n)=>new Date(t+n*G).toISOString().slice(0,10);
  if(tur==='hafta'){const p=d-(new Date(d).getUTCDay()+6)%7*G;return[['Bu hafta',g=>g>=ileri(p,0)&&g<=bugun],['Geçen hafta',g=>g>=ileri(p,-7)&&g<ileri(p,0)]]}
  if(tur==='ay'){const ay=bugun.slice(0,7),once=ileri(Date.parse(ay+'-01'),-1).slice(0,7);return[['Bu ay',g=>g.startsWith(ay)],['Geçen ay',g=>g.startsWith(once)]]}
  return[['Bugün',g=>g===bugun],['Dün',g=>g===ileri(d,-1)]];
}
function ozetPanel(){
  const l=S.siparis,kur=S.profil.filter(p=>p.rol==='kurye'),tur=S.draft.donem||'gun';
  const [[buAd,buUy],[onAd,onUy]]=donemler(tur),bu=donemOzeti(l,buUy),once=donemOzeti(l,onUy);
  const bekleyen=l.filter(o=>o.durum==='bekliyor');
  // ileri tarihli işin beklemesi randevusuna 1 saat kala başlar
  const geciken=bekleyen.filter(o=>Date.now()-(o.planli?Date.parse(o.planli)-3600000:Date.parse(o.olusturma))>15*60000).length;
  const son={};for(const m of S.mesaj)son[m.kullanici]=m;
  const veresiye=l.filter(o=>o.veresiye&&o.durum==='teslim'&&!o.tahsil_zamani);
  const dikkat=[
    [geciken,'15 dakikadır alınmayan iş','atama'],
    [kur.filter(k=>!k.onay&&!k.silindi&&belgeTamam(k)).length,'onay bekleyen kurye','kurye'],
    [Object.values(son).filter(m=>!m.destekten).length,'yanıt bekleyen mesaj','destek'],
    [S.isletme.filter(i=>i.durum==='bekliyor').length,'onay bekleyen işletme','destek'],
    [S.profil.filter(p=>p.silme_talebi&&!p.veri_silindi&&!p.saklandi&&!p.silinecek).length,'silinen hesap: karar ver','destek']
  ].filter(x=>x[0]);
  const sutun=(a,b,c)=>`<div class="row"><span class="mut" style="flex:1.2">${a}</span><b style="flex:1;text-align:right">${b}</b><span class="mut" style="flex:1;text-align:right">${c}</span></div>`;
  const secim=[['gun','Günlük'],['hafta','Haftalık'],['ay','Aylık']].map(([k,t])=>`<button class="btn ${k===tur?'p':''}" style="flex:1;padding-left:4px;padding-right:4px" data-a="donem" data-id="${k}" aria-pressed="${k===tur}">${t}</button>`).join('');
  return `${dikkat.length?`<div class="card"><b>Dikkat isteyenler</b>${dikkat.map(([n,t,tab])=>`<button class="btn" data-tab="${tab}">${n} ${t}</button>`).join('')}</div>`:''}
<div style="display:flex;gap:8px">${secim}</div>
<div class="card" style="background:#12372A;color:#fff"><span>${buAd}: komisyon</span><span class="big">${tl(bu.komisyon)}</span><span>${bu.teslim} teslim · ciro ${tl(bu.ciro)}</span></div>
<div class="card">${sutun('',buAd,onAd)}${[['Gelen iş','gelen'],['Teslim','teslim'],['İptal','iptal'],['Ciro','ciro'],['Komisyon','komisyon']].map(([t,k])=>{const f=k==='ciro'||k==='komisyon'?tl:x=>x;return sutun(t,f(bu[k]),f(once[k]))}).join('')}</div>
<div class="two"><div class="card"><span class="mut">Bekleyen</span><b class="big">${bekleyen.length}</b></div><div class="card"><span class="mut">Yolda</span><b class="big">${l.filter(o=>['kabul','alindi'].includes(o.durum)).length}</b></div></div>
<div class="card">${row('Müsait kurye',kur.filter(k=>k.onay&&k.musait&&!k.silindi).length+' / '+kur.filter(k=>k.onay&&!k.silindi).length)}${(a=>a>0?row('İşletmelerden alacak',tl(a)):'')(veresiye.reduce((t,o)=>t+o.ucret,0)+S.isletme.reduce((t,i)=>t+cariEk(i.kullanici),0))}</div>`;
}

// Döküm: tüm işler ya da para hareketleri, Excel'de açılan dosya (.csv)
// son 30 günün iptalleri, nedenine göre
function iptalKutu(){const say={};for(const o of S.siparis)if(o.durum==='iptal'&&Date.now()-Date.parse(o.olusturma)<30*864e5){const n=o.iptal_neden||'Belirtilmedi';say[n]=(say[n]||0)+1}
  const l=Object.entries(say).sort((a,b)=>b[1]-a[1]);return`<div class="card"><h3>İptal nedenleri · 30 gün</h3>${l.map(([n,a])=>row(esc(n),a)).join('')||'<span class="mut">İptal yok.</span>'}</div>`}
const dokumKutu=()=>iptalKutu()+`<div class="card"><b>Dosya olarak indir</b><span class="mut">Tüm kayıtlar; Excel’de açılır.</span><button class="btn" data-dokum="is">İş listesi</button><button class="btn" data-dokum="para">Para hareketleri</button></div>`;
const dokumZaman=z=>z?new Date(z).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',',''):'';
const dokumKim=id=>S.profil.find(p=>p.id===id)?.ad||'';
// = + - @ ile başlayan yazı, tabloda formül sayılmasın
const dokumHucre=v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
function dokumSatirlari(tur){
  if(tur==='is')return[['İş no','Tarih','Durum','Hız','Müşteri','Kurye','Alım ilçesi','Teslim ilçesi','Ücret','Komisyon','Ödeme','Teslim zamanı','İptal nedeni'],
    ...S.siparis.map(o=>{const d=duraklar(o);return[o.id,dokumZaman(o.olusturma),DURUM[o.durum]||o.durum,TUR[o.tur]||o.tur,dokumKim(o.musteri),o.kurye_ad||'',d[0]?.ilce||'',d.at(-1)?.ilce||'',o.ucret,o.komisyon,o.veresiye?(o.tahsil_zamani?'İşletme · ödendi':'İşletme · ödenmedi'):'Nakit',dokumZaman(o.teslim_zamani),o.iptal_neden||'']})];
  const l=[...(S.cari||[]).map(h=>[h.zaman,CARI_AD[h.tur]||h.tur,dokumKim(h.musteri),h.tutar,h.aciklama||'']),
    ...(S.yukleme||[]).map(y=>[y.zaman,y.tutar>0?'Kurye bakiye yükleme':'Kuryeye ödeme / düzeltme',dokumKim(y.kurye),y.tutar,'']),
    ...(S.birakma||[]).filter(b=>b.ceza>0).map(b=>[b.zaman,'İş bırakma cezası',dokumKim(b.kurye),b.ceza,'İş #'+b.siparis_id])];
  return[['Tarih','Hareket','Kişi','Tutar','Not'],...l.sort((a,b)=>new Date(a[0])-new Date(b[0])).map(([z,...x])=>[dokumZaman(z),...x])]}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dokum]');if(!b)return;const tur=b.dataset.dokum,r=tur==='kurye'||tur.startsWith('ekstre:')?raporSatirlari(tur):{ad:tur==='is'?'isler':'para',s:dokumSatirlari(tur)},s=r.s;
  if(s.length<2)return toast('İndirilecek kayıt yok');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+s.map(r=>r.map(dokumHucre).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download='peyk-'+r.ad+'-'+gunu(Date.now())+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)});
