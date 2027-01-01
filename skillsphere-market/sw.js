/* SkillSphere Marketplace — service worker v25 (network-first, own cache only) */
const CACHE = "skillsphere-market-v25";
const PREFIX = "skillsphere-market-";
const FILES = ["./?v=25", "./index.html?v=25", "./manifest.webmanifest?v=25", "./icon-192.png?v=25", "./icon-512.png?v=25", "./apple-touch-icon.png?v=25", "./icon.svg?v=25", "./supabase.js?v=25"];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(FILES.map(u => fetch(u, {cache:"no-store"}).then(r => { if (r.ok) return c.put(u, r); }).catch(()=>{})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    /* Delete ONLY old SkillSphere Marketplace caches. Other apps
       (hisaab/stock/order/team) keep their offline caches. */
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.includes("/skillsphere-market/")) return;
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
        const shell = await caches.match("./index.html?v=25") || await caches.match("./?v=25");
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
