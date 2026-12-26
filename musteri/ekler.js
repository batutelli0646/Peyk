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
  $('hListe').addEventListener('click',()=>{$('hAra').value=''})};
const ortakHaritaAc=haritaAc;
haritaAc=function(...a){if($('hAra'))$('hAra').value='';return ortakHaritaAc(...a)};

