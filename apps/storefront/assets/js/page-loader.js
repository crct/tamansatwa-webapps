(function () {
    var el = document.querySelector('.loader-page-lottie[data-lottie]');
    if (!el) {
        return;
    }

    var lottiePath = el.dataset.lottie;
    var lottieSrc = 'https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js';
    var loaderGreen = '#2eb872';

    function applyLoaderGreen(container) {
        var svg = container.querySelector('svg');
        if (!svg) {
            return;
        }

        svg.querySelectorAll('path, line, polyline, circle, ellipse, rect, polygon').forEach(function (node) {
            var stroke = node.getAttribute('stroke');
            var style = node.getAttribute('style') || '';

            if (stroke && stroke !== 'none') {
                node.setAttribute('stroke', loaderGreen);
            } else if (/stroke\s*:/i.test(style)) {
                node.setAttribute('style', style.replace(/stroke\s*:\s*[^;]+/gi, 'stroke:' + loaderGreen));
            }

            var fill = node.getAttribute('fill');
            if (fill && fill !== 'none' && fill !== 'transparent') {
                node.setAttribute('fill', loaderGreen);
            } else if (/fill\s*:/i.test(style)) {
                node.setAttribute('style', style.replace(/fill\s*:\s*[^;]+/gi, 'fill:' + loaderGreen));
            }
        });
    }

    function initLoaderLottie() {
        if (typeof lottie === 'undefined' || el.dataset.lottieLoaded === 'true') {
            return;
        }

        el.dataset.lottieLoaded = 'true';
        var anim = lottie.loadAnimation({
            container: el,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            path: lottiePath
        });

        anim.addEventListener('DOMLoaded', function () {
            applyLoaderGreen(el);
        });
    }

    function loadLottieScript(callback) {
        if (typeof lottie !== 'undefined') {
            callback();
            return;
        }

        var existing = document.querySelector('script[data-page-loader-lottie]');
        if (existing) {
            existing.addEventListener('load', callback);
            return;
        }

        var script = document.createElement('script');
        script.src = lottieSrc;
        script.setAttribute('data-page-loader-lottie', 'true');
        script.onload = callback;
        document.head.appendChild(script);
    }

    loadLottieScript(initLoaderLottie);
})();
