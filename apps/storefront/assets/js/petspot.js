(function () {
    var PS_SUBCATEGORIES = window.PS_SUBCATEGORIES || [];
    var subLabels = {};

    PS_SUBCATEGORIES.forEach(function (item) {
        subLabels[item.key] = item.label;
    });

    var PS_MID_BANNERS = [
        'images/petspot-park-3.png'
    ];
    var PS_ITEMS_PER_BANNER = 12;

    var listings = [
        { id: 'pet-kingdom', sub: 'pet-shop', title: 'Pet Kingdom Kemang Village', image: 'images/petkingdom-1.jpg', location: 'Jakarta Selatan', lat: -6.2606, lng: 106.8132, rating: 4.8, likes: 312, memberSince: 2021, isOpen: true, hours: '09.00 – 21.00 WIB' },
        { id: 'pet-kingdom-play-zone', sub: 'play-park', title: 'Pet Kingdom Play Zone', image: 'images/petspot-park-3.png', location: 'Jakarta Selatan', lat: -6.2608, lng: 106.8135, rating: 4.9, likes: 268, memberSince: 2021, isOpen: true, hours: '09.00 – 21.00 WIB' },
        { id: 'pawfect-lovely-grooming', sub: 'pet-care', title: 'Pawfect & Lovely Grooming', image: 'images/petspot-salon.png', location: 'Tangerang', lat: -6.2886, lng: 106.6660, rating: 4.9, likes: 178, memberSince: 2022, isOpen: true, hours: '08.00 – 20.00 WIB' },
        { id: 'happyloot-grooming', sub: 'pet-care', title: "HAPPYLOOT's Pet Grooming Salon", image: 'images/petspot-salon-2.png', location: 'Jakarta Barat', lat: -6.1674, lng: 106.7637, rating: 4.8, likes: 142, memberSince: 2022, isOpen: true, hours: '08.00 – 20.00 WIB' },
        { id: 'pet-wash-grooming', sub: 'pet-care', title: 'Pet Wash Cleaning & Grooming', image: 'images/petspot-salon-3.png', location: 'Bekasi', lat: -6.2383, lng: 106.9756, rating: 4.7, likes: 96, memberSince: 2023, isOpen: true, hours: '08.00 – 20.00 WIB' },
        { id: 'paws-play-outdoor-park', sub: 'play-park', title: 'Paws & Play Outdoor Park', image: 'images/petspot-park-2.png', location: 'Jakarta Selatan', lat: -6.2690, lng: 106.8165, rating: 4.7, likes: 145, memberSince: 2023, isOpen: true, hours: '07.00 – 18.00 WIB' },
        { id: 'pet-cafe-jakarta', sub: 'pet-cafe', title: 'Pet Cafe', image: 'images/petspot-cafe-2.png', location: 'Jakarta Pusat', lat: -6.1865, lng: 106.8341, rating: 4.6, likes: 134, memberSince: 2023, isOpen: true, hours: '10.00 – 22.00 WIB' },
        { id: 'kittea-cat-cafe', sub: 'pet-cafe', title: 'Kittea Cat Cafe', image: 'images/petspot-cafe-3.png', location: 'Bandung', lat: -6.9175, lng: 107.6191, rating: 4.8, likes: 121, memberSince: 2023, isOpen: false, hours: '10.00 – 22.00 WIB' },
        { id: 'rsh-jakarta', sub: 'rumah-sakit', title: 'Rumah Sakit Hewan Jakarta', image: 'images/petspot-rsh.jpg', location: 'Jakarta Selatan', lat: -6.2981, lng: 106.8205, rating: 4.9, likes: 489, memberSince: 2019, isOpen: true, hours: '24 Jam (IGD)' }
    ];

    var activeSubs = ['all'];
    var activeSort = 'nearest';
    var searchQuery = '';
    var activeFilter = {
        locationLabel: '',
        locationType: ''
    };
    var gridEl = document.getElementById('psListingGrid');
    var sortEl = document.getElementById('psSort');
    var searchEl = document.getElementById('psSearch');
    var userLocationEl = document.getElementById('psUserLocationLabel');
    var userLocation = localStorage.getItem('tamansatwa:userLocation') || 'Jakarta';
    var userCoords = null;
    try {
        var savedCoords = JSON.parse(localStorage.getItem('tamansatwa:userCoords') || 'null');
        if (savedCoords && Number.isFinite(Number(savedCoords.lat)) && Number.isFinite(Number(savedCoords.lng))) {
            userCoords = { lat: Number(savedCoords.lat), lng: Number(savedCoords.lng) };
        }
    } catch (e) {}

    var CITY_COORDS = {
        'jakarta selatan': { lat: -6.2615, lng: 106.8106 },
        'jakarta pusat': { lat: -6.1865, lng: 106.8341 },
        'jakarta barat': { lat: -6.1674, lng: 106.7637 },
        'jakarta timur': { lat: -6.2250, lng: 106.9004 },
        'jakarta utara': { lat: -6.1384, lng: 106.8639 },
        'jakarta': { lat: -6.2088, lng: 106.8456 },
        'tangerang selatan': { lat: -6.2886, lng: 106.6660 },
        'tangerang': { lat: -6.1783, lng: 106.6319 },
        'bekasi': { lat: -6.2383, lng: 106.9756 },
        'depok': { lat: -6.4025, lng: 106.7942 },
        'bogor': { lat: -6.5971, lng: 106.8060 },
        'bandung': { lat: -6.9175, lng: 107.6191 },
        'surabaya': { lat: -7.2575, lng: 112.7521 }
    };

    function getCityCoords(label) {
        var text = String(label || '').toLowerCase().trim();
        var keys = Object.keys(CITY_COORDS);
        for (var i = 0; i < keys.length; i++) {
            if (text.indexOf(keys[i]) !== -1) return CITY_COORDS[keys[i]];
        }
        return CITY_COORDS.jakarta;
    }

    function getReferenceCoords() {
        if (activeFilter.locationLabel && activeFilter.locationType !== 'nearby') {
            return getCityCoords(activeFilter.locationLabel);
        }
        if (userCoords) return userCoords;
        return getCityCoords(userLocation);
    }

    function getDistanceKm(lat1, lng1, lat2, lng2) {
        var toRad = Math.PI / 180;
        var dLat = (lat2 - lat1) * toRad;
        var dLng = (lng2 - lng1) * toRad;
        var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function getItemDistance(item, ref) {
        if (typeof item.lat === 'number' && typeof item.lng === 'number' && Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
            return getDistanceKm(ref.lat, ref.lng, item.lat, item.lng);
        }
        var c = getCityCoords(item.location);
        return getDistanceKm(ref.lat, ref.lng, c.lat, c.lng) + 50;
    }

    function requestUserGeolocation() {
        if (typeof navigator === 'undefined' || !navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(
            function (pos) {
                if (!pos || !pos.coords) return;
                userCoords = {
                    lat: Number(pos.coords.latitude),
                    lng: Number(pos.coords.longitude)
                };
                try {
                    localStorage.setItem('tamansatwa:userCoords', JSON.stringify(userCoords));
                } catch (e) {}
                if (activeSort === 'nearest') {
                    renderListings();
                }
            },
            function () {
                // Tetap gunakan koordinat kota user sebagai fallback jika izin lokasi belum diberikan
            },
            { enableHighAccuracy: false, timeout: 5000, maximumAge: 300000 }
        );
    }

    if (userLocationEl) {
        userLocationEl.textContent = userLocation;
    }

    function initPsUserLocation() {
        var locationBtn = document.getElementById('psUserLocation');
        if (!locationBtn) {
            return;
        }

        locationBtn.addEventListener('click', function () {
            var modal = document.getElementById('mdllFilter');
            var locationSelect = modal && modal.querySelector('#ts-filter-location');
            if (!modal || !locationSelect) {
                return;
            }

            bootstrap.Modal.getOrCreateInstance(modal).show();

            window.setTimeout(function () {
                locationSelect.focus();
            }, 280);
        });
    }

    function isAllSubSelected() {
        return activeSubs.indexOf('all') !== -1;
    }

    function syncSubPillStates() {
        document.querySelectorAll('.ps-sub-pill').forEach(function (pill) {
            var sub = pill.getAttribute('data-ps-sub');
            var isActive = isAllSubSelected()
                ? sub === 'all'
                : activeSubs.indexOf(sub) !== -1;

            pill.classList.toggle('is-active', isActive);
            pill.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
    }

    function toggleSubcategory(sub) {
        if (sub === 'all') {
            activeSubs = ['all'];
            return;
        }

        activeSubs = activeSubs.filter(function (value) {
            return value !== 'all';
        });

        if (activeSubs.indexOf(sub) !== -1) {
            activeSubs = activeSubs.filter(function (value) {
                return value !== sub;
            });
        } else {
            activeSubs.push(sub);
        }

        if (!activeSubs.length) {
            activeSubs = ['all'];
        }
    }

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatRating(item) {
        return '<i class="ri-star-fill" aria-hidden="true"></i>' + escapeHtml(String(item.rating));
    }

    function matchesLocation(item) {
        if (!activeFilter.locationLabel) {
            return true;
        }
        if (activeFilter.locationType === 'nearby') {
            return true;
        }

        var city = item.location.toLowerCase();
        var label = activeFilter.locationLabel.toLowerCase();
        return label.indexOf(city) !== -1 || city.indexOf(label) !== -1;
    }

    function getFilteredListings() {
        var result = listings.filter(function (item) {
            if (!isAllSubSelected() && activeSubs.indexOf(item.sub) === -1) {
                return false;
            }
            if (!matchesLocation(item)) {
                return false;
            }
            if (!searchQuery) {
                return true;
            }
            var haystack = (item.title + ' ' + item.location + ' ' + item.sub).toLowerCase();
            return haystack.indexOf(searchQuery) !== -1;
        });

        var refCoords = activeSort === 'nearest' ? getReferenceCoords() : null;
        result.sort(function (a, b) {
            if (activeSort === 'nearest' && refCoords) {
                var da = getItemDistance(a, refCoords);
                var db = getItemDistance(b, refCoords);
                if (Math.abs(da - db) > 0.01) return da - db;
                return (b.rating || 0) - (a.rating || 0);
            }
            if (activeSort === 'rating-desc') {
                return b.rating - a.rating;
            }
            if (activeSort === 'popular') {
                return b.likes - a.likes;
            }
            if (activeSort === 'name-asc') {
                return a.title.localeCompare(b.title, 'id');
            }
            return b.memberSince - a.memberSince;
        });

        return result;
    }

    function initPsSubcategoryPills() {
        var wrapper = document.getElementById('psSubcategoryWrapper');
        if (!wrapper) {
            return;
        }

        PS_SUBCATEGORIES.forEach(function (sub) {
            wrapper.insertAdjacentHTML('beforeend',
                '<div class="swiper-slide">' +
                    '<button type="button" class="ps-sub-pill" data-ps-sub="' + sub.key + '" aria-pressed="false">' + sub.label + '</button>' +
                '</div>'
            );
        });
    }

    function handlePsSubPillActivate(pill) {
        var sub = pill.getAttribute('data-ps-sub') || 'all';
        toggleSubcategory(sub);
        syncSubPillStates();
        currentPage = 1;
        renderListings();
    }

    function initSubcategorySwiper() {
        var menuEl = document.getElementById('ps-subcategory-menu');
        if (!menuEl || !window.TamansatwaSwiper) {
            return;
        }

        window.TamansatwaSwiper.initPillSwiper(menuEl, {
            pillSelector: '.ps-sub-pill',
            onPillActivate: function (pill) {
                handlePsSubPillActivate(pill);
            }
        });
    }

    function buildCard(item, opts) {
        opts = opts || {};
        var href = '/petspot/' + encodeURIComponent(item.slug || item.id);
        var subBadge = subLabels[item.sub] || item.sub;
        var imageType = item.image.indexOf('.png') !== -1 ? 'image/png' : 'image/jpeg';
        var useBrand = !opts.forcePhoto && window.TSPetspotBrand && window.TSPetspotBrand.needsBrandCover(item.image, item);
        var coverMediaHtml = useBrand
            ? window.TSPetspotBrand.renderCoverHtml(item, { variant: 'card' })
            : '<picture>' +
                '<source data-srcset="' + escapeHtml(item.image) + '" type="' + imageType + '">' +
                '<img class="lazy img-cover" data-src="' + escapeHtml(item.image) + '" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title) + '">' +
              '</picture>';

        return '<div class="item-card-gradual bg-transparent" data-ps-sub="' + escapeHtml(item.sub) + '">' +
            '<a href="' + href + '" class="body-card">' +
                '<div class="cover-iklan">' +
                    '<span class="card-category-badge">' + escapeHtml(subBadge) + '</span>' +
                    coverMediaHtml +
                '</div>' +
                '<div class="title-card-iklan">' +
                    '<div class="side-one">' +
                        '<h2>' + escapeHtml(item.title) + '</h2>' +
                        '<div class="card-price">' +
                            '<p class="card-location"><i class="ri-map-pin-line" aria-hidden="true"></i>' + escapeHtml(item.location) + '</p>' +
                            '<p class="card-posted card-rating">' + formatRating(item) + '</p>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</a>' +
            '<div class="footer-card">' +
                '<div class="starting-bad ps-footer-meta">' +
                    '<h4 class="' + (item.isOpen ? 'ps-status-open' : 'ps-status-closed') + '">' + (item.isOpen ? 'Buka' : 'Tutup') + '</h4>' +
                    '<span class="ps-footer-hours">' + escapeHtml(item.hours || '') + '</span>' +
                '</div>' +
                '<div class="btn-like-click">' +
                    '<div class="btnLike">' +
                        '<input type="checkbox">' +
                        '<span class="count-likes">' + item.likes + '</span>' +
                        '<i class="ri-heart-3-line"></i>' +
                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>';
    }

    function buildMidBanner(bannerIndex) {
        var image = PS_MID_BANNERS[bannerIndex % PS_MID_BANNERS.length];
        return '<a href="petspot.html" class="ps-mid-banner">' +
            '<img class="lazy" data-src="' + image + '" alt="Promo Pet Spot TAMANSATWA">' +
        '</a>';
    }

    var PS_PAGE_SIZE = 20;
    var currentPage = 1;

    function getPaginationEl() {
        var el = document.getElementById('psPagination');
        if (!el && gridEl && gridEl.parentNode) {
            el = document.createElement('div');
            el.id = 'psPagination';
            el.className = 'ts-pagination';
            gridEl.parentNode.insertBefore(el, gridEl.nextSibling);
        }
        return el;
    }

    function renderPagination(totalItems, totalPages) {
        var pagEl = getPaginationEl();
        if (!pagEl) return;
        if (totalItems <= PS_PAGE_SIZE) {
            pagEl.innerHTML = '';
            pagEl.hidden = true;
            return;
        }
        pagEl.hidden = false;
        var startIdx = (currentPage - 1) * PS_PAGE_SIZE + 1;
        var endIdx = Math.min(currentPage * PS_PAGE_SIZE, totalItems);
        var pages = [];
        pages.push(1);
        if (currentPage > 3) pages.push('...');
        for (var p = Math.max(2, currentPage - 1); p <= Math.min(totalPages - 1, currentPage + 1); p++) {
            pages.push(p);
        }
        if (currentPage < totalPages - 2) pages.push('...');
        if (totalPages > 1) pages.push(totalPages);

        var btnsHtml = '<button type="button" class="ts-page-btn" data-ps-page="' + (currentPage - 1) + '"' + (currentPage <= 1 ? ' disabled' : '') + ' aria-label="Halaman sebelumnya"><i class="ri-arrow-left-s-line"></i></button>';
        pages.forEach(function (item) {
            if (item === '...') {
                btnsHtml += '<span class="ts-page-dots">…</span>';
            } else {
                btnsHtml += '<button type="button" class="ts-page-btn' + (item === currentPage ? ' is-active' : '') + '" data-ps-page="' + item + '">' + item + '</button>';
            }
        });
        btnsHtml += '<button type="button" class="ts-page-btn" data-ps-page="' + (currentPage + 1) + '"' + (currentPage >= totalPages ? ' disabled' : '') + ' aria-label="Halaman berikutnya"><i class="ri-arrow-right-s-line"></i></button>';

        pagEl.innerHTML =
            '<div class="ts-page-info">Menampilkan ' + startIdx + '–' + endIdx + ' dari ' + totalItems.toLocaleString('id-ID') + ' Pet Spot</div>' +
            '<div class="ts-page-controls">' + btnsHtml + '</div>';

        pagEl.querySelectorAll('[data-ps-page]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var target = parseInt(btn.getAttribute('data-ps-page') || '1', 10);
                if (!target || target < 1 || target > totalPages || target === currentPage) return;
                currentPage = target;
                renderListings();
                if (gridEl && typeof gridEl.scrollIntoView === 'function') {
                    gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });
    }

    function renderListings() {
        if (!gridEl) {
            return;
        }

        var items = getFilteredListings();
        if (!items.length) {
            gridEl.innerHTML = '<p class="ps-listing-empty">Tidak ada pet spot untuk filter ini.</p>';
            renderPagination(0, 1);
            return;
        }

        var totalPages = Math.max(1, Math.ceil(items.length / PS_PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;
        var pageItems = items.slice((currentPage - 1) * PS_PAGE_SIZE, currentPage * PS_PAGE_SIZE);

        var html = [];
        var bannerCount = 0;

        pageItems.forEach(function (item, index) {
            html.push(buildCard(item));

            if ((index + 1) % PS_ITEMS_PER_BANNER === 0 && index + 1 < pageItems.length) {
                html.push(buildMidBanner(bannerCount));
                bannerCount += 1;
            }
        });

        gridEl.innerHTML = html.join('');
        renderPagination(items.length, totalPages);
        if (window.TSLazyLoad) {
            window.TSLazyLoad.update();
        }
    }

    function initSubcategorySticky() {
        var section = document.querySelector('.ps-subcategory-section');
        if (!section || section.dataset.stickyInit === '1') {
            return;
        }
        section.dataset.stickyInit = '1';

        var sentinel = document.createElement('div');
        sentinel.className = 'category-menu-sticky-sentinel';
        sentinel.setAttribute('aria-hidden', 'true');
        section.parentNode.insertBefore(sentinel, section);

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                section.classList.toggle('is-stuck', !entry.isIntersecting);
            });
        }, { threshold: 0 });

        observer.observe(sentinel);
    }

    function initPsBannerSwiper() {
        var bannerEl = document.getElementById('psBannerSwiper');
        if (!bannerEl || typeof Swiper === 'undefined') {
            return;
        }

        var psBannerSwiper = new Swiper('#psBannerSwiper', Object.assign({
            slidesPerView: 1,
            spaceBetween: 0,
            loop: true,
            speed: 500,
            autoplay: {
                delay: 4000,
                disableOnInteraction: false,
                pauseOnMouseEnter: true
            },
            pagination: {
                el: '#psBannerSwiper .ps-banner-pagination',
                clickable: true
            }
        }, window.TamansatwaSwiper ? window.TamansatwaSwiper.getTapFixDefaults() : {}));

        if (window.TamansatwaSwiper) {
            window.TamansatwaSwiper.bindDirectLinkNavigation(bannerEl, psBannerSwiper, {
                linkSelector: 'a.ts-promo-banner-trigger',
                promoBanner: true
            });
        }
    }

    function bindPsFilterSync() {
        var modal = document.getElementById('mdllFilter');
        if (!modal) {
            return;
        }

        modal.addEventListener('show.bs.modal', function () {
            if (typeof modal._tsFilterSyncJenis !== 'function') {
                return;
            }

            var keys = isAllSubSelected() ? [] : activeSubs.slice();
            modal._tsFilterSyncJenis(keys);
        });
    }

    document.addEventListener('tamansatwa:filterapply', function (event) {
        var detail = event.detail || {};
        var keys = detail.subcategoryKeys;

        if (!keys || !keys.length) {
            activeSubs = ['all'];
        } else {
            activeSubs = keys.slice();
        }

        activeFilter.locationLabel = detail.locationLabel || '';
        activeFilter.locationType = detail.locationType || '';

        if (detail.locationLabel) {
            userLocation = detail.locationLabel.indexOf('terdekat') !== -1
                ? 'Jakarta'
                : detail.locationLabel;
            localStorage.setItem('tamansatwa:userLocation', userLocation);
            if (userLocationEl) {
                userLocationEl.textContent = userLocation;
            }
        }

        syncSubPillStates();
        currentPage = 1;
        renderListings();
    });

    if (sortEl) {
        sortEl.addEventListener('change', function () {
            activeSort = sortEl.value;
            currentPage = 1;
            renderListings();
        });
    }

    if (searchEl) {
        searchEl.addEventListener('input', function () {
            searchQuery = searchEl.value.trim().toLowerCase();
            currentPage = 1;
            renderListings();
        });
    }

    var psRecommendedSwiperInstance = null;

    function isEligibleRecommended(item) {
        if (!item || !item.title || !item.location || !item.image) return false;
        // Must have real photo/logo (not Namelix fallback placeholder)
        if (window.TSPetspotBrand && window.TSPetspotBrand.needsBrandCover(item.image, item)) {
            return false;
        }
        // Must have complete basic info (hours & address/description when available)
        if (!item.hours) return false;
        if (item.hasOwnProperty('isComplete') && !item.isComplete) return false;
        return true;
    }

    function getRecommendedPetspots() {
        var seen = Object.create(null);
        var eligible = [];
        listings.forEach(function (item) {
            if (!isEligibleRecommended(item)) return;
            var key = String(item.title || item.id).toLowerCase().trim();
            if (seen[key]) return;
            seen[key] = true;
            eligible.push(item);
        });
        eligible.sort(function (a, b) {
            var aUp = String(a.image || '').indexOf('/uploads/') !== -1 ? 1 : 0;
            var bUp = String(b.image || '').indexOf('/uploads/') !== -1 ? 1 : 0;
            if (bUp !== aUp) return bUp - aUp;
            var aVer = a.isVerified ? 1 : 0;
            var bVer = b.isVerified ? 1 : 0;
            if (bVer !== aVer) return bVer - aVer;
            return (b.rating || 0) - (a.rating || 0);
        });
        return eligible.slice(0, 7);
    }

    function renderRecommendedSlider() {
        var sectionEl = document.getElementById('psRecommendedSection');
        var wrapperEl = document.getElementById('psRecommendedWrapper');
        var swiperEl = document.getElementById('psRecommendedSwiper');
        if (!sectionEl || !wrapperEl || !swiperEl) return;

        var recItems = getRecommendedPetspots();
        if (!recItems.length) {
            sectionEl.hidden = true;
            return;
        }
        sectionEl.hidden = false;
        wrapperEl.innerHTML = recItems.map(function (item) {
            return '<div class="swiper-slide">' + buildCard(item, { forcePhoto: true }) + '</div>';
        }).join('');

        if (psRecommendedSwiperInstance && typeof psRecommendedSwiperInstance.destroy === 'function') {
            psRecommendedSwiperInstance.destroy(true, true);
            psRecommendedSwiperInstance = null;
        }
        if (typeof Swiper !== 'undefined') {
            psRecommendedSwiperInstance = new Swiper(swiperEl, Object.assign({
                slidesPerView: 'auto',
                spaceBetween: 12,
                freeMode: false,
                grabCursor: true
            }, window.TamansatwaSwiper ? window.TamansatwaSwiper.getTapFixDefaults() : {}));
            if (window.TamansatwaSwiper) {
                delete swiperEl.dataset.tsSwiperLinksBound;
                window.TamansatwaSwiper.bindDirectLinkNavigation(swiperEl, psRecommendedSwiperInstance, {
                    linkSelector: 'a.body-card'
                });
            }
        }
        if (window.TSLazyLoad) {
            window.TSLazyLoad.update();
        }
    }

    initPsUserLocation();
    requestUserGeolocation();
    initSubcategorySticky();
    initPsSubcategoryPills();
    initSubcategorySwiper();
    initPsBannerSwiper();
    bindPsFilterSync();
    renderRecommendedSlider();
    renderListings();

    function syncPetspotsFromApi() {
        var apiMap = {
            pet_shop: 'pet-shop',
            klinik_hewan: 'klinik-vetcare',
            grooming: 'pet-care',
            pet_hotel: 'pet-hotel',
            shelter_adopsi: 'pet-care',
            komunitas: 'play-park'
        };
        var isDirectLive = window.location.port !== '5500' && window.location.pathname.indexOf('/apps/storefront/') !== -1;
        var directHost = (window.location && window.location.hostname) ? window.location.hostname : '127.0.0.1';
        var loader = window.TS_API
            ? window.TS_API.getPetspots()
            : fetch((isDirectLive ? 'http://' + directHost + ':3001' : '') + '/v1/petspots?page_size=1500').then(function (r) { return r.json(); });

        loader.then(function (res) {
            if (!res || !Array.isArray(res.items) || !res.items.length) return;
            var remoteMapped = res.items.map(function (s) {
                var img = String(s.image_url || '').trim() || 'images/petkingdom-1.jpg';
                var isComplete = Boolean(
                    s.name &&
                    s.city &&
                    s.address &&
                    s.description &&
                    String(s.description).trim().length >= 30 &&
                    img
                );
                var latVal = Number(s.latitude);
                var lngVal = Number(s.longitude);
                return {
                    id: s.slug || s.id,
                    rawId: s.id || '',
                    sub: apiMap[s.spot_type] || 'pet-shop',
                    title: s.name,
                    image: img,
                    location: s.city || 'Depok',
                    lat: (s.latitude !== null && s.latitude !== undefined && s.latitude !== '' && Number.isFinite(latVal)) ? latVal : null,
                    lng: (s.longitude !== null && s.longitude !== undefined && s.longitude !== '' && Number.isFinite(lngVal)) ? lngVal : null,
                    rating: s.is_verified ? 4.9 : 4.7,
                    likes: s.is_verified ? 240 : 85,
                    memberSince: 2026,
                    isOpen: true,
                    isVerified: Boolean(s.is_verified),
                    isComplete: isComplete,
                    hours: s.is_24_hours ? 'Buka 24 Jam' : ((s.open_time || '08:00') + ' – ' + (s.close_time || '21:00') + ' WIB')
                };
            });
            listings = remoteMapped.concat(listings);
            renderRecommendedSlider();
            renderListings();
        }).catch(function () {
            // Fallback ke data lokal jika API belum aktif
        });
    }
    syncPetspotsFromApi();
})();
