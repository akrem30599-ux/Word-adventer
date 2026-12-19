/* SELF_UPDATE_V156: single current version; every old cache deleted on activate */
const CACHE = "word-adventure-v156";
const ASSETS = ["./", "./index.html", "./manifest.json?v=156", "./icon.svg?v=156",
  "./style.css?v=156", "./data.js?v=156", "./game.js?v=156",
  "./images/words.b64.json?v=156", "./images/fox.b64.json?v=156",
  "./images/scarves.b64.json?v=156", "./images/map.b64.json?v=156",
  "./images/home.b64.json?v=156", "./images/helpers.b64.json?v=156",
  "./images/home-world.svg?v=156"];
self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled(ASSETS.map(async u => {
      const r = await fetch(u, { cache: "reload" });
      if (r && r.ok) await c.put(u, r.clone());
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    // Delete ALL old versions unconditionally.
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const isCode = e.request.mode === "navigate" ||
    /\.(?:html|js|css)$/.test(url.pathname) || url.pathname.endsWith("/sw.js");
  if (isCode) {
    // Network-first, bypassing HTTP cache, so a new version always wins.
    // On slow network we still update the cache in the background.
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const net = fetch(e.request.url, { cache: "no-store" }).then(async r => {
        if (r && r.ok) {
          await c.put(e.request.mode === "navigate" ? "./index.html" : e.request, r.clone());
        }
        return r;
      });
      try {
        return await Promise.race([
          net,
          new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000))
        ]);
      } catch (err) {
        net.catch(() => {}); // background cache refresh continues
        const hit = await c.match(e.request) ||
          (e.request.mode === "navigate" ? await c.match("./index.html") : null);
        if (hit) return hit;
        return net; // nothing cached: wait for network rather than fail
      }
    })());
    return;
  }
  // Assets: exact-version cache-first (no ignoreSearch: ?v= decides).
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request);
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r && r.ok) c.put(e.request, r.clone());
    return r;
  })());
});
