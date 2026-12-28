// Bilgisayar görünümü (seçilen tasarım): yan menü, ortak parçalar, özet, iş panosu. Veri ve işlemler telefonla aynıdır.
const PC=matchMedia('(min-width:1000px)');
const pcSinif=()=>document.body.classList.toggle('pc',PC.matches);
pcSinif();PC.addEventListener('change',()=>{pcSinif();draw(true)});
const TEL_SEKME=['duyuru','ozet','atama','kurye','destek','ayar','harita','para','rakam','menu','ara'];
const MENU=[['ozet','home','Özet'],['siparisler','box','İş panosu'],['operasyon','map','Harita'],['kurye','user','Kuryeler'],['musteri','isyeri','Müşteriler'],
  ['komisyon','wallet','Para'],['destek','chat','Destek'],['duyuru','duyuru','Duyurular'],['ayar','ayar','Fiyat ayarları'],['rapor','grafik','Rapor']];
const kisiAd=id=>S.profil.find(p=>p.id===id)?.ad||'?';
const kuryeler=()=>S.profil.filter(p=>p.rol==='kurye'&&!p.silindi);
const pcGun=t=>new Date(t).toLocaleDateString('tr-TR',{day:'numeric',month:'short',timeZone:'Europe/Istanbul'});
const pcSaat=t=>new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'});
const saatNo=t=>+new Date(t).toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Europe/Istanbul'});
const harf=ad=>`<i class="yuv">${esc(String(ad||'?').split(' ').map(x=>x[0]).slice(0,2).join('').toLocaleUpperCase('tr'))}</i>`;
const tablo=(basliklar,satirlar,yok,sec)=>`<div class="card tablo">${satirlar.length?`<table><thead><tr>${basliklar.map(b=>`<th>${b}</th>`).join('')}</tr></thead><tbody>${satirlar.map((s,i)=>`<tr ${sec?sec(i):''}>${s.map(h=>`<td>${h}</td>`).join('')}</tr>`).join('')}</tbody></table>`:`<span class="mut">${yok}</span>`}</div>`;
const ac=(hedef,yazi,sinif='')=>`<button class="${sinif}" data-a="alt" data-id="${hedef}">${yazi}</button>`;
const dg=(a,t,sinif='',id='')=>`<button class="btn ${sinif}" data-a="${a}" data-id="${id}">${t}</button>`;
const guzergah=o=>{const d=duraklar(o);return d.length?esc(d[0].ilce)+' → '+esc(d[d.length-1].ilce)+(d.length>2?' (+'+(d.length-2)+')':''):'-'};
const durumCip=o=>{const c=(s,t)=>`<span class="dcip ${s}">${t}</span>`;
  if(o.durum==='bekliyor'){const d=Math.max(0,gecikme(o));return d>=15?c('kirmizi','Gecikti · '+d+' dk'):c('sari','Bekliyor · '+d+' dk')}
  if(o.durum==='kabul')return c('sari','Alımda');if(o.durum==='alindi')return c('yesil','Yolda');
  return o.durum==='teslim'?c('acik','Bitti'+(o.teslim_zamani?' · '+pcSaat(o.teslim_zamani):'')):c('kirmizi','İptal')};
const kuryeHucre=o=>o.kurye_ad?esc(o.kurye_ad)+' '+gorduCip(o):'—';
const stat=(ad,deger,alt,koyu)=>`<div class="card stat ${koyu?'koyu-k':''}"><span>${ad}</span><b>${deger}</b><small>${alt}</small></div>`;
const pcBos=(ik,baslik,metin,dugme='')=>`<div class="card pcbos">${ybos(ik,baslik,metin,dugme)}</div>`;
// son n günün her biri için bir sayı (en eskiden bugüne)
function gunluk(say,n=7){return Array.from({length:n},(_,i)=>{const g=gunu(Date.now()-(n-1-i)*86400000);return{g,v:say(g)}})}
// bugün gelen işlerin saat dağılımı
function saatCubuk(){const l=S.siparis.filter(o=>gunu(o.olusturma)===gunu(Date.now())).map(o=>saatNo(o.olusturma)),ilk=Math.min(9,...l),son=Math.max(20,...l),
    v=Array.from({length:son-ilk+1},(_,i)=>l.filter(h=>h===ilk+i).length),en=Math.max(1,...v);
  return `<div class="sutunlar">${v.map((n,i)=>`<div class="${n&&n===en?'enust':''}"><b>${n||''}</b><i style="height:${n/en*80}%"></i>${String(ilk+i).padStart(2,'0')}</div>`).join('')}</div>`}
