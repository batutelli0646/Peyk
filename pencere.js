// Ortak seçim penceresi: alttan açılır. Seçilen değeri, vazgeçilirse null döndürür.
function secimPenceresi(baslik,aciklama,secenekler){return new Promise(bitti=>{
  document.getElementById('pencere')?.remove();
  const e=document.createElement('div');e.id='pencere';e.setAttribute('role','dialog');e.setAttribute('aria-modal','true');e.setAttribute('aria-label',baslik);
  e.innerHTML=`<div class="pk-kutu"><b>${esc(baslik)}</b>${aciklama?`<p>${esc(aciklama)}</p>`:''}${secenekler.map((s,i)=>`<button data-s="${i}">${esc(s)}</button>`).join('')}<button data-s="-1" class="vazgec">Vazgeç</button></div>`;
  e.onclick=ev=>{ev.stopPropagation();const b=ev.target.closest('[data-s]');if(!b&&ev.target!==e)return;const i=b?+b.dataset.s:-1;e.remove();bitti(i<0?null:secenekler[i])};
  document.body.appendChild(e)})}
const IPTAL_MUSTERI=['Vazgeçtim','Adres ya da bilgi yanlış','Kurye geç kaldı','Fiyat yüksek geldi','Başka yolla gönderdim','Diğer'];
const IPTAL_YONETICI=['Müşteri vazgeçti','Kurye bulunamadı','Adres ya da bilgi yanlış','Alıcıya ulaşılamadı','Deneme ya da mükerrer kayıt','Diğer'];
// neden seçilirse iş iptal edilir ve neden kaydedilir
async function iptalSor(id,nedenler){const neden=await secimPenceresi('İptal nedeni ne?','Seçtiğin an iş iptal edilir.',nedenler);if(!neden)return;
  const r=await cagir('iptal_et',{p_id:+id},'İptal edildi');if(r.error)return;
  await sb.rpc('iptal_nedeni_yaz',{p_id:+id,p_neden:neden});await yukle(true);draw(true)}
