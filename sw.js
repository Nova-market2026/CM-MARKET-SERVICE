// Version ULTRA SÛRE pour Supabase - Ne met RIEN en cache
self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  // On laisse TOUT passer sur internet, on ne bloque rien
  // Supabase, app.js, images, tout est toujours frais
  return;
});
