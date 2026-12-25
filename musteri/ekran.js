// Ana sayfa (hizmet kutuları), tek sayfalık gönderi formu ve takip bilgisi
const HIZMET=[['standart','3 saat','Normal teslimat'],['oncelikli','Acil','60 dakikada teslim'],['aynigun','Aynı gün','13:00’e kadar ver'],['ileri','İleri tarih','Saatini sen seç']];
// en kısa motor gönderisinin fiyatı (sunucudaki hesapla ile aynı taban; saat ve ilçe farkı hariç)
function baslangic(tur){const y=S.ayar,h=(y.acilis+(y.motor_ek||0)+y.km*2)*(tur==='oncelikli'?y.oncelik_carpan/100:tur==='aynigun'?(100-y.aynigun_indirim)/100:1);return tl(Math.max(5,Math.round(h/5)*5)+(y.bildirim_ucret||0))}
const kisa=o=>{const l=duraklar(o);return l.length?l[0].ilce+' → '+l.at(-1).ilce+(l.length>2?' (+'+(l.length-2)+')':''):''};
function anaEkran(){const l=benim(),acik=l.filter(o=>!['teslim','iptal'].includes(o.durum)).reverse(),eski=[],gorulen=new Set();
  for(const o of l.filter(o=>o.durum==='teslim').reverse()){const k=duraklar(o).map(d=>d.adres+d.ilce).join('|');if(k&&!gorulen.has(k)){gorulen.add(k);eski.push(o)}if(eski.length===3)break}
  return `<header><div style="display:flex;gap:8px;align-items:center">${logo('#12372A','#9ACD32',30)}<h1>peyk</h1></div></header><main><h2 class="selam">Merhaba ${esc(String(S.me.ad||'').split(' ')[0])}</h2>
  ${acik.map(o=>{const yolda=['kabul','alindi'].includes(o.durum);return `<div class="card">${steps({kabul:2,alindi:3}[o.durum]||1)}<div class="row"><b>${yolda?DURUM[o.durum]:'Kurye aranıyor'}</b><span class="mut">${esc(kisa(o))}</span></div>${yolda?btn('takip','Haritada izle',1,o.id):'<button class="btn" data-tab="liste">Gönderiyi gör</button>'}</div>`}).join('')}
  <div class="kutular4">${HIZMET.map(([t,ad,a],i)=>`<button class="hizmet ${i===1?'koyu':''}" data-a="hizmet" data-id="${t}"><b>${ad}</b><small>${a}</small><span>${t==='ileri'?baslangic('standart'):baslangic(t)}<small> başlangıç</small></span></button>`).join('')}</div>
  ${eski.length?`<b>Tekrar gönder</b>${eski.map(o=>`<div class="card tekrar"><div><b>${esc(kisa(o))}</b><span class="mut">${zaman(o.teslim_zamani)} · ${tl(o.ucret)}</span></div><button class="chip" data-a="tekrar" data-id="${o.id}">Tekrarla</button></div>`).join('')}`:''}</main>`}

const acikMi=i=>!!S.draft.acik?.[i];
const durakAc=(i,v=true)=>{(S.draft.acik??={})[i]=v};
function durakSatir(d,i,n){if(acikMi(i))return durakKart(d,i,n).replace(/<\/div>$/,btn('durakkapat','Tamam',1,i)+'</div>');
  const ad=i?'Teslimat adresi'+(n>2?' '+i:''):'Alım adresi',ozet_=[d.adres,d.mahalle,d.ilce].filter(Boolean).join(', ');
  return `<button class="adres-satir" data-a="durakac" data-id="${i}"><i class="${i?'son':''}"></i><span><small>${ad}</small><b>${esc(ozet_||'Adres yaz ya da haritadan seç')}</b>${d.tel&&ozet_?`<small>${esc([d.ad,d.tel].filter(Boolean).join(' · '))}</small>`:''}</span></button>`}
function zamanKartlari(){const f=form(),y=S.ayar;
  const alt={standart:'Kurye aldıktan sonra 3 saat',oncelikli:'Kurye aldıktan sonra 60 dk · yalnız motor',aynigun:'13:00’e kadar ver, 18:00’e kadar teslim · %'+(form().arac==='araba'?y.aynigun_indirim_araba??y.aynigun_indirim:y.aynigun_indirim)+' indirimli',ileri:'Gün ve saati sen seç'};
  return `<div class="zaman">${HIZMET.map(([t,ad])=>`<button class="${f.tur===t?'on':''}" data-a="sec" data-id="tur:${t}"><span><b>${t==='standart'?'3 saat içinde':ad}</b><small>${alt[t]}</small></span><strong id="fy-${t}">${kartFiyati(t)}</strong></button>`).join('')}</div>`}
const kartFiyati=t=>S.fiyatlar?.[t]?.ucret!=null?tl(S.fiyatlar[t].ucret):'';
