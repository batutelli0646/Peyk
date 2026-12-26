// Telefon yönetici ekranları (seçilen tasarım). Bilgisayar görünümü değişmez: her biri PC.matches ise eskisine döner.
const basHarfY=ad=>`<i class="avatar">${esc(String(ad||'?').split(' ').map(x=>x[0]).slice(0,2).join('').toLocaleUpperCase('tr'))}</i>`;
const geriBas=(t,s,sag='',hedef='data-a="geri"')=>`<header><button class="ikon" ${hedef} aria-label="Geri">←</button>${sag}<div><h1>${t}</h1>${s?`<span class="sub">${s}</span>`:''}</div></header>`;
const turCip=o=>`<span class="chip tur ${o.tur}">${TUR[o.tur]||''}</span>`;

// iş panosu: dört sütun sekme olarak
const PANO=[['bekliyor','Bekliyor',o=>o.durum==='bekliyor'],['kabul','Alımda',o=>o.durum==='kabul'],['alindi','Yolda',o=>o.durum==='alindi'],['bitti','Bitti',o=>o.durum==='teslim'&&bugunMu(o.teslim_zamani)||o.durum==='iptal'&&bugunMu(o.olusturma)]];
panoEkran=function(){const s=S.draft.pano||'bekliyor',l=S.siparis.slice().reverse(),sec=PANO.find(p=>p[0]===s),liste=l.filter(sec[2]),n=S.draft.adet||20;
  const kart=o=>{const bek=o.durum==='bekliyor',dk=Math.max(0,gecikme(o));return `<div class="card isk-y"><div class="row">${turCip(o)}<span class="mut">#${o.id}</span><span class="${bek&&dk>15?'err':'mut'}">${bek?dk+' dk':DURUM[o.durum]}</span></div><b>${ilceler(o)}</b>${o.kurye&&o.kurye_ad?`<span class="mut">${esc(o.kurye_ad)}</span>`:''}<div class="row"><b class="big2">${tl(o.ucret)}</b><span class="tuslar">${bek?`<button class="ata" data-a="enyakin" data-id="${o.id}">${S.draft.yakin===o.id?'Emin misin?':'Ata'}</button>`:''}<button data-a="alt" data-id="is:${o.id}">Ayrıntı</button></span></div></div>`};
  return `<header><div><h1>İş panosu</h1></div><button class="arti" data-a="alt" data-id="yeni" aria-label="Yeni iş">+</button></header><main>${sonIslem()}<div class="sutunsec">${PANO.map(([k,t,f])=>`<button class="${k===s?'on':''}" data-a="pano" data-id="${k}">${t} <small>${l.filter(f).length}</small></button>`).join('')}</div>${liste.slice(0,n).map(kart).join('')||(s==='bekliyor'?ybos('koli','Bekleyen iş yok','Bütün işler bir kuryede. Telefonla iş gelirse buradan açabilirsin.',btn('alt','Yeni iş',1,'yeni')):bos('İş yok.'))}${liste.length>n?btn('dahafazla','Daha fazla'):''}</main>`};

// kurye karnesi: üç büyük sayı
const karnePc=karneEkran;
karneEkran=function(){if(PC.matches)return karnePc();
  const l=kuryeHepsi().filter(k=>k.onay).map(k=>{const t=S.siparis.filter(o=>o.kurye===k.id&&o.durum==='teslim'),p=(S.puan||[]).filter(x=>x.kurye===k.id);
    return{k,teslim:t.length,ay:t.filter(o=>gunu(o.teslim_zamani||o.olusturma).slice(0,7)===gunu(Date.now()).slice(0,7)).length,gec:t.filter(gecKaldi).length,puan:p.length?p.reduce((x,y)=>x+y.yildiz,0)/p.length:0,oy:p.length,birak:(S.birakma||[]).filter(b=>b.kurye===k.id).length}}).sort((a,b)=>b.teslim-a.teslim);
  const sorunlu=x=>(x.oy&&x.puan<3.5)||(x.teslim>=5&&x.gec/x.teslim>.2)||x.birak>=3,say=(v,a)=>`<span><b>${v}</b><small>${a}</small></span>`;
  return geriBas('Kurye karnesi','Teslime göre sıralı')+`<main>${l.map(x=>`<div class="card"><div class="row"><b>${esc(x.k.ad)}</b><span>${sorunlu(x)?chip('Dikkat',1):''} ${x.oy?'★ '+x.puan.toFixed(1)+' ('+x.oy+')':''}</span></div><div class="uc-say">${say(x.teslim,'teslim · bu ay '+x.ay)}${say(x.gec,'geç')}${say(x.birak,'bırakma')}</div>${btn('alt','Kurye kartını aç',0,'k:'+x.k.id)}</div>`).join('')||ybos('karne','Karne henüz boş','Onaylı kuryeler teslimat yaptıkça puanları burada oluşur.')}</main>`};

