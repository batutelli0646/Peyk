// Duyurular (üst şerit, mesaj, zamanlama, şablonlar) ve kurye karnesi
const UYG_AD={musteri:'Müşteri uygulaması',kurye:'Kurye uygulaması'};
// uygulamanın renklerine uyan 12 hazır ikili: [ad, arka plan, yazı]
const RENKLER=[['Fıstık','#9ACD32','#12372A'],['Koyu yeşil','#12372A','#F4F4F0'],['Gece fıstık','#12372A','#9ACD32'],['Açık fıstık','#DDF0B5','#12372A'],['Krem','#E8EBDD','#12372A'],['Yaprak','#3F7D12','#FFFFFF'],
  ['Çam','#2E7D5B','#FFFFFF'],['Sarı','#F2C94C','#12372A'],['Açık sarı','#FFE9B0','#5A3B00'],['Kırmızı','#C0462B','#FFFFFF'],['Pembe uyarı','#FBE0D8','#8E2A14'],['Antrasit','#2B2F2E','#F4F4F0']];
const sablonSatiri=(u,a)=>`<div class="sablonlar">${(S.sablon||[]).filter(x=>!x.uygulama||x.uygulama===u).map(x=>`<button data-a="${a}" data-id="${x.id}">${esc(x.baslik)}</button>`).join('')}</div>`;
const dUyg=()=>S.draft.dapp||'musteri';
const panoTaslak=u=>{const p=(S.panolar||[]).find(x=>x.uygulama===u)||{},d=S.draft.pn?.[u]||{};return{uygulama:u,metin:d.metin??p.metin??'',acik:d.acik??p.acik??false,boyut:+(d.boyut??p.boyut??15),yazi:d.yazi??p.yazi??'#12372A',zemin:d.zemin??p.zemin??'#9ACD32'}};
function duyuruEkran(){const u=dUyg(),p=panoTaslak(u),k='pn.'+u+'.',m='du.'+u+'.',kisiler=S.profil.filter(x=>x.rol===u&&!x.silindi),
  l=(S.duyurular||[]).filter(d=>d.uygulama===u).slice().reverse(),bekleyen=l.filter(d=>!d.gonderildi).sort((a,b)=>Date.parse(a.planli)-Date.parse(b.planli)),giden=l.filter(d=>d.gonderildi).slice(0,10),
  kime=d=>d.kime?esc(S.profil.find(x=>x.id===d.kime)?.ad||'?'):'Herkese',
  kart=(d,zm,yazi)=>`<div class="card"><div class="row"><b>${esc(d.baslik)}</b><span class="mut">${kime(d)}</span></div><span class="mut">${esc(d.metin)}</span><span class="mut">${zm}</span>${btn('dsil',S.draft.dsil===d.id?'Emin misin?':yazi,0,d.id)}</div>`;
  return mgeri('Duyurular')+`<main><div class="secim cipler">${Object.entries(UYG_AD).map(([x,t])=>`<button class="${x===u?'on':''}" data-a="dapp" data-id="${x}">${t}</button>`).join('')}</div>
  <div class="card"><b>Mesaj gönder</b><span class="mut">Hazır şablonlar</span>${sablonSatiri(u,'sablon')}
  ${field(m+'baslik','Başlık','','maxlength="60"')}${field(m+'metin','Mesaj','','maxlength="300"')}${sec(m+'kime','Kime',[['',u==='kurye'?'Tüm kuryeler':'Tüm müşteriler'],...kisiler.map(x=>[x.id,esc((x.ad||'İsimsiz')+(x.tel?' · '+x.tel:''))])],'')}${field(m+'planli','İleri bir zamanda gitsin (boş bırakırsan hemen)','','type="datetime-local"')}
  ${btn('dgonder',S.draft.donay===u?'Emin misin? Tekrar dokun':'Gönder',1,u)}${btn('sablonekle','Şablon olarak kaydet',0,u)}</div>
  <div class="card"><b>Duyuru bandı</b><span class="mut">Ana sayfada "Merhaba" yazısının altında görünür.</span>${p.metin?seritHtml(p):''}${sablonSatiri(u,'seritsablon')}${field(k+'metin','Yazı (en çok 2 satır)',p.metin,'maxlength="120"')}${sec(k+'boyut','Yazı boyutu',[[13,'Küçük'],[15,'Orta'],[18,'Büyük'],[21,'Çok büyük']],p.boyut)}<span class="mut">Renk</span><div class="renkler12">${RENKLER.map(([ad,z,y],i)=>`<button data-a="renk" data-id="${i}" style="background:${z};color:${y}" aria-label="${ad}" aria-pressed="${p.zemin.toUpperCase()===z&&p.yazi.toUpperCase()===y}">Aa</button>`).join('')}</div>${btn('panoyayin',p.acik?'Güncelle':'Bandı yayınla',1,u)}${p.acik?btn('panokapat','Bandı kaldır',0,u):'<span class="mut">Şu an kapalı.</span>'}</div>
  ${bekleyen.length?`<b>Zamanlanan · ${bekleyen.length}</b>${bekleyen.map(d=>kart(d,'Gidecek: '+zaman(d.planli),'Vazgeç')).join('')}`:''}
  <b>Gönderilenler</b>${giden.map(d=>kart(d,zaman(d.gonderildi),'Sil')).join('')||bos('Henüz duyuru yok.')}
  <details class="card"><summary>Şablonları düzenle</summary>${(S.sablon||[]).map(x=>`<div class="row"><span>${esc(x.baslik)}</span>${btn('sablonsil',S.draft.ssil===x.id?'Emin misin?':'Sil',0,x.id)}</div>`).join('')}</details></main>`}

