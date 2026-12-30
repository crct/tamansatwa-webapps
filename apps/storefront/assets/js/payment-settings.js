(function () {
    'use strict';

    function formatRp(amount) {
        return 'Rp. ' + Math.round(Number(amount) || 0).toLocaleString('id-ID');
    }

    function formatAccountGroups(num) {
        var digits = String(num || '').replace(/\s+/g, '');
        return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    }

    function fetchSettings() {
        if (window.location.port === '5500' || window.location.pathname.indexOf('/apps/storefront/') !== -1) {
            return fetch('/v1/settings').then(function (r) {
                if (!r.ok) throw new Error('settings unavailable');
                return r.json();
            });
        }
        return fetch('/v1/settings')
            .then(function (r) {
                if (!r.ok) throw new Error('proxy unavailable');
                return r.json();
            })
            .catch(function () {
                return fetch('/v1/settings').then(function (r) {
                    if (!r.ok) throw new Error('settings unavailable');
                    return r.json();
                });
            });
    }

    function applyShippingSettings(cfg) {
        var map = {
            kurir_toko: cfg.shipping_kurir_toko_fee,
            jne_reguler: cfg.shipping_reguler_fee,
            gojek_instant: cfg.shipping_express_fee
        };
        var updatedAny = false;
        Object.keys(map).forEach(function (key) {
            var fee = map[key];
            if (typeof fee !== 'number') return;
            var radio = document.querySelector('input[name="payment-shipping"][value="' + key + '"]');
            if (!radio) return;
            radio.setAttribute('data-shipping-fee', String(fee));
            var optionEl = radio.closest('.payment-shipping-option');
            var feeEl = optionEl && optionEl.querySelector('.payment-shipping-fee');
            if (feeEl) {
                feeEl.textContent = fee === 0 ? 'Gratis' : formatRp(fee);
            }
            updatedAny = true;
        });

        if (updatedAny) {
            var checked = document.querySelector('input[name="payment-shipping"]:checked');
            if (checked) {
                checked.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
    }

    function applyQrisSettings(cfg) {
        if (cfg.qris_merchant_name) {
            document.querySelectorAll('.pq-qris-merchant-name').forEach(function (el) {
                el.textContent = cfg.qris_merchant_name;
            });
        }
        if (cfg.qris_nmid) {
            document.querySelectorAll('.pq-qris-nmid').forEach(function (el) {
                el.textContent = 'NMID: ' + cfg.qris_nmid;
            });
        }
    }

    function applyTransferSettings(cfg) {
        var rekEl = document.getElementById('ptRekNumber');
        if (rekEl && cfg.bca_account_no) {
            rekEl.textContent = formatAccountGroups(cfg.bca_account_no);
        }
        var ownerEl = document.querySelector('.pt-bank-owner');
        if (ownerEl && cfg.bca_account_name) {
            ownerEl.textContent = 'a.n. ' + cfg.bca_account_name;
        }
    }

    function applyEwalletSettings(cfg) {
        var walletNameEl = document.getElementById('peWalletName');
        var subtitle = document.getElementById('peWalletSubtitle');
        if (!subtitle) return;

        var rawName = (walletNameEl ? walletNameEl.textContent : '').toLowerCase();
        if (rawName.indexOf('gopay') !== -1 && cfg.ewallet_gopay_no) {
            subtitle.textContent = cfg.ewallet_gopay_no + ' · a.n. ' + (cfg.ewallet_gopay_name || cfg.store_name || 'TAMANSATWA OFC');
        } else if (rawName.indexOf('shopee') !== -1 && cfg.ewallet_shopeepay_no) {
            subtitle.textContent = cfg.ewallet_shopeepay_no + ' · a.n. ' + (cfg.ewallet_shopeepay_name || cfg.store_name || 'TAMANSATWA OFC');
        } else if (cfg.store_name && subtitle.textContent.indexOf('TAMANSATWA') === -1) {
            subtitle.textContent = subtitle.textContent + ' · ' + cfg.store_name;
        }
    }

    function applyChannelVisibility(cfg) {
        var map = {
            qris: cfg.payment_qris_enabled !== false,
            transfer_bank: cfg.payment_bca_enabled !== false || cfg.payment_mandiri_enabled !== false,
            gopay: cfg.payment_gopay_enabled !== false,
            shopeepay: cfg.payment_shopeepay_enabled !== false
        };
        Object.keys(map).forEach(function (key) {
            document.querySelectorAll('[data-pm-value="' + key + '"]').forEach(function (el) {
                el.hidden = !map[key];
            });
        });
    }

    window.TSPaymentSettings = {
        get: fetchSettings
    };

    document.addEventListener('DOMContentLoaded', function () {
        fetchSettings()
            .then(function (cfg) {
                if (!cfg) return;
                applyShippingSettings(cfg);
                applyQrisSettings(cfg);
                applyTransferSettings(cfg);
                applyEwalletSettings(cfg);
                applyChannelVisibility(cfg);
            })
            .catch(function () {
                // Keep static fallback values when backend is offline
            });
    });
})();
