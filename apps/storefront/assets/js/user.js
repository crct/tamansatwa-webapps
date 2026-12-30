(function () {
    var hasLoggedUser = false;
    try {
        var authRaw = localStorage.getItem('tamansatwa:authSession');
        var authSess = authRaw ? JSON.parse(authRaw) : null;
        hasLoggedUser = Boolean(authSess && authSess.user && authSess.user.id);
    } catch (e) { }

    var demoPosts = [
        { id: 'robert', slug: 'bsh-silver-tabby', title: 'BSH Silver Tabby Calon Queen', image: 'images/iklan/iklan-bsh-1.jpg', price: 2800000, views: 9400, isActive: true },
        { id: 'siti', slug: 'kitten-persia-white', title: 'Kitten Persia Solid White', image: 'images/iklan/iklan-kucing-persia.jpg', price: 1800000, views: 6807, isActive: true },
        { id: 'budi', slug: 'maine-coon-cfa', title: 'Maine Coon Pedigree CFA', image: 'images/iklan/iklan-kucing-mainecoon.jpg', price: 5000000, views: 15200, isActive: true },
        { id: 'robert', slug: 'bengal-aktif', title: 'Bengal Aktif & Sehat', image: 'images/iklan/iklan-kucing-bengal.jpg', price: 0, views: 4210, isActive: true },
        { id: 'siti', slug: 'bsh-british-blue', title: 'BSH British Blue Bulu Tebal', image: 'images/iklan/iklan-bsh-2.jpg', price: 3200000, views: 8900, isActive: true },
        { id: 'budi', slug: 'bsh-golden-shaded', title: 'BSH Golden Shaded Pedigree', image: 'images/iklan/iklan-bsh-3.jpg', price: 3500000, views: 3100, isActive: true },
        { id: 'robert', slug: 'bsh-cinnamon', title: 'BSH Cinnamon Bulu Lembut', image: 'images/iklan/iklan-kucing-bsh-cinnamon.jpg', price: 3000000, views: 12400, isActive: true },
        { id: 'siti', slug: 'golden-retriever', title: 'Golden Retriever Sehat Aktif', image: 'images/iklan/iklan-anjing-golden.jpg', price: 4500000, views: 7600, isActive: true },
        { id: 'budi', slug: 'bsh-light-blue', title: 'BSH Light Blue Gemesin', image: 'images/iklan/iklan-kucing-bsh-lightblue.jpg', price: 3500000, views: 5300, isActive: false },
        { id: 'robert', slug: 'persia-flat-face', title: 'Persia Flat Face Bulu Panjang', image: 'images/iklan/iklan-kucing-persia.jpg', price: 2200000, views: 9800, isActive: false },
        { id: 'siti', slug: 'maine-coon-jantan', title: 'Maine Coon Jantan Bulu Lebat', image: 'images/iklan/iklan-kucing-mainecoon.jpg', price: 4200000, views: 11200, isActive: false },
        { id: 'budi', slug: 'bengal-adopsi', title: 'Bengal Playful Siap Adopsi', image: 'images/iklan/iklan-kucing-bengal.jpg', price: 0, views: 4700, isActive: false }
    ];

    var demoFavorites = [
        { id: 'pet-kingdom', title: 'Pet Kingdom Kemang Village', image: 'images/petkingdom-1.jpg', price: null, views: 1840 },
        { id: 'grevin-grooming', title: 'Grevin Pet Grooming', image: 'images/petspot-salon.png', price: null, views: 920 },
        { id: 'como-park', title: 'Paws & Play Outdoor Park', image: 'images/petspot-park-2.png', price: null, views: 740 },
        { id: 'paws-up', title: 'Pet Cafe', image: 'images/petspot-cafe-2.png', price: null, views: 610 },
        { id: 'budi', kind: 'iklan', title: 'Maine Coon Pedigree CFA', image: 'images/iklan/iklan-kucing-mainecoon.jpg', price: 5000000, views: 15200 },
        { id: 'siti', kind: 'iklan', title: 'Kitten Persia Solid White', image: 'images/iklan/iklan-kucing-persia.jpg', price: 1800000, views: 6807 },
        { id: 'siti', kind: 'iklan', title: 'Golden Retriever Sehat Aktif', image: 'images/iklan/iklan-anjing-golden.jpg', price: 4500000, views: 7600 }
    ];

    var posts = hasLoggedUser ? [] : demoPosts;
    var favorites = hasLoggedUser ? [] : demoFavorites;

    try {
        var customAds = JSON.parse(localStorage.getItem('tamansatwa:userAds') || '[]');
        if (Array.isArray(customAds) && customAds.length) {
            var cleanedAds = customAds.filter(function (ad) {
                if (!ad || !ad.image) return false;
                if (String(ad.image).indexOf('blob:') === 0) return false;
                if (!ad.apiId && (ad.id === 'robert' || ad.id === 'siti' || ad.id === 'budi')) return false;
                return true;
            });
            if (cleanedAds.length !== customAds.length) {
                localStorage.setItem('tamansatwa:userAds', JSON.stringify(cleanedAds));
            }
            if (cleanedAds.length) {
                posts = cleanedAds.concat(posts);
            }
        }
    } catch (e) { }

    if (hasLoggedUser) {
        try {
            var savedFavs = JSON.parse(localStorage.getItem('tamansatwa:favorites') || '[]');
            if (Array.isArray(savedFavs)) {
                favorites = savedFavs;
            }
        } catch (e) { }
    }

    var activePosts = posts.filter(function (item) {
        return item.isActive;
    });

    var emptyMessages = {
        all: 'Belum ada iklan.',
        active: 'Tidak ada iklan aktif.',
        favorites: 'Belum ada favorit.'
    };

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatViews(value) {
        if (value >= 1000000) {
            return (value / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
        }
        if (value >= 1000) {
            return (value / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
        }
        return String(value);
    }

    function formatPrice(value) {
        if (value === null || value === undefined) {
            return '';
        }
        if (!value) {
            return 'Adopsi';
        }
        return 'Rp. ' + value.toLocaleString('id-ID');
    }

    function buildGridItem(item, hrefPrefix, showEdit, isFavoriteGrid) {
        var targetSlugOrId = item.slug || item.id;
        var href = item.kind === 'iklan'
            ? '/iklan/' + encodeURIComponent(targetSlugOrId)
            : (item.kind === 'event'
                ? '/event/' + encodeURIComponent(targetSlugOrId)
                : (hrefPrefix === 'petspot-detail.html?id='
                    ? '/petspot/' + encodeURIComponent(targetSlugOrId)
                    : (hrefPrefix === 'iklan-detail.html?id='
                        ? '/iklan/' + encodeURIComponent(targetSlugOrId)
                        : hrefPrefix + encodeURIComponent(targetSlugOrId))));
        var priceHtml = item.price !== null && item.price !== undefined
            ? '<p class="up-grid-price">' + escapeHtml(formatPrice(item.price)) + '</p>'
            : '';
        var editHref = item.apiId
            ? 'edit-iklan.html?id=' + encodeURIComponent(item.apiId)
            : (item.slug ? 'edit-iklan.html?slug=' + encodeURIComponent(item.slug) : '');
        var editHtml = showEdit && editHref
            ? '<a href="' + editHref + '" class="up-grid-edit" aria-label="Edit iklan"><i class="ri-pencil-fill" aria-hidden="true"></i></a>'
            : '';
        var favHtml = isFavoriteGrid && item.id
            ? '<button type="button" class="up-grid-fav" data-fav-id="' + escapeHtml(item.id) + '" data-fav-kind="' + escapeHtml(item.kind || 'iklan') + '" aria-label="Hapus dari favorit" title="Hapus dari favorit"><i class="ri-heart-3-fill" aria-hidden="true"></i></button>'
            : '';

        var isRejected = item.status === 'rejected';
        var isPendingMod = !isRejected && (item.status === 'pending_review' || (!item.isActive && item.status !== 'sold'));
        var topLeftBadge = isRejected
            ? '<span class="up-grid-status is-rejected">Ditolak</span>'
            : (isPendingMod
                ? '<span class="up-grid-status is-pending">Moderasi</span>'
                : '<span class="up-grid-views"><i class="ri-eye-line" aria-hidden="true"></i>' + formatViews(item.views) + '</span>');

        return '<div class="up-grid-cell">' +
            '<a href="' + href + '" class="up-grid-item">' +
            '<img class="lazy" data-src="' + escapeHtml(item.image) + '" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title || '') + '">' +
            '<span class="up-grid-overlay" aria-hidden="true"></span>' +
            '<div class="up-grid-meta">' +
                '<p class="up-grid-title">' + escapeHtml(item.title || '') + '</p>' +
                priceHtml +
            '</div>' +
            '</a>' +
            topLeftBadge +
            editHtml +
            favHtml +
        '</div>';
    }

    function renderGrid(container, items, hrefPrefix, emptyKey) {
        if (!container) return;
        if (!items.length) {
            container.innerHTML =
                '<div class="up-empty-state">' +
                    '<div class="category-menu-lottie up-empty-lottie" data-lottie="images/icon-animal/icon-burung-B.json" aria-hidden="true"></div>' +
                    '<p class="up-empty">' + (emptyMessages[emptyKey] || 'Belum ada konten di sini.') + '</p>' +
                '</div>';
            var lottieEl = container.querySelector('.up-empty-lottie[data-lottie]');
            if (lottieEl && typeof lottie !== 'undefined') {
                lottieEl.dataset.lottieLoaded = 'true';
                lottie.loadAnimation({
                    container: lottieEl,
                    renderer: 'svg',
                    loop: true,
                    autoplay: true,
                    path: lottieEl.getAttribute('data-lottie')
                });
            }
            return;
        }
        var showEdit = emptyKey === 'all' || emptyKey === 'active';
        var isFavoriteGrid = emptyKey === 'favorites';
        container.innerHTML = '<div class="up-grid">' + items.map(function (item) {
            return buildGridItem(item, hrefPrefix, showEdit, isFavoriteGrid);
        }).join('') + '</div>';
        if (window.TSLazyLoad) {
            window.TSLazyLoad.update();
        }
    }

    function initTabs() {
        var tabs = document.querySelectorAll('.up-stat-tab');
        var panels = {
            all: document.getElementById('upPanelAll'),
            active: document.getElementById('upPanelActive'),
            favorites: document.getElementById('upPanelFavorites')
        };

        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                var key = tab.getAttribute('data-tab');
                tabs.forEach(function (el) {
                    var isActive = el === tab;
                    el.classList.toggle('is-active', isActive);
                    el.setAttribute('aria-selected', isActive ? 'true' : 'false');
                });
                Object.keys(panels).forEach(function (panelKey) {
                    if (panels[panelKey]) {
                        panels[panelKey].hidden = panelKey !== key;
                    }
                });
            });
        });
    }

    function initMenu() {
        var toggle = document.getElementById('upMenuToggle');
        var panel = document.getElementById('upMenuPanel');
        if (!toggle || !panel) return;

        toggle.addEventListener('click', function () {
            var open = panel.hidden;
            panel.hidden = !open;
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });

        document.addEventListener('click', function (event) {
            if (panel.hidden) return;
            if (!panel.contains(event.target) && !toggle.contains(event.target)) {
                panel.hidden = true;
                toggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    var NOTIF_STORAGE_KEY = 'ts-notif-prefs';
    var NOTIF_DEFAULTS = {
        all: true,
        sound: true,
        order: true,
        payment: true,
        offer: true,
        chat: true,
        reply: true,
        listing: true,
        interest: true,
        promo: false,
        tips: true,
        app: true,
        email: false
    };

    function getNotifInputs(modal) {
        if (!modal) return [];
        return Array.prototype.slice.call(modal.querySelectorAll('[data-notif-key]'));
    }

    function readNotifPrefs() {
        try {
            var raw = localStorage.getItem(NOTIF_STORAGE_KEY);
            if (!raw) {
                return Object.assign({}, NOTIF_DEFAULTS);
            }
            return Object.assign({}, NOTIF_DEFAULTS, JSON.parse(raw));
        } catch (error) {
            return Object.assign({}, NOTIF_DEFAULTS);
        }
    }

    function writeNotifPrefs(prefs) {
        localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(prefs));
    }

    function applyNotifPrefs(modal, prefs) {
        getNotifInputs(modal).forEach(function (input) {
            var key = input.getAttribute('data-notif-key');
            if (!key || prefs[key] === undefined) {
                return;
            }
            input.checked = !!prefs[key];
        });
        syncNotifMasterState(modal);
    }

    function collectNotifPrefs(modal) {
        var prefs = {};
        getNotifInputs(modal).forEach(function (input) {
            var key = input.getAttribute('data-notif-key');
            if (key) {
                prefs[key] = input.checked;
            }
        });
        return prefs;
    }

    function syncNotifMasterState(modal) {
        var master = modal.querySelector('[data-notif-key="all"]');
        var childInputs = getNotifInputs(modal).filter(function (input) {
            return input.getAttribute('data-notif-key') !== 'all';
        });
        var masterOn = !!(master && master.checked);

        childInputs.forEach(function (input) {
            var row = input.closest('.up-notif-row');
            input.disabled = !masterOn;
            if (row) {
                row.classList.toggle('is-disabled', !masterOn);
            }
        });
    }

    function initNotifModal() {
        var openBtn = document.getElementById('upNotifOpen');
        var modalEl = document.getElementById('upNotifModal');
        var saveBtn = document.getElementById('upNotifSave');
        var menuPanel = document.getElementById('upMenuPanel');
        var menuToggle = document.getElementById('upMenuToggle');

        if (!openBtn || !modalEl || typeof bootstrap === 'undefined' || !bootstrap.Modal) {
            return;
        }

        var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        var prefs = readNotifPrefs();
        applyNotifPrefs(modalEl, prefs);

        openBtn.addEventListener('click', function () {
            if (menuPanel) {
                menuPanel.hidden = true;
            }
            if (menuToggle) {
                menuToggle.setAttribute('aria-expanded', 'false');
            }
            applyNotifPrefs(modalEl, readNotifPrefs());
            modal.show();
        });

        modalEl.addEventListener('shown.bs.modal', function () {
            document.body.classList.add('ts-filter-scroll-lock');
        });

        modalEl.addEventListener('hidden.bs.modal', function () {
            document.body.classList.remove('ts-filter-scroll-lock');
        });

        var masterInput = modalEl.querySelector('[data-notif-key="all"]');
        if (masterInput) {
            masterInput.addEventListener('change', function () {
                syncNotifMasterState(modalEl);
            });
        }

        var soundInput = modalEl.querySelector('[data-notif-key="sound"]');
        if (soundInput) {
            soundInput.addEventListener('change', function () {
                if (soundInput.checked && window.TS_API && typeof window.TS_API.playNotificationSound === 'function') {
                    window.TS_API.playNotificationSound(true);
                }
            });
        }

        if (saveBtn) {
            saveBtn.addEventListener('click', function () {
                var nextPrefs = collectNotifPrefs(modalEl);
                writeNotifPrefs(nextPrefs);
                modal.hide();
                if (window.TSToast) {
                    window.TSToast.success('Pengaturan disimpan', 'Preferensi notifikasi kamu berhasil diperbarui.');
                }
            });
        }
    }

    function initVerifiedLottie() {
        if (typeof lottie === 'undefined') return;
        document.querySelectorAll('.up-verified-lottie[data-lottie]').forEach(function (el) {
            if (el.dataset.lottieLoaded === 'true') return;
            el.dataset.lottieLoaded = 'true';
            lottie.loadAnimation({
                container: el,
                renderer: 'svg',
                loop: true,
                autoplay: true,
                path: el.dataset.lottie
            });
        });
    }

    function applySavedProfile() {
        var handle = document.querySelector('.up-handle');
        var joinDateEl = document.querySelector('.up-join-date');
        var verifiedEl = document.querySelector('.up-verified-lottie');
        var avatar = document.querySelector('.up-avatar');
        var location = document.querySelector('.up-bio-location');
        var locationText = location && location.querySelector('span');
        var phoneLink = document.querySelector('.up-bio-phone');
        var phoneText = phoneLink && phoneLink.querySelector('span');
        var primaryBtn = document.querySelector('.up-btn-primary');
        var logoutMenuBtn = document.getElementById('upLogoutBtn');

        if (!hasLoggedUser) {
            if (handle) handle.textContent = 'Tamu TamanSatwa';
            if (joinDateEl) joinDateEl.textContent = 'Masuk untuk kelola iklan, favorit & transaksi';
            if (verifiedEl) {
                verifiedEl.hidden = true;
                verifiedEl.style.display = 'none';
            }
            if (phoneLink) {
                phoneLink.hidden = true;
                phoneLink.style.display = 'none';
            }
            if (location) {
                location.hidden = true;
                location.style.display = 'none';
            }
            if (primaryBtn) {
                primaryBtn.textContent = 'Masuk / Daftar';
                primaryBtn.setAttribute('onclick', "window.location.href='login-register.html'");
            }
            if (logoutMenuBtn) {
                logoutMenuBtn.hidden = true;
                logoutMenuBtn.style.display = 'none';
            }
            if (avatar) {
                var guestSvg = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
                    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">' +
                    '<rect width="80" height="80" rx="40" fill="#2eb872"/>' +
                    '<text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Poppins,Arial,sans-serif" font-size="28" font-weight="700">TS</text>' +
                    '</svg>'
                );
                avatar.setAttribute('data-src', guestSvg);
                avatar.src = guestSvg;
                avatar.alt = 'Tamu TamanSatwa';
            }
            return;
        }

        if (!window.TSEditProfilData) {
            return;
        }

        var profile = window.TSEditProfilData.get();

        if (handle && profile.fullName) {
            handle.textContent = profile.fullName;
        }

        if (joinDateEl) {
            joinDateEl.textContent = profile.joinDate ? ('Bergabung sejak ' + profile.joinDate) : 'Member TAMANSATWA';
        }

        if (verifiedEl) {
            verifiedEl.hidden = !profile.isVerified;
            verifiedEl.style.display = profile.isVerified ? '' : 'none';
        }

        if (avatar) {
            var avatarSrc = window.TSEditProfilData.getAvatarSrc(profile);
            avatar.setAttribute('data-src', avatarSrc);
            avatar.src = avatarSrc;
            avatar.alt = profile.fullName || 'Profil';
        }

        if (location) {
            var locValue = profile.address || profile.city || '';
            if (locationText) {
                locationText.textContent = locValue || 'Tambahkan lokasi';
            } else {
                location.textContent = locValue || 'Tambahkan lokasi';
            }
            location.href = 'edit-profil.html?tab=kontak';
            location.removeAttribute('target');
            location.removeAttribute('rel');
        }

        if (phoneLink) {
            if (profile.phone) {
                phoneLink.hidden = false;
                phoneLink.style.display = '';
                phoneLink.href = 'tel:' + String(profile.phone).replace(/\s/g, '');
                if (phoneText) {
                    phoneText.textContent = window.TSEditProfilData.formatPhoneDisplay(profile.phone);
                }
            } else {
                phoneLink.href = 'edit-profil.html?tab=kontak';
                if (phoneText) {
                    phoneText.textContent = 'Lengkapi nomer HP';
                }
            }
        }
    }

    function syncTabCounts() {
        var allCountEl = document.querySelector('.up-stat-tab[data-tab="all"] strong');
        var activeCountEl = document.querySelector('.up-stat-tab[data-tab="active"] strong');
        var favCountEl = document.querySelector('.up-stat-tab[data-tab="favorites"] strong');
        if (allCountEl) allCountEl.textContent = String(posts.length);
        if (activeCountEl) activeCountEl.textContent = String(activePosts.length);
        if (favCountEl) favCountEl.textContent = String(favorites.length);
    }

    function syncFromApi() {
        var session = null;
        try {
            session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
        } catch (e) { }

        var token = session && session.access_token ? session.access_token : '';
        var refreshToken = session && session.refresh_token ? session.refresh_token : '';

        var isLiveServer = window.location.pathname.indexOf('/apps/storefront/') !== -1;
        var apiBase = isLiveServer ? '/v1' : '/v1';

        function fetchMeWithToken(tok) {
            return fetch(apiBase + '/auth/me', {
                headers: { Authorization: 'Bearer ' + tok }
            });
        }

        var mePromise = token
            ? fetchMeWithToken(token)
                .then(function (r) {
                    if (r.ok) return r.json();
                    if (r.status === 401 && refreshToken) {
                        return fetch(apiBase + '/auth/refresh', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ refresh_token: refreshToken })
                        })
                            .then(function (rr) { return rr.ok ? rr.json() : null; })
                            .then(function (refreshed) {
                                if (!refreshed || !refreshed.access_token) return null;
                                session = Object.assign({}, session, {
                                    access_token: refreshed.access_token,
                                    refresh_token: refreshed.refresh_token || refreshToken,
                                    user: refreshed.user || session.user
                                });
                                try {
                                    localStorage.setItem('tamansatwa:authSession', JSON.stringify(session));
                                } catch (e) { }
                                return fetchMeWithToken(refreshed.access_token)
                                    .then(function (r2) { return r2.ok ? r2.json() : (refreshed.user || null); });
                            });
                    }
                    return null;
                })
                .catch(function () { return null; })
            : Promise.resolve(null);

        var listingsPromise = window.TSListingsFeed
            ? window.TSListingsFeed.fetchListings().catch(function () { return null; })
            : Promise.resolve(null);

        var myListingsPromise = mePromise.then(function (me) {
            var latestToken = token;
            try {
                var latestSess = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
                if (latestSess && latestSess.access_token) latestToken = latestSess.access_token;
            } catch (e) { }
            if (!latestToken) return null;
            return fetch(apiBase + '/listings/my', {
                headers: { Authorization: 'Bearer ' + latestToken }
            })
                .then(function (r) { return r.ok ? r.json() : null; })
                .catch(function () { return null; })
                .then(function (res) { return { me: me, myListingRes: res }; });
        });

        Promise.all([listingsPromise, myListingsPromise]).then(function (results) {
            var listingRes = results[0];
            var myBundle = results[1] || {};
            var me = myBundle.me || null;
            var myListingRes = myBundle.myListingRes || null;

            if (me && me.id) {
                try {
                    session.user = me;
                    localStorage.setItem('tamansatwa:authSession', JSON.stringify(session));
                } catch (e) { }
                if (window.TSEditProfilData && typeof window.TSEditProfilData.save === 'function') {
                    var current = window.TSEditProfilData.get();
                    var apiCity = typeof me.city === 'string' ? me.city : (current.city || '');
                    var apiAddr = typeof me.address === 'string' ? me.address : '';
                    var cleanAddr = apiAddr || (current.address && (apiCity || current.address !== 'Jakarta Selatan') ? current.address : apiCity);
                    window.TSEditProfilData.save(Object.assign({}, current, {
                        fullName: me.full_name || current.fullName,
                        phone: me.phone || '',
                        email: me.email || current.email,
                        city: apiCity,
                        address: cleanAddr,
                        locationNote: typeof me.location_note === 'string' ? me.location_note : (current.locationNote || ''),
                        bio: typeof me.bio === 'string' ? me.bio : (current.bio || ''),
                        lat: typeof me.lat === 'number' ? me.lat : (current.lat ?? null),
                        lng: typeof me.lng === 'number' ? me.lng : (current.lng ?? null),
                        joinDate: (typeof window.TSEditProfilData.formatJoinDate === 'function' ? window.TSEditProfilData.formatJoinDate(me.created_at) : '') || current.joinDate,
                        isVerified: typeof me.is_verified === 'boolean' ? me.is_verified : current.isVerified,
                        isProfileComplete: typeof me.is_profile_complete === 'boolean' ? me.is_profile_complete : false,
                        missingProfileFields: Array.isArray(me.missing_profile_fields) ? me.missing_profile_fields : [],
                        avatar: me.avatar_url || current.avatar || ''
                    }));
                    if (session && session.user) {
                        session.user = Object.assign({}, session.user, me);
                        try { localStorage.setItem('tamansatwa:authSession', JSON.stringify(session)); } catch (e) { }
                    }
                    applySavedProfile();
                }
                if (Array.isArray(me.favorites) && me.favorites.length > 0) {
                    favorites = me.favorites;
                    try { localStorage.setItem('tamansatwa:favorites', JSON.stringify(favorites)); } catch (e) { }
                    syncTabCounts();
                    renderGrid(document.getElementById('upPanelFavorites'), favorites, 'petspot-detail.html?id=', 'favorites');
                    if (window.TSLazyLoad && typeof window.TSLazyLoad.update === 'function') {
                        window.TSLazyLoad.update();
                    }
                }
            }

            var items = Array.isArray(myListingRes && myListingRes.items) && myListingRes.items.length
                ? myListingRes.items
                : (Array.isArray(listingRes && listingRes.items) ? listingRes.items : []);
            if (!items.length) {
                return;
            }

            var userPhone = (me && me.phone) || (session && session.user && session.user.phone) || '';
            var userName = (me && me.full_name) || (session && session.user && session.user.full_name) || '';
            var savedIds = {};
            try {
                JSON.parse(localStorage.getItem('tamansatwa:userAds') || '[]').forEach(function (ad) {
                    if (ad && ad.apiId) {
                        savedIds[ad.apiId] = true;
                    } else if (ad && ad.id && ad.id !== 'robert' && ad.id !== 'siti' && ad.id !== 'budi') {
                        savedIds[ad.id] = true;
                    }
                });
            } catch (e) { }

            var apiPosts = items.filter(function (item) {
                if (savedIds[item.id]) return true;
                if (userPhone && item.seller_phone && item.seller_phone === userPhone) return true;
                if (userName && item.seller_name && item.seller_name.toLowerCase() === userName.toLowerCase()) return true;
                return false;
            }).map(function (item) {
                return {
                    id: item.id,
                    apiId: item.id,
                    slug: item.slug,
                    title: item.title,
                    image: window.TSListingsFeed.resolveImageUrl(item.image_url),
                    price: Number(item.price || 0),
                    views: Number(item.views_count || 0),
                    status: item.status || 'active',
                    isActive: !item.status || item.status === 'active'
                };
            });

            if (apiPosts.length) {
                var seen = {};
                apiPosts.forEach(function (p) { seen[p.id] = true; });
                posts = apiPosts.concat(posts.filter(function (p) { return !seen[p.id]; }));
                activePosts = posts.filter(function (p) { return p.isActive; });
                var logoutBtn = document.getElementById('upLogoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            try {
                [
                    'tamansatwa:authSession',
                    'ts-profile-data',
                    'tamansatwa:tokoOrders',
                    'tamansatwa:rekberTransactions',
                    'tamansatwa:escrowCodes',
                    'tamansatwa:userAds',
                    'tamansatwa:shippingInfo',
                    'tamansatwa:tokoCart',
                    'tamansatwaCart',
                    'tamansatwa:cartOwner'
                ].forEach(function (k) { localStorage.removeItem(k); });
                sessionStorage.removeItem('ts:welcomePromoShown');
                sessionStorage.removeItem('ts:pendingLoginPopup');
                Object.keys(sessionStorage).forEach(function (sk) {
                    if (sk.indexOf('ts:welcomePromoShown:') === 0) sessionStorage.removeItem(sk);
                });
            } catch (e) { }
            window.location.href = 'login-register.html';
        });
    }

    syncTabCounts();
                renderGrid(document.getElementById('upPanelAll'), posts, 'iklan-detail.html?id=', 'all');
                renderGrid(document.getElementById('upPanelActive'), activePosts, 'iklan-detail.html?id=', 'active');
            }
        });
    }

    var logoutBtn = document.getElementById('upLogoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            try {
                [
                    'tamansatwa:authSession',
                    'ts-profile-data',
                    'tamansatwa:tokoOrders',
                    'tamansatwa:rekberTransactions',
                    'tamansatwa:escrowCodes',
                    'tamansatwa:userAds',
                    'tamansatwa:shippingInfo',
                    'tamansatwa:tokoCart',
                    'tamansatwaCart',
                    'tamansatwa:cartOwner'
                ].forEach(function (k) { localStorage.removeItem(k); });
                sessionStorage.removeItem('ts:welcomePromoShown');
                sessionStorage.removeItem('ts:pendingLoginPopup');
                Object.keys(sessionStorage).forEach(function (sk) {
                    if (sk.indexOf('ts:welcomePromoShown:') === 0) sessionStorage.removeItem(sk);
                });
            } catch (e) { }
            window.location.href = 'login-register.html';
        });
    }

    syncTabCounts();
    renderGrid(document.getElementById('upPanelAll'), posts, 'iklan-detail.html?id=', 'all');
    renderGrid(document.getElementById('upPanelActive'), activePosts, 'iklan-detail.html?id=', 'active');
    renderGrid(document.getElementById('upPanelFavorites'), favorites, 'petspot-detail.html?id=', 'favorites');

    var favPanelEl = document.getElementById('upPanelFavorites');
    if (favPanelEl && !favPanelEl.dataset.favClickBound) {
        favPanelEl.dataset.favClickBound = '1';
        favPanelEl.addEventListener('click', function (event) {
            var btn = event.target.closest('.up-grid-fav');
            if (!btn) return;
            event.preventDefault();
            event.stopPropagation();
            var favId = btn.getAttribute('data-fav-id') || '';
            var favKind = btn.getAttribute('data-fav-kind') || 'iklan';
            if (!favId) return;
            if (window.TS_API && typeof window.TS_API.toggleFavoriteItem === 'function') {
                window.TS_API.toggleFavoriteItem({ id: favId, kind: favKind }, false);
            }
            favorites = favorites.filter(function (x) {
                return !(x && x.id === favId && (x.kind || 'iklan') === favKind);
            });
            try { localStorage.setItem('tamansatwa:favorites', JSON.stringify(favorites)); } catch (e) { }
            syncTabCounts();
            renderGrid(favPanelEl, favorites, 'petspot-detail.html?id=', 'favorites');
            if (window.TSLazyLoad && typeof window.TSLazyLoad.update === 'function') {
                window.TSLazyLoad.update();
            }
        });
    }

    window.addEventListener('ts:favorites-updated', function (ev) {
        if (ev && Array.isArray(ev.detail)) {
            favorites = ev.detail;
            syncTabCounts();
            renderGrid(document.getElementById('upPanelFavorites'), favorites, 'petspot-detail.html?id=', 'favorites');
            if (window.TSLazyLoad && typeof window.TSLazyLoad.update === 'function') {
                window.TSLazyLoad.update();
            }
        }
    });
    applySavedProfile();
    syncFromApi();
    initTabs();
    initMenu();
    initNotifModal();
    initVerifiedLottie();
})();
