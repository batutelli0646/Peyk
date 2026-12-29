// Önerilen işler: aktif işin yol üstündekiler ve kuryenin seçtiği hedef ilçe yönündekiler
const YOL_KM=2,YAKIN_KM=3;
const ANADOLU=['Adalar','Ataşehir','Beykoz','Çekmeköy','Kadıköy','Kartal','Maltepe','Pendik','Sancaktepe','Sultanbeyli','Şile','Tuzla','Ümraniye','Üsküdar'];
const sayiNokta=p=>({lat:+p.lat,lon:+(p.lon??p.lng)});
// noktanın çizgiye uzaklığı (km) ve çizgi boyunca kaçıncı km'ye denk geldiği
function cizgiye(p,c){let en={u:1e9,y:0},yol=0;
  for(let i=0;i<Math.max(1,c.length-1);i++){const a=c[i],b=c[i+1]||a,dx=(b.lon-a.lon)*.755*111,dy=(b.lat-a.lat)*111,px=(p.lon-a.lon)*.755*111,py=(p.lat-a.lat)*111,boy=Math.hypot(dx,dy),
      t=boy?Math.max(0,Math.min(1,(px*dx+py*dy)/(boy*boy))):0,u=Math.hypot(px-t*dx,py-t*dy);
    if(u<en.u)en={u,y:yol+t*boy};yol+=boy}
  return en}
// aktif işlerin kalan yolu; yol çizgisi henüz gelmediyse duraklar düz çizgiyle birleştirilir
function aktifYollar(){return aktifler().map(o=>{let c=rotaCizgisi(o).map(sayiNokta);
    if(c.length<2)c=[...(S.konum&&o.durum!=='alindi'?[S.konum]:[]),...noktalar(o).filter(d=>d.lat)].map(sayiNokta);
    if(o.durum==='alindi'&&S.konum&&c.length>1){let en=0;c.forEach((n,i)=>{if(kusKm(S.konum,n)<kusKm(S.konum,c[en]))en=i});c=[sayiNokta(S.konum),...c.slice(en+1)]}
    return c}).filter(c=>c.length>1)}
const uclar=o=>{const l=noktalar(o).filter(d=>d.lat);return l.length>1?[sayiNokta(l[0]),sayiNokta(l.at(-1)),l.at(-1).ilce]:null};
function yolUstu(){const yollar=aktifYollar();if(!yollar.length)return[];
  return(S.havuz||[]).map(o=>{const u=uclar(o);if(!u)return null;let sapma=1e9;
      for(const c of yollar){const a=cizgiye(u[0],c),t=cizgiye(u[1],c);if(a.u<=YOL_KM&&t.u<=YOL_KM&&t.y>a.y+.3)sapma=Math.min(sapma,Math.max(a.u,t.u))}
      return sapma<1e9?{o,sapma,etiket:'Rotana '+kmYaz(sapma)}:null}).filter(Boolean).sort((a,b)=>a.sapma-b.sapma)}
// işine yakın: teslim yerinin yakınından alınanlar ya da yolundan alınıp teslim yerine doğru gidenler
function isineYakin(haric){const yollar=aktifYollar();if(!yollar.length)return[];
  return(S.havuz||[]).map(o=>{if(haric.has(o.id))return null;const u=uclar(o);if(!u)return null;const[a,t]=u;let en=null;
      for(const c of yollar){const son=c.at(-1),al=kusKm(a,son),sapma=cizgiye(a,c).u;
        const x=al<=YAKIN_KM?{uzak:al,etiket:'Teslim yerine '+kmYaz(al)}:sapma<=YAKIN_KM&&kusKm(t,son)<=4&&al>kusKm(t,son)?{uzak:sapma,etiket:'Aynı yöne'}:null;
        if(x&&(!en||x.uzak<en.uzak))en=x}
      return en&&{o,...en}}).filter(Boolean).sort((a,b)=>a.uzak-b.uzak).slice(0,8)}
const hedefAnahtar=()=>'peyk-hedef:'+S.me.id;
function hedefBilgi(){try{const v=JSON.parse(localStorage.getItem(hedefAnahtar()));if(v?.son)return v}catch(e){}return S.hedefYedek||{secili:'',son:[]}}
function hedefYaz(secili){const v=hedefBilgi();v.secili=secili;if(secili)v.son=[secili,...v.son.filter(x=>x!==secili)].slice(0,3);S.hedefYedek=v;try{localStorage.setItem(hedefAnahtar(),JSON.stringify(v))}catch(e){}}
function hedefYonu(haric){const ad=hedefBilgi().secili,h=(S.ilce||[]).find(i=>i.ad===ad);if(!h)return[];const hn=sayiNokta(h);
  return(S.havuz||[]).map(o=>{if(haric.has(o.id))return null;const u=uclar(o);if(!u)return null;const[a,t,ilce]=u,kalanKm=kusKm(t,hn),icinde=ilce===ad;
      if(!icinde&&!(kalanKm<=3&&kusKm(a,hn)>kalanKm+2))return null;
      if(S.konum&&cizgiye(a,[sayiNokta(S.konum),hn]).u>5)return null;
      return{o,etiket:icinde?'Hedefine gider':'Hedefine yakın',uzak:S.konum?kusKm(S.konum,a):0}}).filter(Boolean).sort((a,b)=>a.uzak-b.uzak)}
