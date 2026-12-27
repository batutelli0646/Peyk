let gorulen,onceAktif,konumDenendi=false,kanitSahibi;
// teslim alanın adı ve fotoğrafı iş tamamlanana kadar telefonda saklanır
const kanitAnahtar=()=>'peyk-kanit:'+S.me.id;
function kanitSakla(){try{localStorage.setItem(kanitAnahtar(),JSON.stringify(Object.fromEntries(Object.entries(S.draft).filter(([k])=>/^(alan|foto)\d+$/.test(k)))))}catch(e){}}
function kanitOku(){if(!S.me||kanitSahibi===S.me.id)return;kanitSahibi=S.me.id;try{Object.assign(S.draft,JSON.parse(localStorage.getItem(kanitAnahtar()))||{})}catch(e){}}
function konumAl(){navigator.geolocation?.getCurrentPosition(p=>{S.konum={lat:p.coords.latitude,lon:p.coords.longitude};draw()},()=>{},{maximumAge:60000,timeout:10000})}
setInterval(()=>{if(!document.hidden&&S.konum)konumAl()},60000);
// fotoğraf küçültülür (en çok 1000 px, JPEG); girdi #app dışında durur ki ekran yenilenince kaybolmasın
let fotoGirdi;
function fotoCek(id){fotoGirdi?.remove();const g=fotoGirdi=document.createElement('input');g.type='file';g.accept='image/*';g.capture='environment';g.hidden=true;g.id='fotoGirdi';
  g.onchange=()=>{const d=g.files[0];if(!d)return;const im=new Image(),u=URL.createObjectURL(d);
    im.onload=()=>{const o=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*o);c.height=Math.round(im.height*o);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);S.draft['foto'+id]=c.toDataURL('image/jpeg',.7);kanitSakla();g.remove();draw(true)};
    im.onerror=()=>toast('Fotoğraf okunamadı');im.src=u};
  document.body.append(g);g.click()}
// yöneticinin verdiği iş, kurye o işi ekranda açtığında "görüldü" sayılır
const goruldu=new Set();
function ekrandakiIs(){if(S.alt.startsWith('is:'))return +S.alt.slice(3);
  if(surusAnda())return surusIsi()?.id;
  return !S.alt&&S.tab==='isler'&&S.sekme==='aktif'?acikIs()?.id:0}
function gorduBildir(){if(!S.me?.onay||document.visibilityState!=='visible')return;
  const o=(S.siparis||[]).find(x=>x.id===ekrandakiIs());if(!o||!o.atandi||o.gordu||o.kurye!==S.me.id)return;
  const iz=o.id+o.atandi;if(goruldu.has(iz))return;goruldu.add(iz);
  sb.rpc('kurye_gordu',{p_id:o.id}).then(r=>{if(r.error)goruldu.delete(iz)},()=>goruldu.delete(iz))}
