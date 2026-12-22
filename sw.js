/* ONE_FILE_HOME_V158: index is self-contained; SW never blocks first paint */
const CACHE="word-adventure-v184";
const ASSETS=["./","./index.html","./manifest.json?v=184","./icon.svg?v=184","./images/home-world.svg?v=184"];
self.addEventListener("message",e=>{if(e.data&&e.data.type==="SKIP_WAITING")self.skipWaiting();});
self.addEventListener("install",e=>{e.waitUntil((async()=>{const c=await caches.open(CACHE);await Promise.allSettled(ASSETS.map(async u=>{const r=await fetch(u,{cache:"reload"});if(r&&r.ok)await c.put(u,r.clone());}));/* PUBLISHED_V184: wait for user tap (SKIP_WAITING message) */})());});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();})());});
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 const url=new URL(e.request.url); if(url.origin!==self.location.origin)return;
 if(e.request.mode==="navigate"){
  /* NET_FIRST_V166: never serve a stale cached index while online */
  e.respondWith((async()=>{const c=await caches.open(CACHE);
   const net=fetch(e.request.url,{cache:"no-store"}).then(async r=>{if(r&&r.ok)await c.put("./index.html",r.clone());return r;});
   try{return await Promise.race([net,new Promise((_,rej)=>setTimeout(()=>rej(new Error("t")),3500))]);}
   catch(err){const hit=await c.match("./index.html");if(hit){net.catch(()=>{});return hit;}return net;}
  })());return;
 }
 e.respondWith((async()=>{const c=await caches.open(CACHE);const hit=await c.match(e.request);if(hit)return hit;
  const r=await fetch(e.request);if(r&&r.ok)c.put(e.request,r.clone());return r;})());
});
