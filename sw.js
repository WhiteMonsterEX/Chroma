const cacheName = "chroma-studio-v1.0.1";
const assets = [
  "./",
  "index.html",
  "style.css",
  "studio.js",
  "chroma-180.png",
  "chroma-192.png",
  "chroma-512.png",
  "manifest.webmanifest",
];
self.oninstall = (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(assets)));
self.onfetch = (e) => {
  if (
    !assets.some(
      (path) => new URL(path, self.location.href).href === e.request.url,
    )
  )
    return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (!r.ok) throw Error();
        return r;
      })
      .catch(() => caches.open(cacheName).then((c) => c.match(e.request))),
  );
};
