const PAGE_CACHE = 'suki-page-v1';
const ASSET_CACHE = 'suki-asset-v1';
const IMAGE_HOSTS = ['i.ibb.co.com', 'i.ibb.co'];

self.addEventListener('install', event => {
    self.skipWaiting();
    event.waitUntil(caches.open(PAGE_CACHE).then(cache => Promise.allSettled(['./', 'index.html'].map(url => cache.add(url)))));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(key => key.startsWith('suki-') && key !== PAGE_CACHE && key !== ASSET_CACHE).map(key => caches.delete(key))))
        .then(() => self.clients.claim()));
});

async function save(event, cacheName, response) {
    if (!response.ok) return response;
    const copy = response.clone();
    event.waitUntil(caches.open(cacheName).then(cache => cache.put(event.request, copy)).catch(() => {}));
    return response;
}

async function cacheFirst(event) {
    const cache = await caches.open(ASSET_CACHE);
    const hit = await cache.match(event.request, { ignoreVary: true });
    return hit || save(event, ASSET_CACHE, await fetch(event.request));
}

async function networkFirst(event) {
    try {
        return await save(event, PAGE_CACHE, await fetch(event.request));
    } catch (error) {
        const hit = await caches.match(event.request, { ignoreSearch: true });
        if (hit) return hit;
        throw error;
    }
}

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    const local = url.origin === self.location.origin;
    if (IMAGE_HOSTS.includes(url.hostname) || (local && /\.(otf|ttf)$/i.test(url.pathname))) event.respondWith(cacheFirst(event));
    else if (local) event.respondWith(networkFirst(event));
});
