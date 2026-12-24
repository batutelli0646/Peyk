// Telefon bildirimi aboneliği (müşteri ve kurye ortak). Gönderimi sunucu yapar.
const bildirimVar=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
let abone=false,aboneKim='';
async function aboneMi(){if(!bildirimVar())return;try{const r=await navigator.serviceWorker.getRegistration();const s=await r?.pushManager.getSubscription();abone=!!s&&Notification.permission==='granted';
  // aynı telefonda hesap değiştiyse abonelik yeni hesaba geçer
  if(abone&&S.me&&aboneKim!==S.me.id){aboneKim=S.me.id;await sb.rpc('abone_ol',{p:s.toJSON()})}}catch(e){}}
function bildirimKutu(){if(!bildirimVar()||abone)return'';return `<div class="card"><b>Bildirimler kapalı</b><span class="mut">${APP.ad==='yonetici'?'Destek mesajı, başvuru ve silinen hesap olunca haber verelim.':APP.ad==='kurye'?'Çevrim içiyken yeni işi telefonuna haber verelim.':'Kurye işi alınca, yola çıkınca, varınca ve teslimde haber verelim.'}</span>${btn('bildirim','Bildirimleri aç',1)}</div>`}
async function bildirimAc(){
  if(await Notification.requestPermission()!=='granted')return toast('İzin verilmedi. Telefon ayarlarından bildirime izin ver');
  const{data:anahtar}=await sb.rpc('bildirim_anahtari');if(!anahtar)return toast('Bildirim sunucusu henüz hazır değil');
  const k=Uint8Array.from(atob(anahtar.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const r=await navigator.serviceWorker.ready,s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});
  const{error}=await sb.rpc('abone_ol',{p:s.toJSON()});if(error){await s.unsubscribe();return toast(cevir(error))}
  abone=true;aboneKim=S.me.id;toast('Bildirimler açıldı')}
async function bildirimKapat(){if(!bildirimVar())return;try{const r=await navigator.serviceWorker.getRegistration(),s=await r?.pushManager.getSubscription();if(s){await sb.rpc('abonelik_sil',{p_endpoint:s.endpoint});await s.unsubscribe()}}catch(e){}abone=false;aboneKim=''}
