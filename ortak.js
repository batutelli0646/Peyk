const sb=supabase.createClient('https://grnzhacpmmrorotxroie.supabase.co','sb_publishable_nubrTZI16fgVsFBXcC_HYg_sDM-ZMJS',{auth:{storageKey:'peyk-'+APP.ad+'-oturum'},
  // yanıt vermeyen istek yenilemeyi sonsuza kadar kilitlemesin
  global:{fetch:(u,o)=>fetch(u,{...o,signal:o?.signal||AbortSignal.timeout(30000)})}});
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tl=n=>Math.round(n).toLocaleString('tr-TR')+'₺';
const BOS={profil:[],siparis:[],durak:[],mesaj:[],isletme:[],indirim:[]};
const S={tab:APP.tab,alt:'',draft:{},me:null,oturum:null,ilce:[],ayar:null,kayit:false,hata:'',...BOS};
const al=k=>k.split('.').reduce((o,p)=>o?.[p],S.draft);
const koy=(k,v)=>{const p=k.split('.'),son=p.pop();let o=S.draft;for(const x of p)o=o[x]??={};o[son]=v};
const val=(k,d='')=>al(k)??d;
const field=(k,l,d='',x='')=>`<label>${l}<input data-k="${k}" value="${esc(val(k,d))}" ${x} ${x.includes('autocomplete')?'':'autocomplete="peyk-kapali"'}></label>`;
const pick=(k,l,d='')=>`<label>${l}<select data-k="${k}" autocomplete="peyk-kapali"><option value="">İlçe seç</option>${S.ilce.filter(i=>!['Levent','Maslak'].includes(i.ad)).map(i=>`<option ${val(k,d)===i.ad?'selected':''}>${i.ad}</option>`).join('')}</select></label>`;
const MAH={};
fetch('../mahalle.json').then(r=>r.json()).then(j=>{for(const k in j)MAH[k]=j[k].split('|');if(S.me)draw(true)}).catch(()=>{});
const pickMah=(k,ilce)=>`<label>Mahalle<select data-k="${k}" autocomplete="peyk-kapali"><option value="">${ilce?'Mahalle seç':'Önce ilçe seç'}</option>${(MAH[ilce]||[]).map(m=>`<option ${val(k)===m?'selected':''}>${esc(m)}</option>`).join('')}</select></label>`;
const mahEkle=(mahalle,adres)=>mahalle?mahalle+' Mah., '+String(adres||'').trim():String(adres||'').trim();
const sec=(k,l,liste,d)=>`<label>${l}<select data-k="${k}" autocomplete="peyk-kapali">${liste.map(([v,t])=>`<option value="${v}" ${String(val(k,d))===String(v)?'selected':''}>${t}</option>`).join('')}</select></label>`;
const onay=(k,l)=>`<label class="tik"><input type="checkbox" data-k="${k}" ${val(k,false)?'checked':''}>${l}</label>`;
const btn=(a,t,p,id='')=>`<button class="btn ${p?'p':''}" data-a="${a}" data-id="${id}">${t}</button>`;
const chip=(t,w)=>`<span class="chip ${w?'w':''}">${t}</span>`;
const row=(a,b)=>`<div class="row"><span class="mut">${a}</span><b style="text-align:right">${b}</b></div>`;
const steps=n=>`<div class="steps">${[0,1,2,3].map(i=>`<span class="${i<n?'on':''}"></span>`).join('')}</div>`;
const bos=t=>`<div class="card mut">${t}</div>`;
const DURUM={bekliyor:'Atama bekliyor',kabul:'Kurye alıma gidiyor',alindi:'Paket yolda',teslim:'Teslim edildi',iptal:'İptal'};
const logo=(c,a,s)=>`<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><path d="M18 8h38a30 30 0 0 1 0 60H40V46h16a8 8 0 0 0 0-16H18z" fill="${c}"/><path d="M18 30L40 46v46L18 76z" fill="${a}"/></svg>`;
const head=(t,s)=>`<header><div><h1>${t}</h1><span class="sub">${s}</span></div>${logo(APP.logo[0],APP.logo[1],38)}</header>`;
const TUR={standart:'3 saat',oncelikli:'Acil 60 dk',aynigun:'Aynı gün',ileri:'İleri tarih'};
const zaman=t=>t?new Date(t).toLocaleString('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'}):'';
const duraklar=o=>S.durak.filter(d=>d.siparis_id===o.id).map(d=>d.tel||!S.gizli?.[d.id]?d:{...d,tel:S.gizli[d.id]}).sort((a,b)=>a.sira-b.sira);
// kurye bakiyesi (sunucudaki bakiye() ile aynı hesap)
const bakiye=k=>(S.yukleme||[]).filter(y=>y.kurye===k).reduce((t,y)=>t+y.tutar,0)+S.siparis.filter(o=>o.kurye===k).reduce((t,o)=>t+(o.veresiye?(o.durum==='teslim'?o.ucret-o.komisyon:0):(['kabul','alindi','teslim'].includes(o.durum)&&!o.komisyon_odendi&&(o.komisyon>0||o.durum==='teslim')?-o.komisyon:0)),0)-(S.birakma||[]).filter(b=>b.kurye===k&&!b.ceza_odendi).reduce((t,b)=>t+(b.ceza||0),0);
const bakiyeYaz=n=>(n<0?'−':'')+tl(Math.abs(n));
const tamAdres=d=>[d.adres,d.bina&&'No '+d.bina,d.kat&&'Kat '+d.kat,d.daire&&'Daire '+d.daire,d.ilce].filter(Boolean).join(', ');
const rota=(o,ek)=>`<div class="rota">${duraklar(o).map(d=>`<div class="${d.bitis?'bitti':''}"><b>${esc(tamAdres(d))}</b>${d.ad?`<span class="mut">${esc(d.ad)}</span>`:''}${d.talimat?`<span class="mut">Not: ${esc(d.talimat)}</span>`:''}${d.bitis?`<span class="chip">${d.sira?'Teslim':'Alındı'}: ${zaman(d.bitis)}</span>${kanit(d)}`:d.varis?`<span class="chip w">Kurye adreste: ${zaman(d.varis)}</span>`:''}${ek?ek(d,o):''}</div>`).join('')}</div>`;
const kanit=d=>d.teslim_alan?`<span>${d.sira?'Teslim alan':'Teslim eden'}: <b>${esc(d.teslim_alan)}</b></span><button class="btn" data-a="foto" data-id="${d.id}">Fotoğrafı gör</button>`:'';
async function fotoGoster(id){const{data,error}=await sb.rpc('foto_getir',{p_durak:+id});if(error||!data)return toast('Fotoğraf açılamadı');const e=document.createElement('button');e.id='foto';e.setAttribute('aria-label','Kapat');const i=new Image();i.src=data;i.alt='Teslimat fotoğrafı';e.append(i,'Kapatmak için dokun');e.onclick=ev=>{ev.stopPropagation();e.remove()};document.body.append(e)}
const ozet=o=>[TUR[o.tur],o.arac==='araba'?'Araba':'Motor',o.agirlik+' kg',o.icerik,o.yukleme&&'Yükleme/boşaltma',o.guvence>0&&'Güvenceli',o.planli&&'Randevu '+zaman(o.planli)].filter(Boolean).map(esc).join(' · ');
const kart=(o,x='')=>`<div class="card"><div class="row"><b class="big2">${tl(o.ucret)}</b><span class="mut">No. ${o.id}</span></div><div class="row">${chip(o.durum==='teslim'&&o.teslim_zamani?'Teslim: '+zaman(o.teslim_zamani):DURUM[o.durum],o.durum==='bekliyor')}<span class="mut">${esc(o.kurye_ad||'')}</span></div>${rota(o)}<span class="mut">${ozet(o)}</span>${x}</div>`;
const I={duyuru:'M3 10v4h4l6 5V5l-6 5H3zM17 8.5a5 5 0 0 1 0 7',ara:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',plus:'M12 5v14M5 12h14',map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',wallet:'M3 7h18v13H3zM3 7V4h13v3M16 13.5h.1',box:'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10',chat:'M4 4h16v12H9l-5 4z',grafik:'M5 20V11M12 20V4M19 20v-6',kart:'M3 5h18v14H3zM8 11a2 2 0 1 0 0-.1M6 16c1-2 3-2 4 0M14 10h4M14 14h4',yasak:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6 6l12 12',bilgi:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.500v.1',isyeri:'M4 21V8l8-5 8 5v13zM9 21v-6h6v6',davet:'M4 8h16v13H4zM4 13h16M12 8v5M12 8C9 8 7 6 8 4.500s4 0 4 3.500c0-3.500 3-5 4-3.500s-1 3.500-4 3.500',ayar:'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4'};
const ikon=k=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const geri=t=>`<header><button class="ikon" data-a="geri" aria-label="Geri">←</button><h1 style="flex:1">${t}</h1></header>`;
const nav=()=>`<nav>${APP.nav.map(([k,i,t])=>`<button data-tab="${k}" style="${k===S.tab?`color:${APP.renk};font-weight:800`:''}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${I[i]}"/></svg>${t}</button>`).join('')}${APP.navEk?APP.navEk():''}</nav>`;
function toast(t){const m=$('msg');m.textContent=t;m.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>m.style.display='none',3000)}
const HATA={'Invalid login credentials':'E-posta veya şifre yanlış','User already registered':'Bu e-posta zaten kayıtlı, giriş yap','Email not confirmed':'E-posta onayı açık kalmış: Supabase ayarını kapat'};
const bitisik=t=>String(t).replace(/(\d) ₺/g,'$1₺');
const cevir=e=>HATA[e.message]||(/fetch/i.test(e.message)?'Bağlantı yok':bitisik(e.message));

