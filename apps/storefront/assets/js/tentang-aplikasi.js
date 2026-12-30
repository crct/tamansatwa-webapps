(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', function () {
        var tabs = document.querySelectorAll('.ta-tab');
        var panels = document.querySelectorAll('.ta-panel');

        if (!tabs.length || !panels.length) {
            return;
        }

        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                var target = tab.getAttribute('data-panel');
                if (!target) {
                    return;
                }

                tabs.forEach(function (el) {
                    var isActive = el === tab;
                    el.classList.toggle('is-active', isActive);
                    el.setAttribute('aria-selected', isActive ? 'true' : 'false');
                });

                panels.forEach(function (panel) {
                    var isActive = panel.id === target;
                    panel.classList.toggle('is-active', isActive);
                    panel.hidden = !isActive;
                });
            });
        });

        var loader = window.TS_API
            ? window.TS_API.getSettings()
            : fetch('/v1/settings').then(function (r) { return r.json(); });

        loader.then(function (cfg) {
            if (!cfg) return;
            var contactCard = document.querySelector('.ta-contact-card');
            if (contactCard && cfg.email_cs) {
                contactCard.setAttribute('href', 'mailto:' + cfg.email_cs);
                var strongEl = contactCard.querySelector('strong');
                if (strongEl) strongEl.textContent = cfg.email_cs;
            }
            var versionEl = document.querySelector('.ta-version, [data-ta-version]');
            if (versionEl && cfg.app_version) {
                versionEl.textContent = 'Versi ' + cfg.app_version;
            }
            var waCard = document.getElementById('taWaCard');
            var waLabel = document.getElementById('taWaLabel');
            if (waCard && cfg.whatsapp_cs) {
                var digits = String(cfg.whatsapp_cs).replace(/\D+/g, '');
                if (digits.indexOf('0') === 0) digits = '62' + digits.slice(1);
                waCard.setAttribute('href', 'https://wa.me/' + digits);
                if (waLabel) waLabel.textContent = 'WhatsApp CS (' + cfg.whatsapp_cs + ')';
            }
        }).catch(function () {
            // Keep static fallback info
        });

        var csForm = document.getElementById('taCsForm');
        if (csForm) {
            csForm.addEventListener('submit', function (event) {
                event.preventDefault();
                var subjectEl = document.getElementById('taCsSubject');
                var messageEl = document.getElementById('taCsMessage');
                var submitBtn = document.getElementById('taCsSubmit');
                var subject = subjectEl ? subjectEl.value.trim() : '';
                var message = messageEl ? messageEl.value.trim() : '';

                if (subject.length < 3 || message.length < 5) {
                    if (window.TSToast) {
                        window.TSToast.warning('Pesan belum lengkap', 'Isi subjek minimal 3 karakter dan pesan minimal 5 karakter.');
                    }
                    return;
                }

                var session = null;
                var profile = null;
                try { session = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null'); } catch (e) { }
                try { profile = JSON.parse(localStorage.getItem('ts-profile-data') || 'null'); } catch (e) { }
                var name = (session && session.user && session.user.full_name) || (profile && profile.fullName) || 'Pengunjung TAMANSATWA';
                var phone = (session && session.user && session.user.phone) || (profile && profile.phone) || '081200000000';
                if (String(phone).length < 8) phone = '081200000000';

                if (submitBtn) submitBtn.disabled = true;

                var sender = window.TS_API && typeof window.TS_API.submitReport === 'function'
                    ? window.TS_API.submitReport({
                        kind: 'cs_message',
                        target_ref: 'tentang-aplikasi',
                        reporter_name: name,
                        reporter_phone: phone,
                        subject: subject.slice(0, 160),
                        message: message.slice(0, 1200)
                    })
                    : Promise.resolve(null);

                sender.then(function () {
                    csForm.reset();
                    if (window.TSToast) {
                        window.TSToast.success('Pesan terkirim', 'Tim CS TAMANSATWA akan segera menindaklanjuti pesan kamu.');
                    }
                }).catch(function () {
                    if (window.TSToast) {
                        window.TSToast.error('Gagal mengirim', 'Silakan coba lagi atau hubungi email/WhatsApp CS.');
                    }
                }).finally(function () {
                    if (submitBtn) submitBtn.disabled = false;
                });
            });
        }
    });
})();
