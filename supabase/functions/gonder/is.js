// Bekleyen bildirimleri ve teslim özeti e-postalarını gönderir. Bağımlılıklar dışarıdan verilir (test edilebilsin diye).
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zaman=t=>new Date(t).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'medium',timeStyle:'short'});
export function ozet(o,duraklar){
  const satir=d=>`<li><b>${d.sira?'Teslimat':'Alım'}:</b> ${esc([d.adres,d.ilce].filter(Boolean).join(', '))}${d.teslim_alan?` · ${d.sira?'teslim alan':'teslim eden'}: ${esc(d.teslim_alan)}`:''}${d.bitis?` · ${esc(zaman(d.bitis))}`:''}</li>`;
  return{konu:`Peyk gönderi özeti · No. ${o.id}`,html:`<h2>Gönderin teslim edildi</h2><p>Gönderi No. ${o.id}</p><ul>${[...duraklar].sort((a,b)=>a.sira-b.sira).map(satir).join('')}</ul><p><b>Ücret: ${o.ucret}₺</b>${o.veresiye?' (haftalık hesabına yazıldı)':' (nakit)'}</p><p>Peyk'i kullandığın için teşekkürler.</p>`}}

async function sonuc(q){const{data,error}=await q;if(error)throw new Error(error.message);return data}

export async function calistir({db,push,posta}){
  let v=await sonuc(db.from('vapid').select('*').eq('id',1).maybeSingle());
  if(!v){const k=push.generateVAPIDKeys();await db.from('vapid').insert({id:1,genel:k.publicKey,ozel:k.privateKey});v=await sonuc(db.from('vapid').select('*').eq('id',1).single())}
  const secenek={vapidDetails:{subject:'mailto:peykdestek@gmail.com',publicKey:v.genel,privateKey:v.ozel},TTL:3600};
  const simdi=new Date().toISOString();
  // önce sahiplen: aynı anda iki çağrı aynı bildirimi iki kez göndermesin
  const l=await sonuc(db.from('bildirim').update({gonderildi:simdi}).is('gonderildi',null).select());
  for(const b of l){
    if(Date.now()-new Date(b.olusturma)>36e5)continue;
    let giden=0,gecici=0;
    for(const a of await sonuc(db.from('abonelik').select('*').eq('kullanici',b.kullanici))){
      try{await push.sendNotification({endpoint:a.endpoint,keys:{p256dh:a.p256dh,auth:a.auth}},JSON.stringify({baslik:b.baslik,metin:b.metin,url:b.url}),secenek);giden++}
      catch(e){if(e.statusCode===404||e.statusCode===410)await db.from('abonelik').delete().eq('endpoint',a.endpoint);else{gecici++;console.error('bildirim',e.statusCode||e.message)}}
    }
    // hiçbir telefona ulaşmadıysa sonraki turda yeniden denenir (en çok 3 kez, ilk 1 saat içinde)
    if(!giden&&gecici&&(b.deneme||0)<2)await db.from('bildirim').update({gonderildi:null,deneme:(b.deneme||0)+1}).eq('id',b.id);
  }
  let mail=0;
  if(posta){
    const bekleyen=await sonuc(db.from('eposta').update({gonderildi:simdi}).is('gonderildi',null).lt('deneme',3).select());
    for(const e of bekleyen){
      try{const o=await sonuc(db.from('siparis').select('*').eq('id',e.siparis_id).single());
        const d=await sonuc(db.from('durak').select('*').eq('siparis_id',o.id));
        const u=await db.auth.admin.getUserById(o.musteri),kime=u.data?.user?.email;
        if(kime){const m=ozet(o,d);await posta(kime,m.konu,m.html);mail++}
      }catch(h){await db.from('eposta').update({gonderildi:null,deneme:e.deneme+1,hata:String(h.message||h).slice(0,200)}).eq('siparis_id',e.siparis_id)}
    }
  }
  return{bildirim:l.length,mail}}
