(function (window) {
    'use strict';

    var CART_KEY = 'tamansatwaCart';
    var LEGACY_CART_KEY = 'pelnigoCart';
    var SECURE_FEE = 5000;
    var USER_AVATAR = 'images/avatar/11.jpg';
    var USER_AVATAR_WEBP = 'images/avatar/11.webp';
    var PAYMENT_METHODS = {
        qris: 'QRIS',
        transfer_bank: 'Transfer Bank',
        gopay: 'Gopay',
        dana: 'Dana',
        shopeepay: 'ShopeePay'
    };

    function normalizeRestaurantLogo(logo) {
        if (!logo || logo.indexOf('logo-halal') !== -1) {
            return USER_AVATAR;
        }
        return logo;
    }

    function applyUserAvatar(logoEl) {
        if (!logoEl || logoEl.tagName !== 'IMG') {
            return;
        }
        logoEl.setAttribute('src', USER_AVATAR);
        var sourceEl = logoEl.previousElementSibling;
        if (sourceEl && sourceEl.tagName === 'SOURCE') {
            sourceEl.setAttribute('srcset', USER_AVATAR_WEBP);
        }
    }

    function migrateCart(cart) {
        if (!cart) {
            return cart;
        }
        if (cart.restaurant && cart.restaurant.logo) {
            cart.restaurant.logo = normalizeRestaurantLogo(cart.restaurant.logo);
        }
        if (!cart.paymentMethod || cart.paymentMethod === 'Virtual Account BCA') {
            cart.paymentMethod = PAYMENT_METHODS.qris;
        }
        return cart;
    }

    function parsePrice(priceText) {
        if (!priceText) return 0;
        var priceStr = priceText.replace(/Rp\.?/gi, '').replace(/\s/g, '');
        if (priceStr.indexOf('-') !== -1) {
            priceStr = priceStr.split('-')[0];
        }
        return parseInt(priceStr.replace(/\./g, ''), 10) || 0;
    }

    function formatPrice(price) {
        return 'Rp. ' + price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    function slugify(text) {
        return (text || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function generateOrderId() {
        return String(Math.floor(100000000 + Math.random() * 900000000));
    }

    function formatOrderDate(date) {
        var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return date.getDate() + ' ' + months[date.getMonth()] + ' ' + date.getFullYear();
    }

    function getCart() {
        try {
            var raw = localStorage.getItem(CART_KEY);
            if (!raw) {
                raw = localStorage.getItem(LEGACY_CART_KEY);
                if (raw) {
                    localStorage.setItem(CART_KEY, raw);
                    localStorage.removeItem(LEGACY_CART_KEY);
                }
            }
            if (!raw) {
                return null;
            }
            var cart = migrateCart(JSON.parse(raw));
            setCart(cart);
            return cart;
        } catch (error) {
            return null;
        }
    }

    function setCart(cart) {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    }

    function getRestaurantInfo() {
        var profile = document.querySelector('.un-creator-ptofile');
        var nameEl = profile && profile.querySelector('.text-user-creator h3');
        var logoEl = profile && profile.querySelector('.text-user-creator .user-img img');
        var name = nameEl ? nameEl.textContent.replace(/\s+/g, ' ').trim() : 'Toko TAMANSATWA';
        var logo = normalizeRestaurantLogo(logoEl ? logoEl.getAttribute('src') : USER_AVATAR);
        var source = window.location.pathname.split('/').pop() || 'toko.html';

        return {
            name: name,
            logo: logo,
            source: source
        };
    }

    function collectItemsFromOrderPage() {
        var items = [];

        document.querySelectorAll('.item-sm-card-iklan').forEach(function (itemCard) {
            var qtyElement = itemCard.querySelector('.qty-value');
            var titleElement = itemCard.querySelector('.title-menu');
            var priceElement = itemCard.querySelector('.card-price .text-red');
            var imageElement = itemCard.querySelector('.cover-iklan img');

            if (!qtyElement || !titleElement || !priceElement) {
                return;
            }

            var qty = parseInt(qtyElement.textContent, 10) || 0;
            if (qty <= 0) {
                return;
            }

            var name = titleElement.textContent.trim();
            var price = parsePrice(priceElement.textContent.trim());
            var image = imageElement ? imageElement.getAttribute('src') : '';

            items.push({
                id: slugify(name),
                name: name,
                image: image,
                price: price,
                qty: qty
            });
        });

        return items;
    }

    function getCartTotals(cart) {
        var subtotal = 0;
        var itemCount = 0;

        (cart.items || []).forEach(function (item) {
            subtotal += item.price * item.qty;
            itemCount += item.qty;
        });

        var shippingFee = Number(cart.shippingFee) || 0;
        var secureFee = cart.secureTransaction ? SECURE_FEE : 0;
        var platformFee = 0;
        var total = subtotal + shippingFee + secureFee + platformFee;

        return {
            subtotal: subtotal,
            shippingFee: shippingFee,
            shippingLabel: cart.shippingLabel || 'Ambil di Toko',
            subtotalWithShipping: subtotal + shippingFee,
            itemCount: itemCount,
            secureFee: secureFee,
            platformFee: platformFee,
            total: total
        };
    }

    function saveFromOrderPage() {
        var items = collectItemsFromOrderPage();
        var existing = getCart() || {};
        var cart = {
            restaurant: getRestaurantInfo(),
            orderId: existing.orderId || generateOrderId(),
            createdAt: existing.createdAt || new Date().toISOString(),
            items: items,
            secureTransaction: !!existing.secureTransaction,
            paymentMethod: existing.paymentMethod || PAYMENT_METHODS.qris
        };

        setCart(cart);
        if (cart && cart.restaurant && cart.restaurant.source === 'mytransaction.html') {
            var tokoSynced = cart.items.map(function (it) {
                return {
                    id: it.id,
                    title: it.name,
                    price: it.price,
                    image: it.image,
                    location: it.location || 'Jakarta',
                    qty: it.qty
                };
            });
            localStorage.setItem('tamansatwa:tokoCart', JSON.stringify(tokoSynced));
            if (window.TamansatwaCart && typeof window.TamansatwaCart.syncBadge === 'function') {
                window.TamansatwaCart.syncBadge();
            }
        }
        return cart;
    }

    function setShippingMethod(method, fee, label) {
        var cart = getCart();
        if (!cart) {
            return null;
        }
        cart.shippingMethod = method || 'pickup';
        cart.shippingFee = Number(fee) || 0;
        cart.shippingLabel = label || 'Ambil di Toko';
        setCart(cart);
        return cart;
    }

    function updateCartItemQty(itemId, qty) {
        var cart = getCart();
        if (!cart || !cart.items) {
            return null;
        }

        cart.items = cart.items
            .map(function (item) {
                if (item.id === itemId) {
                    return Object.assign({}, item, { qty: qty });
                }
                return item;
            })
            .filter(function (item) {
                return item.qty > 0;
            });

        setCart(cart);
        if (cart && cart.restaurant && cart.restaurant.source === 'mytransaction.html') {
            var tokoSynced = cart.items.map(function (it) {
                return {
                    id: it.id,
                    title: it.name,
                    price: it.price,
                    image: it.image,
                    location: it.location || 'Jakarta',
                    qty: it.qty
                };
            });
            localStorage.setItem('tamansatwa:tokoCart', JSON.stringify(tokoSynced));
            if (window.TamansatwaCart && typeof window.TamansatwaCart.syncBadge === 'function') {
                window.TamansatwaCart.syncBadge();
            }
        }
        return cart;
    }

    function setShippingMethod(method, fee, label) {
        var cart = getCart();
        if (!cart) {
            return null;
        }
        cart.shippingMethod = method || 'pickup';
        cart.shippingFee = Number(fee) || 0;
        cart.shippingLabel = label || 'Ambil di Toko';
        setCart(cart);
        return cart;
    }

    function setSecureTransaction(enabled) {
        var cart = getCart();
        if (!cart) {
            return null;
        }
        cart.secureTransaction = !!enabled;
        setCart(cart);
        if (cart && cart.restaurant && cart.restaurant.source === 'mytransaction.html') {
            var tokoSynced = cart.items.map(function (it) {
                return {
                    id: it.id,
                    title: it.name,
                    price: it.price,
                    image: it.image,
                    location: it.location || 'Jakarta',
                    qty: it.qty
                };
            });
            localStorage.setItem('tamansatwa:tokoCart', JSON.stringify(tokoSynced));
            if (window.TamansatwaCart && typeof window.TamansatwaCart.syncBadge === 'function') {
                window.TamansatwaCart.syncBadge();
            }
        }
        return cart;
    }

    function setShippingMethod(method, fee, label) {
        var cart = getCart();
        if (!cart) {
            return null;
        }
        cart.shippingMethod = method || 'pickup';
        cart.shippingFee = Number(fee) || 0;
        cart.shippingLabel = label || 'Ambil di Toko';
        setCart(cart);
        return cart;
    }

    function getPaymentMethodKey(label) {
        var keys = Object.keys(PAYMENT_METHODS);
        for (var i = 0; i < keys.length; i++) {
            if (PAYMENT_METHODS[keys[i]] === label) {
                return keys[i];
            }
        }
        return 'qris';
    }

    function getPaymentMethodDisplayLabel(label) {
        var methodLabel = label || PAYMENT_METHODS.qris;
        return 'Pembayaran via ' + methodLabel;
    }

    var PAYMENT_METHOD_ICONS = {
        qris: { type: 'img', src: 'images/logo-qris.svg', alt: 'QRIS' },
        transfer_bank: { type: 'img', src: 'images/logo-bca.svg', alt: 'BCA' },
        gopay: { type: 'img', src: 'images/logo-gopay.svg', alt: 'GoPay' },
        dana: { type: 'img', src: 'images/logo-dana.svg', alt: 'DANA' },
        shopeepay: { type: 'img', src: 'images/logo-shopeepay.svg', alt: 'ShopeePay' }
    };

    function renderPaymentIconHtml(methodKey) {
        var spec = PAYMENT_METHOD_ICONS[methodKey] || PAYMENT_METHOD_ICONS.qris;
        if (spec.type === 'img') {
            return '<img src="' + spec.src + '" alt="' + spec.alt + '">';
        }
        return '<i class="' + spec.cls + '" aria-hidden="true"></i>';
    }

    function updatePaymentMethodUI(label) {
        var methodLabel = label || PAYMENT_METHODS.qris;
        var methodKey = getPaymentMethodKey(methodLabel);
        var spec = PAYMENT_METHOD_ICONS[methodKey] || PAYMENT_METHOD_ICONS.qris;
        var detailEl = document.getElementById('detailPaymentMethod');
        var mainLabelEl = document.getElementById('payment-method-label');
        var selectEl = document.getElementById('payment-method-select');
        var mainRadio = document.getElementById('payment-method-qris');
        var iconBoxEl = document.getElementById('payment-method-icon-box');
        var triggerIconEl = document.getElementById('pmTriggerIcon');
        var triggerLabelEl = document.getElementById('pmTriggerLabel');

        if (detailEl) detailEl.textContent = methodLabel;
        if (mainLabelEl) mainLabelEl.textContent = getPaymentMethodDisplayLabel(methodLabel);
        if (selectEl) {
            selectEl.value = PAYMENT_METHODS[methodKey] ? methodKey : 'qris';
        }
        if (mainRadio) mainRadio.checked = true;
        if (iconBoxEl) {
            iconBoxEl.classList.toggle('has-logo', spec.type === 'img');
            iconBoxEl.innerHTML = renderPaymentIconHtml(methodKey);
        }
        if (triggerIconEl) {
            triggerIconEl.classList.toggle('is-glyph', spec.type !== 'img');
            triggerIconEl.innerHTML = renderPaymentIconHtml(methodKey);
        }
        if (triggerLabelEl) {
            triggerLabelEl.textContent = methodLabel;
        }
        document.querySelectorAll('.pm-dropdown-item').forEach(function (item) {
            item.classList.toggle('is-active', item.getAttribute('data-pm-value') === methodKey);
        });
    }

    function setPaymentMethod(methodKey) {
        var cart = getCart() || { items: [], restaurant: {} };
        cart.paymentMethod = PAYMENT_METHODS[methodKey] || PAYMENT_METHODS.qris;
        setCart(cart);
        updatePaymentMethodUI(cart.paymentMethod);
        return cart;
    }

    function initPaymentMethodSelector() {
        var selectEl = document.getElementById('payment-method-select');
        var cart = getCart();
        var currentLabel = (cart && cart.paymentMethod) || PAYMENT_METHODS.qris;

        updatePaymentMethodUI(currentLabel);

        if (selectEl) {
            selectEl.addEventListener('change', function () {
                setPaymentMethod(selectEl.value);
            });
        }

        var dropdownEl = document.getElementById('pmDropdown');
        var dropdownTrigger = document.getElementById('pmDropdownTrigger');
        var dropdownMenu = document.getElementById('pmDropdownMenu');

        if (dropdownEl && dropdownTrigger && dropdownMenu) {
            dropdownTrigger.addEventListener('click', function (event) {
                event.stopPropagation();
                var nextOpen = dropdownMenu.hidden;
                dropdownMenu.hidden = !nextOpen;
                dropdownTrigger.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
            });

            dropdownMenu.querySelectorAll('.pm-dropdown-item').forEach(function (item) {
                item.addEventListener('click', function (event) {
                    event.stopPropagation();
                    var val = item.getAttribute('data-pm-value') || 'qris';
                    setPaymentMethod(val);
                    dropdownMenu.hidden = true;
                    dropdownTrigger.setAttribute('aria-expanded', 'false');
                });
            });

            document.addEventListener('click', function (event) {
                if (!dropdownEl.contains(event.target)) {
                    dropdownMenu.hidden = true;
                    dropdownTrigger.setAttribute('aria-expanded', 'false');
                }
            });
        }

        document.querySelectorAll('input[name="payment-method-modal"]').forEach(function (input) {
            input.addEventListener('change', function () {
                if (input.checked) {
                    setPaymentMethod(input.value);
                }
            });
        });
    }

    function renderPaymentPage() {
        var cart = getCart();
        var itemsContainer = document.getElementById('payment-cart-items');
        var orderCard = document.getElementById('payment-order-card');

        if (!itemsContainer || !orderCard) {
            return;
        }

        if (!cart || !cart.items || !cart.items.length) {
            var emptyBackHref = 'toko.html';
            var emptyBackLink = document.getElementById('payment-back-link');
            if (emptyBackLink) {
                emptyBackLink.setAttribute('href', 'toko.html');
            }
            orderCard.innerHTML = [
                '<div class="body-card text-center padding-y-30">',
                '  <h4 class="mb-2">Keranjang Kosong</h4>',
                '  <p class="text-secondary mb-3">Belum ada produk yang dipilih.</p>',
                '  <a href="' + emptyBackHref + '" class="btn btn-sm-arrow bg-grad rounded-pill">Belanja di Toko</a>',
                '</div>'
            ].join('');
            updatePaymentAmounts({ subtotal: 0, itemCount: 0, secureFee: 0, platformFee: 0, total: 0 });
            return;
        }

        var restaurant = cart.restaurant || {};
        var nameEl = document.getElementById('payment-restaurant-name');
        var orderIdEl = document.getElementById('payment-order-id');
        var orderDateEl = document.getElementById('payment-order-date');
        var backLink = document.getElementById('payment-back-link');

        if (nameEl) nameEl.textContent = restaurant.name || 'Toko TAMANSATWA';
        var logoEl = document.getElementById('payment-restaurant-logo');
        if (logoEl && (restaurant.source === 'mytransaction.html' || restaurant.name === 'TAMANSATWA OFC')) {
            logoEl.outerHTML = '<span id="payment-restaurant-logo" class="payment-toko-avatar-wrap"><img class="payment-toko-avatar" src="images/avatar/avatar-tamansatwa.svg?v=2" alt="TAMANSATWA OFC"></span>';
        } else {
            applyUserAvatar(logoEl);
        }
        if (orderIdEl) orderIdEl.textContent = cart.orderId || generateOrderId();
        if (orderDateEl) {
            orderDateEl.textContent = formatOrderDate(new Date(cart.createdAt || Date.now()));
        }
        if (backLink && restaurant.source) {
            backLink.setAttribute('href', restaurant.source);
        }

        function escapeHtml(str) {
            return String(str == null ? '' : str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function safeUrl(raw) {
            var val = String(raw || '').trim();
            if (!val) return '';
            if (/^\s*(javascript|vbscript|file):/i.test(val)) return '';
            return val;
        }

        itemsContainer.innerHTML = '<div class="mt-toko-cart-list">' + cart.items.map(function (item) {
            var safeId = escapeHtml(item.id);
            var safeImg = escapeHtml(safeUrl(item.image));
            var safeName = escapeHtml(item.name);
            return [
                '<div class="mt-toko-cart-item" data-item-id="' + safeId + '">',
                '  <img class="mt-toko-cart-thumb" src="' + safeImg + '" alt="' + safeName + '">',
                '  <div class="mt-toko-cart-info">',
                '    <span class="mt-toko-cart-title">' + safeName + '</span>',
                '    <div class="mt-toko-cart-price-row">',
                '      <p class="mt-toko-cart-unit-price">' + formatPrice(item.price) + ' &times; ' + Number(item.qty || 0) + '</p>',
                '      <p class="mt-toko-cart-subtotal">' + formatPrice(item.price * item.qty) + '</p>',
                '    </div>',
                '  </div>',
                '</div>'
            ].join('\n');
        }).join('\n') + '</div>';

        if (window.TSLazyLoad) {
            window.TSLazyLoad.update();
        }

        var secureCheckbox = document.getElementById('secure-transaction-check');
        if (secureCheckbox) {
            secureCheckbox.checked = !!cart.secureTransaction;
        }

        var shippingMethod = cart.shippingMethod || 'pickup';
        document.querySelectorAll('input[name="payment-shipping"]').forEach(function (radio) {
            radio.checked = radio.value === shippingMethod;
        });

        updatePaymentAmounts(getCartTotals(cart));
        updatePaymentMethodUI(cart.paymentMethod);
        bindPaymentQtyControls();
    }

    function updatePaymentAmounts(totals) {
        var subtotalText = formatPrice(totals.subtotal);
        var shippingText = formatPrice(totals.shippingFee || 0);
        var subtotalWithShippingText = formatPrice(totals.subtotalWithShipping != null ? totals.subtotalWithShipping : totals.subtotal);
        var totalText = formatPrice(totals.total);
        var secureText = formatPrice(totals.secureFee);

        var mappings = [
            ['totalOrderAmount', subtotalText],
            ['shippingSubtotalAmount', subtotalText],
            ['shippingFeeAmount', shippingText],
            ['shippingGrandAmount', subtotalWithShippingText],
            ['detailTotalOrder', subtotalText],
            ['detailShippingFee', shippingText],
            ['detailSecureFee', secureText],
            ['detailPlatformFee', formatPrice(totals.platformFee)],
            ['detailTotalPayment', totalText],
            ['footerTotalPayment', totalText],
            ['paymentMethodAmount', totalText]
        ];

        var shippingLabelEl = document.getElementById('shippingSelectedLabel');
        if (shippingLabelEl) {
            shippingLabelEl.textContent = totals.shippingLabel || 'Ambil di Toko';
        }

        mappings.forEach(function (entry) {
            var el = document.getElementById(entry[0]);
            if (el) {
                el.textContent = entry[1];
            }
        });

        var footerCount = document.getElementById('footerItemCount');
        if (footerCount) {
            footerCount.textContent = totals.itemCount;
        }
    }

    function bindPaymentQtyControls() {
        document.querySelectorAll('#payment-cart-items .btn-qty-increment').forEach(function (btn) {
            btn.onclick = function (e) {
                e.preventDefault();
                var card = btn.closest('.payment-cart-item');
                var itemId = card && card.getAttribute('data-item-id');
                var qtyEl = card && card.querySelector('.qty-value');
                if (!itemId || !qtyEl) return;
                var nextQty = (parseInt(qtyEl.textContent, 10) || 0) + 1;
                updateCartItemQty(itemId, nextQty);
                renderPaymentPage();
            };
        });

        document.querySelectorAll('#payment-cart-items .btn-qty-decrement').forEach(function (btn) {
            btn.onclick = function (e) {
                e.preventDefault();
                var card = btn.closest('.payment-cart-item');
                var itemId = card && card.getAttribute('data-item-id');
                var qtyEl = card && card.querySelector('.qty-value');
                if (!itemId || !qtyEl) return;
                var nextQty = (parseInt(qtyEl.textContent, 10) || 0) - 1;
                if (nextQty < 0) return;
                updateCartItemQty(itemId, nextQty);
                renderPaymentPage();
            };
        });
    }

    function initOrderPage() {
        var orderNowBtn = document.getElementById('order-now-btn');

        function refreshTotals() {
            var totalItems = 0;
            var totalPrice = 0;

            document.querySelectorAll('.item-sm-card-iklan').forEach(function (itemCard) {
                var qtyElement = itemCard.querySelector('.qty-value');
                var priceElement = itemCard.querySelector('.card-price .text-red');

                if (!qtyElement || !priceElement) return;

                var quantity = parseInt(qtyElement.textContent, 10) || 0;
                var price = parsePrice(priceElement.textContent.trim());

                if (quantity > 0) {
                    totalItems += quantity;
                    totalPrice += price * quantity;
                }
            });

            var totalItemsElement = document.getElementById('total-items');
            var totalPriceElement = document.getElementById('total-price');

            if (totalItemsElement) totalItemsElement.textContent = totalItems;
            if (totalPriceElement) totalPriceElement.textContent = formatPrice(totalPrice);

            saveFromOrderPage();
        }

        document.querySelectorAll('.btn-qty-increment').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                var qtyElement = btn.closest('.input-qty-cart').querySelector('.qty-value');
                if (!qtyElement) return;
                qtyElement.textContent = (parseInt(qtyElement.textContent, 10) || 0) + 1;
                refreshTotals();
            });
        });

        document.querySelectorAll('.btn-qty-decrement').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                var qtyElement = btn.closest('.input-qty-cart').querySelector('.qty-value');
                if (!qtyElement) return;
                var currentValue = parseInt(qtyElement.textContent, 10) || 0;
                if (currentValue > 0) {
                    qtyElement.textContent = currentValue - 1;
                    refreshTotals();
                }
            });
        });

        if (orderNowBtn) {
            orderNowBtn.addEventListener('click', function (e) {
                var cart = saveFromOrderPage();
                if (!cart.items.length) {
                    e.preventDefault();
                    if (window.TSToast) {
                        window.TSToast.warning('Keranjang kosong', 'Pilih minimal 1 menu sebelum checkout.');
                    }
                }
            });
        }

        refreshTotals();
    }

    function initPaymentPage() {
        applyUserAvatar(document.getElementById('payment-restaurant-logo'));
        renderPaymentPage();
        initPaymentMethodSelector();

        var secureCheckbox = document.getElementById('secure-transaction-check');
        if (secureCheckbox) {
            secureCheckbox.addEventListener('change', function () {
                setSecureTransaction(secureCheckbox.checked);
                var cart = getCart();
                if (cart) {
                    updatePaymentAmounts(getCartTotals(cart));
                }
            });
        }

        document.querySelectorAll('input[name="payment-shipping"]').forEach(function (radio) {
            radio.addEventListener('change', function () {
                if (!radio.checked) return;
                var updated = setShippingMethod(
                    radio.value,
                    radio.getAttribute('data-shipping-fee'),
                    radio.getAttribute('data-shipping-label')
                );
                if (updated) {
                    updatePaymentAmounts(getCartTotals(updated));
                }
            });
        });
    }

    window.PelnigoCart = {
        parsePrice: parsePrice,
        formatPrice: formatPrice,
        getCart: getCart,
        setCart: setCart,
        saveFromOrderPage: saveFromOrderPage,
        renderPaymentPage: renderPaymentPage,
        initOrderPage: initOrderPage,
        initPaymentPage: initPaymentPage
    };

    document.addEventListener('DOMContentLoaded', function () {
        if (document.getElementById('payment-cart-items')) {
            initPaymentPage();
        } else if (document.getElementById('total-items') && document.querySelector('.item-sm-card-iklan')) {
            initOrderPage();
        }
    });

    window.addEventListener('pageshow', function (event) {
        if (event.persisted && document.getElementById('payment-cart-items')) {
            renderPaymentPage();
        }
    });
})(window);
