(function () {
    var MODAL_ID = 'tsPromoBannerModal';
    var modalInstance = null;

    function getModalEl() {
        return document.getElementById(MODAL_ID);
    }

    function ensureModal() {
        if (getModalEl()) {
            return;
        }

        document.body.insertAdjacentHTML('beforeend',
            '<div class="modal fade ts-filter-modal transition-bottom screenFull ts-promo-banner-modal" id="' + MODAL_ID + '" tabindex="-1" aria-labelledby="tsPromoBannerTitle" aria-hidden="true">' +
                '<div class="modal-dialog modal-dialog-scrollable ts-filter-sheet-dialog">' +
                    '<div class="modal-content ts-filter-sheet">' +
                        '<div class="ts-filter-sheet-handle" aria-hidden="true"></div>' +
                        '<div class="modal-header ts-filter-sheet-header ts-promo-banner-header">' +
                            '<span class="ts-promo-banner-badge">Campaign Promo</span>' +
                            '<button type="button" class="ts-filter-close" data-bs-dismiss="modal" aria-label="Tutup">' +
                                '<i class="ri-close-line" aria-hidden="true"></i>' +
                            '</button>' +
                        '</div>' +
                        '<div class="modal-body ts-filter-sheet-body ts-promo-banner-body">' +
                            '<div class="ts-promo-banner-image-wrap">' +
                                '<img id="tsPromoBannerImage" src="" alt="">' +
                            '</div>' +
                            '<h2 id="tsPromoBannerTitle" class="ts-promo-banner-title"></h2>' +
                            '<p id="tsPromoBannerDesc" class="ts-promo-banner-desc"></p>' +
                        '</div>' +
                        '<div class="modal-footer ts-filter-sheet-footer">' +
                            '<a id="tsPromoBannerCta" href="#" class="ts-filter-apply is-active ts-promo-banner-cta">' +
                                '<span id="tsPromoBannerCtaText">Kunjungi Website Promo</span>' +
                                '<i class="ri-external-link-line" aria-hidden="true"></i>' +
                            '</a>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>'
        );
    }

    function getImageFromTrigger(trigger) {
        var image = trigger.getAttribute('data-promo-image');
        if (image) {
            return image;
        }

        var img = trigger.querySelector('img');
        if (!img) {
            return '';
        }

        return img.getAttribute('src') || img.getAttribute('data-src') || '';
    }

    function isExternalUrl(url) {
        return /^https?:\/\//i.test(url);
    }

    function isPromoTrigger(el) {
        return !!(el && el.classList && el.classList.contains('ts-promo-banner-trigger') && el.getAttribute('data-promo-title'));
    }

    function open(trigger) {
        if (!trigger || !isPromoTrigger(trigger)) {
            return false;
        }

        ensureModal();

        var modalEl = getModalEl();
        var title = trigger.getAttribute('data-promo-title') || 'Promo TAMANSATWA';
        var desc = trigger.getAttribute('data-promo-desc') || '';
        var url = trigger.getAttribute('data-promo-url') || '#';
        var cta = trigger.getAttribute('data-promo-cta') || 'Kunjungi Website Promo';
        var image = getImageFromTrigger(trigger);

        var imageEl = document.getElementById('tsPromoBannerImage');
        var titleEl = document.getElementById('tsPromoBannerTitle');
        var descEl = document.getElementById('tsPromoBannerDesc');
        var ctaEl = document.getElementById('tsPromoBannerCta');
        var ctaTextEl = document.getElementById('tsPromoBannerCtaText');
        var ctaIcon = ctaEl ? ctaEl.querySelector('i') : null;

        if (imageEl) {
            imageEl.src = image;
            imageEl.alt = title;
        }
        if (titleEl) {
            titleEl.textContent = title;
        }
        if (descEl) {
            descEl.textContent = desc;
        }
        if (ctaEl) {
            ctaEl.href = url;
            if (isExternalUrl(url)) {
                ctaEl.target = '_blank';
                ctaEl.rel = 'noopener noreferrer';
                if (ctaIcon) {
                    ctaIcon.className = 'ri-external-link-line';
                }
            } else {
                ctaEl.removeAttribute('target');
                ctaEl.removeAttribute('rel');
                if (ctaIcon) {
                    ctaIcon.className = 'ri-arrow-right-line';
                }
            }
        }
        if (ctaTextEl) {
            ctaTextEl.textContent = cta;
        }

        var bannerId = trigger.getAttribute('data-banner-id');
        if (bannerId) {
            trackBannerMetric(bannerId, 'click');
        }

        if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
            if (!modalInstance) {
                modalInstance = new bootstrap.Modal(modalEl, {
                    backdrop: true,
                    keyboard: true
                });
            }
            modalInstance.show();
        } else {
            modalEl.classList.add('show');
            modalEl.style.display = 'block';
            modalEl.removeAttribute('aria-hidden');
        }

        return true;
    }

    function bindStandalonePromoBanners() {
        document.addEventListener('click', function (event) {
            var trigger = event.target.closest('a.ts-promo-banner-trigger');
            if (!trigger || !isPromoTrigger(trigger)) {
                return;
            }

            if (trigger.closest('.swiper')) {
                return;
            }

            event.preventDefault();
            open(trigger);
        });
    }

    window.TamansatwaPromoBanner = {
        isPromoTrigger: isPromoTrigger,
        open: open
    };

    function trackBannerMetric(bannerId, kind) {
        if (!bannerId) return;
        var path = '/banners/' + encodeURIComponent(bannerId) + '/' + kind;
        var req = window.TS_API && typeof window.TS_API.post === 'function'
            ? window.TS_API.post(path, {})
            : fetch('/v1' + path, { method: 'POST' });
        Promise.resolve(req).catch(function () {});
    }

    function syncHeroBannersFromApi() {
        var swiperWrapper = document.querySelector('.banner-iklan-swiper .swiper-wrapper');
        if (!swiperWrapper) return;
        var loader = window.TS_API
            ? window.TS_API.getBanners('hero_home')
            : fetch('/v1/banners?placement=hero_home&page_size=20').then(function (r) { return r.json(); });

        loader.then(function (res) {
            if (!res || !Array.isArray(res.items) || !res.items.length) return;
            var triggers = swiperWrapper.querySelectorAll('a.ts-promo-banner-trigger');
            res.items.forEach(function (banner, idx) {
                var trigger = triggers[idx];
                if (!trigger) return;
                trigger.setAttribute('data-banner-id', banner.id);
                trigger.setAttribute('data-promo-image', banner.image_url);
                trigger.setAttribute('data-promo-title', banner.title);
                trigger.setAttribute('data-promo-desc', banner.subtitle);
                trigger.setAttribute('data-promo-url', banner.cta_url);
                trigger.setAttribute('data-promo-cta', banner.cta_label);
                var img = trigger.querySelector('img');
                if (img) {
                    img.setAttribute('src', banner.image_url);
                    img.setAttribute('data-src', banner.image_url);
                    img.setAttribute('alt', banner.title);
                }
                var source = trigger.querySelector('source');
                if (source) {
                    source.setAttribute('srcset', banner.image_url);
                    source.setAttribute('data-srcset', banner.image_url);
                }
                trackBannerMetric(banner.id, 'impression');
            });
        }).catch(function () {
            // Keep static hero slides when API is offline
        });
    }

    var POPUP_PRESETS = {
        cat_food: {
            key: 'cat_food',
            kicker: 'Promo Akhir Tahun',
            headline: 'Makanan Kucing',
            subline: 'Pesta Diskon Spesial Anabul',
            discountLabel: 'DISKON<br>HINGGA',
            discountValue: '50%',
            periodText: 'Berlaku s.d. 31 Desember 2026',
            ctaLabel: 'Belanja Sekarang!',
            ctaUrl: 'toko.html?sub=makanan-kucing',
            packs: [
                { src: 'images/toko/makanan-kucing-1.webp', alt: 'Whiskas Creamy' },
                { src: 'images/toko/makanan-kucing-3.webp', alt: 'Me-O Grain Free' },
                { src: 'images/toko/makanan-kucing-6.webp', alt: 'Equilibrio Adult Cat Food' }
            ]
        },
        dog_food: {
            key: 'dog_food',
            kicker: 'Promo Akhir Tahun',
            headline: 'Treats & Pakan Anjing',
            subline: 'Bikin Anabul Happy!',
            discountLabel: 'DISKON<br>HINGGA',
            discountValue: '50%',
            periodText: 'Berlaku s.d. 31 Desember 2026',
            ctaLabel: 'Belanja Sekarang!',
            ctaUrl: 'toko.html?sub=makanan-anjing',
            dogPortrait: 'images/popup-dog-cutout.png?v=2',
            packs: [
                { src: 'images/toko/makanan-anjing-1.webp', alt: 'Pedigree Dentastix' },
                { src: 'images/toko/makanan-anjing-3.webp', alt: 'Bolt Dog Puppy' },
                { src: 'images/toko/makanan-anjing-2.webp', alt: 'Nature Bridge Dog' }
            ]
        },
        petspot_register: {
            key: 'petspot_register',
            kicker: 'Mitra TAMANSATWA',
            headline: 'Daftar PetSpot',
            subline: 'Promosikan Bisnis Hewan Kamu',
            discountLabel: 'DAFTAR<br>SEKARANG',
            discountValue: 'GRATIS',
            periodText: 'Pet Shop · Klinik · Grooming · Pet Cafe',
            ctaLabel: 'Daftar PetSpot!',
            ctaUrl: 'daftar-petspot.html',
            packs: [
                { src: 'images/petspot-salon.jpg', alt: 'Grooming' },
                { src: 'images/petspot-petshop.jpg', alt: 'Pet Shop' },
                { src: 'images/petspot-rsh.jpg', alt: 'Klinik Hewan' }
            ]
        }
    };

    function resolvePopupPreset(banner) {
        var url = String((banner && banner.cta_url) || '').toLowerCase();
        var img = String((banner && banner.image_url) || '').toLowerCase();
        var key = 'cat_food';
        if (url.indexOf('makanan-anjing') !== -1 || img.indexOf('makanan-anjing') !== -1 || img.indexOf('popup-dog') !== -1) {
            key = 'dog_food';
        } else if (url.indexOf('daftar-petspot') !== -1 || img.indexOf('petspot') !== -1) {
            key = 'petspot_register';
        }
        var base = POPUP_PRESETS[key];
        if (!banner) return base;
        return {
            key: base.key,
            id: banner.id,
            imageUrl: banner.image_url || '',
            kicker: base.kicker,
            headline: banner.title || base.headline,
            subline: base.subline,
            discountLabel: base.discountLabel,
            discountValue: base.discountValue,
            periodText: banner.subtitle || base.periodText,
            ctaLabel: banner.cta_label || base.ctaLabel,
            ctaUrl: banner.cta_url || base.ctaUrl,
            dogPortrait: base.dogPortrait,
            packs: base.packs
        };
    }

    function startTransparentVideoLoop(videoEl, canvasEl) {
        if (!videoEl || !canvasEl) return function () {};
        var ctx = canvasEl.getContext('2d', { willReadFrequently: true });
        if (!ctx) return function () {};
        var rafId = 0;
        var stopped = false;

        function keyBlackBackground(imgData) {
            var data = imgData.data;
            var w = imgData.width;
            var h = imgData.height;
            var total = w * h;
            var visited = new Uint8Array(total);
            var queue = new Int32Array(total);
            var head = 0;
            var tail = 0;

            function isBg(idx) {
                var o = idx * 4;
                var r = data[o];
                var g = data[o + 1];
                var b = data[o + 2];
                var max = r > g ? (r > b ? r : b) : (g > b ? g : b);
                var min = r < g ? (r < b ? r : b) : (g < b ? g : b);
                return max < 48 && (max - min) < 16;
            }

            function enqueue(idx) {
                if (visited[idx]) return;
                visited[idx] = 1;
                if (isBg(idx)) {
                    queue[tail++] = idx;
                }
            }

            for (var x = 0; x < w; x++) {
                enqueue(x);
                enqueue((h - 1) * w + x);
            }
            for (var y = 1; y < h - 1; y++) {
                enqueue(y * w);
                enqueue(y * w + (w - 1));
            }

            while (head < tail) {
                var curr = queue[head++];
                var o = curr * 4;
                data[o + 3] = 0;
                var cx = curr % w;
                var cy = (curr - cx) / w;
                if (cx > 0) enqueue(curr - 1);
                if (cx < w - 1) enqueue(curr + 1);
                if (cy > 0) enqueue(curr - w);
                if (cy < h - 1) enqueue(curr + w);
            }

            // Soft 1px edge anti-aliasing on boundary pixels
            for (var i = 0; i < total; i++) {
                var off = i * 4;
                if (data[off + 3] === 0) continue;
                var px = i % w;
                var py = (i - px) / w;
                var hasZeroNeighbor =
                    (px > 0 && data[(i - 1) * 4 + 3] === 0) ||
                    (px < w - 1 && data[(i + 1) * 4 + 3] === 0) ||
                    (py > 0 && data[(i - w) * 4 + 3] === 0) ||
                    (py < h - 1 && data[(i + w) * 4 + 3] === 0);
                if (hasZeroNeighbor) {
                    var r = data[off];
                    var g = data[off + 1];
                    var b = data[off + 2];
                    var mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
                    var mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
                    if (mx < 64 && (mx - mn) < 20) {
                        data[off + 3] = Math.round(((mx - 24) / 40) * 180);
                        if (data[off + 3] < 0) data[off + 3] = 0;
                    }
                }
            }
        }

        function tick() {
            if (stopped) return;
            if (videoEl.readyState >= 2 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
                if (canvasEl.width !== videoEl.videoWidth || canvasEl.height !== videoEl.videoHeight) {
                    canvasEl.width = videoEl.videoWidth;
                    canvasEl.height = videoEl.videoHeight;
                }
                ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
                var frame = ctx.getImageData(0, 0, canvasEl.width, canvasEl.height);
                keyBlackBackground(frame);
                ctx.putImageData(frame, 0, 0);
                canvasEl.classList.add('is-ready');
            }
            rafId = window.requestAnimationFrame(tick);
        }

        var playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(function () {});
        }
        rafId = window.requestAnimationFrame(tick);

        return function stop() {
            stopped = true;
            if (rafId) window.cancelAnimationFrame(rafId);
            try { videoEl.pause(); } catch (e) {}
        };
    }

    function isVideoUrl(url) {
        return /\.(mp4|webm|mov)(\?|$)/i.test(String(url || '').trim());
    }

    function buildWelcomePopupHtml(config) {
        var customUrl = String(config.imageUrl || '').trim();
        var videoSrc = isVideoUrl(customUrl)
            ? customUrl
            : (config.key === 'cat_food' ? 'images/popup-cat-banner.mp4' : '');
        if (videoSrc) {
            var posterSrc = config.key === 'dog_food'
                ? 'images/popup-dog-banner.png?v=3'
                : (config.key === 'petspot_register' ? 'images/popup-petspot-banner.png' : 'images/popup-cat-banner.png');
            return '<div class="ts-welcome-stage is-artwork is-video-artwork">' +
                '<a href="' + config.ctaUrl + '" class="ts-welcome-artwork-link" id="tsWelcomePromoCta" aria-label="' + config.headline + '">' +
                    '<img src="' + posterSrc + '" alt="' + config.headline + '" class="ts-welcome-artwork-img ts-welcome-artwork-poster">' +
                    '<video id="tsWelcomePromoVideo" class="ts-welcome-artwork-video-src" src="' + videoSrc + '" autoplay muted loop playsinline preload="auto"></video>' +
                    '<canvas id="tsWelcomePromoCanvas" class="ts-welcome-artwork-img ts-welcome-artwork-canvas" aria-label="' + config.headline + '"></canvas>' +
                '</a>' +
                '<button type="button" class="ts-welcome-close" id="tsWelcomePromoClose" aria-label="Tutup promo">' +
                    '<i class="ri-close-line" aria-hidden="true"></i>' +
                '</button>' +
            '</div>';
        }
        var artworkMap = {
            cat_food: 'images/popup-cat-banner.png',
            dog_food: 'images/popup-dog-banner.png?v=3',
            petspot_register: 'images/popup-petspot-banner.png'
        };
        var artworkSrc = artworkMap[config.key] || artworkMap.cat_food;
        return '<div class="ts-welcome-stage is-artwork">' +
            '<a href="' + config.ctaUrl + '" class="ts-welcome-artwork-link" id="tsWelcomePromoCta" aria-label="' + config.headline + '">' +
                '<img src="' + artworkSrc + '" alt="' + config.headline + '" class="ts-welcome-artwork-img">' +
            '</a>' +
            '<button type="button" class="ts-welcome-close" id="tsWelcomePromoClose" aria-label="Tutup promo">' +
                '<i class="ri-close-line" aria-hidden="true"></i>' +
            '</button>' +
        '</div>';
    }

    function renderWelcomePopupModal(config) {
        if (document.getElementById('tsWelcomePromoOverlay')) return;

        var overlay = document.createElement('div');
        overlay.id = 'tsWelcomePromoOverlay';
        overlay.className = 'ts-welcome-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', config.headline);
        overlay.innerHTML = buildWelcomePopupHtml(config);

        document.body.appendChild(overlay);

        var stopVideoLoop = startTransparentVideoLoop(
            document.getElementById('tsWelcomePromoVideo'),
            document.getElementById('tsWelcomePromoCanvas')
        );

        if (config.id) {
            trackBannerMetric(config.id, 'impression');
        }

        function closeWelcomePromo() {
            stopVideoLoop();
            overlay.classList.remove('is-visible');
            setTimeout(function () {
                if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
            }, 260);
        }

        var closeBtn = document.getElementById('tsWelcomePromoClose');
        var ctaBtn = document.getElementById('tsWelcomePromoCta');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeWelcomePromo);
        }
        if (ctaBtn) {
            ctaBtn.addEventListener('click', function () {
                if (config.id) {
                    trackBannerMetric(config.id, 'click');
                }
            });
        }
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) {
                closeWelcomePromo();
            }
        });
        document.addEventListener('keydown', function onKeyDown(e) {
            if (e.key === 'Escape') {
                document.removeEventListener('keydown', onKeyDown);
                closeWelcomePromo();
            }
        });

        setTimeout(function () {
            overlay.classList.add('is-visible');
        }, 220);
    }

    function shouldShowPopupByFlow(banner) {
        var freqs = (banner && Array.isArray(banner.popup_frequencies) && banner.popup_frequencies.length)
            ? banner.popup_frequencies
            : ['every_visit'];
        if (freqs.indexOf('every_visit') !== -1) return true;

        var bid = String((banner && banner.id) || 'default');
        var sessKey = 'ts:welcomePromoShown:' + bid;
        var lastKey = 'ts:welcomePromoLastAt:' + bid;
        var now = Date.now();
        var lastAt = 0;
        try {
            lastAt = parseInt(localStorage.getItem(lastKey) || '0', 10) || 0;
        } catch (e) { }

        for (var i = 0; i < freqs.length; i++) {
            var f = freqs[i];
            if (f === 'after_login') {
                try {
                    if (sessionStorage.getItem('ts:pendingLoginPopup') === '1') return true;
                } catch (e) { }
            } else if (f === 'first_access') {
                try {
                    if (sessionStorage.getItem(sessKey) !== '1') return true;
                } catch (e) {
                    return true;
                }
            } else if (f === 'hourly') {
                if (!lastAt || (now - lastAt) >= 3600000) return true;
            } else if (f === 'daily') {
                if (!lastAt || (now - lastAt) >= 86400000) return true;
            }
        }
        return false;
    }

    function markPopupShown(banner) {
        var bid = String((banner && banner.id) || 'default');
        try {
            sessionStorage.setItem('ts:welcomePromoShown:' + bid, '1');
            sessionStorage.removeItem('ts:pendingLoginPopup');
        } catch (e) { }
        try {
            localStorage.setItem('ts:welcomePromoLastAt:' + bid, String(Date.now()));
        } catch (e) { }
    }

    function initWelcomePromoPopup() {
        var path = (window.location && window.location.pathname) ? window.location.pathname : '';
        var isHomePage = path === '/' || /\/index\.html$/i.test(path);
        if (!isHomePage) return;

        var isLiveServer = window.location.pathname.indexOf('/apps/storefront/') !== -1;
        var req = isLiveServer
            ? fetch('/v1/banners?placement=popup&page_size=10').then(function (r) { return r.json(); })
            : fetch('/v1/banners?placement=popup&page_size=10').then(function (r) { return r.json(); });

        req.then(function (res) {
            var items = (res && Array.isArray(res.items)) ? res.items : [];
            if (!items.length) return;
            var activeBanner = items[0];
            if (!shouldShowPopupByFlow(activeBanner)) return;
            markPopupShown(activeBanner);
            renderWelcomePopupModal(resolvePopupPreset(activeBanner));
        }).catch(function () {
            // Do not render popup when API is unreachable
        });
    }

    function syncFooterBannerFromApi() {
        var path = (window.location && window.location.pathname) ? window.location.pathname : '';
        var isDetailPage = /-(detail)\.html$/i.test(path) || /^\/(iklan|petspot|event|artikel|produk|seller)\/[^/]+/i.test(path);
        var footerImg = document.querySelector('img.bnr-footer');
        var trigger = footerImg ? footerImg.closest('a.ts-promo-banner-trigger') : null;
        if (!trigger && !isDetailPage) return;

        var loader = window.TS_API
            ? window.TS_API.getBanners('footer_home')
            : fetch('/v1/banners?placement=footer_home&page_size=5').then(function (r) { return r.json(); });

        loader.then(function (res) {
            if (!res || !Array.isArray(res.items) || !res.items.length) return;
            var banner = res.items[0];
            if (!trigger && isDetailPage) {
                var host = document.querySelector('#content.id-app, #content, main');
                if (!host) return;
                var wrap = document.getElementById('tsDetailFooterBanner');
                if (!wrap) {
                    wrap = document.createElement('div');
                    wrap.id = 'tsDetailFooterBanner';
                    wrap.className = 'ts-detail-footer-banner-wrap';
                    wrap.innerHTML =
                        '<a href="#" class="item-card-iklan rounded-15 ts-promo-banner-trigger">' +
                            '<img class="bnr-footer rounded-15" src="" alt="">' +
                        '</a>';
                    host.appendChild(wrap);
                }
                if (typeof MutationObserver !== 'undefined' && host.dataset.tsFooterObserver !== '1') {
                    host.dataset.tsFooterObserver = '1';
                    var observer = new MutationObserver(function () {
                        if (!document.body.contains(wrap)) {
                            host.appendChild(wrap);
                        }
                    });
                    observer.observe(host, { childList: true });
                }
                trigger = wrap.querySelector('a.ts-promo-banner-trigger');
                footerImg = wrap.querySelector('img.bnr-footer');
                if (trigger && trigger.dataset.tsBound !== '1') {
                    trigger.dataset.tsBound = '1';
                    trigger.addEventListener('click', function (e) {
                        e.preventDefault();
                        openModal(trigger);
                    });
                }
            }
            if (!trigger || !footerImg) return;
            trigger.setAttribute('data-banner-id', banner.id);
            trigger.setAttribute('data-promo-image', banner.image_url);
            trigger.setAttribute('data-promo-title', banner.title);
            trigger.setAttribute('data-promo-desc', banner.subtitle);
            trigger.setAttribute('data-promo-url', banner.cta_url);
            trigger.setAttribute('data-promo-cta', banner.cta_label);
            footerImg.setAttribute('src', banner.image_url);
            footerImg.setAttribute('data-src', banner.image_url);
            footerImg.setAttribute('alt', banner.title);
            var source = trigger.querySelector('source');
            if (source) source.setAttribute('data-srcset', banner.image_url);
        }).catch(function () {
            // Keep static fallback banner
        });
    }

    function initPromoBanner() {
        ensureModal();
        bindStandalonePromoBanners();
        syncHeroBannersFromApi();
        syncFooterBannerFromApi();
        initWelcomePromoPopup();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPromoBanner);
    } else {
        initPromoBanner();
    }
})();
