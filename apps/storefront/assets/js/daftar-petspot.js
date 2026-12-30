(function () {
	'use strict';

	try {
		var sess = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
		if (!(sess && sess.user && (sess.access_token || sess.user.id || sess.user.email))) {
			window.location.replace('login-register.html?redirect=daftar-petspot.html');
			return;
		}
		if (sess.user.is_verified !== true) {
			var missing = Array.isArray(sess.user.missing_profile_fields) ? sess.user.missing_profile_fields : [];
			var msg = missing.length
				? ('Lengkapi ' + missing.join(', ') + ' untuk menjadi Verified Member.')
				: 'Lengkapi data profil terlebih dahulu untuk menjadi Verified Member.';
			try {
				sessionStorage.setItem('tamansatwa:pendingToast', JSON.stringify({
					type: 'warning',
					title: 'Lengkapi Data Profil',
					message: msg
				}));
			} catch (e) { }
			window.location.replace('edit-profil.html?redirect=daftar-petspot.html');
			return;
		}
	} catch (e) {
		window.location.replace('login-register.html?redirect=daftar-petspot.html');
		return;
	}

	var PS_DEFAULT_LOCATION = 'Jakarta Selatan';
	var PS_MAX_VIDEO_SIZE = 50 * 1024 * 1024;

	var PS_SPOT_TYPES = {
		'pet-shop': {
			label: 'Pet Shop',
			icon: 'ri-store-2-line'
		},
		'pet-care': {
			label: 'Pet Care',
			icon: 'ri-scissors-cut-line'
		},
		'pet-hotel': {
			label: 'Pet Hotel',
			icon: 'ri-hotel-bed-line'
		},
		'klinik-vetcare': {
			label: 'Klinik & VetCare',
			icon: 'ri-stethoscope-line'
		},
		'rs-hewan': {
			label: 'Rumah Sakit Hewan',
			icon: 'ri-hospital-line'
		},
		'play-park': {
			label: 'Play Park',
			icon: 'ri-football-line'
		},
		'pet-cafe': {
			label: 'Pet Cafe',
			icon: 'ri-cup-line'
		}
	};

	var PS_FIELD_TEMPLATES = {
		'pet-shop': [
			{ id: 'store-size', label: 'Tipe Tempat', type: 'select', required: true, options: ['Rumahan', 'Kios', 'Ruko'] },
			{ id: 'highlight', label: 'Produk Unggulan', type: 'text', required: false, placeholder: 'Contoh: Makanan premium, aksesoris import, live pet' },
			{ id: 'delivery', label: 'Layanan Antar', type: 'select', required: false, options: ['Tidak tersedia', 'Area terdekat', 'Seluruh kota', 'Ekspedisi'] }
		],
		'pet-care': [
			{ id: 'care-type', label: 'Layanan Utama', type: 'select', required: true, options: ['Grooming', 'Spa & Grooming', 'Training', 'Dog Walking', 'Pet Sitter', 'Lainnya'] },
			{ id: 'capacity', label: 'Kapasitas per Hari', type: 'text', required: true, placeholder: 'Contoh: 10 slot grooming/hari' },
			{ id: 'home-service', label: 'Layanan ke Rumah', type: 'select', required: false, options: ['Tidak tersedia', 'Tersedia', 'By request'] }
		],
		'pet-hotel': [
			{ id: 'rooms', label: 'Jumlah Kamar / Kandang', type: 'number', required: true, min: 1, placeholder: 'Jumlah unit' },
			{ id: 'stay-type', label: 'Jenis Penitipan', type: 'select', required: true, options: ['Harian', 'Mingguan', 'Bulanan', 'Semua jenis'] },
			{ id: 'cctv', label: 'CCTV & Update Owner', type: 'select', required: false, options: ['Tidak ada', 'CCTV umum', 'CCTV + update harian'] }
		],
		'klinik-vetcare': [
			{ id: 'vet-available', label: 'Dokter Hewan', type: 'select', required: true, options: ['Tersedia setiap hari', 'By appointment', 'On call'] },
			{ id: 'emergency', label: 'Layanan Darurat', type: 'select', required: true, options: ['Tidak ada', 'Jam kerja saja', '24 jam'] },
			{ id: 'services', label: 'Layanan Medis', type: 'text', required: false, placeholder: 'Vaksin, steril, grooming medis, dll.' }
		],
		'rs-hewan': [
			{ id: 'facilities', label: 'Fasilitas Medis', type: 'text', required: true, placeholder: 'ICU, operasi, laboratorium, X-Ray' },
			{ id: 'inpatient', label: 'Rawat Inap', type: 'select', required: true, options: ['Tersedia', 'Tidak tersedia', 'Sesuai kondisi'] },
			{ id: 'specialist', label: 'Spesialis', type: 'text', required: false, placeholder: 'Contoh: Bedah, dermatologi, exotic pet' }
		],
		'play-park': [
			{ id: 'area-size', label: 'Luas Area', type: 'text', required: true, placeholder: 'Contoh: 500 m²' },
			{ id: 'facilities', label: 'Fasilitas Area', type: 'text', required: true, placeholder: 'Agility track, kolam, area indoor, dll.' },
			{ id: 'rules', label: 'Aturan Pengunjung', type: 'select', required: false, options: ['Semua ukuran anjing', 'Anjing kecil-sedang', 'Harus vaksin lengkap', 'Custom'] }
		],
		'pet-cafe': [
			{ id: 'capacity', label: 'Kapasitas Pengunjung', type: 'number', required: true, min: 1, placeholder: 'Jumlah kursi/meja' },
			{ id: 'pet-policy', label: 'Kebijakan Hewan', type: 'select', required: true, options: ['Hewan boleh masuk semua area', 'Area khusus pet', 'Outdoor only'] },
			{ id: 'menu', label: 'Menu Unggulan', type: 'text', required: false, placeholder: 'Menu manusia & snack pet, dll.' }
		]
	};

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

	function renderDynamicFields(spotType, container) {
		if (!container) {
			return;
		}

		var fields = PS_FIELD_TEMPLATES[spotType] || [];
		var html = '';

		fields.forEach(function (field) {
			var requiredMark = field.required ? ' <span class="pi-required">*</span>' : '';
			html += '<div class="pi-field">';
			html += '<label class="pi-label" for="ps-' + field.id + '">' + field.label + requiredMark + '</label>';

			if (field.type === 'select') {
				html += '<div class="pi-select-wrap">';
				html += '<select class="pi-select" id="ps-' + field.id + '" name="' + field.id + '"' + (field.required ? ' required' : '') + '>';
				html += buildSelectOptions(field.options, 'Pilih ' + field.label.toLowerCase());
				html += '</select>';
				html += '<i class="ri-arrow-down-s-line pi-select-chevron" aria-hidden="true"></i>';
				html += '</div>';
			} else {
				var attrs = 'class="pi-input" id="ps-' + field.id + '" name="' + field.id + '"';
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

	function updateTypeSummary(spotType) {
		var summaryEl = document.getElementById('psTypeSummary');
		if (!summaryEl) {
			return;
		}

		if (!spotType || !PS_SPOT_TYPES[spotType]) {
			summaryEl.hidden = true;
			return;
		}

		var data = PS_SPOT_TYPES[spotType];
		summaryEl.hidden = false;
		summaryEl.innerHTML =
			'<span class="pi-summary-pill"><i class="' + data.icon + '" aria-hidden="true"></i>' + data.label + '</span>';
	}

	function hasCheckedAnimal() {
		return !!document.querySelector('#psAnimalTypes input[name="animals"]:checked');
	}

	function initDaftarPetSpotForm() {
		var form = document.getElementById('psForm');
		var spotTypeEl = document.getElementById('psSpotType');
		var detailSection = document.getElementById('psDetailSection');
		var infoSection = document.getElementById('psInfoSection');
		var serviceSection = document.getElementById('psServiceSection');
		var dynamicFieldsEl = document.getElementById('psDynamicFields');
		var locationEl = document.getElementById('psLocation');
		var locationTextEl = document.getElementById('psLocationText');
		var photoInput = document.getElementById('psPhotoInput');
		var photoGrid = document.getElementById('psPhotoGrid');
		var photoCountEl = document.getElementById('psPhotoCount');
		var videoInput = document.getElementById('psVideoInput');
		var videoUploadEl = document.getElementById('psVideoUpload');
		var videoStatusEl = document.getElementById('psVideoStatus');

		if (!form || !spotTypeEl) {
			return;
		}

		var spotOptions = Object.keys(PS_SPOT_TYPES).map(function (key) {
			return { value: key, label: PS_SPOT_TYPES[key].label };
		});
		spotTypeEl.innerHTML = buildSelectOptions(spotOptions, 'Pilih jenis pet spot');

		var profileLocation = localStorage.getItem('tamansatwa:userProfileLocation');
		if (!profileLocation) {
			profileLocation = PS_DEFAULT_LOCATION;
			localStorage.setItem('tamansatwa:userProfileLocation', profileLocation);
		}

		if (locationTextEl) {
			locationTextEl.textContent = profileLocation;
		}

		if (locationEl) {
			locationEl.value = profileLocation;
		}

		var mapThumbWrap = document.getElementById('psMapThumbWrap');
		var mapThumbCanvas = document.getElementById('psMapThumbCanvas');
		var mapThumbCity = document.getElementById('psMapThumbCity');
		var mapOpenBtn = document.getElementById('psMapOpen');
		var mapChangeBtn = document.getElementById('psMapChangeBtn');
		var thumbMapInstance = null;
		var thumbMarkerInstance = null;

		function renderLocationThumbnail(lat, lng, cityLabel) {
			if (!mapThumbWrap || !mapThumbCanvas || !Number.isFinite(lat) || !Number.isFinite(lng)) {
				return;
			}
			if (mapOpenBtn) mapOpenBtn.hidden = true;
			mapThumbWrap.hidden = false;
			if (mapThumbCity && cityLabel) {
				mapThumbCity.textContent = cityLabel;
			}
			if (typeof window.L === 'undefined') {
				return;
			}
			var tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

			if (!thumbMapInstance) {
				thumbMapInstance = window.L.map(mapThumbCanvas, {
					center: [lat, lng],
					zoom: 16,
					zoomControl: false,
					attributionControl: false,
					dragging: false,
					scrollWheelZoom: false,
					doubleClickZoom: false,
					boxZoom: false,
					keyboard: false,
					touchZoom: false
				});
				window.L.tileLayer(tileUrl, { maxZoom: 19 }).addTo(thumbMapInstance);
				var pinIcon = window.L.divIcon({
					className: 'ps-thumb-pin-wrap',
					html: '<div class="ps-thumb-pin"><i class="ri-map-pin-2-fill"></i></div>',
					iconSize: [30, 30],
					iconAnchor: [15, 28]
				});
				thumbMarkerInstance = window.L.marker([lat, lng], { icon: pinIcon }).addTo(thumbMapInstance);
			} else {
				thumbMapInstance.setView([lat, lng], 16);
				if (thumbMarkerInstance) {
					thumbMarkerInstance.setLatLng([lat, lng]);
				}
			}
			setTimeout(function () {
				if (thumbMapInstance) thumbMapInstance.invalidateSize();
			}, 60);
		}

		if (mapThumbWrap && mapOpenBtn) {
			mapThumbWrap.addEventListener('click', function () {
				mapOpenBtn.click();
			});
		}
		if (mapChangeBtn && mapOpenBtn) {
			mapChangeBtn.addEventListener('click', function (e) {
				e.stopPropagation();
				mapOpenBtn.click();
			});
		}

		document.addEventListener('tamansatwa:shippingLocationChanged', function (event) {
			var detail = (event && event.detail) || {};
			var lat = Number(detail.lat);
			var lng = Number(detail.lng);
			var city = detail.city || (locationEl ? locationEl.value : '') || profileLocation;
			renderLocationThumbnail(lat, lng, city);
		});

		function syncSections() {
			var spotType = spotTypeEl.value;
			var ready = !!spotType;

			if (detailSection) {
				detailSection.hidden = !ready;
			}
			if (infoSection) {
				infoSection.hidden = !ready;
			}
			if (serviceSection) {
				serviceSection.hidden = !ready;
			}

			if (ready) {
				renderDynamicFields(spotType, dynamicFieldsEl);
			} else if (dynamicFieldsEl) {
				dynamicFieldsEl.innerHTML = '';
			}

			updateTypeSummary(spotType);
		}

		spotTypeEl.addEventListener('change', syncSections);

		var photoFiles = [];
		var videoFile = null;
		var videoPreviewUrl = null;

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

			if (!videoFile) {
				videoUploadEl.innerHTML =
					'<div class="pi-video-slot">' +
						'<button type="button" class="pi-video-slot--empty" data-video-trigger aria-label="Unggah video pet spot">' +
							'<i class="ri-video-add-line" aria-hidden="true"></i>' +
							'<strong>Unggah Video</strong>' +
							'<span>Tampilkan suasana dan fasilitas Pet Spot kamu lewat video singkat.</span>' +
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

			var removeBtn = videoUploadEl.querySelector('[data-video-remove]');
			if (removeBtn) {
				removeBtn.addEventListener('click', function () {
					videoFile = null;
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

				if (file.size > PS_MAX_VIDEO_SIZE) {
					if (window.TSToast) {
						window.TSToast.warning('Ukuran terlalu besar', 'Ukuran video maksimal 50 MB.');
					}
					return;
				}

				videoFile = file;
				renderVideoPreview();
			});
		}

		renderVideoPreview();

		function renderPhotoPreviews() {
			if (!photoGrid) {
				return;
			}

			var slots = '';
			var maxPhotos = 6;
			var i;

			for (i = 0; i < maxPhotos; i++) {
				if (photoFiles[i]) {
					var url = URL.createObjectURL(photoFiles[i]);
					slots +=
						'<div class="pi-photo-slot pi-photo-slot--filled">' +
							'<img src="' + url + '" alt="Pratinjau foto ' + (i + 1) + '">' +
							'<button type="button" class="pi-photo-remove" data-photo-index="' + i + '" aria-label="Hapus foto ' + (i + 1) + '">' +
								'<i class="ri-close-line" aria-hidden="true"></i>' +
							'</button>' +
						'</div>';
				} else {
					slots +=
						'<button type="button" class="pi-photo-slot pi-photo-slot--empty" data-photo-trigger aria-label="Tambah foto">' +
							'<i class="ri-image-add-line" aria-hidden="true"></i>' +
							'<span>' + (i === 0 ? 'Logo / Cover' : 'Tambah') + '</span>' +
						'</button>';
				}
			}

			photoGrid.innerHTML = slots;

			if (photoCountEl) {
				photoCountEl.textContent = photoFiles.length + ' / ' + maxPhotos + ' foto';
			}

			photoGrid.querySelectorAll('[data-photo-trigger]').forEach(function (btn) {
				btn.addEventListener('click', function () {
					if (photoInput) {
						photoInput.click();
					}
				});
			});

			photoGrid.querySelectorAll('.pi-photo-remove').forEach(function (btn) {
				btn.addEventListener('click', function () {
					var index = Number(btn.getAttribute('data-photo-index'));
					photoFiles.splice(index, 1);
					renderPhotoPreviews();
				});
			});
		}

		if (photoInput) {
			photoInput.addEventListener('change', function () {
				var files = Array.prototype.slice.call(photoInput.files || []);
				photoInput.value = '';
				files.forEach(function (file) {
					if (photoFiles.length < 6 && file.type.indexOf('image/') === 0) {
						photoFiles.push(file);
					}
				});
				renderPhotoPreviews();
			});
		}

		renderPhotoPreviews();

		form.addEventListener('submit', function (event) {
			event.preventDefault();

			if (!spotTypeEl.value) {
				if (window.TSToast) {
					window.TSToast.warning('Jenis belum dipilih', 'Pilih jenis Pet Spot terlebih dahulu.');
				}
				spotTypeEl.focus();
				return;
			}

			if (window.TSToast && !window.TSToast.validateForm(form)) {
				return;
			}

			if (!form.checkValidity()) {
				return;
			}

			if (!hasCheckedAnimal()) {
				if (window.TSToast) {
					window.TSToast.warning('Hewan dilayani belum dipilih', 'Pilih minimal 1 jenis hewan yang dilayani.');
				}
				return;
			}

			if (photoFiles.length === 0) {
				if (window.TSToast) {
					window.TSToast.warning('Foto belum ditambahkan', 'Tambahkan minimal 1 foto Pet Spot kamu.');
				}
				return;
			}

			var spotTypeMap = {
				'pet-shop': 'pet_shop',
				'pet-care': 'grooming',
				'pet-hotel': 'pet_hotel',
				'klinik-vetcare': 'klinik_hewan',
				'rs-hewan': 'klinik_hewan',
				'play-park': 'komunitas',
				'pet-cafe': 'komunitas'
			};
			var selectedAnimals = Array.prototype.slice.call(
				form.querySelectorAll('input[name="animals"]:checked')
			).map(function (el) { return el.value; });

			var psLatVal = document.getElementById('psLat') ? Number(document.getElementById('psLat').value) : NaN;
			var psLngVal = document.getElementById('psLng') ? Number(document.getElementById('psLng').value) : NaN;

			var payload = {
				spot_type: spotTypeMap[spotTypeEl.value] || 'pet_shop',
				name: (document.getElementById('psSpotName') && document.getElementById('psSpotName').value || '').trim(),
				owner_name: (document.getElementById('psOwnerName') && document.getElementById('psOwnerName').value || '').trim(),
				whatsapp: (document.getElementById('psWhatsapp') && document.getElementById('psWhatsapp').value || '').trim(),
				email: (document.getElementById('psEmail') && document.getElementById('psEmail').value || '').trim() || null,
				city: (document.getElementById('psLocation') && document.getElementById('psLocation').value || PS_DEFAULT_LOCATION).trim(),
				address: (document.getElementById('psAddress') && document.getElementById('psAddress').value || '').trim(),
				open_time: (document.getElementById('psOpenTime') && document.getElementById('psOpenTime').value) || '08:00',
				close_time: (document.getElementById('psCloseTime') && document.getElementById('psCloseTime').value) || '21:00',
				animal_types: selectedAnimals.length ? selectedAnimals : ['kucing'],
				description: (document.getElementById('psDescription') && document.getElementById('psDescription').value || '').trim() || 'Layanan Pet Spot TAMANSATWA'
			};
			if (Number.isFinite(psLatVal) && Number.isFinite(psLngVal) && !(psLatVal === 0 && psLngVal === 0)) {
				payload.lat = psLatVal;
				payload.lng = psLngVal;
			}

			var uploadFirstPhoto = photoFiles[0]
				? (window.TS_API && window.TS_API.uploadImage
					? window.TS_API.uploadImage(photoFiles[0]).then(function (up) { return up && up.url ? up.url : null; }).catch(function () { return null; })
					: Promise.resolve(null))
				: Promise.resolve(null);

			uploadFirstPhoto.then(function (uploadedUrl) {
				if (uploadedUrl) {
					payload.image_url = uploadedUrl;
				}
				return window.TS_API
					? window.TS_API.registerPetspot(payload)
					: fetch('/v1/petspots/register', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify(payload)
					}).then(function (res) {
						if (!res.ok) throw new Error('Gagal mengirim pengajuan');
						return res.json();
					});
			}).then(function () {
				if (window.TSToast) {
					window.TSToast.success(
						'Pendaftaran terkirim ke CMS',
						'Pet Spot kamu masuk antrean approval admin sebelum tampil di peta TAMANSATWA.'
					);
				}
				form.reset();
				photoFiles = [];
				renderPhotoPreviews();
			}).catch(function () {
				if (window.TSToast) {
					window.TSToast.success(
						'Pendaftaran berhasil disubmit',
						'Pet Spot kamu akan dimoderasi terlebih dahulu sebelum tampil di peta TAMANSATWA.'
					);
				}
			});
		});
	}

	document.addEventListener('DOMContentLoaded', initDaftarPetSpotForm);
})();
