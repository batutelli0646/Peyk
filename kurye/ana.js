// Kurye ana sayfası (B: kazanç üstte) ve kurye ekranlarının ortak parçaları
const EK_SIMGE={tik:'M5 12.500l4.500 4.500L19 7.500',iptal:'M6 6l12 12M18 6L6 18',saat:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6',foto:'M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z',mektup:'M3 5h18v14H3zM3 6l9 7 9-7',uyari:'M12 3l10 18H2zM12 10v5M12 18v.1'};
const simgeK=(k,b=22)=>SIMGE[k]?simgeCiz(k,b):`<svg viewBox="0 0 24 24" width="${b}" height="${b}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${EK_SIMGE[k]}"/></svg>`;
const bosDurum=(s,t,a,x='')=>`<div class="bosd"><i>${simgeK(s,44)}</i><h2>${t}</h2><p>${a}</p>${x}</div>`;
const anahtar=()=>`<button class="anahtar ${S.me.musait?'on':''}" data-a="musait" aria-pressed="${S.me.musait}">${S.me.musait?'Çevrimiçi':'Çevrimdışı'}<i></i></button>`;
// sürücü belgesi: tarihi yönetici girer; 30 gün kala uyarır, dolunca yeni iş alınamaz
function ehliyetUyari(){if(!S.me.ehliyet_bitis)return'';const g=Math.round((Date.parse(S.me.ehliyet_bitis)-Date.parse(new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Istanbul'})))/864e5);
  if(g>30)return'';return`<div class="card ehliyet-uyari ${g<0?'bitti':''}"><b>${g<0?'Sürücü belgenin süresi doldu':'Sürücü belgen '+(g?g+' gün sonra':'bugün')+' bitiyor'}</b><span>${g<0?'Yeni iş alamazsın. Yeni belgeni Ayarlar > Belgelerim sayfasından yükle.':'Yenisini Ayarlar > Belgelerim sayfasından yükle.'}</span></div>`}
function kuryeAna(){const bugun=gunKey(Date.now()),biten=bitenler().filter(o=>o.teslim_zamani&&gunKey(o.teslim_zamani)===bugun);
  const kart=(k,s,ad,a,n)=>`<button class="akart" data-a="anagit" data-id="${k}"><i>${simgeK(s,26)}</i><span><b>${ad}</b><small>${a}</small></span><strong>${n}</strong></button>`;
  return `<header class="mbas koyu"><div class="mbas-ust">${logo('#F4F4F0','#9ACD32',34)}</div><button class="kazanc-ozet" data-a="anagit" data-id="kazanc"><span>Bugünkü kazancın</span><b>${tl(toplam(biten,net))}</b><small>${biten.length} teslimat · dokun, hafta ve geçmiş</small></button></header><main>
  ${ehliyetUyari()}${kart('bekleyen','box','Bekleyen işler',S.me.musait?'Yakınındaki işler':'Çevrimdışısın',S.me.musait?(S.havuz||[]).length:'–')}</main><div class="yuzen"><span></span>${anahtar()}</div>`}
