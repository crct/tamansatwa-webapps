(function (window, document) {
    'use strict';

    var DEFAULTS = {
        seo_site_title: 'TamanSatwa — Bursa Tanaman & Satwa Terbesar di Indonesia',
        seo_tagline: 'Bursa Tanaman & Satwa Terbesar di Indonesia',
        seo_meta_description: 'Pusat tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, serta berbagai kebutuhan flora dan fauna dalam satu platform.',
        seo_keywords: 'TamanSatwa, bursa tanaman dan satwa, tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, pet shop online, flora dan fauna Indonesia',
        seo_canonical_url: 'https://tamansatwa.id',
        store_name: 'TAMANSATWA OFC Depok',
        store_address: 'Jl. Nusantara No. 12A, Pasir Gunung Selatan, Kec. Cimanggis, Kota Depok',
        store_lat: -6.3546,
        store_lng: 106.8457,
        whatsapp_cs: '081200001111',
        email_cs: 'halo@tamansatwa.id',
        operating_hours: 'Senin - Minggu, 08.00 - 21.00 WIB'
    };

    function setMeta(attrName, attrVal, content) {
        if (!content) return;
        var sel = 'meta[' + attrName + '="' + attrVal + '"]';
        var el = document.head.querySelector(sel);
        if (!el) {
            el = document.createElement('meta');
            el.setAttribute(attrName, attrVal);
            document.head.appendChild(el);
        }
        el.setAttribute('content', content);
    }

    function setCanonical(href) {
        if (!href) return;
        var el = document.head.querySelector('link[rel="canonical"]');
        if (!el) {
            el = document.createElement('link');
            el.setAttribute('rel', 'canonical');
            document.head.appendChild(el);
        }
        el.setAttribute('href', href);
    }

    function injectJsonLd(id, payload) {
        if (!payload || !document.head) return;
        var el = document.getElementById(id);
        if (!el) {
            el = document.createElement('script');
            el.type = 'application/ld+json';
            el.id = id;
            document.head.appendChild(el);
        }
        el.textContent = JSON.stringify(payload);
    }

    function buildBaseGraph(cfg) {
        var base = String(cfg.seo_canonical_url || DEFAULTS.seo_canonical_url).replace(/\/+$/, '');
        return {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'Organization',
                    '@id': base + '/#organization',
                    name: 'TamanSatwa',
                    alternateName: cfg.store_name || DEFAULTS.store_name,
                    description: cfg.seo_meta_description || DEFAULTS.seo_meta_description,
                    url: base + '/',
                    logo: base + '/images/favicon.png',
                    email: cfg.email_cs || DEFAULTS.email_cs,
                    telephone: cfg.whatsapp_cs || DEFAULTS.whatsapp_cs,
                    address: {
                        '@type': 'PostalAddress',
                        streetAddress: cfg.store_address || DEFAULTS.store_address,
                        addressCountry: 'ID'
                    }
                },
                {
                    '@type': 'WebSite',
                    '@id': base + '/#website',
                    url: base + '/',
                    name: cfg.seo_site_title || DEFAULTS.seo_site_title,
                    description: cfg.seo_meta_description || DEFAULTS.seo_meta_description,
                    inLanguage: 'id-ID',
                    publisher: { '@id': base + '/#organization' },
                    potentialAction: {
                        '@type': 'SearchAction',
                        target: base + '/search.html?q={search_term_string}',
                        'query-input': 'required name=search_term_string'
                    }
                }
            ]
        };
    }

    function applySeo(raw) {
        var cfg = Object.assign({}, DEFAULTS, raw || {});
        var base = String(cfg.seo_canonical_url || DEFAULTS.seo_canonical_url).replace(/\/+$/, '');
        var path = (window.location && window.location.pathname) ? window.location.pathname : '/index.html';
        var isHome = path === '/' || /\/index\.html$/i.test(path);
        var cleanPath = path.replace(/^\/apps\/storefront/, '') || '/index.html';

        if (isHome) {
            document.title = cfg.seo_site_title;
            setMeta('name', 'description', cfg.seo_meta_description);
            setMeta('property', 'og:title', cfg.seo_site_title);
            setMeta('property', 'og:description', cfg.seo_meta_description);
            setMeta('name', 'twitter:title', cfg.seo_site_title);
            setMeta('name', 'twitter:description', cfg.seo_meta_description);
        }

        setMeta('name', 'keywords', cfg.seo_keywords);
        setCanonical(base + (isHome ? '/' : cleanPath));
        setMeta('property', 'og:url', base + (isHome ? '/' : cleanPath));
        setMeta('property', 'og:site_name', 'TamanSatwa');
        injectJsonLd('tsSeoBaseJsonLd', buildBaseGraph(cfg));
    }

    window.TS_SEO = {
        setEntitySchema: function (schemaObj) {
            injectJsonLd('tsSeoEntityJsonLd', schemaObj);
        },
        updatePageMeta: function (opts) {
            if (!opts) return;
            if (opts.title) {
                document.title = opts.title;
                setMeta('property', 'og:title', opts.title);
                setMeta('name', 'twitter:title', opts.title);
            }
            if (opts.description) {
                setMeta('name', 'description', opts.description);
                setMeta('property', 'og:description', opts.description);
                setMeta('name', 'twitter:description', opts.description);
            }
            if (opts.image) {
                setMeta('property', 'og:image', opts.image);
                setMeta('name', 'twitter:image', opts.image);
            }
            var canonicalPath = (window.location && window.location.pathname) ? window.location.pathname.replace(/^\/apps\/storefront/, '') : '';
            if (canonicalPath) {
                var canonicalFull = (opts.url && /^https?:\/\//i.test(opts.url))
                    ? opts.url
                    : (DEFAULTS.seo_canonical_url.replace(/\/+$/, '') + canonicalPath);
                setCanonical(canonicalFull);
                setMeta('property', 'og:url', canonicalFull);
            }
        }
    };

    var isLiveServer = window.location && window.location.pathname.indexOf('/apps/storefront/') !== -1;
    var url = isLiveServer ? '/v1/settings' : '/v1/settings';
    if (typeof fetch === 'function') {
        fetch(url)
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (data) { applySeo(data); })
            .catch(function () { applySeo(DEFAULTS); });
    } else {
        applySeo(DEFAULTS);
    }
})(window, document);
