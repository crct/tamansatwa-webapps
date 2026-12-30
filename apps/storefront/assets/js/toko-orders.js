(function () {
    'use strict';

    var ORDERS_KEY = 'tamansatwa:tokoOrders';
    var DISMISSED_ORDERS_KEY = 'tamansatwa:dismissedOrders';
    var SHIPPING_INFO_KEY = 'tamansatwa:shippingInfo';

    function getDismissedOrderIds() {
        try {
            var raw = localStorage.getItem(DISMISSED_ORDERS_KEY);
            var arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function addDismissedOrderId(id) {
        if (!id) return;
        var list = getDismissedOrderIds();
        if (list.indexOf(id) === -1) {
            list.push(id);
            try { localStorage.setItem(DISMISSED_ORDERS_KEY, JSON.stringify(list)); } catch (e) { }
        }
    }

    function formatRp(val) {
        return 'Rp. ' + Number(val || 0).toLocaleString('id-ID');
    }

    function formatDateShort(date) {
        var months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        var d = date instanceof Date ? date : new Date();
        return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
    }

    function formatTimeWIB(date) {
        var d = date instanceof Date ? date : new Date();
        var hh = String(d.getHours()).padStart(2, '0');
        var mm = String(d.getMinutes()).padStart(2, '0');
        return hh + ':' + mm + ' WIB';
    }

    function getShippingInfo() {
        var profileFallback = null;
        try {
            var rawProfile = localStorage.getItem('ts-profile-data');
            if (rawProfile) {
                var p = JSON.parse(rawProfile);
                var pDigits = String(p.phone || '').replace(/\D/g, '');
                var pPhone = pDigits.indexOf('62') === 0 ? ('0' + pDigits.slice(2)) : pDigits;
                profileFallback = {
                    name: p.fullName || '',
                    phone: pPhone || '',
                    address: p.address || '',
                    note: '',
                    lat: Number.isFinite(Number(p.lat)) ? Number(p.lat) : undefined,
                    lng: Number.isFinite(Number(p.lng)) ? Number(p.lng) : undefined
                };
            }
        } catch (e) { }

        try {
            var raw = localStorage.getItem(SHIPPING_INFO_KEY);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (profileFallback) {
                    return Object.assign({}, profileFallback, parsed);
                }
                return parsed;
            }
        } catch (e) { }

        if (profileFallback && (profileFallback.name || profileFallback.address)) {
            return profileFallback;
        }

        return {
            name: 'Hallashon Nico',
            phone: '081312345678',
            address: 'Jl. Kemang Raya No. 12, Bangka, Kec. Mampang Prapatan, Jakarta Selatan 12730',
            note: ''
        };
    }

    function saveShippingInfo(info) {
        try {
            localStorage.setItem(SHIPPING_INFO_KEY, JSON.stringify(info || {}));
        } catch (e) { }
    }

    function getCurrentUserIdentity() {
        try {
            var sess = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
            if (sess && sess.user) {
                return {
                    id: String(sess.user.id || ''),
                    email: String(sess.user.email || '').toLowerCase()
                };
            }
        } catch (e) { }
        return null;
    }

    function getOrders() {
        try {
            var raw = localStorage.getItem(ORDERS_KEY);
            if (!raw) {
                return [];
            }
            var parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            var ident = getCurrentUserIdentity();
            if (!ident || (!ident.id && !ident.email)) return parsed;
            return parsed.filter(function (o) {
                if (!o) return false;
                if (o.ownerId && ident.id && o.ownerId === ident.id) return true;
                if (o.ownerEmail && ident.email && String(o.ownerEmail).toLowerCase() === ident.email) return true;
                if (!o.ownerId && !o.ownerEmail) return true;
                return false;
            });
        } catch (e) {
            return [];
        }
    }

    function getOrderById(id) {
        var orders = getOrders();
        for (var i = 0; i < orders.length; i++) {
            if (orders[i] && (orders[i].id === id || orders[i].remoteId === id)) {
                return orders[i];
            }
        }
        try {
            var raw = localStorage.getItem(ORDERS_KEY);
            var all = raw ? JSON.parse(raw) : [];
            if (Array.isArray(all)) {
                for (var j = 0; j < all.length; j++) {
                    if (all[j] && (all[j].id === id || all[j].remoteId === id)) {
                        return all[j];
                    }
                }
            }
        } catch (e) { }
        return null;
    }

    function saveOrderFromCart(cart, options) {
        if (!cart || !Array.isArray(cart.items) || !cart.items.length) {
            return null;
        }
        var opts = options || {};
        var now = new Date();
        var dateLabel = formatDateShort(now);
        var timeLabel = formatTimeWIB(now);
        var orderId = opts.orderId || cart.orderId || ('TRX-TOKO-' + String(Date.now()).slice(-6));

        var subtotal = 0;
        var totalQty = 0;
        var items = cart.items.map(function (it) {
            var qty = Math.max(1, Number(it.qty) || 1);
            var price = Number(it.price) || 0;
            var itemSub = price * qty;
            subtotal += itemSub;
            totalQty += qty;
            return {
                id: it.id || '',
                title: it.name || it.title || 'Produk Toko',
                image: it.image || 'images/toko/makanan-kucing-1.webp?v=2',
                unitPrice: formatRp(price) + ' × ' + qty,
                subtotal: formatRp(itemSub),
                qty: qty,
                price: price
            };
        });

        var shippingFee = Number(cart.shippingFee) || 0;
        var uniqueCode = Number(opts.uniqueCode) || 0;
        var grandTotal = Number(opts.grandTotal) || (subtotal + shippingFee + uniqueCode);
        var shippingMethod = cart.shippingMethod || 'pickup';
        var shippingLabel = cart.shippingLabel || 'Ambil di Toko';
        var shippingInfo = cart.shippingInfo || getShippingInfo();
        var isPickup = shippingMethod === 'pickup';
        var recipientText = (shippingInfo.name || 'Pelanggan') + (shippingInfo.phone ? (' · ' + shippingInfo.phone) : '');
        var addressText = isPickup
            ? 'Ambil di Toko · TAMANSATWA OFC (Jl. Nusantara No. 12A, Pasir Gunung Selatan, Depok)'
            : (shippingInfo.address || '-');

        var statusLabel = opts.status || 'Diproses';
        var methodLabel = opts.method || cart.paymentMethod || 'QRIS';

        var ident = getCurrentUserIdentity();
        var order = {
            id: orderId,
            ownerId: ident ? ident.id : '',
            ownerEmail: ident ? ident.email : '',
            status: statusLabel,
            rawStatus: opts.rawStatus || (opts.markAsPaid === false ? 'pending_payment' : 'waiting_verification'),
            createdAtIso: now.toISOString(),
            orderStatusType: statusLabel === 'Selesai' ? 'done' : 'ongoing',
            dateShort: dateLabel,
            orderDate: dateLabel + ' · ' + timeLabel,
            courier: shippingLabel,
            resi: isPickup ? 'AMBIL-DI-TOKO' : ('TS-KRR-' + orderId.slice(-6)),
            recipient: recipientText,
            address: addressText,
            note: (shippingInfo.note && shippingInfo.note.trim()) ? shippingInfo.note.trim() : '-',
            method: methodLabel,
            paidAt: dateLabel + ', ' + timeLabel,
            subtotal: formatRp(subtotal),
            shippingFee: formatRp(shippingFee),
            uniqueCode: uniqueCode > 0 ? ('+Rp. ' + uniqueCode) : '',
            serviceFee: 'Rp. 0',
            grandTotal: formatRp(grandTotal),
            totalQty: totalQty,
            proofImage: (opts && opts.proofImageUrl) || '',
            items: items,
            timeline: opts.timeline || [
                {
                    title: statusLabel === 'Menunggu Verifikasi' ? 'Bukti Transfer Dikirim' : 'Pembayaran Terverifikasi',
                    time: dateLabel + ', ' + timeLabel + ' · ' + (statusLabel === 'Menunggu Verifikasi'
                        ? 'Tim TAMANSATWA OFC sedang memverifikasi bukti transfer Anda.'
                        : 'Pembayaran via ' + methodLabel + ' berhasil dikonfirmasi.'),
                    done: true
                },
                {
                    title: 'Pesanan Dibuat',
                    time: dateLabel + ', ' + timeLabel + ' · Pesanan dibuat dari keranjang toko.',
                    done: false
                }
            ]
        };

        var orders = getOrders().filter(function (o) {
            return o && o.id !== orderId;
        });
        orders.unshift(order);
        try {
            localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
        } catch (e) { }

        order._syncPromise = syncOrderToBackend(cart, order, opts);

        return order;
    }

    function shouldUseDirectApi() {
        return window.location.pathname.indexOf('/apps/storefront/') !== -1;
    }

    function apiFetch(path, init) {
        var opts = Object.assign({}, init || {});
        var headers = Object.assign({}, opts.headers || {});
        if (!headers.Authorization && !headers.authorization) {
            var token = '';
            try {
                if (window.TS_API && typeof window.TS_API.getAccessToken === 'function') {
                    token = window.TS_API.getAccessToken() || '';
                }
                if (!token) {
                    var rawSess = localStorage.getItem('tamansatwa:authSession') || localStorage.getItem('tamansatwaSession');
                    if (rawSess) {
                        var parsedSess = JSON.parse(rawSess);
                        token = (parsedSess && parsedSess.access_token) || '';
                    }
                }
            } catch (_e) {}
            if (token) {
                headers.Authorization = 'Bearer ' + token;
            }
        }
        opts.headers = headers;

        function parseRes(res, label) {
            if (res.ok) return res.json();
            return res.json().catch(function () { return null; }).then(function (body) {
                var msg = (body && body.message) ? body.message : (label + ' (' + res.status + ')');
                var err = new Error(msg);
                err.status = res.status;
                err.payload = body;
                throw err;
            });
        }
        if (shouldUseDirectApi()) {
            return fetch('/v1' + path, opts).then(function (res) {
                return parseRes(res, 'direct failed');
            });
        }
        return fetch('/v1' + path, opts).then(function (res) {
            return parseRes(res, 'proxy failed');
        }).catch(function (err) {
            if (err && err.status && err.status < 500) throw err;
            return fetch('/v1' + path, opts).then(function (res) {
                return parseRes(res, 'direct failed');
            });
        });
    }

    function mapMethodToCode(methodLabel) {
        var m = String(methodLabel || '').toLowerCase();
        if (m.indexOf('transfer') !== -1 || m.indexOf('bca') !== -1) return 'transfer_bank';
        if (m.indexOf('gopay') !== -1) return 'gopay';
        if (m.indexOf('dana') !== -1) return 'dana';
        if (m.indexOf('shopee') !== -1) return 'shopeepay';
        return 'qris';
    }

    function mapApiStatusLabel(status) {
        var map = {
            pending_payment: 'Menunggu Pembayaran',
            waiting_verification: 'Menunggu Verifikasi',
            processing: 'Diproses',
            shipped: 'Sedang Dikirim',
            completed: 'Selesai',
            cancelled: 'Dibatalkan'
        };
        return map[status] || status;
    }

    function normalizeOrderPhone(raw) {
        var digits = String(raw || '').replace(/\D/g, '');
        if (digits.indexOf('62') === 0 && digits.length >= 10) digits = '0' + digits.slice(2);
        if (digits.indexOf('8') === 0 && digits.length >= 8) digits = '0' + digits;
        return digits.length >= 9 ? digits.slice(0, 20) : '081200000000';
    }

    function syncOrderToBackend(cart, localOrder, opts) {
        var shipInfo = cart.shippingInfo || getShippingInfo();
        var rawMethod = cart.shippingMethod || 'pickup';
        var rawAddress = String(shipInfo.address || localOrder.address || '').trim();
        if (rawMethod !== 'pickup' && rawAddress.length < 8) {
            rawAddress = rawAddress ? (rawAddress + ', Indonesia') : 'Alamat pengiriman TAMANSATWA';
        }
        var payload = {
            recipient_name: String(shipInfo.name || 'Pelanggan TAMANSATWA').trim().slice(0, 120) || 'Pelanggan TAMANSATWA',
            recipient_phone: normalizeOrderPhone(shipInfo.phone),
            shipping_address: rawAddress || 'Depok',
            shipping_lat: typeof shipInfo.lat === 'number' && isFinite(shipInfo.lat) ? shipInfo.lat : null,
            shipping_lng: typeof shipInfo.lng === 'number' && isFinite(shipInfo.lng) ? shipInfo.lng : null,
            customer_note: String(shipInfo.note || '').slice(0, 500),
            shipping_method: rawMethod,
            shipping_label: String(cart.shippingLabel || 'Ambil di Toko').slice(0, 80),
            shipping_fee: Math.max(0, Math.round(Number(cart.shippingFee) || 0)),
            payment_method: mapMethodToCode(opts && opts.method ? opts.method : cart.paymentMethod),
            unique_code: Math.min(999, Math.max(0, Math.round(Number(opts && opts.uniqueCode) || 0))),
            proof_image_url: (opts && opts.proofImageUrl) || null,
            mark_as_paid: opts && opts.markAsPaid !== undefined ? Boolean(opts.markAsPaid) : true,
            items: (cart.items || []).map(function (it) {
                return {
                    product_id: String(it.id),
                    qty: Math.max(1, Math.round(Number(it.qty) || 1))
                };
            })
        };

        var postHeaders = { 'Content-Type': 'application/json' };
        try {
            var sess = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
            if (sess && sess.access_token) {
                postHeaders.Authorization = 'Bearer ' + sess.access_token;
            }
        } catch (e) { }

        return apiFetch('/orders', {
            method: 'POST',
            headers: postHeaders,
            body: JSON.stringify(payload)
        }).then(function (remote) {
            if (!remote || !remote.order_code) return remote;
            var prevLocalId = localOrder.id;
            localOrder.id = remote.order_code;
            localOrder.remoteId = remote.id;
            localOrder.status = mapApiStatusLabel(remote.status);
            localOrder.rawStatus = remote.status;
            localOrder.createdAtIso = remote.created_at || localOrder.createdAtIso;
            localOrder.orderStatusType = remote.status === 'completed' || remote.status === 'cancelled' ? 'done' : 'ongoing';
            var current = getOrders().map(function (o) {
                if (o && (o.id === prevLocalId || o.id === localOrder.id || o.id === (opts && opts.orderId))) {
                    o.id = remote.order_code;
                    o.remoteId = remote.id;
                    o.status = mapApiStatusLabel(remote.status);
                    o.rawStatus = remote.status;
                    o.createdAtIso = remote.created_at || o.createdAtIso;
                    o.orderStatusType = remote.status === 'completed' || remote.status === 'cancelled' ? 'done' : 'ongoing';
                }
                return o;
            });
            localStorage.setItem(ORDERS_KEY, JSON.stringify(current));
            return remote;
        });
    }

    function mapRemoteOrder(remote) {
        if (!remote || !remote.order_code) return null;
        return {
            id: remote.order_code,
            remoteId: remote.id,
            status: mapApiStatusLabel(remote.status),
            rawStatus: remote.status,
            createdAtIso: remote.created_at,
            proofImage: remote.proof_image_url || '',
            orderStatusType: remote.status === 'completed' || remote.status === 'cancelled' ? 'done' : 'ongoing',
            dateShort: formatDateShort(new Date(remote.created_at)),
            orderDate: formatDateShort(new Date(remote.created_at)) + ' · ' + formatTimeWIB(new Date(remote.created_at)),
            courier: remote.shipping_label,
            resi: remote.tracking_number || '-',
            recipient: remote.recipient_name + ' · ' + remote.recipient_phone,
            address: remote.shipping_address,
            note: remote.customer_note || '-',
            method: String(remote.payment_method || 'qris').toUpperCase(),
            paidAt: remote.paid_at ? (formatDateShort(new Date(remote.paid_at)) + ', ' + formatTimeWIB(new Date(remote.paid_at))) : '-',
            subtotal: formatRp(remote.subtotal),
            shippingFee: formatRp(remote.shipping_fee),
            uniqueCode: remote.unique_code > 0 ? ('+Rp. ' + remote.unique_code) : '',
            serviceFee: 'Rp. 0',
            grandTotal: formatRp(remote.grand_total),
            totalQty: remote.total_qty,
            items: (remote.items || []).map(function (it) {
                return {
                    id: it.product_id,
                    title: it.product_title,
                    image: it.product_image,
                    unitPrice: formatRp(it.unit_price) + ' × ' + it.qty,
                    subtotal: formatRp(it.subtotal)
                };
            }),
            timeline: (remote.timeline || []).map(function (st, idx) {
                return {
                    title: st.title,
                    time: formatDateShort(new Date(st.created_at)) + ', ' + formatTimeWIB(new Date(st.created_at)) + ' · ' + st.description,
                    done: idx === 0
                };
            })
        };
    }

    function fetchOrderFromApi(orderCode) {
        return apiFetch('/orders/track/' + encodeURIComponent(orderCode)).then(mapRemoteOrder);
    }

    function fetchMyOrdersFromApi() {
        var session = null;
        try {
            session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
        } catch (e) { }
        if (!session || !session.access_token || !session.user) {
            return Promise.resolve(null);
        }
        var callMy = function (tok) {
            return apiFetch('/orders/my', {
                headers: { Authorization: 'Bearer ' + tok }
            });
        };
        return callMy(session.access_token).catch(function (err) {
            if (err && err.status === 401 && session.refresh_token) {
                return apiFetch('/auth/refresh', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refresh_token: session.refresh_token })
                }).then(function (refreshed) {
                    if (!refreshed || !refreshed.access_token) return null;
                    session = Object.assign({}, session, refreshed);
                    try { localStorage.setItem('tamansatwa:authSession', JSON.stringify(session)); } catch (e) { }
                    return callMy(refreshed.access_token);
                });
            }
            return null;
        }).then(function (res) {
            if (!res || !Array.isArray(res.items)) return null;
            var dismissed = getDismissedOrderIds();
            return res.items
                .map(mapRemoteOrder)
                .filter(function (o) {
                    return o && dismissed.indexOf(o.id) === -1 && (!o.remoteId || dismissed.indexOf(o.remoteId) === -1);
                });
        }).catch(function () {
            return null;
        });
    }

    function syncOrdersFromApi() {
        return fetchMyOrdersFromApi().then(function (myOrders) {
            if (Array.isArray(myOrders)) {
                try {
                    localStorage.setItem(ORDERS_KEY, JSON.stringify(myOrders));
                } catch (e) { }
                return myOrders;
            }

            var current = getOrders();
            if (!current.length) {
                return [];
            }

            return Promise.all(current.map(function (order) {
                if (!order || !order.id) return Promise.resolve(null);
                return fetchOrderFromApi(order.id).then(function (remote) {
                    if (!remote) return order;
                    return Object.assign({}, order, {
                        status: remote.status,
                        orderStatusType: remote.orderStatusType,
                        resi: remote.resi,
                        courier: remote.courier || order.courier,
                        timeline: remote.timeline || order.timeline
                    });
                }).catch(function (err) {
                    if (err && err.status === 404) {
                        return null;
                    }
                    return order;
                });
            })).then(function (updated) {
                var cleaned = updated.filter(Boolean);
                try {
                    localStorage.setItem(ORDERS_KEY, JSON.stringify(cleaned));
                } catch (e) { }
                return cleaned;
            });
        });
    }

    function submitPaymentProof(orderId, proofImageUrl) {
        if (!proofImageUrl) {
            return { order: null, _syncPromise: Promise.reject(new Error('Gagal mengunggah foto bukti pembayaran.')) };
        }
        var now = new Date();
        var dateLabel = formatDateShort(now);
        var timeLabel = formatTimeWIB(now);
        var syncPromise = apiFetch('/orders/track/' + encodeURIComponent(orderId) + '/buyer-action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'submit_payment_proof',
                proof_image_url: proofImageUrl
            })
        }).then(function (remote) {
            var orders = getOrders();
            var updatedOrder = null;
            var nextOrders = orders.map(function (o) {
                if (!o || (o.id !== orderId && o.remoteId !== orderId)) return o;
                o.proofImage = (remote && remote.proof_image_url) || proofImageUrl;
                o.status = remote && remote.status ? mapApiStatusLabel(remote.status) : 'Menunggu Verifikasi';
                o.rawStatus = (remote && remote.status) || 'waiting_verification';
                o.orderStatusType = 'ongoing';
                var timeline = Array.isArray(o.timeline) ? o.timeline.slice() : [];
                timeline.unshift({
                    title: 'Bukti Pembayaran Dikirim',
                    time: dateLabel + ', ' + timeLabel + ' · Menunggu verifikasi tim TAMANSATWA OFC.',
                    done: true
                });
                o.timeline = timeline;
                updatedOrder = o;
                return o;
            });
            if (updatedOrder) {
                try { localStorage.setItem(ORDERS_KEY, JSON.stringify(nextOrders)); } catch (e) { }
            }
            return remote;
        });
        return { order: getOrderById(orderId), _syncPromise: syncPromise };
    }

    function removeLocalOrderOnly(orderId) {
        if (!orderId) return;
        try {
            var raw = localStorage.getItem(ORDERS_KEY);
            var list = raw ? JSON.parse(raw) : [];
            if (Array.isArray(list)) {
                var filtered = list.filter(function (o) {
                    return o && o.id !== orderId && o.remoteId !== orderId;
                });
                localStorage.setItem(ORDERS_KEY, JSON.stringify(filtered));
            }
        } catch (e) { }
    }

    function cancelOrderById(orderId, note) {
        if (!orderId) return Promise.reject(new Error('ID pesanan tidak valid'));
        return apiFetch('/orders/track/' + encodeURIComponent(orderId) + '/buyer-action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'cancel_order',
                note: note || 'Pesanan dibatalkan oleh pembeli.'
            })
        }).then(function (remote) {
            try {
                var raw = localStorage.getItem(ORDERS_KEY);
                var list = raw ? JSON.parse(raw) : [];
                if (Array.isArray(list)) {
                    var updated = list.map(function (o) {
                        if (o && (o.id === orderId || o.remoteId === orderId)) {
                            o.status = 'Dibatalkan';
                            o.rawStatus = 'cancelled';
                            o.orderStatusType = 'done';
                        }
                        return o;
                    });
                    localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
                }
            } catch (e) { }
            return remote;
        });
    }

    function hideOrderFromHistory(orderId) {
        if (!orderId) return false;
        addDismissedOrderId(orderId);
        removeLocalOrderOnly(orderId);
        return true;
    }

    function deleteOrderById(orderId) {
        return hideOrderFromHistory(orderId);
    }

    window.TokoOrders = {
        getShippingInfo: getShippingInfo,
        saveShippingInfo: saveShippingInfo,
        getOrders: getOrders,
        getOrderById: getOrderById,
        removeLocalOrderOnly: removeLocalOrderOnly,
        cancelOrderById: cancelOrderById,
        hideOrderFromHistory: hideOrderFromHistory,
        deleteOrderById: deleteOrderById,
        saveOrderFromCart: saveOrderFromCart,
        submitPaymentProof: submitPaymentProof,
        fetchOrderFromApi: fetchOrderFromApi,
        syncOrdersFromApi: syncOrdersFromApi,
        formatRp: formatRp
    };
})();
