// Uygulama açıkken çalan Peyk sesleri (kapalıyken telefonun kendi bildirim sesi çalar).
// 'B' = bildirim (B7 Fısıltı), 'K' = kuryeye yeni iş (K25 Peyk imza, tek sefer).
// Nota: yarım ton (0 = La 440), '.' sus. [dalga, kısmi sesler, notalar, adım(sn), nota süresi(sn), ses düzeyi]
const SESLER={B:['sine',[[1,1],[2,.15]],'10',.1,.6,.45],K:['triangle',[[1,1],[2,.5],[3,.25]],'7 12 19 . 7 12 24',.11,.35,.8]};
let sesAc=null;
// tarayıcı sesi ancak bir dokunuştan sonra çaldırır
document.addEventListener('click',()=>{try{sesAc||=new(window.AudioContext||window.webkitAudioContext)();if(sesAc.state!=='running')sesAc.resume()}catch(e){}},true);
function sesCal(tur){
  if(!sesAc||sesAc.state!=='running')return false;
  const[dalga,kisim,notalar,adim,sure,duzey]=SESLER[tur],sik=sesAc.createDynamicsCompressor(),ana=sesAc.createGain(),t=sesAc.currentTime+.05;
  ana.gain.value=duzey;ana.connect(sik).connect(sesAc.destination);
  notalar.split(' ').forEach((n,i)=>{if(n!=='.')kisim.forEach(([kat,guc])=>{const o=sesAc.createOscillator(),g=sesAc.createGain(),b=t+i*adim;
    o.type=dalga;o.frequency.value=440*2**(n/12)*kat;g.gain.setValueAtTime(.0001,b);g.gain.exponentialRampToValueAtTime(guc,b+.008);g.gain.exponentialRampToValueAtTime(.0001,b+sure+.01);
    o.connect(g).connect(ana);o.start(b);o.stop(b+sure+.03)})});
  return true}
// uygulama ekrandayken bildirim gelirse Peyk sesi çalar; servis çalışanı telefon sesini susturur.
// Yeni iş sesini kurye ekranı iş listeye düşünce kendisi çalar.
if('serviceWorker' in navigator){navigator.serviceWorker.addEventListener('message',e=>{
  const caldi=e.data?.metin==='Yeni iş var'?sesAc?.state==='running':sesCal('B');e.ports[0]?.postMessage(!!caldi)});navigator.serviceWorker.startMessages?.()}
