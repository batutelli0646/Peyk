// Sık görünüm: katlanır bölümler. Açık/kapalı durumu yeniden çizimde korunur; bilgisayarda hepsi açık.
// acil işi yalnız motorlu kurye alabilir: çevrim içi motorlu yoksa bekleyen acil işleri döndürür
const acilKuryesiz=()=>S.profil.some(p=>p.rol==='kurye'&&p.onay&&p.musait&&p.arac==='motor'&&!p.silindi)?[]:S.siparis.filter(o=>o.durum==='bekliyor'&&o.tur==='oncelikli');
function bolum(k,baslik,ic,ozet='',varsayilan=false){const pc=typeof PC!=='undefined'&&PC.matches,a=S.draft.ac?.[k]??varsayilan;
  return `<details class="bolum" data-b="${esc(k)}" ${pc||a?'open':''}><summary><b>${baslik}</b><span class="mut">${ozet}</span></summary><div>${ic}</div></details>`}
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset?.b){(S.draft.ac||={})[d.dataset.b]=d.open}},true);
