/* হিসাব App — offline cache. হিসাবের data কখনো server-এ যায় না;
   data থাকে visitor-এর phone-এর localStorage / ব্যাকআপ ফাইলে। */
var CACHE = "hisaab-app-v4";
var FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  /* শুধু /hisaab/ এর ভিতরের file; website-এর বাকি অংশে হাত নয় */
  if (url.pathname.indexOf("/hisaab/") !== 0) return;
  event.respondWith(
    fetch(event.request).then(function (response) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
      return response;
    }).catch(function () {
      return caches.match(event.request, { ignoreSearch: true })
        .then(function (cached) { return cached || caches.match("./index.html"); });
    })
  );
});
