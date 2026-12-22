/* SENTINEL offline shell. Never caches /api, so private data stays out of Cache Storage. */
const C = "sentinel-v1";
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const c = await caches.open(C);
  const res = await fetch("/", { cache: "no-store" });
  await c.put("/", res.clone());
  const html = await res.text();
  const urls = new Set([...html.matchAll(/["'(](\/_next\/static\/[^"')\\\s]+)/g)].map((m) => m[1]));
  ["deer", "turkey", "bear", "bobcat", "brook-trout", "brown-trout", "channel-catfish", "largemouth-bass", "red-drum", "wood-duck", "mourning-dove", "bobwhite", "alligator", "gopher-tortoise"].forEach((s) => urls.add(`/species/${s}.jpg`));
  ["/manifest.webmanifest", "/icons/icon-192.png"].forEach((u) => urls.add(u));
  await Promise.all([...urls].map((u) => c.add(u).catch(() => {})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (e.request.mode === "navigate") {
    e.respondWith((async () => {
      const c = await caches.open(C);
      try {
        const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 4000))]);
        if (r.ok && u.pathname === "/") c.put("/", r.clone());
        return r;
      } catch { return (await c.match("/")) || Response.error(); }
    })());
    return;
  }
  if (u.pathname.startsWith("/_next/static/") || u.pathname.startsWith("/species/") || u.pathname.startsWith("/icons/") || u.pathname === "/manifest.webmanifest") {
    e.respondWith((async () => {
      const c = await caches.open(C), hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    })());
  }
});
