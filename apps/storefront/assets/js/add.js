window.TS_MANAGED_SWIPERS = true;

var SWIPER_LINK_NAV_EXCLUDE = [
	'.id-gallery-swiper',
	'#idLightboxSwiper',
	'#psLightboxSwiper'
];

function isSwiperLinkNavExcluded(swiperEl) {
	if (!swiperEl) {
		return true;
	}

	return SWIPER_LINK_NAV_EXCLUDE.some(function (selector) {
		return swiperEl.matches(selector);
	});
}

function getSwiperTapFixDefaults() {
	return {
		slideToClickedSlide: false,
		threshold: 12,
		touchStartPreventDefault: false
	};
}

var swiperLinkNavigateAt = 0;

function navigateSwiperLink(link, swiperInstance, options) {
	options = options || {};

	if (!link) {
		return false;
	}

	if (options.promoBanner && window.TamansatwaPromoBanner && window.TamansatwaPromoBanner.isPromoTrigger(link)) {
		var nowPromo = Date.now();
		if (nowPromo - swiperLinkNavigateAt < 400) {
			return false;
		}
		swiperLinkNavigateAt = nowPromo;

		if (swiperInstance && swiperInstance.autoplay && swiperInstance.autoplay.running) {
			swiperInstance.autoplay.stop();
		}

		window.TamansatwaPromoBanner.open(link);
		return true;
	}

	var href = link.getAttribute('href');
	if (!href || href === '#') {
		return false;
	}

	var now = Date.now();
	if (now - swiperLinkNavigateAt < 400) {
		return false;
	}
	swiperLinkNavigateAt = now;

	if (swiperInstance && swiperInstance.autoplay && swiperInstance.autoplay.running) {
		swiperInstance.autoplay.stop();
	}

	window.location.assign(href);
	return true;
}

function bindSwiperDirectLinkNavigation(swiperEl, swiperInstance, options) {
	options = options || {};

	if (!swiperEl || !swiperInstance || swiperEl.dataset.tsSwiperLinksBound === 'true') {
		return;
	}

	if (isSwiperLinkNavExcluded(swiperEl)) {
		return;
	}

	var linkSelector = options.linkSelector || 'a[href]';
	if (!swiperEl.querySelector('.swiper-slide ' + linkSelector.split(',')[0].trim())) {
		return;
	}

	swiperEl.dataset.tsSwiperLinksBound = 'true';
	swiperInstance.params.slideToClickedSlide = false;
	swiperInstance.params.threshold = Math.max(swiperInstance.params.threshold || 0, 12);

	if (options.promoBanner) {
		bindPromoSwiperPointerTap(swiperEl, swiperInstance, linkSelector, options);
	}

	swiperInstance.on('click', function (swiper, event) {
		var link = event.target.closest(linkSelector);
		if (!link) {
			return;
		}

		if (!swiper.allowClick) {
			return;
		}

		if (event.cancelable) {
			event.preventDefault();
		}
		navigateSwiperLink(link, swiper, options);
	});

	var touchOrigin = null;

	swiperEl.addEventListener('touchstart', function (event) {
		if (!event.touches || !event.touches[0]) {
			touchOrigin = null;
			return;
		}

		touchOrigin = {
			x: event.touches[0].clientX,
			y: event.touches[0].clientY,
			time: Date.now()
		};
	}, { passive: true });

	swiperEl.addEventListener('touchend', function (event) {
		if (!touchOrigin || !event.changedTouches || !event.changedTouches[0]) {
			touchOrigin = null;
			return;
		}

		if (!swiperInstance.allowClick) {
			touchOrigin = null;
			return;
		}

		var touch = event.changedTouches[0];
		var dx = Math.abs(touch.clientX - touchOrigin.x);
		var dy = Math.abs(touch.clientY - touchOrigin.y);
		var elapsed = Date.now() - touchOrigin.time;
		touchOrigin = null;

		if (dx > 10 || dy > 10 || elapsed > 500) {
			return;
		}

		navigateSwiperLink(event.target.closest(linkSelector), swiperInstance, options);
	}, { passive: true });
}

function bindPromoSwiperPointerTap(swiperEl, swiperInstance, linkSelector, options) {
	var activePointer = null;

	swiperEl.addEventListener('pointerdown', function (event) {
		if (event.pointerType === 'mouse' && event.button !== 0) {
			return;
		}

		var link = event.target.closest(linkSelector);
		if (!link) {
			activePointer = null;
			return;
		}

		activePointer = {
			id: event.pointerId,
			link: link,
			x: event.clientX,
			y: event.clientY,
			moved: false,
			time: Date.now()
		};
	}, true);

	swiperEl.addEventListener('pointermove', function (event) {
		if (!activePointer || event.pointerId !== activePointer.id) {
			return;
		}

		if (Math.abs(event.clientX - activePointer.x) > 8 || Math.abs(event.clientY - activePointer.y) > 8) {
			activePointer.moved = true;
		}
	}, true);

	swiperEl.addEventListener('pointerup', function (event) {
		if (!activePointer || event.pointerId !== activePointer.id) {
			return;
		}

		var state = activePointer;
		activePointer = null;

		if (state.moved || Date.now() - state.time > 500) {
			return;
		}

		if (!event.target.closest(linkSelector)) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		if (typeof event.stopImmediatePropagation === 'function') {
			event.stopImmediatePropagation();
		}

		navigateSwiperLink(state.link, swiperInstance, options);
	}, true);

	swiperEl.addEventListener('pointercancel', function () {
		activePointer = null;
	}, true);
}

function isCoarsePointerDevice() {
	return window.matchMedia('(pointer: coarse)').matches;
}

function ensurePillScrollerStyle() {
	if (document.getElementById('ts-pill-scroller-style')) {
		return;
	}
	var style = document.createElement('style');
	style.id = 'ts-pill-scroller-style';
	style.textContent =
		'.ts-pill-scroller::-webkit-scrollbar{display:none;}' +
		'.ts-pill-scroller.is-dragging{cursor:grabbing!important;user-select:none;-webkit-user-select:none;}';
	document.head.appendChild(style);
}

