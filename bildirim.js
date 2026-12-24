// Telefon bildirimi (üç uygulama ortak). Gönderimi sunucu yapar.
// İzin, giriş yapıldıktan sonraki ilk dokunuşta bir kez istenir; aç/kapat düğmesi yoktur.
const bildirimVar=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
let aboneKim='',aboneIsi=null,izinSoruldu=false;
function bildirimAboneOl(){
  if(!bildirimVar()||!S.oturum||Notification.permission!=='granted'||aboneKim===S.oturum.user.id)return aboneIsi;
  return aboneIsi||=(async()=>{try{
    const kim=S.oturum.user.id,r=await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();
    if(!s){const{data:anahtar}=await sb.rpc('bildirim_anahtari');if(!anahtar)return;
      const k=Uint8Array.from(atob(anahtar.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
      s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k})}
    // aynı telefonda hesap değiştiyse abonelik yeni hesaba geçer
    const{error}=await sb.rpc('abone_ol',{p:s.toJSON()});if(error)return toast(cevir(error));
    aboneKim=kim}catch(e){}finally{aboneIsi=null}})()}
// veri yenilenirken çağrılır; beklenmez, ekranı geciktirmez
function aboneMi(){bildirimAboneOl()}
// tarayıcılar izin penceresini yalnız bir dokunuşla açar
document.addEventListener('click',()=>{
  if(izinSoruldu||!bildirimVar()||!S.me||Notification.permission!=='default')return;
  izinSoruldu=true;
  Promise.resolve(Notification.requestPermission()).then(c=>{if(c==='granted')bildirimAboneOl();draw(true)}).catch(()=>{});
},true);
function bildirimKutu(){if(!bildirimVar()||Notification.permission!=='denied')return'';return '<div class="card"><b>Bildirim izni kapalı</b><span class="mut">Haber alabilmek için telefon ayarlarından bu siteye bildirim izni ver.</span></div>'}
async function bildirimKapat(){if(!bildirimVar())return;try{const r=await navigator.serviceWorker.getRegistration(),s=await r?.pushManager.getSubscription();if(s){await sb.rpc('abonelik_sil',{p_endpoint:s.endpoint});await s.unsubscribe()}}catch(e){}aboneKim=''}
