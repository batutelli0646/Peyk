const sb=supabase.createClient('https://grnzhacpmmrorotxroie.supabase.co','sb_publishable_nubrTZI16fgVsFBXcC_HYg_sDM-ZMJS',{auth:{storageKey:'peyk-'+APP.ad+'-oturum'}});
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tl=n=>'₺'+Math.round(n).toLocaleString('tr-TR');
const S={tab:APP.tab,draft:{},me:null,oturum:null,ilce:[],ayar:null,profil:[],siparis:[],kod:{},kayit:false,hata:''};
const val=(k,d='')=>S.draft[k]??d;
const field=(k,l,d='',x='')=>`<label>${l}<input data-k="${k}" value="${esc(val(k,d))}" ${x}></label>`;
const pick=(k,l,d)=>`<label>${l}<select data-k="${k}">${S.ilce.map(i=>`<option ${val(k,d)===i.ad?'selected':''}>${i.ad}</option>`).join('')}</select></label>`;
const btn=(a,t,p,id='')=>`<button class="btn ${p?'p':''}" data-a="${a}" data-id="${id}">${t}</button>`;
const chip=(t,w)=>`<span class="chip ${w?'w':''}">${t}</span>`;
const row=(a,b)=>`<div class="row"><span class="mut">${a}</span><b style="text-align:right">${b}</b></div>`;
const steps=n=>`<div class="steps">${[0,1,2,3].map(i=>`<span class="${i<n?'on':''}"></span>`).join('')}</div>`;
const bos=t=>`<div class="card mut">${t}</div>`;
const DURUM={bekliyor:'Atama bekliyor',teklif:'Kuryeye teklif edildi',kabul:'Kurye alıma gidiyor',alindi:'Paket yolda',teslim:'Teslim edildi',iptal:'İptal'};
const logo=(c,a,s)=>`<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><path d="M18 8h38a30 30 0 0 1 0 60H40V46h16a8 8 0 0 0 0-16H18z" fill="${c}"/><path d="M18 30L40 46v46L18 76z" fill="${a}"/></svg>`;
const head=(t,s)=>`<header><div><h1>${t}</h1><span class="sub">${s}</span></div>${logo(APP.logo[0],APP.logo[1],38)}</header>`;
const kart=(o,x='')=>`<div class="card"><div class="row"><b>#${o.id} · ${esc(o.alim)} → ${esc(o.teslim)}</b><b>${tl(o.ucret)}</b></div><div class="mut">${esc(o.gonderen)}${o.teslim_adres?' · '+esc(o.teslim_adres):''}</div><div class="row">${chip(DURUM[o.durum],o.durum==='bekliyor')}<span class="mut">${esc(o.kurye_ad||'')}</span></div>${x}</div>`;
const I={home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',plus:'M12 5v14M5 12h14',map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',wallet:'M3 7h18v13H3zM3 7V4h13v3M16 13.5h.1'};
const nav=()=>`<nav>${APP.nav.map(([k,i,t])=>`<button data-tab="${k}" style="${k===S.tab?`color:${APP.renk};font-weight:800`:''}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${I[i]}"/></svg>${t}</button>`).join('')}</nav>`;
function toast(t){const m=$('msg');m.textContent=t;m.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>m.style.display='none',3000)}
const HATA={'Invalid login credentials':'E-posta veya şifre yanlış','User already registered':'Bu e-posta zaten kayıtlı, giriş yap','Email not confirmed':'E-posta onayı açık kalmış: Supabase ayarını kapat'};
const cevir=e=>HATA[e.message]||(/fetch/i.test(e.message)?'Bağlantı yok':e.message);

function giris(){return `<div class="welcome" style="${APP.zemin||''}"><div class="row"><h1 style="font-size:30px">peyk</h1>${APP.rozet?chip(APP.rozet):''}</div><div style="display:flex;justify-content:center">${logo(APP.hos[0],APP.hos[1],130)}</div><h1>${APP.slogan}</h1>
${S.kayit&&!APP.tekGiris?field('ad','Ad veya firma')+field('tel','Telefon','','inputmode="tel"'):''}${S.kayit&&APP.tekGiris?field('ad','Ad'):''}${field('eposta','E-posta','','type="email" autocomplete="email"')}${field('sifre','Şifre (en az 6 karakter)','',`type="password" autocomplete="${S.kayit?'new-password':'current-password'}"`)}
${S.hata?`<div class="err">${esc(S.hata)}</div>`:''}<button class="btn" style="background:#12372A;color:#fff;border-color:#12372A" data-a="giris">${S.kayit?'Kayıt ol':'Giriş yap'}</button>${btn('mod',S.kayit?'Hesabım var':'Yeni hesap aç')}</div>`}

