(function () {
	'use strict';

	function initTabs() {
		var tabs = document.querySelectorAll('.ta-tab');
		var panels = document.querySelectorAll('.ta-panel');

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

		try {
			var tabParam = String(new URLSearchParams(window.location.search).get('tab') || '').toLowerCase();
			var targetPanel = tabParam === 'kontak' || tabParam === 'contact'
				? 'epPanelContact'
				: (tabParam === 'keamanan' || tabParam === 'security' ? 'epPanelSecurity' : '');
			if (targetPanel) {
				var matchTab = document.querySelector('.ta-tab[data-panel="' + targetPanel + '"]');
				if (matchTab) matchTab.click();
			}
		} catch (e) { }
	}

	function bindAvatarPreview() {
		var input = document.getElementById('epAvatarInput');
		var preview = document.getElementById('epAvatarPreview');
		var trigger = document.getElementById('epAvatarTrigger');

		if (!input || !preview) {
			return;
		}

		if (trigger) {
			trigger.addEventListener('click', function () {
				input.click();
			});
		}

		input.addEventListener('change', function () {
			var file = input.files && input.files[0];
			if (!file || !file.type.match(/^image\//)) {
				return;
			}
			preview.src = URL.createObjectURL(file);
			preview.dataset.customAvatar = 'true';
		});
	}

	function fillForm(profile) {
		var fields = {
			epFullName: profile.fullName,
			epUsername: profile.username,
			epBio: profile.bio,
			epPhone: profile.phone,
			epEmail: profile.email,
			epAddress: profile.address,
			epLocationNote: profile.locationNote,
			epCity: profile.city
		};

		Object.keys(fields).forEach(function (id) {
			var el = document.getElementById(id);
			if (el) {
				el.value = fields[id] || '';
			}
		});

		var joinDate = document.getElementById('epJoinDate');
		if (joinDate) {
			joinDate.textContent = 'Bergabung sejak ' + (profile.joinDate || '-');
		}

		var preview = document.getElementById('epAvatarPreview');
		if (preview) {
			preview.src = window.TSEditProfilData.getAvatarSrc(profile);
			preview.dataset.customAvatar = 'false';
		}

		var verifiedBadge = document.getElementById('epVerifiedBadge');
		if (verifiedBadge) {
			verifiedBadge.hidden = !profile.isVerified;
		}

		if (window.TSEditProfilMap && window.TSEditProfilMap.applySavedCoords) {
			window.TSEditProfilMap.applySavedCoords(profile);
		}
	}

	function collectForm() {
		var preview = document.getElementById('epAvatarPreview');
		var avatar = preview && preview.dataset.customAvatar === 'true'
			? preview.src
			: (preview ? preview.getAttribute('src') : '');

		return {
			avatar: avatar,
			fullName: (document.getElementById('epFullName') || {}).value || '',
			username: (document.getElementById('epUsername') || {}).value || '',
			bio: (document.getElementById('epBio') || {}).value || '',
			phone: (document.getElementById('epPhone') || {}).value || '',
			email: (document.getElementById('epEmail') || {}).value || '',
			address: (document.getElementById('epAddress') || {}).value || '',
			locationNote: (document.getElementById('epLocationNote') || {}).value || '',
			city: (document.getElementById('epCity') || {}).value || '',
			lat: parseFloat((document.getElementById('epLat') || {}).value) || null,
			lng: parseFloat((document.getElementById('epLng') || {}).value) || null,
			joinDate: window.TSEditProfilData.get().joinDate,
			isVerified: window.TSEditProfilData.get().isVerified
		};
	}

	function getAuthSession() {
		try {
			return JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
		} catch (e) {
			return null;
		}
	}

	function resolveUploadUrl(url) {
		var val = String(url || '').trim();
		if (!val) return '';
		var isLiveServer = window.location.pathname.indexOf('/apps/storefront/') !== -1;
		if (isLiveServer) {
			if (val.indexOf('/v1/uploads/') === 0 || val.indexOf('/uploads/') === 0) {
				return val;
			}
			return val;
		}
		return val.replace(/^https?:\/\/(?:127\.0\.0\.1|localhost):3001(?=\/v1\/)/i, '');
	}

	function apiUrl(path) {
		var isLiveServer = window.location.pathname.indexOf('/apps/storefront/') !== -1;
		return (isLiveServer ? '/v1' : '/v1') + path;
	}

	function initForm() {
		var form = document.getElementById('epForm');
		if (!form || !window.TSEditProfilData) {
			return;
		}

		fillForm(window.TSEditProfilData.get());
		bindAvatarPreview();

		try {
			var pendingToastRaw = sessionStorage.getItem('tamansatwa:pendingToast');
			if (pendingToastRaw) {
				sessionStorage.removeItem('tamansatwa:pendingToast');
				var pendingToast = JSON.parse(pendingToastRaw);
				if (pendingToast && window.TSToast && typeof window.TSToast[pendingToast.type || 'warning'] === 'function') {
					window.TSToast[pendingToast.type || 'warning'](pendingToast.title || 'Perhatian', pendingToast.message || '');
				}
			}
		} catch (e) { }

		var session = getAuthSession();
		var token = session && session.access_token ? session.access_token : '';
		if (token) {
			fetch(apiUrl('/auth/me'), {
				headers: { Authorization: 'Bearer ' + token }
			})
				.then(function (r) { return r.ok ? r.json() : null; })
				.then(function (me) {
					if (!me || !me.id) return;
					var current = window.TSEditProfilData.get();
					var merged = Object.assign({}, current, {
						fullName: me.full_name || current.fullName,
						phone: me.phone || current.phone,
						email: me.email || current.email,
						city: typeof me.city === 'string' ? me.city : current.city,
						address: me.address !== undefined && me.address !== null ? me.address : (me.city || current.address),
						locationNote: me.location_note !== undefined && me.location_note !== null ? me.location_note : (current.locationNote || ''),
						bio: me.bio !== undefined && me.bio !== null ? me.bio : current.bio,
						lat: me.lat !== undefined && me.lat !== null ? me.lat : current.lat,
						lng: me.lng !== undefined && me.lng !== null ? me.lng : current.lng,
						avatar: me.avatar_url ? resolveUploadUrl(me.avatar_url) : current.avatar,
						isVerified: typeof me.is_verified === 'boolean' ? me.is_verified : current.isVerified,
						isProfileComplete: typeof me.is_profile_complete === 'boolean' ? me.is_profile_complete : current.isProfileComplete,
						missingProfileFields: Array.isArray(me.missing_profile_fields) ? me.missing_profile_fields : current.missingProfileFields
					});
					window.TSEditProfilData.save(merged);
					fillForm(merged);
				})
				.catch(function () { });
		}

		var isSubmitting = false;
		var submitBtn = form.querySelector('button[type="submit"]');
		var defaultSubmitText = submitBtn ? submitBtn.textContent : 'Simpan Perubahan';

		function focusInvalidFieldTab() {
			var firstInvalid = form.querySelector(':invalid');
			if (!firstInvalid) return;
			var panel = firstInvalid.closest('.ep-panel');
			if (panel && panel.hidden && panel.id) {
				var tabKey = panel.id.replace('epPanel', '').toLowerCase();
				var tabBtn = document.querySelector('.ep-tab[data-ep-tab="' + tabKey + '"]');
				if (tabBtn) tabBtn.click();
			}
		}

		function hasValidEpCoords() {
			var latVal = (document.getElementById('epLat') || {}).value;
			var lngVal = (document.getElementById('epLng') || {}).value;
			if (!latVal || !lngVal) return false;
			var lat = Number(latVal);
			var lng = Number(lngVal);
			return Number.isFinite(lat) && Number.isFinite(lng) && (Math.abs(lat) >= 0.0001 || Math.abs(lng) >= 0.0001);
		}

		var epAddressInput = document.getElementById('epAddress');
		if (epAddressInput) {
			epAddressInput.addEventListener('focus', function () {
				if (!hasValidEpCoords()) {
					epAddressInput.blur();
					var mapOpenBtn = document.getElementById('epMapOpen');
					if (mapOpenBtn) mapOpenBtn.click();
				}
			});
		}

		form.addEventListener('submit', function (event) {
			event.preventDefault();
			if (isSubmitting) {
				return;
			}

			if (window.TSToast && !window.TSToast.validateForm(form)) {
				focusInvalidFieldTab();
				return;
			}

			if (!form.checkValidity()) {
				focusInvalidFieldTab();
				form.reportValidity();
				return;
			}

			var password = (document.getElementById('epPasswordNew') || {}).value;
			var passwordConfirm = (document.getElementById('epPasswordConfirm') || {}).value;

			if (password || passwordConfirm) {
				if (password.length < 8) {
					if (window.TSToast) {
						window.TSToast.warning('Password terlalu pendek', 'Gunakan minimal 8 karakter untuk password baru.');
					}
					return;
				}
				if (password !== passwordConfirm) {
					if (window.TSToast) {
						window.TSToast.warning('Password tidak cocok', 'Konfirmasi password harus sama dengan password baru.');
					}
					return;
				}
			}

			var data = collectForm();
			if (String(data.address || '').trim().length > 0 && !hasValidEpCoords()) {
				if (window.TSToast) {
					window.TSToast.warning('Titik lokasi belum dipilih', 'Klik "Pilih di Peta" untuk menentukan titik lokasi alamat kamu.');
				}
				var kontakTab = document.querySelector('.ep-tab[data-ep-tab="kontak"]');
				if (kontakTab) kontakTab.click();
				var mapBtn = document.getElementById('epMapOpen');
				if (mapBtn) mapBtn.click();
				return;
			}

			isSubmitting = true;
			if (submitBtn) {
				submitBtn.disabled = true;
				submitBtn.textContent = 'Menyimpan...';
			}
			var avatarInput = document.getElementById('epAvatarInput');
			var avatarFile = avatarInput && avatarInput.files && avatarInput.files[0];

			var uploadAvatarPromise = avatarFile && window.TS_API && window.TS_API.uploadImage
				? window.TS_API.uploadImage(avatarFile)
					.then(function (up) { return up && up.url ? resolveUploadUrl(up.url) : data.avatar; })
					.catch(function () { return data.avatar; })
				: Promise.resolve(data.avatar);

			uploadAvatarPromise.then(function (finalAvatar) {
				data.avatar = finalAvatar;
				if (finalAvatar && finalAvatar.indexOf('data:image/svg+xml') !== 0 && data.email) {
					try {
						localStorage.setItem('ts-avatar:' + String(data.email).trim().toLowerCase(), finalAvatar);
					} catch (e) { }
				}
				window.TSEditProfilData.save(data);

				var activeSession = getAuthSession();
				var activeToken = activeSession && activeSession.access_token ? activeSession.access_token : '';
				if (!activeToken) {
					return null;
				}

				var cleanPhone = String(data.phone || '').trim();
				var cleanCity = String(data.city || '').trim();
				var cleanAddress = String(data.address || '').trim();
				var cleanLocationNote = String(data.locationNote || '').trim();
				var cleanBio = String(data.bio || '').trim();
				var apiPayload = {
					full_name: String(data.fullName || '').trim() || undefined,
					phone: cleanPhone.length >= 6 ? cleanPhone : null,
					address: cleanAddress || null,
					location_note: cleanLocationNote || null,
					bio: cleanBio || null,
					lat: typeof data.lat === 'number' && isFinite(data.lat) ? data.lat : null,
					lng: typeof data.lng === 'number' && isFinite(data.lng) ? data.lng : null
				};
				if (cleanCity.length >= 2) {
					apiPayload.city = cleanCity;
				}
				if (finalAvatar && finalAvatar.indexOf('data:image/svg+xml') !== 0) {
					var normalizedAvatar = String(finalAvatar).replace(/^https?:\/\/(?:127\.0\.0\.1|localhost):3001(?=\/v1\/)/i, '');
					apiPayload.avatar_url = normalizedAvatar;
				}
				if (password) {
					apiPayload.password = password;
				}

				function sendProfilePatch(bearer) {
					return fetch(apiUrl('/auth/me'), {
						method: 'PATCH',
						headers: {
							'Content-Type': 'application/json',
							Authorization: 'Bearer ' + bearer
						},
						body: JSON.stringify(apiPayload)
					});
				}

				return sendProfilePatch(activeToken)
					.then(function (r) {
						if (r.status === 401 && activeSession && activeSession.refresh_token) {
							return fetch(apiUrl('/auth/refresh'), {
								method: 'POST',
								headers: { 'Content-Type': 'application/json' },
								body: JSON.stringify({ refresh_token: activeSession.refresh_token })
							})
								.then(function (rr) { return rr.ok ? rr.json() : null; })
								.then(function (refreshed) {
									if (!refreshed || !refreshed.access_token) return null;
									activeSession = Object.assign({}, activeSession, refreshed);
									localStorage.setItem('tamansatwa:authSession', JSON.stringify(activeSession));
									return sendProfilePatch(refreshed.access_token).then(function (r2) {
										return r2.ok ? r2.json() : null;
									});
								});
						}
						return r.ok ? r.json() : null;
					})
					.then(function (updatedUser) {
						if (updatedUser && updatedUser.id) {
							activeSession.user = updatedUser;
							localStorage.setItem('tamansatwa:authSession', JSON.stringify(activeSession));
							var latest = window.TSEditProfilData.get();
							window.TSEditProfilData.save(Object.assign({}, latest, {
								isVerified: Boolean(updatedUser.is_verified),
								isProfileComplete: Boolean(updatedUser.is_profile_complete),
								missingProfileFields: Array.isArray(updatedUser.missing_profile_fields) ? updatedUser.missing_profile_fields : []
							}));
						}
					})
					.catch(function () { });
			}).then(function () {
				if (window.TSToast) {
					window.TSToast.success('Profil diperbarui', 'Perubahan profil kamu berhasil disimpan.');
				}

				var nextTarget = 'user.html';
				try {
					var redirectParam = new URLSearchParams(window.location.search).get('redirect') || '';
					var updatedSess = getAuthSession();
					var isNowVerified = Boolean(updatedSess && updatedSess.user && updatedSess.user.is_verified);
					if (isNowVerified && /^[a-z0-9_-]+\.html(?:[?#].*)?$/i.test(redirectParam)) {
						nextTarget = redirectParam;
					}
				} catch (e) { }

				setTimeout(function () {
					window.location.href = nextTarget;
				}, 900);
			}).catch(function () {
				isSubmitting = false;
				if (submitBtn) {
					submitBtn.disabled = false;
					submitBtn.textContent = defaultSubmitText;
				}
			});
		});
	}

	function initVerifiedLottie() {
		if (typeof lottie === 'undefined') {
			return;
		}
		document.querySelectorAll('.up-verified-lottie[data-lottie]').forEach(function (el) {
			if (el.dataset.lottieLoaded === 'true') {
				return;
			}
			el.dataset.lottieLoaded = 'true';
			lottie.loadAnimation({
				container: el,
				renderer: 'svg',
				loop: true,
				autoplay: true,
				path: el.dataset.lottie
			});
		});
	}

	document.addEventListener('DOMContentLoaded', function () {
		initTabs();
		initForm();
		initVerifiedLottie();
	});
})();