function initPillSwiper(menuEl, options) {
	options = options || {};

	if (!menuEl) {
		return null;
	}

	var pillSelector = options.pillSelector || 'button';

	if (menuEl.swiper) {
		menuEl.swiper.destroy(true, true);
	}

	ensurePillScrollerStyle();

	var gap = options.spaceBetween != null ? options.spaceBetween : 12;
	var offsetBefore = options.slidesOffsetBefore != null ? options.slidesOffsetBefore : 15;
	var offsetAfter = options.slidesOffsetAfter != null ? options.slidesOffsetAfter : 15;

	menuEl.classList.add('ts-pill-scroller');
	menuEl.style.overflowX = 'auto';
	menuEl.style.overflowY = 'hidden';
	menuEl.style.scrollbarWidth = 'none';
	menuEl.style.msOverflowStyle = 'none';
	menuEl.style.webkitOverflowScrolling = 'touch';
	menuEl.style.touchAction = 'pan-x';
	menuEl.style.cursor = 'grab';

	var wrapper = menuEl.querySelector('.swiper-wrapper');
	if (wrapper) {
		wrapper.style.display = 'flex';
		wrapper.style.flexWrap = 'nowrap';
		wrapper.style.alignItems = 'center';
		wrapper.style.gap = gap + 'px';
		wrapper.style.paddingLeft = offsetBefore + 'px';
		wrapper.style.paddingRight = offsetAfter + 'px';
		wrapper.style.width = 'max-content';
		wrapper.style.transform = 'none';
		wrapper.style.transition = 'none';
	}

	if (menuEl.dataset.tsPillSwiperBound === 'true') {
		return null;
	}

	menuEl.dataset.tsPillSwiperBound = 'true';

	var isDown = false;
	var hasDragged = false;
	var suppressClick = false;
	var startX = 0;
	var startScrollLeft = 0;

	menuEl.addEventListener('mousedown', function (event) {
		if (event.button !== 0) {
			return;
		}
		isDown = true;
		hasDragged = false;
		suppressClick = false;
		startX = event.clientX;
		startScrollLeft = menuEl.scrollLeft;
	});

	window.addEventListener('mousemove', function (event) {
		if (!isDown) {
			return;
		}
		var dx = event.clientX - startX;
		if (!hasDragged && Math.abs(dx) > 8) {
			hasDragged = true;
			menuEl.classList.add('is-dragging');
		}
		if (hasDragged) {
			event.preventDefault();
			menuEl.scrollLeft = startScrollLeft - dx;
		}
	});

	window.addEventListener('mouseup', function () {
		if (!isDown) {
			return;
		}
		isDown = false;
		menuEl.classList.remove('is-dragging');
		if (hasDragged) {
			suppressClick = true;
			window.setTimeout(function () {
				suppressClick = false;
			}, 50);
		}
	});

	menuEl.addEventListener('wheel', function (event) {
		if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
			menuEl.scrollLeft += event.deltaY;
			event.preventDefault();
		}
	}, { passive: false });

	if (typeof options.onPillActivate === 'function') {
		menuEl.addEventListener('click', function (event) {
			if (suppressClick) {
				suppressClick = false;
				event.preventDefault();
				event.stopPropagation();
				return;
			}

			var pill = event.target.closest(pillSelector);
			if (!pill || !menuEl.contains(pill)) {
				return;
			}

			event.preventDefault();
			options.onPillActivate(pill, event);
		});
	}

	return null;
}

function patchAllSwiperLinkNavigation() {
	if (typeof Swiper === 'undefined') {
		return;
	}

	document.querySelectorAll('.swiper').forEach(function (swiperEl) {
		if (!swiperEl.swiper) {
			return;
		}

		bindSwiperDirectLinkNavigation(swiperEl, swiperEl.swiper);
	});
}

window.TamansatwaSwiper = {
	getTapFixDefaults: getSwiperTapFixDefaults,
	bindDirectLinkNavigation: bindSwiperDirectLinkNavigation,
	initPillSwiper: initPillSwiper,
	patchAll: patchAllSwiperLinkNavigation
};

function resolveSafeBackHref(value) {
	if (!value) {
		return null;
	}

	try {
		value = decodeURIComponent(String(value)).trim();
	} catch (error) {
		value = String(value).trim();
	}

	if (!value || /^[a-z]+:/i.test(value) || value.indexOf('//') === 0) {
		return null;
	}

	return value;
}

var TRANSIENT_BACK_PAGES = {
	'pasang-iklan.html': true,
	'edit-iklan.html': true,
	'daftar-petspot.html': true,
	'edit-profil.html': true,
	'payment.html': true,
	'payment-qris.html': true,
	'payment-transfer.html': true,
	'payment-ewallet.html': true,
	'transaksi-rekber.html': true,
	'transaksi-toko.html': true
};

function getPageBasename(pathname) {
	var clean = String(pathname || '').split('?')[0].split('#')[0];
	var parts = clean.split('/');
	return (parts[parts.length - 1] || '').toLowerCase();
}

function getSameOriginReferrerUrl() {
	if (!document.referrer) {
		return null;
	}

	try {
		var refUrl = new URL(document.referrer);
		if (refUrl.origin !== window.location.origin) {
			return null;
		}
		return refUrl;
	} catch (error) {
		return null;
	}
}

function hasSameOriginReferrer() {
	return Boolean(getSameOriginReferrerUrl());
}

function isSafeHistoryBackTarget() {
	if (window.history.length <= 1) {
		return false;
	}

	var refUrl = getSameOriginReferrerUrl();
	if (!refUrl) {
		return false;
	}

	if (refUrl.pathname === window.location.pathname) {
		return false;
	}

	var refPage = getPageBasename(refUrl.pathname);
	if (refPage && TRANSIENT_BACK_PAGES[refPage]) {
		return false;
	}

	return true;
}

function initDetailBackLink(linkId, options) {
	options = options || {};

	var backLink = document.getElementById(linkId);
	if (!backLink || backLink.dataset.tsBackBound === 'true') {
		return;
	}

	backLink.dataset.tsBackBound = 'true';

	var fallbackHref = options.fallbackHref || backLink.getAttribute('href') || 'index.html';
	var params = new URLSearchParams(window.location.search);
	var fromHref = resolveSafeBackHref(params.get('from'));
	var useHistoryBack = !fromHref && isSafeHistoryBackTarget();

	backLink.hidden = false;
	backLink.removeAttribute('aria-hidden');
	backLink.href = fromHref || fallbackHref;

	backLink.addEventListener('click', function (event) {
		if (fromHref) {
			event.preventDefault();
			window.location.assign(fromHref);
			return;
		}

		if (useHistoryBack) {
			event.preventDefault();
			window.history.back();
		}
	});
}

window.TamansatwaNav = {
	initDetailBackLink: initDetailBackLink,
	hasSameOriginReferrer: hasSameOriginReferrer,
	resolveSafeBackHref: resolveSafeBackHref
};

function normalizePageName(name) {
	if (!name || name === 'index' || name === '/') {
		return 'index.html';
	}

	return name;
}

function getPageNameFromPath(pathname) {
	var segments = pathname.split('/').filter(Boolean);
	var last = segments[segments.length - 1];

	if (!last || last.indexOf('.') === -1) {
		return 'index.html';
	}

	return normalizePageName(last.split('?')[0].split('#')[0]);
}

