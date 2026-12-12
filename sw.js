/* Offline shell for the Family Hub. Network-first for code, cache-first for photos. */
const V = "mcgee-hub-v159";
const PHOTO_CACHE = "mcgee-hub-cloud-photos-v1";
const SHELL = ["./", "index.html", "css/hub.css", "js/core.js", "js/logic.js", "js/data.js", "js/menu.js", "js/recipes-book.js", "js/ratings.js", "js/ext-cal.js", "js/app.js", "js/v-home.js", "js/v-calendar.js", "js/v-chores.js", "js/v-meals.js", "js/v-fitness.js", "js/v-workouts.js", "js/v-goals.js", "js/milestones.js", "js/v-settings.js", "js/v-levi.js", "js/v-parents.js", "js/wall.js", "js/music.js", "icon.svg", "manifest.webmanifest", "data/slideshow.js"];
/* New versions wait until the family taps "Refresh" (no surprise reloads mid-task). */
/* cache: "reload" = always pull fresh files from the server when installing (never the browser's 10-minute HTTP cache) */
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))))));
self.addEventListener("message", (e) => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V && k !== PHOTO_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  /* Cache Supabase hub-photos by stable path (ignoring ephemeral ?token=...) so signed URL refreshes never re-download photos */
  if (u.hostname.endsWith("supabase.co") && u.pathname.startsWith("/storage/v1/object/sign/hub-photos/") && !u.pathname.endsWith("/photos.json")) {
    const key = u.origin + u.pathname;
    e.respondWith(caches.open(PHOTO_CACHE).then(async (c) => (await c.match(key)) || fetch(e.request).then((r) => { if (r.ok) c.put(key, r.clone()); return r; })));
    return;
  }
  if (u.hostname.endsWith("supabase.co") || u.hostname.includes("open-meteo") || /spotify\.com$|scdn\.co$|spotifycdn\.com$/.test(u.hostname)) return;
  if (/\.(jpe?g|png|webp)$/i.test(u.pathname)) {
    e.respondWith(caches.open(V + "-img").then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  /* Our own files: ask the server every time (cheap "not modified" check), so a new version shows right after Refresh */
  const net = u.origin === location.origin ? fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }) : fetch(e.request);
  e.respondWith(net.then((r) => { if (r.ok && u.origin === location.origin) caches.open(V).then((c) => c.put(e.request, r.clone())); return r; }).catch(() => caches.match(e.request)));
});
