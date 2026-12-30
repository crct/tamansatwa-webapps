(function () {
	'use strict';

	document.addEventListener('DOMContentLoaded', function () {
		var params = new URLSearchParams(window.location.search);
		var idParam = params.get('id');
		var slug = params.get('slug');

		if ((!idParam && !slug) || !window.TSPasangIklanForm) {
			window.location.href = 'user.html';
			return;
		}

		function startEditForm(listing) {
			if (!listing) {
				if (window.TSToast) {
					window.TSToast.error('Iklan tidak ditemukan', 'Data iklan yang ingin diedit tidak tersedia.');
				}
				setTimeout(function () {
					window.location.href = 'user.html';
				}, 1200);
				return;
			}

			document.title = 'Edit Iklan | TAMANSATWA';

			var headerTitle = document.querySelector('.pi-header-title');
			if (headerTitle) {
				headerTitle.textContent = 'Edit Iklan';
			}

			var introTitle = document.querySelector('.pi-intro-title');
			if (introTitle) {
				introTitle.textContent = 'Perbarui iklan kamu';
			}

			var introText = document.querySelector('.pi-intro-text');
			if (introText) {
				introText.textContent = 'Ubah kategori, detail, harga, atau foto iklan yang sudah tayang. Pastikan informasi tetap akurat dan terbaru.';
			}

			var submitBtn = document.querySelector('.pi-submit');
			if (submitBtn) {
				submitBtn.innerHTML = '<i class="ri-save-3-line" aria-hidden="true"></i> Simpan Perubahan';
			}

			window.TSPasangIklanForm.init({
				mode: 'edit',
				initialData: listing,
				submitSuccess: {
					title: 'Perubahan tersimpan',
					text: 'Iklan kamu berhasil diperbarui.'
				}
			});
		}

		if (idParam && window.TSListingsFeed) {
			window.TSListingsFeed.fetchListingById(idParam)
				.then(function (item) {
					if (!item || !item.id) {
						return null;
					}
					var cat = String(item.category || 'kucing').toLowerCase();
					var mappedType = cat === 'ayam' ? 'ternak' : cat;
					var mappedItemType = cat === 'tanaman'
						? 'tanaman'
						: (cat === 'lainnya' ? 'perlengkapan' : 'satwa');
					return {
						apiId: item.id,
						slug: item.slug || item.id,
						itemType: mappedItemType,
						type: mappedType,
						jenis: item.sub_category || 'Lainnya',
						title: item.title || '',
						price: Number(item.price || 0),
						negotiable: Boolean(item.is_negotiable),
						location: item.location || 'Jakarta Selatan',
						delivery: ['cod', 'courier'],
						description: item.description || '',
						specs: Array.isArray(item.specs) ? item.specs : [],
						photos: (Array.isArray(item.gallery_urls) && item.gallery_urls.length
							? item.gallery_urls
							: [item.image_url]
						).map(window.TSListingsFeed.resolveImageUrl),
						videoUrl: item.video_url ? window.TSListingsFeed.resolveImageUrl(item.video_url) : ''
					};
				})
				.catch(function () {
					return slug && window.TSEditIklanData ? window.TSEditIklanData.getBySlug(slug) : null;
				})
				.then(startEditForm);
			return;
		}

		var listing = slug && window.TSEditIklanData ? window.TSEditIklanData.getBySlug(slug) : null;
		startEditForm(listing);
	});
})();