function getPageNameFromHref(href) {
	if (!href || href === '#' || href.indexOf('javascript:') === 0) {
		return null;
	}

	try {
		var url = new URL(href, window.location.href);
		return getPageNameFromPath(url.pathname);
	} catch (error) {
		var linkPage = href.split('/').pop().split('?')[0].split('#')[0];
		return normalizePageName(linkPage || 'index.html');
	}
}

function isIndexPage(pathname) {
	var segments = pathname.split('/').filter(Boolean);

	if (!segments.length) {
		return true;
	}

	var last = segments[segments.length - 1];
	return !last || last.indexOf('.') === -1 || last === 'index.html' || last === 'index.htm';
}

function isFooterPostPage(currentPage) {
	var pills = document.querySelectorAll('.footer-post-pill[href]');

	for (var i = 0; i < pills.length; i++) {
		var href = pills[i].getAttribute('href');
		if (!href || href === '#') {
			continue;
		}

		if (getPageNameFromHref(href) === currentPage) {
			return true;
		}
	}

	return false;
}

function syncFooterPostToggleActive() {
	var toggle = document.getElementById('footer-post-toggle');
	var submenu = document.getElementById('footer-post-submenu');

	if (!toggle) {
		return;
	}

	var pageActive = toggle.classList.contains('is-page-active');
	var menuOpen = submenu && submenu.classList.contains('is-open');
	toggle.classList.toggle('active', pageActive || menuOpen);
}

var FOOTER_POST_LOTTIE_STROKE = '#2eb872';

function applyFooterPostLottieStyles(el) {
	if (!el) {
		return;
	}

	var svg = el.querySelector('svg');
	if (!svg) {
		return;
	}

	svg.querySelectorAll('path, circle, ellipse, line, polyline, rect, polygon').forEach(function (node) {
		node.setAttribute('fill', 'none');

		var cls = node.getAttribute('class') || '';
		if (cls.indexOf('primary') !== -1 || cls.indexOf('secondary') !== -1) {
			node.setAttribute('stroke', FOOTER_POST_LOTTIE_STROKE);
		}
	});
}

function destroyFooterPostLottie(el) {
	if (!el || !el._lottieAnim) {
		return;
	}

	el._lottieAnim.destroy();
	el._lottieAnim = null;
}

function setFooterPostLottie(useActive) {
	var el = document.querySelector('.footer-post-lottie[data-lottie]');
	if (!el) {
		return;
	}

	if (typeof lottie === 'undefined') {
		return;
	}

	var mode = useActive ? 'active' : 'default';
	if (el.dataset.lottieMode === mode && el._lottieAnim) {
		return;
	}

	destroyFooterPostLottie(el);
	el.classList.remove('is-ready');
	el.innerHTML = '';

	el._lottieAnim = lottie.loadAnimation({
		container: el,
		renderer: 'canvas',
		loop: true,
		autoplay: true,
		path: el.dataset.lottie,
		rendererSettings: {
			clearCanvas: true,
			hideOnTransparent: true,
			progressiveLoad: false
		}
	});

	el._lottieAnim.addEventListener('DOMLoaded', function () {
		el.classList.add('is-ready');
	});

	el.dataset.lottieMode = mode;
	el.dataset.lottieLoaded = 'true';
	el.dataset.lottieRenderer = 'canvas';
}

function initFooterPostLottie() {
	var postToggle = document.getElementById('footer-post-toggle');
	if (!postToggle) {
		return;
	}

	var currentPage = isIndexPage(window.location.pathname)
		? 'index.html'
		: getPageNameFromPath(window.location.pathname);

	setFooterPostLottie(isFooterPostPage(currentPage));
}

function getTokoCartCount() {
	try {
		var raw = localStorage.getItem('tamansatwa:tokoCart');
		if (!raw) {
			return 0;
		}
		var items = JSON.parse(raw);
		if (!Array.isArray(items)) {
			return 0;
		}
		return items.reduce(function (total, item) {
			var qty = Number(item && item.qty);
			return total + (qty > 0 ? qty : 1);
		}, 0);
	} catch (e) {
		return 0;
	}
}

function injectHeaderCartButtons() {
	var rightBlocks = document.querySelectorAll('header .un-block-right');
	rightBlocks.forEach(function (block) {
		if (block.querySelector('.un-header-cart')) {
			return;
		}
		var notif = block.querySelector('.un-notification');
		if (!notif) {
			return;
		}
		var cartWrap = document.createElement('div');
		cartWrap.className = 'un-header-cart';
		cartWrap.innerHTML =
			'<a href="keranjang.html" aria-label="Keranjang">' +
			'<i class="ri-shopping-basket-line"></i>' +
			'<span class="cart-badge" aria-hidden="true"></span>' +
			'</a>';
		block.insertBefore(cartWrap, notif);
	});
}

function syncTokoCartBadge() {
	injectHeaderCartButtons();
	var count = getTokoCartCount();
	var hasItems = count > 0;
	var label = count > 99 ? '99+' : (count > 0 ? String(count) : '');
	var cartEls = document.querySelectorAll('.un-header-cart');
	cartEls.forEach(function (el) {
		el.classList.toggle('has-items', hasItems);
		var badge = el.querySelector('.cart-badge');
		if (badge) {
			badge.textContent = label;
		}
	});
	var txLinks = document.querySelectorAll('.-active-links a.btn_navLink[href="mytransaction.html"]');
	txLinks.forEach(function (link) {
		link.classList.remove('has-cart-dot');
	});
}

window.TamansatwaCart = {
	getCount: getTokoCartCount,
	syncBadge: syncTokoCartBadge
};
window.syncHeaderCartBadge = syncTokoCartBadge;

window.addEventListener('ts:cart-updated', syncTokoCartBadge);
window.addEventListener('storage', function (event) {
	if (!event || !event.key || event.key === 'tamansatwa:tokoCart') {
		syncTokoCartBadge();
	}
});

function initFooterActiveLinks() {
	var currentPage = isIndexPage(window.location.pathname)
		? 'index.html'
		: getPageNameFromPath(window.location.pathname);
	var footerLinks = document.querySelectorAll('.-active-links a.btn_navLink[href]');
	var postToggle = document.getElementById('footer-post-toggle');
	var isPostPage = isFooterPostPage(currentPage);

	footerLinks.forEach(function (link) {
		link.classList.remove('active');

		if (link.classList.contains('without_active')) {
			return;
		}

		var linkPage = getPageNameFromHref(link.getAttribute('href'));
		if (linkPage === currentPage) {
			link.classList.add('active');
		}
	});

	if (postToggle) {
		postToggle.classList.toggle('is-page-active', isPostPage);
		syncFooterPostToggleActive();
		setFooterPostLottie(isPostPage);
	}

	syncTokoCartBadge();
}

