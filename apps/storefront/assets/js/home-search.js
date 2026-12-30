(function () {
    'use strict';

    var searchHeader = document.querySelector('.main-search-header');
    if (!searchHeader) return;

    var input = searchHeader.querySelector('input[type="search"]');
    var iconBtn = searchHeader.querySelector('.icon');

    function goToSearch(extraParams) {
        var params = new URLSearchParams();
        var q = input ? (input.value || '').trim() : '';
        if (q) params.set('q', q);

        if (extraParams) {
            if (extraParams.cat) params.set('cat', extraParams.cat);
            if (extraParams.city) params.set('city', extraParams.city);
            if (extraParams.min_price !== undefined && extraParams.min_price !== '') {
                params.set('min_price', String(extraParams.min_price));
            }
            if (extraParams.max_price !== undefined && extraParams.max_price !== '') {
                params.set('max_price', String(extraParams.max_price));
            }
        }

        var qs = params.toString();
        window.location.href = 'search.html' + (qs ? '?' + qs : '');
    }

    if (input) {
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                goToSearch();
            }
        });
        input.addEventListener('search', function () {
            if ((input.value || '').trim()) {
                goToSearch();
            }
        });
    }

    if (iconBtn) {
        iconBtn.style.cursor = 'pointer';
        iconBtn.addEventListener('click', function (e) {
            e.preventDefault();
            goToSearch();
        });
    }

    document.addEventListener('tamansatwa:filterapply', function (e) {
        var detail = (e && e.detail) || {};
        var cats = Array.isArray(detail.categories) ? detail.categories : [];
        var city = detail.locationValue && detail.locationValue !== 'nearby'
            ? detail.locationValue
            : (detail.location || '');
        goToSearch({
            cat: cats.join(','),
            city: city,
            min_price: detail.priceMin,
            max_price: detail.priceMax
        });
    });
})();
