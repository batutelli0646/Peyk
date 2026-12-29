// İş sırasında olanlar: adrese geldikten sonra bekleme süresi, "Ulaşamıyorum", nedeniyle işi bırakma
const beklemeBas=(o,d)=>Math.max(Date.parse(d.varis),d.sira===0&&o.planli?Date.parse(o.planli):0);
const beklemeHesap=bas=>{const sn=Math.max(0,Math.floor((Date.now()-bas)/1000)),a=S.ayar,bos=a.bekleme_ucretsiz??15,dk=Math.min(a.bekleme_azami??15,Math.max(0,Math.floor(sn/60)-bos));
  return{sn,ek:dk*(a.bekleme_dk??5),kalan:Math.max(0,bos*60-sn)}};
const dkYaz=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const beklemeYazi=(bas,tahsilat)=>{const h=beklemeHesap(bas);
  return`Bekleme <b>${dkYaz(h.sn)}</b> · ${h.ek?'ücret <b>+'+tl(h.ek)+'</b>'+(tahsilat===''?'':' · tamamlayınca tahsil edilecek <b>'+tl(+tahsilat+h.ek)+'</b>'):h.kalan?dkYaz(h.kalan)+' sonra ücret başlar':'ücret başlamak üzere'}`};
const beklemeKutu=(o,d)=>{if(!d.varis||d.bitis)return'';const t=o.veresiye?'':o.ucret,b=beklemeBas(o,d);return`<div class="bekle-sure" data-bekle="${b}" data-tahsil="${t}">${beklemeYazi(b,t)}</div>`};
setInterval(()=>{if(!document.hidden)for(const e of document.querySelectorAll('[data-bekle]'))e.innerHTML=beklemeYazi(+e.dataset.bekle,e.dataset.tahsil)},1000);
// konum kontrolü: adresten uzaktaysa sunucu kabul etmez; kurye desteğe yazabilir
const konumOku=()=>new Promise(ok=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>ok(p.coords),()=>ok(null),{enableHighAccuracy:true,maximumAge:10000,timeout:10000}):ok(null));
async function geldim(id){const k=await konumOku();
  const r=await cagir('vardim_konum',{p_durak:+id,p_lat:k?.latitude??null,p_lon:k?.longitude??null,p_hata:k?.accuracy??0});
  S.draft.uzak=r.error&&UZAK.test(r.error.message)?{id:+id,neden:r.error.message.split(':')[0]}:null;draw(true);return r}
const UZAK=/uzaktasınız|Konum alınamadı/;
// teslim alma ve teslimat da konumla gönderilir
async function bitir(id){const d=S.durak.find(x=>x.id===+id),k=d?.lat&&!d.elle?await konumOku():null;
  const r=await cagir('durak_tamamla',{p_durak:+id,p_ad:String(val('alan'+id)),p_foto:S.draft['foto'+id]||'',p_lat:k?.latitude??null,p_lon:k?.longitude??null,p_hata:k?.accuracy??0},'Kaydedildi');
  if(!r.error){S.draft.uzak=null;delete S.draft['alan'+id];delete S.draft['foto'+id];kanitSakla()}
  else if(UZAK.test(r.error.message)){S.draft.uzak={id:+id,neden:r.error.message.split(':')[0]};draw(true)}}
const uzakKart=d=>S.draft.uzak?.id===d.id&&!d.elle&&!d.bitis?`<div class="card"><span class="err">${esc(S.draft.uzak.neden)}</span><span class="mut">Adresteysen ve konum yanlışsa desteğe yaz.</span>${btn('uzakyaz','Desteğe yaz',0,d.id)}</div>`:'';
const ulasTus=d=>d?uzakKart(d)+`<button class="btn" data-a="ulasamiyorum" data-id="${d.id}">${d.sira?'Alıcıya':'Göndericiye'} ulaşamıyorum</button>`:'';
const birakTus=o=>o.durum==='kabul'?`<button class="btn sil" data-a="birakac" data-id="${o.id}">İşi bırak</button>`:'';

