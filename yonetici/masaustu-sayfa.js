// Bilgisayar görünümü: iş ayrıntısı, harita, yeni iş, kuryeler, kurye kartı, karne.

// 05 · iş ayrıntısı ve düzeltme (üç sütun: açık işler, harita, iş)
function pcIs(id){const o=S.siparis.find(x=>x.id===id);if(!o)return bos('İş bulunamadı.');
  const acik=['bekliyor','kabul','alindi'].includes(o.durum),d=duraklar(o),kurye=S.profil.find(p=>p.id===o.kurye),
    liste=S.siparis.filter(x=>['bekliyor','kabul','alindi'].includes(x.durum)||x.id===id).reverse(),
    yakin=acik?kuryeler().filter(k=>k.onay&&k.musait&&k.id!==o.kurye&&(o.tur!=='oncelikli'||k.arac==='motor')&&(o.arac!=='araba'||k.arac==='araba')).map(k=>({k,m:uzakKm(o,k),is:S.siparis.filter(x=>x.kurye===k.id&&suren(x)).length})).sort((a,b)=>(a.m??1e9)-(b.m??1e9)).slice(0,5):[];
  const duz=S.draft.duzAc===id?'is':S.draft.duzAc==='k'+id?'kurye':'';
  return `<div class="masa3"><div class="sutun kayar">${liste.map(x=>`<button class="card isk ${x.id===id?'secili':''}" data-a="alt" data-id="is:${x.id}"><span class="row"><small>#${x.id} · ${esc(TUR[x.tur]||'')}</small><b>${tl(x.ucret)}</b></span><b>${guzergah(x)}</b><span class="row">${durumCip(x)}<small>${x.kurye_ad?esc(x.kurye_ad):''}</small></span></button>`).join('')}</div>
  <div class="sutun"><div id="cyer" class="buyuk-harita"></div><span class="mut">Haritada kurye konumları görünür; kurye uygulaması açıkken güncellenir.</span></div>
  <div class="sutun kayar"><div class="card"><div class="row"><b class="buyuk">#${o.id}</b>${durumCip(o)}</div><span class="mut">${zaman(o.olusturma)} · ${ozet(o)}</span>${o.durum==='iptal'?row('İptal nedeni',esc(o.iptal_neden||'Belirtilmedi')):''}${noktaHtml(d)}
    ${row('Müşteri',esc(kisiAd(o.musteri)))}${row('Müşteri öder',tl(o.ucret))}${row('Komisyon',bakiyeYaz(o.komisyon))}${row('Kuryeye kalan',tl(o.ucret-o.komisyon))}${o.teslim_zamani?row('Teslim',zaman(o.teslim_zamani)):''}</div>
  <div class="card"><div class="uclu">${telBag(d[0]?.tel,'Göndereni ara','btn')}${d.length>2?d.slice(1).map((x,i)=>telBag(x.tel,'Alıcı '+(i+1)+' ara','btn')).join(''):telBag(d[1]?.tel,'Alıcıyı ara','btn')}${kurye?telBag(kurye.tel,'Kuryeyi ara','btn'):''}</div></div>
  <div class="card"><div class="row"><div><b>${esc(o.kurye&&o.kurye_ad||'Kurye atanmadı')}</b><span class="mut">${kurye?(kurye.arac==='araba'?'Araba':'Motor')+(kurye.tel?' · '+esc(kurye.tel):''):'Havuzda bekliyor'}</span></div>${gorduCip(o)}</div>
    ${acik?dg('iskurye',kurye?'Kuryeyi değiştir':'Kurye seç','',id):''}${o.kurye?ac('s:'+o.kurye,'Kuryeye mesaj','btn'):o.musteri?ac('s:'+o.musteri,'Müşteriye mesaj','btn'):''}
    ${yakin.length?`<h3>Yakındaki kuryeler</h3>${yakin.map(({k,m,is})=>`<div class="ksat">${harf(k.ad)}<div><b>${esc(k.ad)}</b><span class="mut">${m!=null?m.toFixed(1).replace('.',',')+' km · ':''}${is?is+' iş':'boşta'}</span></div>${dg('ata1',S.draft.ata1===id+'|'+k.id?'Emin?':'Ata','kucuk',id+'|'+k.id)}</div>`).join('')}`:''}</div>
  ${acik?`<div class="two">${dg('isduzen','Ücret ve adres','',id)}${o.durum!=='bekliyor'?dg('bitti','Teslim say','',id):''}</div>${dg('iptal',S.draft.iptal===id?'Emin misin? Tekrar tıkla':'İşi iptal et','kirmizi',id)}`:''}
  ${acik&&duz?`<div id="duzalan" class="duzalan">${duzenleEkran(id,duz).split('<main>')[1].replace('</main>','').replace(sonIslem(),'')}</div>`:''}</div></div>`}

// 06 · harita: açık işler solda, sayılar ve seçilen kurye üstte
function pcHarita(){const acik=S.siparis.filter(o=>['bekliyor','kabul','alindi'].includes(o.durum)).reverse(),konum=canliListe(),kur=kuryeler().filter(k=>k.onay),
    isi=k=>S.siparis.filter(x=>x.kurye===k.id&&suren(x)),yolda=kur.filter(k=>isi(k).length),gec=acik.filter(o=>o.durum==='bekliyor'&&gecikme(o)>15).length,
    k=kur.find(x=>x.id===S.draft.ksec)||yolda[0]||kur[0],i=k?isi(k):[],ko=k&&konum.find(x=>x.kurye===k.id),
    bugun=k?S.siparis.filter(o=>o.kurye===k.id&&o.durum==='teslim'&&bugunMu(o.teslim_zamani)).reduce((t,o)=>t+o.ucret-o.komisyon,0):0;
  if(S.konumlar&&!konum.length&&!acik.length)return pcBos('harita','Haritada kurye yok','Kurye çevrimiçi olup konum gönderince burada görünür.','<button class="btn p" data-tab="kurye">Kuryeleri gör</button>');
  return `<div class="tamharita"><div id="cyer"></div>
  <div class="card yuzen sol"><div class="row"><b>Açık işler</b>${chip(acik.length)}</div>${acik.map(o=>`<div class="isk"><span class="row"><small>#${o.id} · ${esc(TUR[o.tur]||'')}</small><b>${tl(o.ucret)}</b></span><b>${guzergah(o)}</b><span class="row">${durumCip(o)}<small>${o.kurye_ad?esc(o.kurye_ad):''}</small></span><div class="row">${o.durum==='bekliyor'?dg('enyakin',S.draft.yakin===o.id?'Emin misin?':'En yakına ata','p kucuk',o.id):''}${ac('is:'+o.id,o.durum==='bekliyor'?'Aç':'İzle','btn kucuk')}</div></div>`).join('')||'<span class="mut">Açık iş yok.</span>'}</div>
  <div class="yuzen ustsag"><div class="card"><b>${yolda.length}</b><small>Yolda</small></div><div class="card"><b>${kur.filter(x=>x.musait&&!yolda.includes(x)).length}</b><small>Boş</small></div><div class="card ${gec?'kirmizi-y':''}"><b>${gec}</b><small>Geciken</small></div></div>
  <div class="card yuzen altsag">${k?`<div class="ksat">${harf(k.ad)}<div><b>${esc(k.ad)}</b><span class="mut">${i.length?i.map(o=>'#'+o.id).join(' '):k.musait?'Boşta':'Molada'}${ko?' · konum '+dakika(ko.zaman):' · konum yok'}</span></div></div>${row('Bugün kazandığı',tl(bugun))}<div class="two">${telBag(k.tel,'Ara','btn p')}${ac('s:'+k.id,'Mesaj','btn')}</div>${ac('k:'+k.id,'Kurye kartı','btn')}`:'<span class="mut">Onaylı kurye yok.</span>'}
    <div class="cipsira">${kur.map(x=>`<button class="${x.id===k?.id?'on':''}" data-a="ksec" data-id="${x.id}">${esc(x.ad)}</button>`).join('')}</div></div></div>`}

// 04 · yeni iş: üç numaralı kart, sağda harita ve hız kutuları
function pcYeni(){const f=S.draft.y||{},tur=f.tur||'standart',es=eskiMusteri(),arac=tur==='oncelikli'?'motor':f.arac||'motor',
    kur=kuryeHepsi().filter(k=>k.onay&&k.musait&&(tur!=='oncelikli'||k.arac==='motor')&&(arac!=='araba'||k.arac==='araba'));
  return `<div class="yeni-pc"><div class="sutun">
    <div class="card"><h3>1 · Alım</h3><div class="two">${field('y.gtel','Gönderici telefonu','','inputmode="tel"')}${field('y.who','Firma veya kişi')}</div>${es&&f.a1!==es.adres?`<div class="yap y"><div><b>${esc(es.ad||'Daha önce aradı')}</b><span class="mut">${esc(tamAdres(es))}</span></div><button data-a="doldur">Doldur</button></div>`:''}<div class="uclu">${pick('y.a.ilce','İlçe')}${pickMah('y.a.mahalle',val('y.a.ilce'))}${field('y.a1','Adres')}</div></div>
    <div class="card"><h3>2 · Teslim</h3>${field('y.alici','Alıcı telefonu','','inputmode="tel"')}<div class="uclu">${pick('y.b.ilce','İlçe')}${pickMah('y.b.mahalle',val('y.b.ilce'))}${field('y.a2','Adres')}</div></div>
    <div class="card"><h3>3 · Araç ve kurye</h3><div class="uclu">${sec('y.arac','Araç',[['motor','Motor'],['araba','Araba']],'motor')}${sec('y.agirlik','Ağırlık',agirliklar(arac).map(k=>[k,k+' kg’a kadar']),yeniPK(tur).agirlik)}${sec('y.kurye','Kurye',[['','Havuza at'],...kur.map(k=>[k.id,esc(k.ad)])],'')}${field('y.ucret','Ücret (boşsa otomatik)','','inputmode="numeric"')}</div></div></div>
  <div class="sutun"><div id="cyer" class="orta-harita"></div><div class="hizlar">${[['oncelikli','Acil'],['standart','3 saat'],['aynigun','Aynı gün'],['ileri','İleri tarih']].map(([k,t])=>`<button class="${k===tur?'on':''}" data-a="hiz" data-id="${k}"><span>${t}</span><b>${fiyatlar[k]?tl(fiyatlar[k]):'—'}</b></button>`).join('')}</div>${tur==='ileri'?field('y.planli','Alım günü ve saati','','type="datetime-local"'):''}
    <button class="btn p" data-a="ekle">İşi oluştur · <span id="ytoplam">${toplamYaz()}</span></button><button class="btn" data-a="ekleyakin">Oluştur ve en yakına ata</button></div></div>`}

// 07 · kurye çizelgesi: bugün kim, ne zaman, hangi işte
function pcKuryeler(){const hepsi=kuryeler();if(!hepsi.length)return pcBos('kask','Henüz kurye yok','Kurye uygulamasından kayıt olanlar onayın için buraya düşer.');
  const on=hepsi.filter(k=>k.onay),simdi=Date.now(),bas=Date.parse(gunu(simdi)+'T00:00:00+03:00'),saat=t=>(Date.parse(t)-bas)/36e5,su=(simdi-bas)/36e5;
  const blok=k=>S.siparis.filter(o=>o.kurye===k.id&&o.durum!=='iptal').map(o=>{const planli=o.planli&&Date.parse(o.planli)>simdi;
    if(planli)return gunu(o.planli)===gunu(simdi)?{o,a:saat(o.planli),b:saat(o.planli)+1,s:'planli'}:null;
    const a=o.kabul_zamani||o.olusturma,b=o.teslim_zamani||(suren(o)?new Date(simdi).toISOString():a);
    return gunu(b)===gunu(simdi)?{o,a:Math.max(0,saat(a)),b:saat(b),s:suren(o)?'suren':'bitti'}:null}).filter(Boolean);
  const satirlar=on.map(k=>({k,l:blok(k)})),tum=satirlar.flatMap(x=>x.l),ilk=Math.floor(Math.min(8,...tum.map(x=>x.a))),son=Math.min(24,Math.ceil(Math.max(19,su+1,...tum.map(x=>x.b)))),yuzde=h=>(h-ilk)/(son-ilk)*100;
  const bek=S.siparis.filter(o=>o.durum==='bekliyor').reverse(),kf=S.draft.kf||'hepsi',
    bosta=k=>k.musait&&!S.siparis.some(o=>o.kurye===k.id&&suren(o)),uyan=k=>kf==='hepsi'||(kf==='musait'?k.onay&&bosta(k):kf==='borclu'?bakiye(k.id)<0:!k.onay),
    basvuru=hepsi.filter(k=>!k.onay&&uyan(k)),
    suzgec=[['hepsi','Hepsi',hepsi.length],['musait','Müsait',on.filter(bosta).length],['borclu','Borçlu',hepsi.filter(k=>bakiye(k.id)<0).length],['onay','Onay',hepsi.length-on.length]];
  return `<div class="alt-dizi">${suzgec.map(([k,t,n])=>dg('kfiltre',t+' · '+n,k===kf?'p':'',k)).join('')}${dg('alt','Kurye karnesi','','karne')}</div>${basvuru.map(k=>`<div class="card sari-k"><div class="ksat">${harf(k.ad)}<div><b>${esc(k.ad)}</b><span class="mut">Onay bekliyor · ${belgeTamam(k)?'belgeler tamam':belgeler(k).length+'/5 belge'}</span></div>${ac('k:'+k.id,'İncele','btn p kucuk')}</div></div>`).join('')}
  ${on.length?`<div class="card cizelge"><div class="satir bas"><span></span><div class="yol">${Array.from({length:son-ilk},(_,i)=>`<em style="left:${yuzde(ilk+i)}%">${String(ilk+i).padStart(2,'0')}:00</em>`).join('')}</div></div>
    ${satirlar.filter(x=>uyan(x.k)).map(({k,l})=>`<div class="satir" data-birak="${k.id}"><button class="kim" data-a="alt" data-id="k:${k.id}">${harf(k.ad)}<span><b>${esc(k.ad)}</b><small>${l.length} iş · ${bakiyeYaz(bakiye(k.id))}${k.musait?'':' · molada'}</small></span></button><div class="yol">${l.map(x=>`<button class="blok ${x.s}" style="left:${yuzde(x.a)}%;width:${Math.max(3.5,yuzde(x.b)-yuzde(x.a))}%" data-a="alt" data-id="is:${x.o.id}" title="${guzergah(x.o)}">#${x.o.id}</button>`).join('')}<i class="simdi" style="left:${yuzde(su)}%"></i></div></div>`).join('')}</div>`:''}
  <h3>Atama bekleyen · kuryenin satırına sürükle</h3><div class="surukle">${bek.map(o=>`<div class="card isk" draggable="true" data-surukle="${o.id}"><small>#${o.id}</small><b>${guzergah(o)}</b><b class="buyuk">${tl(o.ucret)}</b>${ac('is:'+o.id,'Aç','btn')}</div>`).join('')||'<span class="mut">Bekleyen iş yok.</span>'}</div>`}
const puan=id=>{const l=(S.puanlar||[]).filter(x=>x.kurye===id);return l.length?'★ '+(l.reduce((t,x)=>t+x.yildiz,0)/l.length).toFixed(1):'-'};
// çizelgeye sürükle bırak
document.addEventListener('dragstart',e=>{const k=e.target.closest?.('[data-surukle]');if(k)e.dataTransfer.setData('text/plain',k.dataset.surukle)});
document.addEventListener('dragover',e=>{if(e.target.closest?.('[data-birak]'))e.preventDefault()});
document.addEventListener('drop',async e=>{const s=e.target.closest?.('[data-birak]');if(!s)return;e.preventDefault();const id=+e.dataTransfer.getData('text/plain');
  if(!S.siparis.some(o=>o.id===id&&o.durum==='bekliyor'))return;await cagir('kurye_degistir',{p_id:id,p_kurye:s.dataset.birak},'Kurye atandı');await yukle(true);draw(true)});

// 08 · kurye kartı, 19 · kurye başvurusu
const belgeSat=(k,gorA)=>Object.entries(BELGE_AD).map(([t,ad])=>`<div class="bsat"><b>${ad}</b>${belgeler(k).some(b=>b.tur===t)?dg(gorA,'Gör','kucuk p',k.id+':'+t)+dg('belgered',S.draft.bred===k.id+':'+t?'Emin misin?':'Reddet','kucuk kirmizi',k.id+':'+t):'<span class="mut">Yüklenmedi</span>'}</div>`).join('')+ehliyetKutu(k);
function pcKurye(id){const k=S.profil.find(p=>p.id===id);if(!k)return bos('Kurye bulunamadı.');
  const arac=k.arac==='araba'?'Araba':'Motor',ara=telBag(k.tel,'Ara','btn p');
  if(!k.onay){const on=S.draft.on?.k===id?S.draft.on:null;
    return `<div class="bas-pc"><div class="sutun"><div class="card"><h3>Belgeler · ${belgeler(k).length} / 5</h3>${belgeSat(k,'bonizle')}
      ${belgeTamam(k)?dg('onayla','Kuryeyi onayla','p',id):'<span class="mut">Beş belge tamamlanınca onaylayabilirsin.</span>'}<div class="two">${ara}${ac('s:'+id,'Mesaj','btn')}</div></div>
      <div class="card">${kuryeBilgi(k)}</div><div class="card">${kuryePara(k)}</div><div class="card">${kuryeIslem(k)}</div></div>
    <div class="card onizleme"><h3>Belge önizleme</h3>${on?(on.veri.startsWith('data:application/pdf')?`<a class="btn p" download="belge.pdf" href="${on.veri}">PDF belgeyi indir</a>`:`<img src="${on.veri}" alt="${BELGE_AD[on.t]}">`):'<span class="mut">Seçilen belge burada açılır.</span>'}</div></div>`}
  const ceza=(S.birakma||[]).filter(b=>b.kurye===id&&!b.ceza_odendi&&b.ceza>0),bilgi=kuryeBilgi(k);
  return `<div class="kart-pc"><div class="card koyu-k profil">${harf(k.ad)}<b class="buyuk">${esc(k.ad)}</b><span>${arac} · ${kuryeTeslim(k)} teslimat · ${puan(id)}</span><small>${k.musait?'Müsait':'Molada'} · ${esc(k.tel||'-')}</small><span>Bakiye</span><strong>${bakiyeYaz(bakiye(id))}</strong>${ara}${ac('s:'+id,'Mesaj','btn')}${kuryeIslem(k)}</div>
  <div class="sutun"><div class="card"><h3>Belgeler · ${belgeler(k).length} / 5</h3>${belgeSat(k,'belge')}</div><div class="card"><h3>İş bırakma cezaları</h3>${ceza.map(b=>`<div class="row"><span class="mut">#${b.siparis_id} · ${tl(b.ceza)}</span>${dg('cezasil',S.draft.csil===b.id?'Emin misin?':'Cezayı sil','kucuk',b.id)}</div>`).join('')||'<span class="mut">Ceza yok.</span>'}</div></div>
  <div class="sutun"><div class="card"><h3>Bilgiler</h3>${bilgi}</div><div class="card"><h3>Bakiye ve komisyon</h3>${kuryePara(k,true)}</div></div></div>`}

// 09 · kurye karnesi
function karneVeri(){return S.profil.filter(p=>p.rol==='kurye'&&!p.silindi&&p.onay).map(k=>{const t=S.siparis.filter(o=>o.kurye===k.id&&o.durum==='teslim'),p=(S.puan||[]).filter(x=>x.kurye===k.id);
  return{k,teslim:t.length,ay:t.filter(o=>gunu(o.teslim_zamani||o.olusturma).slice(0,7)===gunu(Date.now()).slice(0,7)).length,gec:t.filter(gecKaldi).length,puan:p.length?p.reduce((x,y)=>x+y.yildiz,0)/p.length:0,oy:p.length,birak:(S.birakma||[]).filter(b=>b.kurye===k.id).length}}).sort((a,b)=>b.teslim-a.teslim)}
function pcKarne(){const l=karneVeri(),en=Math.max(1,...l.map(x=>x.teslim)),sorun=x=>(x.oy&&x.puan<3.5)||(x.teslim>=5&&x.gec/x.teslim>.2)||x.birak>=3,yildiz=x=>x.oy?'★ '+x.puan.toFixed(1)+' ('+x.oy+')':'Puan yok';
  if(!l.length)return pcBos('kask','Karne henüz boş','Onaylı kurye teslim yaptıkça sıralama burada oluşur.','<button class="btn p" data-tab="kurye">Kuryeleri gör</button>');
  return `<div class="ucluk">${l.slice(0,3).map((x,i)=>`<div class="card ilk3 ${i?'':'koyu-k'}"><div class="ksat"><strong>${i+1}</strong>${harf(x.k.ad)}<div><b>${esc(x.k.ad)}</b><span>${yildiz(x)}</span></div></div><div class="row"><span><b class="buyuk">${x.teslim}</b> teslim</span>${ac('k:'+x.k.id,'Kartı aç','btn kucuk p')}</div></div>`).join('')}</div>
  ${tablo(['Kurye','Teslim','Bu ay','Geç','Puan','Bırakma','Durum'],l.map(x=>[`<span class="ksat">${harf(x.k.ad)}<b>${esc(x.k.ad)}</b></span>`,`<span class="cbk"><b>${x.teslim}</b><i style="width:${x.teslim/en*100}%"></i></span>`,x.ay,x.gec,x.oy?'★ '+x.puan.toFixed(1):'-',x.birak,sorun(x)?'<span class="dcip kirmizi">Dikkat</span>':'<span class="dcip acik">İyi</span>']),'Kurye yok.',i=>`class="tik" data-a="alt" data-id="k:${l[i].k.id}" tabindex="0"`)}`}
