(function (window, document) {
    'use strict';

    var API_ORIGIN = '';
    var DEFAULT_IMAGE = 'images/iklan/iklan-bsh-1.jpg';

    function escapeHtml(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function resolveImageUrl(url) {
        var val = String(url || '').trim();
        if (!val) {
            return DEFAULT_IMAGE;
        }
        if ((val.indexOf('/v1/uploads/') === 0 || val.indexOf('/uploads/') === 0) && window.location.port !== '3001') {
            return API_ORIGIN + val;
        }
        return val;
    }

    function formatCategory(cat) {
        var raw = String(cat || 'Hewan').trim();
        if (!raw) return 'Hewan';
        return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
    }

    function formatPrice(value) {
        var num = Number(value || 0);
        if (!num || num <= 0) {
            return 'Gratis / Adopsi';
        }
        return 'Rp. ' + num.toLocaleString('id-ID');
    }

    function formatRelativeTime(iso) {
        if (!iso) return 'Baru saja';
        var ts = new Date(iso).getTime();
        if (!Number.isFinite(ts)) return 'Baru saja';
        var diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
        if (diffMin < 60) return diffMin <= 1 ? 'Baru saja' : diffMin + ' menit lalu';
        var diffHours = Math.floor(diffMin / 60);
        if (diffHours < 24) return diffHours + ' jam lalu';
        var diffDays = Math.floor(diffHours / 24);
        return diffDays + ' hari lalu';
    }

    function normalizeWhatsapp(phone) {
        var digits = String(phone || '').replace(/\D+/g, '');
        if (!digits) return '6281234567890';
        if (digits.indexOf('0') === 0) return '62' + digits.slice(1);
        return digits;
    }

    function mapApiListingToDetail(item) {
        var imageUrl = resolveImageUrl(item.image_url);
        var galleryList = Array.isArray(item.gallery_urls) && item.gallery_urls.length
            ? item.gallery_urls.map(resolveImageUrl)
            : [imageUrl];
        var videoUrl = item.video_url ? resolveImageUrl(item.video_url) : '';
        var categoryLabel = formatCategory(item.category);
        var sellerName = item.seller_name || 'Penjual TAMANSATWA';
        var sellerSlug = sellerName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'seller';
        var subLabel = item.sub_category ? formatCategory(item.sub_category.replace(/-/g, ' ')) : categoryLabel;

        return {
            id: item.id,
            slug: item.slug || item.id,
            sellerId: sellerSlug,
            seller: sellerName,
            sellerAvatar: 'images/avatar/1.webp',
            sellerRating: '4.9',
            sellerSold: 12,
            sellerActiveAds: 5,
            sellerMemberSince: String(new Date(item.created_at || Date.now()).getFullYear()),
            whatsapp: normalizeWhatsapp(item.seller_phone),
            title: item.title,
            category: categoryLabel,
            status: item.status || 'active',
            rejectionReason: item.rejection_reason || '',
            price: formatPrice(item.price),
            location: item.location || 'Indonesia',
            posted: formatRelativeTime(item.created_at),
            views: Number(item.views_count || 0),
            likes: Number(item.likes_count || 0),
            negotiable: Boolean(item.is_negotiable),
            description: item.description || item.title,
            images: galleryList,
            videoUrl: videoUrl,
            specs: (function () {
                var apiSpecs = Array.isArray(item.specs)
                    ? item.specs.filter(function (s) { return s && s.label && s.value; })
                    : [];
                var hasSubDup = apiSpecs.some(function (s) {
                    var lbl = String(s.label || '').trim().toLowerCase();
                    var val = String(s.value || '').trim().toLowerCase();
                    return lbl === 'jenis' || lbl === 'ras' || val === String(subLabel || '').trim().toLowerCase();
                });
                var baseSpecs = [{ label: 'Kategori', value: categoryLabel }];
                if (!hasSubDup && subLabel && subLabel.toLowerCase() !== categoryLabel.toLowerCase()) {
                    baseSpecs.push({ label: 'Subkategori', value: subLabel });
                }
                var isTanaman = String(categoryLabel || '').toLowerCase() === 'tanaman';
                return baseSpecs.concat(apiSpecs, [
                    {
                        label: isTanaman ? 'Harga' : 'Negosiasi',
                        value: item.is_negotiable ? (isTanaman ? 'Nego' : 'Bisa Nego') : 'Harga Pas'
                    }
                ]);
            })()
        };
    }

    function fetchListings() {
        if (window.TS_API && typeof window.TS_API.getListings === 'function') {
            return window.TS_API.getListings();
        }
        return fetch(API_ORIGIN + '/v1/listings?page_size=100').then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
        });
    }

    function fetchListingById(id) {
        var qs = '';
        try {
            var sp = new URLSearchParams(window.location.search);
            if (sp.get('preview') === '1') qs = '?preview=1';
        } catch (e) { }
        var path = '/listings/' + encodeURIComponent(id) + qs;
        var baseUrl = (window.location.pathname.indexOf('/apps/storefront/') !== -1) ? (API_ORIGIN + '/v1') : '/v1';
        var sess = null;
        try {
            sess = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
        } catch (e) { }

        function doFetch(tok) {
            var headers = {};
            if (tok) headers.Authorization = 'Bearer ' + tok;
            return fetch(baseUrl + path, { headers: headers });
        }

        return doFetch(sess && sess.access_token ? sess.access_token : '').then(function (r) {
            if (r.status === 404 && sess && sess.refresh_token && !qs) {
                return fetch(baseUrl + '/auth/refresh', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refresh_token: sess.refresh_token })
                })
                    .then(function (rr) { return rr.ok ? rr.json() : null; })
                    .then(function (refreshed) {
                        if (!refreshed || !refreshed.access_token) return r;
                        sess = Object.assign({}, sess, {
                            access_token: refreshed.access_token,
                            refresh_token: refreshed.refresh_token || sess.refresh_token,
                            user: refreshed.user || sess.user
                        });
                        try { localStorage.setItem('tamansatwa:authSession', JSON.stringify(sess)); } catch (e) { }
                        return doFetch(refreshed.access_token);
                    });
            }
            return r;
        }).then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
        });
    }

    function buildSlideHtml(item, showCategoryBadge) {
        var img = resolveImageUrl(item.image_url);
        var cat = formatCategory(item.category);
        var href = '/iklan/' + encodeURIComponent(item.slug || item.id);
        var badge = showCategoryBadge ? '<span class="card-category-badge">' + escapeHtml(cat) + '</span>' : '';

        return [
            '<div class="swiper-slide">',
            '  <div class="item-card-gradual bg-transparent">',
            '    <a href="' + href + '" class="body-card">',
            '      <div class="cover-iklan">',
            '        ' + badge,
            '        <picture>',
            '          <img class="lazy img-cover" data-src="' + escapeHtml(img) + '" src="' + escapeHtml(img) + '" alt="' + escapeHtml(item.title) + '">',
            '        </picture>',
            '      </div>',
            '      <div class="title-card-iklan">',
            '        <div class="side-one">',
            '          <h2>' + escapeHtml(item.title) + '</h2>',
            '          <div class="card-price">',
            '            <p class="card-location"><i class="ri-map-pin-line" aria-hidden="true"></i>' + escapeHtml(item.location || 'Indonesia') + '</p>',
            '          </div>',
            '        </div>',
            '      </div>',
            '    </a>',
            '    <div class="footer-card">',
            '      <div class="starting-bad"><h4>' + escapeHtml(formatPrice(item.price)) + '</h4></div>',
            '      <div class="btn-like-click">',
            '        <div class="btnLike">',
            '          <input type="checkbox">',
            '          <span class="count-likes">' + Number(item.likes_count || 0) + '</span>',
            '          <i class="ri-heart-3-line"></i>',
            '        </div>',
            '      </div>',
            '    </div>',
            '  </div>',
            '</div>'
        ].join('');
    }

    function renderSlider(selector, items, showCategoryBadge) {
        var sliderEl = document.querySelector(selector);
        if (!sliderEl || !items || !items.length) {
            return;
        }
        var wrapper = sliderEl.querySelector('.swiper-wrapper');
        if (!wrapper) {
            return;
        }

        wrapper.innerHTML = items.map(function (item) {
            return buildSlideHtml(item, showCategoryBadge);
        }).join('');

        if (sliderEl.swiper && typeof sliderEl.swiper.update === 'function') {
            sliderEl.swiper.update();
        }
        if (window.TamansatwaSwiper && typeof window.TamansatwaSwiper.patchAll === 'function') {
            window.TamansatwaSwiper.patchAll();
        }
        if (window.TSLazyLoad && typeof window.TSLazyLoad.update === 'function') {
            window.TSLazyLoad.update();
        }
        if (window.TS_API && typeof window.TS_API.syncFavoriteButtons === 'function') {
            window.TS_API.syncFavoriteButtons();
        }
    }

    function initHomeFeed() {
        var hasMainSlider = document.querySelector('.iklan-terbaru-slider');
        if (!hasMainSlider) {
            return;
        }

        fetchListings().then(function (data) {
            var items = Array.isArray(data && data.items) ? data.items : [];
            var activeItems = items.filter(function (item) {
                return !item.status || item.status === 'active';
            });
            if (!activeItems.length) {
                return;
            }

            renderSlider('.iklan-terbaru-slider', activeItems, true);

            var kucingItems = activeItems.filter(function (item) {
                return String(item.category || '').toLowerCase() === 'kucing';
            });
            if (kucingItems.length) {
                renderSlider('.adopt-kucing-slider', kucingItems, false);
            }
        }).catch(function () {
            // Keep static fallback slides when API is offline
        });
    }

    window.TSListingsFeed = {
        resolveImageUrl: resolveImageUrl,
        formatCategory: formatCategory,
        formatPrice: formatPrice,
        mapApiListingToDetail: mapApiListingToDetail,
        fetchListings: fetchListings,
        fetchListingById: fetchListingById
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHomeFeed);
    } else {
        initHomeFeed();
    }
})(window, document);