function closeFooterPostSubmenu() {
	var submenu = document.getElementById('footer-post-submenu');
	var toggle = document.getElementById('footer-post-toggle');

	if (!submenu || !toggle || !submenu.classList.contains('is-open')) {
		return;
	}

	submenu.classList.remove('is-open');
	syncFooterPostToggleActive();
	toggle.setAttribute('aria-expanded', 'false');
	submenu.setAttribute('aria-hidden', 'true');
}

function initScrollChromeHide() {
	if (document.body.classList.contains('id-page')) {
		return;
	}

	var hasHeader = document.querySelector('header.default.heade-sticky');
	var hasFooter = document.querySelector('.un-bottom-navigation');

	if (!hasHeader && !hasFooter) {
		return;
	}

	var lastScrollY = window.scrollY || document.documentElement.scrollTop || 0;
	var scrollThreshold = 8;
	var minScrollY = 72;
	var bottomOffset = 16;

	function isScrollAtBottom() {
		var scrollY = window.scrollY || document.documentElement.scrollTop || 0;
		var viewportHeight = window.visualViewport
			? window.visualViewport.height
			: (window.innerHeight || document.documentElement.clientHeight);
		var scrollHeight = Math.max(
			document.body.scrollHeight,
			document.documentElement.scrollHeight
		);

		return scrollY + viewportHeight >= scrollHeight - bottomOffset;
	}

	function updateChromeVisibility() {
		var currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
		var delta = currentScrollY - lastScrollY;
		var atBottom = isScrollAtBottom();

		document.body.classList.toggle('scroll-at-bottom', atBottom);
		document.body.classList.toggle('is-page-scrolled', currentScrollY > scrollThreshold);

		if (atBottom || currentScrollY <= minScrollY) {
			document.body.classList.remove('scroll-chrome-hidden');
		} else if (delta > 0) {
			document.body.classList.add('scroll-chrome-hidden');
		} else if (delta < -scrollThreshold) {
			document.body.classList.remove('scroll-chrome-hidden');
		}

		var footerNav = document.querySelector('.un-bottom-navigation .em_body_navigation');
		var footerOffScreen = document.body.classList.contains('scroll-chrome-hidden') && !atBottom;

		if (footerNav) {
			footerNav.classList.toggle('is-footer-offscreen', footerOffScreen);
		}

		lastScrollY = currentScrollY;
	}

	window.addEventListener('scroll', updateChromeVisibility, { passive: true });
	if (window.visualViewport) {
		window.visualViewport.addEventListener('resize', updateChromeVisibility, { passive: true });
	}
	updateChromeVisibility();
}

function initCategoryMenuSticky() {
	document.querySelectorAll('#category-menu').forEach(function (menu) {
		var section = menu.closest('.un-section-seller');
		if (!section) {
			return;
		}

		section.classList.add('category-menu-sticky');
		initCategoryMenuStickyShadow(section);
	});
}

