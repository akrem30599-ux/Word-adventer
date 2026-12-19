/* REFACTOR_V136 · HEARTS_COMPLETE_V136 */
const CACHE = "word-adventure-v155";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon.svg", "./style.css?v=154", "./data.js?v=154", "./game.js?v=154", "./images/words.b64.json?v=137", "./images/fox.b64.json?v=137", "./images/scarves.b64.json?v=137", "./images/map.b64.json?v=137", "./images/home137.b64.json?v=137", "./images/home-world.svg", "./images/helpers.b64.json?v=154"];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Cache each file independently: one failure must not kill offline mode.
    await Promise.allSettled(ASSETS.map(async u => {
      const r = await fetch(u, {cache: "reload"});
      if (r && r.ok) await c.put(u, r.clone());
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const hasIndex = await c.match("./index.html", {ignoreSearch: true});
    if (hasIndex) {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await Promise.race([
          fetch(e.request),
          new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3500))
        ]);
        if (r && r.ok) c.put("./index.html", r.clone());
        return r;
      } catch (err) {
        const hit = await c.match("./index.html", {ignoreSearch: true})
          || await c.match("./", {ignoreSearch: true})
          || await caches.match("./index.html", {ignoreSearch: true});
        if (hit) return hit;
        return new Response("<!doctype html><html lang=ar dir=rtl><meta charset=utf-8><title>مغامرة الكلمات</title><body style='font-family:system-ui;text-align:center;padding:40px'><h1>🦊 مغامرة الكلمات</h1><p>افتح اللعبة مرة واحدة بالإنترنت أولًا، ثم ستعمل دون اتصال.</p></body></html>",
          {headers: {"Content-Type": "text/html; charset=utf-8"}});
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request, {ignoreSearch: true});
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r && r.ok) c.put(e.request, r.clone());
    return r;
  })());
});
