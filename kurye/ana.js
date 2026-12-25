// Kurye ana sayfası: dört büyük iş kartı, altında küçük kısayollar
const KKART=[['bekleyen','Bekleyen işler','Yakınındaki işleri gör','isler'],['aktif','Üzerimdeki işler','Aldığın işler','standart'],['rotam','Rota','Durakların sırası','rota'],['kazanc','Bugünkü kazanç','Hafta ve geçmiş','kazanc']];
const KKISA=[['profil','user','Profil'],['cuzdan','wallet','Cüzdan'],['destek','chat','Destek'],['ayarlar','ayar','Ayarlar']];
function kuryeAna(){const bugun=new Date().toLocaleDateString('sv',{timeZone:'Europe/Istanbul'}),
  biten=S.siparis.filter(o=>o.kurye===S.me.id&&o.durum==='teslim'&&o.teslim_zamani&&new Date(o.teslim_zamani).toLocaleDateString('sv',{timeZone:'Europe/Istanbul'})===bugun),
  alt={bekleyen:S.me.musait?(S.havuz||[]).length+' açık iş':'Çevrimdışısın',aktif:aktifler().length+' aktif iş',rotam:rotaSirasi().length+' durak',kazanc:tl(biten.reduce((t,o)=>t+o.ucret-o.komisyon,0))};
  return `<header><div style="display:flex;gap:8px;align-items:center">${logo('#12372A','#9ACD32',30)}<h1>Merhaba ${esc(String(S.me.ad||'').split(' ')[0])}</h1></div></header><main><div class="anakartlar kurye">${KKART.map(([k,ad,a,ik])=>`<button class="anakart" data-a="anagit" data-id="${k}"><span class="yazi"><b>${ad}</b><small>${a}</small><strong>${alt[k]}</strong></span><i><img src="../ikonlar/${ik}.svg" alt=""></i></button>`).join('')}</div>
  <div class="kisalar">${KKISA.map(([k,i,t])=>`<button ${k==='profil'?'data-tab="profil"':`data-a="alt" data-id="${k}"`}>${ikon(i)}<b>${t}</b>${k==='cuzdan'?`<small>${bakiyeYaz(bakiye(S.me.id))}</small>`:''}</button>`).join('')}</div></main>`}
