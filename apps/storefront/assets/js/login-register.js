(function () {
    'use strict';

    function initVideo() {
        var video = document.querySelector('.lr-video');
        if (!video) {
            return;
        }
        video.play().catch(function () {
            /* autoplay may be blocked */
        });
    }

    function initPanels() {
        var panelLogin = document.getElementById('lrPanelLogin');
        var panelRegister = document.getElementById('lrPanelRegister');
        var showRegister = document.getElementById('lrShowRegister');
        var showLogin = document.getElementById('lrShowLogin');

        if (!panelLogin || !panelRegister) {
            return;
        }

        function openLogin() {
            panelLogin.hidden = false;
            panelRegister.hidden = true;
        }

        function openRegister() {
            panelLogin.hidden = true;
            panelRegister.hidden = false;
        }

        if (showRegister) {
            showRegister.addEventListener('click', openRegister);
        }

        if (showLogin) {
            showLogin.addEventListener('click', openLogin);
        }

        var params = new URLSearchParams(window.location.search);
        if (params.get('mode') === 'register') {
            openRegister();
        }
    }

    function getPostAuthRedirect() {
        try {
            var raw = new URLSearchParams(window.location.search).get('redirect') || '';
            var val = decodeURIComponent(raw).trim();
            if (!val || /^[a-z]+:/i.test(val) || val.indexOf('//') === 0) {
                return 'index.html';
            }
            return val;
        } catch (e) {
            return 'index.html';
        }
    }

    function normalizePhone08(raw) {
        var trimmed = String(raw || '').trim();
        if (!trimmed || trimmed.indexOf('@') !== -1 || /[a-zA-Z]/.test(trimmed)) {
            return trimmed;
        }
        var digits = trimmed.replace(/\D/g, '');
        if (!digits) return trimmed;
        if (digits.indexOf('62') === 0) {
            return '0' + digits.slice(2);
        }
        if (digits.indexOf('8') === 0) {
            return '0' + digits;
        }
        return digits;
    }

    function bindStandardPhone08(el) {
        if (!el) return;
        var sync = function () {
            var next = normalizePhone08(el.value);
            if (next && next !== el.value) {
                el.value = next;
            }
        };
        el.addEventListener('blur', sync);
        el.addEventListener('change', sync);
        el.addEventListener('input', function () {
            var val = String(el.value || '').trim();
            if (/^(\+?62|8)\d{7,}$/.test(val) || /^8$/.test(val)) {
                sync();
            }
        });
        setTimeout(sync, 150);
        setTimeout(sync, 450);
        setTimeout(sync, 1000);
    }

    function saveAuthSession(payload) {
        try {
            try {
                sessionStorage.removeItem('ts:welcomePromoShown');
                sessionStorage.setItem('ts:pendingLoginPopup', '1');
            } catch (e) { }
            localStorage.setItem('tamansatwa:authSession', JSON.stringify(Object.assign({
                loggedIn: true,
                loggedInAt: new Date().toISOString()
            }, payload || {})));
            if (payload && payload.user) {
                var existing = {};
                try { existing = JSON.parse(localStorage.getItem('ts-profile-data') || '{}') || {}; } catch (e) { }
                var sameUser = existing.email && payload.user.email && existing.email === payload.user.email;
                if (!sameUser) {
                    try {
                        localStorage.removeItem('tamansatwa:tokoOrders');
                        localStorage.removeItem('tamansatwa:rekberTransactions');
                        localStorage.removeItem('tamansatwa:escrowCodes');
                        localStorage.removeItem('tamansatwa:userAds');
                        localStorage.removeItem('tamansatwa:shippingInfo');
                        localStorage.removeItem('tamansatwa:tokoCart');
                        localStorage.removeItem('tamansatwaCart');
                        localStorage.removeItem('pelnigoCart');
                    } catch (e) { }
                }
                try {
                    localStorage.setItem('tamansatwa:cartOwner', String(payload.user.id || payload.user.email || ''));
                } catch (e) { }
                var savedAvatarForEmail = '';
                try {
                    var em = String(payload.user.email || '').trim().toLowerCase();
                    if (payload.user.avatar_url) {
                        savedAvatarForEmail = payload.user.avatar_url;
                        if (em) localStorage.setItem('ts-avatar:' + em, payload.user.avatar_url);
                    } else if (em) {
                        savedAvatarForEmail = localStorage.getItem('ts-avatar:' + em) || '';
                    }
                } catch (e) { }
                var dummyAddress = 'Jl. Kemang Raya No. 12, Bangka, Kec. Mampang Prapatan, Jakarta Selatan 12730';
                var dummyBio = 'Pecinta kucing BSH & Maine Coon. Aktif jual beli dan sharing tips perawatan satwa.';
                var joinLabel = '';
                if (payload.user.created_at) {
                    var jd = new Date(payload.user.created_at);
                    if (!isNaN(jd.getTime())) {
                        var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
                        joinLabel = months[jd.getMonth()] + ' ' + jd.getFullYear();
                    }
                }
                var nextCity = payload.user.city || (sameUser ? existing.city : '') || '';
                var nextAddr = payload.user.address || ((sameUser && existing.address && existing.address !== dummyAddress) ? existing.address : nextCity);
                var nextProfile = {
                    fullName: payload.user.full_name || 'Member TAMANSATWA',
                    username: (payload.user.email ? String(payload.user.email).split('@')[0] : '') || 'member',
                    email: payload.user.email || '',
                    phone: payload.user.phone || (sameUser && existing.phone !== '+6281312345678' ? existing.phone : '') || '',
                    city: nextCity,
                    address: nextAddr,
                    locationNote: payload.user.location_note || (sameUser ? (existing.locationNote || '') : ''),
                    lat: typeof payload.user.lat === 'number' ? payload.user.lat : (sameUser ? (existing.lat ?? null) : null),
                    lng: typeof payload.user.lng === 'number' ? payload.user.lng : (sameUser ? (existing.lng ?? null) : null),
                    bio: payload.user.bio || ((sameUser && existing.bio && existing.bio !== dummyBio) ? existing.bio : ''),
                    joinDate: joinLabel || (sameUser && existing.joinDate !== 'Maret 2021' ? existing.joinDate : '') || '',
                    isVerified: typeof payload.user.is_verified === 'boolean' ? payload.user.is_verified : false,
                    avatar: savedAvatarForEmail || (sameUser && existing.avatar && existing.avatar !== 'images/avatar/11.jpg' ? existing.avatar : '')
                };
                localStorage.setItem('ts-profile-data', JSON.stringify(nextProfile));
                if (Array.isArray(payload.user.favorites)) {
                    localStorage.setItem('tamansatwa:favorites', JSON.stringify(payload.user.favorites));
                }
                if (Array.isArray(payload.user.cart)) {
                    localStorage.setItem('tamansatwa:tokoCart', JSON.stringify(payload.user.cart));
                }
                if (payload.user.preferences && typeof payload.user.preferences === 'object') {
                    var prefs = payload.user.preferences;
                    if (prefs.read_notif_ids) localStorage.setItem('tamansatwa:readNotifIds', JSON.stringify(prefs.read_notif_ids));
                    if (prefs.read_chat_stamps) localStorage.setItem('tamansatwa:readChatStamps', JSON.stringify(prefs.read_chat_stamps));
                    if (prefs.notif_prefs) localStorage.setItem('ts-notif-prefs', JSON.stringify(prefs.notif_prefs));
                    if (prefs.theme === 'dark' || prefs.theme === 'light') {
                        localStorage.setItem('theme', prefs.theme);
                        localStorage.setItem('themeUserChoice', '1');
                    }
                    if (prefs.user_location) localStorage.setItem('tamansatwa:userLocation', prefs.user_location);
                }
            }
        } catch (e) { }
    }

    function initForms() {
        var loginForm = document.getElementById('lrLoginForm');
        var registerForm = document.getElementById('lrRegisterForm');

        bindStandardPhone08(document.getElementById('lrLoginIdentifier'));
        bindStandardPhone08(document.getElementById('lrRegisterPhone'));
        bindStandardPhone08(document.getElementById('lrForgotIdentifier'));

        if (loginForm) {
            loginForm.addEventListener('submit', function (event) {
                event.preventDefault();
                if (window.TSToast && !window.TSToast.validateForm(loginForm)) {
                    return;
                }
                if (!loginForm.checkValidity()) {
                    loginForm.reportValidity();
                    return;
                }
                var identifierInput = document.getElementById('lrLoginIdentifier');
                var phoneHidden = loginForm.querySelector('.lr-phone-full');
                var passwordInput = document.getElementById('lrLoginPassword') || loginForm.querySelector('input[type="password"]');
                var identifier = normalizePhone08(
                    identifierInput
                        ? identifierInput.value.trim()
                        : (phoneHidden ? phoneHidden.value.trim() : '')
                );
                var loginPass = passwordInput ? passwordInput.value : '';

                var reqLogin = window.TS_API
                    ? window.TS_API.loginMember(identifier, loginPass)
                    : fetch('/v1/auth/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ identifier: identifier, password: loginPass })
                    }).then(function (r) {
                        if (!r.ok) {
                            return r.json().catch(function () { return null; }).then(function (err) {
                                throw new Error((err && (err.message || (err.error && err.error.message))) || 'No. HP/Email atau password salah.');
                            });
                        }
                        return r.json();
                    });

                reqLogin.then(function (session) {
                    saveAuthSession({
                        phone: (session && session.user && session.user.phone) || identifier,
                        name: (session && session.user && session.user.full_name) || '',
                        email: (session && session.user && session.user.email) || '',
                        access_token: session ? session.access_token : '',
                        refresh_token: session ? session.refresh_token : '',
                        user: session ? session.user : null
                    });
                    window.location.href = getPostAuthRedirect();
                }).catch(function (err) {
                    if (window.TSToast) {
                        window.TSToast.warning('Login gagal', (err && err.message) || 'No. HP/Email atau password salah.');
                    }
                });
            });
        }

        if (registerForm) {
            registerForm.addEventListener('submit', function (event) {
                event.preventDefault();
                if (window.TSToast && !window.TSToast.validateForm(registerForm)) {
                    return;
                }
                if (!registerForm.checkValidity()) {
                    registerForm.reportValidity();
                    return;
                }

                var password = (document.getElementById('lrRegisterPassword') || {}).value;
                var passwordConfirm = (document.getElementById('lrRegisterPasswordConfirm') || {}).value;

                if (password !== passwordConfirm) {
                    if (window.TSToast) {
                        window.TSToast.warning('Password tidak cocok', 'Ulangi password harus sama dengan password.');
                    }
                    return;
                }

                var nameInput = document.getElementById('lrRegisterName') || registerForm.querySelector('input[type="text"]');
                var emailInput = document.getElementById('lrRegisterEmail');
                var phoneInput = document.getElementById('lrRegisterPhone');
                var phoneHidden = registerForm.querySelector('.lr-phone-full');
                var regName = nameInput ? nameInput.value.trim() : '';
                var regEmail = emailInput ? emailInput.value.trim().toLowerCase() : '';
                var regPhone = normalizePhone08(
                    phoneInput
                        ? phoneInput.value.trim()
                        : (phoneHidden ? phoneHidden.value.trim() : '')
                );

                var regPayload = {
                    full_name: regName || 'Member TAMANSATWA',
                    phone: regPhone,
                    password: password
                };
                if (regEmail) {
                    regPayload.email = regEmail;
                }

                var reqRegister = window.TS_API
                    ? window.TS_API.registerMember(regPayload)
                    : fetch('/v1/auth/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(regPayload)
                    }).then(function (r) {
                        if (!r.ok) {
                            return r.json().catch(function () { return null; }).then(function (err) {
                                throw new Error((err && (err.message || (err.error && err.error.message))) || 'Registrasi gagal.');
                            });
                        }
                        return r.json();
                    });

                reqRegister.then(function (session) {
                    saveAuthSession({
                        name: regName,
                        phone: regPhone,
                        email: (session && session.user && session.user.email) || regEmail || '',
                        access_token: session ? session.access_token : '',
                        refresh_token: session ? session.refresh_token : '',
                        user: session ? session.user : null
                    });
                    try {
                        var profile = JSON.parse(localStorage.getItem('ts-profile-data') || '{}') || {};
                        if (regName) profile.fullName = regName;
                        if (regPhone) profile.phone = regPhone;
                        if (regEmail) profile.email = regEmail;
                        localStorage.setItem('ts-profile-data', JSON.stringify(profile));
                    } catch (e) { }

                    if (window.TSToast) {
                        window.TSToast.success('Akun dibuat', 'Selamat datang di TAMANSATWA!');
                    }
                    setTimeout(function () {
                        window.location.href = getPostAuthRedirect();
                    }, 900);
                }).catch(function (err) {
                    if (window.TSToast) {
                        window.TSToast.warning('Registrasi gagal', (err && err.message) || 'Nomor HP atau email sudah terdaftar.');
                    }
                });
            });
        }
    }

    function initPhoneFields() {
        var PHONE_PREFIX = '+62';
        var wraps = document.querySelectorAll('.lr-phone-wrap');

        wraps.forEach(function (wrap) {
            var input = wrap.querySelector('.lr-input-phone');
            var hidden = wrap.querySelector('.lr-phone-full');
            var digitsEl = wrap.querySelector('.lr-phone-digits');
            var display = wrap.querySelector('.lr-phone-display');

            if (!input || !digitsEl) {
                return;
            }

            function normalizeDigits(value) {
                var digits = value.replace(/\D/g, '');

                if (digits.charAt(0) === '0') {
                    digits = digits.slice(1);
                }

                return digits;
            }

            function renderDigitGroups(digits) {
                digitsEl.innerHTML = '';

                for (var i = 0; i < digits.length; i += 3) {
                    var group = document.createElement('span');
                    group.className = 'lr-phone-group';
                    group.textContent = digits.slice(i, i + 3);
                    digitsEl.appendChild(group);
                }
            }

            function syncPhoneValue() {
                var digits = normalizeDigits(input.value);

                if (input.value !== digits) {
                    input.value = digits;
                }

                renderDigitGroups(digits);
                wrap.classList.toggle('has-value', digits.length > 0);

                if (hidden) {
                    hidden.value = digits ? PHONE_PREFIX + digits : '';
                }
            }

            if (display) {
                display.addEventListener('click', function () {
                    input.focus();
                });
            }

            input.addEventListener('input', syncPhoneValue);
            input.addEventListener('blur', syncPhoneValue);
        });
    }

    function initForgotModal() {
        var openBtn = document.getElementById('lrForgotPassword');
        var modalEl = document.getElementById('lrForgotModal');
        var form = document.getElementById('lrForgotForm');
        var submitBtn = document.getElementById('lrForgotSubmit');
        var identifierInput = document.getElementById('lrForgotIdentifier');
        var otpInput = document.getElementById('lrForgotOtp');
        var sendOtpBtn = document.getElementById('lrSendOtpBtn');
        var newPassInput = document.getElementById('lrForgotNewPass');
        var confirmPassInput = document.getElementById('lrForgotConfirmPass');

        if (!openBtn || !modalEl || typeof bootstrap === 'undefined' || !bootstrap.Modal) {
            return;
        }

        var modal = bootstrap.Modal.getOrCreateInstance(modalEl);

        openBtn.addEventListener('click', function () {
            var loginIdent = document.getElementById('lrLoginIdentifier');
            if (identifierInput && loginIdent && loginIdent.value.trim()) {
                identifierInput.value = normalizePhone08(loginIdent.value.trim());
            } else if (identifierInput && identifierInput.value.trim()) {
                identifierInput.value = normalizePhone08(identifierInput.value.trim());
            }
            if (otpInput) otpInput.value = '';
            if (newPassInput) newPassInput.value = '';
            if (confirmPassInput) confirmPassInput.value = '';
            modal.show();
        });

        if (sendOtpBtn) {
            sendOtpBtn.addEventListener('click', function () {
                var identifier = normalizePhone08(identifierInput ? identifierInput.value.trim() : '');
                if (identifier.length < 3) {
                    if (window.TSToast) {
                        window.TSToast.warning('Akun belum diisi', 'Masukkan nomor HP atau email terdaftar terlebih dahulu.');
                    }
                    if (identifierInput) identifierInput.focus();
                    return;
                }
                sendOtpBtn.disabled = true;
                sendOtpBtn.textContent = 'Mengirim...';
                var reqOtp = window.TS_API
                    ? window.TS_API.post('/auth/forgot-password', { identifier: identifier })
                    : fetch('/v1/auth/forgot-password', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ identifier: identifier })
                    }).then(function (r) {
                        if (!r.ok) {
                            return r.json().catch(function () { return null; }).then(function (err) {
                                throw new Error((err && (err.message || (err.error && err.error.message))) || 'Gagal mengirim OTP.');
                            });
                        }
                        return r.json();
                    });

                reqOtp.then(function (res) {
                    if (window.TSToast) {
                        window.TSToast.success('OTP Diproses', (res && res.message) || 'Jika akun terdaftar, kode OTP 6 digit telah dikirim.');
                    }
                    if (otpInput) otpInput.focus();
                }).catch(function (err) {
                    if (window.TSToast) {
                        window.TSToast.warning('Gagal kirim OTP', (err && err.message) || 'Silakan coba beberapa saat lagi.');
                    }
                }).finally(function () {
                    sendOtpBtn.disabled = false;
                    sendOtpBtn.textContent = 'Kirim Kode OTP';
                });
            });
        }

        modalEl.addEventListener('shown.bs.modal', function () {
            document.body.classList.add('ts-filter-scroll-lock');
            if (identifierInput && !identifierInput.value.trim()) {
                identifierInput.focus();
            } else if (otpInput) {
                otpInput.focus();
            }
        });

        modalEl.addEventListener('hidden.bs.modal', function () {
            document.body.classList.remove('ts-filter-scroll-lock');
        });

        if (form) {
            form.addEventListener('submit', function (event) {
                event.preventDefault();
                var identifier = normalizePhone08(identifierInput ? identifierInput.value.trim() : '');
                var otpCode = otpInput ? otpInput.value.replace(/\D/g, '').trim() : '';
                var pass = newPassInput ? newPassInput.value : '';
                var confirm = confirmPassInput ? confirmPassInput.value : '';

                if (identifier.length < 3) {
                    if (window.TSToast) {
                        window.TSToast.warning('Akun belum diisi', 'Masukkan nomor HP atau email yang terdaftar.');
                    }
                    if (identifierInput) identifierInput.focus();
                    return;
                }
                if (!/^\d{6}$/.test(otpCode)) {
                    if (window.TSToast) {
                        window.TSToast.warning('Kode OTP tidak valid', 'Masukkan 6 digit kode OTP yang dikirim.');
                    }
                    if (otpInput) otpInput.focus();
                    return;
                }
                if (pass.length < 8) {
                    if (window.TSToast) {
                        window.TSToast.warning('Password terlalu pendek', 'Password baru minimal 8 karakter.');
                    }
                    if (newPassInput) newPassInput.focus();
                    return;
                }
                if (pass !== confirm) {
                    if (window.TSToast) {
                        window.TSToast.warning('Password tidak cocok', 'Konfirmasi password baru harus sama.');
                    }
                    if (confirmPassInput) confirmPassInput.focus();
                    return;
                }

                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = 'Menyimpan...';
                }

                var reqReset = window.TS_API
                    ? window.TS_API.post('/auth/reset-password', { identifier: identifier, otp_code: otpCode, new_password: pass })
                    : fetch('/v1/auth/reset-password', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ identifier: identifier, otp_code: otpCode, new_password: pass })
                    }).then(function (r) {
                        if (!r.ok) {
                            return r.json().catch(function () { return null; }).then(function (err) {
                                throw new Error((err && (err.message || (err.error && err.error.message))) || 'Kode OTP tidak valid atau sudah kedaluwarsa.');
                            });
                        }
                        return r.json();
                    });

                reqReset.then(function () {
                    modal.hide();
                    var loginIdent = document.getElementById('lrLoginIdentifier');
                    if (loginIdent) loginIdent.value = identifier;
                    if (window.TSToast) {
                        window.TSToast.success('Password diperbarui', 'Silakan masuk menggunakan password baru Anda.');
                    }
                }).catch(function (err) {
                    if (window.TSToast) {
                        window.TSToast.warning('Gagal reset password', (err && err.message) || 'Kode OTP tidak valid atau sudah kedaluwarsa.');
                    }
                }).finally(function () {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Simpan Password Baru';
                    }
                });
            });
        }
    }

    function initPasswordToggles() {
        document.querySelectorAll('.lr-password-wrap').forEach(function (wrap) {
            var input = wrap.querySelector('input');
            var btn = wrap.querySelector('.lr-pass-toggle');
            if (!input || !btn) return;
            btn.addEventListener('click', function () {
                var isHidden = input.type === 'password';
                input.type = isHidden ? 'text' : 'password';
                btn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
                btn.setAttribute('aria-label', isHidden ? 'Sembunyikan password' : 'Tampilkan password');
                var icon = btn.querySelector('i');
                if (icon) {
                    icon.className = isHidden ? 'ri-eye-off-line' : 'ri-eye-line';
                }
            });
        });
    }

    var FIREBASE_CONFIG = {
        apiKey: 'AIzaSyA7FQ1UMqV_F52wm90JhdpKs70fJtmHL0M',
        authDomain: 'tamansatwa-d9cbc.firebaseapp.com',
        projectId: 'tamansatwa-d9cbc',
        storageBucket: 'tamansatwa-d9cbc.firebasestorage.app',
        messagingSenderId: '478988074471',
        appId: '1:478988074471:web:63fa4771e0318ac976d142',
        measurementId: 'G-1MK9G7CJNC'
    };

    function handleFirebaseUserSession(fbUser) {
        if (!fbUser || typeof fbUser.getIdToken !== 'function') return Promise.resolve();
        return fbUser.getIdToken().then(function (idToken) {
            if (!window.TS_API || typeof window.TS_API.loginWithFirebase !== 'function') {
                throw new Error('API client belum tersedia.');
            }
            return window.TS_API.loginWithFirebase(idToken);
        }).then(function (res) {
            saveAuthSession({
                access_token: res && res.access_token,
                refresh_token: res && res.refresh_token,
                user: res && res.user,
                provider: 'google',
                name: res && res.user && res.user.full_name,
                phone: res && res.user && res.user.phone
            });
            if (window.TSToast) {
                window.TSToast.success('Berhasil masuk dengan Google', 'Mengalihkan ke halaman utama TAMANSATWA...');
            }
            setTimeout(function () {
                window.location.href = getPostAuthRedirect();
            }, 600);
        });
    }

    function initGoogleFirebaseAuth() {
        var socialBtns = document.querySelectorAll('.lr-social-btn');
        if (!socialBtns.length) return;

        if (typeof window.firebase === 'undefined') {
            socialBtns.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    if (window.TSToast) {
                        window.TSToast.warning('Firebase SDK belum termuat', 'Periksa koneksi internet Anda lalu muat ulang halaman.');
                    }
                });
            });
            return;
        }

        if (!window.firebase.apps || !window.firebase.apps.length) {
            window.firebase.initializeApp(FIREBASE_CONFIG);
        }
        var auth = window.firebase.auth();
        var provider = new window.firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });

        auth.getRedirectResult().then(function (result) {
            if (result && result.user) {
                return handleFirebaseUserSession(result.user);
            }
        }).catch(function (err) {
            if (window.TSToast) {
                window.TSToast.warning('Login Google gagal', (err && err.message) || 'Silakan coba kembali.');
            }
        });

        socialBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                btn.disabled = true;
                auth.signInWithPopup(provider)
                    .then(function (result) {
                        return handleFirebaseUserSession(result && result.user);
                    })
                    .catch(function (err) {
                        var code = err && err.code;
                        if (code === 'auth/popup-blocked') {
                            return auth.signInWithRedirect(provider);
                        }
                        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
                            return;
                        }
                        if (window.TSToast) {
                            window.TSToast.warning('Login Google gagal', (err && err.message) || 'Pastikan domain ini diizinkan di Firebase Console.');
                        }
                    })
                    .finally(function () {
                        btn.disabled = false;
                    });
            });
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        initVideo();
        initPanels();
        initPhoneFields();
        initPasswordToggles();
        initForms();
        initGoogleFirebaseAuth();
        initForgotModal();
    });
})();
