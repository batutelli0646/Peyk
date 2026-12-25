// Kurye belgelerini yönetici görür; dosya yalnız dokununca indirilir.
const BELGE_AD={kimlik:'T.C. kimlik',sicil:'Adli sicil kaydı',vergi:'Vergi levhası',ehliyet:'Sürücü belgesi',ruhsat:'Araç ruhsatı'};
const belgeler=k=>(S.belge||[]).filter(b=>b.kurye===k.id);
const belgeTamam=k=>belgeler(k).length>=5;
const belgeSatirlari=k=>`<span class="mut">Belgeler: ${belgeler(k).length} / 5</span>${Object.entries(BELGE_AD).filter(([t])=>belgeler(k).some(b=>b.tur===t)).map(([t,ad])=>`<div class="two">${btn('belge','Gör: '+ad,0,k.id+':'+t)}${btn('belgered',S.draft.bred===k.id+':'+t?'Emin misin?':'Reddet',0,k.id+':'+t)}</div>`).join('')}`;
async function belgeAc(id){const[kurye,tur]=id.split(':'),{data,error}=await sb.rpc('belge_getir',{p_kurye:kurye,p_tur:tur});if(error||!data)return toast('Belge açılamadı');
  const e=document.createElement('div');e.id='foto';
  if(data.startsWith('data:application/pdf')){const a=document.createElement('a');a.className='btn p';a.textContent='PDF belgeyi indir';a.download=tur+'.pdf';
    a.href=URL.createObjectURL(await(await fetch(data)).blob());e.append(a)}
  else{const i=new Image();i.src=data;i.alt=BELGE_AD[tur];e.append(i)}
  const k=document.createElement('button');k.className='btn';k.textContent='Kapat';k.onclick=ev=>{ev.stopPropagation();e.remove()};e.append(k);document.body.append(e)}
