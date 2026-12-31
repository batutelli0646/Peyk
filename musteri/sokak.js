// Sokak / cadde listesi (OpenStreetMap, ODbL): tüm İstanbul uygulamayla birlikte iner ve telefonda saklanır (sw.js);
// ilçe ve mahalle seçilince yazdıkça süzülür, listede yoksa elle yazılır
let SOKAK={},sokakHazir=null;
const sokakSlug=s=>String(s).replace(/İ/g,'i').toLocaleLowerCase('tr').replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ş/g,'s').replace(/ü/g,'u');
const sokakSade=s=>sokakSlug(s).replace(/\b(sokak|sokagi|sok|sk|caddesi|cadde|cad|cd)\b\.?/g,'').replace(/[^a-z0-9]/g,'');
function sokakYukle(){return sokakHazir??=fetch('../sokak/istanbul-1.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{SOKAK=j;document.querySelectorAll('[data-sliste]').forEach(sokakCiz)}).catch(()=>{sokakHazir=null})}
sokakYukle();
function sokakIc(k){const ilce=val(k+'ilce'),mah=val(k+'mahalle'),l=SOKAK[ilce]?.[mah]?.split('|');
  if(!l)return'';const yazi=String(val(k+'adres')),q=sokakSade(yazi);
  if(l.includes(yazi.trim()))return'<small>Listeden seçildi ✓ Devamını yazabilirsin.</small>';
  const acik=S.draft.sokakAc===k;if(!q&&!acik)return`<button data-a="sokakac" data-id="${k}">Sokak listesinden seç (${l.length}) ▾</button>`;
  const bulunan=q?l.filter(x=>sokakSade(x).includes(q)).sort((a,b)=>sokakSade(b).startsWith(q)-sokakSade(a).startsWith(q)):l;
  return bulunan.length?`<div class="sokaklar">${bulunan.slice(0,acik&&!q?400:8).map(x=>`<button data-a="soksec" data-id="${k}" data-s="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:'<small>Listede yok; yazdığın gibi kalır.</small>'}
const sokakCiz=e=>{e.innerHTML=sokakIc(e.dataset.sliste)};
function sokakAlani(k){sokakYukle();return`<div class="sokak-sec" data-sliste="${k}">${sokakIc(k)}</div>`}
document.addEventListener('input',e=>{const k=e.target.dataset?.k;if(!k?.endsWith('.adres'))return;const on=k.slice(0,-5);setTimeout(()=>{const l=document.querySelector(`[data-sliste="${on}"]`);if(l)sokakCiz(l)})});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a=sokakac],[data-a=soksec]');if(!b)return;e.stopImmediatePropagation();const k=b.dataset.id;
  if(b.dataset.a==='sokakac')S.draft.sokakAc=k;
  else{delete S.draft.sokakAc;konumEskidi(k+'adres',b.dataset.s);koy(k+'adres',b.dataset.s);const i=document.querySelector(`[data-k="${k}adres"]`);if(i)i.value=b.dataset.s;APP.degisti?.()}
  const l=document.querySelector(`[data-sliste="${k}"]`);if(l)sokakCiz(l)},true);
