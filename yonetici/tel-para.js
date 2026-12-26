// Telefon: para, telefonla iş ve harita ekranları
// para: koyu ekran, komisyon halkası, alınacaklar ve kurye bakiyeleri
paraEkran=function(){const h=donemOzeti(S.siparis,donemler('hafta')[0][1]),al=alacakli(),kur=kuryeHepsi().filter(k=>k.onay),borc=kur.filter(k=>bakiye(k.id)<0),ode=kur.filter(k=>bakiye(k.id)>0),
  tahsil=al.reduce((t,a)=>t+a.tutar,0)-borc.reduce((t,k)=>t+bakiye(k.id),0),oran=h.ciro?Math.min(1,h.komisyon/h.ciro):0,en=Math.max(1,...kur.map(k=>Math.abs(bakiye(k.id))));
  const liste=kur.slice().sort((a,b)=>bakiye(b.id)-bakiye(a.id));
  return `<header><div><h1>Para</h1><span class="sub">Bu hafta</span></div></header><main class="koyu"><div class="halka" style="--o:${Math.round(oran*100)}"><div><b>${bakiyeYaz(h.komisyon)}</b><small>komisyon</small></div></div><span class="mut ortala">${h.teslim} teslim · cironun %${Math.round(oran*100)}’i komisyon</span>
  <div class="two"><div class="kutu"><span>Ciro</span><b>${tl(h.ciro)}</b></div><div class="kutu"><span>Tahsil edilecek</span><b class="yesil">${tl(tahsil)}</b></div></div>
  ${al.length?`<div class="card"><b>Alınacaklar</b>${al.map(({i,l,tutar})=>`<div class="yap"><div><b>${esc(i.unvan)}</b><span class="mut">${l.length} iş · ${tl(tutar)}${l.length?' · en eski '+zaman(l[0].teslim_zamani):''}</span></div>${btn('tahsilis',S.draft.tahsil===i.kullanici?'Aldın mı?':'Ödeme alındı',0,i.kullanici)}</div>`).join('')}</div>`:`<div class="card">${ybos('para','Alacak yok','İşletmelerden bekleyen ödeme kalmadı.')}</div>`}
  <div class="card"><b>Kurye bakiyeleri</b><span class="mut">Artı: kuryeye ödenecek (${tl(ode.reduce((t,k)=>t+bakiye(k.id),0))}). Eksi: komisyon borcu (${tl(-borc.reduce((t,k)=>t+bakiye(k.id),0))}).</span>${liste.map(k=>{const b=bakiye(k.id);return `<div class="bsatir">${basHarfY(k.ad)}<div><b>${esc(k.ad)}</b><span class="cubuk"><i class="${b<0?'eksi':''}" style="width:${Math.round(Math.abs(b)/en*100)}%"></i></span></div><b class="${b<0?'err':''}">${bakiyeYaz(b)}</b><button data-a="alt" data-id="k:${k.id}" aria-label="${esc(k.ad)} kartını aç">+</button></div>`}).join('')||'<span class="mut">Onaylı kurye yok.</span>'}</div>${sonIslem()}</main>`};

// telefonla gelen iş: hız kartları, araç ve ağırlık, özet, altta iki büyük düğme
let fiyatTum={};
const agirliklar=arac=>Object.keys(S.ayar.kg_ucret||{}).filter(k=>k[0]===arac[0]).map(k=>+k.slice(1)).sort((a,b)=>a-b);
const yeniPEski=yeniP;
const yeniPK=tur=>{const p=yeniPEski(tur),f=S.draft.y||{},l=agirliklar(p.arac);return{...p,agirlik:l.includes(+f.agirlik)?+f.agirlik:l.includes(2)?2:l[0]||2}};
fiyatBak=async function(){const f=S.draft.y||{};if(!yeniAcik()||!f.a?.ilce||!f.b?.ilce)return;const iz=JSON.stringify([f.a.ilce,f.b.ilce,f.arac,f.planli,f.agirlik]);if(iz===fiyatIz){yeniOzetYaz();return}fiyatIz=iz;fiyatlar={};fiyatTum={};
  await Promise.all(['standart','oncelikli','aynigun',...(f.planli?['ileri']:[])].map(async t=>{const r=await sb.rpc('hesapla',{p:yeniPK(t)});if(!r.error){fiyatlar[t]=r.data.ucret;fiyatTum[t]=r.data}}));
  // ekran yeniden çizilmez: açık tarih seçici ya da yazılan kutu kapanmasın
  if(iz===fiyatIz)yeniOzetYaz()};
