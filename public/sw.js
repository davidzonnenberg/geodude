// Everything is cached on first visit, so the app works without the server.
// Each open refreshes the cache in the background; the next open shows the new version.
const CACHE='geodude-v10';
const FILES=['./','index.html','app.js','learn.js','challenge.js','sync.js','home.js','data.js','d3-array.min.js','d3-geo.min.js','topojson-client.min.js','manifest.json','icon-192.png','icon-512.png','icon-maskable.png',
  ...['Europe','Africa','Asia','North-America','South-America','Oceania'].map(r=>`flags-${r}.webp`)];
const fresh=u=>new Request(u,{cache:'no-cache'});
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(fresh))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  if(new URL(e.request.url).pathname.includes('/sync/'))return; // progress always comes from the server
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net}));
});
