/* SkillSphere Marketplace — service worker v16 (strong cache bust, network-first) */
const CACHE = "skillsphere-market-v16";
const FILES = ["./?v=16", "./index.html?v=16", "./manifest.webmanifest?v=16", "./icon.svg?v=16"];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(FILES.map(u => fetch(u, {cache:"no-store"}).then(r=>{ if(r.ok) return c.put(u,r); }).catch(()=>{})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // Supabase/API: network only
  const isHTML = e.request.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith(".html");
  e.respondWith((async () => {
    try {
      const res = await fetch(e.request, {cache:"no-store"});
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(e.request, {ignoreSearch:true});
      if (hit) return hit;
      if (isHTML) {
        const shell = await caches.match("./index.html?v=16") || await caches.match("./?v=16");
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
