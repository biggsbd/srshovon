/* SkillSphere Marketplace — service worker v46 (network-first, own cache only)
   Fix8-A: page, manifest, precache list আর cache নাম — সব একই v46।
   আগের ভুল: cache নাম v31 হলেও precache list-এ ?v=30 ছিল, তাই offline-এ
   পুরনো page আসতে পারত। এখন VERSION এক জায়গা থেকে সব তৈরি হয়। */
const VERSION = "v46";
const CACHE = "skillsphere-market-" + VERSION;
const PREFIX = "skillsphere-market-";
const SHELL = "./index.html?v=" + VERSION.slice(1);
const FILES = [
  "./?v=" + VERSION.slice(1),
  SHELL,
  "./manifest.webmanifest?v=" + VERSION.slice(1),
  "./icon.svg?v=" + VERSION.slice(1),
  "./supabase.js?v=" + VERSION.slice(1)
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    /* Shell (index) precache ব্যর্থ হলে install-ই ব্যর্থ হবে: পুরনো SW
       চলতে থাকবে, খালি নতুন cache পুরনোটাকে মুছে ফেলবে না। */
    const shellRes = await fetch(SHELL, { cache: "no-store" });
    if (!shellRes.ok) throw new Error("shell precache failed: " + shellRes.status);
    await c.put(SHELL, shellRes);
    await Promise.all(FILES.filter(u => u !== SHELL).map(u =>
      fetch(u, { cache: "no-store" })
        .then(r => { if (r.ok) return c.put(u, r); })
        .catch(() => {})
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    /* Delete ONLY old SkillSphere Marketplace caches. Other apps on this
       domain (hisaab/stock/order/team) keep their offline caches. */
    await Promise.all(
      keys.filter(k => k.startsWith(PREFIX) && k !== CACHE)
          .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

function offlinePage() {
  /* কোনো save করা page-ই না থাকলে সৎ offline বার্তা — ভুয়া/পুরনো page নয়। */
  const html = "<!doctype html><html lang=\"bn\"><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
    "<title>SkillSphere — Internet নেই</title>" +
    "<body style=\"font-family:system-ui,sans-serif;padding:32px 20px;text-align:center;color:#142B55\">" +
    "<h1>📴 Internet নেই</h1>" +
    "<p>SkillSphere এখন খোলা যাচ্ছে না, আর এই ফোনে save করা copy-ও পাওয়া যায়নি।<br>" +
    "Internet চালু করে আবার চেষ্টা করুন।</p>" +
    "<p><button onclick=\"location.reload()\" style=\"padding:12px 22px;font-size:16px;border:0;border-radius:12px;background:#142B55;color:#fff\">↻ আবার চেষ্টা করুন</button></p>" +
    "</body></html>";
  return new Response(html, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  });
}

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; /* Supabase API: SW ছোঁবে না */
  if (!url.pathname.includes("/skillsphere-market/")) return;
  const isHTML = e.request.mode === "navigate" ||
                 url.pathname.endsWith("/") || url.pathname.endsWith(".html");
  e.respondWith((async () => {
    try {
      const res = await fetch(e.request, { cache: "no-store" });
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      /* Offline: শুধু এই v36 cache থেকেই দাও (ignoreSearch: ?v= ছাড়া খুললেও
         একই v46 shell)। অন্য app-এর বা পুরনো version-এর cache নয়। */
      const cache = await caches.open(CACHE);
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      if (isHTML) {
        const shell = await cache.match(SHELL) || await cache.match("./?v=" + VERSION.slice(1));
        if (shell) return shell;
        return offlinePage();
      }
      throw err;
    }
  })());
});
