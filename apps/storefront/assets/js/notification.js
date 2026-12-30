(function () {
    'use strict';

    var SWIPE_WIDTH = 128;
    var NOTIF_DETAIL_MODAL_ID = 'tsNotifDetailModal';
    var NOTIF_DATA_KEYS = ['type', 'status', 'title', 'desc', 'image', 'url', 'cta'];
    var CATEGORY_LABELS = {
        system: 'Sistem',
        admin: 'Admin',
        promotion: 'Promosi'
    };
    var DEFAULT_NOTIF_IMAGES = {
        promotion: 'images/banner-kategori-3.jpg'
    };
    var DEFAULT_NOTIF_ICONS = {
        system: 'ri-shield-check-line',
        admin: 'ri-user-star-line',
        promotion: 'ri-megaphone-line'
    };

    var notifDetailModalInstance = null;

    function ensureNotifDetailModal() {
        var existing = document.getElementById(NOTIF_DETAIL_MODAL_ID);
        if (existing && document.getElementById('tsNotifDetailIcon')) {
            return;
        }

        if (existing) {
            if (notifDetailModalInstance) {
                notifDetailModalInstance.dispose();
                notifDetailModalInstance = null;
            }
            existing.remove();
        }

        document.body.insertAdjacentHTML('beforeend',
            '<div class="modal fade ts-filter-modal transition-bottom screenFull ts-promo-banner-modal ts-notif-detail-modal" id="' + NOTIF_DETAIL_MODAL_ID + '" tabindex="-1" aria-labelledby="tsNotifDetailTitle" aria-hidden="true">' +
                '<div class="modal-dialog modal-dialog-scrollable ts-filter-sheet-dialog">' +
                    '<div class="modal-content ts-filter-sheet">' +
                        '<div class="ts-filter-sheet-handle" aria-hidden="true"></div>' +
                        '<div class="modal-header ts-filter-sheet-header ts-promo-banner-header">' +
                            '<span class="ts-promo-banner-badge" id="tsNotifDetailBadge">Notifikasi</span>' +
                            '<button type="button" class="ts-filter-close" data-bs-dismiss="modal" aria-label="Tutup">' +
                                '<i class="ri-close-line" aria-hidden="true"></i>' +
                            '</button>' +
                        '</div>' +
                        '<div class="modal-body ts-filter-sheet-body ts-promo-banner-body">' +
                            '<div class="ts-promo-banner-image-wrap is-image-mode" id="tsNotifDetailImageWrap">' +
                                '<img id="tsNotifDetailImage" src="" alt="" hidden>' +
                                '<span class="ts-notif-detail-icon" id="tsNotifDetailIcon" aria-hidden="true" hidden>' +
                                    '<i id="tsNotifDetailIconGlyph"></i>' +
                                '</span>' +
                            '</div>' +
                            '<p class="ts-notif-detail-time" id="tsNotifDetailTime"></p>' +
                            '<h2 id="tsNotifDetailTitle" class="ts-promo-banner-title"></h2>' +
                            '<p id="tsNotifDetailDesc" class="ts-promo-banner-desc"></p>' +
                        '</div>' +
                        '<div class="modal-footer ts-filter-sheet-footer" id="tsNotifDetailFooter">' +
                            '<a id="tsNotifDetailCta" href="#" class="ts-filter-apply is-active ts-promo-banner-cta">' +
                                '<span id="tsNotifDetailCtaText">Mengerti</span>' +
                                '<i class="ri-arrow-right-line" aria-hidden="true"></i>' +
                            '</a>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>'
        );

        var ctaEl = document.getElementById('tsNotifDetailCta');
        if (ctaEl) {
            ctaEl.addEventListener('click', function (event) {
                if (ctaEl.getAttribute('data-notif-dismiss-only') === 'true') {
                    event.preventDefault();
                    closeNotifDetailModal();
                }
            });
        }
    }

    function closeNotifDetailModal() {
        var modalEl = document.getElementById(NOTIF_DETAIL_MODAL_ID);
        if (!modalEl) {
            return;
        }

        if (notifDetailModalInstance) {
            notifDetailModalInstance.hide();
            return;
        }

        modalEl.classList.remove('show');
        modalEl.style.display = 'none';
        modalEl.setAttribute('aria-hidden', 'true');
    }

    function isExternalUrl(url) {
        return /^https?:\/\//i.test(url);
    }

    function getNotifAttr(item, key) {
        return item.getAttribute('data-notif-' + key) || '';
    }

    function getImageFromLink(link) {
        if (!link) {
            return '';
        }

        var img = link.querySelector('.notif-thumb img');
        if (!img) {
            return '';
        }

        return img.getAttribute('src') || img.getAttribute('data-src') || '';
    }

    function getIconFromLink(link) {
        if (!link) {
            return '';
        }

        var icon = link.querySelector('.notif-icon i');
        if (!icon) {
            return '';
        }

        var classes = icon.classList;
        for (var i = 0; i < classes.length; i += 1) {
            if (classes[i].indexOf('ri-') === 0) {
                return classes[i];
            }
        }

        return '';
    }

    function getNotifLink(item) {
        return item.querySelector('.notif-list-item');
    }

    function getNotifTitle(item) {
        return item.getAttribute('data-notif-title') || 'Notifikasi';
    }

    function getNotifType(item) {
        return item.getAttribute('data-notif-type') || 'system';
    }

    function openNotifDetail(wrapper) {
        ensureNotifDetailModal();

        var link = getNotifLink(wrapper);
        var type = getNotifType(wrapper);
        var title = getNotifTitle(wrapper);
        var desc = getNotifAttr(wrapper, 'desc') || (link && link.querySelector('.notif-preview') ? link.querySelector('.notif-preview').textContent : '');
        var isPromotion = type === 'promotion';
        var image = isPromotion
            ? (getNotifAttr(wrapper, 'image') || getImageFromLink(link) || DEFAULT_NOTIF_IMAGES.promotion)
            : '';
        var iconClass = isPromotion
            ? ''
            : (getIconFromLink(link) || DEFAULT_NOTIF_ICONS[type] || DEFAULT_NOTIF_ICONS.system);
        var url = getNotifAttr(wrapper, 'url');
        var cta = getNotifAttr(wrapper, 'cta') || 'Mengerti';
        var timeEl = link ? link.querySelector('.notif-time') : null;
        var time = timeEl ? timeEl.textContent.trim() : '';

        var modalEl = document.getElementById(NOTIF_DETAIL_MODAL_ID);
        var badgeEl = document.getElementById('tsNotifDetailBadge');
        var imageWrapEl = document.getElementById('tsNotifDetailImageWrap');
        var imageEl = document.getElementById('tsNotifDetailImage');
        var iconWrapEl = document.getElementById('tsNotifDetailIcon');
        var iconGlyphEl = document.getElementById('tsNotifDetailIconGlyph');
        var timeTextEl = document.getElementById('tsNotifDetailTime');
        var titleEl = document.getElementById('tsNotifDetailTitle');
        var descEl = document.getElementById('tsNotifDetailDesc');
        var ctaEl = document.getElementById('tsNotifDetailCta');
        var ctaTextEl = document.getElementById('tsNotifDetailCtaText');
        var ctaIcon = ctaEl ? ctaEl.querySelector('i') : null;

        modalEl.setAttribute('data-notif-type', type);

        if (badgeEl) {
            badgeEl.textContent = CATEGORY_LABELS[type] || 'Notifikasi';
        }
        if (imageWrapEl) {
            imageWrapEl.classList.toggle('is-image-mode', isPromotion);
            imageWrapEl.classList.toggle('is-icon-mode', !isPromotion);
            imageWrapEl.hidden = false;
        }
        if (imageEl) {
            if (isPromotion && image) {
                imageEl.hidden = false;
                imageEl.src = image;
                imageEl.alt = title;
            } else {
                imageEl.hidden = true;
                imageEl.removeAttribute('src');
                imageEl.alt = '';
            }
        }
        if (iconWrapEl && iconGlyphEl) {
            if (!isPromotion) {
                iconGlyphEl.className = iconClass;
                iconWrapEl.className = 'ts-notif-detail-icon ts-notif-detail-icon--' + type;
                iconWrapEl.hidden = false;
            } else {
                iconWrapEl.hidden = true;
                iconGlyphEl.className = '';
            }
        }
        if (timeTextEl) {
            timeTextEl.textContent = time;
            timeTextEl.hidden = !time;
        }
        if (titleEl) {
            titleEl.textContent = title;
        }
        if (descEl) {
            descEl.textContent = desc;
        }
        if (ctaEl && ctaTextEl) {
            ctaTextEl.textContent = cta;

            if (url) {
                ctaEl.href = url;
                ctaEl.removeAttribute('data-notif-dismiss-only');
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
            } else {
                ctaEl.href = '#';
                ctaEl.setAttribute('data-notif-dismiss-only', 'true');
                ctaEl.removeAttribute('target');
                ctaEl.removeAttribute('rel');
                if (ctaIcon) {
                    ctaIcon.className = 'ri-check-line';
                }
            }
        }

        if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
            if (!notifDetailModalInstance) {
                notifDetailModalInstance = new bootstrap.Modal(modalEl, {
                    backdrop: true,
                    keyboard: true
                });
            }
            notifDetailModalInstance.show();
        } else {
            modalEl.classList.add('show');
            modalEl.style.display = 'block';
            modalEl.removeAttribute('aria-hidden');
        }
    }

    function transferNotifData(link, wrapper) {
        NOTIF_DATA_KEYS.forEach(function (key) {
            var attr = 'data-notif-' + key;
            var value = link.getAttribute(attr);
            if (value !== null) {
                wrapper.setAttribute(attr, value);
                link.removeAttribute(attr);
            }
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        var swipeItems = [];
        var activeSwipeItem = null;
        var currentActionItem = null;
        var tabButtons = document.querySelectorAll('[data-notif-tab]');
        var emptyState = document.getElementById('notifEmpty');
        var searchInput = document.getElementById('notifSearch') || document.getElementById('chatSearch');
        var actionSheet = document.getElementById('notifActionSheet');
        var actionSheetCategory = document.getElementById('notifActionSheetCategory');
        var actionSheetTitle = document.getElementById('notifActionSheetTitle');
        var activeFilter = 'all';
        var searchQuery = '';
        var NOTIF_STATE_KEY = 'tamansatwa:notifState';

        function loadNotifState() {
            try {
                var parsed = JSON.parse(localStorage.getItem(NOTIF_STATE_KEY) || '{}');
                return {
                    read: Array.isArray(parsed.read) ? parsed.read : [],
                    deleted: Array.isArray(parsed.deleted) ? parsed.deleted : []
                };
            } catch (e) {
                return { read: [], deleted: [] };
            }
        }

        function saveNotifState(stateObj) {
            try {
                localStorage.setItem(NOTIF_STATE_KEY, JSON.stringify(stateObj));
            } catch (e) { }
        }

        function markNotifTitleRead(title) {
            if (!title) return;
            var st = loadNotifState();
            if (st.read.indexOf(title) === -1) {
                st.read.push(title);
                saveNotifState(st);
            }
        }

        function markNotifTitleDeleted(title) {
            if (!title) return;
            var st = loadNotifState();
            if (st.deleted.indexOf(title) === -1) {
                st.deleted.push(title);
                saveNotifState(st);
            }
        }

        function wrapNotifItems() {
            var notifState = loadNotifState();
            document.querySelectorAll('.un-section-seller .notif-list-item').forEach(function (link) {
                if (link.closest('.notif-swipe-item')) {
                    return;
                }

                var type = link.getAttribute('data-notif-type') || 'system';
                var status = link.getAttribute('data-notif-status') || 'read';
                var title = link.getAttribute('data-notif-title') || 'Notifikasi';

                if (notifState.deleted.indexOf(title) !== -1) {
                    link.remove();
                    return;
                }

                if (notifState.read.indexOf(title) !== -1) {
                    status = 'read';
                    link.setAttribute('data-notif-status', 'read');
                    link.classList.add('is-read');
                }

                link.classList.remove('margin-15');

                var wrapper = document.createElement('div');
                wrapper.className = 'notif-swipe-item';
                transferNotifData(link, wrapper);

                if (!wrapper.getAttribute('data-notif-title')) {
                    wrapper.setAttribute('data-notif-title', title);
                }
                if (!wrapper.getAttribute('data-notif-type')) {
                    wrapper.setAttribute('data-notif-type', type);
                }
                if (!wrapper.getAttribute('data-notif-status')) {
                    wrapper.setAttribute('data-notif-status', status);
                }

                var actions = document.createElement('div');
                actions.className = 'notif-swipe-actions';
                actions.innerHTML =
                    '<button type="button" class="notif-swipe-action notif-swipe-action--delete" aria-label="Hapus notifikasi">' +
                        '<i class="ri-delete-bin-line"></i>' +
                    '</button>' +
                    '<button type="button" class="notif-swipe-action notif-swipe-action--more" aria-label="Opsi lainnya">' +
                        '<i class="ri-more-2-line"></i>' +
                    '</button>';

                var content = document.createElement('div');
                content.className = 'notif-swipe-content';

                link.parentNode.insertBefore(wrapper, link);
                content.appendChild(link);
                wrapper.appendChild(actions);
                wrapper.appendChild(content);

                swipeItems.push(wrapper);
                initSwipeGesture(wrapper, content);
                bindSwipeActions(wrapper, actions);
                bindNotifOpen(link, wrapper);
            });
        }

        function bindNotifOpen(link, wrapper) {
            link.addEventListener('click', function (event) {
                if (wrapper.classList.contains('is-open')) {
                    event.preventDefault();
                    closeSwipeItem(wrapper);
                    return;
                }

                event.preventDefault();
                markNotifAsRead(wrapper);
                openNotifDetail(wrapper);
            });
        }

        function markNotifAsRead(item) {
            item.setAttribute('data-notif-status', 'read');
            var link = getNotifLink(item);
            if (link) {
                link.classList.add('is-read');
            }
            markNotifTitleRead(getNotifTitle(item));
            applyFilter();
        }

        function removeNotifItem(item) {
            markNotifTitleDeleted(getNotifTitle(item));
            closeSwipeItem(item, false);
            item.style.transition = 'opacity 0.2s ease, transform 0.2s ease, max-height 0.25s ease, margin 0.25s ease';
            item.style.opacity = '0';
            item.style.transform = 'translateX(-12px)';
            item.style.maxHeight = item.offsetHeight + 'px';
            item.style.overflow = 'hidden';

            window.setTimeout(function () {
                item.style.maxHeight = '0';
                item.style.marginBottom = '0';
            }, 20);

            window.setTimeout(function () {
                var index = swipeItems.indexOf(item);
                if (index > -1) {
                    swipeItems.splice(index, 1);
                }
                item.remove();
                applyFilter();
            }, 260);
        }

        function closeSwipeItem(item, animate) {
            if (!item) {
                return;
            }

            var content = item.querySelector('.notif-swipe-content');
            item.classList.remove('is-open', 'is-swiping');
            if (content) {
                content.style.transition = animate === false ? 'none' : '';
                content.style.transform = '';
            }
            if (activeSwipeItem === item) {
                activeSwipeItem = null;
            }
        }

        function closeAllSwipeItems(except) {
            swipeItems.forEach(function (item) {
                if (item !== except) {
                    closeSwipeItem(item);
                }
            });
        }

        function openSwipeItem(item) {
            closeAllSwipeItems(item);
            var content = item.querySelector('.notif-swipe-content');
            item.classList.add('is-open');
            if (content) {
                content.style.transform = 'translateX(-' + SWIPE_WIDTH + 'px)';
            }
            activeSwipeItem = item;
        }

        function initSwipeGesture(wrapper, content) {
            var startX = 0;
            var startY = 0;
            var currentX = 0;
            var lastOffsetX = 0;
            var dragging = false;
            var isHorizontal = false;
            var moved = false;

            content.addEventListener('touchstart', function (event) {
                if (event.touches.length !== 1) {
                    return;
                }
                startX = event.touches[0].clientX;
                startY = event.touches[0].clientY;
                currentX = wrapper.classList.contains('is-open') ? -SWIPE_WIDTH : 0;
                lastOffsetX = currentX;
                dragging = true;
                isHorizontal = false;
                moved = false;
                content.style.transition = 'none';
            }, { passive: true });

            content.addEventListener('touchmove', function (event) {
                if (!dragging || event.touches.length !== 1) {
                    return;
                }

                var deltaX = event.touches[0].clientX - startX;
                var deltaY = event.touches[0].clientY - startY;

                if (!isHorizontal) {
                    if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) {
                        return;
                    }
                    isHorizontal = Math.abs(deltaX) > Math.abs(deltaY);
                }

                if (!isHorizontal) {
                    return;
                }

                event.preventDefault();
                moved = true;
                wrapper.classList.add('is-swiping');
                lastOffsetX = currentX + deltaX;
                if (lastOffsetX > 0) {
                    lastOffsetX = 0;
                }
                if (lastOffsetX < -SWIPE_WIDTH) {
                    lastOffsetX = -SWIPE_WIDTH;
                }
                content.style.transform = 'translateX(' + lastOffsetX + 'px)';
            }, { passive: false });

            content.addEventListener('touchend', function () {
                if (!dragging) {
                    return;
                }

                dragging = false;
                content.style.transition = '';
                wrapper.classList.remove('is-swiping');

                if (lastOffsetX <= -SWIPE_WIDTH / 2) {
                    openSwipeItem(wrapper);
                } else {
                    closeSwipeItem(wrapper);
                }
            });

            content.addEventListener('click', function (event) {
                if (moved) {
                    event.preventDefault();
                    moved = false;
                }
            }, true);
        }

        function bindSwipeActions(wrapper, actions) {
            var deleteBtn = actions.querySelector('.notif-swipe-action--delete');
            var moreBtn = actions.querySelector('.notif-swipe-action--more');

            deleteBtn.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                removeNotifItem(wrapper);
            });

            moreBtn.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                openActionSheet(wrapper);
            });
        }

        function openActionSheet(item) {
            currentActionItem = item;
            var type = getNotifType(item);

            if (actionSheetCategory) {
                actionSheetCategory.textContent = CATEGORY_LABELS[type] || 'Notifikasi';
                actionSheetCategory.className = 'notif-action-sheet-category notif-action-sheet-category--' + type;
            }

            if (actionSheetTitle) {
                actionSheetTitle.textContent = getNotifTitle(item);
            }

            if (actionSheet) {
                actionSheet.classList.add('is-open');
                actionSheet.setAttribute('aria-hidden', 'false');
            }
        }

        function closeActionSheet() {
            if (actionSheet) {
                actionSheet.classList.remove('is-open');
                actionSheet.setAttribute('aria-hidden', 'true');
            }
            currentActionItem = null;
        }

        function itemMatchesSearch(item) {
            if (!searchQuery) {
                return true;
            }

            var haystack = (
                getNotifTitle(item) + ' ' +
                item.textContent
            ).toLowerCase();

            return haystack.indexOf(searchQuery) !== -1;
        }

        function applyFilter(filter) {
            if (typeof filter === 'string') {
                activeFilter = filter;
            }

            var visibleCount = 0;

            swipeItems.forEach(function (item) {
                var status = item.getAttribute('data-notif-status');
                var showStatus = activeFilter === 'all' ||
                    (activeFilter === 'unread' && status === 'unread') ||
                    (activeFilter === 'read' && status === 'read');
                var show = showStatus && itemMatchesSearch(item);

                item.style.display = show ? '' : 'none';
                if (show) {
                    visibleCount += 1;
                }
            });

            if (emptyState) {
                emptyState.classList.toggle('is-visible', visibleCount === 0);
            }
        }

        tabButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var filter = btn.getAttribute('data-notif-tab');

                tabButtons.forEach(function (other) {
                    other.classList.remove('active');
                });
                btn.classList.add('active');
                closeAllSwipeItems();
                applyFilter(filter);
            });
        });

        if (searchInput) {
            searchInput.addEventListener('input', function () {
                searchQuery = searchInput.value.trim().toLowerCase();
                applyFilter();
            });
        }

        if (actionSheet) {
            actionSheet.querySelectorAll('[data-notif-sheet-close]').forEach(function (el) {
                el.addEventListener('click', closeActionSheet);
            });

            actionSheet.querySelectorAll('[data-notif-action]').forEach(function (button) {
                button.addEventListener('click', function () {
                    if (!currentActionItem) {
                        return;
                    }

                    var action = button.getAttribute('data-notif-action');
                    var item = currentActionItem;
                    closeActionSheet();
                    closeSwipeItem(item);

                    if (action === 'read') {
                        markNotifAsRead(item);
                    } else if (action === 'delete') {
                        removeNotifItem(item);
                    }
                });
            });
        }

        document.addEventListener('click', function (event) {
            if (!event.target.closest('.notif-swipe-item')) {
                closeAllSwipeItems();
            }
        });

        function buildBroadcastCard(ntf) {
            var typeMap = { promo: 'promotion', event: 'promotion', order: 'admin', system: 'system' };
            var mappedType = typeMap[ntf.notif_type] || 'promotion';
            var iconMap = {
                promotion: 'ri-megaphone-line',
                admin: 'ri-user-star-line',
                system: 'ri-shield-check-line'
            };
            var card = document.createElement('a');
            card.href = '#';
            card.className = 'item-card-gradual bg-transparent margin-15 notif-list-item';
            card.setAttribute('data-notif-id', ntf.id || '');
            card.setAttribute('data-notif-type', mappedType);
            card.setAttribute('data-notif-status', 'unread');
            card.setAttribute('data-notif-title', ntf.title || '');
            card.setAttribute('data-notif-desc', ntf.message || '');
            card.setAttribute('data-notif-url', ntf.action_url || 'index.html');
            card.setAttribute('data-notif-cta', ntf.cta_label || 'Buka Halaman');
            card.innerHTML =
                '<div class="body-card text-start padding-15">' +
                    '<div class="title-card-iklan margin-0 align-items-start">' +
                        '<div class="notif-row">' +
                            '<div class="notif-row-main">' +
                                '<span class="notif-icon notif-icon--' + mappedType + '" aria-hidden="true"><i class="' + (iconMap[mappedType] || 'ri-megaphone-line') + '"></i></span>' +
                                '<div class="margin-l-15 min-w-0">' +
                                    '<h5><span class="notif-title"></span></h5>' +
                                    '<p class="text-muted fs-13 notif-preview"></p>' +
                                '</div>' +
                            '</div>' +
                            '<div class="notif-meta">' +
                                '<span class="notif-time">Baru</span>' +
                                '<span class="notif-unread" aria-hidden="true"></span>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>';
            var tEl = card.querySelector('.notif-title');
            var pEl = card.querySelector('.notif-preview');
            if (tEl) tEl.textContent = ntf.title || '';
            if (pEl) pEl.textContent = ntf.message || '';
            card.addEventListener('click', function () {
                if (ntf.id) trackNotifMetric(ntf.id, 'click');
            });
            return card;
        }

        function trackNotifMetric(notifId, kind) {
            if (!notifId) return;
            var path = '/notifications/' + encodeURIComponent(notifId) + '/' + kind;
            var req = window.TS_API && typeof window.TS_API.post === 'function'
                ? window.TS_API.post(path, {})
                : fetch('/v1' + path, { method: 'POST' });
            Promise.resolve(req).catch(function () {});
        }

        function syncBroadcastNotifications() {
            var section = document.querySelector('.notif-list-scroll .un-section-seller');
            if (!section) return;
            var loader = window.TS_API
                ? window.TS_API.getNotifications()
                : fetch('/v1/notifications?page_size=20').then(function (r) { return r.json(); });

            loader.then(function (res) {
                var items = res && Array.isArray(res.items) ? res.items : [];
                swipeItems.length = 0;
                section.innerHTML = '';
                if (!items.length) {
                    section.innerHTML = '<div class="text-center" style="padding: 56px 20px; color: rgba(255,255,255,0.58); font-size: 13.5px;">Belum ada notifikasi.</div>';
                    return;
                }
                var frag = document.createDocumentFragment();
                items.forEach(function (ntf) {
                    frag.appendChild(buildBroadcastCard(ntf));
                    if (ntf.id) trackNotifMetric(ntf.id, 'view');
                });
                section.appendChild(frag);
                wrapNotifItems();
                applyFilter();
            }).catch(function () {
                // Keep static fallback notifications when API is offline
            });
        }

        wrapNotifItems();
        applyFilter('all');
        syncBroadcastNotifications();
    });
})();
