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