function initCategoryMenuStickyShadow(section) {
	if (section.dataset.stickyShadowInit === '1') {
		return;
	}

	section.dataset.stickyShadowInit = '1';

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

function applyCategoryMenuLottieDarkStrokes(root) {
	var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
	var darkStroke = '#b4b4b4';
	var containers = root
		? [root]
		: document.querySelectorAll('#category-menu .category-menu-icon .category-menu-lottie, .btn-box-filter-lottie, .kr-empty-lottie, .up-empty-lottie');

	function isBlackStroke(value) {
		if (!value) {
			return false;
		}

		var normalized = value.replace(/\s/g, '').toLowerCase();
		return normalized === 'rgb(0,0,0)' ||
			normalized === '#000' ||
			normalized === '#000000' ||
			normalized === 'black';
	}

	function getStrokeValue(el) {
		var stroke = el.getAttribute('stroke');
		if (stroke) {
			return stroke;
		}

		var style = el.getAttribute('style') || '';
		var match = style.match(/stroke:\s*([^;]+)/i);
		return match ? match[1].trim() : '';
	}

	containers.forEach(function (container) {
		var svg = container.querySelector('svg');
		if (!svg) {
			return;
		}

		svg.querySelectorAll('path, line, polyline, circle, ellipse, rect').forEach(function (el) {
			var stroke = getStrokeValue(el);

			if (!stroke) {
				return;
			}

			if (isDark && isBlackStroke(stroke)) {
				if (!el.dataset.tsOrigStroke) {
					el.dataset.tsOrigStroke = stroke;
				}
				el.setAttribute('stroke', darkStroke);
			} else if (!isDark && el.dataset.tsOrigStroke) {
				el.setAttribute('stroke', el.dataset.tsOrigStroke);
				delete el.dataset.tsOrigStroke;
			}
		});
	});
}

window.applyCategoryMenuLottieDarkStrokes = applyCategoryMenuLottieDarkStrokes;

function initFilterSettingLottie() {
	if (typeof lottie === 'undefined') return;

	document.querySelectorAll('.btn-box-filter-lottie[data-lottie]').forEach(function (el) {
		if (el.dataset.lottieLoaded) return;

		el.dataset.lottieLoaded = 'true';
		var anim = lottie.loadAnimation({
			container: el,
			renderer: 'svg',
			loop: true,
			autoplay: true,
			path: el.dataset.lottie
		});

		anim.addEventListener('DOMLoaded', function () {
			applyCategoryMenuLottieDarkStrokes(el);
		});
	});
}

function initCategoryMenuLottie() {
	if (typeof lottie === 'undefined') return;

	document.querySelectorAll('.category-menu-lottie[data-lottie]').forEach(function (el) {
		if (el.classList.contains('footer-post-lottie')) {
			return;
		}

		if (el.dataset.lottieLoaded) return;

		el.dataset.lottieLoaded = 'true';
		var anim = lottie.loadAnimation({
			container: el,
			renderer: 'svg',
			loop: true,
			autoplay: true,
			path: el.dataset.lottie
		});

		anim.addEventListener('DOMLoaded', function () {
			applyCategoryMenuLottieDarkStrokes(el);
		});
	});
}

function initHeaderThemeToggle() {
	if (typeof lottie === 'undefined') return;

	var el = document.getElementById('header-theme-toggle');
	if (!el) return;

	function getThemeLottiePath() {
		var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
		return isDark ? el.dataset.lottieDark : el.dataset.lottieLight;
	}

	function loadHeaderThemeLottie() {
		if (el._themeAnim) {
			el._themeAnim.destroy();
			el._themeAnim = null;
		}

		el.innerHTML = '';
		el.dataset.lottieLoaded = 'true';
		el._themeAnim = lottie.loadAnimation({
			container: el,
			renderer: 'svg',
			loop: true,
			autoplay: true,
			path: getThemeLottiePath()
		});
	}

	loadHeaderThemeLottie();

	el.addEventListener('click', function () {
		if (window.TamansatwaTheme) {
			window.TamansatwaTheme.toggleTheme();
		}
	});

	document.addEventListener('tamansatwa:themechange', function () {
		loadHeaderThemeLottie();
	});
}

function getStorefrontAuthSession() {
	try {
		return JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
	} catch (e) {
		return null;
	}
}

function isStorefrontLoggedIn() {
	var sess = getStorefrontAuthSession();
	return !!(sess && sess.user && (sess.access_token || sess.user.id || sess.user.email));
}

function getMissingVerificationFields(user) {
	if (user && Array.isArray(user.missing_profile_fields) && user.missing_profile_fields.length) {
		return user.missing_profile_fields;
	}
	var u = user || {};
	var missing = [];
	var name = String(u.full_name || '').trim();
	if (name.length < 2 || name === 'Member TAMANSATWA') missing.push('Nama Lengkap');
	var email = String(u.email || '').trim();
	if (email.indexOf('@') === -1 || email.length < 5) missing.push('Email');
	var phone = String(u.phone || '').trim();
	if (phone.length < 8 || phone === '-') missing.push('No. HP / WhatsApp');
	var avatar = String(u.avatar_url || '').trim();
	if (!avatar || avatar.indexOf('data:image/svg+xml') === 0) missing.push('Foto Profil');
	var city = String(u.city || '').trim();
	if (city.length < 2) missing.push('Kota');
	var address = String(u.address || '').trim();
	if (address.length < 4) missing.push('Alamat Lengkap');
	return missing;
}

function guardVerifiedMemberAccess(targetHref) {
	var sess = getStorefrontAuthSession();
	if (!(sess && sess.user && (sess.access_token || sess.user.id || sess.user.email))) {
		window.location.href = 'login-register.html?redirect=' + encodeURIComponent(targetHref);
		return false;
	}
	var u = sess.user;
	var missing = getMissingVerificationFields(u);
	var isVerified = u.is_verified === true && missing.length === 0;
	if (isVerified) {
		return true;
	}
	if (u.is_profile_complete === true && missing.length === 0) {
		if (window.TSToast) {
			window.TSToast.warning('Akun Belum Terverifikasi', 'Status verifikasi akun kamu sedang dibatasi admin. Hubungi CS untuk info lebih lanjut.');
		}
		return false;
	}
	var msg = missing.length
		? ('Lengkapi ' + missing.join(', ') + ' untuk menjadi Verified Member.')
		: 'Lengkapi data profil terlebih dahulu untuk menjadi Verified Member.';
	try {
		sessionStorage.setItem('tamansatwa:pendingToast', JSON.stringify({
			type: 'warning',
			title: 'Lengkapi Data Profil',
			message: msg
		}));
	} catch (e) { }
	if (window.TSToast) {
		window.TSToast.warning('Lengkapi Data Profil', msg);
		setTimeout(function () {
			window.location.href = 'edit-profil.html?redirect=' + encodeURIComponent(targetHref);
		}, 900);
	} else {
		window.location.href = 'edit-profil.html?redirect=' + encodeURIComponent(targetHref);
	}
	return false;
}

window.TS_guardVerifiedMember = guardVerifiedMemberAccess;

function renderFooterPostSubmenu() {
	var inner = document.querySelector('#footer-post-submenu .footer-post-submenu-inner');

	if (!inner) {
		return;
	}

	inner.setAttribute('aria-label', 'Menu Pasang Iklan dan Pet Spot');
	inner.innerHTML =
		'<a href="pasang-iklan.html" class="footer-post-pill" data-footer-post-action="iklan">' +
			'<i class="ri-price-tag-3-line" aria-hidden="true"></i>' +
			'<span>Pasang Iklan</span>' +
		'</a>' +
		'<a href="daftar-petspot.html" class="footer-post-pill" data-footer-post-action="pet-spot">' +
			'<i class="ri-store-2-line" aria-hidden="true"></i>' +
			'<span>Daftar Pet Spot</span>' +
		'</a>';
}

document.addEventListener('click', function (event) {
	var link = event.target && event.target.closest
		? event.target.closest('a[href*="pasang-iklan.html"], a[href*="daftar-petspot.html"]')
		: null;
	if (!link) return;
	var targetHref = link.getAttribute('href') || 'pasang-iklan.html';
	if (!guardVerifiedMemberAccess(targetHref)) {
		event.preventDefault();
	}
});

function initFooterPostSubmenu() {
	var toggle = document.getElementById('footer-post-toggle');
	var submenu = document.getElementById('footer-post-submenu');

	if (!toggle || !submenu) {
		return;
	}

	renderFooterPostSubmenu();
	toggle.setAttribute('aria-label', 'Menu Pasang Iklan');

	function setOpen(isOpen) {
		submenu.classList.toggle('is-open', isOpen);
		syncFooterPostToggleActive();
		toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
		submenu.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
	}

	toggle.addEventListener('click', function (event) {
		event.stopPropagation();
		setOpen(!submenu.classList.contains('is-open'));
	});

	document.addEventListener('click', function (event) {
		if (!submenu.classList.contains('is-open')) {
			return;
		}

		if (submenu.contains(event.target) || toggle.contains(event.target)) {
			return;
		}

		setOpen(false);
	});

	document.addEventListener('keydown', function (event) {
		if (event.key === 'Escape' && submenu.classList.contains('is-open')) {
			setOpen(false);
		}
	});

	submenu.querySelectorAll('.footer-post-pill').forEach(function (pill) {
		pill.addEventListener('click', function (event) {
			var href = pill.getAttribute('href');
			if (!href || href === '#') {
				event.preventDefault();
			}
			setOpen(false);
		});
	});
}

function initAllMenuCoverSwiper() {
	var coverSwiperEl = document.querySelector('.all-menu-cover-swiper');
	if (!coverSwiperEl || typeof Swiper === 'undefined') {
		return;
	}

	new Swiper('.all-menu-cover-swiper', {
		slidesPerView: 1,
		spaceBetween: 0,
		loop: true,
		autoplay: {
			delay: 4000,
			disableOnInteraction: false
		},
		pagination: {
			el: '.all-menu-cover-swiper .swiper-pagination',
			clickable: true
		}
	});
}

function initAllMenuSubmenus() {
	document.querySelectorAll('.all-menu-nav .nav-item.has-submenu').forEach(function (item) {
		var toggle = item.querySelector('.nav-link-toggle');
		if (!toggle) {
			return;
		}

		toggle.addEventListener('click', function () {
			var isOpen = item.classList.toggle('is-open');
			toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
		});
	});
}

function initAddScripts() {
	initFooterActiveLinks();
	initFooterPostLottie();
	initScrollChromeHide();
	initCategoryMenuSticky();
	initCategoryMenuLottie();
	initFilterSettingLottie();
	initHeaderThemeToggle();
	initFooterPostSubmenu();
	initAllMenuSubmenus();
	initAllMenuCoverSwiper();

	document.addEventListener('tamansatwa:themechange', function () {
		applyCategoryMenuLottieDarkStrokes();
	});
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initAddScripts);
} else {
	initAddScripts();
}

