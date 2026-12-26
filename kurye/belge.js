// Kurye belgeleri: yükleme ve onay bekleme ekranı. Fotoğraf küçültülür; PDF olduğu gibi (en fazla 1,5 MB) gider.
const BELGELER=[['kimlik','T.C. kimlik'],['sicil','Adli sicil kaydı'],['vergi','Vergi levhası'],['ehliyet','Sürücü belgesi'],['ruhsat','Araç ruhsatı']];
const belgem=t=>(S.belge||[]).find(b=>b.kurye===S.me.id&&b.tur===t);
function belgeListe(){return BELGELER.map(([t,ad])=>{const b=belgem(t),durum=!b?'Yüklenmedi':S.me.onay?'Onaylı':'Onay bekliyor';
  return`<div class="card belge"><div class="row"><i>${simgeK('foto')}</i><b>${ad}</b><span class="chip ${!b?'kirmizi':S.me.onay?'ac':'w'}">${durum}</span></div>${b&&S.me.onay?'':btn('belgesec',b?'Değiştir':'Yükle (fotoğraf ya da PDF)',!b,t)}</div>`}).join('')}
function onayBekle(){const n=BELGELER.filter(([t])=>belgem(t)).length,tam=n===BELGELER.length;
  const asama=(ad,alt,d)=>`<li class="${d}"><i></i><span><b>${ad}</b>${alt?`<small>${alt}</small>`:''}</span></li>`;
  return`${logo('#12372A','#9ACD32',34)}<h1>${tam?'Onay <br>bekleniyor.':'Belgelerini <br>yükle.'}</h1><p class="alt-yazi">${tam?'':n+' / 5 belge yüklendi. '}Yönetici onaylamadan hesabın açılmaz; onaylanınca bu ekran kendiliğinden kapanır.</p>${tam?`<ul class="hat card">${asama('Başvuru alındı','','gecti')}${asama('Belgeler yüklendi','5 / 5','gecti')}${asama('Yönetici onayı','İnceleniyor','simdi')}${asama('İş almaya başla','','')}</ul>`:`<div class="ilerleme"><i style="width:${n*20}%"></i></div>`}${belgeListe()}`}
let belgeGirdi;
function belgeSec(tur){belgeGirdi?.remove();const g=belgeGirdi=document.createElement('input');g.type='file';g.accept='image/*,application/pdf';g.hidden=true;g.id='belgeGirdi';
  const gonder=async veri=>{g.remove();toast('Yükleniyor…');await cagir('belge_yukle',{p_tur:tur,p_dosya:veri},'Belge yüklendi')};
  g.onchange=()=>{const d=g.files[0];if(!d)return;
    if(d.type==='application/pdf'){if(d.size>1500000)return toast('PDF en fazla 1,5 MB olmalı');const r=new FileReader();r.onload=()=>gonder(r.result);r.readAsDataURL(d);return}
    const im=new Image(),u=URL.createObjectURL(d);
    im.onload=()=>{const o=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*o);c.height=Math.round(im.height*o);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);gonder(c.toDataURL('image/jpeg',.75))};
    im.onerror=()=>toast('Dosya okunamadı');im.src=u};
  document.body.append(g);g.click()}