function oneriler(){const yol=S.me.musait?yolUstu():[],var_=new Set(yol.map(x=>x.o.id)),yakin=S.me.musait?isineYakin(var_):[];yakin.forEach(x=>var_.add(x.o.id));return{yol,yakin,hedef:S.me.musait?hedefYonu(var_):[]}}
const oneriSayisi=()=>{const r=oneriler();return r.yol.length+r.yakin.length+r.hedef.length};

const hedefKart=()=>{const h=hedefBilgi().secili;return`<button class="hedef-kart ${h?'on':''}" data-a="hedefac"><span><small>Nereye gidiyorsun?</small><b>${h?esc(h):'İlçe seç'}</b></span><em>${h?'Değiştir':'Seç'}</em></button>`};
const oneriBaslik=(ad,not)=>`<div class="oneri-bas"><b>${ad}</b><small>${not}</small></div>`;
function oneriListe(){const{yol,yakin,hedef}=oneriler(),h=hedefBilgi().secili,satir=x=>isSatiri(x.o,x.etiket);
  return hedefKart()+(aktifler().length?oneriBaslik('Yol üstünde','rotandan en çok '+YOL_KM+' km')+(yol.map(satir).join('')||'<span class="mut">Şu an yolunun üstünde açık iş yok.</span>')+(yakin.length?oneriBaslik('İşine yakın','teslim yerine doğru')+yakin.map(satir).join(''):''):'<span class="mut">Bir iş alınca yolunun üstündeki işler de burada çıkar.</span>')
    +(h?oneriBaslik(esc(h)+' yönünde','seçtiğin hedef')+(hedef.map(satir).join('')||'<span class="mut">Bu yönde şu an başka açık iş yok.</span>'):'')}
// Rotam ekranı: haritada harfle işaretli yol üstü işler
const HARF='ABCDE';
const rotaOnerileri=()=>{const r=oneriler();return[...r.yol,...r.yakin].slice(0,HARF.length)};
function rotaOneriKutu(){const l=rotaOnerileri();if(!l.length)return'';
  return`<div class="rota-oneri">${oneriBaslik('İşine uygun '+l.length+' iş','haritada harfle')}${l.slice(0,2).map((x,i)=>isSatiri(x.o,HARF[i]+' · '+x.etiket)).join('')}<button class="btn" data-a="anagit" data-id="onerilen">Tüm önerileri gör</button></div>`}
const oneriIsaretleri=()=>rotaOnerileri().map((x,i)=>{const d=noktalar(x.o)[0];return{lat:+d.lat,lon:+d.lon,yazi:HARF[i],oneri:x.o.id}});

// hedef seçme penceresi: arama, son üç seçim, iki yaka
const kucuk=t=>t.toLocaleLowerCase('tr').replace(/[çğıöşü]/g,h=>({'ç':'c','ğ':'g','ı':'i','ö':'o','ş':'s','ü':'u'}[h]));
const ilceTus=(ad,secili)=>`<button class="${ad===secili?'on':''}" data-a="hedefsec" data-id="${esc(ad)}">${esc(ad)}</button>`;
function ilceListesi(){const secili=hedefBilgi().secili,ara=kucuk((S.draft.hedefAra||'').trim()),tum=(S.ilce||[]).map(i=>i.ad).filter(a=>!['Levent','Maslak'].includes(a)).sort((a,b)=>a.localeCompare(b,'tr'));
  if(ara){const l=tum.filter(a=>kucuk(a).includes(ara));return`<div class="ilceler">${l.map(a=>ilceTus(a,secili)).join('')||'<span class="mut">Böyle bir ilçe yok.</span>'}</div>`}
  const y=S.draft.yaka,l=y?tum.filter(a=>ANADOLU.includes(a)===(y==='anadolu')):[];
  return`<div class="yakalar">${[['avrupa','Avrupa'],['anadolu','Anadolu']].map(([k,t])=>`<button class="${y===k?'on':''}" data-a="yaka" data-id="${k}">${t}</button>`).join('')}</div><div class="ilceler">${l.map(a=>ilceTus(a,secili)).join('')}</div>`}
function hedefPencere(){if(!S.draft.hedefAcik)return'';const v=hedefBilgi();
  return`<button class="perde" data-a="hedefkapat" aria-label="Kapat"></button><div class="hedef-pencere" role="dialog" aria-label="Nereye gidiyorsun?"><div class="row"><b>Nereye gidiyorsun?</b><button class="kapat-tus" data-a="hedefkapat">Kapat</button></div>
  <input id="hedefAra" data-k="hedefAra" placeholder="İlçe ara…" autocomplete="off" value="${esc(S.draft.hedefAra||'')}">${v.son.length?`<small>Son seçtiklerin</small><div class="ilceler">${v.son.map(a=>ilceTus(a,v.secili)).join('')}</div>`:''}<div id="ilceListe">${ilceListesi()}</div>${v.secili?'<button class="btn" data-a="hedefsil">Hedefi kaldır</button>':''}</div>`}
document.addEventListener('input',e=>{if(e.target.id!=='hedefAra')return;S.draft.hedefAra=e.target.value;$('ilceListe').innerHTML=ilceListesi()});
function oneriIslem(a,id){
  if(a==='hedefac'){S.draft.hedefAcik=true;S.draft.hedefAra='';S.draft.yaka='';return}
  if(a==='yaka'){S.draft.yaka=S.draft.yaka===id?'':id;return}
  if(a==='hedefsec')hedefYaz(id);else if(a==='hedefsil')hedefYaz('');
  S.draft.hedefAcik=false;S.draft.hedefAra=''}
