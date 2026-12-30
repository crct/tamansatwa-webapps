'use strict';

var CACHE_NAME = 'tamansatwa-static-v1';

self.addEventListener('install', function (event) {
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(
                keys.filter(function (k) { return k !== CACHE_NAME; })
                    .map(function (k) { return caches.delete(k); })
            );
        }).then(function () {
            return self.clients.claim();
        })
    );
});

self.addEventListener('fetch', function (event) {
    var req = event.request;
    if (!req || req.method !== 'GET') return;

    var url;
    try {
        url = new URL(req.url);
    } catch (e) {
        return;
    }

    if (url.origin !== self.location.origin) return;
    if (url.pathname.indexOf('/v1/') === 0 || url.pathname === '/v1') return;
    if (req.mode === 'navigate' || /\.html($|\?)/i.test(url.pathname)) return;

    if (/\/(assets|images)\//.test(url.pathname)) {
        event.respondWith(
            caches.open(CACHE_NAME).then(function (cache) {
                return cache.match(req).then(function (cached) {
                    var networkFetch = fetch(req).then(function (res) {
                        if (res && res.ok && res.type === 'basic') {
                            cache.put(req, res.clone());
                        }
                        return res;
                    }).catch(function () {
                        return cached;
                    });
                    return cached || networkFetch;
                });
            })
        );
    }
});
