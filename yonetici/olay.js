// İş sırasında olanlar: kurye ulaşamıyor, adreste bekleme, iş bırakma nedeni ve ceza kararı (telefon ve bilgisayar)
const NEDEN={ariza:'Arıza',kaza:'Kaza',diger:'Diğer'};
const olaySaat=t=>new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'});
const ulasamayan=()=>S.siparis.filter(o=>['kabul','alindi'].includes(o.durum)).flatMap(o=>duraklar(o).filter(d=>d.ulasilamadi&&!d.bitis).map(d=>({o,d})));
const kararBekleyen=()=>(S.birakma||[]).filter(b=>b.karar==='bekliyor');
const kuryeAdi=id=>S.profil.find(p=>p.id===id)?.ad||'Kurye';
function olayListesi(){return[...ulasamayan().map(({o,d})=>['k','Kurye '+(d.sira?'alıcıya':'göndericiye')+' ulaşamıyor','#'+o.id+' · '+esc(o.kurye_ad||'')+' · '+olaySaat(d.ulasilamadi),'alt','is:'+o.id,'Gör']),
  ...kararBekleyen().map(b=>['k',NEDEN[b.neden]+' nedeniyle iş bırakma',esc(kuryeAdi(b.kurye))+' · #'+b.siparis_id+' · karar ver','alt','is:'+b.siparis_id,'Karar ver'])]}
const beklemeSuresi=d=>{const dk=Math.max(0,Math.floor((Date.now()-Date.parse(d.varis))/60000));return dk+' dk'};
function olayKart(o){const l=duraklar(o),ad=d=>d.sira?'Teslim adresi':'Alım adresi',satir=[];
  for(const d of l){
    if(d.ulasilamadi&&!d.bitis)satir.push(`<span class="err">${ad(d)}: kurye ${d.sira?'alıcıya':'göndericiye'} ulaşamıyor (${olaySaat(d.ulasilamadi)})</span>`);
    if(d.varis&&!d.bitis)satir.push(row(ad(d)+' · kurye bekliyor',beklemeSuresi(d)));
    else if(d.varis&&d.bitis)satir.push(row(ad(d)+' · adreste kalma',Math.max(0,Math.round((Date.parse(d.bitis)-Date.parse(d.varis))/60000))+' dk'+(d.bekleme?' · +'+tl(d.bekleme):'')))}
  const sira=['kabul','alindi'].includes(o.durum)&&l.find(d=>!d.bitis);
  if(sira&&!sira.elle)satir.push(`<span class="mut">${ad(sira)}: kurye adresten uzakta görünürse ${sira.varis?'teslimi':'“geldim” ve teslimi'} yapamaz. Konum hatası bildirirse buradan izin ver.</span>`+btn('gelsay',S.draft.gelsay===sira.id?'Emin misin?':sira.varis?'Konumsuz tamamlamaya izin ver':'Adrese geldi say',0,sira.id));
  if(o.bekleme)satir.push(row('Bekleme ücreti (ücrete dahil, kuryeye)',tl(o.bekleme)));
  const br=(S.birakma||[]).filter(b=>b.siparis_id===o.id).map(b=>{const c=b.ceza_aday,onay=k=>S.draft.bk===b.id+':'+k;
    return `<div class="card"><b>İş bırakıldı · ${NEDEN[b.neden]||'Diğer'}</b><span class="mut">${esc(kuryeAdi(b.kurye))} · ${zaman(b.zaman)}</span>${b.aciklama?`<span>${esc(b.aciklama)}</span>`:''}${b.neden==='ariza'||b.neden==='kaza'?btn('bfoto','Fotoğrafı gör',0,b.id):''}
    ${b.karar==='bekliyor'?`<div class="two">${btn('bkarar',onay(1)?'Emin misin?':'Onayla, ceza yok',1,b.id+':1')}${btn('bkarar',onay(0)?'Emin misin?':'Reddet, '+tl(c)+' kes',0,b.id+':0')}</div>`:row('Ceza',b.ceza?tl(b.ceza):b.karar==='cezasiz'?'Onaylandı, kesilmedi':'Yok')}</div>`}).join('');
  return (satir.length?`<div class="card"><b>Adreste durum</b>${satir.join('')}</div>`:'')+br}
async function olayYonet(a,id){
  if(a==='bfoto'){const{data,error}=await sb.rpc('birakma_foto',{p_id:+id});if(error||!data)return toast('Fotoğraf açılamadı');
    const e=document.createElement('button');e.id='foto';e.setAttribute('aria-label','Kapat');const i=new Image();i.src=data;i.alt='Kuryenin fotoğrafı';e.append(i,'Kapatmak için dokun');e.onclick=ev=>{ev.stopPropagation();e.remove()};document.body.append(e);return}
  if(a==='gelsay'){if(S.draft.gelsay!==+id){S.draft.gelsay=+id;return}delete S.draft.gelsay;await cagir('yonetici_geldi',{p_durak:+id},'İşaretlendi');return}
  if(S.draft.bk!==id){S.draft.bk=id;return}delete S.draft.bk;const[no,onay]=id.split(':');
  await cagir('birakma_karar',{p_id:+no,p_cezasiz:onay==='1'},onay==='1'?'Onaylandı, ceza kesilmedi':'Ceza kesildi')}
