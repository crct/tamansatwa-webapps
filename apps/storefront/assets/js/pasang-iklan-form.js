(function () {
	'use strict';

	var PI_DEFAULT_LOCATION = 'Jakarta Selatan';

	var PI_CATEGORIES = {
		satwa: {
			label: 'Satwa',
			icon: 'ri-bear-smile-line',
			types: {
				kucing: {
					label: 'Kucing',
					jenis: ['British Shorthair', 'Maine Coon', 'Persia', 'Bengal', 'Ragdoll', 'Sphynx', 'Scottish Fold', 'Domestik', 'Abyssinian', 'Norwegian', 'Munchkin', 'Himalayan', 'Lainnya']
				},
				anjing: {
					label: 'Anjing',
					jenis: [
						'Golden Retriever', 'French Bulldog', 'English Bulldog', 'Pomeranian', 'Poodle',
						'Shih Tzu', 'Siberian Husky', 'Alaskan Malamute', 'Samoyed', 'Chow Chow',
						'Corgi (Pembroke Welsh)', 'Pug', 'Maltese', 'Chihuahua', 'Yorkshire Terrier',
						'Bichon Frise', 'Dachshund', 'Beagle', 'Shiba Inu', 'Akita Inu',
						'Labrador Retriever', 'German Shepherd (Herder)', 'Belgian Malinois',
						'Rottweiler', 'Doberman', 'American Pitbull', 'Cane Corso', 'Border Collie',
						'Dalmatian', 'Cocker Spaniel', 'Jack Russell Terrier', 'Miniature Schnauzer',
						'Cavalier King Charles', 'Boston Terrier', 'Kintamani', 'Kampung', 'Lainnya'
					]
				},
				ikan: {
					label: 'Ikan',
					jenis: ['Koi', 'Cupang', 'Louhan', 'Arwana', 'Discus', 'Guppy', 'Air Tawar', 'Air Laut', 'Lainnya']
				},
				burung: {
					label: 'Burung',
					jenis: ['Lovebird', 'Kenari', 'Murai', 'Kakatua', 'Cucak Rowo', 'Merpati', 'Lainnya']
				},
				reptil: {
					label: 'Reptil',
					jenis: ['Sulcata', 'Gecko', 'Ular', 'Tokek', 'Iguana', 'Lainnya']
				},
				ternak: {
					label: 'Ternak',
					jenis: ['Silkie', 'Ayam Bangkok', 'Bebek', 'Kambing', 'Sapi', 'Kalkun', 'Lainnya']
				},
				mamalia: {
					label: 'Mamalia Kecil',
					jenis: ['Kelinci', 'Hamster', 'Tupai', 'Landak', 'Ferret', 'Lainnya']
				},
				eksotis: {
					label: 'Hewan Eksotis',
					jenis: ['Capybara', 'Sugar Glider', 'Kura Albino', 'Lainnya']
				}
			}
		},
		tanaman: {
			label: 'Tanaman',
			icon: 'ri-plant-line',
			types: {
				'tanaman-hias': {
					label: 'Tanaman Hias',
					jenis: ['Monstera', 'Philodendron', 'Aglaonema', 'Anthurium', 'Calathea', 'Sansevieria', 'Alocasia', 'Anggrek', 'Kaktus & Sukulen', 'Bonsai', 'Lainnya']
				},
				'tanaman-aquascape': {
					label: 'Tanaman Aquascape',
					jenis: ['Anubias', 'Bucephalandra', 'Java Fern', 'Moss', 'Cryptocoryne', 'Stem Plant', 'Monte Carlo', 'Lainnya']
				},
				'tanaman-buah': {
					label: 'Tanaman Buah',
					jenis: ['Mangga', 'Jeruk', 'Durian', 'Alpukat', 'Anggur', 'Stroberi', 'Jambu', 'Kelengkeng', 'Lainnya']
				},
				'tanaman-sayur': {
					label: 'Tanaman Sayur',
					jenis: ['Cabai', 'Tomat', 'Selada', 'Kangkung', 'Sawi', 'Bayam', 'Terong', 'Lainnya']
				},
				'tanaman-herbal': {
					label: 'Tanaman Herbal',
					jenis: ['Jahe', 'Kunyit', 'Mint', 'Kemangi', 'Serai', 'Lidah Buaya', 'Rosemary', 'Lainnya']
				}
			}
		},
		perlengkapan: {
			label: 'Perlengkapan',
			icon: 'ri-shopping-bag-3-line',
			types: {
				'makanan-hewan': {
					label: 'Makanan Hewan',
					jenis: ['Kucing', 'Anjing', 'Ikan', 'Burung', 'Reptil', 'Ternak', 'Lainnya']
				},
				vitamin: {
					label: 'Vitamin & Suplemen',
					jenis: ['Kucing', 'Anjing', 'Ikan', 'Burung', 'Tanaman', 'Lainnya']
				},
				aksesoris: {
					label: 'Aksesoris Pet',
					jenis: ['Kalung & Tali', 'Baju Pet', 'Mainan', 'Aquarium', 'Lainnya']
				},
				grooming: {
					label: 'Alat Grooming',
					jenis: ['Sisir & Sikat', 'Gunting Bulu', 'Shampoo Pet', 'Kuku & Gigi', 'Lainnya']
				},
				kandang: {
					label: 'Kandang & Aviary',
					jenis: ['Kandang Kecil', 'Kandang Besar', 'Aviary', 'Kandang Ikan', 'Lainnya']
				},
				'pot-media': {
					label: 'Pot & Media Tanam',
					jenis: ['Pot Plastik', 'Pot Keramik', 'Tanah & Substrat', 'Hidroponik', 'Lainnya']
				},
				pupuk: {
					label: 'Pupuk & Pestisida',
					jenis: ['Pupuk Organik', 'Pupuk Kimia', 'Pestisida', 'Fungisida', 'Lainnya']
				},
				'alat-kebun': {
					label: 'Alat Kebun',
					jenis: ['Sekop & Cangkul', 'Sprayer', 'Gunting Tanaman', 'Sistem Irigasi', 'Lainnya']
				}
			}
		}
	};

	var PI_VARIETAS = {
		// Tanaman Hias
		'Monstera': ['Deliciosa', 'Thai Constellation', 'Adansonii', 'Albo Variegata', 'King', 'Lainnya'],
		'Philodendron': ['Pink Princess', 'White Princess', 'Birkin', 'Gloriosum', 'Spiritus Sancti', 'Lainnya'],
		'Aglaonema': ['Suksom Jaipong', 'Red Anjamani', 'Dud Anjamani', 'White Legacy', 'Big Roy', 'Lainnya'],
		'Anthurium': ['Crystallinum', 'Clarinervium', 'Wave of Love (Gelombang Cinta)', 'Jemanii', 'Lainnya'],
		'Anggrek': ['Bulan (Phalaenopsis)', 'Dendrobium', 'Cattleya', 'Vanda', 'Grammatophyllum', 'Lainnya'],
		// Tanaman Aquascape & Buah
		'Anubias': ['Nana', 'Nana Petite', 'Barteri', 'Coffeefolia', 'Pinto', 'Lainnya'],
		'Bucephalandra': ['Kedagang', 'Brownie Ghost', 'Mini Coin', 'Theia', 'Lamandau', 'Lainnya'],
		'Mangga': ['Harum Manis', 'Madu', 'Miyazaki', 'Kiojay', 'Irwin', 'Lainnya'],
		'Jeruk': ['Santang Madu', 'Lemon', 'Nipis', 'Purut', 'Nagami', 'Lainnya'],
		'Anggur': ['Jupiter', 'Ninel', 'Shine Muscat', 'Transfigurasi', 'Everest', 'Lainnya'],
		// Ikan
		'Koi': ['Kohaku', 'Sanke', 'Showa', 'Ogon', 'Tancho', 'Shusui', 'Asagi', 'Chagoi', 'Lainnya'],
		'Cupang': ['Halfmoon', 'Plakat', 'Crowntail', 'Double Tail', 'Giant', 'Koi Galaxy', 'Avatar', 'Lainnya'],
		'Arwana': ['Super Red', 'Golden Red', 'Silver', 'Jardini', 'Banjar Red', 'Lainnya'],
		'Louhan': ['Kamfa', 'Cencu (SRD)', 'Golden Base', 'Thai Silk', 'Lainnya'],
		'Discus': ['Blue Diamond', 'Red Melon', 'Pigeon Blood', 'Turquoise', 'Leopard', 'Lainnya'],
		'Guppy': ['Albino Full Red', 'Blue Grass', 'Platinum Red Tail', 'Koi Tuxedo', 'Dragon', 'Lainnya'],
		// Kucing
		'British Shorthair': ['Silver Tabby', 'Blue', 'Golden Shaded', 'Cinnamon', 'Lilac', 'Bicolor', 'Colorpoint', 'Lainnya'],
		'Persia': ['Peaknose', 'Flatnose', 'Medium', 'Himalayan', 'Exotic Shorthair', 'Lainnya'],
		'Maine Coon': ['Classic Tabby', 'Black Smoke', 'Silver Tabby', 'Red Tabby', 'Calico', 'Lainnya'],
		'Bengal': ['Brown Spotted', 'Snow Bengal', 'Silver Bengal', 'Marble', 'Lainnya'],
		'Ragdoll': ['Seal Bicolor', 'Blue Bicolor', 'Mitted', 'Colorpoint', 'Lainnya'],
		'Scottish Fold': ['Straight', 'Folded', 'Silver Tabby', 'Golden Shaded', 'Lainnya'],
		// Burung
		'Lovebird': ['Green Orange', 'Pastel DF', 'Biola', 'Lutino Mata Merah', 'Parblue', 'Batman', 'Albino', 'Lainnya'],
		'Kenari': ['Yorkshire', 'F1 YS', 'AF', 'Lokal', 'Lizard', 'Scotch Fancy', 'Lainnya'],
		'Murai': ['Medan', 'Borneo', 'Nias', 'Lampung', 'Balak', 'Lainnya'],
		'Kakatua': ['Jambul Kuning', 'Raja', 'Goffin', 'Maluku', 'Lainnya'],
		// Reptil & Ternak
		'Sulcata': ['Normal', 'High Yellow', 'Ivory', 'Albino', 'Lainnya'],
		'Gecko': ['High Yellow', 'Tangerine', 'Super Snow', 'Bell Albino', 'Black Night', 'Lainnya'],
		'Iguana': ['Green Iguana', 'Red Iguana', 'Blue Iguana', 'Albino', 'Lainnya'],
		'Silkie': ['Putih', 'Hitam', 'Buff (Coklat)', 'Splash', 'Partridge', 'Lainnya']
	};

	var PI_FIELD_TEMPLATES = {
		kucing: [
			{ id: 'age', label: 'Usia', type: 'text', required: true, placeholder: 'Contoh: 8 bulan, 1 tahun' },
			{ id: 'gender', label: 'Kelamin', type: 'select', required: true, options: ['Jantan', 'Betina'] },
			{ id: 'vaccine', label: 'Vaksin', type: 'text', required: false, placeholder: 'Contoh: Lengkap F3, V1' },
			{ id: 'pedigree', label: 'Pedigree', type: 'select', required: true, options: ['Tersedia', 'Tidak'] },
			{ id: 'condition', label: 'Kondisi', type: 'select', required: true, options: ['Sehat & Aktif', 'Sehat', 'Show Quality'] }
		],
		anjing: [
			{ id: 'age', label: 'Usia', type: 'text', required: true, placeholder: 'Contoh: 4 bulan, 1 tahun' },
			{ id: 'gender', label: 'Kelamin', type: 'select', required: true, options: ['Jantan', 'Betina'] },
			{ id: 'vaccine', label: 'Vaksin', type: 'text', required: false, placeholder: 'Contoh: Lengkap, V1' },
			{ id: 'stambum', label: 'Stambum', type: 'select', required: true, options: ['Tersedia', 'Tidak'] },
			{ id: 'condition', label: 'Kondisi', type: 'select', required: true, options: ['Sehat & Aktif', 'Sehat', 'Sehat & Terlatih'] }
		],
		ikan: [
			{ id: 'size', label: 'Ukuran', type: 'text', required: true, placeholder: 'Contoh: ±25 cm' },
			{ id: 'grade', label: 'Grade', type: 'select', required: false, options: ['Premium', 'Show Grade', 'Grade A', 'Standar'] },
			{ id: 'age', label: 'Usia', type: 'text', required: false, placeholder: 'Contoh: ±14 bulan' },
			{ id: 'condition', label: 'Kondisi', type: 'select', required: true, options: ['Sehat', 'Sehat & Aktif'] },
			{ id: 'packing', label: 'Packing', type: 'select', required: false, options: ['Oxygen box', 'Plastik oksigen'] }
		],
		burung: [
			{ id: 'age', label: 'Usia', type: 'text', required: true, placeholder: 'Contoh: ±8 bulan' },
			{ id: 'gender', label: 'Kelamin', type: 'select', required: true, options: ['Jantan', 'Betina', 'Sepasang'] },
			{ id: 'voice', label: 'Suara', type: 'select', required: false, options: ['Gacor', 'Ngeriwik', 'Standar'] },
			{ id: 'condition', label: 'Kondisi', type: 'select', required: true, options: ['Sehat', 'Sehat & Aktif'] },
			{ id: 'cage', label: 'Kandang', type: 'select', required: false, options: ['Tidak termasuk', 'Termasuk'] }
		],
		satwa: [
			{ id: 'gender', label: 'Kelamin', type: 'select', required: true, options: ['Jantan', 'Betina', 'Sepasang', 'Campuran'] },
			{ id: 'age', label: 'Usia', type: 'text', required: true, placeholder: 'Contoh: 3 bulan, 1 tahun' },
			{ id: 'condition', label: 'Kondisi', type: 'select', required: true, options: ['Sehat', 'Sehat & Aktif', 'Stabil'] }
		],
		tanaman: [
			{ id: 'pot', label: 'Pot', type: 'select', required: true, options: ['Termasuk', 'Tidak Termasuk'] }
		],
		perlengkapan: [
			{ id: 'brand', label: 'Merek', type: 'text', required: false, placeholder: 'Contoh: Royal Canin, Pro Plan' },
			{ id: 'condition', label: 'Kondisi Barang', type: 'select', required: true, options: ['Baru', 'Bekas - seperti baru', 'Bekas - baik', 'Bekas - ada cacat'] },
			{ id: 'stock', label: 'Stok Tersedia', type: 'number', required: false, placeholder: 'Jumlah unit', min: 1 }
		]
	};

	function formatPriceInput(value) {
		var num = Math.round(Number(value) || 0);
		if (!num) {
			return '';
		}
		return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
	}

	function parsePriceInput(value) {
		return Number(String(value).replace(/\D/g, '')) || 0;
	}

	function buildSelectOptions(items, placeholder) {
		var html = '<option value="">' + placeholder + '</option>';
		items.forEach(function (item) {
			if (typeof item === 'string') {
				html += '<option value="' + item + '">' + item + '</option>';
				return;
			}
			html += '<option value="' + item.value + '">' + item.label + '</option>';
		});
		return html;
	}

	function renderDynamicFields(itemType, container, typeKey) {
		if (!container) {
			return;
		}

		var fields = PI_FIELD_TEMPLATES[typeKey] || PI_FIELD_TEMPLATES[itemType] || [];
		var html = '';

		fields.forEach(function (field) {
			var requiredMark = field.required ? ' <span class="pi-required">*</span>' : '';
			html += '<div class="pi-field">';
			html += '<label class="pi-label" for="pi-' + field.id + '">' + field.label + requiredMark + '</label>';

			if (field.type === 'select') {
				html += '<div class="pi-select-wrap">';
				html += '<select class="pi-select" id="pi-' + field.id + '" name="' + field.id + '"' + (field.required ? ' required' : '') + '>';
				html += buildSelectOptions(field.options, 'Pilih ' + field.label.toLowerCase());
				html += '</select>';
				html += '<i class="ri-arrow-down-s-line pi-select-chevron" aria-hidden="true"></i>';
				html += '</div>';
			} else {
				var attrs = 'class="pi-input" id="pi-' + field.id + '" name="' + field.id + '"';
				if (field.placeholder) {
					attrs += ' placeholder="' + field.placeholder + '"';
				}
				if (field.required) {
					attrs += ' required';
				}
				if (field.min) {
					attrs += ' min="' + field.min + '"';
				}
				if (field.type === 'number') {
					attrs += ' inputmode="numeric"';
				}
				html += '<input type="' + field.type + '" ' + attrs + '>';
			}

			html += '</div>';
		});

		container.innerHTML = html;
	}

	function updateCategorySummary(itemType, typeKey, jenisValue, varietasValue) {
		var summaryEl = document.getElementById('piCategorySummary');
		if (!summaryEl || !itemType || !typeKey || !jenisValue) {
			if (summaryEl) {
				summaryEl.hidden = true;
			}
			return;
		}

		var itemData = PI_CATEGORIES[itemType];
		var typeData = itemData && itemData.types[typeKey];
		if (!itemData || !typeData) {
			summaryEl.hidden = true;
			return;
		}

		summaryEl.hidden = false;
		summaryEl.innerHTML =
			'<span class="pi-summary-pill"><i class="' + itemData.icon + '" aria-hidden="true"></i>' + itemData.label + '</span>' +
			'<i class="ri-arrow-right-s-line pi-summary-arrow" aria-hidden="true"></i>' +
			'<span class="pi-summary-pill">' + typeData.label + '</span>' +
			'<i class="ri-arrow-right-s-line pi-summary-arrow" aria-hidden="true"></i>' +
			'<span class="pi-summary-pill' + (varietasValue ? '' : ' pi-summary-pill--accent') + '">' + jenisValue + '</span>' +
			(varietasValue
				? '<i class="ri-arrow-right-s-line pi-summary-arrow" aria-hidden="true"></i><span class="pi-summary-pill pi-summary-pill--accent">' + varietasValue + '</span>'
				: '');
	}

	function initPasangIklanForm(options) {
		options = options || {};
		var mode = options.mode || 'create';
		var initialData = options.initialData || null;
		var submitSuccess = options.submitSuccess || {
			title: mode === 'edit' ? 'Perubahan tersimpan' : 'Iklan berhasil disubmit',
			text: mode === 'edit'
				? 'Perubahan iklan kamu sudah disimpan.'
				: 'Iklan kamu akan dimoderasi terlebih dahulu sebelum tayang di TAMANSATWA.'
		};

		var form = document.getElementById('piForm');
		var itemTypeEl = document.getElementById('piItemType');
		var typeEl = document.getElementById('piType');
		var jenisEl = document.getElementById('piJenis');
		var varietasFieldEl = document.getElementById('piVarietasField');
		var varietasEl = document.getElementById('piVarietas');
		var detailSection = document.getElementById('piDetailSection');
		var infoSection = document.getElementById('piInfoSection');
		var dynamicFieldsEl = document.getElementById('piDynamicFields');
		var locationEl = document.getElementById('piLocation');
		var locationTextEl = document.getElementById('piLocationText');
		var titleEl = document.getElementById('piTitle');
		var priceEl = document.getElementById('piPrice');
		var negotiableEl = document.getElementById('piNegotiable');
		var descriptionEl = document.getElementById('piDescription');
		var photoInput = document.getElementById('piPhotoInput');
		var photoGrid = document.getElementById('piPhotoGrid');
		var photoCountEl = document.getElementById('piPhotoCount');
		var videoInput = document.getElementById('piVideoInput');
		var videoUploadEl = document.getElementById('piVideoUpload');
		var videoStatusEl = document.getElementById('piVideoStatus');

		if (!form || !itemTypeEl || !typeEl || !jenisEl) {
			return;
		}

		var itemTypeOptions = Object.keys(PI_CATEGORIES).map(function (key) {
			return { value: key, label: PI_CATEGORIES[key].label };
		});
		itemTypeEl.innerHTML = buildSelectOptions(itemTypeOptions, 'Pilih Jenis item');

		var profileLocation = localStorage.getItem('tamansatwa:userProfileLocation');
		if (!profileLocation) {
			profileLocation = PI_DEFAULT_LOCATION;
			localStorage.setItem('tamansatwa:userProfileLocation', profileLocation);
		}

		if (locationTextEl) {
			locationTextEl.textContent = profileLocation;
		}

		if (locationEl) {
			locationEl.value = profileLocation;
		}

		function resetTypeSelect() {
			typeEl.innerHTML = buildSelectOptions([], 'Pilih Kategori');
			typeEl.disabled = true;
			typeEl.value = '';
		}

		function resetJenisSelect() {
			jenisEl.innerHTML = buildSelectOptions([], 'Pilih Jenis');
			jenisEl.disabled = true;
			jenisEl.value = '';
			resetVarietasSelect();
		}

		function resetVarietasSelect() {
			if (varietasEl) {
				varietasEl.innerHTML = buildSelectOptions([], 'Pilih Varietas');
				varietasEl.disabled = true;
				varietasEl.required = false;
				varietasEl.value = '';
			}
			if (varietasFieldEl) {
				varietasFieldEl.hidden = true;
			}
		}

		function populateVarietasForJenis(jenisValue, preselect) {
			var list = jenisValue && PI_VARIETAS[jenisValue] ? PI_VARIETAS[jenisValue] : null;
			if (!varietasEl || !varietasFieldEl || !list || !list.length) {
				resetVarietasSelect();
				return false;
			}
			varietasEl.innerHTML = buildSelectOptions(list, 'Pilih Varietas');
			varietasEl.disabled = false;
			varietasEl.required = true;
			varietasEl.value = preselect || '';
			varietasFieldEl.hidden = false;
			return true;
		}

		function syncDetailSection() {
			var itemType = itemTypeEl.value;
			var typeKey = typeEl.value;
			var jenisValue = jenisEl.value;
			var hasVarietas = !!(jenisValue && PI_VARIETAS[jenisValue] && PI_VARIETAS[jenisValue].length && varietasEl);
			var varietasValue = hasVarietas ? varietasEl.value : '';
			var ready = !!(itemType && typeKey && jenisValue && (!hasVarietas || varietasValue));

			if (detailSection) {
				detailSection.hidden = !ready;
			}

			if (infoSection) {
				infoSection.hidden = !ready;
			}

			if (ready) {
				renderDynamicFields(itemType, dynamicFieldsEl, typeEl.value);
			} else if (dynamicFieldsEl) {
				dynamicFieldsEl.innerHTML = '';
			}

			updateCategorySummary(itemType, typeKey, jenisValue, varietasValue);

			if (window.TSPiSelect) {
				window.TSPiSelect.enhanceAll(form);
				form.querySelectorAll('.pi-select-wrap').forEach(function (w) {
					window.TSPiSelect.refresh(w);
				});
			}
		}

		function populateCategoryFields(data) {
			var itemType = data.itemType;
			var typeKey = data.type;
			var jenisValue = data.jenis;

			if (!itemType || !PI_CATEGORIES[itemType]) {
				return;
			}

			itemTypeEl.value = itemType;

			var typeOptions = Object.keys(PI_CATEGORIES[itemType].types).map(function (key) {
				return {
					value: key,
					label: PI_CATEGORIES[itemType].types[key].label
				};
			});
			typeEl.innerHTML = buildSelectOptions(typeOptions, 'Pilih Kategori');
			typeEl.disabled = false;
			typeEl.value = typeKey || '';

			if (typeKey && PI_CATEGORIES[itemType].types[typeKey]) {
				jenisEl.innerHTML = buildSelectOptions(PI_CATEGORIES[itemType].types[typeKey].jenis, 'Pilih Jenis');
				jenisEl.disabled = false;
				jenisEl.value = jenisValue || '';
				populateVarietasForJenis(jenisEl.value, data.varietas || '');
			} else {
				resetJenisSelect();
			}

			syncDetailSection();

			if (window.TSPiSelect) {
				window.TSPiSelect.enhanceAll(form);
				form.querySelectorAll('.pi-select-wrap').forEach(function (w) {
					window.TSPiSelect.refresh(w);
				});
			}
		}

		itemTypeEl.addEventListener('change', function () {
			var itemType = itemTypeEl.value;
			resetTypeSelect();
			resetJenisSelect();

			if (!itemType || !PI_CATEGORIES[itemType]) {
				syncDetailSection();
				return;
			}

			var typeOptions = Object.keys(PI_CATEGORIES[itemType].types).map(function (key) {
				return {
					value: key,
					label: PI_CATEGORIES[itemType].types[key].label
				};
			});

			typeEl.innerHTML = buildSelectOptions(typeOptions, 'Pilih Kategori');
			typeEl.disabled = false;
			syncDetailSection();

			if (window.TSPiSelect) {
				window.TSPiSelect.enhanceAll(form);
				form.querySelectorAll('.pi-select-wrap').forEach(function (w) {
					window.TSPiSelect.refresh(w);
				});
			}
		});

		typeEl.addEventListener('change', function () {
			var itemType = itemTypeEl.value;
			var typeKey = typeEl.value;
			resetJenisSelect();

			if (!itemType || !typeKey || !PI_CATEGORIES[itemType] || !PI_CATEGORIES[itemType].types[typeKey]) {
				syncDetailSection();
				return;
			}

			var jenisList = PI_CATEGORIES[itemType].types[typeKey].jenis;
			jenisEl.innerHTML = buildSelectOptions(jenisList, 'Pilih Jenis');
			jenisEl.disabled = false;
			if (jenisList.length === 1) {
				jenisEl.value = jenisList[0];
				populateVarietasForJenis(jenisEl.value, '');
			} else {
				resetVarietasSelect();
			}
			syncDetailSection();

			if (window.TSPiSelect) {
				window.TSPiSelect.enhanceAll(form);
				form.querySelectorAll('.pi-select-wrap').forEach(function (w) {
					window.TSPiSelect.refresh(w);
				});
			}
		});

		jenisEl.addEventListener('change', function () {
			populateVarietasForJenis(jenisEl.value, '');
			syncDetailSection();
		});

		if (varietasEl) {
			varietasEl.addEventListener('change', syncDetailSection);
		}

		if (priceEl) {
			priceEl.addEventListener('input', function () {
				var raw = parsePriceInput(priceEl.value);
				priceEl.value = formatPriceInput(raw);
				priceEl.setSelectionRange(priceEl.value.length, priceEl.value.length);
			});
		}

		var photoFiles = [];
		var existingPhotoUrls = [];
		var videoFile = null;
		var existingVideoUrl = null;
		var videoPreviewUrl = null;
		var PI_MAX_VIDEO_SIZE = 50 * 1024 * 1024;

		function getTotalPhotoCount() {
			return existingPhotoUrls.length + photoFiles.length;
		}

		function revokeVideoPreviewUrl() {
			if (videoPreviewUrl) {
				URL.revokeObjectURL(videoPreviewUrl);
				videoPreviewUrl = null;
			}
		}

		function formatVideoSize(bytes) {
			if (!bytes) {
				return '';
			}
			if (bytes < 1024 * 1024) {
				return Math.round(bytes / 1024) + ' KB';
			}
			return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
		}

		function renderVideoPreview() {
			if (!videoUploadEl) {
				return;
			}

			if (videoFile) {
				revokeVideoPreviewUrl();
				videoPreviewUrl = URL.createObjectURL(videoFile);

				videoUploadEl.innerHTML =
					'<div class="pi-video-slot pi-video-slot--filled">' +
						'<video src="' + videoPreviewUrl + '" controls playsinline preload="metadata"></video>' +
						'<button type="button" class="pi-video-remove" data-video-remove aria-label="Hapus video">' +
							'<i class="ri-close-line" aria-hidden="true"></i>' +
						'</button>' +
					'</div>';

				if (videoStatusEl) {
					videoStatusEl.textContent = '1 video · ' + formatVideoSize(videoFile.size);
				}
			} else if (existingVideoUrl) {
				videoUploadEl.innerHTML =
					'<div class="pi-video-slot pi-video-slot--filled">' +
						'<video src="' + existingVideoUrl + '" controls playsinline preload="metadata"></video>' +
						'<button type="button" class="pi-video-remove" data-video-remove aria-label="Hapus video">' +
							'<i class="ri-close-line" aria-hidden="true"></i>' +
						'</button>' +
					'</div>';

				if (videoStatusEl) {
					videoStatusEl.textContent = '1 video tersimpan';
				}
			} else {
				videoUploadEl.innerHTML =
					'<div class="pi-video-slot">' +
						'<button type="button" class="pi-video-slot--empty" data-video-trigger aria-label="Unggah video iklan">' +
							'<i class="ri-video-add-line" aria-hidden="true"></i>' +
							'<strong>Unggah Video</strong>' +
							'<span>Tunjukkan kondisi satwa, tanaman, atau produk dengan video agar lebih menarik dan gampang dapat Deal!</span>' +
						'</button>' +
					'</div>';

				if (videoStatusEl) {
					videoStatusEl.textContent = 'Belum ada video';
				}

				var trigger = videoUploadEl.querySelector('[data-video-trigger]');
				if (trigger && videoInput) {
					trigger.addEventListener('click', function () {
						videoInput.click();
					});
				}
				return;
			}

			var removeBtn = videoUploadEl.querySelector('[data-video-remove]');
			if (removeBtn) {
				removeBtn.addEventListener('click', function () {
					videoFile = null;
					existingVideoUrl = null;
					renderVideoPreview();
				});
			}
		}

		if (videoInput) {
			videoInput.addEventListener('change', function () {
				var file = videoInput.files && videoInput.files[0];
				videoInput.value = '';

				if (!file) {
					return;
				}

				if (file.type.indexOf('video/') !== 0) {
					if (window.TSToast) {
						window.TSToast.error('Format tidak didukung', 'File harus berupa video (MP4, MOV, atau WebM).');
					}
					return;
				}

				if (file.size > PI_MAX_VIDEO_SIZE) {
					if (window.TSToast) {
						window.TSToast.warning('Ukuran terlalu besar', 'Ukuran video maksimal 50 MB.');
					}
					return;
				}

				videoFile = file;
				existingVideoUrl = null;
				renderVideoPreview();
			});
		}

		function renderPhotoPreviews() {
			if (!photoGrid) {
				return;
			}

			var slots = '';
			var maxPhotos = 6;
			var filledCount = getTotalPhotoCount();
			var i;

			for (i = 0; i < maxPhotos; i++) {
				if (i < existingPhotoUrls.length) {
					slots +=
						'<div class="pi-photo-slot pi-photo-slot--filled">' +
							'<img src="' + existingPhotoUrls[i] + '" alt="Foto iklan ' + (i + 1) + '">' +
							'<button type="button" class="pi-photo-remove" data-photo-kind="url" data-photo-index="' + i + '" aria-label="Hapus foto ' + (i + 1) + '">' +
								'<i class="ri-close-line" aria-hidden="true"></i>' +
							'</button>' +
						'</div>';
				} else if (i < filledCount) {
					var fileIndex = i - existingPhotoUrls.length;
					var fileUrl = URL.createObjectURL(photoFiles[fileIndex]);
					slots +=
						'<div class="pi-photo-slot pi-photo-slot--filled">' +
							'<img src="' + fileUrl + '" alt="Pratinjau foto ' + (i + 1) + '">' +
							'<button type="button" class="pi-photo-remove" data-photo-kind="file" data-photo-index="' + fileIndex + '" aria-label="Hapus foto ' + (i + 1) + '">' +
								'<i class="ri-close-line" aria-hidden="true"></i>' +
							'</button>' +
						'</div>';
				} else {
					slots +=
						'<button type="button" class="pi-photo-slot pi-photo-slot--empty" data-photo-trigger aria-label="Tambah foto">' +
							'<i class="ri-image-add-line" aria-hidden="true"></i>' +
							'<span>' + (filledCount === 0 && i === 0 ? 'Foto utama' : 'Tambah') + '</span>' +
						'</button>';
				}
			}

			photoGrid.innerHTML = slots;

			if (photoCountEl) {
				photoCountEl.textContent = filledCount + ' / ' + maxPhotos + ' foto';
			}

			photoGrid.querySelectorAll('[data-photo-trigger]').forEach(function (btn) {
				btn.addEventListener('click', function () {
					if (photoInput && filledCount < maxPhotos) {
						photoInput.click();
					}
				});
			});

			photoGrid.querySelectorAll('.pi-photo-remove').forEach(function (btn) {
				btn.addEventListener('click', function () {
					var kind = btn.getAttribute('data-photo-kind');
					var index = Number(btn.getAttribute('data-photo-index'));
					if (kind === 'url') {
						existingPhotoUrls.splice(index, 1);
					} else {
						photoFiles.splice(index, 1);
					}
					renderPhotoPreviews();
				});
			});
		}

		if (photoInput) {
			photoInput.addEventListener('change', function () {
				var files = Array.prototype.slice.call(photoInput.files || []);
				photoInput.value = '';
				files.forEach(function (file) {
					if (getTotalPhotoCount() < 6 && file.type.indexOf('image/') === 0) {
						photoFiles.push(file);
					}
				});
				renderPhotoPreviews();
			});
		}

		function applyInitialData(data) {
			if (!data) {
				return;
			}

			populateCategoryFields(data);

			var specsMap = {};
			if (Array.isArray(data.specs)) {
				data.specs.forEach(function (sp) {
					if (sp && sp.label && sp.value !== undefined && sp.value !== null) {
						specsMap[String(sp.label).trim().toLowerCase()] = String(sp.value);
					}
				});
			}

			if (varietasEl && !varietasEl.disabled) {
				var vVal = data.varietas || specsMap['varietas'] || '';
				if (vVal) varietasEl.value = vVal;
			}

			var fields = PI_FIELD_TEMPLATES[data.type] || PI_FIELD_TEMPLATES[data.itemType] || [];
			fields.forEach(function (field) {
				var fieldEl = document.getElementById('pi-' + field.id);
				var val = (data[field.id] !== undefined && data[field.id] !== null && data[field.id] !== '')
					? data[field.id]
					: specsMap[String(field.label || '').trim().toLowerCase()];
				if (fieldEl && val !== undefined && val !== null && val !== '') {
					fieldEl.value = val;
				}
			});

			if (titleEl && data.title) {
				titleEl.value = data.title;
			}

			if (priceEl) {
				priceEl.value = formatPriceInput(data.price);
			}

			if (negotiableEl) {
				negotiableEl.checked = !!data.negotiable;
			}

			if (descriptionEl && data.description) {
				descriptionEl.value = data.description;
			}

			if (data.location) {
				if (locationEl) {
					locationEl.value = data.location;
				}
				if (locationTextEl) {
					locationTextEl.textContent = data.location;
				}
			}

			existingPhotoUrls = Array.isArray(data.photos) ? data.photos.slice() : [];
			existingVideoUrl = data.videoUrl || null;

			renderPhotoPreviews();
			renderVideoPreview();

			if (window.TSPiSelect) {
				window.TSPiSelect.enhanceAll(form);
				form.querySelectorAll('.pi-select-wrap').forEach(function (w) {
					window.TSPiSelect.refresh(w);
				});
			}
		}

		renderVideoPreview();
		renderPhotoPreviews();

		if (initialData) {
			applyInitialData(initialData);
		}

		form.addEventListener('submit', function (event) {
			event.preventDefault();

			if (!itemTypeEl.value || !typeEl.value || !jenisEl.value) {
				if (window.TSToast) {
					window.TSToast.warning('Kategori belum lengkap', 'Pilih Jenis Item, Tipe, dan Jenis terlebih dahulu.');
				}
				itemTypeEl.focus();
				return;
			}

			if (window.TSToast && !window.TSToast.validateForm(form)) {
				return;
			}

			if (!form.checkValidity()) {
				return;
			}

			if (getTotalPhotoCount() === 0) {
				if (window.TSToast) {
					window.TSToast.warning('Foto belum ditambahkan', 'Tambahkan minimal 1 foto untuk iklan kamu.');
				}
				return;
			}

			var apiBase = window.location.pathname.indexOf('/apps/storefront/') !== -1
				? ('http://' + (window.location.hostname || '127.0.0.1') + ':3001/v1')
				: '/v1';
			var submitBtn = form.querySelector('button[type="submit"]');
			var origBtnText = submitBtn ? submitBtn.textContent : '';
			if (submitBtn) {
				submitBtn.disabled = true;
				submitBtn.textContent = 'Mengunggah & Menyimpan...';
			}

			function finishSubmit() {
				if (window.TSToast) {
					window.TSToast.success(submitSuccess.title, submitSuccess.text);
				}
				setTimeout(function () {
					window.location.href = 'user.html';
				}, 900);
			}

			function failSubmit(msg) {
				if (submitBtn) {
					submitBtn.disabled = false;
					submitBtn.textContent = origBtnText || 'Simpan';
				}
				if (window.TSToast) {
					window.TSToast.warning('Gagal menyimpan iklan', msg || 'Silakan periksa koneksi atau login ulang.');
				}
			}

			if (mode !== 'edit') {
				var rawTitle = titleEl ? titleEl.value.trim() : 'Iklan Baru';
				var rawPrice = priceEl ? Number(String(priceEl.value || '').replace(/\D/g, '')) : 0;
				var rawDesc = (document.getElementById('piDesc') && document.getElementById('piDesc').value || '').trim() || rawTitle;
				var rawLoc = (document.getElementById('piLocation') && document.getElementById('piLocation').value || PI_DEFAULT_LOCATION).trim();
				var slug = rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('iklan-' + Date.now());

				var authSession = {};
				var profileData = {};
				try {
					authSession = JSON.parse(localStorage.getItem('tamansatwa:authSession') || '{}') || {};
					profileData = JSON.parse(localStorage.getItem('ts-profile-data') || '{}') || {};
				} catch (e) { }
				var token = authSession.access_token || '';

				var catAllowed = ['kucing', 'anjing', 'ikan', 'burung', 'reptil', 'tanaman', 'ayam', 'mamalia', 'lainnya'];
				var typeCatMap = { ternak: 'ayam', eksotis: 'mamalia' };
				var mappedType = typeCatMap[typeEl.value] || typeEl.value;
				var mappedCat = catAllowed.indexOf(mappedType) !== -1
					? mappedType
					: (itemTypeEl.value === 'tanaman' ? 'tanaman' : (itemTypeEl.value === 'perlengkapan' ? 'lainnya' : 'kucing'));

				var authHeaders = accessToken ? { Authorization: 'Bearer ' + accessToken } : {};
				var uploadPromise = photoFiles.length
					? Promise.all(photoFiles.map(function (pf) {
						var fd = new FormData();
						fd.append('file', pf);
						return fetch(apiBase + '/uploads', { method: 'POST', headers: authHeaders, body: fd })
							.then(function (r) { return r.ok ? r.json() : null; })
							.then(function (up) { return up && up.url ? up.url : null; })
							.catch(function () { return null; });
					})).then(function (urls) {
						return urls.filter(Boolean);
					})
					: Promise.resolve([]);

				var videoUploadPromise = videoFile
					? (function () {
						var vfd = new FormData();
						vfd.append('file', videoFile);
						return fetch(apiBase + '/uploads', { method: 'POST', headers: authHeaders, body: vfd })
							.then(function (r) {
								return r.json().catch(function () { return null; }).then(function (up) {
									if (!r.ok || !up || !up.url) {
										throw new Error((up && up.message) || 'Gagal mengunggah video.');
									}
									return up.url;
								});
							});
					})()
					: Promise.resolve(null);

				Promise.all([uploadPromise, videoUploadPromise]).then(function (mediaRes) {
					var uploadedUrls = mediaRes[0] || [];
					var uploadedVideoUrl = mediaRes[1] || null;
					var mainImg = uploadedUrls[0] || existingPhotoUrls[0] || 'images/iklan/iklan-bsh-1.jpg';
					var gallery = uploadedUrls.length ? uploadedUrls : (existingPhotoUrls.length ? existingPhotoUrls.slice() : [mainImg]);
					var isNegEl = document.getElementById('piNegotiable');
					var collectedSpecs = [];
					if (jenisEl && jenisEl.value) {
						collectedSpecs.push({ label: 'Jenis', value: jenisEl.value });
					}
					if (varietasEl && !varietasEl.disabled && varietasEl.value) {
						collectedSpecs.push({ label: 'Varietas', value: varietasEl.value });
					}
					var activeFields = PI_FIELD_TEMPLATES[typeEl.value] || PI_FIELD_TEMPLATES[itemTypeEl.value] || [];
					activeFields.forEach(function (f) {
						var el = document.getElementById('pi-' + f.id);
						var val = el ? String(el.value || '').trim() : '';
						if (val) {
							collectedSpecs.push({ label: f.label, value: val });
						}
					});

					if (!token) {
						try {
							var savedLocal = JSON.parse(localStorage.getItem('tamansatwa:userAds') || '[]');
							if (!Array.isArray(savedLocal)) savedLocal = [];
							savedLocal.unshift({
								id: slug,
								slug: slug,
								title: rawTitle,
								image: mainImg,
								price: rawPrice,
								views: 0,
								isActive: true
							});
							localStorage.setItem('tamansatwa:userAds', JSON.stringify(savedLocal));
						} catch (e) { }
						finishSubmit();
						return;
					}

					var safeDesc = rawDesc.length >= 5 ? rawDesc : (rawDesc + ' - Iklan TAMANSATWA');
					var listingPayload = {
						category: mappedCat,
						sub_category: jenisEl.value || 'Lainnya',
						title: rawTitle,
						description: safeDesc,
						image_url: mainImg,
						gallery_urls: gallery,
						video_url: uploadedVideoUrl,
						specs: collectedSpecs,
						location: rawLoc,
						price: Math.max(0, rawPrice),
						is_negotiable: isNegEl ? Boolean(isNegEl.checked) : true,
						seller_name: (authSession.user && authSession.user.full_name) || profileData.fullName || 'Member TAMANSATWA',
						seller_phone: (authSession.user && authSession.user.phone) || profileData.phone || '081200000000',
						status: 'pending_review'
					};

					function postListingWithToken(tok) {
						return fetch(apiBase + '/listings', {
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
								'Authorization': 'Bearer ' + tok
							},
							body: JSON.stringify(listingPayload)
						});
					}

					return postListingWithToken(token).then(function (res) {
						if (res.status === 401 && authSession.refresh_token) {
							return fetch(apiBase + '/auth/refresh', {
								method: 'POST',
								headers: { 'Content-Type': 'application/json' },
								body: JSON.stringify({ refresh_token: authSession.refresh_token })
							})
								.then(function (rr) { return rr.ok ? rr.json() : null; })
								.then(function (refreshed) {
									if (!refreshed || !refreshed.access_token) return res;
									authSession = Object.assign({}, authSession, {
										access_token: refreshed.access_token,
										refresh_token: refreshed.refresh_token || authSession.refresh_token,
										user: refreshed.user || authSession.user
									});
									try { localStorage.setItem('tamansatwa:authSession', JSON.stringify(authSession)); } catch (e) { }
									return postListingWithToken(refreshed.access_token);
								});
						}
						return res;
					}).then(function (res) {
						if (!res.ok) throw new Error('HTTP ' + res.status);
						return res.json();
					}).then(function (created) {
						try {
							var adsList = JSON.parse(localStorage.getItem('tamansatwa:userAds') || '[]');
							if (!Array.isArray(adsList)) adsList = [];
							adsList.unshift({
								id: (created && created.id) ? created.id : slug,
								apiId: (created && created.id) ? created.id : '',
								slug: (created && created.slug) ? created.slug : slug,
								title: rawTitle,
								image: mainImg,
								price: rawPrice,
								views: 0,
								status: (created && created.status) ? created.status : 'pending_review',
								isActive: !!(created && created.status === 'active')
							});
							localStorage.setItem('tamansatwa:userAds', JSON.stringify(adsList));
						} catch (err) { }
						finishSubmit();
					});
				}).catch(function () {
					failSubmit();
				});
				return;
			}

			if (initialData && initialData.apiId) {
				var editSession = {};
				try {
					editSession = JSON.parse(localStorage.getItem('tamansatwa:authSession') || '{}') || {};
				} catch (e) { }
				var editToken = editSession.access_token || '';
				if (editToken) {
					var editTitle = titleEl ? titleEl.value.trim() : initialData.title;
					var editPrice = priceEl ? Number(String(priceEl.value || '').replace(/\D/g, '')) : initialData.price;
					var editDesc = (document.getElementById('piDesc') && document.getElementById('piDesc').value || '').trim() || editTitle;
					var editLoc = (document.getElementById('piLocation') && document.getElementById('piLocation').value || PI_DEFAULT_LOCATION).trim();
					var editCatAllowed = ['kucing', 'anjing', 'ikan', 'burung', 'reptil', 'tanaman', 'ayam', 'mamalia', 'lainnya'];
					var editMappedCat = editCatAllowed.indexOf(typeEl.value) !== -1
						? typeEl.value
						: (itemTypeEl.value === 'tanaman' ? 'tanaman' : 'kucing');

					var editAuthHeaders = accessToken ? { Authorization: 'Bearer ' + accessToken } : {};
					var editUploadPromise = photoFiles.length
						? Promise.all(photoFiles.map(function (pf) {
							var fd = new FormData();
							fd.append('file', pf);
							return fetch(apiBase + '/uploads', { method: 'POST', headers: editAuthHeaders, body: fd })
								.then(function (r) { return r.ok ? r.json() : null; })
								.then(function (up) { return up && up.url ? up.url : null; })
								.catch(function () { return null; });
						})).then(function (urls) {
							return urls.filter(Boolean);
						})
						: Promise.resolve([]);

					var editVideoUploadPromise = videoFile
						? (function () {
							var vfd = new FormData();
							vfd.append('file', videoFile);
							return fetch(apiBase + '/uploads', { method: 'POST', headers: editAuthHeaders, body: vfd })
								.then(function (r) {
									return r.json().catch(function () { return null; }).then(function (up) {
										if (!r.ok || !up || !up.url) {
											throw new Error((up && up.message) || 'Gagal mengunggah video.');
										}
										return up.url;
									});
								});
						})()
						: Promise.resolve(null);

					Promise.all([editUploadPromise, editVideoUploadPromise]).then(function (editMediaRes) {
						var uploadedUrls = editMediaRes[0] || [];
						var uploadedVideoUrl = editMediaRes[1] || null;
						var finalImg = uploadedUrls[0] || existingPhotoUrls[0] || (initialData.photos && initialData.photos[0]) || 'images/iklan/iklan-bsh-1.jpg';
						var finalGallery = existingPhotoUrls.concat(uploadedUrls);
						if (!finalGallery.length) finalGallery = [finalImg];
						var finalVideo = uploadedVideoUrl || existingVideoUrl || null;
						var editSpecs = [];
						if (jenisEl && jenisEl.value) {
							editSpecs.push({ label: 'Jenis', value: jenisEl.value });
						}
						if (varietasEl && !varietasEl.disabled && varietasEl.value) {
							editSpecs.push({ label: 'Varietas', value: varietasEl.value });
						}
						var editActiveFields = PI_FIELD_TEMPLATES[typeEl.value] || PI_FIELD_TEMPLATES[itemTypeEl.value] || [];
						editActiveFields.forEach(function (f) {
							var el = document.getElementById('pi-' + f.id);
							var val = el ? String(el.value || '').trim() : '';
							if (val) {
								editSpecs.push({ label: f.label, value: val });
							}
						});
						var isNegEditEl = document.getElementById('piNegotiable');
						var patchBody = JSON.stringify({
							category: editMappedCat,
							sub_category: jenisEl.value || 'Lainnya',
							title: editTitle,
							description: editDesc,
							image_url: finalImg,
							gallery_urls: finalGallery,
							video_url: finalVideo,
							specs: editSpecs,
							is_negotiable: isNegEditEl ? Boolean(isNegEditEl.checked) : true,
							location: editLoc,
							price: Math.max(0, editPrice)
						});

						function patchWithToken(tok) {
							return fetch(apiBase + '/listings/' + encodeURIComponent(initialData.apiId), {
								method: 'PATCH',
								headers: {
									'Content-Type': 'application/json',
									'Authorization': 'Bearer ' + tok
								},
								body: patchBody
							});
						}

						return patchWithToken(editToken).then(function (res) {
							if (res.status === 401 && editSession.refresh_token) {
								return fetch(apiBase + '/auth/refresh', {
									method: 'POST',
									headers: { 'Content-Type': 'application/json' },
									body: JSON.stringify({ refresh_token: editSession.refresh_token })
								})
									.then(function (rr) { return rr.ok ? rr.json() : null; })
									.then(function (refreshed) {
										if (!refreshed || !refreshed.access_token) return res;
										editSession = Object.assign({}, editSession, {
											access_token: refreshed.access_token,
											refresh_token: refreshed.refresh_token || editSession.refresh_token,
											user: refreshed.user || editSession.user
										});
										try { localStorage.setItem('tamansatwa:authSession', JSON.stringify(editSession)); } catch (e) { }
										return patchWithToken(refreshed.access_token);
									});
							}
							return res;
						}).then(function (res) {
							if (!res.ok) throw new Error('HTTP ' + res.status);
							try {
								var ads = JSON.parse(localStorage.getItem('tamansatwa:userAds') || '[]');
								if (Array.isArray(ads)) {
									ads.forEach(function (a) {
										if (a && (a.id === initialData.apiId || a.apiId === initialData.apiId)) {
											a.title = editTitle;
											a.price = editPrice;
											a.image = finalImg;
										}
									});
									localStorage.setItem('tamansatwa:userAds', JSON.stringify(ads));
								}
							} catch (err) { }
							finishSubmit();
						});
					}).catch(function () {
						failSubmit();
					});
					return;
				}
			}

			finishSubmit();
		});
	}

	window.TSPasangIklanForm = {
		init: initPasangIklanForm,
		PI_CATEGORIES: PI_CATEGORIES,
		PI_FIELD_TEMPLATES: PI_FIELD_TEMPLATES
	};
})();
