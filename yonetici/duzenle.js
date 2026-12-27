// İş düzeltme (ücret, adres, kurye) ve müşteriye özel indirim
const surenMi=o=>['bekliyor','kabul','alindi'].includes(o.durum);
const duzenleDugme=o=>surenMi(o)?btn('alt','Düzelt / kurye değiştir',0,'is:'+o.id):'';
// bolum: 'kurye' yalnız kurye seçimi, 'is' yalnız ücret ve adres; boşsa ikisi de
function duzenleEkran(id,bolum){const o=S.siparis.find(x=>x.id===id);
  if(!o||!surenMi(o))return geri('İş #'+id)+`<main>${sonIslem()}${bos('Bu iş artık düzeltilemez.')}</main>`;
  const uygun=S.profil.filter(k=>k.rol==='kurye'&&k.onay&&!k.silindi&&(o.tur!=='oncelikli'||k.arac==='motor')&&(o.arac!=='araba'||k.arac==='araba'));
  return geri('İş #'+id+' düzelt')+`<main>${sonIslem()}${bolum==='is'?'':`<div class="card">${row('Durum',DURUM[o.durum])}${row('Kurye',esc(o.kurye_ad||'Henüz yok'))}${sec('du.kurye'+id,'Kuryeyi değiştir',[['',o.durum==='alindi'?'Seç':'Havuza geri koy'],...uygun.map(k=>[k.id,esc(k.ad)+(k.musait?'':' (molada)')])],o.kurye||'')}${btn('kuryedegis','Kuryeyi kaydet',0,id)}</div>`}${bolum==='kurye'?'':`
  <div class="card">${field('du.ucret'+id,'Ücret (₺)',o.ucret,'inputmode="numeric"')}<span class="mut">Komisyon oranı aynı kalır. Adres değişince ücret kendiliğinden değişmez.</span></div>
  ${duraklar(o).map((d,i)=>d.bitis?`<div class="card mut">${esc(tamAdres(d))}<br>Tamamlandı</div>`:`<div class="card"><b>${i?'Teslimat adresi':'Alım adresi'}</b>${pick('du.i'+d.id,'İlçe',d.ilce)}${field('du.a'+d.id,'Adres',d.adres)}${field('du.n'+d.id,'Kişi',d.ad||'')}${field('du.t'+d.id+'.tel','Telefon',d.tel||'','inputmode="tel"')}</div>`).join('')}
  ${btn('duzenlekaydet','Değişiklikleri kaydet',1,id)}`}</main>`}
function indirimEkran(id){const p=S.profil.find(x=>x.id===id);if(!p)return geri('Müşteri')+'<main></main>';
  return geri(esc(p.ad||'Müşteri'))+`<main>${sonIslem()}<div class="card">${p.ozel_kalan>0?row('Şu anki',(p.ozel_yuzde?'%'+p.ozel_yuzde:tl(p.ozel_tutar))+' · '+p.ozel_kalan+' gönderi'):''}<div class="two">${field('oz.yuzde','İndirim %','','inputmode="numeric"')}${field('oz.tutar','veya tutar (₺)','','inputmode="numeric"')}</div>${field('oz.adet','Kaç gönderide geçerli?','1','inputmode="numeric"')}${field('oz.not','Not (örn. gecikme için özür)')}${btn('ozelver','İndirimi tanımla',1,id)}${p.ozel_kalan>0?btn('ozelsil','İndirimi kaldır',0,id):''}<span class="mut">Sınır yok: %100 yazarsan gönderi bedava olur. Kurye payını eksiksiz alır; müşteriden alınmayan kısım teslimde kuryenin bakiyesine alacak yazılır.</span></div></main>`}
async function duzenleIslem(a,id){
  if(a==='ehliyetkaydet'){const k=S.profil.find(p=>p.id===id),t=val('eb.'+id,k?.ehliyet_bitis||'');if(!/^\d{4}-\d\d-\d\d$/.test(t))return toast('Tarih seç');const r=await cagir('ehliyet_tarih',{p_id:id,p_tarih:t},'Tarih kaydedildi');if(!r.error){delete S.draft.eb;await yukle(true);draw(true)}}
  if(a==='kuryedegis'){const o=S.siparis.find(x=>x.id===+id),k=val('du.kurye'+id,o.kurye||'');if((k||null)===(o.kurye||null))return toast('Önce başka bir seçim yap');const r=await cagir('kurye_degistir',{p_id:+id,p_kurye:k||null},'Kurye değişti');if(!r.error)delete S.draft.du}
  if(a==='duzenlekaydet'){const o=S.siparis.find(x=>x.id===+id),u=String(val('du.ucret'+id,o.ucret)).trim();if(!(tamSayi(u)>0))return toast(SAYI_HATA);
    const d=duraklar(o).filter(x=>!x.bitis).map(x=>({id:x.id,ilce:val('du.i'+x.id,x.ilce),adres:String(val('du.a'+x.id,x.adres)).trim(),ad:String(val('du.n'+x.id,x.ad||'')).trim(),tel:val('du.t'+x.id+'.tel',x.tel||'')}));
    const r=await cagir('yonetici_duzenle',{p_id:+id,p:{ucret:String(tamSayi(u)),duraklar:d}},'Kaydedildi');if(!r.error){delete S.draft.du;S.alt='';draw(true)}}
  if(a==='ozelver'){const f=S.draft.oz||{},bosMu=x=>!String(x??'').trim();const y=bosMu(f.yuzde)?0:tamSayi(f.yuzde),t=bosMu(f.tutar)?0:tamSayi(f.tutar),n=bosMu(f.adet)?1:tamSayi(f.adet);if(y===null||t===null||!(n>0))return toast(SAYI_HATA);const r=await cagir('ozel_indirim_ver',{p_id:id,p_yuzde:y,p_tutar:t,p_adet:n,p_not:f.not||''},'İndirim tanımlandı');if(!r.error){delete S.draft.oz;S.alt='musteriler';draw(true)}}
  if(a==='ozelsil'){await cagir('ozel_indirim_ver',{p_id:id,p_yuzde:0,p_tutar:0,p_adet:0},'İndirim kaldırıldı')}
  if(a==='kkom'){const n=tamSayi(val('kk.'+id));if(n===null||n<0||n>100)return toast('0 ile 100 arası yaz');const r=await cagir('kurye_indirim',{p_id:id,p_yuzde:n},'Kaydedildi');if(!r.error)delete S.draft.kk?.[id]}
}