let son='';
function draw(zorla){
  let h;
  if(!S.oturum)h=giris();
  else if(!S.me)h=`<div class="welcome">${S.hata?`<div class="err">${esc(S.hata)}</div>`:'<span>Yükleniyor…</span>'}${btn('cikis','Çıkış yap')}</div>`;
  else{const kapi=APP.kapi&&APP.kapi();h=kapi?`<div class="welcome">${kapi}${btn('yenile','Yeniden kontrol et',1)}${btn('cikis','Çıkış yap')}</div>`:APP.ekran()+nav()}
  if(h===son)return;
  const e=document.activeElement;if(!zorla&&e&&/INPUT|SELECT/.test(e.tagName))return;
  son=h;$('app').innerHTML=h;
}
let yukluyor=false;
async function yukle(){
  if(!S.oturum||yukluyor)return;yukluyor=true;
  try{
    const r=await Promise.all([sb.from('profil').select('*'),sb.from('siparis').select('*').order('id'),sb.from('teslim_kod').select('*'),sb.from('ilce').select('*').order('ad'),sb.from('ayar').select('*')]);
    const hata=r.find(x=>x.error);if(hata)throw hata.error;
    if(!S.oturum)return;
    const[p,s,k,i,a]=r.map(x=>x.data);
    S.profil=p;S.siparis=s;S.ilce=i;S.ayar=a[0];S.kod=Object.fromEntries(k.map(x=>[x.siparis_id,x.kod]));
    const onceki=S.me;S.me=p.find(x=>x.id===S.oturum.user.id)||null;S.hata=S.me?'':'Profil bulunamadı: kurulum metni kayıttan önce çalıştırılmalı.';
    if(onceki&&APP.yeni)APP.yeni();
  }catch(e){S.hata='Sunucuya ulaşılamadı: '+cevir(e);if(S.me)toast(S.hata)}
  finally{yukluyor=false;draw()}
}
async function cagir(ad,p,ok){const{data,error}=await sb.rpc(ad,p);if(error){toast(cevir(error));return{error}}if(ok)toast(ok);await yukle();draw(true);return{data}}

let mesgul=false;
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tab){S.tab=d.tab;draw(true);scrollTo(0,0);return}
  if(!d.a||mesgul)return;mesgul=true;b.disabled=true;
  try{
    if(d.a==='mod'){S.kayit=!S.kayit;S.hata=''}
    else if(d.a==='giris'){
      const email=val('eposta').trim(),password=val('sifre');
      if(!email||password.length<6){S.hata='E-posta ve en az 6 karakterlik şifre yaz';return}
      if(S.kayit&&!val('ad').trim()){S.hata='Adını yaz';return}
      const{data,error}=S.kayit?await sb.auth.signUp({email,password,options:{data:{ad:val('ad').trim(),tel:val('tel').trim(),rol:APP.ad==='kurye'?'kurye':'musteri'}}}):await sb.auth.signInWithPassword({email,password});
      if(error){S.hata=cevir(error);return}
      if(!data.session){S.hata='E-posta onayı açık: Supabase’de "Confirm email" ayarını kapatıp giriş yap.';S.kayit=false;return}
      S.oturum=data.session;S.hata='';S.draft={};draw(true);await yukle();
    }
    else if(d.a==='cikis'){await sb.auth.signOut();Object.assign(S,{oturum:null,me:null,siparis:[],profil:[],kod:{},draft:{},tab:APP.tab,hata:''})}
    else if(d.a==='yenile')await yukle();
    else await APP.islem(d.a,d.id);
  }catch(e){toast(cevir(e))}
  finally{mesgul=false;b.disabled=false;draw(true)}
});
document.addEventListener('input',e=>{const k=e.target.dataset.k;if(k)S.draft[k]=e.target.value});
document.addEventListener('change',e=>{if(e.target.tagName==='SELECT'){S.draft[e.target.dataset.k]=e.target.value;draw(true)}});
(async()=>{draw();const{data}=await sb.auth.getSession();S.oturum=data.session;draw(true);await yukle()})();
setInterval(()=>{if(!document.hidden)yukle()},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)yukle()});
