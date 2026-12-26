// Telefon açılış ekranı: arama, bekleyen işler ve sıralanabilir menü kutuları (alt şerit yok).
const menuyeDon=h=>h.replace('<header>','<header class="alt-bas"><button class="ikon" data-tab="ozet" aria-label="Menüye dön">←</button>');
const MENU_ANAHTAR='peyk-menu';
function menuSirasi(){try{const l=JSON.parse(localStorage.getItem(MENU_ANAHTAR));return Array.isArray(l)?l:[]}catch{return[]}}
function menuKaydet(l){try{localStorage.setItem(MENU_ANAHTAR,JSON.stringify(l))}catch{}}

function menuKutulari(){const l=S.siparis,bek=l.filter(o=>o.durum==='bekliyor').length,yol=l.filter(suren).length,son={};for(const m of S.mesaj)son[m.kullanici]=m;
  const yanit=Object.values(son).filter(m=>!m.destekten).length,bugun=donemOzeti(l,g=>g===gunu(Date.now()));
  // [anahtar, başlık, rakam, ikon, sekme mi]
  const kutular=[['atama','İşler',bek+' bekliyor · '+yol+' yolda','koli',1],['harita','Harita','','harita',1],['kurye','Kuryeler',kuryeHepsi().filter(x=>x.onay).length,'kask',1],
    ['para','Para',bakiyeYaz(bugun.komisyon),'para',1],['destek','Destek',yanit+' yanıtsız','destek',1],['duyuru','Duyurular','','duyuru',1],['ayar','Fiyat ayarları','','fiyat',1],
    ['rakam','Rapor',bugun.teslim+' teslim','rapor',1],['karne','Kurye karnesi','','karne',0],['musteriler','Müşteriler',S.profil.filter(p=>p.rol==='musteri'&&!p.silindi).length,'musteri',0],['gecmis','Canlı akış','','rota',0]];
  const kayit=menuSirasi(),yer=k=>{const i=kayit.indexOf(k);return i<0?99:i};
  return kutular.sort((a,b)=>yer(a[0])-yer(b[0])).map(([k,ad,deger,ik,sekme],i)=>`<button class="karo${k==='atama'?' buyuk':''}" style="order:${i}" data-k="${k}" ${sekme?`data-tab="${k}"`:`data-a="alt" data-id="${k}"`}><b>${ad}</b>${deger!==''?`<strong>${deger}</strong>`:''}<img src="../ikonlar/${ik}.svg" alt="" draggable="false"></button>`).join('')}

function anaEkran(){const y=yapilacaklar(),n=(y.match(/class="yap /g)||[]).length,acil=y.includes('class="yap k'),ara=String(val('ara')).trim();
  return `<header><div><h1>Yönetim</h1></div>${logo(APP.logo[0],APP.logo[1],28)}</header><main><div class="ince-ara">${field('ara','İş no, isim ya da telefon','','type="search" placeholder="Ara: iş no, isim ya da telefon" aria-label="Ara"')}</div><div id="asonuc">${aramaSonuc()}</div><div class="evici" ${ara?'hidden':''}>
  ${n?`<button class="bek-satir${acil?' acil':''}" data-a="bekac" aria-expanded="${!!S.draft.bek}"><b>${n} iş seni bekliyor</b><i>${S.draft.bek?'▴':'▾'}</i></button>${S.draft.bek?y:''}`:'<span class="mut">Bekleyen bir işin yok.</span>'}
  ${sonIslem()}${bildirimKutu()}<div class="bento">${menuKutulari()}</div><span class="mut menu-ipucu">Yerini değiştirmek için kutuya basılı tut, sonra sürükle.</span>
  <button class="karo genis" data-a="alt" data-id="yeni"><b>Yeni iş (telefonla gelen)</b></button>${btn('alt','Gizlilik ve veri güvenliği notu',0,'gizlilik')}${btn('cikis','Çıkış yap')}</div></main>`}
const menuIslemOnce=APP.islem;
APP.islem=async(a,id)=>{if(a==='bekac'){S.draft.bek=!S.draft.bek;return}return menuIslemOnce(a,id)};

// Basılı tutup sürükleme. Kutular DOM'da yer değiştirmez, yalnız "order" değişir: parmağın altındaki öğe kaybolmaz.
let tutulan=null,tutSure=null,tutBas=null,tutHedef=null,surukleBitti=0;
const karolar=()=>[...document.querySelectorAll('.bento .karo')].sort((a,b)=>a.style.order-b.style.order);
// ortak.js sonradan yüklenir: çizim, sayfa hazır olunca sarılır
document.addEventListener('DOMContentLoaded',()=>{const cizOnce=draw;draw=z=>{if(tutulan&&tutulan.isConnected)return;cizOnce(z)}});
function surukleBirak(){clearTimeout(tutSure);tutBas=null;if(!tutulan)return;
  tutulan.classList.remove('tutuldu');menuKaydet(karolar().map(k=>k.dataset.k));tutulan=null;surukleBitti=Date.now();draw(true)}
document.addEventListener('pointerdown',e=>{const k=e.target.closest('.bento .karo');if(!k||PC.matches||!e.isPrimary)return;
  surukleBitti=0;tutBas={x:e.clientX,y:e.clientY};clearTimeout(tutSure);tutSure=setTimeout(()=>{tutulan=k;tutHedef=null;k.classList.add('tutuldu');navigator.vibrate?.(30)},450)});
document.addEventListener('pointermove',e=>{if(!tutulan){if(tutBas&&Math.hypot(e.clientX-tutBas.x,e.clientY-tutBas.y)>10){clearTimeout(tutSure);tutBas=null}return}
  if(e.clientY>innerHeight-70)scrollBy(0,12);else if(e.clientY<70)scrollBy(0,-12);
  const h=document.elementFromPoint(e.clientX,e.clientY)?.closest('.bento .karo');
  if(!h||h===tutulan){tutHedef=null;return}if(h===tutHedef)return;tutHedef=h;
  const l=karolar(),eski=l.indexOf(tutulan),yeni=l.indexOf(h);l.splice(eski,1);l.splice(yeni,0,tutulan);l.forEach((k,i)=>k.style.order=i)});
document.addEventListener('pointerup',surukleBirak);
document.addEventListener('pointercancel',surukleBirak);
document.addEventListener('touchmove',e=>{if(tutulan)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(e.target.closest('.bento .karo'))e.preventDefault()});
// sürükleme sonunda parmağı kaldırmak kutuyu açmasın
document.addEventListener('click',e=>{if(Date.now()-surukleBitti<400&&e.target.closest('.bento .karo')){e.stopPropagation();e.preventDefault()}},true);