function giris(){const g=APP.giris&&APP.giris();if(g)return g;return !APP.tekGiris?kayitEkran():`<div class="welcome" style="${APP.zemin||''}"><div class="row"><h1 style="font-size:28px"><span class="pyk">Peyk</span></h1>${APP.rozet?chip(APP.rozet):''}</div><div style="display:flex;justify-content:center">${logo(APP.hos[0],APP.hos[1],130)}</div><h1>${APP.slogan}</h1>
${S.kayit?field('ad','Ad'):''}${field('eposta','E-posta','','type="email" autocomplete="email"')}${field('sifre','Şifre (en az 6 karakter)','',`type="password" autocomplete="${S.kayit?'new-password':'current-password'}"`)}
${S.hata?`<div class="err">${esc(S.hata)}</div>`:''}<button class="btn" style="background:#12372A;color:#fff;border-color:#12372A" data-a="giris">${S.kayit?'Kayıt ol':'Giriş yap'}</button></div>`}

let son='';
function draw(zorla){
  let h;
  if(!S.oturum)h=giris();
  else if(!S.me)h=`<div class="welcome">${S.hata?`<div class="err">${esc(S.hata)}</div>`:'<span>Yükleniyor…</span>'}${btn('cikis','Çıkış yap')}</div>`;
  else if(S.me.silindi)h=`<div class="welcome"><h1>Hesabın silindi</h1><span>Bu hesapla işlem yapılamaz.</span>${btn('cikis','Çıkış yap')}</div>`;
  else if(!APP.tekGiris&&(S.me.sartlar===null||S.me.sartlar&&!(S.me.sartlar_surum>=SARTLAR_SURUMU)))h=sartKapisi();
  else{const kapi=APP.kapi&&APP.kapi();h=kapi?`<div class="welcome">${kapi}${btn('yenile','Yeniden kontrol et',1)}${btn('cikis','Çıkış yap')}</div>`:(window.duyuruEkle?duyuruEkle(APP.ekran()):APP.ekran())+nav()}
  if(h===son)return;
  const e=document.activeElement;if(!zorla&&e&&/INPUT|SELECT|TEXTAREA/.test(e.tagName)&&e.type!=='checkbox')return;
  son=h;$('app').innerHTML=h;APP.sonra&&APP.sonra();
}
let yukluyor=null;
// sunucu tek seferde en çok 1000 satır verir: hepsi parça parça okunur
async function hepsi(tablo,sirala){let l=[];for(let i=0;;i+=1000){const r=await sb.from(tablo).select('*').order(sirala).range(i,i+999);if(r.error)return r;l=l.concat(r.data);if(r.data.length<1000)return{data:l}}}
// Açılışta, kendi işleminden sonra ve 5 dakikada bir her şey; arada yalnız değişen kayıtlar okunur
const CANLI=['profil','siparis','durak','mesaj'];
let sonTam=0;
async function degisenler(){
  const r=await Promise.all(CANLI.map(n=>{const iz=S[n].reduce((t,x)=>x.degisti>t?x.degisti:t,'');
    // 15 sn geriden okunur ki geç biten işlemler kaçmasın
    return sb.from(n).select('*').gt('degisti',iz?new Date(Date.parse(iz)-15000).toISOString():'1970-01-01').order('id').range(0,999)}));
  const hata=r.find(x=>x.error);if(hata)throw hata.error;
  if(!S.oturum)return[];
  return CANLI.filter((n,i)=>{const m=new Map(S[n].map(x=>[x.id,x]));let yeni=false;
    for(const x of r[i].data)if(m.get(x.id)?.degisti!==x.degisti){m.set(x.id,x);yeni=true}
    if(yeni)S[n]=[...m.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);return yeni});
}
// Aynı anda tek okuma: arka plan turu atlanır, işlem sonrası okuma sırasını bekler
async function yukle(tam){
  if(!S.oturum||(yukluyor&&!tam))return;
  while(yukluyor)await yukluyor;
  yukluyor=oku(tam);
  try{await yukluyor}finally{yukluyor=null}
}
async function oku(tam){
  try{
    let degisen=null;
    if((tam==='hizli'||(!tam&&Date.now()-sonTam<300000))&&S.me)degisen=await degisenler();
    // profil değiştiyse (onay, bakiye, başvuru) yan tablolar için tam okuma
    if(degisen&&!degisen.includes('profil')){
      if(APP.ek&&(tam==='hizli'||degisen.includes('siparis')))await APP.ek();else if(APP.her)await APP.her();
      if(degisen.length){const onceki=S.me;if(onceki&&APP.yeni)APP.yeni()}else if(APP.her&&APP.yeni)APP.yeni();
    }else{
      const t=[['profil','id'],['siparis','id'],['durak','id'],['ilce','ad'],['ayar','id'],['mesaj','id'],['isletme','kullanici'],['indirim','kod']];
      // ana tablolar, yan tablolar ve bildirim durumu aynı anda okunur
      const[r]=await Promise.all([Promise.all(t.map(([n,o])=>hepsi(n,o))),APP.ek&&APP.ek(),window.aboneMi&&aboneMi()]);
      const hata=r.find(x=>x.error);if(hata)throw hata.error;
      if(!S.oturum)return;
      const[p,s,d,i,a,m,is,ind]=r.map(x=>x.data);
      Object.assign(S,{profil:p,siparis:s,durak:d,ilce:i,ayar:a[0],mesaj:m,isletme:is,indirim:ind});
      sonTam=Date.now();
      const onceki=S.me;S.me=p.find(x=>x.id===S.oturum.user.id)||null;S.hata=S.me?'':'Profil bulunamadı: kurulum metni kayıttan önce çalıştırılmalı.';
      if(onceki&&APP.yeni)APP.yeni();
    }
    if(window.duyuruOku)await duyuruOku(tam===true);
  }catch(e){S.hata=/does not exist|schema cache|Could not find/i.test(e.message)?'Veritabanı güncellemesi bekleniyor: birkaç dakika sonra tekrar dene.':'Sunucuya ulaşılamadı: '+cevir(e);if(S.me)toast(S.hata)}
  finally{draw()}
}
// Bu işlemlerden sonra yalnız değişenler okunup ekran hemen güncellenir; tam okuma arkadan gelir.
// İş alma/bırakma gibi görünen kayıtları değiştirenler ve ayar işlemleri tam okumayı bekler.
const HIZLI=['ulasilamadi','vardim_konum','yeni_gonderi','iptal_et','vardim','durak_tamamla','mesaj_gonder','puan_ver','adres_kaydet','adres_sil','tekrar_ekle','tekrar_sil','musaitlik','belge_yukle','kurye_arac_sec','kurye_bilgi_kaydet'];
async function cagir(ad,p,ok){const{data,error}=await sb.rpc(ad,p);if(error){toast(cevir(error));return{error}}if(ok)toast(ok);
  const h=HIZLI.includes(ad);await yukle(h?'hizli':true);draw(true);if(h)yukle(true);return{data}}