const isTablosu=(l,sec)=>tablo(['No','Güzergâh','Hız','Kurye','Durum','Ücret'],l.map(o=>['#'+o.id,guzergah(o),esc(TUR[o.tur]||''),kuryeHucre(o),durumCip(o),`<b>${tl(o.ucret)}</b>`]),'Kayıt yok.',i=>sec(l[i]));
const acSatir=o=>`class="tik" data-a="alt" data-id="is:${o.id}" tabindex="0"`;

// 02 · özet
function pcOzet(){const l=S.siparis,[[,buUy],[,onUy]]=donemler('gun'),bu=donemOzeti(l,buUy),once=donemOzeti(l,onUy),fark=bu.komisyon-once.komisyon,
    k=kuryeler().filter(x=>x.onay),yolda=l.filter(suren).length,bek=bekleyenListe(),n=S.draft.adet||8,son=l.slice().reverse(),
    ilk=son.filter(o=>['bekliyor','kabul','alindi'].includes(o.durum)),gorunen=[...ilk,...son.filter(o=>!ilk.includes(o))].slice(0,Math.max(n,ilk.length));
  return `${bildirimKutu()}<div class="kutu4">${stat('Bugün komisyon',bakiyeYaz(bu.komisyon),!fark?'Dünle aynı':'Düne göre '+tl(Math.abs(fark))+(fark<0?' az':' fazla'),1)}${stat('Ciro',tl(bu.ciro),'Dün '+tl(once.ciro))}${stat('Gelen iş',bu.gelen,'Dün '+once.gelen)}${stat('Müsait kurye',k.filter(x=>x.musait).length+' / '+k.length,yolda+' iş yolda')}</div>
  <div class="iki"><div class="card"><h3>Saatlere göre iş · bugün</h3>${bu.gelen?saatCubuk():ybos('koli','Bugün henüz iş yok','İlk iş geldiğinde burada görünür.',dg('alt','Yeni iş','p','yeni'))}</div>
  <div class="card bekle"><h3>${bek.length?bek.length+' iş seni bekliyor':'Seni bekleyen iş yok'}</h3>${bek.map(([r,a,b,tur,hedef,yazi])=>`<div class="yap ${r}"><div><b>${a}</b><span class="mut">${b}</span></div><button ${tur==='alt'?`data-a="alt" data-id="${hedef}"`:`data-tab="${hedef}"`}>${yazi}</button></div>`).join('')||ybos('tik','Her şey yolunda','Geciken iş, yanıtsız mesaj ya da bekleyen başvuru yok.')}</div></div>
  ${isTablosu(gorunen,acSatir)}<div class="alt-dizi">${son.length>gorunen.length?dg('dahafazla','Daha fazla iş'):''}</div>`}

// 03 · iş panosu: süzgeç, tablo, sağda seçilen iş
const PC_SUZ=[['hepsi','Hepsi',()=>true],['bekliyor','Bekleyen',o=>o.durum==='bekliyor'],['kabul','Alımda',o=>o.durum==='kabul'],['alindi','Yolda',o=>o.durum==='alindi'],
  ['bugun','Bugün biten',o=>o.durum==='teslim'&&bugunMu(o.teslim_zamani)||o.durum==='iptal'&&bugunMu(o.olusturma)]];
