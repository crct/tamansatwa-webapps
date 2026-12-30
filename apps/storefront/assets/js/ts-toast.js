(function () {
	'use strict';

	var DEFAULT_DURATION = 7000;
	var hideTimer = null;
	var rootEl = null;
	var progressEl = null;

	var TOAST_TYPES = {
		success: {
			className: 'is-success',
			icon: 'ri-checkbox-circle-line',
			defaultTitle: 'Berhasil'
		},
		warning: {
			className: 'is-warning',
			icon: 'ri-error-warning-line',
			defaultTitle: 'Perhatian'
		},
		error: {
			className: 'is-error',
			icon: 'ri-close-circle-line',
			defaultTitle: 'Terjadi Kesalahan'
		}
	};

	function ensureRoot() {
		if (rootEl) {
			return rootEl;
		}

		rootEl = document.createElement('div');
		rootEl.id = 'tsTopToast';
		rootEl.className = 'ts-top-toast';
		rootEl.setAttribute('role', 'status');
		rootEl.setAttribute('aria-live', 'polite');
		rootEl.setAttribute('aria-hidden', 'true');
		rootEl.innerHTML =
			'<div class="ts-top-toast-inner">' +
				'<div class="ts-top-toast-icon" aria-hidden="true"><i></i></div>' +
				'<img class="ts-top-toast-thumb" alt="" hidden>' +
				'<div class="ts-top-toast-content">' +
					'<strong class="ts-top-toast-title"></strong>' +
					'<p class="ts-top-toast-text"></p>' +
				'</div>' +
				'<a class="ts-top-toast-action" hidden></a>' +
				'<button type="button" class="ts-top-toast-close" aria-label="Tutup notifikasi">' +
					'<i class="ri-close-line" aria-hidden="true"></i>' +
				'</button>' +
			'</div>' +
			'<div class="ts-top-toast-progress" aria-hidden="true"><span></span></div>';

		document.body.appendChild(rootEl);
		progressEl = rootEl.querySelector('.ts-top-toast-progress span');

		rootEl.querySelector('.ts-top-toast-close').addEventListener('click', function (event) {
			event.stopPropagation();
			hide();
		});

		rootEl.querySelector('.ts-top-toast-inner').addEventListener('click', function (event) {
			if (event.target.closest('.ts-top-toast-close') || event.target.closest('.ts-top-toast-action')) {
				return;
			}
			var href = rootEl.getAttribute('data-href');
			if (href) {
				window.location.href = href;
			}
		});

		return rootEl;
	}

	function clearTimer() {
		if (hideTimer) {
			clearTimeout(hideTimer);
			hideTimer = null;
		}
	}

	function hide() {
		var el = ensureRoot();
		clearTimer();
		el.classList.remove('is-active', 'is-bottom', 'is-clickable', 'is-success', 'is-warning', 'is-error');
		el.removeAttribute('data-href');

		var actionEl = el.querySelector('.ts-top-toast-action');
		if (actionEl) {
			actionEl.hidden = true;
			actionEl.removeAttribute('href');
			actionEl.textContent = '';
		}

		Object.keys(TOAST_TYPES).forEach(function (type) {
			el.classList.remove(TOAST_TYPES[type].className);
		});

		el.setAttribute('aria-hidden', 'true');

		if (progressEl) {
			progressEl.style.animation = 'none';
		}
	}

	function show(options) {
		var opts = options || {};
		var type = TOAST_TYPES[opts.type] ? opts.type : 'success';
		var config = TOAST_TYPES[type];
		var duration = Number(opts.duration) > 0 ? Number(opts.duration) : DEFAULT_DURATION;
		var el = ensureRoot();
		var iconWrapEl = el.querySelector('.ts-top-toast-icon');
		var iconEl = el.querySelector('.ts-top-toast-icon i');
		var thumbEl = el.querySelector('.ts-top-toast-thumb');
		var titleEl = el.querySelector('.ts-top-toast-title');
		var textEl = el.querySelector('.ts-top-toast-text');
		var actionEl = el.querySelector('.ts-top-toast-action');

		hide();

		Object.keys(TOAST_TYPES).forEach(function (key) {
			el.classList.remove(TOAST_TYPES[key].className);
		});

		el.classList.add(config.className);
		if (opts.position === 'bottom') {
			el.classList.add('is-bottom');
		}
		var targetHref = opts.actionHref || opts.href || '';
		if (targetHref) {
			el.classList.add('is-clickable');
			el.setAttribute('data-href', targetHref);
		}
		if (actionEl) {
			if (targetHref && opts.actionLabel) {
				actionEl.href = targetHref;
				actionEl.textContent = opts.actionLabel;
				actionEl.hidden = false;
			} else {
				actionEl.hidden = true;
				actionEl.removeAttribute('href');
				actionEl.textContent = '';
			}
		}
		iconEl.className = config.icon;
		if (thumbEl && iconWrapEl) {
			if (opts.image) {
				thumbEl.src = opts.image;
				thumbEl.alt = opts.title || '';
				thumbEl.hidden = false;
				iconWrapEl.hidden = true;
			} else {
				thumbEl.hidden = true;
				thumbEl.removeAttribute('src');
				iconWrapEl.hidden = false;
			}
		}
		titleEl.textContent = opts.title || config.defaultTitle;
		textEl.textContent = opts.message || '';
		textEl.hidden = !opts.message;

		if (progressEl) {
			progressEl.style.animation = 'none';
			progressEl.offsetHeight;
			progressEl.style.animation = 'tsToastProgress ' + (duration / 1000) + 's linear forwards';
		}

		el.setAttribute('aria-hidden', 'false');

		window.requestAnimationFrame(function () {
			el.classList.add('is-active');
		});

		hideTimer = window.setTimeout(hide, duration);

		return {
			hide: hide
		};
	}

	function getFieldLabel(field) {
		if (!field) {
			return 'Field';
		}

		if (field.id) {
			var label = document.querySelector('label[for="' + field.id + '"]');
			if (label) {
				return label.textContent.replace(/\*/g, '').trim();
			}
		}

		var wrappedLabel = field.closest('.pi-field, .form-group, .mb-3, .ts-filter-field');
		if (wrappedLabel) {
			var innerLabel = wrappedLabel.querySelector('label, .pi-label, .form-label');
			if (innerLabel) {
				return innerLabel.textContent.replace(/\*/g, '').trim();
			}
		}

		return field.getAttribute('placeholder') || field.getAttribute('name') || 'Field';
	}

	function validateForm(form, options) {
		if (!form || form.checkValidity()) {
			return true;
		}

		var opts = options || {};
		var invalidField = form.querySelector(':invalid');

		if (invalidField) {
			var fieldLabel = getFieldLabel(invalidField);

			if (invalidField.validity.valueMissing) {
				show({
					type: 'warning',
					title: opts.requiredTitle || 'Field belum lengkap',
					message: opts.requiredMessage || (fieldLabel + ' wajib diisi.'),
					duration: opts.duration
				});
			} else if (invalidField.validity.typeMismatch || invalidField.validity.patternMismatch) {
				show({
					type: 'error',
					title: opts.invalidTitle || 'Format tidak valid',
					message: invalidField.validationMessage || (fieldLabel + ' tidak valid.'),
					duration: opts.duration
				});
			} else {
				show({
					type: 'error',
					title: opts.errorTitle || 'Data tidak valid',
					message: invalidField.validationMessage || (fieldLabel + ' perlu diperbaiki.'),
					duration: opts.duration
				});
			}

			if (typeof invalidField.focus === 'function') {
				invalidField.focus();
			}

			return false;
		}

		show({
			type: 'warning',
			title: opts.formTitle || 'Form belum lengkap',
			message: opts.formMessage || 'Lengkapi semua field yang wajib diisi.',
			duration: opts.duration
		});

		return false;
	}

	function initValidatedForms() {
		document.addEventListener('submit', function (event) {
			var form = event.target;
			if (!form || form.tagName !== 'FORM' || !form.hasAttribute('data-ts-validate')) {
				return;
			}

			if (!form.checkValidity()) {
				event.preventDefault();
				event.stopPropagation();
				validateForm(form);
			}
		}, true);
	}

	function showConfirmModal(options) {
		var opts = typeof options === 'string' ? { message: options } : (options || {});
		var title = opts.title || 'Konfirmasi';
		var message = opts.message || 'Apakah kamu yakin ingin melanjutkan?';
		var confirmLabel = opts.confirmLabel || 'Ya, Lanjutkan';
		var cancelLabel = opts.cancelLabel || 'Batal';
		var isDanger = opts.danger !== false;

		return new Promise(function (resolve) {
			if (!document.getElementById('tsConfirmStyle')) {
				var style = document.createElement('style');
				style.id = 'tsConfirmStyle';
				style.textContent =
					'.ts-confirm-backdrop{position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,.62);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .18s ease;}' +
					'.ts-confirm-backdrop.is-open{opacity:1;}' +
					'.ts-confirm-card{width:100%;max-width:340px;background:#1c1f22;color:#fff;border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:20px;box-shadow:0 18px 40px rgba(0,0,0,.45);transform:translateY(10px) scale(.97);transition:transform .18s ease;}' +
					'.ts-confirm-backdrop.is-open .ts-confirm-card{transform:translateY(0) scale(1);}' +
					'[data-theme=light] .ts-confirm-card{background:#fff;color:#111827;border-color:rgba(12,12,12,.1);}' +
					'.ts-confirm-title{margin:0 0 8px;font-size:16px;font-weight:700;line-height:1.3;}' +
					'.ts-confirm-msg{margin:0 0 18px;font-size:13px;line-height:1.5;color:#a0a7b0;}' +
					'[data-theme=light] .ts-confirm-msg{color:#4b5563;}' +
					'.ts-confirm-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;}' +
					'.ts-confirm-btn{border:0;border-radius:999px;padding:10px 14px;font-size:13px;font-weight:600;cursor:pointer;transition:opacity .15s ease;}' +
					'.ts-confirm-btn:active{opacity:.85;}' +
					'.ts-confirm-btn--cancel{background:rgba(255,255,255,.08);color:#e5e7eb;}' +
					'[data-theme=light] .ts-confirm-btn--cancel{background:#f3f4f6;color:#374151;}' +
					'.ts-confirm-btn--ok{background:#2eb872;color:#fff;}' +
					'.ts-confirm-btn--danger{background:#ef4444;color:#fff;}';
				document.head.appendChild(style);
			}

			var backdrop = document.createElement('div');
			backdrop.className = 'ts-confirm-backdrop';
			backdrop.setAttribute('role', 'dialog');
			backdrop.setAttribute('aria-modal', 'true');
			backdrop.innerHTML =
				'<div class="ts-confirm-card">' +
					'<h3 class="ts-confirm-title"></h3>' +
					'<p class="ts-confirm-msg"></p>' +
					'<div class="ts-confirm-actions">' +
						'<button type="button" class="ts-confirm-btn ts-confirm-btn--cancel"></button>' +
						'<button type="button" class="ts-confirm-btn ' + (isDanger ? 'ts-confirm-btn--danger' : 'ts-confirm-btn--ok') + '"></button>' +
					'</div>' +
				'</div>';

			backdrop.querySelector('.ts-confirm-title').textContent = title;
			backdrop.querySelector('.ts-confirm-msg').textContent = message;
			var cancelBtn = backdrop.querySelector('.ts-confirm-btn--cancel');
			var okBtn = backdrop.querySelector(isDanger ? '.ts-confirm-btn--danger' : '.ts-confirm-btn--ok');
			cancelBtn.textContent = cancelLabel;
			okBtn.textContent = confirmLabel;

			var settled = false;
			function close(result) {
				if (settled) return;
				settled = true;
				backdrop.classList.remove('is-open');
				document.removeEventListener('keydown', onKeyDown);
				window.setTimeout(function () {
					if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
					resolve(result);
				}, 180);
			}

			function onKeyDown(e) {
				if (e.key === 'Escape') close(false);
			}

			cancelBtn.addEventListener('click', function () { close(false); });
			okBtn.addEventListener('click', function () { close(true); });
			backdrop.addEventListener('click', function (e) {
				if (e.target === backdrop) close(false);
			});
			document.addEventListener('keydown', onKeyDown);

			document.body.appendChild(backdrop);
			window.requestAnimationFrame(function () {
				backdrop.classList.add('is-open');
			});
		});
	}

	window.TSConfirm = showConfirmModal;

	window.TSToast = {
		DEFAULT_DURATION: DEFAULT_DURATION,
		show: show,
		hide: hide,
		confirm: showConfirmModal,
		success: function (title, message, duration) {
			return show({ type: 'success', title: title, message: message, duration: duration });
		},
		warning: function (title, message, duration) {
			return show({ type: 'warning', title: title, message: message, duration: duration });
		},
		error: function (title, message, duration) {
			return show({ type: 'error', title: title, message: message, duration: duration });
		},
		validateForm: validateForm,
		init: function () {
			ensureRoot();
			initValidatedForms();
			window.addEventListener('pagehide', hide);
			window.addEventListener('pageshow', function (event) {
				if (event.persisted) {
					hide();
				}
			});
		}
	};

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', function () {
			window.TSToast.init();
		});
	} else {
		window.TSToast.init();
	}
})();