// kurye sayfası: onaylı kurye kartı ya da bekleyen başvuru
function kuryeSayfa(id){const k=S.profil.find(p=>p.id===id);if(!k)return geriBas('Kurye','')+`<main>${bos('Kurye bulunamadı.')}</main>`;
  const tel=k.tel?`<a class="btn p" href="tel:${esc(k.tel.replace(/[^\d+]/g,''))}">Ara</a>`:'',arac=k.arac==='araba'?'Araba':'Motor';
  if(!k.onay)return geriBas(esc(k.ad),arac+' · '+esc(k.tel||'-'),chip('Onay bekliyor',1))+`<main>${sonIslem()}${kuryeBelge(k)}${tel}${btn('alt','Mesaj yaz',0,'s:'+k.id)}${bolum('kb:'+k.id,'Bilgiler',kuryeBilgi(k))}${bolum('kp:'+k.id,'Para',kuryePara(k),bakiyeYaz(bakiye(k.id)),!!bakiye(k.id))}${bolum('ki:'+k.id,'Araç',kuryeIslem(k))}</main>`;
  return geriBas(esc(k.ad),arac+' · '+kuryeTeslim(k)+' teslimat',chip(k.musait?'Müsait':'Molada'))+`<main>${sonIslem()}<div class="two">${tel||'<span></span>'}${btn('alt','Mesaj yaz',0,'s:'+k.id)}</div>
  <div class="mhero"><span>Bakiye</span><b>${bakiyeYaz(bakiye(k.id))}</b></div><div class="card">${kuryePara(k)}</div>
  ${bolum('kb:'+k.id,'Bilgiler',kuryeBilgi(k),'Ad, telefon, vergi, IBAN')}${bolum('kd:'+k.id,'Belgeler',kuryeBelge(k),belgeler(k).length+' / 5')}${kuryeIslem(k)}</main>`}

// canlı akış: işlerde olanlar ve yönetici işlemleri tek zaman çizgisinde
function akisEkran(){const l=[],ek=(z,ik,a,b,tus='',r='')=>z&&l.push({z:Date.parse(z),ik,a,b,tus,r});
  const ac=(h,t)=>`<button data-a="alt" data-id="${h}">${t}</button>`;
  for(const o of S.siparis.slice(-60)){const ilce=ilceler(o);
    if(!(S.islemler||[]).some(x=>!x.geri&&String(x.metin).endsWith('#'+o.id)&&String(x.metin).startsWith('İş oluşturuldu')))ek(o.olusturma,'belge','Yeni iş #'+o.id,ilce+' · '+tl(o.ucret),ac('is:'+o.id,'Gör'));
    ek(o.kabul_zamani,'tik',esc(o.kurye_ad||'Kurye')+' işi aldı','#'+o.id+' · '+ilce);
    if(o.durum==='teslim')ek(o.teslim_zamani,'tik','#'+o.id+' teslim edildi',ilce,ac('is:'+o.id,'Fotoğraf ve ayrıntı'));
    if(o.durum==='bekliyor'&&gecikme(o)>=15)ek(new Date().toISOString(),'uyari','#'+o.id+' hâlâ alınmadı',gecikme(o)+' dakika oldu',ac('is:'+o.id,'Ata'),'k')}
  for(const k of kuryeHepsi().filter(k=>!k.onay))ek(k.olusturma,'mesaj','Yeni kurye kaydı',esc(k.ad)+(belgeTamam(k)?' · belgeler hazır':''),ac('k:'+k.id,'İncele'));
  for(const d of(S.duyurular||[]).filter(d=>d.gonderildi))ek(d.gonderildi,'mesaj','Duyuru gönderildi',esc(d.baslik));
  for(const x of S.islemler||[])ek(x.zaman,/₺|Cari|Fiyat|indirim|Bakiye/i.test(x.metin)?'para':'belge',esc(bitisik(x.metin)),x.geri?'Geri alındı':'Yönetici işlemi',x.geri?'':`<button data-a="gerial" data-id="${x.islem}">${S.draft.gerial===x.islem?'Emin misin?':'Geri al'}</button>`);
  const n=S.draft.akis||40,s=l.sort((a,b)=>b.z-a.z);
  return geriBas('Canlı akış','',chip('● canlı'))+`<main><div class="akis">${s.slice(0,n).map(x=>`<div class="olay ${x.r}"><time>${gunu(x.z)===gunu(Date.now())?new Date(x.z).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'}):new Date(x.z).toLocaleDateString('tr-TR',{day:'numeric',month:'short',timeZone:'Europe/Istanbul'})}</time><i>${ysim(x.ik,18)}</i><div><b>${x.a}</b><span class="mut">${x.b}</span>${x.tus}</div></div>`).join('')||ybos('standart','Henüz hareket yok','Yeni işler ve yaptığın işlemler burada sırayla görünür.')}</div>${s.length>n?btn('akisdaha','Daha eskiler'):''}</main>`}
const gizlilikEkran=()=>geriBas('Gizlilik ve<br>veri güvenliği','Taslak metin')+`<main>${metinKarti(METIN.yonetici)}</main>`;

const telYeniEkran=APP.ekran,telYeniIslem=APP.islem;
APP.ekran=()=>{if(!PC.matches){const a=S.alt;
    if(a.startsWith('k:'))return kuryeSayfa(a.slice(2));
    if(a==='gecmis')return akisEkran();
    if(a==='gizlilik')return gizlilikEkran()}
  const h=telYeniEkran();return !PC.matches&&S.tab==='ayar'&&!S.alt?h.replace('<h1>Ayarlar</h1>','<h1>Fiyat ayarları</h1>'):h};
APP.islem=async(a,id)=>{
  if(a==='pano'){S.draft.pano=id;return}
  if(a==='akisdaha'){S.draft.akis=(S.draft.akis||40)+40;return}
  return telYeniIslem(a,id)};