window.addEventListener('load', function () {
	initFooterActiveLinks();
	initFooterPostLottie();
});
window.addEventListener('pageshow', function () {
	initFooterActiveLinks();
	initFooterPostLottie();
});

function equalizeIklanCardTitleHeights(selector) {
	var slider = document.querySelector(selector);
	if (!slider) {
		return;
	}

	var titles = slider.querySelectorAll('.title-card-iklan');
	if (!titles.length) {
		return;
	}

	titles.forEach(function (title) {
		title.style.minHeight = '';
	});

	var maxHeight = 0;
	titles.forEach(function (title) {
		maxHeight = Math.max(maxHeight, title.getBoundingClientRect().height);
	});

	if (maxHeight > 0) {
		titles.forEach(function (title) {
			title.style.minHeight = maxHeight + 'px';
		});
	}
}

function initIklanCardSlider(selector, options) {
	options = options || {};
	var shouldEqualize = options.equalize !== false;
	var sliderEl = document.querySelector(selector);
	if (!sliderEl || typeof Swiper === 'undefined') {
		return;
	}

	if (sliderEl.swiper) {
		sliderEl.swiper.destroy(true, true);
	}

	function syncTitleHeights() {
		if (shouldEqualize) {
			equalizeIklanCardTitleHeights(selector);
		}
	}

	var sliderInstance = new Swiper(selector, Object.assign({
		slidesPerView: 'auto',
		spaceBetween: 20,
		freeMode: {
			enabled: true,
			momentum: true
		},
		threshold: 16,
		preventClicks: false,
		preventClicksPropagation: false,
		navigation: {
			nextEl: selector + ' .swiper-button-next',
			prevEl: selector + ' .swiper-button-prev'
		},
		on: {
			init: syncTitleHeights,
			resize: syncTitleHeights
		}
	}, getSwiperTapFixDefaults()));

	bindSwiperDirectLinkNavigation(sliderEl, sliderInstance, {
		linkSelector: 'a.body-card'
	});

	if (shouldEqualize) {
		window.addEventListener('resize', syncTitleHeights);
		window.addEventListener('load', syncTitleHeights);
		syncTitleHeights();
	}
}

function getBigBannerBottomDominantColor(img, callback) {
	if (!img) {
		return;
	}

	function sample() {
		try {
			var canvas = document.createElement('canvas');
			var ctx = canvas.getContext('2d', { willReadFrequently: true });
			if (!ctx || !img.naturalWidth || !img.naturalHeight) {
				callback('46, 184, 114');
				return;
			}

			var sampleWidth = 48;
			var sampleHeight = 24;
			var sourceHeight = Math.max(1, Math.floor(img.naturalHeight * 0.28));
			var sourceY = img.naturalHeight - sourceHeight;

			canvas.width = sampleWidth;
			canvas.height = sampleHeight;
			ctx.drawImage(
				img,
				0,
				sourceY,
				img.naturalWidth,
				sourceHeight,
				0,
				0,
				sampleWidth,
				sampleHeight
			);

			var data = ctx.getImageData(0, 0, sampleWidth, sampleHeight).data;
			var r = 0;
			var g = 0;
			var b = 0;
			var count = 0;

			for (var i = 0; i < data.length; i += 4) {
				if (data[i + 3] < 120) {
					continue;
				}

				r += data[i];
				g += data[i + 1];
				b += data[i + 2];
				count++;
			}

			if (!count) {
				callback('46, 184, 114');
				return;
			}

			callback(
				Math.round(r / count) + ', ' +
				Math.round(g / count) + ', ' +
				Math.round(b / count)
			);
		} catch (error) {
			callback('46, 184, 114');
		}
	}

	if (img.complete && img.naturalWidth) {
		sample();
		return;
	}

	img.addEventListener('load', sample, { once: true });
}

function setBigBannerGlowStyles(glowEl, rgb) {
	if (!glowEl) {
		return;
	}

	glowEl.style.background = 'radial-gradient(ellipse at center, rgba(' + rgb + ', 0.82) 0%, rgba(' + rgb + ', 0.42) 45%, rgba(' + rgb + ', 0) 72%)';
	glowEl.style.boxShadow = '0 8px 22px rgba(' + rgb + ', 0.55)';
	glowEl.style.filter = 'blur(8px)';
}

function ensureBigBannerGlowElements(root) {
	root.querySelectorAll('.item-card-iklan').forEach(function (card) {
		if (card.querySelector('.banner-glow')) {
			return;
		}

		var glow = document.createElement('span');
		glow.className = 'banner-glow';
		glow.setAttribute('aria-hidden', 'true');
		card.insertBefore(glow, card.firstChild);
	});
}

function applyBigBannerActiveGlow(swiper) {
	if (!swiper || !swiper.el) {
		return;
	}

	ensureBigBannerGlowElements(swiper.el);

	var activeSlide = swiper.el.querySelector('.swiper-slide-active');
	if (!activeSlide) {
		return;
	}

	var card = activeSlide.querySelector('.item-card-iklan');
	var img = activeSlide.querySelector('.big-image');
	var glow = card ? card.querySelector('.banner-glow') : null;
	if (!card || !img || !glow) {
		return;
	}

	function setGlow(rgb) {
		card.dataset.bannerGlowRgb = rgb;
		card.style.setProperty('--banner-glow-rgb', rgb);
		setBigBannerGlowStyles(glow, rgb);
	}

	if (card.dataset.bannerGlowRgb) {
		setGlow(card.dataset.bannerGlowRgb);
	}

	getBigBannerBottomDominantColor(img, setGlow);
}

function initBigBannerGlow(swiper) {
	if (!swiper) {
		return;
	}

	ensureBigBannerGlowElements(swiper.el);

	swiper.el.querySelectorAll('.item-card-iklan').forEach(function (card) {
		var img = card.querySelector('.big-image');
		var glow = card.querySelector('.banner-glow');
		if (!img || !glow) {
			return;
		}

		getBigBannerBottomDominantColor(img, function (rgb) {
			card.dataset.bannerGlowRgb = rgb;
			setBigBannerGlowStyles(glow, rgb);
		});
	});

	applyBigBannerActiveGlow(swiper);
	swiper.on('slideChangeTransitionEnd', function () {
		applyBigBannerActiveGlow(swiper);
	});
	swiper.on('resize', function () {
		applyBigBannerActiveGlow(swiper);
	});

	window.addEventListener('load', function () {
		applyBigBannerActiveGlow(swiper);
	});
}

