// Hesap işleri: Şifremi unuttum, Şifreyi değiştir, gizlilik notu ve çıkış (telefon ve bilgisayar).
// ortak.js'ten önce yüklenir: e-postadaki bağlantının izi, adres temizlenmeden burada okunur.
let kurtarma=/type=recovery/.test(location.hash);
const bagHatasi=/error_code=|error=access_denied/.test(location.hash);

const unuttumTus=()=>`${S.sifreBilgi?`<div class="card">${esc(S.sifreBilgi)}</div>`:''}<button class="sifre-unut" data-a="sifreunuttum">Şifremi unuttum</button>`;
const hGiris=APP.giris;
APP.giris=()=>hGiris().replace(/(<button[^>]*data-a="giris"[^>]*>[^<]*<\/button>)/,'$1'+unuttumTus());

const sifreAlan=(k,l,oto)=>field(k,l,'',`type="password" autocomplete="${oto}"`);
const yeniAlanlar=()=>sifreAlan('h.yeni','Yeni şifre (en az 8 karakter)','new-password')+sifreAlan('h.yeni2','Yeni şifre tekrar','new-password');
const hesapKart=()=>`<div class="card hesap"><h3>Hesap</h3>${S.draft.sac?`${sifreAlan('h.eski','Şimdiki şifre','current-password')}${yeniAlanlar()}${btn('sifrekaydet','Yeni şifreyi kaydet',1)}${btn('sifreac','Vazgeç')}`:btn('sifreac','Şifreyi değiştir')}
  <button class="btn" data-a="alt" data-id="gizlilik">Gizlilik notu</button>${btn('cikis','Çıkış yap')}</div>`;

const hPcAyar=pcAyar;
pcAyar=()=>hPcAyar()+hesapKart();
const hEkran=APP.ekran,hIslem=APP.islem;
APP.ekran=()=>{
  if(kurtarma)return `<main><div class="card hesap"><h3>Yeni şifre belirle</h3>${yeniAlanlar()}${btn('sifrekaydet','Yeni şifreyi kaydet',1)}${btn('sifrevazgec','Vazgeç')}</div></main>`;
  const h=hEkran();if(PC.matches||S.tab!=='ayar'||S.alt)return h;
  const i=h.lastIndexOf('</main>');return i<0?h:h.slice(0,i)+hesapKart()+h.slice(i)};

async function sifreKaydet(){
  const f=S.draft.h||{},yeni=f.yeni||'';
  if(yeni.length<8)return toast('Yeni şifre en az 8 karakter olmalı');
  if(yeni!==f.yeni2)return toast('İki şifre aynı değil');
  if(!kurtarma){
    const{data,error}=await sb.auth.getSession(),email=data?.session?.user?.email;
    if(error||!email)return toast('Oturum okunamadı: çıkıp yeniden gir');
    if((await sb.auth.signInWithPassword({email,password:f.eski||''})).error)return toast('Şimdiki şifre yanlış');
  }
  const r=await sb.auth.updateUser({password:yeni});
  if(r.error)return toast(cevir(r.error));
  kurtarma=false;delete S.draft.h;delete S.draft.sac;toast('Şifren değişti');
}
APP.islem=async(a,id)=>{
  if(a==='sifreunuttum'){
    const email=String(val('eposta')).trim();
    if(!email){S.hata='Önce e-posta adresini yaz';return}
    const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    S.hata=error?cevir(error):'';
    S.sifreBilgi=error?'':'Bu adres kayıtlıysa şifre yenileme bağlantısı gönderildi. E-postana bak (spam klasörü dahil).';
    return}
  if(a==='sifreac'){S.draft.sac=!S.draft.sac;delete S.draft.h;return}
  if(a==='sifrevazgec'){kurtarma=false;delete S.draft.h;return}
  if(a==='sifrekaydet')return sifreKaydet();
  return hIslem(a,id)};
if(bagHatasi)addEventListener('DOMContentLoaded',()=>{S.hata='Bağlantının süresi dolmuş. "Şifremi unuttum" ile yenisini iste.'});
