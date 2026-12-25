// Bilgisayar görünümü: operasyon, kuryeler, müşteriler, komisyon, raporlar ve yönlendirme
function pcOperasyon(){const acik=S.siparis.filter(o=>['bekliyor','kabul','alindi'].includes(o.durum)).reverse(),konum=canliListe();
  return `<div class="ops"><div class="sutun"><b>Açık işler · ${acik.length}</b>${acik.map(o=>`<div class="card"><div class="row"><b>#${o.id} · ${tl(o.ucret)}</b>${durumCip(o)}</div><span class="mut">${guzergah(o)}${o.kurye_ad?' · '+esc(o.kurye_ad):''}</span><div class="two">${btn('alt','Ayrıntı',0,'d:'+o.id)}${btn('alt','Kurye ata',0,'is:'+o.id)}</div></div>`).join('')||bos('Açık iş yok.')}</div>
  <div><div id="cyer"></div><span class="mut">Konum, kuryenin uygulaması açıkken ve üzerinde iş varken güncellenir.</span></div>
  <div class="sutun"><b>Kuryeler</b>${kuryeler().filter(k=>k.onay).map(k=>{const i=konum.findIndex(x=>x.kurye===k.id),is=S.siparis.filter(o=>o.kurye===k.id&&['kabul','alindi'].includes(o.durum)).length;return `<div class="card"><div class="row"><b>${i>=0?i+1+'. ':''}${esc(k.ad)}</b>${chip(is?is+' iş':k.musait?'Müsait':'Molada',!k.musait&&!is)}</div><span class="mut">${esc(k.tel||'-')}${i>=0?' · konum '+dakika(konum[i].zaman):''}</span>${btn('alt','Kurye kartı',0,'k:'+k.id)}</div>`}).join('')||bos('Onaylı kurye yok.')}</div></div>`}

const puan=id=>{const l=(S.puanlar||[]).filter(x=>x.kurye===id);return l.length?'★ '+(l.reduce((t,x)=>t+x.yildiz,0)/l.length).toFixed(1):'-'};
function pcKuryeler(){return tablo(['Kurye','Telefon','Araç','Durum','Teslimat','Puan','Bakiye',''],kuryeler().map(k=>[`<b>${esc(k.ad)}</b>`,esc(k.tel||'-'),k.arac==='araba'?'Araba':'Motor',chip(!k.onay?'Onay bekliyor':k.musait?'Müsait':'Molada',!k.onay),S.siparis.filter(o=>o.kurye===k.id&&o.durum==='teslim').length,puan(k.id),bakiyeYaz(bakiye(k.id)),ac('k:'+k.id,'Aç')]),'Henüz kurye başvurusu yok.')}
function pcBelge(){const l=kuryeler().filter(k=>!k.onay);return `<span class="mut">${l.length} başvuru onay bekliyor.</span><main>${l.map(kuryeKart).join('')||bos('Bekleyen başvuru yok.')}</main>`}

function pcMusteriler(){const q=String(val('mara')).toLocaleLowerCase('tr'),hepsi=S.profil.filter(p=>p.rol==='musteri'&&!p.silindi),l=hepsi.filter(p=>!q||(p.ad+' '+p.tel).toLocaleLowerCase('tr').includes(q)),n=S.draft.adet||50;
  const borc=i=>S.siparis.filter(o=>o.musteri===i&&o.veresiye&&o.durum==='teslim'&&!o.tahsil_zamani);
  return `${S.isletme.length?`<b>İşletmeler</b>${tablo(['Unvan','Vergi no','Vergi dairesi','Durum','Tahsil edilecek',''],S.isletme.map(i=>{const b=borc(i.kullanici);return[esc(i.unvan),esc(i.vergi_no),esc(i.vergi_dairesi||'-'),chip({bekliyor:'Bekliyor',onayli:'Onaylı',red:'Reddedildi'}[i.durum],i.durum!=='onayli'),b.length||cariEk(i.kullanici)?tl(b.reduce((t,o)=>t+o.ucret,0)+cariEk(i.kullanici))+' ('+b.length+' iş)':'-',`${i.durum==='bekliyor'?`<button data-a="isonay" data-id="${i.kullanici}">Onayla</button> <button data-a="red" data-id="${i.kullanici}">Reddet</button>`:i.durum==='onayli'?`<button data-a="red" data-id="${i.kullanici}">Onayı kaldır</button>`:''} ${b.length?`<button data-a="tahsilis" data-id="${i.kullanici}">${S.draft.tahsil===i.kullanici?'Emin misin?':'Ödeme alındı'}</button>`:''}`]}),'')}`:''}
  <b>Müşteriler · ${hepsi.length}</b><div class="suz">${field('mara','Ad veya telefon')}<button class="btn" data-a="ara">Süz</button></div>${tablo(['Ad','Telefon','Gönderi','Toplam ücret','Özel indirim',''],l.slice(0,n).map(p=>{const s=S.siparis.filter(o=>o.musteri===p.id&&o.durum==='teslim');return[esc(p.ad||'İsimsiz'),esc(p.tel||'-'),S.siparis.filter(o=>o.musteri===p.id).length,tl(s.reduce((t,o)=>t+o.ucret,0)),p.ozel_kalan>0?(p.ozel_yuzde?'%'+p.ozel_yuzde:tl(p.ozel_tutar))+' · '+p.ozel_kalan+' gönderi':'-',ac('m:'+p.id,'İndirim')]}),'Müşteri bulunamadı.')}${l.length>n?btn('dahafazla','Daha fazla göster'):''}`}

function pcKomisyon(){const ay=gunu(Date.now()).slice(0,7),bu=S.siparis.filter(o=>o.durum==='teslim'&&o.teslim_zamani&&gunu(o.teslim_zamani).startsWith(ay)),k=kuryeler().map(x=>({...x,b:bakiye(x.id),is:bu.filter(o=>o.kurye===x.id)}));
  const topla=(l,f)=>l.reduce((t,x)=>t+f(x),0),isl=S.siparis.filter(o=>o.veresiye&&o.durum==='teslim'&&!o.tahsil_zamani);
  return `<div class="kutu4">${sayac('Bu ay komisyon',bakiyeYaz(topla(bu,o=>o.komisyon)),bu.length+' teslim')}${sayac('Kuryelerden alacak',tl(-topla(k.filter(x=>x.b<0),x=>x.b)),k.filter(x=>x.b<0).length+' kurye')}${sayac('Kuryelere borç',tl(topla(k.filter(x=>x.b>0),x=>x.b)),k.filter(x=>x.b>0).length+' kurye')}${sayac('İşletmelerden alacak',tl(topla(isl,o=>o.ucret)),isl.length+' iş')}</div>
  ${tablo(['Kurye','Bu ay iş','Bu ay ciro','Bu ay komisyon','Bakiye',''],k.map(x=>[esc(x.ad),x.is.length,tl(topla(x.is,o=>o.ucret)),bakiyeYaz(topla(x.is,o=>o.komisyon)),chip(bakiyeYaz(x.b),x.b<0),ac('k:'+x.id,'Bakiye işle')]),'Kurye yok.')}`}

function pcRapor(){const l=S.siparis,gunler=gunluk(g=>l.filter(o=>gunu(o.olusturma)===g).length,14),ilk=gunler[0].g,son=l.filter(o=>gunu(o.olusturma)>=ilk),t=son.filter(o=>o.durum==='teslim'),iptal=son.filter(o=>o.durum==='iptal').length,m=Math.max(1,...gunler.map(x=>x.v));
  const sure=t.filter(o=>o.teslim_zamani&&!o.planli).map(o=>(Date.parse(o.teslim_zamani)-Date.parse(o.olusturma))/60000),ilce={};
  for(const o of son){const a=duraklar(o)[0]?.ilce;if(a)ilce[a]=(ilce[a]||0)+1}
  return `<span class="mut">Son 14 gün</span><div class="kutu4">${sayac('Gelen iş',son.length,'')}${sayac('Teslim',t.length,tl(t.reduce((x,o)=>x+o.ucret,0))+' ciro')}${sayac('Ortalama teslim süresi',sure.length?Math.round(sure.reduce((a,b)=>a+b,0)/sure.length)+' dk':'-','siparişten teslime')}${sayac('İptal oranı',son.length?'%'+Math.round(iptal*100/son.length):'-',iptal+' iptal')}</div>
  <div class="iki"><div class="card"><b>Günlük iş sayısı</b><div class="sutunlar">${gunler.map(x=>`<div><b>${x.v||''}</b><i style="height:${x.v/m*80}%"></i>${x.g.slice(8)}.${x.g.slice(5,7)}</div>`).join('')}</div></div><div class="card"><b>En yoğun alım ilçeleri</b>${Object.entries(ilce).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([a,n])=>row(esc(a),n)).join('')||'<span class="mut">Henüz veri yok.</span>'}</div></div>`}

const seritli=()=>`<div class="serit">${sonIslem()}</div>`;
const telEkran=APP.ekran,telIslem=APP.islem;
APP.ekran=()=>{
  if(PC.matches&&S.alt==='musteriler'){S.tab='musteri';S.alt=''}
  if(PC.matches&&S.alt==='harita'){S.tab='operasyon';S.alt=''}
  if(!PC.matches&&!TEL_SEKME.includes(S.tab)){S.tab='ozet'}
  if(PC.matches)S.tab={harita:'operasyon',para:'komisyon',rakam:'rapor'}[S.tab]||S.tab;
  const a=S.alt,ozel=a.startsWith('d:')?siparisAyrinti(+a.slice(2)):a.startsWith('k:')?(k=>geri('Kurye')+`<main>${sonIslem()}${k?kuryeKart(k):bos('Kurye bulunamadı.')}</main>`)(S.profil.find(p=>p.id===a.slice(2))):a==='ara'?pcArama():null;
  if(!PC.matches)return ozel??telEkran();
  if(ozel!==null)return pcKabuk(ozel,a.startsWith('k:')?'dar':'');
  if(a)return pcKabuk(telEkran(),'dar');
  const sayfa={ozet:pcOzet,operasyon:pcOperasyon,siparisler:pcSiparisler,kurye:pcKuryeler,musteri:pcMusteriler,komisyon:pcKomisyon,rapor:pcRapor}[S.tab];
  if(sayfa)return pcKabuk(seritli()+sayfa());
  if(S.tab==='belge')return pcKabuk(seritli()+pcBelge(),'izgara');
  return pcKabuk(telEkran(),{atama:'yeni',ayar:'ayar'}[S.tab]||'izgara');
};
APP.islem=async(a,id)=>{
  if(a==='suz'){S.draft.suz=id;return}
  if(a==='pcara'){if(String(val('pcq')).trim()){S.alt='ara';scrollTo(0,0)}return}
  return telIslem(a,id);
};
// operasyon ekranı açıkken kurye konumları 10 saniyede bir yenilenir
let pcKonum=0;
async function pcKonumOku(){if(!S.me||!PC.matches||!['ozet','operasyon'].includes(S.tab)||S.alt||document.hidden||Date.now()-pcKonum<9000)return;pcKonum=Date.now();const r=await sb.rpc('yonetici_konumlar');if(!r.error){S.konumlar=r.data;draw()}}
setInterval(pcKonumOku,1000);
