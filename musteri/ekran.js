// Ana sayfa (hizmet kutuları), tek sayfalık gönderi formu ve takip bilgisi
const HIZMET=[['standart','3 saat içinde','Yakındaki bir kurye paketini alır, aldıktan sonra 3 saat içinde teslim eder.'],['oncelikli','Acil · 60 dakika','Kurye yalnız senin gönderinle ilgilenir, 60 dakikada teslim eder. Yalnız motor.'],['aynigun','Aynı gün','13:00’e kadar ver, 18:00’e kadar teslim edilsin. Daha uygun fiyat.'],['ileri','İleri tarih','Alım gününü ve saatini sen seç.']];
const SEKIL={standart:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6',oncelikli:'M13 2L4 14h6l-1 8 9-12h-6z',aynigun:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5M9 15l2 2 4-4',ileri:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5M12 13v3h3'};
const simge=t=>`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SEKIL[t]}"/></svg>`;
const KISA={standart:'Kurye alır, 3 saatte teslim eder',oncelikli:'Yalnız senin gönderin',aynigun:'13:00’e kadar ver',ileri:'Gününü sen seç'};
// en kısa motor gönderisinin fiyatı (sunucudaki hesapla ile aynı taban; saat ve ilçe farkı hariç)
function baslangic(tur){const y=S.ayar,h=(y.acilis+(y.motor_ek||0)+y.km*2)*(tur==='oncelikli'?y.oncelik_carpan/100:tur==='aynigun'?(100-y.aynigun_indirim)/100:1);return tl(Math.max(5,Math.round(h/5)*5)+(y.bildirim_ucret||0))}
const kisa=o=>{const l=duraklar(o);return l.length?l[0].ilce+' → '+l.at(-1).ilce+(l.length>2?' (+'+(l.length-2)+')':''):''};
function anaEkran(){const l=benim(),acik=l.filter(o=>!['teslim','iptal'].includes(o.durum)).reverse(),eski=[],gorulen=new Set();
  for(const o of l.filter(o=>o.durum==='teslim').reverse()){const k=duraklar(o).map(d=>d.adres+d.ilce).join('|');if(k&&!gorulen.has(k)){gorulen.add(k);eski.push(o)}if(eski.length===3)break}
  return `<header><div style="display:flex;gap:8px;align-items:center">${logo('#12372A','#9ACD32',30)}<h1>Merhaba ${esc(String(S.me.ad||'').split(' ')[0])}</h1></div></header><main>
  ${acik.map(o=>{const yolda=['kabul','alindi'].includes(o.durum);return `<div class="card">${steps({kabul:2,alindi:3}[o.durum]||1)}<div class="row"><b>${yolda?DURUM[o.durum]:'Kurye aranıyor'}</b><span class="mut">${esc(kisa(o))}</span></div>${yolda?btn('takip','Haritada izle',1,o.id):'<button class="btn" data-tab="liste">Gönderiyi gör</button>'}</div>`}).join('')}
  <div class="anakartlar">${HIZMET.map(([t,ad])=>`<button class="anakart" data-a="hizmet" data-id="${t}"><span class="yazi"><b>${ad}</b><small>${KISA[t]}</small><strong>${baslangic(t==='ileri'?'standart':t)}+</strong></span><i><img src="../ikonlar/${t==='oncelikli'?'acil':t}.svg" alt=""></i></button>`).join('')}</div>
  ${S.isletme.some(x=>x.kullanici===S.me.id)?'':'<button class="isletme-davet" data-a="isletmeye"><b>İşletmen mi var?</b><small>İşletme hesabı aç, nakit uğraşma: ücretler haftalık toplansın.</small></button>'}
  ${eski.length?`<b>Tekrar gönder</b>${eski.map(o=>`<div class="card tekrar"><div><b>${esc(kisa(o))}</b><span class="mut">${zaman(o.teslim_zamani)} · ${tl(o.ucret)}</span></div><button class="chip" data-a="tekrar" data-id="${o.id}">Tekrarla</button></div>`).join('')}`:''}</main>`}

const acikMi=i=>!!S.draft.acik?.[i];
const durakAc=(i,v=true)=>{(S.draft.acik??={})[i]=v};
function durakSatir(d,i,n){if(acikMi(i))return durakKart(d,i,n).replace(/<\/div>$/,btn('durakkapat','Tamam',1,i)+'</div>');
  const ad=i?'Teslimat adresi'+(n>2?' '+i:''):'Alım adresi',ozet_=[d.adres,d.mahalle,d.ilce].filter(Boolean).join(', ');
  return `<button class="adres-satir" data-a="durakac" data-id="${i}"><i class="${i?'son':''}"></i><span><small>${ad}</small><b>${esc(ozet_||'Adres yaz ya da haritadan seç')}</b>${d.tel&&ozet_?`<small>${esc([d.ad,d.tel].filter(Boolean).join(' · '))}</small>`:''}</span></button>`}
// "Ne zaman?": yana kaydırılan kartlar, seçilenin açıklaması altında
function zamanKartlari(){const f=form(),y=S.ayar;
  const ek=f.tur==='aynigun'?' %'+(f.arac==='araba'?y.aynigun_indirim_araba??y.aynigun_indirim:y.aynigun_indirim)+' indirimli. 13:00’ten sonra verilirse ertesi gün 18:00’e kadar teslim edilir.':'';
  return `<div class="zaman" onscroll="S.zx=this.scrollLeft">${HIZMET.filter(([t])=>!(f.arac==='araba'&&t==='oncelikli')).map(([t,ad])=>`<button class="${f.tur===t?'on':''}" data-a="sec" data-id="tur:${t}">${simge(t)}<b>${ad}</b><strong id="fy-${t}">${kartFiyati(t)}</strong></button>`).join('')}</div><span class="mut zaman-not">${HIZMET.find(h=>h[0]===f.tur)?.[2]||''}${ek}</span>`}
// adresler girilmeden önce motorun başlangıç fiyatı görünür
const kartFiyati=t=>S.fiyatlar?.[t]?.ucret!=null?tl(S.fiyatlar[t].ucret):form().arac==='araba'&&t!=='oncelikli'?'':baslangic(t==='ileri'?'standart':t)+'+';
// yeniden çizimde kaydırma yeri korunur, seçili kart görünür kalır
function zamanKaydir(){const z=document.querySelector('.zaman');if(!z)return;z.scrollLeft=S.zx||0;const o=z.querySelector('.on');
  if(o&&(o.offsetLeft<z.scrollLeft||o.offsetLeft+o.offsetWidth>z.scrollLeft+z.clientWidth))z.scrollLeft=o.offsetLeft-20;S.zx=z.scrollLeft}
