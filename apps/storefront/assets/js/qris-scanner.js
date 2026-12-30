(function (window) {
    'use strict';

    var scanStream = null;
    var scanAnimationId = null;
    var scanHandled = false;

    function isQrisSelected() {
        var select = document.getElementById('payment-method-select');
        var detail = document.getElementById('detailPaymentMethod');
        if (select && select.value === 'qris') {
            return true;
        }
        return detail && detail.textContent.trim() === 'QRIS';
    }

    function getPaymentTotalText() {
        var totalEl = document.getElementById('footerTotalPayment') || document.getElementById('detailTotalPayment');
        return totalEl ? totalEl.textContent.trim() : 'Rp. 0';
    }

    function hasCartItems() {
        if (window.PelnigoCart && typeof window.PelnigoCart.getCart === 'function') {
            var cart = window.PelnigoCart.getCart();
            return !!(cart && cart.items && cart.items.length);
        }
        return document.querySelectorAll('.payment-cart-item').length > 0;
    }

    function setScannerMessage(message, isError) {
        var messageEl = document.getElementById('qris-scanner-message');
        if (!messageEl) {
            return;
        }
        messageEl.textContent = message;
        messageEl.classList.toggle('is-error', !!isError);
    }

    function stopQrisScanner() {
        scanHandled = false;
        if (scanAnimationId) {
            cancelAnimationFrame(scanAnimationId);
            scanAnimationId = null;
        }
        if (scanStream) {
            scanStream.getTracks().forEach(function (track) {
                track.stop();
            });
            scanStream = null;
        }
        var video = document.getElementById('qris-camera-video');
        if (video) {
            video.srcObject = null;
        }
    }

    function showPaymentSuccessModal() {
        var successEl = document.getElementById('mdllAddETH');
        if (!successEl || typeof bootstrap === 'undefined') {
            return;
        }
        var modal = bootstrap.Modal.getOrCreateInstance(successEl);
        modal.show();
    }

    function handleScanSuccess() {
        if (scanHandled) {
            return;
        }
        scanHandled = true;
        stopQrisScanner();

        var qrisModalEl = document.getElementById('mdllQrisScan');
        if (qrisModalEl) {
            var qrisModal = bootstrap.Modal.getInstance(qrisModalEl);
            if (qrisModal) {
                qrisModal.hide();
            }
        }

        setTimeout(showPaymentSuccessModal, 250);
    }

    function scanFrame(video, canvas) {
        if (!video || video.readyState !== video.HAVE_ENOUGH_DATA) {
            scanAnimationId = requestAnimationFrame(function () {
                scanFrame(video, canvas);
            });
            return;
        }

        var context = canvas.getContext('2d', { willReadFrequently: true });
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        if (typeof jsQR === 'function') {
            var imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            var code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert'
            });

            if (code && code.data) {
                setScannerMessage('QRIS terdeteksi. Memproses pembayaran...');
                handleScanSuccess();
                return;
            }
        }

        scanAnimationId = requestAnimationFrame(function () {
            scanFrame(video, canvas);
        });
    }

    function startQrisScanner() {
        var video = document.getElementById('qris-camera-video');
        var canvas = document.getElementById('qris-scanner-canvas');
        var amountEl = document.getElementById('qris-scan-amount');

        if (!video || !canvas) {
            return;
        }

        if (amountEl) {
            amountEl.textContent = getPaymentTotalText();
        }

        setScannerMessage('Mengaktifkan kamera...');

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setScannerMessage('Kamera tidak tersedia di perangkat ini.', true);
            return;
        }

        stopQrisScanner();

        navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
                facingMode: { ideal: 'environment' },
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        }).then(function (stream) {
            scanStream = stream;
            video.srcObject = stream;
            video.setAttribute('playsinline', 'true');
            video.muted = true;

            video.onloadedmetadata = function () {
                video.play().then(function () {
                    setScannerMessage('Pindai kode untuk melakukan pembayaran');
                    scanFrame(video, canvas);
                }).catch(function () {
                    setScannerMessage('Gagal menjalankan kamera.', true);
                });
            };
        }).catch(function () {
            setScannerMessage('Izinkan akses kamera untuk scan QRIS.', true);
        });
    }

    function openQrisScannerModal() {
        var modalEl = document.getElementById('mdllQrisScan');
        if (!modalEl || typeof bootstrap === 'undefined') {
            return;
        }
        var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
    }

    function openDefaultPaymentModal() {
        var modalEl = document.getElementById('mdllAddETH');
        if (!modalEl || typeof bootstrap === 'undefined') {
            return;
        }
        var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
    }

    function initQrisScannerModal() {
        var modalEl = document.getElementById('mdllQrisScan');
        if (!modalEl) {
            return;
        }

        modalEl.addEventListener('shown.bs.modal', startQrisScanner);
        modalEl.addEventListener('hidden.bs.modal', stopQrisScanner);
    }

    var STORE_COORDS = { lat: -6.3546, lng: 106.8457 };

    function haversineKm(lat1, lon1, lat2, lon2) {
        var R = 6371;
        var dLat = (lat2 - lat1) * Math.PI / 180;
        var dLon = (lon2 - lon1) * Math.PI / 180;
        var a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
            + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180)
            * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function formatRpLocal(val) {
        return 'Rp. ' + Number(val || 0).toLocaleString('id-ID');
    }

    function updateShippingFeesByLocation(lat, lng) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
            return;
        }
        var km = Math.max(0.5, haversineKm(STORE_COORDS.lat, STORE_COORDS.lng, lat, lng));
        var kmRounded = Math.round(km * 10) / 10;

        var kurirFee = km <= 3 ? 10000 : (10000 + Math.ceil(km - 3) * 2500);
        var gojekFee = km <= 3 ? 18000 : (18000 + Math.ceil(km - 3) * 3000);
        var jneFee = km <= 40 ? 15000 : 22000;

        var feeMap = {
            kurir_toko: kurirFee,
            gojek_instant: gojekFee,
            jne_reguler: jneFee
        };

        Object.keys(feeMap).forEach(function (val) {
            var radio = document.querySelector('input[name="payment-shipping"][value="' + val + '"]');
            if (!radio) return;
            radio.setAttribute('data-shipping-fee', String(feeMap[val]));
            var optionEl = radio.closest('.payment-shipping-option');
            var feeEl = optionEl ? optionEl.querySelector('.payment-shipping-fee') : null;
            if (feeEl) {
                feeEl.textContent = formatRpLocal(feeMap[val]);
            }
        });

        var subtitle = document.getElementById('paymentShippingSubtitle');
        if (subtitle) {
            subtitle.textContent = 'Estimasi jarak ~' + kmRounded + ' km dari TAMANSATWA OFC';
        }

        var checked = document.querySelector('input[name="payment-shipping"]:checked');
        if (checked) {
            checked.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    function hasValidPaymentCoords() {
        var latInput = document.getElementById('paymentRecipientLat');
        var lngInput = document.getElementById('paymentRecipientLng');
        if (!latInput || !lngInput || latInput.value === '' || lngInput.value === '') {
            return false;
        }
        var lat = Number(latInput.value);
        var lng = Number(lngInput.value);
        return Number.isFinite(lat) && Number.isFinite(lng) && (Math.abs(lat) >= 0.0001 || Math.abs(lng) >= 0.0001);
    }

    function openPaymentMapPicker() {
        var btn = document.getElementById('paymentMapOpen');
        if (btn) btn.click();
    }

    function initRecipientForm() {
        var nameInput = document.getElementById('paymentRecipientName');
        var phoneInput = document.getElementById('paymentRecipientPhone');
        var addressInput = document.getElementById('paymentRecipientAddress');
        var noteInput = document.getElementById('paymentRecipientNote');
        var latInput = document.getElementById('paymentRecipientLat');
        var lngInput = document.getElementById('paymentRecipientLng');
        if (!nameInput || !phoneInput) {
            return;
        }

        var saved = window.TokoOrders ? window.TokoOrders.getShippingInfo() : {};
        var prof = (window.TSEditProfilData && typeof window.TSEditProfilData.get === 'function')
            ? window.TSEditProfilData.get()
            : null;
        var hasSavedCoords = saved.lat !== undefined && saved.lng !== undefined &&
            Number.isFinite(Number(saved.lat)) && Number.isFinite(Number(saved.lng)) &&
            (Math.abs(Number(saved.lat)) >= 0.0001 || Math.abs(Number(saved.lng)) >= 0.0001);
        var hasProfCoords = prof && prof.lat !== null && prof.lng !== null &&
            Number.isFinite(Number(prof.lat)) && Number.isFinite(Number(prof.lng)) &&
            (Math.abs(Number(prof.lat)) >= 0.0001 || Math.abs(Number(prof.lng)) >= 0.0001);

        nameInput.value = saved.name || (prof && prof.fullName !== 'Member TAMANSATWA' ? prof.fullName : '') || '';
        phoneInput.value = saved.phone || (prof && prof.phone) || '';
        if (addressInput) addressInput.value = saved.address || (prof && prof.address) || '';
        if (noteInput) noteInput.value = saved.note || (prof && prof.locationNote) || '';

        var activeLat = hasSavedCoords ? Number(saved.lat) : (hasProfCoords ? Number(prof.lat) : null);
        var activeLng = hasSavedCoords ? Number(saved.lng) : (hasProfCoords ? Number(prof.lng) : null);

        if (latInput) latInput.value = activeLat !== null ? String(activeLat) : '';
        if (lngInput) lngInput.value = activeLng !== null ? String(activeLng) : '';
        if (window.TSEditProfilMap && typeof window.TSEditProfilMap.applySavedCoords === 'function') {
            window.TSEditProfilMap.applySavedCoords({ lat: activeLat, lng: activeLng });
        }
        if (activeLat !== null && activeLng !== null) {
            updateShippingFeesByLocation(activeLat, activeLng);
        }

        if (addressInput) {
            addressInput.addEventListener('focus', function () {
                if (!hasValidPaymentCoords()) {
                    addressInput.blur();
                    openPaymentMapPicker();
                }
            });
        }

        document.querySelectorAll('input[name="payment-shipping"]').forEach(function (radio) {
            radio.addEventListener('change', function () {
                if (radio.checked && radio.value !== 'pickup' && !hasValidPaymentCoords()) {
                    if (window.TSToast) {
                        window.TSToast.warning('Pilih titik lokasi', 'Tentukan titik lokasi di peta terlebih dahulu untuk menghitung ongkir.');
                    }
                    openPaymentMapPicker();
                }
            });
        });

        if (phoneInput) {
            phoneInput.addEventListener('input', function () {
                phoneInput.value = phoneInput.value.replace(/[^0-9+]/g, '');
            });
        }

        document.addEventListener('tamansatwa:shippingLocationChanged', function (event) {
            var detail = event && event.detail;
            if (detail && Number.isFinite(detail.lat) && Number.isFinite(detail.lng)) {
                updateShippingFeesByLocation(detail.lat, detail.lng);
            }
        });
    }

    function collectAndSaveShippingInfo() {
        var nameInput = document.getElementById('paymentRecipientName');
        var phoneInput = document.getElementById('paymentRecipientPhone');
        var addressInput = document.getElementById('paymentRecipientAddress');
        var noteInput = document.getElementById('paymentRecipientNote');
        var latInput = document.getElementById('paymentRecipientLat');
        var lngInput = document.getElementById('paymentRecipientLng');
        if (!nameInput || !phoneInput) {
            return true;
        }

        var name = nameInput.value.trim();
        var phone = phoneInput.value.trim();
        var address = addressInput ? addressInput.value.trim() : '';
        var note = noteInput ? noteInput.value.trim() : '';

        if (!name) {
            if (window.TSToast) window.TSToast.warning('Nama penerima kosong', 'Masukkan nama lengkap penerima pesanan.');
            nameInput.focus();
            return false;
        }

        var normalizedPhone = phone.replace(/^\+62/, '0');
        if (!/^08[0-9]{8,12}$/.test(normalizedPhone)) {
            if (window.TSToast) window.TSToast.warning('Nomor HP belum valid', 'Masukkan nomor WhatsApp/HP yang valid (contoh: 081234567890).');
            phoneInput.focus();
            return false;
        }

        var checked = document.querySelector('input[name="payment-shipping"]:checked');
        var isPickup = !checked || checked.value === 'pickup';
        if (!isPickup && !hasValidPaymentCoords()) {
            if (window.TSToast) {
                window.TSToast.warning('Titik lokasi belum dipilih', 'Klik "Pilih di Peta" untuk menentukan titik pengiriman agar ongkir dapat dihitung.');
            }
            openPaymentMapPicker();
            return false;
        }
        if (!isPickup && address.length < 8) {
            if (window.TSToast) window.TSToast.warning('Alamat belum lengkap', 'Masukkan alamat pengiriman lengkap untuk kurir.');
            if (addressInput) addressInput.focus();
            return false;
        }

        var info = { name: name, phone: phone, address: address, note: note };
        if (latInput && latInput.value && Number.isFinite(Number(latInput.value))) {
            info.lat = Number(latInput.value);
        }
        if (lngInput && lngInput.value && Number.isFinite(Number(lngInput.value))) {
            info.lng = Number(lngInput.value);
        }
        if (window.TokoOrders) {
            window.TokoOrders.saveShippingInfo(info);
        }
        try {
            var cart = JSON.parse(localStorage.getItem('tamansatwaCart') || localStorage.getItem('pelnigoCart') || 'null');
            if (cart) {
                cart.shippingInfo = info;
                localStorage.setItem('tamansatwaCart', JSON.stringify(cart));
                localStorage.removeItem('pelnigoCart');
            }
        } catch (e) { }

        return true;
    }

    function redirectIfCartLockedOrEmpty() {
        if (hasCartItems()) return false;
        var hasOrders = window.TokoOrders && window.TokoOrders.getOrders().length > 0;
        window.location.replace(hasOrders ? 'mytransaction.html' : 'keranjang.html');
        return true;
    }

    function initPayNowButton() {
        var payBtn = document.getElementById('pay-now-btn');
        if (!payBtn) {
            return;
        }
        var isSubmittingOrder = false;

        payBtn.addEventListener('click', function () {
            if (isSubmittingOrder) return;
            if (!hasCartItems()) {
                if (window.TSToast) {
                    window.TSToast.warning('Keranjang kosong', 'Keranjang masih kosong. Pilih produk terlebih dahulu.');
                }
                return;
            }

            if (!collectAndSaveShippingInfo()) {
                return;
            }

            var cart = null;
            try {
                cart = (window.PelnigoCart && typeof window.PelnigoCart.getCart === 'function')
                    ? window.PelnigoCart.getCart()
                    : JSON.parse(localStorage.getItem('tamansatwaCart') || 'null');
            } catch (e) { cart = null; }
            if (!cart || !Array.isArray(cart.items) || !cart.items.length) return;

            var methodSelect = document.getElementById('payment-method-select');
            var selectedMethod = methodSelect ? methodSelect.value : 'qris';
            var methodLabels = {
                qris: 'QRIS TAMANSATWA',
                transfer_bank: 'Transfer Bank BCA',
                gopay: 'GoPay',
                dana: 'DANA',
                shopeepay: 'ShopeePay'
            };
            var methodLabel = methodLabels[selectedMethod] || 'QRIS TAMANSATWA';
            var uniqueCode = selectedMethod === 'transfer_bank' ? Math.floor(101 + Math.random() * 899) : 0;

            isSubmittingOrder = true;
            payBtn.disabled = true;

            var savedOrder = window.TokoOrders
                ? window.TokoOrders.saveOrderFromCart(cart, {
                    method: methodLabel,
                    status: 'Menunggu Pembayaran',
                    rawStatus: 'pending_payment',
                    markAsPaid: false,
                    uniqueCode: uniqueCode
                })
                : null;
            var syncPromise = (savedOrder && savedOrder._syncPromise) ? savedOrder._syncPromise : Promise.reject(new Error('Layanan pesanan tidak tersedia.'));

            syncPromise
                .then(function (remote) {
                    if (!remote || !remote.order_code) {
                        throw new Error('Gagal mencatat pesanan ke server. Silakan coba lagi.');
                    }
                    var orderCode = remote.order_code;
                    if (uniqueCode) {
                        try { localStorage.setItem('tamansatwa:uniqueCode:' + orderCode, String(uniqueCode)); } catch (e) { }
                    }
                    try {
                        localStorage.removeItem('tamansatwaCart');
                        localStorage.removeItem('pelnigoCart');
                        localStorage.removeItem('tamansatwa:tokoCart');
                    } catch (e) { }

                    var clearRemote = (window.TS_API && typeof window.TS_API.clearRemoteCart === 'function')
                        ? window.TS_API.clearRemoteCart().catch(function () { })
                        : Promise.resolve();

                    return clearRemote.then(function () {
                        if (selectedMethod === 'transfer_bank') {
                            window.location.replace('payment-transfer.html?order=' + encodeURIComponent(orderCode));
                            return;
                        }
                        if (selectedMethod === 'gopay' || selectedMethod === 'dana' || selectedMethod === 'shopeepay') {
                            window.location.replace('payment-ewallet.html?method=' + encodeURIComponent(selectedMethod) + '&order=' + encodeURIComponent(orderCode));
                            return;
                        }
                        window.location.replace('payment-qris.html?order=' + encodeURIComponent(orderCode));
                    });
                })
                .catch(function (err) {
                    if (savedOrder && savedOrder.id && window.TokoOrders && typeof window.TokoOrders.removeLocalOrderOnly === 'function') {
                        window.TokoOrders.removeLocalOrderOnly(savedOrder.id);
                    }
                    isSubmittingOrder = false;
                    payBtn.disabled = false;
                    if (window.TSToast) {
                        window.TSToast.error('Gagal membuat pesanan', (err && err.message) || 'Terjadi kendala saat membuat pesanan. Coba lagi.');
                    }
                });
        });
    }

    window.addEventListener('pageshow', function () {
        redirectIfCartLockedOrEmpty();
    });

    document.addEventListener('DOMContentLoaded', function () {
        if (redirectIfCartLockedOrEmpty()) return;
        initQrisScannerModal();
        initRecipientForm();
        initPayNowButton();
    });

    window.QrisScanner = {
        start: startQrisScanner,
        stop: stopQrisScanner
    };
})(window);
