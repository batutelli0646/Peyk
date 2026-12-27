// Harita seçme ekranı (tam ekran harita, altta kart). Yalnız müşteri uygulaması.
const ortakHaritaKur=haritaKur;
haritaKur=function(){ortakHaritaKur();
  const e=$('harita'),arama=document.createElement('div');arama.className='harama';
  arama.innerHTML=`<label class="hara">${ikon('ara')}<input id="hAra" enterkeyhint="search" placeholder="Sokak veya yer ara" autocomplete="off"></label>`;
  arama.append($('hListe'));e.querySelector('.hm').append(arama);
  $('hAdres').placeholder='Adres';
  // harita kartın üstünde biter: Google yazısı ve konum düğmesi kartın altında kalmaz
  const alan=e.querySelector('.hm'),kart=e.querySelector('.yaprak');new ResizeObserver(()=>{if(kart.offsetHeight)alan.style.bottom=kart.offsetHeight+12+'px'}).observe(kart);
  // üstteki arama, adres kutusunun aramasını kullanır
  $('hAra').onkeydown=ev=>{if(ev.key!=='Enter')return;ev.preventDefault();const q=ev.target.value.trim();if(!q)return;ev.target.blur();
    $('hAdres').onkeydown({key:'Enter',preventDefault(){},target:{value:q,blur(){}}})};
  $('hListe').addEventListener('click',()=>{$('hAra').value=''});
  kartBoyKur(e,alan,kart)};
const ortakHaritaAc=haritaAc;
haritaAc=function(...a){if($('hAra'))$('hAra').value='';if($('harita'))kartBoy(1);return ortakHaritaAc(...a)};

// alt kart üç boy: küçük (harita geniş), orta, büyük (adresi elle yazmak için). Tutamaçtan çek ya da dokun.
const KART_BOY=['kucuk','','buyuk'];
let kartBoyu=1;
function kartBoy(n){kartBoyu=Math.max(0,Math.min(2,n));const e=$('harita');e.classList.remove('kucuk','buyuk');if(KART_BOY[kartBoyu])e.classList.add(KART_BOY[kartBoyu]);
  e.querySelector('.tut').setAttribute('aria-label',kartBoyu===2?'Haritayı göster':'Kartı büyüt')}
function kartBoyKur(e,alan,kart){const tut=kart.querySelector('.tut');let y=null;
  tut.setAttribute('role','button');tut.tabIndex=0;
  const dokun=()=>kartBoy(kartBoyu===1?2:1);
  for(const el of[tut,$('hBaslik')]){el.onpointerdown=ev=>{y=ev.clientY;el.setPointerCapture(ev.pointerId)};
    el.onpointerup=ev=>{if(y===null)return;const f=ev.clientY-y;y=null;if(f<-30)kartBoy(kartBoyu+1);else if(f>30)kartBoy(kartBoyu-1);else if(el===tut)dokun()};
    el.onpointercancel=()=>y=null}
  tut.onkeydown=ev=>{if(ev.key==='Enter')dokun()};
  kart.addEventListener('focusin',ev=>{if(ev.target.matches('input,textarea'))kartBoy(2)});
  // arama sonuçları gelince liste görünsün diye kart orta boya döner
  new MutationObserver(()=>{if($('hListe').childElementCount&&kartBoyu===2)kartBoy(1)}).observe($('hListe'),{childList:true});
  // haritaya dokununca büyük kart geri çekilir
  $('hMap').addEventListener('pointerdown',()=>{if(kartBoyu===2){document.activeElement?.blur();kartBoy(1)}},true)}
