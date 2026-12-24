const V='peyk-yonetici-v11';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('peyk-yonetici-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// yalnızca uygulamanın kendi dosyaları önbelleğe alınır; sunucu verisi asla
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
