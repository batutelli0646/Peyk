// Harita seçme ekranı (tam ekran harita, altta kart) ve gün gün ayrılan, simgeli bildirimler. Yalnız müşteri uygulaması.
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

const BIL_SIMGE={motor:'M5 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 16h7l2.500-7H15M9 12h5M17.500 9l1.500 7',tik:'M5 12.500l4.500 4.500L19 7.500',iptal:'M6 6l12 12M18 6L6 18',zil:ZIL};
const bilTur=b=>{const t=((b.baslik||'')+' '+b.metin).toLocaleLowerCase('tr');
  return /iptal/.test(t)?'iptal':/indirim|bakiye|ücret/.test(t)?'wallet':/teslim edildi/.test(t)?'tik':/destek/.test(t)?'chat':/(işini aldı|yola çıktı|vardı|bıraktı)/.test(t)?'motor':/(no\. \d|paket|gönderi)/.test(t)?'box':'zil'};
const bilSimge=k=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${BIL_SIMGE[k]||I[k]}"/></svg>`;
const gunu=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Europe/Istanbul'});
bildirimEkran=function(){const eski=okunan(),l=S.bildirimler||[],bugun=gunu(Date.now()),dun=gunu(Date.now()-864e5),yeni=l.filter(b=>b.id>eski).length;
  let onceki='';
  const satirlar_=l.map(b=>{const g=gunu(b.olusturma),ad=g===bugun?'Bugün':g===dun?'Dün':'Daha eski',bas=ad!==onceki?`<h3 class="gunbas">${ad}</h3>`:'';onceki=ad;
    const saat=new Date(b.olusturma).toLocaleString('tr-TR',{...(ad==='Daha eski'?{day:'numeric',month:'short'}:{hour:'2-digit',minute:'2-digit'}),timeZone:'Europe/Istanbul'});
    return `${bas}<div class="card bil${b.id>eski?' yeni':''}"><i>${bilSimge(bilTur(b))}</i><span>${b.baslik&&b.baslik!=='Peyk'?`<b>${esc(b.baslik)}</b>`:''}<span>${esc(b.metin)}</span></span><small>${saat}</small></div>`}).join('');
  return ust('Bildirimler',yeni?yeni+' yeni':'',{geri:'data-a="geri"'})+`<main>${satirlar_||bos('Henüz bildirim yok.')}</main>`};