const noktaHtml=d=>`<div class="yollar">${d.map((x,i)=>`<div class="${x.bitis?'bitti':''}"><b>${i?'Teslim':'Alım'} · ${esc(x.ilce)}</b><span class="mut">${esc(tamAdres(x))}</span><span class="mut">${esc([x.ad,x.tel].filter(Boolean).join(' · '))}</span>${x.bitis?`<span class="mut">${zaman(x.bitis)}</span>${kanit(x)}`:x.varis?'<span class="chip w">Kurye adreste</span>':''}</div>`).join('')}</div>`;
function pcPano(){const f=S.draft.suz||'hepsi',l=S.siparis.slice().reverse(),sec=PC_SUZ.find(x=>x[0]===f)||PC_SUZ[0],liste=l.filter(sec[2]),n=S.draft.adet||30,
    o=liste.find(x=>x.id===S.draft.sec)||liste[0],acik=o&&['bekliyor','kabul','alindi'].includes(o.durum);
  const yan=o?`<div class="card yan-k"><div class="row"><b class="buyuk">#${o.id}</b>${durumCip(o)}</div>${noktaHtml(duraklar(o))}<div class="row"><span class="mut">${esc(TUR[o.tur]||'')} · ${o.arac==='araba'?'Araba':'Motor'}${o.kurye_ad?' · '+esc(o.kurye_ad):''}</span><b>${tl(o.ucret)}</b></div>${gorduCip(o)}
    ${o.durum==='bekliyor'?dg('enyakin',S.draft.yakin===o.id?'Emin misin? En yakına ata':'En yakına ata','p',o.id):''}<div class="two">${ac('is:'+o.id,acik?'Düzenle':'Ayrıntı','btn')}${acik?dg('iptal',S.draft.iptal===o.id?'Emin misin?':'İptal','kirmizi',o.id):''}</div></div>`:'';
  const bos_=f==='bekliyor'?pcBos('koli','Bekleyen iş yok','Yeni iş geldiğinde ya da telefonla gelen işi girince burada görünür.',dg('alt','Yeni iş','p','yeni')):pcBos('koli','Bu süzgeçte iş yok','Başka bir süzgeç seç ya da yeni iş gir.',dg('alt','Yeni iş','p','yeni'));
  return `<div class="suz">${PC_SUZ.map(([a,t,u])=>`<button class="${a===f?'on':''}" data-a="suz" data-id="${a}">${t} · ${l.filter(u).length}</button>`).join('')}</div>
  ${liste.length?`<div class="pano-pc"><div class="sutun">${isTablosu(liste.slice(0,n),x=>`class="tik ${x===o?'secili':''}" data-a="pcsec" data-id="${x.id}" tabindex="0"`)}${liste.length>n?dg('dahafazla','Daha fazla göster'):''}</div>${yan}</div>`:bos_}`}

// kabuk: yan menü, başlık, arama
function pcKabuk(govde,baslik,alt='',secili=S.tab,sinif=''){const say={siparisler:S.siparis.filter(o=>o.durum==='bekliyor').length,kurye:kuryeler().filter(x=>!x.onay&&belgeTamam(x)).length};
  return `<div class="pk"><aside><div class="marka">${logo('#fff','#9ACD32',30)}<span class="pyk">Peyk</span></div>${MENU.map(([a,i,t])=>`<button data-tab="${a}" class="${a===secili?'on':''}">${ikon(i)}${t}${say[a]?`<span class="say">${say[a]}</span>`:''}</button>`).join('')}<button class="alta ${secili==='gecmis'?'on':''}" data-a="alt" data-id="gecmis">${ikon('list')}Canlı akış</button><button class="${secili==='gizlilik'?'on':''}" data-a="alt" data-id="gizlilik">${ikon('bilgi')}Gizlilik notu</button><button data-a="cikis">${ikon('yasak')}Çıkış yap</button></aside>
  <div class="sag-t"><div class="ust"><div><h1>${baslik}</h1><span>${alt||new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long',timeZone:'Europe/Istanbul'})}</span></div><div class="ara"><input data-k="pcq" placeholder="İş no, isim ya da telefon" value="${esc(val('pcq'))}" aria-label="Ara" autocomplete="peyk-kapali">${dg('pcara','Ara','cerceve')}${dg('alt','Yeni iş +','p','yeni')}</div></div>
  <div class="govde ${sinif}">${govde}</div></div></div>`}
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.dataset?.k==='pcq'){e.target.blur();document.querySelector('[data-a=pcara]').click()}else if(e.target.matches?.('tr.tik'))e.target.click()});
