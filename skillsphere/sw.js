/* SkillSphere website version — offline cache scoped to /skillsphere/.
   Profile, progress and portfolio data stay in the visitor phone's
   localStorage; nothing personal is sent to a server. */
var CACHE = "skillsphere-web-v3";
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
        /* Only clean old SkillSphere caches; never touch other apps. */
        return (key.indexOf("skillsphere-") === 0 && key !== CACHE)
          ? caches.delete(key) : null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/skillsphere/") !== 0) return;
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
