(function () {
    'use strict';

    var CATEGORY_LABELS = {
        satwa: 'Satwa',
        tanaman: 'Tanaman',
        perawatan: 'Perawatan',
        adopsi: 'Adopsi',
        aquascape: 'Aquascape'
    };

    function escapeHtml(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatDateIndo(iso) {
        if (!iso) return '-';
        var d = new Date(iso);
        if (isNaN(d.getTime())) return String(iso);
        return d.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    function formatTimeIndo(iso) {
        if (!iso) return '';
        var d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        var hh = String(d.getHours()).padStart(2, '0');
        var mm = String(d.getMinutes()).padStart(2, '0');
        return hh + ':' + mm + ' WIB';
    }

    function getApiBase() {
        var isDirectLive = window.location.port !== '5500' && window.location.pathname.indexOf('/apps/storefront/') !== -1;
        var host = (window.location && window.location.hostname) ? window.location.hostname : '127.0.0.1';
        return isDirectLive ? 'http://' + host + ':3001' : '';
    }

    function resolveCover(url) {
        var raw = String(url || '').trim();
        if (!raw) return 'images/articles/article-1.jpg';
        if (raw.indexOf('http://') === 0 || raw.indexOf('https://') === 0 || raw.indexOf('data:') === 0) return raw;
        if (raw.indexOf('/v1/') === 0) return getApiBase() + raw;
        return raw;
    }

    function fetchArticles(params) {
        var qs = new URLSearchParams(params || { page_size: '20' }).toString();
        return fetch(getApiBase() + '/v1/articles?' + qs)
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (data) { return (data && Array.isArray(data.items)) ? data.items : []; })
            .catch(function () { return []; });
    }

    function fetchArticleBySlug(slugOrId) {
        return fetch(getApiBase() + '/v1/articles/' + encodeURIComponent(slugOrId))
            .then(function (r) { return r.ok ? r.json() : null; })
            .catch(function () { return null; });
    }

    function buildArticleCardHtml(item, opts) {
        opts = opts || {};
        var href = '/artikel/' + encodeURIComponent(item.slug || item.id);
        var catLabel = CATEGORY_LABELS[item.category] || item.category || 'Artikel';
        var cover = resolveCover(item.cover_url);
        var showExcerpt = Boolean(opts.showExcerpt);
        var hideAuthor = Boolean(opts.hideAuthor);
        var hideCategory = Boolean(opts.hideCategory);

        return (
            '<a href="' + href + '" class="ts-article-card">' +
                '<div class="ts-article-cover">' +
                    (hideCategory ? '' : '<span class="ts-article-cat">' + escapeHtml(catLabel) + '</span>') +
                    '<img src="' + escapeHtml(cover) + '" alt="' + escapeHtml(item.title) + '" loading="lazy">' +
                '</div>' +
                '<div class="ts-article-body">' +
                    '<h3 class="ts-article-title">' + escapeHtml(item.title) + '</h3>' +
                    (showExcerpt ? '<p class="ts-article-excerpt">' + escapeHtml(item.excerpt) + '</p>' : '') +
                    '<div class="ts-article-meta">' +
                        (hideAuthor ? '' : '<span><i class="ri-user-3-line" aria-hidden="true"></i>' + escapeHtml(item.author || 'Redaksi TamanSatwa') + '</span>') +
                        '<span><i class="ri-calendar-line" aria-hidden="true"></i>' + escapeHtml(formatDateIndo(item.published_at)) + '</span>' +
                    '</div>' +
                '</div>' +
            '</a>'
        );
    }

    // 1. Home page slider (#tsArticlesHomeWrapper)
    function initHomeArticles() {
        var wrapper = document.getElementById('tsArticlesHomeWrapper');
        var swiperEl = document.getElementById('tsArticlesHomeSwiper');
        if (!wrapper || !swiperEl) return;

        fetchArticles({ page_size: '10' }).then(function (items) {
            if (!items.length) return;
            wrapper.innerHTML = items.map(function (item) {
                return '<div class="swiper-slide">' + buildArticleCardHtml(item, { showExcerpt: false, hideCategory: true, hideAuthor: true }) + '</div>';
            }).join('');

            if (typeof Swiper !== 'undefined') {
                var homeSwiper = new Swiper(swiperEl, Object.assign({
                    slidesPerView: 'auto',
                    spaceBetween: 12,
                    freeMode: false,
                    grabCursor: true
                }, window.TamansatwaSwiper ? window.TamansatwaSwiper.getTapFixDefaults() : {}));
                if (window.TamansatwaSwiper) {
                    window.TamansatwaSwiper.bindDirectLinkNavigation(swiperEl, homeSwiper, {
                        linkSelector: 'a.ts-article-card'
                    });
                }
            }
        });
    }

    // 2. Listing page (artikel.html — event.html layout)
    function initArticleListPage() {
        var gridEl = document.getElementById('tsArticlesListGrid');
        var pillsWrap = document.getElementById('tsArticleCatPills');
        var searchEl = document.getElementById('artSearch');
        var sortEl = document.getElementById('artSort');
        if (!gridEl) return;

        var allItems = [];
        var activeCat = 'all';
        var searchQuery = '';
        var activeSort = 'newest';

        (function initSubcategorySticky() {
            var section = document.querySelector('.ev-subcategory-section');
            if (!section || section.dataset.stickyInit === '1') return;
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
        })();

        if (typeof Swiper !== 'undefined') {
            var subMenuEl = document.getElementById('art-subcategory-menu');
            if (subMenuEl) {
                new Swiper(subMenuEl, {
                    slidesPerView: 'auto',
                    spaceBetween: 8,
                    slidesOffsetBefore: 16,
                    slidesOffsetAfter: 16,
                    freeMode: true
                });
            }
            var bannerEl = document.getElementById('artBannerSwiper');
            if (bannerEl) {
                var bannerSwiper = new Swiper(bannerEl, Object.assign({
                    slidesPerView: 1,
                    spaceBetween: 0,
                    loop: true,
                    speed: 500,
                    autoplay: { delay: 4000, disableOnInteraction: false },
                    pagination: { el: '#artBannerSwiper .ev-banner-pagination', clickable: true }
                }, window.TamansatwaSwiper ? window.TamansatwaSwiper.getTapFixDefaults() : {}));
                if (window.TamansatwaSwiper) {
                    window.TamansatwaSwiper.bindDirectLinkNavigation(bannerEl, bannerSwiper, {
                        linkSelector: 'a.item-card-iklan'
                    });
                }
            }
        }

        function renderGrid() {
            var filtered = allItems.filter(function (a) {
                if (activeCat !== 'all' && a.category !== activeCat) return false;
                if (searchQuery) {
                    var hay = (a.title + ' ' + a.excerpt + ' ' + a.author + ' ' + a.category).toLowerCase();
                    if (hay.indexOf(searchQuery) === -1) return false;
                }
                return true;
            });

            filtered.sort(function (a, b) {
                if (activeSort === 'popular') return (b.views_count || 0) - (a.views_count || 0);
                if (activeSort === 'title-asc') return String(a.title || '').localeCompare(String(b.title || ''), 'id');
                return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
            });

            if (!filtered.length) {
                gridEl.innerHTML = '<p class="ev-listing-empty">Tidak ada artikel yang cocok dengan filter ini.</p>';
                return;
            }
            gridEl.innerHTML = filtered.map(function (item) {
                return buildArticleCardHtml(item, { showExcerpt: false, hideAuthor: true, hideCategory: true });
            }).join('');
        }

        if (pillsWrap) {
            pillsWrap.addEventListener('click', function (e) {
                var btn = e.target.closest('[data-art-cat]');
                if (!btn) return;
                activeCat = btn.getAttribute('data-art-cat') || 'all';
                pillsWrap.querySelectorAll('.ev-sub-pill').forEach(function (el) {
                    var active = el === btn;
                    el.classList.toggle('is-active', active);
                    el.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
                renderGrid();
            });
        }

        if (searchEl) {
            searchEl.addEventListener('input', function () {
                searchQuery = searchEl.value.trim().toLowerCase();
                renderGrid();
            });
        }

        if (sortEl) {
            sortEl.addEventListener('change', function () {
                activeSort = sortEl.value || 'newest';
                renderGrid();
            });
        }

        fetchArticles({ page_size: '50' }).then(function (items) {
            allItems = items;
            renderGrid();
            if (window.TSLazyLoad) window.TSLazyLoad.update();
        });
    }

    // 3. Detail page (artikel-detail.html)
    function initArticleDetailPage() {
        var contentEl = document.getElementById('artDetailContent');
        if (!contentEl) return;

        var params = new URLSearchParams(window.location.search);
        var pathSlug = (window.location.pathname.match(/^\/artikel\/([^/?#]+)/i) || [])[1];
        var slugOrId = params.get('slug') || params.get('id') || (pathSlug ? decodeURIComponent(pathSlug) : '') || 'art-01';

        Promise.all([
            fetchArticleBySlug(slugOrId),
            fetchArticles({ page_size: '10' })
        ]).then(function (results) {
            var article = results[0];
            var allArticles = results[1] || [];

            if (!article && allArticles.length) {
                article = allArticles[0];
            }
            if (!article) {
                contentEl.innerHTML =
                    '<div class="id-body"><section class="id-card">' +
                    '<h3 class="id-card-title">Artikel Tidak Ditemukan</h3>' +
                    '<p class="id-description">Maaf, artikel yang Anda cari belum tersedia atau telah dihapus.</p>' +
                    '</section></div>';
                return;
            }

            document.title = article.title + ' | TAMANSATWA';
            if (window.TS_SEO && typeof window.TS_SEO.injectJsonLd === 'function') {
                window.TS_SEO.injectJsonLd('article-detail', {
                    '@context': 'https://schema.org',
                    '@type': 'Article',
                    headline: article.title,
                    description: article.excerpt,
                    image: resolveCover(article.cover_url),
                    author: { '@type': 'Person', name: article.author || 'Redaksi TamanSatwa' },
                    datePublished: article.published_at,
                    dateModified: article.updated_at || article.published_at,
                    publisher: { '@type': 'Organization', name: 'TamanSatwa' }
                });
            }

            var catLabel = CATEGORY_LABELS[article.category] || article.category || 'Artikel';
            var formatInlineMd = function (txt) {
                return escapeHtml(txt)
                    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\*(.+?)\*/g, '<em>$1</em>');
            };
            var rawBlocks = String(article.content || '')
                .split(/\n\s*\n/)
                .map(function (p) { return p.trim(); })
                .filter(Boolean);
            var bodyHtml = rawBlocks.map(function (block) {
                var lines = block.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
                var htmlParts = [];
                var listItems = [];
                var flushList = function () {
                    if (!listItems.length) return;
                    htmlParts.push('<ul class="art-inline-list">' + listItems.join('') + '</ul>');
                    listItems = [];
                };
                lines.forEach(function (line) {
                    var imgM = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
                    if (imgM) {
                        flushList();
                        var altText = imgM[1] || article.title || 'Ilustrasi artikel';
                        var imgSrc = resolveCover(imgM[2] || '');
                        htmlParts.push(
                            '<figure class="art-inline-figure">' +
                                '<img src="' + escapeHtml(imgSrc) + '" alt="' + escapeHtml(altText) + '" loading="lazy">' +
                                (imgM[1] ? '<figcaption>' + escapeHtml(imgM[1]) + '</figcaption>' : '') +
                            '</figure>'
                        );
                        return;
                    }
                    if (/^[-*]\s+/.test(line)) {
                        listItems.push('<li>' + formatInlineMd(line.replace(/^[-*]\s+/, '')) + '</li>');
                        return;
                    }
                    flushList();
                    if (line.indexOf('> ') === 0) {
                        htmlParts.push('<blockquote class="art-inline-quote">' + formatInlineMd(line.slice(2)) + '</blockquote>');
                    } else {
                        htmlParts.push('<p>' + formatInlineMd(line) + '</p>');
                    }
                });
                flushList();
                return htmlParts.join('');
            }).join('');

            var others = allArticles.filter(function (a) { return a.id !== article.id; }).slice(0, 6);
            var othersHtml = others.map(function (item) {
                return '<div class="swiper-slide">' + buildArticleCardHtml(item, { showExcerpt: false, hideCategory: true, hideAuthor: true }) + '</div>';
            }).join('');

            var pubTime = formatTimeIndo(article.published_at);

            contentEl.innerHTML =
                '<div class="art-detail-hero">' +
                    '<img src="' + escapeHtml(resolveCover(article.cover_url)) + '" alt="' + escapeHtml(article.title) + '">' +
                '</div>' +
                '<div class="id-body">' +
                    '<section class="id-card art-detail-head-card">' +
                        '<h1 class="art-detail-title">' + escapeHtml(article.title) + '</h1>' +
                        '<div class="art-detail-meta">' +
                            '<span class="art-detail-meta-item"><i class="ri-calendar-event-line" aria-hidden="true"></i><strong>' + escapeHtml(formatDateIndo(article.published_at)) + '</strong></span>' +
                            (pubTime ? '<span class="art-detail-meta-item art-detail-meta-time"><i class="ri-time-line" aria-hidden="true"></i><strong>' + escapeHtml(pubTime) + '</strong></span>' : '') +
                        '</div>' +
                    '</section>' +
                    '<section class="id-card">' +
                        '<p class="art-detail-excerpt">' + escapeHtml(article.excerpt) + '</p>' +
                        '<div class="art-detail-content">' + bodyHtml + '</div>' +
                    '</section>' +
                '</div>' +
                (others.length
                    ? '<section class="unSwiper-cards art-other-section">' +
                          '<div class="un-title-default">' +
                              '<div class="text"><h2>Artikel Lainnya</h2></div>' +
                              '<div class="un-block-right">' +
                                  '<a href="artikel.html" class="icon-back" aria-label="Lihat semua artikel">' +
                                      '<i class="ri-arrow-right-line"></i>' +
                                  '</a>' +
                              '</div>' +
                          '</div>' +
                          '<div class="swiper ts-articles-slider" id="artOtherSwiper">' +
                              '<div class="swiper-wrapper">' + othersHtml + '</div>' +
                          '</div>' +
                      '</section>'
                    : '');

            var otherSwiperEl = document.getElementById('artOtherSwiper');
            if (otherSwiperEl && typeof Swiper !== 'undefined') {
                var otherSwiper = new Swiper(otherSwiperEl, Object.assign({
                    slidesPerView: 'auto',
                    spaceBetween: 12,
                    freeMode: false,
                    grabCursor: true
                }, window.TamansatwaSwiper ? window.TamansatwaSwiper.getTapFixDefaults() : {}));
                if (window.TamansatwaSwiper) {
                    window.TamansatwaSwiper.bindDirectLinkNavigation(otherSwiperEl, otherSwiper, {
                        linkSelector: 'a.ts-article-card'
                    });
                }
            }

            var shareBtn = document.getElementById('artShareBtn');
            if (shareBtn) {
                shareBtn.addEventListener('click', function () {
                    var shareData = { title: article.title, text: article.excerpt, url: window.location.href };
                    if (navigator.share) {
                        navigator.share(shareData).catch(function () {});
                    } else if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(window.location.href).then(function () {
                            if (window.TSToast) window.TSToast.success('Link disalin', 'Link artikel berhasil disalin.');
                        }).catch(function () {});
                    }
                });
            }
        });
    }

    initHomeArticles();
    initArticleListPage();
    initArticleDetailPage();
})();
