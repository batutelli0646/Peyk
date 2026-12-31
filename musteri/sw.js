const V='peyk-musteri-v76';
// sokak listesi uygulamayla birlikte iner; güncellemelerde yeniden indirilmez (liste değişirse dosya ve SOKAK adı büyür)
const SOKAK='peyk-sokak-1',SOKAK_DOSYA='../sokak/istanbul-1.json';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(SOKAK).then(async c=>{if(!await c.match(SOKAK_DOSYA))await c.add(SOKAK_DOSYA)}).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('peyk-musteri-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// yalnızca uygulamanın kendi dosyaları önbelleğe alınır; sunucu verisi asla
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  if(e.request.url.endsWith('/sokak/istanbul-1.json'))return e.respondWith(caches.open(SOKAK).then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r})));
  const ag=fetch(e.request,{cache:'no-cache'}).then(async r=>{if(r.ok){const k=r.clone();await(await caches.open(V)).put(e.request,k)}return r});
  e.waitUntil(ag.catch(()=>{}));
  // internet 2 sn'de yanıt vermezse telefondaki kopya açılır, gelen yeni dosya bir sonrakine kalır
  e.respondWith(caches.match(e.request,{cacheName:V}).then(k=>k?Promise.race([ag,new Promise(t=>setTimeout(()=>t(k),2000))]).catch(()=>k):ag))});
// uygulama ekrandaysa sesi o çalar, telefon bildirimi sessiz düşer
const uygulamaCaldi=metin=>clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const p=l.find(c=>c.visibilityState==='visible'&&c.url.startsWith(self.registration.scope));
  return p?new Promise(ok=>{const k=new MessageChannel();k.port1.onmessage=m=>ok(!!m.data);setTimeout(()=>ok(false),800);p.postMessage({metin},[k.port2])}):false});
self.addEventListener('push',e=>{const d=e.data?.json()||{};e.waitUntil(uygulamaCaldi(d.metin).then(caldi=>self.registration.showNotification(d.baslik||'Peyk',{body:d.metin||'',icon:'icon-192.png',badge:'icon-192.png',silent:caldi})))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>{const p=l.find(c=>c.url.startsWith(self.registration.scope));return p?p.focus():clients.openWindow('./')}))});
