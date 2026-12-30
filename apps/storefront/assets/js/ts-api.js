(function (window) {
    'use strict';

    var API_HOST = (typeof window !== 'undefined' && window.location && window.location.hostname)
        ? window.location.hostname
        : '127.0.0.1';
    var DIRECT_API_BASE = 'http://' + API_HOST + ':3001/v1';

    if (typeof window !== 'undefined' && window.fetch && window.location && window.location.port === '5500' && API_HOST !== '127.0.0.1' && API_HOST !== 'localhost') {
        var _origFetch = window.fetch.bind(window);
        window.fetch = function (input, init) {
            if (typeof input === 'string' && input.indexOf('http://127.0.0.1:3001/v1') === 0) {
                input = input.slice('http://127.0.0.1:3001'.length);
            }
            return _origFetch(input, init);
        };
    }

    function shouldUseDirectApi() {
        return window.location.pathname.indexOf('/apps/storefront/') !== -1;
    }

    var AUTH_SESSION_KEY = 'tamansatwa:authSession';
    var activeRefreshPromise = null;

    function readStoredSession() {
        try {
            return JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null');
        } catch (_e) {
            return null;
        }
    }

    function getAccessToken() {
        var s = readStoredSession();
        return (s && typeof s.access_token === 'string' && s.access_token.trim()) ? s.access_token.trim() : '';
    }

    function refreshStoredSession() {
        if (activeRefreshPromise) return activeRefreshPromise;
        var s = readStoredSession();
        if (!s || !s.refresh_token) return Promise.resolve(null);
        var url = (shouldUseDirectApi() ? DIRECT_API_BASE : '/v1') + '/auth/refresh';
        activeRefreshPromise = fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: s.refresh_token })
        })
            .then(function (res) {
                if (!res.ok) return null;
                return res.json().catch(function () { return null; });
            })
            .then(function (refreshed) {
                if (refreshed && refreshed.access_token) {
                    var merged = Object.assign({}, s, refreshed);
                    try {
                        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(merged));
                    } catch (_e) { }
                    return merged.access_token;
                }
                return null;
            })
            .catch(function () { return null; })
            .finally(function () {
                activeRefreshPromise = null;
            });
        return activeRefreshPromise;
    }

    function request(path, options) {
        var opts = options || {};
        var headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
        if (!headers.Authorization && !headers.authorization && !opts.skipAuth) {
            var token = getAccessToken();
            if (token) {
                headers.Authorization = 'Bearer ' + token;
            }
        }
        var fetchOpts = {
            method: opts.method || 'GET',
            headers: headers
        };
        if (opts.keepalive) {
            fetchOpts.keepalive = true;
        }
        if (opts.body !== undefined) {
            fetchOpts.body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
        }

        function parseJson(res) {
            return res.json().catch(function () { return null; }).then(function (data) {
                if (!res.ok) {
                    var err = new Error((data && data.message) || 'API Error ' + res.status);
                    err.status = res.status;
                    err.data = data;
                    throw err;
                }
                return data;
            });
        }

        function doFetch(currentOpts) {
            if (shouldUseDirectApi()) {
                return fetch(DIRECT_API_BASE + path, currentOpts).then(parseJson);
            }
            return fetch('/v1' + path, currentOpts)
                .then(parseJson)
                .catch(function (err) {
                    if (err && err.status && err.status < 500) {
                        throw err;
                    }
                    return fetch(DIRECT_API_BASE + path, currentOpts).then(parseJson);
                });
        }

        var isAuthEndpoint = path.indexOf('/auth/login') === 0 || path.indexOf('/auth/refresh') === 0 || path.indexOf('/auth/register') === 0;
        return doFetch(fetchOpts).catch(function (err) {
            if (err && err.status === 401 && !opts._retried && !opts.skipAuth && !isAuthEndpoint) {
                return refreshStoredSession().then(function (newToken) {
                    if (!newToken) throw err;
                    var retryHeaders = Object.assign({}, fetchOpts.headers, { Authorization: 'Bearer ' + newToken });
                    return doFetch(Object.assign({}, fetchOpts, { headers: retryHeaders }));
                });
            }
            throw err;
        });
    }

    function parseUploadRes(res) {
        if (res.ok) return res.json();
        return res.json().catch(function () { return null; }).then(function (errBody) {
            var msg = errBody && errBody.error && errBody.error.message ? errBody.error.message : 'Gagal mengunggah file';
            throw new Error(msg);
        });
    }

    function uploadFile(file) {
        var formData = new FormData();
        formData.append('file', file);
        var token = getAccessToken();
        var headers = token ? { Authorization: 'Bearer ' + token } : {};
        if (shouldUseDirectApi()) {
            return fetch(DIRECT_API_BASE + '/uploads', { method: 'POST', headers: headers, body: formData }).then(parseUploadRes);
        }
        return fetch('/v1/uploads', { method: 'POST', headers: headers, body: formData })
            .then(function (res) {
                if (!res.ok) throw new Error('proxy upload failed');
                return res.json();
            })
            .catch(function () {
                return fetch(DIRECT_API_BASE + '/uploads', { method: 'POST', headers: headers, body: formData }).then(parseUploadRes);
            });
    }

    window.TS_API = {
        getAccessToken: getAccessToken,
        get: function (path) { return request(path, { method: 'GET' }); },
        post: function (path, body) { return request(path, { method: 'POST', body: body }); },
        uploadImage: uploadFile,
        uploadMedia: uploadFile,
        getProducts: function () { return request('/products?page_size=100'); },
        getListings: function () { return request('/listings?page_size=100'); },
        createOrder: function (payload) { return request('/orders', { method: 'POST', body: payload }); },
        trackOrder: function (code) { return request('/orders/track/' + encodeURIComponent(code)); },
        buyerOrderAction: function (code, payload) {
            return request('/orders/track/' + encodeURIComponent(code) + '/buyer-action', { method: 'POST', body: payload });
        },
        createEscrow: function (payload) { return request('/escrows', { method: 'POST', body: payload }); },
        getEscrow: function (code) { return request('/escrows/' + encodeURIComponent(code)); },
        buyerEscrowAction: function (code, payload) {
            return request('/escrows/' + encodeURIComponent(code) + '/buyer-action', { method: 'POST', body: payload });
        },
        getPetspots: function () { return request('/petspots?page_size=1500'); },
        registerPetspot: function (payload) {
            var headers = {};
            try {
                var sess = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
                if (sess && sess.access_token) {
                    headers.Authorization = 'Bearer ' + sess.access_token;
                }
            } catch (e) { }
            return request('/petspots/register', { method: 'POST', headers: headers, body: payload });
        },
        getEvents: function () { return request('/events?page_size=100'); },
        getBanners: function (placement) {
            return request('/banners?page_size=50' + (placement ? '&placement=' + encodeURIComponent(placement) : ''));
        },
        getCategories: function (scope) {
            return request('/categories?page_size=100' + (scope ? '&scope=' + encodeURIComponent(scope) : ''));
        },
        getNotifications: function () { return request('/notifications?page_size=50'); },
        submitReport: function (payload) { return request('/reports', { method: 'POST', body: payload }); },
        getSettings: function () { return request('/settings'); },
        clearRemoteCart: function () {
            markCartDirty();
            try { localStorage.setItem('tamansatwa:tokoCart', '[]'); } catch (e) { }
            return pushCartToApi([]);
        },
        loginMember: function (identifier, password) {
            return request('/auth/login', { method: 'POST', body: { identifier: identifier, password: password } });
        },
        loginWithFirebase: function (idToken) {
            return request('/auth/firebase', { method: 'POST', body: { id_token: idToken } });
        },
        registerMember: function (payload) {
            return request('/auth/register', { method: 'POST', body: payload });
        },
        createListing: function (payload, accessToken) {
            return request('/listings', {
                method: 'POST',
                headers: accessToken ? { Authorization: 'Bearer ' + accessToken } : {},
                body: payload
            });
        },
        getChatThreads: function () { return request('/chats?page_size=50'); },
        getChatDetail: function (id) { return request('/chats/' + encodeURIComponent(id)); },
        createChatThread: function (payload) { return request('/chats', { method: 'POST', body: payload }); },
        sendChatMessage: function (threadId, payload) {
            return request('/chats/' + encodeURIComponent(threadId) + '/messages', { method: 'POST', body: payload });
        },
        sendChatTyping: function (threadId, payload) {
            return request('/chats/' + encodeURIComponent(threadId) + '/typing', { method: 'POST', body: payload });
        },
        getChatStreamUrl: function (threadId) {
            var base = (shouldUseDirectApi() ? DIRECT_API_BASE : '/v1') + '/chats/' + encodeURIComponent(threadId) + '/stream';
            var token = getAccessToken();
            return token ? (base + '?token=' + encodeURIComponent(token)) : base;
        },
        playNotificationSound: function (forcePreview) { return playNotificationSound(forcePreview); },
        isNotificationSoundEnabled: function () { return isNotificationSoundEnabled(); },
        markNotificationRead: function (id) { return markNotificationRead(id); },
        markAllNotificationsRead: function (ids) { return markAllNotificationsRead(ids); },
        markChatThreadRead: function (id, stamp) { return markChatThreadRead(id, stamp); },
        isNotificationRead: function (id) { return Boolean(getReadMap(READ_NOTIF_KEY)[id]); },
        isChatThreadRead: function (id, stamp) { return Boolean(id && getReadMap(READ_CHAT_KEY)[id] === stamp); },
        syncActivityBadge: function () { return checkIncomingAlerts(); },
        getFavorites: function () { return getFavoritesList(); },
        toggleFavoriteItem: function (item, forceState) { return toggleFavoriteItem(item, forceState); },
        syncFavoriteButtons: function () { return syncFavoriteButtons(); },
        syncCartToApi: function (cart) { return pushCartToApi(cart); },
        syncPreferencesToApi: function (prefs) { return pushPreferencesToApi(prefs); },
        openReportModal: openReportModal
    };

    function getReporterIdentity() {
        var session = null;
        var profile = null;
        try { session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null'); } catch (e) { }
        try { profile = JSON.parse(localStorage.getItem('ts-profile-data') || 'null'); } catch (e) { }
        var name = (session && session.user && session.user.full_name) || (profile && profile.fullName) || 'Member TAMANSATWA';
        var phone = (session && session.user && session.user.phone) || (profile && profile.phone) || '081200000000';
        if (String(phone).length < 8) phone = '081200000000';
        return { name: String(name).slice(0, 120), phone: String(phone).slice(0, 30) };
    }

    function ensureReportModalStyles() {
        if (document.getElementById('tsReportModalStyles')) return;
        var style = document.createElement('style');
        style.id = 'tsReportModalStyles';
        style.textContent = [
            '.ts-rpt-backdrop{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);backdrop-filter:blur(3px);display:none;align-items:center;justify-content:center;padding:16px;}',
            '.ts-rpt-backdrop.is-open{display:flex;}',
            '.ts-rpt-card{width:100%;max-width:420px;background:var(--bg-white,#fff);color:var(--color-black,#0f172a);border-radius:16px;border:1px solid var(--border-color,rgba(148,163,184,.25));box-shadow:0 20px 50px rgba(0,0,0,.25);padding:18px;}',
            'body.dark-theme .ts-rpt-card{background:#181b20;color:#f1f5f9;border-color:rgba(255,255,255,.12);}',
            '.ts-rpt-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px;}',
            '.ts-rpt-title{margin:0;font-size:16px;font-weight:700;}',
            '.ts-rpt-close{width:32px;height:32px;border-radius:50%;border:0;background:rgba(148,163,184,.16);color:inherit;font-size:18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}',
            '.ts-rpt-sub{margin:0 0 12px;font-size:12px;color:#64748b;line-height:1.4;}',
            'body.dark-theme .ts-rpt-sub{color:#94a3b8;}',
            '.ts-rpt-reasons{display:flex;flex-direction:column;gap:8px;margin-bottom:12px;}',
            '.ts-rpt-opt{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(148,163,184,.28);font-size:13px;cursor:pointer;}',
            '.ts-rpt-opt input{accent-color:#16a34a;}',
            '.ts-rpt-note{width:100%;box-sizing:border-box;min-height:76px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:transparent;color:inherit;padding:10px 12px;font-size:13px;resize:vertical;margin-bottom:14px;font-family:inherit;}',
            '.ts-rpt-actions{display:flex;justify-content:flex-end;gap:8px;}',
            '.ts-rpt-btn{padding:9px 16px;border-radius:10px;border:0;font-size:13px;font-weight:600;cursor:pointer;}',
            '.ts-rpt-btn--cancel{background:rgba(148,163,184,.18);color:inherit;}',
            '.ts-rpt-btn--submit{background:#ef4444;color:#fff;}',
            '.ts-rpt-btn--submit:disabled{opacity:.6;cursor:not-allowed;}'
        ].join('');
        document.head.appendChild(style);
    }

    function openReportModal(opts) {
        opts = opts || {};
        var targetType = opts.targetType || 'Konten';
        var pagePath = (window.location.pathname.split('/').pop() || 'index.html') + (window.location.search || '');
        var targetRef = opts.targetUrl || pagePath || opts.targetRef || 'index.html';
        var targetTitle = opts.targetTitle || '';
        var reasons = Array.isArray(opts.reasons) && opts.reasons.length
            ? opts.reasons
            : [
                'Informasi tidak akurat / menyesatkan',
                'Indikasi penipuan atau spam',
                'Konten tidak pantas / melanggar aturan',
                'Barang / layanan bermasalah',
                'Lainnya'
            ];

        ensureReportModalStyles();
        var existing = document.getElementById('tsReportModalBackdrop');
        if (existing) existing.remove();

        var backdrop = document.createElement('div');
        backdrop.id = 'tsReportModalBackdrop';
        backdrop.className = 'ts-rpt-backdrop is-open';
        backdrop.innerHTML =
            '<div class="ts-rpt-card" role="dialog" aria-modal="true">' +
            '  <div class="ts-rpt-head">' +
            '    <h3 class="ts-rpt-title">Laporkan ' + escapeHtml(targetType) + '</h3>' +
            '    <button type="button" class="ts-rpt-close" aria-label="Tutup">&times;</button>' +
            '  </div>' +
            '  <p class="ts-rpt-sub">' + (targetTitle ? escapeHtml(targetTitle) + ' — ' : '') + 'Pilih alasan pelaporan agar tim TAMANSATWA dapat menindaklanjuti.</p>' +
            '  <form id="tsReportModalForm">' +
            '    <div class="ts-rpt-reasons">' +
            reasons.map(function (r, idx) {
                return '<label class="ts-rpt-opt"><input type="radio" name="tsRptReason" value="' + escapeHtml(r) + '"' + (idx === 0 ? ' checked' : '') + ' /><span>' + escapeHtml(r) + '</span></label>';
            }).join('') +
            '    </div>' +
            '    <textarea id="tsRptDetail" class="ts-rpt-note" placeholder="Keterangan tambahan (opsional)..."></textarea>' +
            '    <div class="ts-rpt-actions">' +
            '      <button type="button" class="ts-rpt-btn ts-rpt-btn--cancel">Batal</button>' +
            '      <button type="submit" class="ts-rpt-btn ts-rpt-btn--submit">Kirim Laporan</button>' +
            '    </div>' +
            '  </form>' +
            '</div>';

        document.body.appendChild(backdrop);

        function close() { backdrop.remove(); }
        backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });
        backdrop.querySelector('.ts-rpt-close').addEventListener('click', close);
        backdrop.querySelector('.ts-rpt-btn--cancel').addEventListener('click', close);

        var form = backdrop.querySelector('#tsReportModalForm');
        var submitBtn = backdrop.querySelector('.ts-rpt-btn--submit');
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var checked = form.querySelector('input[name="tsRptReason"]:checked');
            var reason = checked ? checked.value : 'Pelaporan konten';
            var noteEl = form.querySelector('#tsRptDetail');
            var note = noteEl ? noteEl.value.trim() : '';
            var ident = getReporterIdentity();
            var subject = ('[' + targetType + '] ' + reason).slice(0, 160);
            var fullMsg = (targetTitle ? targetType + ': ' + targetTitle + ' — ' : '') + reason + (note ? '. Catatan: ' + note : '');
            if (fullMsg.length < 5) fullMsg = 'Laporan ' + targetType + ': ' + fullMsg;

            submitBtn.disabled = true;
            submitBtn.textContent = 'Mengirim...';
            request('/reports', {
                method: 'POST',
                body: {
                    kind: 'listing_report',
                    target_ref: String(targetRef).slice(0, 160),
                    reporter_name: ident.name,
                    reporter_phone: ident.phone,
                    subject: subject,
                    message: fullMsg.slice(0, 1200)
                }
            }).then(function () {
                close();
                if (window.TSToast) {
                    window.TSToast.success('Laporan terkirim', 'Terima kasih. Laporan Anda masuk ke antrean moderasi TAMANSATWA.');
                }
            }).catch(function () {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Kirim Laporan';
                if (window.TSToast) {
                    window.TSToast.warning('Gagal mengirim', 'Silakan coba beberapa saat lagi.');
                }
            });
        });
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getPresenceSessionId() {
        var key = 'tamansatwa:presenceSid';
        try {
            var existing = sessionStorage.getItem(key);
            if (existing) return existing;
            var generated = 'sid-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
            sessionStorage.setItem(key, generated);
            return generated;
        } catch (e) {
            return 'sid-mem-' + Math.random().toString(36).slice(2, 10);
        }
    }

    function sendPresencePing() {
        if (document.visibilityState === 'hidden') return;
        var session = null;
        var profile = null;
        try { session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null'); } catch (e) { }
        try { profile = JSON.parse(localStorage.getItem('ts-profile-data') || 'null'); } catch (e) { }

        var pathName = (window.location.pathname || '').split('/').pop() || 'index.html';
        var payload = {
            session_id: getPresenceSessionId(),
            page: pathName
        };
        if (session && session.user && session.user.id) {
            payload.user_id = String(session.user.id);
        }
        if (profile && (profile.city || profile.kota)) {
            payload.city = String(profile.city || profile.kota);
        }
        request('/presence/ping', { method: 'POST', body: payload }).catch(function () { });
    }

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', sendPresencePing, { once: true });
        } else {
            sendPresencePing();
        }
        setInterval(sendPresencePing, 30000);
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') {
                sendPresencePing();
                checkIncomingAlerts();
            }
        });
    }

    var notifAudio = null;
    var notifAudioCtx = null;
    var notifAudioBuffer = null;
    var notifAudioLoadPromise = null;
    var notifAudioUnlocked = false;
    var notifUnlockInFlight = false;
    var pendingSoundOnGesture = false;
    var lastSoundPlayedAt = 0;

    function getNotifAudioSrc() {
        return shouldUseDirectApi()
            ? '/apps/storefront/assets/audio/sound-notif.wav'
            : '/assets/audio/sound-notif.wav';
    }

    function getAudioContext() {
        if (notifAudioCtx) return notifAudioCtx;
        var Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!Ctx) return null;
        try {
            notifAudioCtx = new Ctx();
        } catch (e) {
            notifAudioCtx = null;
        }
        return notifAudioCtx;
    }

    function loadNotifAudioBuffer() {
        if (notifAudioBuffer) return Promise.resolve(notifAudioBuffer);
        if (notifAudioLoadPromise) return notifAudioLoadPromise;
        var ctx = getAudioContext();
        if (!ctx || typeof fetch !== 'function') return Promise.resolve(null);
        notifAudioLoadPromise = fetch(getNotifAudioSrc())
            .then(function (r) {
                if (!r.ok) throw new Error('audio fetch failed');
                return r.arrayBuffer();
            })
            .then(function (arr) {
                return new Promise(function (resolve, reject) {
                    var res = ctx.decodeAudioData(arr.slice(0), resolve, reject);
                    if (res && typeof res.then === 'function') {
                        res.then(resolve, reject);
                    }
                });
            })
            .then(function (decoded) {
                notifAudioBuffer = decoded;
                return decoded;
            })
            .catch(function () {
                notifAudioLoadPromise = null;
                return null;
            });
        return notifAudioLoadPromise;
    }

    function getNotifAudio() {
        if (notifAudio || typeof Audio !== 'function') return notifAudio;
        notifAudio = new Audio(getNotifAudioSrc());
        notifAudio.preload = 'auto';
        return notifAudio;
    }

    function removeUnlockListeners() {
        if (typeof document === 'undefined') return;
        ['click', 'touchend', 'keydown'].forEach(function (evtName) {
            document.removeEventListener(evtName, unlockNotifAudio, true);
        });
    }

    function unlockNotifAudio() {
        if (notifAudioUnlocked || notifUnlockInFlight) return;
        notifUnlockInFlight = true;
        var ctx = getAudioContext();
        if (ctx) {
            loadNotifAudioBuffer();
            var resumeP = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
            resumeP.then(function () {
                if (ctx.state === 'running') {
                    notifAudioUnlocked = true;
                    notifUnlockInFlight = false;
                    removeUnlockListeners();
                    if (pendingSoundOnGesture) {
                        pendingSoundOnGesture = false;
                        playNotificationSound();
                    }
                    return;
                }
                notifUnlockInFlight = false;
            }).catch(function () {
                notifUnlockInFlight = false;
            });
            return;
        }
        var audio = getNotifAudio();
        if (!audio) {
            notifUnlockInFlight = false;
            return;
        }
        try {
            audio.muted = true;
            audio.volume = 0;
            var p = audio.play();
            if (p && typeof p.then === 'function') {
                p.then(function () {
                    audio.pause();
                    audio.currentTime = 0;
                    audio.muted = false;
                    audio.volume = 1;
                    notifAudioUnlocked = true;
                    notifUnlockInFlight = false;
                    removeUnlockListeners();
                    if (pendingSoundOnGesture) {
                        pendingSoundOnGesture = false;
                        playNotificationSound();
                    }
                }).catch(function () {
                    audio.muted = false;
                    audio.volume = 1;
                    notifUnlockInFlight = false;
                });
            } else {
                notifAudioUnlocked = true;
                notifUnlockInFlight = false;
                removeUnlockListeners();
            }
        } catch (e) {
            notifUnlockInFlight = false;
        }
    }

    function playHtmlAudioFallback() {
        if (typeof Audio !== 'function') return;
        try {
            var player = new Audio(getNotifAudioSrc());
            player.muted = false;
            player.volume = 1;
            var p = player.play();
            if (p && typeof p.then === 'function') {
                p.then(function () {
                    notifAudioUnlocked = true;
                    pendingSoundOnGesture = false;
                    removeUnlockListeners();
                }).catch(function () {
                    pendingSoundOnGesture = true;
                });
            }
        } catch (e) {
            pendingSoundOnGesture = true;
        }
    }

    function isNotificationSoundEnabled() {
        try {
            var raw = localStorage.getItem('ts-notif-prefs');
            if (!raw) return true;
            var prefs = JSON.parse(raw);
            if (!prefs || typeof prefs !== 'object') return true;
            if (prefs.all === false || prefs.sound === false) return false;
            return true;
        } catch (e) {
            return true;
        }
    }

    function playNotificationSound(forcePreview) {
        if (!forcePreview && !isNotificationSoundEnabled()) return;
        var now = Date.now();
        if (now - lastSoundPlayedAt < 350) return;
        lastSoundPlayedAt = now;

        var ctx = getAudioContext();
        if (ctx) {
            var resumeP = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
            Promise.all([resumeP, loadNotifAudioBuffer()]).then(function (res) {
                var buf = res[1];
                if (buf && ctx.state === 'running') {
                    var src = ctx.createBufferSource();
                    src.buffer = buf;
                    src.connect(ctx.destination);
                    src.start(0);
                    notifAudioUnlocked = true;
                    pendingSoundOnGesture = false;
                    removeUnlockListeners();
                } else {
                    playHtmlAudioFallback();
                }
            }).catch(function () {
                playHtmlAudioFallback();
            });
            return;
        }
        playHtmlAudioFallback();
    }

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        ['click', 'touchend', 'keydown'].forEach(function (evtName) {
            document.addEventListener(evtName, unlockNotifAudio, { passive: true, capture: true });
        });
    }

    var alertsSeeded = false;
    var knownNotifIds = null;
    var knownChatTimestamps = null;

    function normalizePhoneDigits(raw) {
        var d = String(raw || '').replace(/\D+/g, '');
        if (d.indexOf('62') === 0 && d.length >= 10) {
            d = '0' + d.slice(2);
        }
        return d;
    }

    function getCurrentStorefrontIdentity() {
        var session = null;
        var profile = null;
        try { session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null'); } catch (e) { }
        try { profile = JSON.parse(localStorage.getItem('ts-profile-data') || 'null'); } catch (e) { }
        var name = ((session && session.user && session.user.full_name) || (profile && (profile.fullName || profile.name)) || '').trim();
        var phone = normalizePhoneDigits((session && session.user && session.user.phone) || (profile && profile.phone) || '');
        return { name: name, phone: phone, isLoggedIn: Boolean(session && session.user) };
    }

    var READ_NOTIF_KEY = 'tamansatwa:readNotifIds';
    var READ_CHAT_KEY = 'tamansatwa:readChatStamps';
    var latestNotifItems = [];
    var latestUserThreads = [];

    function getReadMap(key) {
        try {
            var parsed = JSON.parse(localStorage.getItem(key) || '{}');
            return (parsed && typeof parsed === 'object') ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function setReadMap(key, map) {
        try {
            localStorage.setItem(key, JSON.stringify(map));
        } catch (e) { }
    }

    function markNotificationRead(id) {
        if (!id) return;
        var map = getReadMap(READ_NOTIF_KEY);
        map[id] = true;
        setReadMap(READ_NOTIF_KEY, map);
        updateActivityBadgeDom();
        pushPreferencesToApi({ read_notif_ids: map });
    }

    function markAllNotificationsRead(ids) {
        var map = getReadMap(READ_NOTIF_KEY);
        var list = Array.isArray(ids) && ids.length
            ? ids
            : latestNotifItems.map(function (n) { return n && n.id; }).filter(Boolean);
        list.forEach(function (id) {
            if (id) map[id] = true;
        });
        setReadMap(READ_NOTIF_KEY, map);
        updateActivityBadgeDom();
        pushPreferencesToApi({ read_notif_ids: map });
    }

    function markChatThreadRead(id, stamp) {
        if (!id) return;
        var map = getReadMap(READ_CHAT_KEY);
        if (stamp) {
            map[id] = stamp;
        } else {
            var found = latestUserThreads.find(function (t) { return t && t.id === id; });
            if (found) {
                map[id] = String(found.updated_at || '') + '|' + String(found.last_message || '');
            } else {
                map[id] = map[id] || '__read__';
            }
        }
        setReadMap(READ_CHAT_KEY, map);
        updateActivityBadgeDom();
        pushPreferencesToApi({ read_chat_stamps: map });
    }

    function updateActivityBadgeDom() {
        if (typeof document === 'undefined') return;
        var readNotifs = getReadMap(READ_NOTIF_KEY);
        var readChats = getReadMap(READ_CHAT_KEY);

        var unreadNotifCount = 0;
        latestNotifItems.forEach(function (n) {
            if (n && n.id && !readNotifs[n.id]) {
                unreadNotifCount += 1;
            }
        });

        var unreadChatCount = 0;
        latestUserThreads.forEach(function (t) {
            if (!t || !t.id) return;
            var stamp = String(t.updated_at || '') + '|' + String(t.last_message || '');
            if (readChats[t.id] !== stamp) {
                unreadChatCount += 1;
            }
        });

        var hasUnread = (unreadNotifCount + unreadChatCount) > 0;
        document.querySelectorAll('.un-notification').forEach(function (el) {
            el.classList.toggle('is-unread', hasUnread);
            var dot = el.querySelector('.bull-activity');
            if (dot) {
                dot.style.display = hasUnread ? 'block' : 'none';
            }
        });
        var allTab = document.querySelector('[data-chat-tab="all"]');
        var unreadTab = document.querySelector('[data-chat-tab="unread"]');
        var notifTab = document.querySelector('[data-chat-tab="notif"]');
        if (allTab) allTab.classList.toggle('has-unread', unreadChatCount > 0);
        if (unreadTab) unreadTab.classList.toggle('has-unread', unreadChatCount > 0);
        if (notifTab) notifTab.classList.toggle('has-unread', unreadNotifCount > 0);
    }

    function checkIncomingAlerts() {
        if (typeof window === 'undefined') return;
        var pathName = (window.location.pathname || '').split('/').pop() || 'index.html';
        if (pathName === 'login-register.html') return;

        var ident = getCurrentStorefrontIdentity();
        var hasRealIdentPhone = Boolean(ident.phone && ident.phone !== '081200000000');
        var hasRealIdentName = Boolean(ident.name && ident.name.toLowerCase() !== 'member tamansatwa');
        var hasToken = Boolean(getAccessToken());
        var canCheckChats = Boolean(ident.isLoggedIn && hasToken && (hasRealIdentPhone || hasRealIdentName));
        var openChatId = '';
        if (pathName === 'chat-detail.html') {
            try {
                openChatId = new URLSearchParams(window.location.search).get('id') || '';
            } catch (e) { }
        }

        Promise.all([
            request('/notifications?page_size=20').catch(function () { return null; }),
            canCheckChats ? request('/chats?page_size=20').catch(function () { return null; }) : Promise.resolve(null)
        ]).then(function (results) {
            var notifRes = results[0];
            var chatRes = results[1];
            var shouldRing = false;
            var hasNewNotif = false;

            if (notifRes && Array.isArray(notifRes.items)) {
                latestNotifItems = notifRes.items;
                var nextNotifIds = {};
                notifRes.items.forEach(function (n) {
                    if (n && n.id) {
                        nextNotifIds[n.id] = true;
                        if (alertsSeeded && knownNotifIds && !knownNotifIds[n.id]) {
                            shouldRing = true;
                            hasNewNotif = true;
                        }
                    }
                });
                knownNotifIds = nextNotifIds;
            }

            if (!canCheckChats) {
                latestUserThreads = [];
                knownChatTimestamps = {};
            } else if (chatRes && Array.isArray(chatRes.items)) {
                var nextChats = {};
                var matchedThreads = [];
                chatRes.items.forEach(function (t) {
                    if (!t || !t.id) return;
                    var tBuyerPhone = normalizePhoneDigits(t.buyer_phone);
                    var tSellerPhone = normalizePhoneDigits(t.seller_phone);
                    var sameBuyer =
                        (hasRealIdentPhone && tBuyerPhone !== '081200000000' && tBuyerPhone === ident.phone) ||
                        (hasRealIdentName && String(t.buyer_name || '').toLowerCase() === ident.name.toLowerCase());
                    var sameSeller =
                        (hasRealIdentPhone && tSellerPhone !== '081200000000' && tSellerPhone === ident.phone) ||
                        (hasRealIdentName && String(t.seller_name || '').toLowerCase() === ident.name.toLowerCase());
                    if (!sameBuyer && !sameSeller) return;

                    matchedThreads.push(t);
                    var stamp = String(t.updated_at || '') + '|' + String(t.last_message || '');
                    if (t.id === openChatId) {
                        var rc = getReadMap(READ_CHAT_KEY);
                        if (rc[t.id] !== stamp) {
                            rc[t.id] = stamp;
                            setReadMap(READ_CHAT_KEY, rc);
                        }
                    }
                    nextChats[t.id] = stamp;
                    if (
                        alertsSeeded &&
                        knownChatTimestamps &&
                        knownChatTimestamps[t.id] &&
                        knownChatTimestamps[t.id] !== stamp &&
                        t.id !== openChatId
                    ) {
                        shouldRing = true;
                    } else if (
                        alertsSeeded &&
                        knownChatTimestamps &&
                        !knownChatTimestamps[t.id] &&
                        t.id !== openChatId
                    ) {
                        shouldRing = true;
                    }
                });
                latestUserThreads = matchedThreads;
                knownChatTimestamps = nextChats;
            }

            updateActivityBadgeDom();

            if (!alertsSeeded) {
                alertsSeeded = true;
            } else {
                if (hasNewNotif && typeof window.CustomEvent === 'function') {
                    window.dispatchEvent(new window.CustomEvent('ts:new-notification'));
                }
                if (shouldRing) {
                    playNotificationSound();
                }
            }
        });
    }

    function syncLocalAvatarToApi() {
        try {
            var session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
            if (!session || !session.access_token || !session.user || !session.user.email) return;
            if (session.user.avatar_url) return;
            var emailKey = 'ts-avatar:' + String(session.user.email).trim().toLowerCase();
            var profile = null;
            try { profile = JSON.parse(localStorage.getItem('ts-profile-data') || 'null'); } catch (e) { }
            var localAvatar = localStorage.getItem(emailKey) || (profile && profile.avatar) || '';
            if (!localAvatar || localAvatar.indexOf('data:image/svg+xml') === 0 || localAvatar === 'images/avatar/11.jpg') return;
            var normalized = String(localAvatar).replace(/^https?:\/\/(?:127\.0\.0\.1|localhost):3001(?=\/v1\/)/i, '');
            if (!normalized || normalized.length > 500) return;
            request('/auth/me', {
                method: 'PATCH',
                headers: { Authorization: 'Bearer ' + session.access_token },
                body: { avatar_url: normalized }
            }).then(function (updated) {
                if (updated && updated.id) {
                    session.user = updated;
                    localStorage.setItem('tamansatwa:authSession', JSON.stringify(session));
                }
            }).catch(function () { });
        } catch (e) { }
    }

    var FAVORITES_KEY = 'tamansatwa:favorites';

    function getFavoritesList() {
        try {
            var parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function saveFavoritesList(list) {
        try {
            localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
        } catch (e) { }
    }

    function extractFavoriteFromCard(card) {
        if (!card) return null;
        var link = card.querySelector('a.body-card, a[href*="iklan-detail.html"], a[href*="petspot-detail.html"], a[href*="event-detail.html"]');
        var href = link ? (link.getAttribute('href') || '') : '';
        var id = '';
        try {
            var qIdx = href.indexOf('?');
            if (qIdx !== -1) {
                var usp = new URLSearchParams(href.slice(qIdx + 1));
                id = usp.get('id') || usp.get('slug') || '';
            }
        } catch (e) { }
        var titleEl = card.querySelector('h2, .title-card-iklan h2, .card-title');
        var title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : 'Iklan TAMANSATWA';
        if (!id) {
            id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('fav-' + Date.now());
        }
        var kind = 'iklan';
        if (href.indexOf('petspot-detail.html') !== -1) kind = 'petspot';
        else if (href.indexOf('event-detail.html') !== -1) kind = 'event';

        var imgEl = card.querySelector('img.img-cover, .cover-iklan img, img');
        var image = imgEl ? (imgEl.getAttribute('src') || imgEl.getAttribute('data-src') || '') : '';
        if (!image) image = 'images/iklan/iklan-bsh-1.jpg';

        var priceEl = card.querySelector('.starting-bad h4');
        var price = null;
        if (priceEl) {
            var rawPrice = priceEl.textContent.trim().toLowerCase();
            if (rawPrice.indexOf('adopsi') !== -1 || rawPrice.indexOf('gratis') !== -1) {
                price = 0;
            } else {
                var digits = rawPrice.replace(/\D+/g, '');
                if (digits) price = parseInt(digits, 10);
            }
        }
        return {
            id: id,
            kind: kind,
            title: title,
            image: image,
            price: price,
            views: 0
        };
    }

    var isApplyingRemoteSync = false;
    var pendingPrefPatch = {};
    var prefSyncTimer = null;
    var CART_DIRTY_KEY = 'tamansatwa:tokoCartDirtyAt';
    var _rawSetItem = (typeof Storage !== 'undefined' && Storage.prototype && Storage.prototype.setItem) ? Storage.prototype.setItem : null;
    var _rawRemoveItem = (typeof Storage !== 'undefined' && Storage.prototype && Storage.prototype.removeItem) ? Storage.prototype.removeItem : null;

    function markCartDirty() {
        try {
            if (_rawSetItem) _rawSetItem.call(window.localStorage, CART_DIRTY_KEY, String(Date.now()));
        } catch (e) { }
    }

    function clearCartDirty() {
        try {
            if (_rawRemoveItem) _rawRemoveItem.call(window.localStorage, CART_DIRTY_KEY);
        } catch (e) { }
    }

    function isCartDirtyRecently() {
        try {
            var ts = Number(localStorage.getItem(CART_DIRTY_KEY) || 0);
            return ts > 0 && (Date.now() - ts) < 15000;
        } catch (e) {
            return false;
        }
    }

    function patchAuthMeState(body, extraOpts) {
        try {
            var session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
            if (!session || !session.access_token || !session.user) return Promise.resolve(null);
            var sendPatch = function (tok) {
                return request('/auth/me', {
                    method: 'PATCH',
                    headers: { Authorization: 'Bearer ' + tok },
                    body: body,
                    keepalive: Boolean(extraOpts && extraOpts.keepalive)
                });
            };
            return sendPatch(session.access_token).then(function (updated) {
                if (updated && updated.id) {
                    session.user = updated;
                    localStorage.setItem('tamansatwa:authSession', JSON.stringify(session));
                }
                return updated;
            }).catch(function (err) {
                if (err && err.status === 401 && session.refresh_token) {
                    return request('/auth/refresh', {
                        method: 'POST',
                        body: { refresh_token: session.refresh_token }
                    }).then(function (refreshed) {
                        if (!refreshed || !refreshed.access_token) return null;
                        session = Object.assign({}, session, refreshed);
                        localStorage.setItem('tamansatwa:authSession', JSON.stringify(session));
                        return sendPatch(refreshed.access_token).then(function (u2) {
                            if (u2 && u2.id) {
                                session.user = u2;
                                localStorage.setItem('tamansatwa:authSession', JSON.stringify(session));
                            }
                            return u2;
                        });
                    }).catch(function () { return null; });
                }
                return null;
            });
        } catch (e) {
            return Promise.resolve(null);
        }
    }

    function pushFavoritesToApi(list) {
        return patchAuthMeState({ favorites: list });
    }

    function pushCartToApi(cart) {
        var list = Array.isArray(cart) ? cart : [];
        return patchAuthMeState({ cart: list }, { keepalive: true }).then(function (updated) {
            if (updated && updated.id) {
                clearCartDirty();
            }
            return updated;
        });
    }

    function pushPreferencesToApi(patch) {
        if (!patch || typeof patch !== 'object') return;
        pendingPrefPatch = Object.assign({}, pendingPrefPatch, patch);
        if (prefSyncTimer) clearTimeout(prefSyncTimer);
        prefSyncTimer = setTimeout(function () {
            var payload = pendingPrefPatch;
            pendingPrefPatch = {};
            patchAuthMeState({ preferences: payload });
        }, 250);
    }

    function getLocalCartList() {
        try {
            var parsed = JSON.parse(localStorage.getItem('tamansatwa:tokoCart') || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function syncUserStateFromApi() {
        try {
            var session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
            if (!session || !session.access_token || !session.user) return;
            var fetchMe = function (tok) {
                return request('/auth/me', { headers: { Authorization: 'Bearer ' + tok } });
            };
            fetchMe(session.access_token).catch(function (err) {
                if (err && err.status === 401 && session.refresh_token) {
                    return request('/auth/refresh', {
                        method: 'POST',
                        body: { refresh_token: session.refresh_token }
                    }).then(function (refreshed) {
                        if (!refreshed || !refreshed.access_token) return null;
                        session = Object.assign({}, session, refreshed);
                        localStorage.setItem('tamansatwa:authSession', JSON.stringify(session));
                        return fetchMe(refreshed.access_token);
                    }).catch(function (refreshErr) {
                        if (refreshErr && refreshErr.status === 401) {
                            localStorage.removeItem('tamansatwa:authSession');
                        }
                        return null;
                    });
                }
                return null;
            }).then(function (me) {
                if (!me || !me.id) return;
                session.user = me;
                localStorage.setItem('tamansatwa:authSession', JSON.stringify(session));
                if (typeof window.syncHeaderUserAvatars === 'function') {
                    window.syncHeaderUserAvatars();
                }
                if (typeof window.CustomEvent === 'function') {
                    window.dispatchEvent(new window.CustomEvent('ts:auth-synced', { detail: me }));
                }

                isApplyingRemoteSync = true;
                try {
                    // 1. Favorites
                    var remoteFavs = Array.isArray(me.favorites) ? me.favorites : [];
                    var localFavs = getFavoritesList();
                    if (remoteFavs.length > 0) {
                        saveFavoritesList(remoteFavs);
                        syncFavoriteButtons();
                        if (typeof window.CustomEvent === 'function') {
                            window.dispatchEvent(new window.CustomEvent('ts:favorites-updated', { detail: remoteFavs }));
                        }
                    } else if (localFavs.length > 0) {
                        pushFavoritesToApi(localFavs);
                    }

                    // 2. Cart (database is source of truth, unless local cart was just modified and is still syncing)
                    var remoteCart = Array.isArray(me.cart) ? me.cart : [];
                    var localCart = getLocalCartList();
                    if (isCartDirtyRecently()) {
                        pushCartToApi(localCart);
                    } else {
                        localStorage.setItem('tamansatwa:tokoCart', JSON.stringify(remoteCart));
                        if (typeof window.syncHeaderCartBadge === 'function') window.syncHeaderCartBadge();
                        if (typeof window.CustomEvent === 'function') {
                            window.dispatchEvent(new window.CustomEvent('ts:cart-updated', { detail: remoteCart }));
                        }
                    }

                    // 3. Preferences (read states, notif prefs, theme, location filter)
                    var prefs = (me.preferences && typeof me.preferences === 'object') ? me.preferences : {};
                    if (prefs.read_notif_ids && typeof prefs.read_notif_ids === 'object') {
                        var mergedNotif = Object.assign({}, getReadMap(READ_NOTIF_KEY), prefs.read_notif_ids);
                        setReadMap(READ_NOTIF_KEY, mergedNotif);
                    }
                    if (prefs.read_chat_stamps && typeof prefs.read_chat_stamps === 'object') {
                        var mergedChat = Object.assign({}, getReadMap(READ_CHAT_KEY), prefs.read_chat_stamps);
                        setReadMap(READ_CHAT_KEY, mergedChat);
                    }
                    updateActivityBadgeDom();
                    if (prefs.notif_prefs && typeof prefs.notif_prefs === 'object') {
                        localStorage.setItem('ts-notif-prefs', JSON.stringify(prefs.notif_prefs));
                    }
                    if (prefs.theme === 'dark' || prefs.theme === 'light') {
                        localStorage.setItem('theme', prefs.theme);
                        localStorage.setItem('themeUserChoice', '1');
                        document.documentElement.setAttribute('data-theme', prefs.theme);
                    }
                    if (typeof prefs.user_location === 'string' && prefs.user_location) {
                        localStorage.setItem('tamansatwa:userLocation', prefs.user_location);
                    }
                } finally {
                    isApplyingRemoteSync = false;
                }
            }).catch(function () { });
        } catch (e) { }
    }

    if (typeof window !== 'undefined' && typeof Storage !== 'undefined' && Storage.prototype && Storage.prototype.setItem) {
        var _origSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            _origSetItem.apply(this, arguments);
            if (isApplyingRemoteSync || this !== window.localStorage) return;
            if (key === 'tamansatwa:tokoCart') {
                markCartDirty();
                try { pushCartToApi(JSON.parse(value || '[]')); } catch (e) { }
            } else if (key === 'ts-notif-prefs') {
                try { pushPreferencesToApi({ notif_prefs: JSON.parse(value || '{}') }); } catch (e) { }
            } else if (key === 'theme') {
                if (value === 'dark' || value === 'light') pushPreferencesToApi({ theme: value });
            } else if (key === 'tamansatwa:userLocation') {
                if (value) pushPreferencesToApi({ user_location: String(value) });
            }
        };
        if (Storage.prototype.removeItem) {
            var _origRemoveItem = Storage.prototype.removeItem;
            Storage.prototype.removeItem = function (key) {
                _origRemoveItem.apply(this, arguments);
                if (isApplyingRemoteSync || this !== window.localStorage) return;
                if (key === 'tamansatwa:tokoCart') {
                    markCartDirty();
                    pushCartToApi([]);
                }
            };
        }
    }

    function toggleFavoriteItem(item, forceState) {
        if (!item || !item.id) return false;
        var list = getFavoritesList();
        var idx = list.findIndex(function (x) { return x && x.id === item.id && (x.kind || 'iklan') === (item.kind || 'iklan'); });
        var shouldAdd = typeof forceState === 'boolean' ? forceState : (idx === -1);
        if (shouldAdd) {
            if (idx === -1) {
                list.unshift(item);
            } else {
                list[idx] = Object.assign({}, list[idx], item);
            }
        } else if (idx !== -1) {
            list.splice(idx, 1);
        }
        saveFavoritesList(list);
        pushFavoritesToApi(list);
        return shouldAdd;
    }

    function syncFavoriteButtons() {
        if (typeof document === 'undefined') return;
        var list = getFavoritesList();
        var favMap = {};
        list.forEach(function (x) {
            if (x && x.id) favMap[(x.kind || 'iklan') + ':' + x.id] = true;
        });
        document.querySelectorAll('.btnLike input[type="checkbox"]').forEach(function (cb) {
            var card = cb.closest('.item-card-gradual, .swiper-slide, .card');
            var info = extractFavoriteFromCard(card);
            if (!info) return;
            cb.checked = Boolean(favMap[info.kind + ':' + info.id]);
        });
    }

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        document.addEventListener('change', function (event) {
            var target = event.target;
            if (!target || target.type !== 'checkbox' || !target.closest('.btnLike')) return;
            var card = target.closest('.item-card-gradual, .swiper-slide, .card');
            var info = extractFavoriteFromCard(card);
            if (!info) return;
            toggleFavoriteItem(info, target.checked);
            var btnLike = target.closest('.btnLike');
            var countEl = btnLike ? btnLike.querySelector('.count-likes') : null;
            if (countEl) {
                var baseCount = parseInt(countEl.textContent || '0', 10) || 0;
                countEl.textContent = String(Math.max(0, baseCount + (target.checked ? 1 : -1)));
            }
        });

        function initStorefrontLocationGate() {
            if (typeof window === 'undefined' || typeof document === 'undefined' || !navigator.geolocation) return;
            if (window.isSecureContext === false) return;
            var pathName = (window.location.pathname || '').split('/').pop() || 'index.html';
            if (pathName === 'login-register.html') return;

            var GATE_ID = 'tsGeoGateOverlay';

            function removeGate() {
                var el = document.getElementById(GATE_ID);
                if (el && el.parentNode) el.parentNode.removeChild(el);
            }

            function dismissForSession() {
                try { sessionStorage.setItem('ts:geoGateSkipped', '1'); } catch (_e) { }
                removeGate();
            }

            function showGate(mode, errText) {
                var existing = document.getElementById(GATE_ID);
                if (!existing) {
                    existing = document.createElement('div');
                    existing.id = GATE_ID;
                    existing.setAttribute('role', 'dialog');
                    existing.setAttribute('aria-modal', 'true');
                    existing.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(7,10,14,0.72);backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;padding:12px;';
                    existing.addEventListener('click', function (ev) {
                        if (ev.target === existing) dismissForSession();
                    });
                    document.body.appendChild(existing);
                }

                var isDenied = mode === 'denied';
                var titleText = isDenied
                    ? 'Aktifkan Izin Lokasi di Browser'
                    : 'Temukan Pet Spot & Ongkir Akurat di Sekitarmu';
                var btnLabel = isDenied ? 'Saya Sudah Izinkan, Coba Lagi' : 'Aktifkan Lokasi';

                var benefitsHtml = isDenied
                    ? '<p style="margin:0 0 14px;font-size:12.5px;line-height:1.55;color:#cbd5e1;text-align:left;">Akses lokasi sedang nonaktif di browser Anda. Klik ikon pengaturan di sebelah kiri alamat URL → pilih <strong>Location: Allow</strong> agar jarak Pet Spot &amp; ongkir lebih akurat.</p>'
                    : '<ul style="list-style:none;margin:0 0 16px;padding:0;display:flex;flex-direction:column;gap:9px;text-align:left;">' +
                        '<li style="display:flex;align-items:flex-start;gap:9px;font-size:12.5px;line-height:1.45;color:#e2e8f0;"><i class="ri-map-pin-2-line" style="color:#2eb872;font-size:16px;margin-top:1px;flex-shrink:0;"></i><span><strong>Klinik &amp; Pet Spot terdekat</strong> otomatis diurutkan dari lokasimu.</span></li>' +
                        '<li style="display:flex;align-items:flex-start;gap:9px;font-size:12.5px;line-height:1.45;color:#e2e8f0;"><i class="ri-truck-line" style="color:#2eb872;font-size:16px;margin-top:1px;flex-shrink:0;"></i><span><strong>Estimasi ongkir lebih tepat</strong> saat belanja kebutuhan satwa.</span></li>' +
                        '<li style="display:flex;align-items:flex-start;gap:9px;font-size:12.5px;line-height:1.45;color:#e2e8f0;"><i class="ri-shield-check-line" style="color:#2eb872;font-size:16px;margin-top:1px;flex-shrink:0;"></i><span><strong>Privasi terjaga</strong> — hanya dipakai saat aplikasi dibuka &amp; tidak dibagikan ke pihak lain.</span></li>' +
                      '</ul>';

                existing.innerHTML =
                    '<div style="width:min(420px,100%);background:#13171b;border:1px solid rgba(46,184,114,0.28);border-radius:20px;padding:18px 18px 20px;text-align:center;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,0.55);font-family:Poppins,sans-serif;">' +
                        '<div style="width:38px;height:4px;border-radius:999px;background:rgba(255,255,255,0.18);margin:0 auto 14px;"></div>' +
                        '<div style="width:48px;height:48px;margin:0 auto 12px;border-radius:50%;background:rgba(46,184,114,0.14);border:1px solid rgba(46,184,114,0.35);color:#2eb872;display:flex;align-items:center;justify-content:center;font-size:22px;"><i class="ri-map-pin-user-line"></i></div>' +
                        '<h3 style="margin:0 0 12px;font-size:15.5px;font-weight:700;color:#ffffff;line-height:1.35;">' + titleText + '</h3>' +
                        benefitsHtml +
                        (errText ? '<p style="margin:0 0 12px;padding:8px 10px;border-radius:10px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.35);color:#fca5a5;font-size:11.5px;line-height:1.45;text-align:left;">' + errText + '</p>' : '') +
                        '<button type="button" id="tsGeoGateBtn" style="width:100%;padding:12px 16px;border-radius:999px;border:0;background:#2eb872;color:#052e16;font-size:13.5px;font-weight:700;cursor:pointer;">' + btnLabel + '</button>' +
                        '<button type="button" id="tsGeoGateSkip" style="width:100%;margin-top:8px;padding:9px 14px;border-radius:999px;border:0;background:transparent;color:#94a3b8;font-size:12.5px;font-weight:500;cursor:pointer;">Nanti Saja</button>' +
                    '</div>';

                var skipBtn = document.getElementById('tsGeoGateSkip');
                if (skipBtn) {
                    skipBtn.onclick = dismissForSession;
                }

                var btn = document.getElementById('tsGeoGateBtn');
                if (btn) {
                    btn.onclick = function () {
                        btn.disabled = true;
                        btn.textContent = 'Meminta Izin...';
                        var settled = false;
                        var hardTimer = setTimeout(function () {
                            if (settled) return;
                            settled = true;
                            showGate(mode, 'Browser belum merespons izin lokasi. Anda bisa klik "Nanti Saja" atau pilih lokasi manual di peta.');
                        }, 5500);
                        navigator.geolocation.getCurrentPosition(
                            function (pos) {
                                if (settled) return;
                                settled = true;
                                clearTimeout(hardTimer);
                                try {
                                    localStorage.setItem('tamansatwa:lastGeoCoords', JSON.stringify({
                                        lat: pos.coords.latitude,
                                        lng: pos.coords.longitude,
                                        accuracy: pos.coords.accuracy,
                                        at: Date.now()
                                    }));
                                } catch (_e) { }
                                removeGate();
                            },
                            function (err) {
                                if (settled) return;
                                settled = true;
                                clearTimeout(hardTimer);
                                if (err && err.code === err.PERMISSION_DENIED) {
                                    showGate('denied', 'Izin lokasi belum diaktifkan di browser.');
                                } else {
                                    showGate(mode, 'Gagal mendeteksi GPS saat ini. Anda bisa klik "Nanti Saja" dan pilih titik manual di peta.');
                                }
                            },
                            { enableHighAccuracy: false, maximumAge: 60000, timeout: 5000 }
                        );
                    };
                }
            }

            try {
                if (sessionStorage.getItem('ts:geoGateSkipped') === '1') return;
            } catch (_e) { }

            if (navigator.permissions && typeof navigator.permissions.query === 'function') {
                navigator.permissions.query({ name: 'geolocation' }).then(function (status) {
                    if (status.state === 'granted') {
                        removeGate();
                    } else {
                        showGate(status.state === 'denied' ? 'denied' : 'prompt');
                    }
                    status.onchange = function () {
                        if (status.state === 'granted') removeGate();
                    };
                }).catch(function () {
                    showGate('prompt');
                });
            } else {
                showGate('prompt');
            }
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function () {
                syncFavoriteButtons();
                initStorefrontLocationGate();
            });
        } else {
            syncFavoriteButtons();
            initStorefrontLocationGate();
        }
        setTimeout(syncUserStateFromApi, 400);
        setTimeout(syncLocalAvatarToApi, 800);
        setTimeout(checkIncomingAlerts, 1200);
        setInterval(checkIncomingAlerts, 4000);
    }
})(window);
