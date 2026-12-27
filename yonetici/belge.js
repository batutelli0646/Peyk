// Kurye belgelerini yönetici görür; dosya yalnız dokununca indirilir.
const BELGE_AD={kimlik:'T.C. kimlik',sicil:'Adli sicil kaydı',vergi:'Vergi levhası',ehliyet:'Sürücü belgesi',ruhsat:'Araç ruhsatı'};
const belgeler=k=>(S.belge||[]).filter(b=>b.kurye===k.id);
const belgeTamam=k=>belgeler(k).length>=5;
const bugunGun=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Istanbul'});
// kalan gün: eksi ise süresi dolmuş, tarih girilmediyse null
const ehliyetKalan=k=>k.ehliyet_bitis?Math.round((Date.parse(k.ehliyet_bitis)-Date.parse(bugunGun()))/864e5):null;
const ehliyetBitti=k=>ehliyetKalan(k)<0&&ehliyetKalan(k)!==null;
const ehliyetDurum=k=>{const g=ehliyetKalan(k);return g===null?'Tarih girilmedi':g<0?'Süresi doldu: yeni iş alamaz':g<=30?g+' gün kaldı':'Geçerli'};
const ehliyetKutu=k=>`<div class="ehliyet">${field('eb.'+k.id,'Sürücü belgesi son geçerlilik tarihi',k.ehliyet_bitis||'','type="date"')}<span class="${ehliyetBitti(k)?'err':'mut'}">${ehliyetDurum(k)}</span>${btn('ehliyetkaydet','Tarihi kaydet',0,k.id)}</div>`;
const belgeSatirlari=k=>`${ehliyetKutu(k)}<span class="mut">Belgeler: ${belgeler(k).length} / 5</span>${Object.entries(BELGE_AD).filter(([t])=>belgeler(k).some(b=>b.tur===t)).map(([t,ad])=>`<div class="two">${btn('belge','Gör: '+ad,0,k.id+':'+t)}${btn('belgered',S.draft.bred===k.id+':'+t?'Emin misin?':'Reddet',0,k.id+':'+t)}</div>`).join('')}`;
// telefonda destek yazışmasının üstü: arama ve kişinin son gönderisi
function destekKisi(id){const p=S.profil.find(x=>x.id===id),o=S.siparis.filter(x=>x.musteri===id||x.kurye===id).slice(-1)[0];
  return`<div class="card"><div class="two">${telBag(p?.tel,'Ara','btn p')}${o?btn('alt','Son gönderi #'+o.id,0,'is:'+o.id):'<button class="btn" disabled>Gönderi yok</button>'}</div>${o?`<span class="mut">${DURUM[o.durum]} · ${duraklar(o).map(d=>esc(d.ilce)).join(' → ')} · ${tl(o.ucret)}</span>`:''}</div>`}
async function belgeAc(id){const[kurye,tur]=id.split(':'),{data,error}=await sb.rpc('belge_getir',{p_kurye:kurye,p_tur:tur});if(error||!data)return toast('Belge açılamadı');
  const e=document.createElement('div');e.id='foto';
  if(data.startsWith('data:application/pdf')){const a=document.createElement('a');a.className='btn p';a.textContent='PDF belgeyi indir';a.download=tur+'.pdf';
    a.href=URL.createObjectURL(await(await fetch(data)).blob());e.append(a)}
  else{const i=new Image();i.src=data;i.alt=BELGE_AD[tur];e.append(i)}
  const k=document.createElement('button');k.className='btn';k.textContent='Kapat';k.onclick=ev=>{ev.stopPropagation();e.remove()};e.append(k);document.body.append(e)}
