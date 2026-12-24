// Google Haritalar yükleyicisi (iki uygulama ortak). Anahtar yalnızca bu siteden çalışacak şekilde kısıtlıdır.
const G_ANAHTAR='AIzaSyAyAYoQ4RNbahrJkGs5b-bmENNMusE9Uio';
let gSoz,gHata='';
window.gm_authFailure=()=>{gHata='Google harita anahtarı reddedildi';typeof toast==='function'&&toast(gHata)};
function gYukle(){return gSoz??=new Promise((tamam,red)=>{if(window.google?.maps?.Map)return tamam();window.gHazir=()=>tamam();
  const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+G_ANAHTAR+'&language=tr&region=TR&loading=async&callback=gHazir';
  s.onerror=()=>{gSoz=null;s.remove();red(new Error('Harita yüklenemedi'))};document.head.append(s)})}
const gSecenek={disableDefaultUI:true,clickableIcons:false,keyboardShortcuts:false,gestureHandling:'greedy'};
