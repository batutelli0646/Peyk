// Müşteri kartı, kurye raporu ve işletme aylık ekstresi (telefon ve bilgisayar aynı içerik)
const teslimGunu=o=>gunu(o.teslim_zamani||o.olusturma);
const topla=(l,f)=>l.reduce((t,x)=>t+f(x),0);
const rKutu=(ad,deger,alt)=>`<div class="card rkutu"><span class="mut">${ad}</span><b>${deger}</b>${alt?`<small class="mut">${alt}</small>`:''}</div>`;
const rIs=o=>{const d=duraklar(o);return `<div class="yap"><div><b>#${o.id} · ${d.map(x=>esc(x.ilce)).join(' → ')}</b><span class="mut">${zaman(o.teslim_zamani||o.planli||o.olusturma)} · ${DURUM[o.durum]} · ${tl(o.ucret)}</span></div><button data-a="alt" data-id="is:${o.id}">Aç</button></div>`};
const rBas=(baslik,geriId)=>`<header><button class="ikon" data-a="alt" data-id="${geriId}" aria-label="Geri">←</button><h1 style="flex:1">${baslik}</h1></header>`;

// ---- müşteri kartı ----
function musteriKartIc(id){const p=S.profil.find(x=>x.id===id);if(!p)return bos('Müşteri bulunamadı.');
  const l=S.siparis.filter(o=>o.musteri===id).sort((a,b)=>new Date(b.olusturma)-new Date(a.olusturma)),biten=l.filter(o=>o.durum==='teslim'),iptal=l.filter(o=>o.durum==='iptal'),
    harcama=topla(biten,o=>o.ucret),ay=gunu(Date.now()).slice(0,7),buAy=biten.filter(o=>teslimGunu(o).startsWith(ay)),isl=S.isletme.find(i=>i.kullanici===id),
    yol={};for(const o of l){if(o.durum==='iptal')continue;const d=duraklar(o);if(d.length<2)continue;const k=d[0].ilce+' → '+d.at(-1).ilce;yol[k]=(yol[k]||0)+1}
  const sik=Object.entries(yol).sort((a,b)=>b[1]-a[1]).slice(0,3),t=gunluk_(id);
  return `${telBag(p.tel,'Müşteriyi ara','btn p')}<div class="rdort">${rKutu('Toplam harcama',tl(harcama),biten.length?'ortalama '+tl(Math.round(harcama/biten.length)):'')}${rKutu('Bu ay',tl(topla(buAy,o=>o.ucret)),buAy.length+' teslim')}${rKutu('Gönderi',l.length,biten.length+' teslim')}${rKutu('İptal',iptal.length,iptal[0]?.iptal_neden?'son: '+esc(iptal[0].iptal_neden):'')}</div>
  <div class="card">${row('Telefon',esc(p.tel||'-'))}${row('İlk gönderi',l.length?zaman(l.at(-1).olusturma):'-')}${row('Son gönderi',l.length?zaman(l[0].olusturma):'-')}${p.ozel_kalan>0?row('Özel indirim',(p.ozel_yuzde?'%'+p.ozel_yuzde:tl(p.ozel_tutar))+' · '+p.ozel_kalan+' gönderi')+(p.ozel_not?`<span class="mut">${esc(p.ozel_not)}</span>`:''):''}${p.engelli?chip('Engelli',1):''}${isl?btn('alt','İşletme carisini aç',0,'isl:'+id):''}</div>
  ${sik.length?`<b>En çok gönderdiği yollar</b><div class="card">${sik.map(([k,n])=>row(esc(k),n)).join('')}</div>`:''}${t.length?`<div class="card">${t.map(tekrarSatir).join('')}</div>`:''}
  <b>Geçmiş işler · ${l.length}</b>${l.slice(0,30).map(rIs).join('')||bos('Henüz gönderisi yok.')}
  <div class="card">${btn('alt',p.ozel_kalan>0?'İndirimi değiştir':'Özel indirim tanımla',0,'m:'+id)}${engelDugme(p)}</div>`}

