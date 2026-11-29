/* Installation shell only. Never cache client data, conversations, API calls or audio. */
const SHELL_CACHE="mycelium-install-shell-v2";
const OFFLINE="/pwa/offline.html";
const SHELL_FILES=[OFFLINE,"/pwa/icon-192.png?v=2"];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(SHELL_CACHE).then(cache=>cache.addAll(SHELL_FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("mycelium-install-shell-")&&key!==SHELL_CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==self.location.origin)return;
  if(SHELL_FILES.includes(url.pathname+url.search)){event.respondWith(caches.match(request).then(cached=>cached||fetch(request)));return}
  if(request.mode!=="navigate")return;
  event.respondWith(fetch(request).catch(async()=>{
    const fallback=await caches.match(OFFLINE);
    return fallback||new Response("Vuelve a conectarte para abrir Mycelium.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  }));
});
