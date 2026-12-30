/**
 * TAMANSATWA lazy load — vanilla-lazyload (CDN)
 * https://github.com/verlok/vanilla-lazyload
 */
(function () {
    'use strict';

    var LAZY_CLASS = 'lazy';
    var instance = null;

    function init() {
        if (typeof LazyLoad === 'undefined') {
            return null;
        }

        if (instance) {
            return instance;
        }

        instance = new LazyLoad({
            elements_selector: '.' + LAZY_CLASS,
            threshold: 200,
            callback_loaded: function (el) {
                el.classList.add('loaded');
                var picture = el.closest('picture');
                if (picture) {
                    picture.classList.add('loaded');
                }
            }
        });

        bindSwiperUpdates();
        return instance;
    }

    function bindSwiperUpdates() {
        document.addEventListener('slideChange', function () {
            update();
        });

        if (typeof MutationObserver === 'undefined') {
            return;
        }

        var observer = new MutationObserver(function (mutations) {
            var shouldUpdate = mutations.some(function (mutation) {
                return mutation.addedNodes.length > 0;
            });

            if (shouldUpdate) {
                update();
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    function update() {
        if (instance) {
            instance.update();
        }
    }

    window.TSLazyLoad = {
        init: init,
        update: update,
        getInstance: function () {
            return instance;
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