function initBigBannerSwiper() {
	var el = document.querySelector('.banner-iklan-swiper');
	if (!el || typeof Swiper === 'undefined') {
		return;
	}

	if (el.swiper) {
		el.swiper.destroy(true, true);
	}

	var swiper = new Swiper('.banner-iklan-swiper', Object.assign({
		spaceBetween: 15,
		loop: true,
		centeredSlides: true,
		autoplay: {
			delay: 4000,
			disableOnInteraction: false,
			pauseOnMouseEnter: true
		},
		breakpoints: {
			320: {
				slidesPerView: 1.1,
				spaceBetween: 20
			},
			768: {
				slidesPerView: 2,
				spaceBetween: 30
			},
			992: {
				slidesPerView: 2,
				spaceBetween: 20
			},
			1280: {
				slidesPerView: 3,
				spaceBetween: 20
			}
		}
	}, getSwiperTapFixDefaults()));

	bindSwiperDirectLinkNavigation(el, swiper, {
		linkSelector: 'a.ts-promo-banner-trigger',
		promoBanner: true
	});

	initBigBannerGlow(swiper);
}

function initPetSpotSwiper() {
	var spotEl = document.querySelector('.swiper-toko-spot');
	if (!spotEl || typeof Swiper === 'undefined') {
		return;
	}

	if (spotEl.swiper) {
		spotEl.swiper.destroy(true, true);
	}

	var spotSwiper = new Swiper('.swiper-toko-spot', {
		slidesPerView: 'auto',
		spaceBetween: 0,
		slidesOffsetAfter: 15,
		freeMode: true,
		slideToClickedSlide: false
	});

	bindSwiperDirectLinkNavigation(spotEl, spotSwiper);
}

function schedulePetSpotSwiperInit() {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initPetSpotSwiper);
	} else {
		setTimeout(initPetSpotSwiper, 0);
	}
}

function initPageSwipers() {
	if (typeof Swiper === 'undefined') {
		return;
	}

	initBigBannerSwiper();

	var categoryMenuEl = document.querySelector('#category-menu');
	if (categoryMenuEl) {
		new Swiper('#category-menu', {
			slidesPerView: 5.2,
			spaceBetween: 10
		});
	}

	var categoryOperatorEl = document.querySelector('#category-operator');
	if (categoryOperatorEl) {
		new Swiper('#category-operator', {
			"slidesPerView": "auto",
			"spaceBetween": 10,
			"breakpoints": {
				320: {
					"slidesPerView": 3,
					"spaceBetween": 10
				},
				360: {
					"slidesPerView": 3.1,
					"spaceBetween": 10
				},
				480: {
					"slidesPerView": 4,
					"spaceBetween": 10
				},
				640: {
					"slidesPerView": 2,
					"spaceBetween": 20
				},
				768: {
					"slidesPerView": 8,
					"spaceBetween": 20
				},
				992: {
					"slidesPerView": 8,
					"spaceBetween": 0
				},
				1280: {
					"slidesPerView": 8,
					"spaceBetween": 20
				}
			}
		});
	}

	var popularMovieEl = document.querySelector('#popular-event');
	if (popularMovieEl) {
		new Swiper('#popular-event', {
			slidesPerView: 3.2,
			spaceBetween: 15,
			freeMode: true
		});
	}

	initIklanCardSlider('.iklan-terbaru-slider', { equalize: true });
	initIklanCardSlider('.adopt-kucing-slider', { equalize: false });
	initIklanCardSlider('.adopt-anjing-slider', { equalize: false });

	var orderSellerEl = document.querySelector('#order-seller');
	if (orderSellerEl) {
		new Swiper('#order-seller', {
			"slidesPerView": "auto",
			"spaceBetween": 15,
			"breakpoints": {
				320: {
					"slidesPerView": 1.5,
					"spaceBetween": 15
				},
				360: {
					"slidesPerView": 1.4,
					"spaceBetween": 15
				},
				375: {
					"slidesPerView": 1.45,
					"spaceBetween": 15
				},
				380: {
					"slidesPerView": 1.55,
					"spaceBetween": 15
				},
				412: {
					"slidesPerView": 1.6,
					"spaceBetween": 15
				},
				480: {
					"slidesPerView": 3,
					"spaceBetween": 15
				},
				640: {
					"slidesPerView": 3,
					"spaceBetween": 20
				},
				768: {
					"slidesPerView": 8,
					"spaceBetween": 20
				},
				992: {
					"slidesPerView": 8,
					"spaceBetween": 0
				},
				1280: {
					"slidesPerView": 8,
					"spaceBetween": 20
				}
			}
		});
	}

	patchAllSwiperLinkNavigation();
}

function syncHeaderUserAvatars() {
	var imgs = document.querySelectorAll('header .img-avatar, .un-user-profile .img-avatar');
	if (!imgs.length) return;
	var av = '';
	var fullName = 'Tamu TamanSatwa';
	var hasLoggedUser = false;
	function cleanAvatarUrl(raw) {
		var val = String(raw || '').trim();
		if (!val || val.indexOf('data:image/svg+xml') === 0 || /(^|\/)images\/avatar\/11\.(jpg|webp)(\?|$)/i.test(val)) {
			return '';
		}
		var isLiveServer = window.location.pathname.indexOf('/apps/storefront/') !== -1;
		if (isLiveServer) {
			return val.indexOf('/v1/') === 0 ? (val) : val;
		}
		return val.replace(/^https?:\/\/(?:127\.0\.0\.1|localhost):3001(?=\/v1\/)/i, '');
	}
	try {
		var sess = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
		hasLoggedUser = !!(sess && sess.user && (sess.access_token || sess.user.id || sess.user.email));
		if (hasLoggedUser) {
			var prof = JSON.parse(localStorage.getItem('ts-profile-data') || 'null');
			if (sess.user.avatar_url) {
				av = cleanAvatarUrl(sess.user.avatar_url);
			}
			if (!av && prof && prof.avatar) {
				av = cleanAvatarUrl(prof.avatar);
			}
			if (sess.user.full_name) {
				fullName = sess.user.full_name;
			} else if (prof && prof.fullName) {
				fullName = prof.fullName;
			}
			if (!av) {
				var emKey = String(sess.user.email || (prof && prof.email) || '').trim().toLowerCase();
				if (emKey) {
					av = cleanAvatarUrl(localStorage.getItem('ts-avatar:' + emKey) || '');
				}
			}
		}
	} catch (e) { }

	if (!av) {
		var initials = 'TS';
		if (hasLoggedUser && fullName) {
			var parts = String(fullName).trim().split(/\s+/).filter(Boolean);
			initials = parts.length >= 2
				? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
				: String(parts[0] || 'TS').slice(0, 2).toUpperCase();
		}
		var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">'
			+ '<rect width="80" height="80" rx="40" fill="#2eb872"/>'
			+ '<text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" '
			+ 'fill="#ffffff" font-family="Poppins,Arial,sans-serif" font-size="30" font-weight="700">'
			+ initials + '</text></svg>';
		av = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
	}

	imgs.forEach(function (img) {
		var pic = img.closest('picture');
		if (pic) {
			pic.querySelectorAll('source').forEach(function (srcEl) {
				srcEl.remove();
			});
		}
		img.classList.remove('lazy');
		img.setAttribute('data-src', av);
		img.setAttribute('data-ll-status', 'loaded');
		img.src = av;
	});
}