// iPhone'da basılma animasyonu (:active) ancak dokunma dinleyicisi varken çalışır
document.addEventListener('touchstart',()=>{},{passive:true});
let mesgul=false;
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tab){S.tab=d.tab;S.alt='';draw(true);scrollTo(0,0);return}
  if(!d.a||mesgul)return;mesgul=true;b.disabled=true;
  try{
    if(d.a.startsWith('k-'))await kayitIslem(d.a);
    else if(d.a==='mod'){S.kayit=!S.kayit;S.hata=''}
    else if(d.a==='giris'){
      const email=val('eposta').trim(),password=val('sifre');
      if(!email||password.length<6){S.hata='E-posta ve en az 6 karakterlik şifre yaz';return}
      if(S.kayit&&!val('ad').trim()){S.hata='Adını yaz';return}
      const{data,error}=S.kayit?await sb.auth.signUp({email,password,options:{data:{ad:val('ad').trim(),tel:val('tel').trim(),rol:APP.ad==='kurye'?'kurye':'musteri'}}}):await sb.auth.signInWithPassword({email,password});
      if(error){S.hata=cevir(error);return}
      if(!data.session){S.hata='E-posta onayı açık: Supabase’de "Confirm email" ayarını kapatıp giriş yap.';S.kayit=false;return}
      S.oturum=data.session;S.hata='';S.draft={};draw(true);await yukle();
    }
    else if(d.a==='cikis'&&!APP.tekGiris&&!S.cikisOnay){S.cikisOnay=true;toast('Geri girmek için e-posta bağlantısı gerekir. Çıkmak için tekrar dokun');setTimeout(()=>S.cikisOnay=false,5000)}
    else if(d.a==='cikis'){if(window.bildirimKapat)await bildirimKapat();S.cikisOnay=false;S.ekranK='';await sb.auth.signOut();Object.assign(S,{oturum:null,me:null,draft:{},tab:APP.tab,alt:'',hata:''},BOS)}
    else if(d.a==='yenile'){toast('Yenileniyor…');while(yukluyor)await new Promise(r=>setTimeout(r,200));
      const onceki=sonTam;await yukle(true);if(sonTam!==onceki)toast(APP.yenilendi?APP.yenilendi():'Yenilendi')}
    else if(d.a==='alt'){S.alt=d.id;draw(true);scrollTo(0,0)}
    else if(d.a==='geri'){S.alt='';draw(true);scrollTo(0,0)}
    else if(d.a==='mesaj'){const m=String(val('mesaj')).trim();if(m){const r=await cagir('mesaj_gonder',{p_metin:m,p_kime:d.id||null});if(!r.error){delete S.draft.mesaj;draw(true)}}}
    else if(d.a==='foto')await fotoGoster(d.id);
    else await APP.islem(d.a,d.id);
  }catch(e){toast(cevir(e))}
  finally{mesgul=false;b.disabled=false;draw(true)}
});
// adres elle değişirse haritadan alınan eski konum geçersizdir (mahalle ilk kez seçiliyorsa konum kalır)
function konumEskidi(k,v){if(!(k.startsWith('f.duraklar.')||k.startsWith('yeniAdres.'))||!(k.endsWith('.adres')||k.endsWith('.mahalle'))||val(k)===v||(k.endsWith('.mahalle')&&!val(k)))return;const on=k.slice(0,k.lastIndexOf('.')+1);koy(on+'lat','');koy(on+'lon','')}
// bir kutuya yazarken başka bir seçim kendiliğinden değiştiyse bu otomatik doldurmadır: geri al
function otomatikDoldurma(t){const a=document.activeElement;if(t.tagName!=='SELECT'||!a||a===t||a.tagName!=='INPUT'||a.type==='checkbox')return false;t.value=String(val(t.dataset.k));return true}
const telMi=k=>k==='tel'||k==='p_tel'||/\.(g?tel|alici)$/.test(k);
document.addEventListener('input',e=>{const k=e.target.dataset.k;if(k&&telMi(k)){const v=e.target.value.replace(/\D/g,'').replace(/^90/,'0').slice(0,11);if(v!==e.target.value)e.target.value=v}if(k&&!otomatikDoldurma(e.target)&&e.target.type!=='checkbox'){konumEskidi(k,e.target.value);koy(k,e.target.value);APP.degisti&&APP.degisti()}});
document.addEventListener('change',e=>{const k=e.target.dataset.k;if(!k||otomatikDoldurma(e.target))return;if(e.target.type==='checkbox'||e.target.tagName==='SELECT'){koy(k,e.target.type==='checkbox'?e.target.checked:e.target.value);if(k.endsWith('.ilce'))for(const x of['mahalle','lat','lon'])koy(k.slice(0,-4)+x,'');draw(true);APP.degisti&&APP.degisti()}});
(async()=>{draw();const{data}=await sb.auth.getSession();S.oturum=data.session;draw(true);await yukle()})();
setInterval(()=>{if(!document.hidden)yukle()},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)yukle()});
const sohbet=(kim,kime)=>`<div class="sohbet">${S.mesaj.filter(m=>m.kullanici===kim).map(m=>`<div class="${m.destekten!==!!kime?'o':'ben'}">${esc(m.metin)}<small>${zaman(m.olusturma)}</small></div>`).join('')||'<span class="mut">Henüz mesaj yok.</span>'}</div>${field('mesaj','Mesajın')}${btn('mesaj','Gönder',1,kime||'')}`;
// Instagram sayfamız (profil ekranlarının altında). Simge geçici: resmi logo gelince değişecek.
const instaBag=()=>'<a class="insta" href="https://www.instagram.com/peykkurye/" target="_blank" rel="noopener" aria-label="Peyk Instagram sayfası"><span><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="13" rx="4"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3.5"/></svg></span><b>Peyk</b></a>';
