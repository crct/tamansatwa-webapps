(function () {
	'use strict';

	var DEFAULT_CENTER = { lat: -6.3546, lng: 106.8457 };
	var DEFAULT_ZOOM = 16;
	var NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';
	var NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
	var geocodeTimer = null;
	var searchTimer = null;
	var pendingSelection = null;
	var searchResults = [];

	var state = {
		map: null,
		tileLayers: null,
		activeTileLayer: null,
		initialized: false,
		geocoding: false
	};

	function getTheme() {
		return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
	}

	function getLatLngInputs() {
		return {
			lat: document.getElementById('epLat') || document.getElementById('paymentRecipientLat') || document.getElementById('psLat'),
			lng: document.getElementById('epLng') || document.getElementById('paymentRecipientLng') || document.getElementById('psLng')
		};
	}

	function parseCoord(value, fallback) {
		if (value === null || value === undefined || String(value).trim() === '') {
			return fallback;
		}
		var num = Number(value);
		return Number.isFinite(num) ? num : fallback;
	}

	function getSavedCenter() {
		var inputs = getLatLngInputs();
		var lat = inputs.lat ? parseCoord(inputs.lat.value, null) : null;
		var lng = inputs.lng ? parseCoord(inputs.lng.value, null) : null;

		if (lat !== null && lng !== null && !(lat === 0 && lng === 0)) {
			return { lat: lat, lng: lng };
		}

		if (window.TSEditProfilData) {
			var profile = window.TSEditProfilData.get();
			var pLat = parseCoord(profile.lat, null);
			var pLng = parseCoord(profile.lng, null);
			if (pLat !== null && pLng !== null && !(pLat === 0 && pLng === 0)) {
				return { lat: pLat, lng: pLng };
			}
		}

		if (window.TokoOrders && typeof window.TokoOrders.getShippingInfo === 'function') {
			var shipping = window.TokoOrders.getShippingInfo();
			var sLat = shipping ? parseCoord(shipping.lat, null) : null;
			var sLng = shipping ? parseCoord(shipping.lng, null) : null;
			if (sLat !== null && sLng !== null && !(sLat === 0 && sLng === 0)) {
				return { lat: sLat, lng: sLng };
			}
		}

		return Object.assign({}, DEFAULT_CENTER);
	}

	function isValidLatLng(lat, lng) {
		return Number.isFinite(lat) && Number.isFinite(lng) && (Math.abs(lat) >= 0.0001 || Math.abs(lng) >= 0.0001);
	}

	function updateCoordsHint(lat, lng) {
		var hint = document.getElementById('epMapCoordsHint') || document.getElementById('paymentMapCoordsHint') || document.getElementById('psMapCoordsHint');
		if (!hint) {
			return;
		}
		if (!isValidLatLng(lat, lng)) {
			hint.hidden = false;
			hint.style.color = '#eab308';
			hint.textContent = 'Titik lokasi di peta belum dipilih';
			return;
		}
		hint.hidden = false;
		hint.style.color = '';
		hint.textContent = 'Koordinat: ' + lat.toFixed(6) + ', ' + lng.toFixed(6);
	}

	function setPreviewLoading(isLoading) {
		var preview = document.getElementById('epMapPreview');
		if (preview) {
			preview.classList.toggle('is-loading', !!isLoading);
		}
	}

	function setPreviewText(text) {
		var el = document.getElementById('epMapPreviewText');
		if (el) {
			el.textContent = text || 'Geser peta untuk memuat alamat...';
		}
	}

	function extractCity(address) {
		if (!address) {
			return '';
		}
		var district = String(address.city_district || '').trim();
		var city = String(address.city || '').trim();
		if (/^jakarta\s+(selatan|timur|pusat|barat|utara)|^kepulauan seribu/i.test(district)) {
			return district;
		}
		if (city && !/daerah khusus ibukota jakarta|dki jakarta/i.test(city)) {
			return city;
		}
		return district
			|| address.town
			|| address.county
			|| address.municipality
			|| address.state_district
			|| address.village
			|| address.suburb
			|| city
			|| '';
	}

	function formatPhotonProperties(props) {
		if (!props) {
			return '';
		}
		var parts = [];
		if (props.name) parts.push(props.name);
		if (props.street && props.street !== props.name) {
			parts.push(props.housenumber ? (props.street + ' No. ' + props.housenumber) : props.street);
		}
		if (props.district || props.locality) parts.push(props.district || props.locality);
		if (props.city || props.county) parts.push(props.city || props.county);
		if (props.state) parts.push(props.state);
		if (props.postcode) parts.push(props.postcode);
		return parts.join(', ');
	}

	function extractPhotonCity(props) {
		if (!props) return '';
		var candidates = [props.district, props.county, props.city, props.locality, props.state];
		for (var i = 0; i < candidates.length; i += 1) {
			var val = String(candidates[i] || '').trim();
			if (val && !/daerah khusus ibukota jakarta|dki jakarta/i.test(val)) {
				return val;
			}
		}
		return String(props.city || props.county || props.state || '').trim();
	}

	function reverseGeocodePhoton(lat, lng) {
		var photonUrl = 'https://photon.komoot.io/reverse?lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng);
		return fetch(photonUrl, { headers: { 'Accept': 'application/json' } })
			.then(function (res) {
				if (!res.ok) throw new Error('photon reverse failed');
				return res.json();
			})
			.then(function (json) {
				var feat = json && Array.isArray(json.features) ? json.features[0] : null;
				var props = feat && feat.properties ? feat.properties : null;
				return {
					address: formatPhotonProperties(props),
					city: extractPhotonCity(props)
				};
			});
	}

	function reverseGeocode(lat, lng) {
		var url = NOMINATIM_REVERSE_URL
			+ '?format=json'
			+ '&lat=' + encodeURIComponent(lat)
			+ '&lon=' + encodeURIComponent(lng)
			+ '&accept-language=id'
			+ '&addressdetails=1';

		state.geocoding = true;
		setPreviewLoading(true);
		setPreviewText('Memuat alamat...');

		return fetch(url, {
			headers: {
				'Accept': 'application/json'
			}
		})
			.then(function (response) {
				if (!response.ok) {
					throw new Error('geocode failed');
				}
				return response.json();
			})
			.then(function (data) {
				var addressText = data.display_name || '';
				var city = extractCity(data.address || {});
				if (!addressText) {
					return reverseGeocodePhoton(lat, lng);
				}
				return { address: addressText, city: city };
			})
			.catch(function () {
				return reverseGeocodePhoton(lat, lng);
			})
			.then(function (res) {
				var addressText = (res && res.address) ? res.address : '';
				var city = (res && res.city) ? res.city : '';
				pendingSelection = {
					lat: lat,
					lng: lng,
					address: addressText || ('Titik lokasi (' + lat.toFixed(5) + ', ' + lng.toFixed(5) + ')'),
					city: city
				};
				setPreviewText(addressText || ('Koordinat terpilih: ' + lat.toFixed(5) + ', ' + lng.toFixed(5)));
			})
			.catch(function () {
				pendingSelection = {
					lat: lat,
					lng: lng,
					address: 'Titik lokasi (' + lat.toFixed(5) + ', ' + lng.toFixed(5) + ')',
					city: ''
				};
				setPreviewText('Koordinat terpilih: ' + lat.toFixed(5) + ', ' + lng.toFixed(5));
			})
			.finally(function () {
				state.geocoding = false;
				setPreviewLoading(false);
			});
	}

	function scheduleReverseGeocode() {
		if (!state.map) {
			return;
		}
		clearTimeout(geocodeTimer);
		geocodeTimer = setTimeout(function () {
			var center = state.map.getCenter();
			reverseGeocode(center.lat, center.lng);
		}, 450);
	}

	function hideSearchResults() {
		var list = document.getElementById('epMapResults');
		if (list) {
			list.hidden = true;
			list.innerHTML = '';
		}
		searchResults = [];
	}

	function renderSearchResults(items) {
		var list = document.getElementById('epMapResults');
		if (!list) {
			return;
		}

		searchResults = items || [];

		if (!searchResults.length) {
			list.innerHTML = '<li class="ep-map-result-empty">Lokasi tidak ditemukan. Coba kata kunci lain.</li>';
			list.hidden = false;
			return;
		}

		list.innerHTML = searchResults.map(function (item, index) {
			return '<li><button type="button" class="ep-map-result" data-search-index="' + index + '">' +
				'<i class="ri-map-pin-line" aria-hidden="true"></i>' +
				'<span>' + escapeHtml(item.display_name) + '</span>' +
			'</button></li>';
		}).join('');
		list.hidden = false;
	}

	function escapeHtml(text) {
		return String(text || '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	function selectSearchResult(item) {
		if (!item || !state.map) {
			return;
		}

		var lat = parseFloat(item.lat);
		var lng = parseFloat(item.lon);
		if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
			return;
		}

		var searchInput = document.getElementById('epMapSearchInput');
		if (searchInput) {
			searchInput.value = item.display_name || searchInput.value;
		}

		hideSearchResults();
		state.map.setView([lat, lng], 17, { animate: true });
		pendingSelection = {
			lat: lat,
			lng: lng,
			address: item.display_name || '',
			city: extractCity(item.address || {})
		};
		setPreviewText(pendingSelection.address || 'Alamat ditemukan. Geser peta untuk penyesuaian.');
		scheduleReverseGeocode();
	}

	function searchPhoton(trimmed) {
		var center = state.map ? state.map.getCenter() : DEFAULT_CENTER;
		var photonUrl = 'https://photon.komoot.io/api/?q=' + encodeURIComponent(trimmed)
			+ '&limit=8'
			+ '&lat=' + encodeURIComponent(center.lat)
			+ '&lon=' + encodeURIComponent(center.lng);

		return fetch(photonUrl, { headers: { 'Accept': 'application/json' } })
			.then(function (res) {
				if (!res.ok) throw new Error('photon search failed');
				return res.json();
			})
			.then(function (json) {
				var features = (json && Array.isArray(json.features)) ? json.features : [];
				return features
					.filter(function (f) {
						var cc = f && f.properties && f.properties.countrycode;
						return !cc || String(cc).toUpperCase() === 'ID';
					})
					.map(function (f) {
						var coords = (f.geometry && f.geometry.coordinates) || [];
						var props = f.properties || {};
						return {
							lat: coords[1],
							lon: coords[0],
							display_name: formatPhotonProperties(props) || props.name || '',
							address: {
								city: extractPhotonCity(props)
							}
						};
					})
					.filter(function (item) {
						return Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon)) && item.display_name;
					});
			});
	}

	function searchNominatim(trimmed) {
		var url = NOMINATIM_SEARCH_URL
			+ '?format=json'
			+ '&q=' + encodeURIComponent(trimmed)
			+ '&accept-language=id'
			+ '&countrycodes=id'
			+ '&addressdetails=1'
			+ '&limit=8';

		return fetch(url, {
			headers: {
				'Accept': 'application/json'
			}
		})
			.then(function (response) {
				if (!response.ok) {
					throw new Error('search failed');
				}
				return response.json();
			})
			.then(function (data) {
				return Array.isArray(data) ? data : [];
			});
	}

	function searchLocation(query) {
		var trimmed = String(query || '').trim();
		if (trimmed.length < 3) {
			hideSearchResults();
			return Promise.resolve();
		}

		return Promise.all([
			searchPhoton(trimmed).catch(function () { return []; }),
			searchNominatim(trimmed).catch(function () { return []; })
		])
			.then(function (results) {
				var merged = [];
				var seen = {};
				var combined = results[0].concat(results[1]);
				combined.forEach(function (item) {
					var key = (item.display_name || '').toLowerCase().slice(0, 60);
					if (key && !seen[key]) {
						seen[key] = true;
						merged.push(item);
					}
				});
				renderSearchResults(merged.slice(0, 8));
			})
			.catch(function () {
				renderSearchResults([]);
				if (window.TSToast) {
					window.TSToast.warning('Pencarian gagal', 'Coba lagi dalam beberapa detik.');
				}
			});
	}

	function scheduleSearch(query) {
		clearTimeout(searchTimer);
		searchTimer = setTimeout(function () {
			searchLocation(query);
		}, 400);
	}

	function initMapSearch() {
		var searchInput = document.getElementById('epMapSearchInput');
		var searchBtn = document.getElementById('epMapSearchBtn');
		var results = document.getElementById('epMapResults');
		var modalEl = document.getElementById('epMapModal');

		if (!searchInput) {
			return;
		}

		searchInput.addEventListener('input', function () {
			scheduleSearch(searchInput.value);
		});

		searchInput.addEventListener('keydown', function (event) {
			if (event.key === 'Enter') {
				event.preventDefault();
				clearTimeout(searchTimer);
				searchLocation(searchInput.value).then(function () {
					if (searchResults.length) {
						selectSearchResult(searchResults[0]);
					}
				});
			}
			if (event.key === 'Escape') {
				hideSearchResults();
			}
		});

		if (searchBtn) {
			searchBtn.addEventListener('click', function () {
				clearTimeout(searchTimer);
				searchLocation(searchInput.value).then(function () {
					if (searchResults.length === 1) {
						selectSearchResult(searchResults[0]);
					}
				});
			});
		}

		if (results) {
			results.addEventListener('click', function (event) {
				var btn = event.target.closest('[data-search-index]');
				if (!btn) {
					return;
				}
				var index = parseInt(btn.getAttribute('data-search-index'), 10);
				if (searchResults[index]) {
					selectSearchResult(searchResults[index]);
				}
			});
		}

		if (modalEl) {
			modalEl.addEventListener('click', function (event) {
				if (!event.target.closest('.ep-map-search')) {
					hideSearchResults();
				}
			});

			modalEl.addEventListener('hidden.bs.modal', function () {
				hideSearchResults();
				searchInput.value = '';
			});
		}
	}

	function applyTileTheme() {
		if (!state.tileLayers || !state.map) {
			return;
		}
		var theme = getTheme();
		if (state.activeTileLayer) {
			state.map.removeLayer(state.activeTileLayer);
		}
		state.activeTileLayer = state.tileLayers[theme];
		state.activeTileLayer.addTo(state.map);
	}

	function initMap() {
		if (state.initialized || typeof L === 'undefined') {
			return;
		}

		var canvas = document.getElementById('epMapCanvas');
		if (!canvas) {
			return;
		}

		var center = getSavedCenter();

		var osmTileOptions = {
			maxZoom: 19,
			attribution: '&copy; OpenStreetMap'
		};

		state.tileLayers = {
			light: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', osmTileOptions),
			dark: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', osmTileOptions)
		};

		state.map = L.map('epMapCanvas', {
			zoomControl: false,
			attributionControl: false
		}).setView([center.lat, center.lng], DEFAULT_ZOOM);

		L.control.zoom({ position: 'bottomright' }).addTo(state.map);

		applyTileTheme();

		state.map.on('click', function (event) {
			if (event && event.latlng) {
				state.map.panTo(event.latlng, { animate: true });
			}
		});
		state.map.on('moveend', scheduleReverseGeocode);
		state.initialized = true;
	}

	function refreshMap(center) {
		initMap();
		if (!state.map) {
			return;
		}

		var target = center || getSavedCenter();
		state.map.setView([target.lat, target.lng], DEFAULT_ZOOM, { animate: false });
		setTimeout(function () {
			state.map.invalidateSize({ animate: false, pan: false });
			scheduleReverseGeocode();
		}, 120);
	}

	function applySelectionToForm(selection) {
		if (!selection) {
			return;
		}

		var addressEl = document.getElementById('epAddress') || document.getElementById('paymentRecipientAddress') || document.getElementById('psAddress');
		var cityEl = document.getElementById('epCity') || document.getElementById('psLocation');
		var cityTextEl = document.getElementById('psLocationText');
		var inputs = getLatLngInputs();

		if (addressEl && selection.address) {
			addressEl.value = selection.address;
		}
		if (cityEl && selection.city) {
			cityEl.value = selection.city;
		}
		if (cityTextEl && selection.city) {
			cityTextEl.textContent = selection.city;
		}
		if (inputs.lat) {
			inputs.lat.value = selection.lat;
		}
		if (inputs.lng) {
			inputs.lng.value = selection.lng;
		}

		updateCoordsHint(selection.lat, selection.lng);
		document.dispatchEvent(new CustomEvent('tamansatwa:shippingLocationChanged', {
			detail: selection
		}));
	}

	function locateUser() {
		if (!navigator.geolocation) {
			if (window.TSToast) {
				window.TSToast.warning('Lokasi tidak tersedia', 'Browser kamu tidak mendukung akses lokasi.');
			}
			return;
		}

		navigator.geolocation.getCurrentPosition(function (position) {
			var lat = position.coords.latitude;
			var lng = position.coords.longitude;
			refreshMap({ lat: lat, lng: lng });
		}, function () {
			if (window.TSToast) {
				window.TSToast.warning('Akses lokasi ditolak', 'Izinkan akses lokasi atau geser peta secara manual.');
			}
		}, {
			enableHighAccuracy: true,
			timeout: 10000,
			maximumAge: 60000
		});
	}

	function initMapPicker() {
		var openBtn = document.getElementById('epMapOpen') || document.getElementById('paymentMapOpen') || document.getElementById('psMapOpen');
		var modalEl = document.getElementById('epMapModal');
		var confirmBtn = document.getElementById('epMapConfirm');
		var locateBtn = document.getElementById('epMapLocate');

		if (!openBtn || !modalEl || typeof bootstrap === 'undefined' || !bootstrap.Modal) {
			return;
		}

		var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
		var saved = getSavedCenter();
		updateCoordsHint(saved.lat, saved.lng);

		openBtn.addEventListener('click', function () {
			modal.show();
		});

		modalEl.addEventListener('shown.bs.modal', function () {
			document.body.classList.add('ts-filter-scroll-lock');
			applyTileTheme();
			refreshMap();
		});

		modalEl.addEventListener('hidden.bs.modal', function () {
			document.body.classList.remove('ts-filter-scroll-lock');
		});

		if (locateBtn) {
			locateBtn.addEventListener('click', locateUser);
		}

		initMapSearch();

		if (confirmBtn) {
			confirmBtn.addEventListener('click', function () {
				if (state.geocoding) {
					return;
				}
				if (!pendingSelection) {
					var center = state.map ? state.map.getCenter() : null;
					if (!center) {
						return;
					}
					pendingSelection = {
						lat: center.lat,
						lng: center.lng,
						address: '',
						city: ''
					};
				}
				applySelectionToForm(pendingSelection);
				modal.hide();
				if (window.TSToast) {
					window.TSToast.success('Lokasi dipilih', 'Alamat berhasil diisi dari peta.');
				}
			});
		}
	}

	window.TSEditProfilMap = {
		init: initMapPicker,
		updateCoordsHint: updateCoordsHint,
		applySavedCoords: function (profile) {
			var inputs = getLatLngInputs();
			var lat = profile && profile.lat !== undefined && profile.lat !== null && profile.lat !== '' ? Number(profile.lat) : NaN;
			var lng = profile && profile.lng !== undefined && profile.lng !== null && profile.lng !== '' ? Number(profile.lng) : NaN;
			if (isValidLatLng(lat, lng)) {
				if (inputs.lat) inputs.lat.value = String(lat);
				if (inputs.lng) inputs.lng.value = String(lng);
				updateCoordsHint(lat, lng);
			} else {
				if (inputs.lat) inputs.lat.value = '';
				if (inputs.lng) inputs.lng.value = '';
				updateCoordsHint(NaN, NaN);
			}
		}
	};

	document.addEventListener('DOMContentLoaded', initMapPicker);
})();