window.syncHeaderUserAvatars = syncHeaderUserAvatars;
window.addEventListener('ts:auth-synced', syncHeaderUserAvatars);
window.addEventListener('ts:profile-updated', syncHeaderUserAvatars);
window.addEventListener('pageshow', syncHeaderUserAvatars);
window.addEventListener('storage', function (e) {
	if (!e || e.key === 'tamansatwa:authSession' || e.key === 'ts-profile-data' || (e.key && e.key.indexOf('ts-avatar:') === 0)) {
		syncHeaderUserAvatars();
	}
});

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', function () {
		initPageSwipers();
		syncHeaderUserAvatars();
	});
} else {
	initPageSwipers();
	syncHeaderUserAvatars();
}

window.addEventListener('load', patchAllSwiperLinkNavigation);
schedulePetSpotSwiperInit();

(function initNativeViewTransitions() {
	var TAB_PAGES = ['/', '/index.html', '/toko.html', '/mytransaction.html', '/user.html'];
	var DIR_KEY = 'ts:navTransitionDir';

	function normalizePage(urlStr) {
		try {
			var u = new URL(urlStr, window.location.href);
			var p = u.pathname.replace(/^\/apps\/storefront/, '') || '/';
			return p === '' ? '/' : p;
		} catch (e) {
			return '/';
		}
	}

	function isTabPage(path) {
		return TAB_PAGES.indexOf(path) !== -1;
	}

	function computeDirection(fromPath, toPath, navType) {
		if (navType === 'traverse') {
			return isTabPage(fromPath) && isTabPage(toPath) ? 'tab' : 'backward';
		}
		if (isTabPage(fromPath) && isTabPage(toPath)) {
			return 'tab';
		}
		if (isTabPage(toPath) && !isTabPage(fromPath)) {
			return 'backward';
		}
		return 'forward';
	}

	document.addEventListener('click', function (e) {
		var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
		if (!link) return;
		var href = link.getAttribute('href') || '';
		if (!href || href.charAt(0) === '#' || link.target === '_blank' || /^javascript:/i.test(href)) return;
		try {
			var dest = new URL(href, window.location.href);
			if (dest.origin !== window.location.origin) return;
			var fromPath = normalizePage(window.location.href);
			var toPath = normalizePage(dest.href);
			var isBackLink = Boolean(link.closest('.un-header-back, .kr-back, [class*="back"]') || /kembali/i.test(link.getAttribute('aria-label') || ''));
			var dir = isBackLink ? 'backward' : computeDirection(fromPath, toPath, 'push');
			sessionStorage.setItem(DIR_KEY, dir);
		} catch (err) { }
	}, true);

	window.addEventListener('pagereveal', function (e) {
		if (!e || !e.viewTransition || !e.viewTransition.types) return;
		var dir = 'forward';
		try {
			var stored = sessionStorage.getItem(DIR_KEY);
			sessionStorage.removeItem(DIR_KEY);
			if (window.navigation && window.navigation.activation) {
				var act = window.navigation.activation;
				var fromUrl = act.from && act.from.url ? act.from.url : '';
				var toUrl = act.entry && act.entry.url ? act.entry.url : window.location.href;
				dir = computeDirection(normalizePage(fromUrl), normalizePage(toUrl), act.navigationType);
				if (stored === 'backward' && dir === 'forward') {
					dir = 'backward';
				}
			} else if (stored) {
				dir = stored;
			}
		} catch (err) { }
		e.viewTransition.types.add(dir);
	});
})();

window.renderTsSkeletonCards = function (container, count) {
	if (!container) return;
	var n = count || 4;
	var html = '';
	for (var i = 0; i < n; i++) {
		html += '<div class="ts-skeleton-card" aria-hidden="true">' +
			'<div class="ts-skeleton ts-skeleton-img"></div>' +
			'<div class="ts-skeleton ts-skeleton-line"></div>' +
			'<div class="ts-skeleton ts-skeleton-line is-short"></div>' +
		'</div>';
	}
	container.innerHTML = html;
};

(function initBottomSheetSwipeClose() {
	var startY = 0;
	var currentY = 0;
	var activeSheet = null;
	var activeModal = null;

	document.addEventListener('touchstart', function (e) {
		if (!e.touches || e.touches.length !== 1) return;
		var target = e.target;
		var modal = target && target.closest ? target.closest('.modal.transition-bottom.show') : null;
		if (!modal) return;
		var sheet = modal.querySelector('.modal-content');
		if (!sheet) return;
		var body = sheet.querySelector('.modal-body');
		var isHandleOrHeader = Boolean(target.closest('.ts-filter-sheet-handle, .modal-header'));
		if (!isHandleOrHeader && body && body.scrollTop > 4) return;
		activeModal = modal;
		activeSheet = sheet;
		startY = e.touches[0].clientY;
		currentY = 0;
		activeSheet.style.transition = 'none';
	}, { passive: true });

	document.addEventListener('touchmove', function (e) {
		if (!activeSheet || !e.touches || e.touches.length !== 1) return;
		var dy = e.touches[0].clientY - startY;
		if (dy <= 0) {
			currentY = 0;
			activeSheet.style.transform = '';
			return;
		}
		currentY = dy;
		activeSheet.style.transform = 'translateY(' + Math.min(dy, 260) + 'px)';
	}, { passive: true });

	document.addEventListener('touchend', function () {
		if (!activeSheet) return;
		var sheet = activeSheet;
		var modal = activeModal;
		var dy = currentY;
		activeSheet = null;
		activeModal = null;
		currentY = 0;
		sheet.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
		if (dy > 80 && modal) {
			sheet.style.transform = 'translateY(100%)';
			setTimeout(function () {
				var closeBtn = modal.querySelector('[data-bs-dismiss="modal"]');
				if (closeBtn) {
					closeBtn.click();
				} else if (window.bootstrap && window.bootstrap.Modal) {
					var inst = window.bootstrap.Modal.getInstance(modal);
					if (inst) inst.hide();
				}
				sheet.style.transition = '';
				sheet.style.transform = '';
			}, 160);
		} else {
			sheet.style.transform = '';
			setTimeout(function () {
				sheet.style.transition = '';
			}, 230);
		}
	}, { passive: true });
})();