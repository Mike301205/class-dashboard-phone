// Keeps the last copy of my page on the phone, so it opens with weak or no signal. What it keeps is still encrypted.
// The newest copy wins when the network answers within 6 seconds; otherwise the kept one opens.
const WAIT = 6000;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open("page"), name = url.pathname;  // page.z?<time> is one entry, page.z.
    const fresh = fetch(event.request).then(async response => {
      if (response.ok) await cache.put(name, response.clone());
      return response;
    });
    const kept = await cache.match(name);
    if (!kept) return fresh;
    // Marked, so the page can say it is the copy kept on the phone.
    const headers = new Headers(kept.headers);
    headers.set("X-Kept", "yes");
    const marked = new Response(await kept.blob(), { status: kept.status, headers });
    return Promise.race([fresh.catch(() => marked), new Promise(done => setTimeout(() => done(marked), WAIT))]);
  })());
});
