// Live-First Service Worker for Trust Logistic Desktop/Mobile PWA
// Ensures installability without serving stale API or page data.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass all requests straight to network for 100% live data
  if (event.request.method !== 'GET') return;
});
