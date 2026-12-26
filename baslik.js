// Ortak sayfa başlığı (müşteri ve kurye)
const GERI_OK='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Geri"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const ust=(t,s,{geri,sag}={})=>`<header class="mbas"><div class="mbas-ust">${geri?`<button class="yuv" ${geri} aria-label="Geri">${GERI_OK}</button>`:logo('#12372A','#9ACD32',34)}${sag||''}</div><h1>${t}</h1>${s?`<p class="alt-yazi">${s}</p>`:''}</header>`;
