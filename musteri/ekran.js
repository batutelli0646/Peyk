// Ana sayfa, ortak sayfa başlığı, gönderi formundaki adres ve zaman kartları
const SURE_NOTU='<span class="sure-notu">Süreler tahminidir, trafik ve havaya göre değişebilir.</span>';
const HIZMET=[['oncelikli','Acil · 60 dakika','Kurye yalnız senin gönderinle ilgilenir, 60 dakikada teslim eder. Yalnız motor.'],['standart','3 saat içinde','Yakındaki bir kurye paketini alır, aldıktan sonra 3 saat içinde teslim eder.'],['aynigun','Aynı gün','13:00’e kadar ver, 18:00’e kadar teslim edilsin. Daha uygun fiyat.'],['ileri','İleri tarih','Kurye seçtiğin saatte alır.']];
const SEKIL={standart:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6',oncelikli:'M13 2L4 14h6l-1 8 9-12h-6z',aynigun:'M2 7h11v9H2zM13 10h4l4 3v3h-8M6 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1',ileri:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5M12 13v3h3'};
const simge=(t,b=24)=>`<svg viewBox="0 0 24 24" width="${b}" height="${b}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SEKIL[t]||I[t]}"/></svg>`;
const KISA={standart:'Kurye alır, 3 saatte teslim eder',oncelikli:'Yalnız senin gönderin',aynigun:'13:00’e kadar ver',ileri:'Gününü sen seç'};
// durum ve boş ekran parçaları
const MYOL={ara:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',x:'M6 6l12 12M18 6L6 18',saat:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6',uyari:'M12 4l9 16H3zM12 10v4M12 17v.5',
  tel:'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'};
const mciz=(yol,b=22)=>`<svg viewBox="0 0 24 24" width="${b}" height="${b}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${yol}"/></svg>`;
const durumKart=(yol,t,a,r='')=>`<div class="durum-kart ${r}"><i>${mciz(yol,24)}</i><span><b>${t}</b><small>${a}</small></span></div>`;
const mbos=(yol,t,a)=>`<div class="mbos"><i>${mciz(yol,40)}</i><h2>${t}</h2><p>${a}</p></div>`;
// en kısa motor gönderisinin fiyatı (sunucudaki hesapla ile aynı taban; saat ve ilçe farkı hariç)
function baslangic(tur){const y=S.ayar,h=(y.acilis+(y.motor_ek||0)+y.km*2)*(tur==='oncelikli'?y.oncelik_carpan/100:tur==='aynigun'?(100-y.aynigun_indirim)/100:1);return tl(Math.max(5,Math.round(h/5)*5)+(y.bildirim_ucret||0))}
const kisa=o=>{const l=duraklar(o);return l.length?l[0].ilce+' → '+l.at(-1).ilce+(l.length>2?' (+'+(l.length-2)+')':''):''};
const satirlar=l=>`<div class="satirlar">${l.join('')}</div>`;
const satir=(s,t,a,sag='›',x='')=>`<${x?'button':'div'} class="msatir" ${x}><i>${simge(s,22)}</i><span><b>${t}</b>${a?`<small>${a}</small>`:''}</span><em>${sag}</em></${x?'button':'div'}>`;
function anaEkran(){const acik=benim().filter(o=>!['teslim','iptal'].includes(o.durum)).reverse();
  const ilk=acik.find(o=>['kabul','alindi'].includes(o.durum))||acik[0];
  const kartlar=(ilk?[ilk]:[]).map(o=>{const yolda=['kabul','alindi'].includes(o.durum);return `<div class="koyu-kart"><div class="row"><span class="chip ${yolda?'':'w'}">${yolda?DURUM[o.durum]:'Kurye aranıyor'}</span><span class="soluk">No. ${o.id}</span></div><b class="yol">${esc(kisa(o))}</b>${steps({kabul:2,alindi:3}[o.durum]||1)}<button class="btn yesil" ${yolda?`data-a="takip" data-id="${o.id}"`:`data-a="gor" data-id="${o.id}"`}>${yolda?'Canlı izle':'Gönderiyi gör'}</button></div>`}).join('');
  return `<header class="mbas"><div class="mbas-ust">${logo('#12372A','#9ACD32',34)}</div><h1>Merhaba<br>${esc(String(S.me.ad||'').split(' ')[0])}.</h1><p class="alt-yazi">Paketi nereden alalım?</p></header><main>
  ${kartlar||'<img class="sehir" src="sehir.svg" alt="">'}${acik.length>1?`<button class="btn" data-tab="liste">Tümünü gör (${acik.length})</button>`:''}
  <div class="hizmetler">${HIZMET.map(([t,ad])=>`<button class="hizmet" data-a="hizmet" data-id="${t}"><i>${simge(t,26)}</i><span><b>${ad}</b><small>${KISA[t]}</small></span><strong>${baslangic(t==='ileri'?'standart':t)}+</strong></button>`).join('')}</div>
  ${SURE_NOTU}
  ${S.isletme.some(x=>x.kullanici===S.me.id)?'':`<button class="isletme-davet" data-a="isletmeye"><i>${ikon('isyeri')}</i><span><b>İşletmen mi var?</b><small>Nakit uğraşma: ücretler haftalık toplansın.</small></span><em>›</em></button>`}</main>`}