document.addEventListener('visibilitychange',()=>{if(typeof S==='object')gorduBildir()});
const APP={ad:'kurye',tab:'ana',renk:'#3F6212',logo:['#12372A','#fff'],hos:['#12372A','#fff'],zemin:'background:#9ACD32',rozet:'KURYE',slogan:'Kendi işinin kuryesi ol.',
get nav(){return surusMod?[['ana','home','Ana'],['isler','box','İşler'],['rotam','map','Rotam'],['profil','list','Daha']]:[['ana','home','Ana'],['isler','box','İşler'],['rotam','map','Rotam'],['kazanc','wallet','Kazanç'],['profil','user','Profil']]},
kapi(){if(S.me.rol!=='kurye')return `<h1>Bu hesap kurye değil.</h1><span class="mut">Çıkış yapıp başka bir e-postayla "Kurye olarak başvur" de.</span>`;if(!S.me.onay)return onayBekle()},
async ek(){const r=await Promise.all([sb.rpc('havuz'),hepsi('birakma','id'),sb.from('kurye_bilgi').select('*'),sb.rpc('belge_ozet'),hepsi('bakiye_yukleme','id'),sb.rpc('puan_ortalamam')]);const h=r.find(x=>x.error);if(h)throw h.error;
  const[havuz,birakma,bilgi,belge,yukleme,puan]=r.map(x=>x.data);Object.assign(S,{havuz,birakma,bilgi,belge,yukleme,puan});S.sekme??='bekleyen';
  if(!konumDenendi){konumDenendi=true;konumAl()}},
async her(){const r=await sb.rpc('havuz');if(r.error)throw r.error;S.havuz=r.data},
yeni(){const is=aktifler().map(o=>o.id);for(const id of onceAktif||[])if(S.siparis.find(o=>o.id===id)?.durum==='iptal'){toast('İş #'+id+' iptal edildi');sesCal('B');navigator.vibrate&&navigator.vibrate(300)}onceAktif=is;
  const l=(S.havuz||[]).map(o=>o.id);if(gorulen&&S.me.musait&&l.some(x=>!gorulen.has(x))){toast('Yeni iş var');sesCal('K');navigator.vibrate&&navigator.vibrate(300)}gorulen=new Set([...(gorulen||[]),...l])},
haritaVerisi:()=>haritaBilgi(),
yenilendi:()=>S.me.musait?'Yenilendi · '+(S.havuz||[]).length+' açık iş':'Yenilendi · çevrimdışısın',
sonra(){gorduBildir();haritaTak();panelSonra();const sm=surusAnda();document.body.classList.toggle('surus',sm);document.body.classList.toggle('anasayfa',S.tab==='ana'&&!S.alt&&!sm);surusSigdir()},
degisti(){if(S.me)kanitSakla()},
ekran(){kanitOku();S.sekme??='bekleyen';const a=S.alt;
  if(a.startsWith('is:'))return ayrinti(+a.slice(3));
  if(a==='mesajlar')return ust('Mesajlar','Peyk destek',{geri:'data-a="geri"'})+`<main>${sohbet(S.me.id)}</main>`;
  if(a==='destek')return destekEkran();
  if(a==='istatistik')return istatistik();
  if(a==='cuzdan')return cuzdan();
  if(a==='kimlik')return kimlik();
  if(a)return ayarEkran(a)||'';
  return {ana:()=>surusAnda()?surusEkran(surusIsi()):kuryeAna(),isler:gonderiEkran,rotam:rotamEkran,kazanc:kazancEkran,profil:profilEkran}[S.tab]()},
async islem(a,id){
  if(a!=='listeal')delete S.draft.al;
  if(a==='sekme'){S.sekme=id;S.harita=false}
  else if(a==='listeal'){if(S.draft.al!==+id)S.draft.al=+id;else{delete S.draft.al;await APP.islem('basvur',id)}}
  else if(a==='surus'){surusAyarla(true);S.surus=acikIs()?.id;S.tab='ana';S.alt='';konumAl();scrollTo(0,0)}
  else if(a==='surusbit'){surusAyarla(false);S.surus=0;scrollTo(0,0)}
  else if(a==='surusayar'){surusAyarla(!surusMod);S.surus=0}
  else if(a==='adimharita'){S.adimHarita=!S.adimHarita;S.panelKucuk=false;scrollTo(0,0)}
  else if(a==='rotaac'){S.tab='isler';S.alt='';S.sekme='aktif';S.isAcik=+id;S.adimHarita=false;scrollTo(0,0)}
  else if(a==='isac'){S.isAcik=+id;S.panelKucuk=false}
  else if(a==='isliste')S.isAcik=0;
  else if(a==='secimkapat'){S.secili=0;S.kume=null}
  else if(a==='kumesec'){S.secili=+id;S.kume=null}
  else if(a==='konumum'){konumAl();if(S.konum&&kh){kh.setCenter({lat:S.konum.lat,lng:S.konum.lon});kh.setZoom(14)}else toast('Konum alınamadı: telefonun konum iznini aç')}
  else if(a==='gorunum'){S.secili=0;S.kume=null;S.harita=!S.harita;scrollTo(0,0);if(S.harita)konumAl()}
  else if(a==='donem')S.donem=id;
  else if(a==='sirala')S.sira=id;
  else if(a==='anagit'){S.alt='';if(id==='bekleyen'||id==='aktif'){S.tab='isler';S.sekme=id;S.harita=false}else S.tab=id;scrollTo(0,0)}
  else if(a==='musait'){const acik=!S.me.musait;await cagir('musaitlik',{p:acik},acik?'Çevrimiçisin':'Çevrimdışısın');if(acik)konumAl()}
  else if(a==='basvur'){const r=await cagir('basvur',{p_id:+id},'İş senin');if(!r.error){S.adimHarita=false;S.isAcik=+id;S.panelKucuk=false;S.sekme='aktif';S.alt='';S.harita=false;S.secili=0}else await yukle()}
  else if(a==='birak'){if(S.draft.birak!==+id)S.draft.birak=+id;else{delete S.draft.birak;await cagir('birak',{p_id:+id},'İş bırakıldı')}}
  else if(a==='vardim')await cagir('vardim',{p_durak:+id});
  else if(a==='cek')fotoCek(id);
  else if(a==='bitir'){const r=await cagir('durak_tamamla',{p_durak:+id,p_ad:String(val('alan'+id)),p_foto:S.draft['foto'+id]||''},'Kaydedildi');if(!r.error){delete S.draft['alan'+id];delete S.draft['foto'+id];kanitSakla()}}
  else if(a==='kaydet'){const r=await cagir('profil_guncelle',{p_ad:val('p_ad',S.me.ad),p_tel:val('p_tel',S.me.tel)},'Kaydedildi');if(!r.error){delete S.draft.p_ad;delete S.draft.p_tel}}
  else if(a==='bilgikaydet'){const eski=S.bilgi.find(x=>x.kullanici===S.me.id)||{};const r=await cagir('kurye_bilgi_kaydet',{p:{...eski,...S.draft.b}},'Kaydedildi');if(!r.error)delete S.draft.b}
  else if(a==='adressec')haritaAc({},'Adresin',r=>{koy('b.adres',[r.mahalle&&r.mahalle+' Mah.',r.adres,r.bina&&'No '+r.bina,r.kat&&'Kat '+r.kat,r.daire&&'Daire '+r.daire,r.ilce&&r.ilce+'/İstanbul'].filter(Boolean).join(', '));draw(true)});
  else if(a==='belgesec')belgeSec(id);
  else if(a==='ulasamadim'){S.draft.mesaj='Gönderi #'+id+': alıcıya ulaşamadım.';S.alt='mesajlar';scrollTo(0,0)}
  else if(a==='hesapsil'){if(!S.draft.silOnay)S.draft.silOnay=true;else{delete S.draft.silOnay;await cagir('silme_iste',{},'Hesabın silindi')}}
  else if(a==='aracsec')await cagir('kurye_arac_sec',{p_arac:id},'Kaydedildi')}};
