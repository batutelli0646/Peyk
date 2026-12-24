const V='peyk-musteri-v35';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('peyk-musteri-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// yalnızca uygulamanın kendi dosyaları önbelleğe alınır; sunucu verisi asla
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
// uygulama ekrandaysa sesi o çalar, telefon bildirimi sessiz düşer
const uygulamaCaldi=metin=>clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const p=l.find(c=>c.visibilityState==='visible'&&c.url.startsWith(self.registration.scope));
  return p?new Promise(ok=>{const k=new MessageChannel();k.port1.onmessage=m=>ok(!!m.data);setTimeout(()=>ok(false),800);p.postMessage({metin},[k.port2])}):false});
self.addEventListener('push',e=>{const d=e.data?.json()||{};e.waitUntil(uygulamaCaldi(d.metin).then(caldi=>self.registration.showNotification(d.baslik||'Peyk',{body:d.metin||'',icon:'icon-192.png',badge:'icon-192.png',silent:caldi})))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>{const p=l.find(c=>c.url.startsWith(self.registration.scope));return p?p.focus():clients.openWindow('./')}))});