const oncekiSonra=APP.sonra,oncekiDegisti=APP.degisti;let ornekSure;
APP.sonra=()=>{oncekiSonra&&oncekiSonra();ornekBak()};
APP.degisti=()=>{oncekiDegisti&&oncekiDegisti();clearTimeout(ornekSure);ornekSure=setTimeout(ornekBak,500)};
async function yayinIslem(a,id){const u=dUyg();
  if(a==='dapp'){S.draft.dapp=id;delete S.draft.donay}
  if(a==='panoyayin'||a==='panokapat'){const p=panoTaslak(id);if(a==='panoyayin'&&!p.metin.trim())return toast('Duyuru yazısını yaz');const r=await cagir('pano_kaydet',{p:{...p,acik:a==='panoyayin'}},a==='panoyayin'?'Duyuru yayında':'Duyuru kaldırıldı');if(!r.error)delete S.draft.pn?.[id]}
  if(a==='sablon'){const x=S.sablon.find(s=>s.id===+id);koy('du.'+u+'.baslik',x.baslik);koy('du.'+u+'.metin',x.metin)}
  if(a==='seritsablon'){const x=S.sablon.find(s=>s.id===+id);koy('pn.'+u+'.metin',x.metin.slice(0,120))}
  if(a==='renk'){const[,z,y]=RENKLER[+id];koy('pn.'+u+'.zemin',z);koy('pn.'+u+'.yazi',y)}
  if(a==='sablonekle')await cagir('sablon_kaydet',{p_baslik:val('du.'+id+'.baslik'),p_metin:val('du.'+id+'.metin')},'Şablon kaydedildi');
  if(a==='sablonsil'){if(S.draft.ssil!==+id)S.draft.ssil=+id;else{delete S.draft.ssil;await cagir('sablon_sil',{p_id:+id},'Şablon silindi')}}
  if(a==='dgonder'){const f=S.draft.du?.[id]||{};if(!String(f.baslik||'').trim()||!String(f.metin||'').trim())return toast('Başlık ve mesaj yaz');
    if(S.draft.donay!==id){S.draft.donay=id;return}delete S.draft.donay;
    const r=await cagir('duyuru_gonder',{p:{uygulama:id,baslik:f.baslik,metin:f.metin,kime:f.kime||'',planli:f.planli?f.planli+':00+03:00':''}},f.planli?'Zamanlandı':'Gönderildi');if(!r.error)delete S.draft.du[id]}
  if(a==='dsil'){if(S.draft.dsil!==+id)S.draft.dsil=+id;else{delete S.draft.dsil;await cagir('duyuru_sil',{p_id:+id},'Kaldırıldı')}}
  if(a==='cari'){const[k,t]=id.split(':'),n=tamSayi(val('cr.tutar'));if(!(n>0))return toast('Tutar yaz');
    if(S.draft.cariOnay!==id){S.draft.cariOnay=id;return}delete S.draft.cariOnay;
    const r=await cagir('cari_islem',{p_musteri:k,p_tur:t,p_tutar:n,p_aciklama:val('cr.not')},'Cariye işlendi');if(!r.error)delete S.draft.cr}
}

// kurye karnesi: geç = acil 60 dk, diğerleri 3 saat (aynı gün 18:00) aşıldıysa
function gecKaldi(o){if(!o.teslim_zamani)return false;const t=Date.parse(o.teslim_zamani),b=Date.parse(o.planli||o.olusturma);
  if(o.tur==='aynigun')return t>Date.parse(gunu(o.planli||o.olusturma)+'T18:00:00+03:00');return t-b>(o.tur==='oncelikli'?60:180)*60000}
function karneEkran(){const l=S.profil.filter(p=>p.rol==='kurye'&&!p.silindi&&p.onay).map(k=>{const t=S.siparis.filter(o=>o.kurye===k.id&&o.durum==='teslim'),p=(S.puan||[]).filter(x=>x.kurye===k.id);
    return{k,teslim:t.length,ay:t.filter(o=>gunu(o.teslim_zamani||o.olusturma).slice(0,7)===gunu(Date.now()).slice(0,7)).length,gec:t.filter(gecKaldi).length,puan:p.length?p.reduce((x,y)=>x+y.yildiz,0)/p.length:0,oy:p.length,birak:(S.birakma||[]).filter(b=>b.kurye===k.id).length}}).sort((a,b)=>b.teslim-a.teslim);
  const sorunlu=x=>(x.oy&&x.puan<3.5)||(x.teslim>=5&&x.gec/x.teslim>.2)||x.birak>=3;
  return `<header><button class="ikon" data-a="geri" aria-label="Geri">←</button><h1 style="flex:1">Kurye karnesi</h1></header><main>${l.map(x=>`<div class="card"><div class="row"><b>${esc(x.k.ad)}</b>${sorunlu(x)?chip('Dikkat',1):''}</div>${row('Teslim',x.teslim+' · bu ay '+x.ay)}${row('Geç teslim',x.gec)}${row('Puan',x.oy?'★ '+x.puan.toFixed(1)+' ('+x.oy+')':'-')}${row('İş bırakma',x.birak)}${btn('alt','Kurye kartını aç',0,'k:'+x.k.id)}</div>`).join('')||bos('Henüz onaylı kurye yok.')}</main>`}
