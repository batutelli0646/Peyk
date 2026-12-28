// Açılış ekranı ("Hızlı kurye"): logo soldan hızla gelir, ~1,5 saniyede kaybolur. Dokunmayı engellemez.
(()=>{
const uyg=document.currentScript.dataset.uyg;
// zemin, logo gövdesi, kat ve yazı, rüzgâr çizgisi
const[zemin,govde,kat,yazi,cizgi]={musteri:['#F4F4F0','#12372A','#9ACD32','#12372A','#9ACD32'],kurye:['#9ACD32','#12372A','#FFFFFF','#12372A','#FFFFFF'],yonetici:['#12372A','#F4F4F0','#9ACD32','#F4F4F0','#9ACD32']}[uyg];
const e=document.createElement('div');e.id='acilis';e.setAttribute('aria-hidden','true');
e.innerHTML=`<style>#acilis{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;overflow:hidden;pointer-events:none;background:${zemin};animation:ac-son .3s 1.2s ease-in both}
#acilis .m{display:flex;flex-direction:column;align-items:center;gap:12px;animation:ac-gel .7s cubic-bezier(.1,.8,.3,1) both}
#acilis svg{width:120px;height:120px}#acilis b{display:inline-block;font:700 54px/1.1 Outfit,system-ui,sans-serif;transform:skewX(-9deg);color:${yazi}}
#acilis i{position:absolute;left:-90px;width:84px;height:7px;border-radius:7px;background:${cizgi};animation:ac-ruz .7s .1s both}
@keyframes ac-gel{from{transform:translateX(-100vw) skewX(-25deg)}}@keyframes ac-ruz{to{transform:translateX(calc(100vw + 180px))}}@keyframes ac-son{to{opacity:0}}
@media(prefers-reduced-motion:reduce){#acilis .m{animation:none}#acilis i{display:none}}</style>
<i style="top:42%"></i><i style="top:48%;animation-delay:.18s"></i><i style="top:54%"></i>
<div class="m"><svg viewBox="0 0 100 100"><path d="M18 8h38a30 30 0 0 1 0 60H40V46h16a8 8 0 0 0 0-16H18z" fill="${govde}"/><path d="M18 30L40 46v46L18 76z" fill="${kat}"/></svg><b>Peyk</b></div>`;
document.body.appendChild(e);setTimeout(()=>e.remove(),1550);
})();
