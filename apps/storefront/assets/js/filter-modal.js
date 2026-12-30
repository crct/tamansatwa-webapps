(function () {
	'use strict';

	var PRICE_MIN = 0;
	var PRICE_MAX = 50000000;
	var PRICE_DEFAULT = [500000, 10000000];

	var CATEGORIES = {
		kucing: {
			label: 'Kucing',
			subs: ['Persia', 'Anggora', 'British Shorthair', 'Ragdoll', 'Kampung']
		},
		anjing: {
			label: 'Anjing',
			subs: [
				'Golden Retriever', 'French Bulldog', 'English Bulldog', 'Pomeranian', 'Poodle',
				'Shih Tzu', 'Siberian Husky', 'Alaskan Malamute', 'Samoyed', 'Chow Chow',
				'Corgi', 'Pug', 'Maltese', 'Chihuahua', 'Yorkshire Terrier', 'Bichon Frise',
				'Dachshund', 'Beagle', 'Shiba Inu', 'Labrador Retriever', 'German Shepherd',
				'Belgian Malinois', 'Rottweiler', 'Doberman', 'Pitbull', 'Kintamani', 'Kampung'
			]
		},
		ikan: {
			label: 'Ikan',
			subs: ['Cupang', 'Koi', 'Louhan', 'Air Tawar', 'Air Laut']
		},
		burung: {
			label: 'Burung',
			subs: ['Lovebird', 'Kenari', 'Murai', 'Kakatua', 'Cucak']
		},
		tanaman: {
			label: 'Tanaman',
			subs: ['Hias', 'Obat', 'Buah', 'Sayur', 'Aquascape']
		},
		reptil: {
			label: 'Reptil',
			subs: ['Ular', 'Kadal', 'Kura-kura', 'Tokek', 'Lainnya']
		},
		supply: {
			label: 'Supply',
			subs: ['Makanan', 'Vitamin', 'Kandang', 'Aksesoris', 'Grooming']
		},
		ayam: {
			label: 'Ayam',
			subs: ['Bangkok', 'Kate', 'Kalkun', 'Hias', 'Lainnya']
		},
		mamalia: {
			label: 'Mamalia',
			subs: ['Kelinci', 'Hamster', 'Tupai', 'Landak', 'Lainnya']
		},
		lainnya: {
			label: 'Lainnya',
			subs: ['Aksesoris', 'Jasa', 'Adopsi', 'Lain-lain']
		}
	};

	var LOCATION_NEARBY_VALUE = 'nearby';
	var LOCATION_NEARBY_LABEL = 'Lokasi terdekat kamu < 10Km';

	var PROVINCES = [
		'Aceh',
		'Sumatera Utara',
		'Sumatera Barat',
		'Riau',
		'Jambi',
		'Sumatera Selatan',
		'Bengkulu',
		'Lampung',
		'Kepulauan Bangka Belitung',
		'Kepulauan Riau',
		'DKI Jakarta',
		'Jawa Barat',
		'Jawa Tengah',
		'DI Yogyakarta',
		'Jawa Timur',
		'Banten',
		'Bali',
		'Nusa Tenggara Barat',
		'Nusa Tenggara Timur',
		'Kalimantan Barat',
		'Kalimantan Tengah',
		'Kalimantan Selatan',
		'Kalimantan Timur',
		'Kalimantan Utara',
		'Sulawesi Utara',
		'Sulawesi Tengah',
		'Sulawesi Selatan',
		'Sulawesi Tenggara',
		'Gorontalo',
		'Sulawesi Barat',
		'Maluku',
		'Maluku Utara',
		'Papua',
		'Papua Barat',
		'Papua Selatan',
		'Papua Tengah',
		'Papua Pegunungan',
		'Papua Barat Daya'
	];

	function buildLocationSelectHTML() {
		var config = getFilterConfig();
		if (config && Array.isArray(config.locations) && config.locations.length) {
			var customOptions = config.locations.map(function (loc) {
				return '<option value="' + loc + '">' + loc + '</option>';
			}).join('');
			var groupLabel = config.locationGroupLabel || 'Pilih lokasi';
			var placeholder = config.locationPlaceholder || 'Semua Lokasi';

			return '' +
				'<div class="pi-select-wrap ts-filter-location-wrap">' +
					'<i class="ri-map-pin-line ts-filter-location-pin" aria-hidden="true"></i>' +
					'<select id="ts-filter-location" class="pi-select ts-filter-location-select" aria-label="Pilih lokasi">' +
						'<option value="">' + placeholder + '</option>' +
						'<optgroup label="' + groupLabel + '">' +
							customOptions +
						'</optgroup>' +
					'</select>' +
					'<i class="ri-arrow-down-s-line pi-select-chevron" aria-hidden="true"></i>' +
				'</div>';
		}

		var provinceOptions = PROVINCES.filter(function (province) {
			return province !== 'DKI Jakarta';
		}).map(function (province) {
			return '<option value="' + province + '">' + province + '</option>';
		}).join('');

		return '' +
			'<div class="pi-select-wrap ts-filter-location-wrap">' +
				'<i class="ri-map-pin-line ts-filter-location-pin" aria-hidden="true"></i>' +
				'<select id="ts-filter-location" class="pi-select ts-filter-location-select" data-searchable="true" data-search-placeholder="Cari kota atau provinsi..." aria-label="Pilih lokasi">' +
					'<option value="">Pilih lokasi</option>' +
					'<optgroup label="Lokasi populer">' +
						'<option value="' + LOCATION_NEARBY_VALUE + '">' + LOCATION_NEARBY_LABEL + '</option>' +
						'<option value="DKI Jakarta">DKI Jakarta</option>' +
						'<option value="Jabodetabek">Jabodetabek</option>' +
						'<option value="Seluruh Wilayah">Seluruh Wilayah</option>' +
					'</optgroup>' +
					'<optgroup label="Daftar provinsi di Indonesia">' +
						provinceOptions +
					'</optgroup>' +
				'</select>' +
				'<i class="ri-arrow-down-s-line pi-select-chevron" aria-hidden="true"></i>' +
			'</div>';
	}

	function refreshLocationSelect(modal) {
		var select = modal ? modal.querySelector('#ts-filter-location') : null;
		if (select && window.TSPiSelect) {
			window.TSPiSelect.refresh(select);
		}
	}

	function initLocationSelect(modal) {
		if (window.TSPiSelect) {
			window.TSPiSelect.enhanceAll(modal);
		}
		refreshLocationSelect(modal);
	}

	function syncLocationStateFromSelect(selectEl, state) {
		var value = selectEl ? selectEl.value : '';

		if (!value) {
			state.location = '';
			state.locationType = '';
			state.locationValue = '';
			state.locationLabel = '';
			return;
		}

		if (value === LOCATION_NEARBY_VALUE) {
			state.locationType = 'nearby';
			state.locationValue = LOCATION_NEARBY_VALUE;
			state.locationLabel = LOCATION_NEARBY_LABEL;
		} else if (value === 'Seluruh Wilayah') {
			state.locationType = 'all';
			state.locationValue = 'Seluruh Wilayah';
			state.locationLabel = 'Seluruh Wilayah';
		} else {
			state.locationType = 'province';
			state.locationValue = value;
			state.locationLabel = value;
		}

		state.location = state.locationLabel;
	}

	function parsePriceInput(value) {
		return Number(String(value).replace(/\D/g, '')) || 0;
	}

	function formatPriceInputValue(value) {
		var num = Math.round(Number(value) || 0);
		if (!num) {
			return '';
		}
		return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
	}

	function toggleArrayItem(list, item) {
		var index = list.indexOf(item);
		if (index === -1) {
			list.push(item);
			return true;
		}
		list.splice(index, 1);
		return false;
	}

	function makeSubSelectionKey(categoryKey, sub) {
		return categoryKey + '::' + sub;
	}

	function parseSubSelectionKey(key) {
		var parts = key.split('::');
		return {
			categoryKey: parts[0],
			sub: parts.slice(1).join('::')
		};
	}

	function isSubcategorySelected(state, categoryKey, sub) {
		return state.subcategories.indexOf(makeSubSelectionKey(categoryKey, sub)) !== -1;
	}

	function pruneSubcategories(state) {
		state.subcategories = state.subcategories.filter(function (selectionKey) {
			var parsed = parseSubSelectionKey(selectionKey);
			if (state.categories.indexOf(parsed.categoryKey) === -1) {
				return false;
			}
			if (!CATEGORIES[parsed.categoryKey]) {
				return false;
			}
			return CATEGORIES[parsed.categoryKey].subs.indexOf(parsed.sub) !== -1;
		});
	}

	function syncCategoryPills(modal) {
		var state = getState(modal);
		modal.querySelectorAll('[data-ts-filter-categories] [data-category]').forEach(function (pill) {
			var key = pill.getAttribute('data-category');
			pill.classList.toggle('is-active', state.categories.indexOf(key) !== -1);
		});
	}

	function buildCategoryPills() {
		return Object.keys(CATEGORIES).map(function (key) {
			return '<button type="button" class="ts-filter-pill" data-category="' + key + '">' +
				CATEGORIES[key].label + '</button>';
		}).join('');
	}

	function getFilterConfig() {
		return window.TS_FILTER_CONFIG || null;
	}

	function isSubcategoryOnlyMode(config) {
		config = config || getFilterConfig();
		return Boolean(config && config.mode === 'subcategory-only' && Array.isArray(config.subs) && config.subs.length);
	}

	function buildJenisOnlyPills(subs) {
		return subs.map(function (item) {
			return '<button type="button" class="ts-filter-pill" data-jenis-key="' + item.key + '">' + item.label + '</button>';
		}).join('');
	}

	function getSubcategoryOnlyModalHTML(config) {
		var title = config.title || 'Filter Pencarian';
		var jenisLabel = config.jenisLabel || 'Pilih Jenis';

		return '' +
			'<div class="modal fade ts-filter-modal transition-bottom screenFull" id="mdllFilter" tabindex="-1" aria-labelledby="tsFilterTitle" aria-hidden="true">' +
				'<div class="modal-dialog modal-dialog-scrollable ts-filter-sheet-dialog">' +
					'<div class="modal-content ts-filter-sheet">' +
						'<div class="ts-filter-sheet-handle" aria-hidden="true"></div>' +
						'<div class="modal-header ts-filter-sheet-header">' +
							'<h2 class="ts-filter-sheet-title" id="tsFilterTitle">' + title + '</h2>' +
							'<button type="button" class="ts-filter-reset" data-ts-filter-reset>Reset</button>' +
							'<button type="button" class="ts-filter-close" data-bs-dismiss="modal" aria-label="Tutup">' +
								'<i class="ri-close-line"></i>' +
							'</button>' +
						'</div>' +
						'<div class="modal-body ts-filter-sheet-body">' +
							'<section class="ts-filter-section">' +
								'<label class="ts-filter-label" for="ts-filter-location-trigger">Pilih Lokasi</label>' +
								buildLocationSelectHTML() +
							'</section>' +
							'<section class="ts-filter-section">' +
								'<label class="ts-filter-label">Atur Rentang Harga</label>' +
								'<div class="ts-filter-price-fields">' +
									'<div class="ts-filter-location-field">' +
										'<span class="ts-filter-field-prefix" aria-hidden="true">Rp</span>' +
										'<input type="text" inputmode="numeric" id="ts-filter-price-min" class="ts-filter-location-input" placeholder="Harga minimal" data-ts-price-min autocomplete="off">' +
									'</div>' +
									'<div class="ts-filter-location-field">' +
										'<span class="ts-filter-field-prefix" aria-hidden="true">Rp</span>' +
										'<input type="text" inputmode="numeric" id="ts-filter-price-max" class="ts-filter-location-input" placeholder="Harga maksimal" data-ts-price-max autocomplete="off">' +
									'</div>' +
								'</div>' +
							'</section>' +
							'<section class="ts-filter-section">' +
								'<label class="ts-filter-label">' + jenisLabel + '</label>' +
								'<div class="ts-filter-pill-grid" data-ts-filter-jenis>' +
									buildJenisOnlyPills(config.subs) +
								'</div>' +
							'</section>' +
						'</div>' +
						'<div class="modal-footer ts-filter-sheet-footer">' +
							'<button type="button" class="ts-filter-apply" data-ts-filter-apply disabled>Terapkan Filter</button>' +
						'</div>' +
					'</div>' +
				'</div>' +
			'</div>';
	}

	function getFilterModalHTML() {
		var config = getFilterConfig();
		if (isSubcategoryOnlyMode(config)) {
			return getSubcategoryOnlyModalHTML(config);
		}

		return '' +
			'<div class="modal fade ts-filter-modal transition-bottom screenFull" id="mdllFilter" tabindex="-1" aria-labelledby="tsFilterTitle" aria-hidden="true">' +
				'<div class="modal-dialog modal-dialog-scrollable ts-filter-sheet-dialog">' +
					'<div class="modal-content ts-filter-sheet">' +
						'<div class="ts-filter-sheet-handle" aria-hidden="true"></div>' +
						'<div class="modal-header ts-filter-sheet-header">' +
							'<h2 class="ts-filter-sheet-title" id="tsFilterTitle">Filter Pencarian</h2>' +
							'<button type="button" class="ts-filter-reset" data-ts-filter-reset>Reset</button>' +
							'<button type="button" class="ts-filter-close" data-bs-dismiss="modal" aria-label="Tutup">' +
								'<i class="ri-close-line"></i>' +
							'</button>' +
						'</div>' +
						'<div class="modal-body ts-filter-sheet-body">' +
							'<section class="ts-filter-section">' +
								'<label class="ts-filter-label" for="ts-filter-location-trigger">Pilih Lokasi</label>' +
								buildLocationSelectHTML() +
							'</section>' +
							'<section class="ts-filter-section">' +
								'<label class="ts-filter-label">Atur Rentang Harga</label>' +
								'<div class="ts-filter-price-fields">' +
									'<div class="ts-filter-location-field">' +
										'<span class="ts-filter-field-prefix" aria-hidden="true">Rp</span>' +
										'<input type="text" inputmode="numeric" id="ts-filter-price-min" class="ts-filter-location-input" placeholder="Harga minimal" data-ts-price-min autocomplete="off">' +
									'</div>' +
									'<div class="ts-filter-location-field">' +
										'<span class="ts-filter-field-prefix" aria-hidden="true">Rp</span>' +
										'<input type="text" inputmode="numeric" id="ts-filter-price-max" class="ts-filter-location-input" placeholder="Harga maksimal" data-ts-price-max autocomplete="off">' +
									'</div>' +
								'</div>' +
							'</section>' +
							'<section class="ts-filter-section">' +
								'<label class="ts-filter-label">Pilih Kategori</label>' +
								'<div class="ts-filter-pill-grid" data-ts-filter-categories>' +
									buildCategoryPills() +
								'</div>' +
							'</section>' +
							'<section class="ts-filter-section ts-filter-subsection" data-ts-filter-subsection hidden>' +
								'<div class="ts-filter-type-groups" data-ts-filter-subcategories></div>' +
							'</section>' +
						'</div>' +
						'<div class="modal-footer ts-filter-sheet-footer">' +
							'<button type="button" class="ts-filter-apply" data-ts-filter-apply disabled>Terapkan Filter</button>' +
						'</div>' +
					'</div>' +
				'</div>' +
			'</div>';
	}

	function getState(modal) {
		return modal._tsFilterState;
	}

	function setApplyEnabled(modal) {
		var state = getState(modal);
		var applyBtn = modal.querySelector('[data-ts-filter-apply]');
		if (!applyBtn) {
			return;
		}

		var hasLocation = Boolean(state.locationType);
		var priceChanged = state.priceMin !== PRICE_DEFAULT[0] || state.priceMax !== PRICE_DEFAULT[1];
		var active;

		if (isSubcategoryOnlyMode()) {
			var hasJenis = Array.isArray(state.jenisKeys) && state.jenisKeys.length > 0;
			active = hasLocation || hasJenis || priceChanged;
		} else {
			var hasCategory = state.categories.length > 0;
			var hasSubcategory = state.subcategories.length > 0;
			active = hasLocation || hasCategory || hasSubcategory || priceChanged;
		}

		applyBtn.disabled = !active;
		applyBtn.classList.toggle('is-active', active);
	}

	function syncPriceInputs(modal) {
		var state = getState(modal);
		var minInput = modal.querySelector('[data-ts-price-min]');
		var maxInput = modal.querySelector('[data-ts-price-max]');

		if (minInput) {
			minInput.value = formatPriceInputValue(state.priceMin);
		}
		if (maxInput) {
			maxInput.value = formatPriceInputValue(state.priceMax);
		}
	}

	function syncPriceStateFromInputs(modal) {
		var state = getState(modal);
		var minInput = modal.querySelector('[data-ts-price-min]');
		var maxInput = modal.querySelector('[data-ts-price-max]');
		var minVal = minInput ? parsePriceInput(minInput.value) : PRICE_MIN;
		var maxVal = maxInput ? parsePriceInput(maxInput.value) : PRICE_MAX;

		if (!minVal && !maxVal) {
			state.priceMin = PRICE_DEFAULT[0];
			state.priceMax = PRICE_DEFAULT[1];
			if (minInput) minInput.value = '';
			if (maxInput) maxInput.value = '';
		} else {
			state.priceMin = minVal || PRICE_MIN;
			state.priceMax = maxVal || PRICE_MAX;
			if (state.priceMin > state.priceMax) {
				var temp = state.priceMin;
				state.priceMin = state.priceMax;
				state.priceMax = temp;
			}
			syncPriceInputs(modal);
		}

		setApplyEnabled(modal);
	}

	function renderSubcategories(modal) {
		var subsection = modal.querySelector('[data-ts-filter-subsection]');
		var container = modal.querySelector('[data-ts-filter-subcategories]');
		var state = getState(modal);

		if (!subsection || !container) {
			return;
		}

		if (!state.categories.length) {
			subsection.hidden = true;
			container.innerHTML = '';
			state.subcategories = [];
			return;
		}

		pruneSubcategories(state);
		subsection.hidden = false;

		container.innerHTML = state.categories.map(function (categoryKey) {
			if (!CATEGORIES[categoryKey]) {
				return '';
			}

			var label = CATEGORIES[categoryKey].label;
			var pills = CATEGORIES[categoryKey].subs.map(function (sub) {
				var active = isSubcategorySelected(state, categoryKey, sub) ? ' is-active' : '';
				return '<button type="button" class="ts-filter-pill' + active + '" data-category-key="' + categoryKey + '" data-subcategory="' + sub + '">' + sub + '</button>';
			}).join('');

			return '' +
				'<div class="ts-filter-type-group" data-category-group="' + categoryKey + '">' +
					'<label class="ts-filter-label">Jenis ' + label + '</label>' +
					'<div class="ts-filter-pill-grid">' + pills + '</div>' +
				'</div>';
		}).join('');
	}

	function resetFilter(modal) {
		var state = getState(modal);
		var locationSelect = modal.querySelector('#ts-filter-location');

		state.location = '';
		state.locationType = '';
		state.locationValue = '';
		state.locationLabel = '';
		state.categories = [];
		state.subcategories = [];
		state.priceMin = PRICE_DEFAULT[0];
		state.priceMax = PRICE_DEFAULT[1];

		if (locationSelect) {
			locationSelect.value = '';
		}
		refreshLocationSelect(modal);

		syncCategoryPills(modal);
		renderSubcategories(modal);

		var minInput = modal.querySelector('[data-ts-price-min]');
		var maxInput = modal.querySelector('[data-ts-price-max]');
		if (minInput) minInput.value = '';
		if (maxInput) maxInput.value = '';

		setApplyEnabled(modal);
	}

	function initPriceInputs(modal) {
		var minInput = modal.querySelector('[data-ts-price-min]');
		var maxInput = modal.querySelector('[data-ts-price-max]');

		if (!minInput || !maxInput) {
			return;
		}

		function onPriceInput() {
			syncPriceStateFromInputs(modal);
		}

		minInput.addEventListener('input', onPriceInput);
		maxInput.addEventListener('input', onPriceInput);
		minInput.addEventListener('blur', onPriceInput);
		maxInput.addEventListener('blur', onPriceInput);
	}

	function bindSubcategoryOnlyEvents(modal, config) {
		var state = {
			location: '',
			locationType: '',
			locationValue: '',
			locationLabel: '',
			jenisKeys: [],
			priceMin: PRICE_DEFAULT[0],
			priceMax: PRICE_DEFAULT[1]
		};
		modal._tsFilterState = state;

		function syncJenisPills() {
			modal.querySelectorAll('[data-jenis-key]').forEach(function (pill) {
				var key = pill.getAttribute('data-jenis-key');
				pill.classList.toggle('is-active', state.jenisKeys.indexOf(key) !== -1);
			});
		}

		modal._tsFilterSyncJenis = function (keys) {
			state.jenisKeys = Array.isArray(keys) ? keys.slice() : [];
			syncJenisPills();
			setApplyEnabled(modal);
		};

		var locationSelect = modal.querySelector('#ts-filter-location');
		if (locationSelect) {
			locationSelect.addEventListener('change', function () {
				syncLocationStateFromSelect(locationSelect, state);
				setApplyEnabled(modal);
			});
		}

		modal.querySelector('[data-ts-filter-jenis]').addEventListener('click', function (event) {
			var pill = event.target.closest('[data-jenis-key]');
			if (!pill) {
				return;
			}

			var key = pill.getAttribute('data-jenis-key');
			toggleArrayItem(state.jenisKeys, key);
			syncJenisPills();
			setApplyEnabled(modal);
		});

		modal.querySelector('[data-ts-filter-reset]').addEventListener('click', function () {
			state.location = '';
			state.locationType = '';
			state.locationValue = '';
			state.locationLabel = '';
			state.jenisKeys = [];
			state.priceMin = PRICE_DEFAULT[0];
			state.priceMax = PRICE_DEFAULT[1];

			if (locationSelect) {
				locationSelect.value = '';
			}
			refreshLocationSelect(modal);

			var minInput = modal.querySelector('[data-ts-price-min]');
			var maxInput = modal.querySelector('[data-ts-price-max]');
			if (minInput) {
				minInput.value = '';
			}
			if (maxInput) {
				maxInput.value = '';
			}

			syncJenisPills();
			setApplyEnabled(modal);
		});

		modal.querySelector('[data-ts-filter-apply]').addEventListener('click', function () {
			var subcategoryKeys = state.jenisKeys.slice();
			var subcategorySelections = subcategoryKeys.map(function (key) {
				var match = config.subs.find(function (item) {
					return item.key === key;
				});

				return {
					key: key,
					label: match ? match.label : key
				};
			});

			var payload = {
				mode: 'subcategory-only',
				location: state.locationLabel,
				locationType: state.locationType,
				locationValue: state.locationValue,
				locationLabel: state.locationLabel,
				subcategoryKeys: subcategoryKeys,
				subcategories: subcategorySelections.map(function (item) {
					return item.label;
				}),
				subcategorySelections: subcategorySelections,
				priceMin: state.priceMin,
				priceMax: state.priceMax
			};

			document.dispatchEvent(new CustomEvent('tamansatwa:filterapply', { detail: payload }));

			var instance = bootstrap.Modal.getInstance(modal);
			if (instance) {
				instance.hide();
			}
		});

		initPriceInputs(modal);
		setApplyEnabled(modal);
	}

	function bindFilterEvents(modal) {
		var config = getFilterConfig();
		if (isSubcategoryOnlyMode(config)) {
			bindSubcategoryOnlyEvents(modal, config);
			return;
		}

		var state = {
			location: '',
			locationType: '',
			locationValue: '',
			locationLabel: '',
			categories: [],
			subcategories: [],
			priceMin: PRICE_DEFAULT[0],
			priceMax: PRICE_DEFAULT[1]
		};
		modal._tsFilterState = state;

		var locationSelect = modal.querySelector('#ts-filter-location');
		if (locationSelect) {
			locationSelect.addEventListener('change', function () {
				syncLocationStateFromSelect(locationSelect, state);
				setApplyEnabled(modal);
			});
		}

		modal.querySelector('[data-ts-filter-categories]').addEventListener('click', function (event) {
			var pill = event.target.closest('[data-category]');
			if (!pill) {
				return;
			}

			var key = pill.getAttribute('data-category');
			toggleArrayItem(state.categories, key);
			syncCategoryPills(modal);
			renderSubcategories(modal);
			setApplyEnabled(modal);
		});

		modal.querySelector('[data-ts-filter-subcategories]').addEventListener('click', function (event) {
			var pill = event.target.closest('[data-subcategory][data-category-key]');
			if (!pill) {
				return;
			}

			var categoryKey = pill.getAttribute('data-category-key');
			var sub = pill.getAttribute('data-subcategory');
			var selectionKey = makeSubSelectionKey(categoryKey, sub);
			var isActive = toggleArrayItem(state.subcategories, selectionKey);
			pill.classList.toggle('is-active', isActive);
			setApplyEnabled(modal);
		});

		modal.querySelector('[data-ts-filter-reset]').addEventListener('click', function () {
			resetFilter(modal);
		});

		modal.querySelector('[data-ts-filter-apply]').addEventListener('click', function () {
			var subcategorySelections = state.subcategories.map(function (selectionKey) {
				var parsed = parseSubSelectionKey(selectionKey);
				return {
					categoryKey: parsed.categoryKey,
					category: CATEGORIES[parsed.categoryKey] ? CATEGORIES[parsed.categoryKey].label : '',
					sub: parsed.sub
				};
			});

			var payload = {
				location: state.locationLabel,
				locationType: state.locationType,
				locationValue: state.locationValue,
				locationLabel: state.locationLabel,
				categories: state.categories.map(function (key) {
					return CATEGORIES[key].label;
				}),
				categoryKeys: state.categories.slice(),
				subcategories: subcategorySelections.map(function (item) {
					return item.sub;
				}),
				subcategorySelections: subcategorySelections,
				priceMin: state.priceMin,
				priceMax: state.priceMax
			};

			document.dispatchEvent(new CustomEvent('tamansatwa:filterapply', { detail: payload }));

			var instance = bootstrap.Modal.getInstance(modal);
			if (instance) {
				instance.hide();
			}
		});

		initPriceInputs(modal);
		setApplyEnabled(modal);
	}

	function initTsFilterModal() {
		var existing = document.getElementById('mdllFilter');
		if (existing) {
			existing.remove();
		}

		document.body.insertAdjacentHTML('beforeend', getFilterModalHTML());
		var modal = document.getElementById('mdllFilter');
		if (!modal) {
			return;
		}

		bindFilterEvents(modal);
		initLocationSelect(modal);
		bindFilterScrollLock(modal);
	}

	var scrollLock = {
		active: false,
		scrollY: 0
	};

	function onFilterTouchMove(event) {
		if (!scrollLock.active) {
			return;
		}

		var modal = document.getElementById('mdllFilter');
		if (!modal) {
			event.preventDefault();
			return;
		}

		var scrollableBody = modal.querySelector('.ts-filter-sheet-body');
		if (scrollableBody && scrollableBody.contains(event.target)) {
			return;
		}

		var sheet = modal.querySelector('.ts-filter-sheet');
		if (sheet && sheet.contains(event.target)) {
			return;
		}

		event.preventDefault();
	}

	function lockFilterBackgroundScroll() {
		if (scrollLock.active) {
			return;
		}

		scrollLock.active = true;
		scrollLock.scrollY = window.scrollY || document.documentElement.scrollTop || 0;

		document.documentElement.classList.add('ts-filter-scroll-lock');
		document.body.classList.add('ts-filter-scroll-lock');
		document.body.style.position = 'fixed';
		document.body.style.top = '-' + scrollLock.scrollY + 'px';
		document.body.style.left = '0';
		document.body.style.right = '0';
		document.body.style.width = '100%';

		document.addEventListener('touchmove', onFilterTouchMove, { passive: false });
	}

	function unlockFilterBackgroundScroll() {
		if (!scrollLock.active) {
			return;
		}

		scrollLock.active = false;
		document.documentElement.classList.remove('ts-filter-scroll-lock');
		document.body.classList.remove('ts-filter-scroll-lock');
		document.body.style.position = '';
		document.body.style.top = '';
		document.body.style.left = '';
		document.body.style.right = '';
		document.body.style.width = '';

		window.scrollTo(0, scrollLock.scrollY);
		document.removeEventListener('touchmove', onFilterTouchMove);
	}

	function bindFilterScrollLock(modal) {
		modal.addEventListener('show.bs.modal', lockFilterBackgroundScroll);
		modal.addEventListener('hidden.bs.modal', unlockFilterBackgroundScroll);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initTsFilterModal);
	} else {
		initTsFilterModal();
	}
})();
