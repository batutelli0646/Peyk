// Bilgisayar paneli teması: vurgulu (koyu) kutular 12 hazır renkten biri (RENKLER yayin.js'te)
const TEMA_AD='peyk-pc-tema';
function temaNo(){try{const n=localStorage.getItem(TEMA_AD);return n!==null&&RENKLER[+n]?+n:S?.draft?.tema??1}catch{return 1}}
function temaUygula(i){const[,k,y]=RENKLER[i]||RENKLER[1];
  // açık renkli kutuda vurgu koyu yeşil, koyu kutuda açık yeşil (yeşil tonlu kutularda soluk yeşil)
  const n=parseInt(k.slice(1),16),acik=(n>>16)*.3+(n>>8&255)*.6+(n&255)*.1>140;
  const v=acik?'#12372A':['#12372A','#2B2F2E'].includes(k)?'#9ACD32':'#DDF0B5',vy=acik?'#F4F4F0':'#12372A';
  for(const[ad,deger]of[['--k',k],['--ky',y],['--v',v],['--vy',vy]])document.body.style.setProperty(ad,deger)}
const temaKart=()=>`<div class="card tema"><h3>Tema · kutu rengi</h3><span class="mut">Vurgulu kutuların rengi. Bu bilgisayarda geçerli.</span><div class="renkler12">${RENKLER.map(([ad,k,y],i)=>`<button data-a="pctema" data-id="${i}" style="background:${k};color:${y}" aria-label="${ad}" aria-pressed="${i===temaNo()}">Aa</button>`).join('')}</div></div>`;
// yayin.js bu dosyadan önce yüklenir; çizim hazır olunca renk uygulanır
document.addEventListener('DOMContentLoaded',()=>temaUygula(temaNo()));