const NEDEN={ariza:'Arıza',kaza:'Kaza',diger:'Diğer'};
function birakEkran(id){const o=S.siparis.find(x=>x.id===id&&x.kurye===S.me.id),geri={geri:'data-a="geri"'};
  if(!o||o.durum!=='kabul')return ust('İşi bırak','',geri)+`<main>${bosDurum('iptal','Bu iş bırakılamaz','Paket alındıktan sonra iş bırakılamaz; sorun varsa destekten yaz.')}</main>`;
  const n=S.draft['bneden'+id],c=S.ayar.birakma_ceza??100,kanitli=n==='ariza'||n==='kaza',foto=S.draft['fotob'+id];
  return ust('İşi bırak','İş #'+id,geri)+`<main class="is"><div class="card"><b>Neden bırakıyorsun?</b><div class="cipler">${Object.entries(NEDEN).map(([k,t])=>`<button class="${n===k?'on':''}" data-a="bneden" data-id="${id}:${k}" aria-pressed="${n===k}">${t}</button>`).join('')}</div>
  ${kanitli?`<span class="mut">Önce kendini güvene al. Fotoğraf ekle ve kısaca yaz. Yönetici onaylarsa ${c?tl(c)+' ceza kesilmez':'kayıt kapanır'}.</span>${field('bnot'+id,'Ne oldu?','','maxlength="300"')}${foto?`<img class="onizleme" src="${foto}" alt="Çekilen fotoğraf">`:''}${btn('cek',foto?'Fotoğrafı yeniden çek':'Fotoğraf çek',0,'b'+id)}`:n?`<span class="${c?'err':'mut'}">${c?'Bakiyenden '+tl(c)+' ceza düşer.':'Ceza kesilmez.'}</span>`:''}</div>
  ${n?`<button class="btn sil" data-a="birak" data-id="${id}">${S.draft.birak===id?'Onaylamak için tekrar dokun':'İşi bırak'}</button>`:''}</main>`}

async function olayIslem(a,id){
  if(a==='vardim')return geldim(id);
  if(a==='uzakyaz'){const o=S.siparis.find(x=>duraklar(x).some(d=>d.id===+id));if(!o)return;S.draft.uzak=null;S.draft.mesaj='Gönderi #'+o.id+': gönderiyi sonlandıramıyorum, konum adresi görmüyor.';S.alt='mesajlar';scrollTo(0,0);return}
  if(a==='birakac'){S.alt='birak:'+id;delete S.draft.birak;scrollTo(0,0)}
  else if(a==='bneden'){const[no,k]=id.split(':');S.draft['bneden'+no]=k;delete S.draft.birak;kanitSakla()}
  else if(a==='birak'){const n=S.draft['bneden'+id],not=String(val('bnot'+id)).trim(),foto=S.draft['fotob'+id]||'';
    if(n!=='diger'&&not.length<5)return toast('Kısaca ne olduğunu yaz');
    if(n!=='diger'&&!foto)return toast('Fotoğraf ekle');
    if(S.draft.birak!==+id){S.draft.birak=+id;return}
    delete S.draft.birak;
    const r=await cagir('birak',{p_id:+id,p_neden:n,p_aciklama:n==='diger'?'':not,p_foto:n==='diger'?'':foto},n==='diger'?'İş bırakıldı':'İş bırakıldı, yönetici bakacak');
    if(!r.error){for(const k of['bneden','bnot','fotob'])delete S.draft[k+id];kanitSakla();S.alt='';draw(true)}}
  else if(a==='ulasamiyorum'){const o=S.siparis.find(x=>duraklar(x).some(d=>d.id===+id)),d=o&&duraklar(o).find(x=>x.id===+id);if(!d)return;
    const r=await cagir('ulasilamadi',{p_durak:+id},'Yöneticiye bildirildi');if(r.error)return;
    S.draft.mesaj='Gönderi #'+o.id+': '+(d.sira?'alıcıya':'göndericiye')+' ulaşamıyorum.';S.alt='mesajlar';scrollTo(0,0)}}