// ---- kurye raporu ----
const RDONEM=[['gun','Bugün'],['hafta','Bu hafta'],['ay','Bu ay'],['tum','Tümü']];
function raporVeri(){const tur=S.draft.kr||'ay',bugun=gunu(Date.now()),
    bas=tur==='gun'?bugun:tur==='hafta'?new Date(Date.parse(bugun)-(new Date(bugun).getUTCDay()+6)%7*864e5).toISOString().slice(0,10):tur==='ay'?bugun.slice(0,7)+'-01':'';
  const l=S.profil.filter(p=>p.rol==='kurye'&&!p.silindi&&p.onay).map(k=>{const t=S.siparis.filter(o=>o.kurye===k.id&&o.durum==='teslim'&&teslimGunu(o)>=bas),p=(S.puan||[]).filter(x=>x.kurye===k.id),gunler={};
    for(const o of t){const g=gunler[teslimGunu(o)]??={is:0,ciro:0,kom:0};g.is++;g.ciro+=o.ucret;g.kom+=o.komisyon}
    return{k,teslim:t.length,ciro:topla(t,o=>o.ucret),kom:topla(t,o=>o.komisyon),gec:t.filter(gecKaldi).length,puan:p.length?topla(p,y=>y.yildiz)/p.length:0,oy:p.length,
      birak:(S.birakma||[]).filter(b=>b.kurye===k.id&&b.karar!=='cezasiz'&&gunu(b.zaman)>=bas).length,gunler:Object.entries(gunler).sort((a,b)=>b[0].localeCompare(a[0]))}}).sort((a,b)=>b.kom-a.kom||b.teslim-a.teslim);
  return{tur,l}}