function ozetHtml(){const f=S.draft.y||{},d=fiyatTum[f.tur||'standart'];if(!d)return '<span class="mut">Fiyat için alım ve teslim ilçesini seç.</span>';
  return row('Mesafe',String(d.km).replace('.',',')+' km')+row('Köprü (dahil)',tl(d.kopru))+row('Komisyon',tl(d.komisyon))+row('Kuryeye kalan',tl(d.ucret-d.komisyon))}
function toplamYaz(){const f=S.draft.y||{},u=tamSayi(f.ucret),h=fiyatlar[f.tur||'standart'];return u>0?tl(u):h?tl(h):'—'}
function yeniOzetYaz(){for(const b of document.querySelectorAll('.hizlar button'))b.querySelector('b').textContent=fiyatlar[b.dataset.id]?tl(fiyatlar[b.dataset.id]):'—';
  const e=$('yozet');if(e)e.innerHTML=ozetHtml();const t=$('ytoplam');if(t)t.textContent=toplamYaz()}
const yeniPc=yeniEkran;
yeniEkran=function(){if(PC.matches)return yeniPc();
  const f=S.draft.y||{},tur=f.tur||'standart',es=eskiMusteri(),arac=tur==='oncelikli'?'motor':f.arac||'motor',kg=yeniPK(tur).agirlik,kur=kuryeHepsi().filter(k=>k.onay&&k.musait&&(tur!=='oncelikli'||k.arac==='motor')&&(arac!=='araba'||k.arac==='araba'));
  const cip=(a,id,t,on)=>`<button class="${on?'on':''}" data-a="${a}" data-id="${id}">${t}</button>`;
  return geriBas('Telefonla<br>gelen iş','')+`<main class="yeni">${sonIslem()}${field('y.gtel','Müşteri telefonu','','inputmode="tel"')}${field('y.who','Firma veya kişi')}
  ${es&&f.a1!==es.adres?`<div class="yap y"><div><b>${esc(es.ad||'Daha önce aradı')}</b><span class="mut">${esc(tamAdres(es))}</span></div><button data-a="doldur">Doldur</button></div>`:''}
  <div class="card"><b>Alım</b><div class="two">${pick('y.a.ilce','Alım ilçesi')}${pickMah('y.a.mahalle',val('y.a.ilce'))}</div>${field('y.a1','Alım adresi')}</div>
  <div class="card"><b>Teslim</b><div class="two">${pick('y.b.ilce','Teslim ilçesi')}${pickMah('y.b.mahalle',val('y.b.ilce'))}</div>${field('y.a2','Teslim adresi')}${field('y.alici','Alıcı telefonu','','inputmode="tel"')}</div>
  <b>Hız</b><div class="hizlar">${[['oncelikli','Acil'],['standart','3 saat'],['aynigun','Aynı gün'],['ileri','İleri tarih']].map(([k,t])=>`<button class="${k===tur?'on':''}" data-a="hiz" data-id="${k}"><span>${t}</span><b>${fiyatlar[k]?tl(fiyatlar[k]):'—'}</b></button>`).join('')}</div>${tur==='ileri'?field('y.planli','Alım günü ve saati','','type="datetime-local"'):''}
  <b>Araç ve ağırlık</b><div class="cipler secim">${cip('yarac','motor','Motor',arac==='motor')}${tur==='oncelikli'?'':cip('yarac','araba','Araba',arac==='araba')}</div><div class="cipler secim">${agirliklar(arac).map(k=>cip('ykg',k,k+' kg',k===kg)).join('')}</div>
  <div class="card" id="yozet">${ozetHtml()}</div>
  ${sec('y.kurye','Kurye',[['','Havuza ver'],...kur.map(k=>[k.id,esc(k.ad)])],'')}${field('y.ucret','Ücret (boşsa otomatik)','','inputmode="numeric"')}
  <div class="yalt"><div class="row"><span><small>Müşteri öder</small><b id="ytoplam">${toplamYaz()}</b></span><button class="koyu-d" data-a="ekle">${f.kurye?'Kuryeye ver':'Havuza ver'}</button></div><button class="yesil-d" data-a="ekleyakin">En yakın kuryeye ata</button></div></main>`};

