const CACHE = "word-adventure-v116";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon.svg","./assets/lottie_light.min.js","./assets/fox/idle.json","./assets/fox/happy.json","./assets/fox/sad.json","./assets/fox/celebrate.json","./assets/fox/think.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put("./index.html", copy));
      return r;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    /* FOX3D_HOME_V113: runtime-cache lazy 3D assets after first home load, never precache them */
    try{
      const u=new URL(e.request.url);
      if(e.request.method==="GET"&&u.origin===self.location.origin&&u.pathname.includes("/assets/")&&r.ok){
        const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));
      }
    }catch(err){}
    return r;
  })));
});
