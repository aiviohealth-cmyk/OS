/**
 * Service Worker for offline-first Doku-Modul
 * Handles caching, background sync, and offline fallback
 */

const CACHE_NAME = 'aivio-doku-v1';
const API_CACHE = 'aivio-api-v1';

const RUNTIME_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
];

const API_ENDPOINTS = [
  '/api/doc-entries',
  '/api/care-plans',
  '/api/sis-assessments',
  '/api/doc-templates',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(RUNTIME_ASSETS);
      self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== API_CACHE)
          .map((key) => caches.delete(key))
      );
      self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests (handled by client-side queueing)
  if (request.method !== 'GET') {
    return;
  }

  // API calls: network first, fall back to cache
  if (API_ENDPOINTS.some((endpoint) => url.pathname.startsWith(endpoint))) {
    event.respondWith(networkFirst(request));
    return;
  }

  // Assets: cache first, fall back to network
  if (isAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Navigation: network first
  event.respondWith(networkFirst(request));
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-doku-entries') {
    event.waitUntil(syncDokuEntries());
  }
});

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(API_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response('Offline', { status: 503 });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('Offline', { status: 503 });
  }
}

async function syncDokuEntries() {
  // Trigger sync via client message
  const clients = await self.clients.matchAll();
  clients.forEach((client) => {
    client.postMessage({ type: 'SYNC_REQUEST' });
  });
}

function isAsset(url) {
  return /\.(js|css|png|jpg|svg|woff2)$/.test(url.pathname);
}