// harita: üstte sayılar, altta geciken iş ve kuryeler
const uzakKm=(o,k)=>{const d=alimYeri(o),y=(S.konumlar||[]).find(x=>x.kurye===k.id&&Date.now()-Date.parse(x.zaman)<6e5);return d?.lat&&y?Math.hypot(y.lat-d.lat,(y.lon-d.lon)*.755)*111:null};
haritaEkran=function(){const o=beklemeSirasi()[0],kur=kuryeHepsi().filter(k=>k.onay),isi=k=>S.siparis.filter(x=>x.kurye===k.id&&suren(x)),yolda=kur.filter(k=>isi(k).length),gec=beklemeSirasi().filter(x=>gecikme(x)>15).length;
  const d=o?duraklar(o)[0]:null,y=o&&enYakin(o),ym=y?uzakKm(o,y):null,km=x=>x.toFixed(1).replace('.',',')+' km';
  const uyar=k=>o&&(o.tur!=='oncelikli'||k.arac==='motor')&&(o.arac!=='araba'||k.arac==='araba');
  const sirali=kur.map(k=>({k,m:o?uzakKm(o,k):null,is:isi(k)})).sort((a,b)=>(a.m??1e9)-(b.m??1e9));
  return `<header><div><h1>Harita</h1></div></header><main class="hmain"><div class="row hcip">${chip('Yolda '+yolda.length)}${chip('Boşta '+kur.filter(k=>k.musait&&!yolda.includes(k)).length)}${chip('Bekleyen '+beklemeSirasi().length)}${gec?chip('Geciken '+gec,1):''}</div>${S.konumlar&&!S.konumlar.length?ybos('harita','Haritada kurye yok','Kurye çevrimiçi olup konum gönderince burada görünür.','<button class="btn p" data-tab="kurye">Kuryeleri gör</button>'):'<div id="cyer"></div>'}
  <div class="card altkart">${o?`<span class="${gecikme(o)>15?'err':'mut'}">${gecikme(o)>15?'Geciken iş':'Sıradaki iş'}</span><b class="big2">#${o.id} · ${ilceler(o)}</b><span class="mut">${Math.max(0,gecikme(o))} dk bekliyor · ${tl(o.ucret)}</span><button class="yesil-d" data-a="enyakin" data-id="${o.id}">${S.draft.yakin===o.id?'Emin misin? En yakına ata':'En yakına ata'+(ym!=null?' ('+km(ym)+')':'')}</button><div class="uclu">${btn('alt','Düzenle',0,'is:'+o.id)}${telBag(d?.tel,'Gönderen','btn')}${btn('iptal',S.draft.iptal===o.id?'Emin misin?':'İptal',0,o.id)}</div>`:'<span class="mut">Bekleyen iş yok.</span>'}
  ${sirali.map(({k,m,is})=>`<div class="bsatir">${basHarfY(k.ad)}<button class="ad" data-a="alt" data-id="${is.length?'is:'+is[0].id:'k:'+k.id}"><b>${esc(k.ad)}</b><span class="mut">${m!=null?km(m)+' · ':''}${is.length?is.map(x=>'#'+x.id).join(' '):k.musait?'Boşta':'Molada'}</span></button>${telBag(k.tel,ysim('tel',18),'yuv-y')}${uyar(k)&&k.musait?`<button class="ata" data-a="ata1" data-id="${o.id}|${k.id}">${S.draft.ata1===o.id+'|'+k.id?'Emin?':'Ata'}</button>`:''}</div>`).join('')||'<span class="mut">Onaylı kurye yok.</span>'}</div></main>`};

const paraIslem=APP.islem;
APP.islem=async(a,id)=>{
  if(a==='yarac'){koy('y.arac',id);koy('y.agirlik','');return}
  if(a==='ykg'){koy('y.agirlik',id);return}
  if(a==='ata1'){if(S.draft.ata1!==id){S.draft.ata1=id;return}delete S.draft.ata1;const[o,k]=id.split('|');await cagir('kurye_degistir',{p_id:+o,p_kurye:k},'Kurye atandı');return}
  if(a==='ekle'||a==='ekleyakin'){
    const yakin=a==='ekleyakin';if(yakin&&S.draft.y)delete S.draft.y.kurye;
    const once=Math.max(0,...S.siparis.map(o=>o.id));await paraIslem('ekle',id);
    if(yakin){const o=S.siparis.filter(o=>o.id>once&&o.durum==='bekliyor').at(-1);if(o){await konumAlYonetici();const k=enYakin(o);
      if(k)await cagir('kurye_degistir',{p_id:o.id,p_kurye:k.id},k.ad+' atandı');else toast('Konumu bilinen boş kurye yok; iş havuzda')}}
    return}
  return paraIslem(a,id)};
// yazdıkça alttaki tutar güncellenir
const yaziDegisti=APP.degisti;APP.degisti=()=>{yaziDegisti&&yaziDegisti();const t=$('ytoplam');if(t)t.textContent=toplamYaz()};