const acikMi=i=>!!S.draft.acik?.[i];
// aynı anda tek adres sayfası açıktır
const durakAc=(i,v=true)=>{S.draft.acik=v?{[i]:true}:{}};
const durakAdi=(i,n)=>i?'Teslimat adresi'+(n>2?' '+i:''):'Alım adresi';
function durakSatir(d,i,n){const ozet_=[d.adres,d.mahalle,d.ilce].filter(Boolean).join(', ');
  return `<button class="adres-satir" data-a="durakac" data-id="${i}"><i class="${i?'son':''}"></i><span><small>${durakAdi(i,n)}</small><b>${esc(ozet_||'Adres yaz ya da haritadan seç')}</b>${d.tel&&ozet_?`<small>${esc([d.ad,d.tel].filter(Boolean).join(' · '))}</small>`:''}</span><em>›</em></button>`}
// "Ne zaman?": yana kaydırılan kartlar, seçilenin açıklaması altında
function zamanKartlari(){const f=form(),y=S.ayar;
  const ek=f.tur==='aynigun'?' %'+(f.arac==='araba'?y.aynigun_indirim_araba??y.aynigun_indirim:y.aynigun_indirim)+' indirimli. 13:00’ten sonra verilirse ertesi gün 18:00’e kadar teslim edilir.':'';
  return `<div class="zaman" onscroll="S.zx=this.scrollLeft">${HIZMET.filter(([t])=>!(f.arac==='araba'&&t==='oncelikli')).map(([t,ad])=>`<button class="${f.tur===t?'on':''}" data-a="sec" data-id="tur:${t}">${simge(t)}<b>${ad}</b><strong id="fy-${t}">${kartFiyati(t)}</strong></button>`).join('')}</div>${f.tur==='ileri'?field('f.planli','Alım günü ve saati','','type="datetime-local"'):''}<span class="mut zaman-not">${HIZMET.find(h=>h[0]===f.tur)?.[2]||''}${ek}</span>${SURE_NOTU}`}
// adresler girilmeden önce motorun başlangıç fiyatı görünür
const kartFiyati=t=>S.fiyatlar?.[t]?.ucret!=null?tl(S.fiyatlar[t].ucret):form().arac==='araba'&&t!=='oncelikli'?'':baslangic(t==='ileri'?'standart':t)+'+';
// yeniden çizimde kaydırma yeri korunur, seçili kart görünür kalır
function zamanKaydir(){const z=document.querySelector('.zaman');if(!z)return;z.scrollLeft=S.zx||0;const o=z.querySelector('.on');
  if(o&&(o.offsetLeft<z.scrollLeft||o.offsetLeft+o.offsetWidth>z.scrollLeft+z.clientWidth))z.scrollLeft=o.offsetLeft-20;S.zx=z.scrollLeft}
