(function () {
    'use strict';

    var RECENT_KEY = 'ts_recent_searches';
    var POPULAR_KEYWORDS = ['Kucing Persia', 'Anjing', 'Grooming', 'Monstera', 'Pakan Kucing', 'Cupang'];

    var state = {
        q: '',
        type: 'all',
        category: '',
        city: '',
        min_price: '',
        max_price: '',
        sort: 'relevance',
        page: 1,
        page_size: 20
    };

    var formEl = document.getElementById('tsSearchForm');
    var inputEl = document.getElementById('tsSearchInput');
    var clearEl = document.getElementById('tsSearchClear');
    var tabsEl = document.getElementById('tsSearchTabs');
    var activeFiltersEl = document.getElementById('tsSearchActiveFilters');
    var headingEl = document.getElementById('tsSearchHeading');
    var summaryEl = document.getElementById('tsSearchSummary');
    var sortEl = document.getElementById('tsSearchSort');
    var gridEl = document.getElementById('tsSearchGrid');
    var emptyEl = document.getElementById('tsSearchEmpty');
    var paginationEl = document.getElementById('tsSearchPagination');

    if (typeof Swiper !== 'undefined' && document.getElementById('tsSearchTabsSwiper')) {
        new Swiper('#tsSearchTabsSwiper', {
            slidesPerView: 'auto',
            spaceBetween: 8,
            slidesOffsetBefore: 16,
            slidesOffsetAfter: 16,
            freeMode: true
        });
    }

    (function initStickySubcategorySentinel() {
        var section = document.querySelector('.kk-subcategory-section.category-menu-sticky');
        if (!section || section.dataset.stickyInit === '1') {
            return;
        }
        section.dataset.stickyInit = '1';

        var sentinel = document.createElement('div');
        sentinel.className = 'category-menu-sticky-sentinel';
        sentinel.setAttribute('aria-hidden', 'true');
        section.parentNode.insertBefore(sentinel, section);

        function updateStuckState() {
            var header = document.querySelector('header.heade-sticky');
            var headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 56;
            var sentinelTop = sentinel.getBoundingClientRect().top;
            var isStuck = sentinelTop <= headerBottom + 1;
            section.classList.toggle('is-stuck', isStuck);
        }

        if (typeof IntersectionObserver !== 'undefined') {
            var observer = new IntersectionObserver(updateStuckState, {
                threshold: [0, 1],
                rootMargin: '-57px 0px 0px 0px'
            });
            observer.observe(sentinel);
        }

        window.addEventListener('scroll', updateStuckState, { passive: true });
        updateStuckState();
    })();

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatRupiah(amount) {
        var n = Number(amount);
        if (!Number.isFinite(n)) return '';
        if (n === 0) return 'Gratis';
        return 'Rp. ' + n.toLocaleString('id-ID');
    }

    function getApiBase() {
        if (window.location.pathname.indexOf('/apps/storefront/') !== -1) {
            return 'http://' + (window.location.hostname || '127.0.0.1') + ':3001/v1';
        }
        return '/v1';
    }

    function loadParamsFromUrl() {
        var params = new URLSearchParams(window.location.search);
        state.q = (params.get('q') || '').trim();
        state.type = params.get('type') || 'all';
        state.category = (params.get('cat') || params.get('category') || '').trim();
        state.city = (params.get('city') || '').trim();
        state.min_price = (params.get('min_price') || '').trim();
        state.max_price = (params.get('max_price') || '').trim();
        state.sort = params.get('sort') || 'relevance';
        state.page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);

        if (inputEl) inputEl.value = state.q;
        if (clearEl) clearEl.hidden = !state.q;
        if (sortEl) {
            sortEl.value = state.sort;
            if (window.TSPiSelect) window.TSPiSelect.refresh(sortEl);
        }
    }

    function syncUrl() {
        var params = new URLSearchParams();
        if (state.q) params.set('q', state.q);
        if (state.type && state.type !== 'all') params.set('type', state.type);
        if (state.category) params.set('cat', state.category);
        if (state.city) params.set('city', state.city);
        if (state.min_price) params.set('min_price', state.min_price);
        if (state.max_price) params.set('max_price', state.max_price);
        if (state.sort && state.sort !== 'relevance') params.set('sort', state.sort);
        if (state.page > 1) params.set('page', String(state.page));
        var qs = params.toString();
        var nextUrl = window.location.pathname + (qs ? '?' + qs : '');
        window.history.replaceState(null, '', nextUrl);
    }

    function saveRecentSearch(term) {
        var clean = (term || '').trim();
        if (!clean) return;
        try {
            var list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
            if (!Array.isArray(list)) list = [];
            list = [clean].concat(list.filter(function (x) {
                return String(x).toLowerCase() !== clean.toLowerCase();
            })).slice(0, 6);
            localStorage.setItem(RECENT_KEY, JSON.stringify(list));
        } catch (e) {
            // ignore storage errors
        }
    }

    function getRecentSearches() {
        try {
            var list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function renderActiveFilterChips() {
        if (!activeFiltersEl) return;
        var chips = [];
        if (state.category) {
            chips.push('<button type="button" class="ts-search-filter-chip" data-clear-filter="category">Kategori: ' + escapeHtml(state.category) + ' <i class="ri-close-line"></i></button>');
        }
        if (state.city) {
            chips.push('<button type="button" class="ts-search-filter-chip" data-clear-filter="city">Lokasi: ' + escapeHtml(state.city) + ' <i class="ri-close-line"></i></button>');
        }
        if (state.min_price || state.max_price) {
            var minLabel = state.min_price ? formatRupiah(state.min_price) : 'Rp. 0';
            var maxLabel = state.max_price ? formatRupiah(state.max_price) : 'Maks';
            chips.push('<button type="button" class="ts-search-filter-chip" data-clear-filter="price">Harga: ' + escapeHtml(minLabel + ' - ' + maxLabel) + ' <i class="ri-close-line"></i></button>');
        }
        activeFiltersEl.innerHTML = chips.join('');
        activeFiltersEl.hidden = chips.length === 0;
    }

    function renderTabs(counts) {
        if (!tabsEl) return;
        var btns = tabsEl.querySelectorAll('.kk-sub-pill');
        btns.forEach(function (btn) {
            var t = btn.getAttribute('data-type');
            var active = t === state.type;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            var countEl = btn.querySelector('[data-count-for]');
            if (countEl && counts && typeof counts[t] === 'number') {
                countEl.textContent = String(counts[t]);
            }
        });
    }

    function renderCard(item) {
        var coverHtml = '';
        if (item.kind === 'petspot' && window.TSPetspotBrandCover && (!item.image_url || item.image_url.indexOf('petspot-') !== -1 || item.image_url === '')) {
            coverHtml = window.TSPetspotBrandCover.renderThumbnailHtml({
                id: item.id,
                name: item.title,
                spot_type: item.category,
                city: item.location,
                image_url: item.image_url
            });
        } else {
            coverHtml = '<img class="img-cover" src="' + escapeHtml(item.image_url || 'images/cat-persia.jpg') + '" alt="' + escapeHtml(item.title) + '" loading="lazy">';
        }

        var footerLeft = '';
        if (item.price !== null && item.price !== undefined) {
            footerLeft = '<h4>' + escapeHtml(formatRupiah(item.price)) + '</h4>';
        } else {
            footerLeft = '<h4>' + escapeHtml(item.meta || item.badge || 'Info') + '</h4>';
        }

        return (
            '<div class="item-card-gradual bg-transparent">' +
                '<a href="' + escapeHtml(item.url) + '" class="body-card">' +
                    '<div class="cover-iklan">' +
                        '<span class="card-category-badge">' + escapeHtml(item.badge || item.sub_category) + '</span>' +
                        coverHtml +
                    '</div>' +
                    '<div class="title-card-iklan">' +
                        '<div class="side-one">' +
                            '<h2>' + escapeHtml(item.title) + '</h2>' +
                            '<div class="card-price">' +
                                '<p class="card-location"><i class="ri-map-pin-line" aria-hidden="true"></i>' + escapeHtml(item.location) + '</p>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</a>' +
                '<div class="footer-card">' +
                    '<div class="starting-bad">' + footerLeft + '</div>' +
                '</div>' +
            '</div>'
        );
    }

    function renderEmpty() {
        var recent = getRecentSearches();
        var combinedChips = [];
        recent.concat(POPULAR_KEYWORDS).forEach(function (kw) {
            if (combinedChips.indexOf(kw) === -1 && combinedChips.length < 6) {
                combinedChips.push(kw);
            }
        });

        var chipsHtml = combinedChips.map(function (kw) {
            return '<button type="button" class="ts-search-suggest-btn" data-suggest="' + escapeHtml(kw) + '">' + escapeHtml(kw) + '</button>';
        }).join('');

        emptyEl.innerHTML =
            '<div class="ts-search-empty-icon"><i class="ri-search-eye-line"></i></div>' +
            '<h3>' + (state.q ? 'Tidak ada hasil untuk "' + escapeHtml(state.q) + '"' : 'Mulai Cari di TAMANSATWA') + '</h3>' +
            '<p>' + (state.q ? 'Coba kata kunci lain atau ubah filter pencarianmu.' : 'Pencarian Terakhir & Populer:') + '</p>' +
            '<div class="ts-search-suggestions">' + chipsHtml + '</div>';
        emptyEl.hidden = false;
        gridEl.innerHTML = '';
        paginationEl.hidden = true;
    }

    function renderPagination(total) {
        var totalPages = Math.ceil(total / state.page_size);
        if (totalPages <= 1) {
            paginationEl.hidden = true;
            paginationEl.innerHTML = '';
            return;
        }
        var html = '';
        var startPage = Math.max(1, state.page - 2);
        var endPage = Math.min(totalPages, startPage + 4);
        if (state.page > 1) {
            html += '<button type="button" class="ts-page-btn" data-page="' + (state.page - 1) + '">&laquo;</button>';
        }
        for (var p = startPage; p <= endPage; p++) {
            html += '<button type="button" class="ts-page-btn' + (p === state.page ? ' is-active' : '') + '" data-page="' + p + '">' + p + '</button>';
        }
        if (state.page < totalPages) {
            html += '<button type="button" class="ts-page-btn" data-page="' + (state.page + 1) + '">&raquo;</button>';
        }
        paginationEl.innerHTML = html;
        paginationEl.hidden = false;
    }

    function runSearch() {
        syncUrl();
        renderActiveFilterChips();
        if (headingEl) {
            headingEl.textContent = state.q ? 'Hasil: "' + state.q + '"' : 'Hasil Pencarian';
        }
        if (summaryEl) {
            summaryEl.textContent = state.q ? 'Mencari "' + state.q + '"...' : 'Memuat hasil...';
        }

        var params = new URLSearchParams();
        if (state.q) params.set('q', state.q);
        params.set('type', state.type || 'all');
        if (state.category) params.set('category', state.category);
        if (state.city) params.set('city', state.city);
        if (state.min_price) params.set('min_price', state.min_price);
        if (state.max_price) params.set('max_price', state.max_price);
        params.set('sort', state.sort || 'relevance');
        params.set('page', String(state.page));
        params.set('page_size', String(state.page_size));

        fetch(getApiBase() + '/search?' + params.toString())
            .then(function (r) { return r.json(); })
            .then(function (data) {
                renderTabs(data.counts || {});
                var total = Number(data.total || 0);
                if (summaryEl) {
                    summaryEl.textContent = total + ' hasil ditemukan';
                }
                if (!data.items || !data.items.length) {
                    renderEmpty();
                    return;
                }
                emptyEl.hidden = true;
                gridEl.innerHTML = data.items.map(renderCard).join('');
                renderPagination(total);
            })
            .catch(function () {
                if (summaryEl) summaryEl.textContent = 'Gagal memuat hasil pencarian.';
                renderEmpty();
            });
    }

    if (formEl) {
        formEl.addEventListener('submit', function (e) {
            e.preventDefault();
            state.q = (inputEl ? inputEl.value : '').trim();
            state.page = 1;
            if (state.q) saveRecentSearch(state.q);
            runSearch();
        });
    }

    if (inputEl) {
        inputEl.addEventListener('input', function () {
            if (clearEl) clearEl.hidden = !inputEl.value;
        });
    }

    if (clearEl) {
        clearEl.addEventListener('click', function () {
            if (inputEl) {
                inputEl.value = '';
                inputEl.focus();
            }
            clearEl.hidden = true;
            state.q = '';
            state.page = 1;
            runSearch();
        });
    }

    if (tabsEl) {
        tabsEl.addEventListener('click', function (e) {
            var btn = e.target.closest('.kk-sub-pill');
            if (!btn) return;
            state.type = btn.getAttribute('data-type') || 'all';
            state.page = 1;
            runSearch();
        });
    }

    if (sortEl) {
        sortEl.addEventListener('change', function () {
            state.sort = sortEl.value || 'relevance';
            state.page = 1;
            runSearch();
        });
    }

    if (paginationEl) {
        paginationEl.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-page]');
            if (!btn) return;
            state.page = parseInt(btn.getAttribute('data-page'), 10) || 1;
            runSearch();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    if (emptyEl) {
        emptyEl.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-suggest]');
            if (!btn) return;
            var kw = btn.getAttribute('data-suggest') || '';
            state.q = kw;
            state.page = 1;
            if (inputEl) inputEl.value = kw;
            if (clearEl) clearEl.hidden = !kw;
            saveRecentSearch(kw);
            runSearch();
        });
    }

    if (activeFiltersEl) {
        activeFiltersEl.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-clear-filter]');
            if (!btn) return;
            var target = btn.getAttribute('data-clear-filter');
            if (target === 'category') state.category = '';
            if (target === 'city') state.city = '';
            if (target === 'price') {
                state.min_price = '';
                state.max_price = '';
            }
            state.page = 1;
            runSearch();
        });
    }

    document.addEventListener('tamansatwa:filterapply', function (e) {
        var detail = (e && e.detail) || {};
        var cats = Array.isArray(detail.categories) ? detail.categories : [];
        state.category = cats.join(',');
        state.city = detail.locationValue && detail.locationValue !== 'nearby' ? detail.locationValue : (detail.location || '');
        state.min_price = detail.priceMin !== undefined ? String(detail.priceMin) : '';
        state.max_price = detail.priceMax !== undefined ? String(detail.priceMax) : '';
        state.page = 1;
        runSearch();
    });

    loadParamsFromUrl();
    if (state.q) saveRecentSearch(state.q);
    runSearch();
})();
