(function () {
    var EV_SUBCATEGORIES = window.EV_SUBCATEGORIES || [];
    var subLabels = {};

    EV_SUBCATEGORIES.forEach(function (item) {
        subLabels[item.key] = item.label;
    });

    var EV_MID_BANNERS = [
        'images/event-banner-5.jpg'
    ];
    var EV_ITEMS_PER_BANNER = 12;

    var listings = [
        { id: 'cat-expo-jakarta', sub: 'pameran', title: 'Jakarta Cat Expo 2026', image: 'images/event-banner-1.jpg', location: 'Jakarta', date: '12–14 Jul 2026', ticket: 'Rp 50.000', likes: 428, memberSince: 2026, status: 'open', statusLabel: 'Pendaftaran Buka' },
        { id: 'dog-show-bandung', sub: 'kompetisi', title: 'Bandung Dog Show Championship', image: 'images/event-banner-2.jpg', location: 'Bandung', date: '20 Jul 2026', ticket: 'Rp 75.000', likes: 312, memberSince: 2026, status: 'open', statusLabel: 'Pendaftaran Buka' },
        { id: 'aquascape-workshop', sub: 'workshop', title: 'Workshop Aquascape untuk Pemula', image: 'images/event-banner-3.jpg', location: 'Surabaya', date: '26 Jul 2026', ticket: 'Rp 150.000', likes: 189, memberSince: 2026, status: 'open', statusLabel: 'Kuota Terbatas' },
        { id: 'adopsi-massal-bekasi', sub: 'meetup', title: 'Adopsi Massal Kucing & Anjing Bekasi', image: 'images/event-banner-4.jpg', location: 'Bekasi', date: '2 Agu 2026', ticket: 'Gratis', likes: 567, memberSince: 2026, status: 'open', statusLabel: 'Gratis Masuk' },
        { id: 'reptile-meetup', sub: 'meetup', title: 'Reptile Lovers Meetup Indonesia', image: 'images/event-banner-5.jpg', location: 'Depok', date: '9 Agu 2026', ticket: 'Rp 35.000', likes: 143, memberSince: 2026, status: 'soon', statusLabel: 'Segera Dibuka' },
        { id: 'pet-festival-jogja', sub: 'festival', title: 'Jogja Pet Festival & Bazaar', image: 'images/event-banner-2.jpg', location: 'Yogyakarta', date: '16–17 Agu 2026', ticket: 'Rp 40.000', likes: 276, memberSince: 2026, status: 'soon', statusLabel: 'Segera Dibuka' },
        { id: 'bird-singing-contest', sub: 'kompetisi', title: 'Kontes Kicau Burung Nasional', image: 'images/event-banner-3.jpg', location: 'Semarang', date: '23 Agu 2026', ticket: 'Rp 60.000', likes: 198, memberSince: 2026, status: 'soon', statusLabel: 'Segera Dibuka' },
        { id: 'koi-festival', sub: 'pameran', title: 'Indonesia Koi Festival 2026', image: 'images/event-banner-1.jpg', location: 'Bogor', date: '30 Agu–1 Sep 2026', ticket: 'Rp 45.000', likes: 221, memberSince: 2026, status: 'soon', statusLabel: 'Segera Dibuka' },
        { id: 'hamster-gathering', sub: 'meetup', title: 'Hamster & Small Pet Gathering', image: 'images/event-banner-4.jpg', location: 'Tangerang', date: '6 Sep 2026', ticket: 'Rp 25.000', likes: 97, memberSince: 2026, status: 'ended', statusLabel: 'Telah Berakhir' }
    ];

    var activeSubs = ['all'];
    var activeSort = 'newest';
    var searchQuery = '';
    var activeFilter = {
        locationLabel: '',
        locationType: ''
    };
    var gridEl = document.getElementById('evListingGrid');
    var sortEl = document.getElementById('evSort');
    var searchEl = document.getElementById('evSearch');
    var userLocationEl = document.getElementById('evUserLocationLabel');
    var userLocation = localStorage.getItem('tamansatwa:userLocation') || 'Jakarta';

    if (userLocationEl) {
        userLocationEl.textContent = userLocation;
    }

    function initEvUserLocation() {
        var locationBtn = document.getElementById('evUserLocation');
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
        document.querySelectorAll('.ev-sub-pill').forEach(function (pill) {
            var sub = pill.getAttribute('data-ev-sub');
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

    function formatDateMeta(item) {
        return '<i class="ri-calendar-event-line" aria-hidden="true"></i>' + escapeHtml(item.date);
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
            var haystack = (item.title + ' ' + item.location + ' ' + item.sub + ' ' + item.date).toLowerCase();
            return haystack.indexOf(searchQuery) !== -1;
        });

        result.sort(function (a, b) {
            if (activeSort === 'date-asc') {
                return a.date.localeCompare(b.date, 'id');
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

    function initEvSubcategoryPills() {
        var wrapper = document.getElementById('evSubcategoryWrapper');
        if (!wrapper) {
            return;
        }

        EV_SUBCATEGORIES.forEach(function (sub) {
            wrapper.insertAdjacentHTML('beforeend',
                '<div class="swiper-slide">' +
                    '<button type="button" class="ev-sub-pill" data-ev-sub="' + sub.key + '" aria-pressed="false">' + sub.label + '</button>' +
                '</div>'
            );
        });
    }

    function handleEvSubPillActivate(pill) {
        var sub = pill.getAttribute('data-ev-sub') || 'all';
        toggleSubcategory(sub);
        syncSubPillStates();
        renderListings();
    }

    function initSubcategorySwiper() {
        var menuEl = document.getElementById('ev-subcategory-menu');
        if (!menuEl || !window.TamansatwaSwiper) {
            return;
        }

        window.TamansatwaSwiper.initPillSwiper(menuEl, {
            pillSelector: '.ev-sub-pill',
            onPillActivate: function (pill) {
                handleEvSubPillActivate(pill);
            }
        });
    }

    function getStatusClass(status) {
        if (status === 'open') {
            return 'ev-status-open';
        }
        if (status === 'soon') {
            return 'ev-status-soon';
        }
        return 'ev-status-ended';
    }

    function buildCard(item) {
        var href = '/event/' + encodeURIComponent(item.slug || item.id);
        var subBadge = subLabels[item.sub] || item.sub;
        var imageType = item.image.indexOf('.png') !== -1 ? 'image/png' : 'image/jpeg';

        return '<div class="item-card-gradual bg-transparent" data-ev-sub="' + escapeHtml(item.sub) + '">' +
            '<a href="' + href + '" class="body-card">' +
                '<div class="cover-iklan">' +
                    '<span class="card-category-badge">' + escapeHtml(subBadge) + '</span>' +
                    '<picture>' +
                        '<source data-srcset="' + escapeHtml(item.image) + '" type="' + imageType + '">' +
                        '<img class="lazy img-cover" data-src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title) + '">' +
                    '</picture>' +
                '</div>' +
                '<div class="title-card-iklan">' +
                    '<div class="side-one">' +
                        '<h2>' + escapeHtml(item.title) + '</h2>' +
                        '<div class="card-price">' +
                            '<p class="card-location"><i class="ri-map-pin-line" aria-hidden="true"></i>' + escapeHtml(item.location) + '</p>' +
                            '<p class="card-posted card-date">' + formatDateMeta(item) + '</p>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</a>' +
            '<div class="footer-card">' +
                '<div class="starting-bad ev-footer-meta">' +
                    '<h4 class="' + getStatusClass(item.status) + '">' + escapeHtml(item.statusLabel) + '</h4>' +
                    '<span class="ev-footer-ticket">' + escapeHtml(item.ticket) + '</span>' +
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
        var image = EV_MID_BANNERS[bannerIndex % EV_MID_BANNERS.length];
        return '<a href="event.html" class="ev-mid-banner">' +
            '<img class="lazy" data-src="' + image + '" alt="Promo Event TAMANSATWA">' +
        '</a>';
    }

    function renderListings() {
        if (!gridEl) {
            return;
        }

        var items = getFilteredListings();
        if (!items.length) {
            gridEl.innerHTML = '<p class="ev-listing-empty">Tidak ada event untuk filter ini.</p>';
            return;
        }

        var html = [];
        var bannerCount = 0;

        items.forEach(function (item, index) {
            html.push(buildCard(item));

            if ((index + 1) % EV_ITEMS_PER_BANNER === 0 && index + 1 < items.length) {
                html.push(buildMidBanner(bannerCount));
                bannerCount += 1;
            }
        });

        gridEl.innerHTML = html.join('');
        if (window.TSLazyLoad) {
            window.TSLazyLoad.update();
        }
    }

    function initSubcategorySticky() {
        var section = document.querySelector('.ev-subcategory-section');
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

    function initEvBannerSwiper() {
        var bannerEl = document.getElementById('evBannerSwiper');
        if (!bannerEl || typeof Swiper === 'undefined') {
            return;
        }

        var evBannerSwiper = new Swiper('#evBannerSwiper', Object.assign({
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
                el: '#evBannerSwiper .ev-banner-pagination',
                clickable: true
            }
        }, window.TamansatwaSwiper ? window.TamansatwaSwiper.getTapFixDefaults() : {}));

        if (window.TamansatwaSwiper) {
            window.TamansatwaSwiper.bindDirectLinkNavigation(bannerEl, evBannerSwiper, {
                linkSelector: 'a.ts-promo-banner-trigger',
                promoBanner: true
            });
        }
    }

    function bindEvFilterSync() {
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
        renderListings();
    });

    if (sortEl) {
        sortEl.addEventListener('change', function () {
            activeSort = sortEl.value;
            renderListings();
        });
    }

    if (searchEl) {
        searchEl.addEventListener('input', function () {
            searchQuery = searchEl.value.trim().toLowerCase();
            renderListings();
        });
    }

    initEvUserLocation();
    initSubcategorySticky();
    initEvSubcategoryPills();
    initSubcategorySwiper();
    initEvBannerSwiper();
    bindEvFilterSync();
    renderListings();

    function syncEventsFromApi() {
        var catMap = {
            expo: 'pameran',
            kontes: 'kompetisi',
            adopsi: 'meetup',
            edukasi: 'workshop',
            komunitas: 'meetup'
        };
        var loader = window.TS_API
            ? window.TS_API.getEvents()
            : fetch('/v1/events?page_size=100').then(function (r) { return r.json(); });

        loader.then(function (res) {
            if (!res || !Array.isArray(res.items) || !res.items.length) return;
            res.items.forEach(function (ev) {
                var targetId = ev.id || ev.slug;
                if (!targetId) return;
                fetch('/v1/events/' + encodeURIComponent(targetId) + '/impression', {
                    method: 'POST',
                    keepalive: true
                }).catch(function () { });
            });
            var remoteMapped = res.items.map(function (ev) {
                return {
                    id: ev.slug || ev.id,
                    sub: catMap[ev.category] || 'pameran',
                    title: ev.title,
                    image: ev.banner_url || 'images/event-banner-1.jpg',
                    location: ev.city || 'Jakarta',
                    date: ev.start_date === ev.end_date ? ev.start_date : (ev.start_date + ' s/d ' + ev.end_date),
                    ticket: ev.ticket_price === 0 ? 'Gratis' : ('Rp ' + Number(ev.ticket_price).toLocaleString('id-ID')),
                    likes: ev.registered_count || 0,
                    memberSince: 2026,
                    status: 'open',
                    statusLabel: 'Pendaftaran Buka'
                };
            });
            listings = remoteMapped.concat(listings);
            renderListings();
        }).catch(function () {
            // Fallback ke data lokal jika API belum aktif
        });
    }
    document.addEventListener('click', function (evt) {
        var link = evt.target && evt.target.closest ? evt.target.closest('a[href^="event-detail.html?id="]') : null;
        if (!link) return;
        try {
            var q = link.getAttribute('href').split('?')[1] || '';
            var id = new URLSearchParams(q).get('id');
            if (!id) return;
            fetch('/v1/events/' + encodeURIComponent(id) + '/click', {
                method: 'POST',
                keepalive: true
            }).catch(function () { });
        } catch (e) { }
    });
    syncEventsFromApi();
})();