const rGun=g=>new Date(g+'T12:00:00+03:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'short'});
const sorunlu=x=>(x.oy&&x.puan<3.5)||(x.teslim>=5&&x.gec/x.teslim>.2)||x.birak>=3;
function kuryeRaporIc(){const{tur,l}=raporVeri();
  if(!l.length)return bos('Onaylı kurye yok. Onayladığın kuryeler burada listelenir.');
  return `<div class="secim cipler">${RDONEM.map(([k,t])=>`<button class="${k===tur?'on':''}" data-a="krdonem" data-id="${k}">${t}</button>`).join('')}</div>
  <div class="rdort">${rKutu('Sana kazandırdığı',tl(topla(l,x=>x.kom)))}${rKutu('Teslim',topla(l,x=>x.teslim))}${rKutu('Ciro',tl(topla(l,x=>x.ciro)))}${rKutu('Geç teslim',topla(l,x=>x.gec))}</div>
  <div class="rliste">${l.map(x=>`<div class="card"><div class="row"><b>${esc(x.k.ad)}</b><span>${sorunlu(x)?chip('Dikkat',1):''} ${x.oy?'★ '+x.puan.toFixed(1)+' ('+x.oy+')':'Puan yok'}</span></div>
    ${row('Sana kazandırdığı',tl(x.kom))}${row('Teslim · ciro',x.teslim+' · '+tl(x.ciro))}${row('Kuryeye kalan',tl(x.ciro-x.kom))}${row('Geç · iş bırakma',x.gec+' · '+x.birak)}
    ${x.gunler.length?`<details><summary>Gün gün · ${x.gunler.length} gün</summary>${x.gunler.slice(0,31).map(([g,v])=>row(rGun(g)+'<br><span class="mut">'+v.is+' iş · ciro '+tl(v.ciro)+'</span>',tl(v.kom))).join('')}</details>`:''}${btn('alt','Kurye kartını aç',0,'k:'+x.k.id)}</div>`).join('')}</div>
  <button class="btn" data-dokum="kurye">Dosya olarak indir</button>`}

// ---- işletme aylık ekstresi ----
const ayAd=a=>new Date(a+'-15T12:00:00+03:00').toLocaleDateString('tr-TR',{month:'long',year:'numeric'});
function ekstreVeri(k){
  const isler=S.siparis.filter(o=>o.musteri===k&&o.durum==='teslim'&&o.veresiye).map(o=>{const d=duraklar(o);return{z:o.teslim_zamani||o.olusturma,tutar:o.ucret,ad:'İş #'+o.id,not:d.map(x=>x.ilce).join(' → '),is:o.id}}),
    hareket=(S.cari||[]).filter(h=>h.musteri===k).map(h=>({z:h.zaman,tutar:h.tutar,ad:CARI_AD[h.tur]||h.tur,not:h.aciklama||''})),
    tum=[...isler,...hareket].sort((a,b)=>new Date(a.z)-new Date(b.z)),simdi=gunu(Date.now()).slice(0,7),
    aylar=[...new Set([simdi,...tum.map(x=>gunu(x.z).slice(0,7))])].sort().reverse().slice(0,12),ay=aylar.includes(S.draft.eay)?S.draft.eay:simdi;
  const l=tum.filter(x=>gunu(x.z).startsWith(ay)),
    // bugünkü borçtan geriye doğru hesaplanır: ay sonu = borç − sonraki ayların hareketleri
    son=isletmeOzet(k).alacak-topla(tum.filter(x=>gunu(x.z).slice(0,7)>ay),x=>x.tutar),devir=son-topla(l,x=>x.tutar),
    nakit=S.siparis.filter(o=>o.musteri===k&&o.durum==='teslim'&&!o.veresiye&&teslimGunu(o).startsWith(ay));
  return{aylar,ay,l,devir,son,nakit,isSay:l.filter(x=>x.is).length,isTop:topla(l.filter(x=>x.is),x=>x.tutar),ek:topla(l.filter(x=>!x.is&&x.tutar>0),x=>x.tutar),dusen:-topla(l.filter(x=>x.tutar<0),x=>x.tutar)}}
const isaretli=n=>(n<0?'−':'+')+tl(Math.abs(n));
function ekstreIc(k){const i=S.isletme.find(x=>x.kullanici===k);if(!i)return bos('İşletme bulunamadı.');const e=ekstreVeri(k);
  return `<div class="secim cipler eay">${e.aylar.map(a=>`<button class="${a===e.ay?'on':''}" data-a="eksay" data-id="${a}">${ayAd(a)}</button>`).join('')}</div>
  <div class="card"><b>${esc(i.unvan)} · ${ayAd(e.ay)}</b>${row('Önceki aydan devreden',tl(e.devir))}${row('Bu ayın işleri · '+e.isSay,'+'+tl(e.isTop))}${e.ek?row('Eklenen borç','+'+tl(e.ek)):''}${row('Ödeme ve indirim','−'+tl(e.dusen))}<div class="row rson"><span>${e.ay===gunu(Date.now()).slice(0,7)?'Güncel borç':'Ay sonu borç'}</span><b>${tl(e.son)}</b></div>${e.nakit.length?`<span class="mut">Ayrıca nakit ödenen ${e.nakit.length} iş: ${tl(topla(e.nakit,o=>o.ucret))} (borca girmez).</span>`:''}</div>
  <b>Hareketler · ${e.l.length}</b><div class="card">${e.l.map(x=>row(esc(x.ad)+'<br><span class="mut">'+zaman(x.z)+(x.not?' · '+esc(x.not):'')+'</span>',isaretli(x.tutar))).join('')||'<span class="mut">Bu ay hareket yok.</span>'}</div>
  <button class="btn p" data-dokum="ekstre:${k}">Ekstreyi indir</button>`}

// indirilecek dosyaların satırları
function raporSatirlari(tur){
  if(tur==='kurye'){const{tur:d,l}=raporVeri(),ad=RDONEM.find(x=>x[0]===d)[1];
    return{ad:'kurye-raporu-'+d,s:[['Dönem','Kurye','Teslim','Ciro','Sana kazandırdığı','Kuryeye kalan','Geç','İş bırakma','Puan'],...l.map(x=>[ad,x.k.ad,x.teslim,x.ciro,x.kom,x.ciro-x.kom,x.gec,x.birak,x.oy?x.puan.toFixed(1):''])]}}
  const e=ekstreVeri(tur.slice(7));
  return{ad:'ekstre-'+e.ay,s:[['Tarih','Hareket','Açıklama','Tutar'],['','Devreden','',e.devir],...e.l.map(x=>[dokumZaman(x.z),x.ad,x.not,x.tutar]),['',ayAd(e.ay)+' sonu borç','',e.son]]}}
