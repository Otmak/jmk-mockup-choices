/* Keeps the site on the device so it opens without internet. Written by build.py. */
var CACHE = "jmkf-0e0b1b7945";
var FILES = ["accountability/index.html", "assets/css/site.css?v=362fdea4", "assets/img/seal.svg", "index.html", "legacy/index.html", "people/index.html", "programmes/disability-inclusion/index.html", "programmes/education-support/index.html", "programmes/food-security/index.html", "programmes/health-nutrition/index.html", "programmes/inclusive-schools/index.html", "programmes/index.html", "programmes/livelihoods/index.html", "support/index.html"];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (event) {
  var here = self.registration.scope;
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.map(function (name) {
      if (name === CACHE || name.indexOf("jmkf-") !== 0) return null;
      /* Other versions of the site may share this address while they are being compared. */
      return caches.open(name).then(function (c) { return c.keys(); }).then(function (kept) {
        /* An empty one may belong to a version that is still saving, so leave it. */
        return kept.length && kept[0].url.indexOf(here) === 0 ? caches.delete(name) : null;
      });
    }));
  }).then(function () { return self.clients.claim(); }));
});

/* Pages: try the internet for three seconds, then use the saved copy. Everything else: saved copy first. */
self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET" || request.url.indexOf(self.registration.scope) !== 0) return;
  var saved = caches.open(CACHE).then(function (c) {
    return c.match(request, { ignoreSearch: request.mode === "navigate" }).then(function (hit) {
      return hit || (request.mode === "navigate" ? c.match(request.url.split(/[?#]/)[0].replace(/\/?$/, "/index.html")) : undefined);
    });
  });
  if (request.mode !== "navigate") {
    event.respondWith(saved.then(function (hit) { return hit || fetch(request); }));
    return;
  }
  event.respondWith(new Promise(function (resolve, reject) {
    var timer = setTimeout(function () { saved.then(function (hit) { if (hit) resolve(hit); }); }, 3000);
    fetch(request).then(function (fresh) { clearTimeout(timer); resolve(fresh); }, function (error) {
      saved.then(function (hit) { if (hit) resolve(hit); else reject(error); });
    });
  }));
});
