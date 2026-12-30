(function () {
	'use strict';

	var BASE_PROFILE = {
		avatar: '',
		fullName: 'Hallashon Nico',
		username: 'satwa_hello',
		joinDate: 'Maret 2021',
		bio: 'Pecinta kucing BSH & Maine Coon. Aktif jual beli dan sharing tips perawatan satwa.',
		phone: '+6281312345678',
		email: 'hallashon.nico@email.com',
		address: 'Jl. Kemang Raya No. 12, Bangka, Kec. Mampang Prapatan, Jakarta Selatan 12730',
		locationNote: '',
		city: 'Jakarta Selatan',
		lat: -6.261493,
		lng: 106.810677,
		isVerified: false
	};

	window.TSEditProfilData = {
		storageKey: 'ts-profile-data',

		getDefault: function () {
			return JSON.parse(JSON.stringify(BASE_PROFILE));
		},

		formatJoinDate: function (iso) {
			if (!iso) return '';
			var d = new Date(iso);
			if (isNaN(d.getTime())) return '';
			var months = [
				'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
				'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
			];
			return months[d.getMonth()] + ' ' + d.getFullYear();
		},

		get: function () {
			var base = this.getDefault();
			try {
				var raw = localStorage.getItem(this.storageKey);
				var parsed = raw ? JSON.parse(raw) : {};
				var sessRaw = localStorage.getItem('tamansatwa:authSession');
				var sess = sessRaw ? JSON.parse(sessRaw) : null;
				if (sess && sess.user) {
					var sessEmail = String(sess.user.email || '').trim().toLowerCase();
					var parsedEmail = String(parsed.email || '').trim().toLowerCase();
					var sameOwner = !parsedEmail || parsedEmail === sessEmail;
					var cleanAddr = typeof sess.user.address === 'string' && sess.user.address
						? sess.user.address
						: (sameOwner ? String(parsed.address || '') : '');
					if (cleanAddr === base.address) cleanAddr = '';
					var cleanNote = typeof sess.user.location_note === 'string'
						? sess.user.location_note
						: (sameOwner ? String(parsed.locationNote || '') : '');
					var cleanBio = typeof sess.user.bio === 'string'
						? sess.user.bio
						: (sameOwner ? String(parsed.bio || '') : '');
					if (cleanBio === base.bio) cleanBio = '';
					var cleanPhone = sess.user.phone || (sameOwner && parsed.phone !== base.phone ? parsed.phone : '') || '';
					var realJoin = this.formatJoinDate(sess.user.created_at) || (sameOwner && parsed.joinDate !== base.joinDate ? parsed.joinDate : '') || this.formatJoinDate(new Date().toISOString());
					var realCity = typeof sess.user.city === 'string' ? sess.user.city : ((sameOwner ? parsed.city : '') || '');
					if (!realCity && cleanAddr === 'Jakarta Selatan') cleanAddr = '';
					return {
						avatar: sess.user.avatar_url || (sameOwner ? parsed.avatar : '') || '',
						fullName: sess.user.full_name || (sameOwner ? parsed.fullName : '') || 'Member TAMANSATWA',
						username: (sessEmail ? sessEmail.split('@')[0] : '') || (sameOwner ? parsed.username : '') || 'member',
						joinDate: realJoin,
						bio: cleanBio,
						phone: cleanPhone,
						email: sess.user.email || (sameOwner ? parsed.email : '') || '',
						address: cleanAddr || realCity || '',
						locationNote: cleanNote,
						city: realCity,
						lat: typeof sess.user.lat === 'number' ? sess.user.lat : (sameOwner ? (parsed.lat ?? null) : null),
						lng: typeof sess.user.lng === 'number' ? sess.user.lng : (sameOwner ? (parsed.lng ?? null) : null),
						isVerified: typeof sess.user.is_verified === 'boolean' ? sess.user.is_verified : false,
						isProfileComplete: typeof sess.user.is_profile_complete === 'boolean' ? sess.user.is_profile_complete : false,
						missingProfileFields: Array.isArray(sess.user.missing_profile_fields) ? sess.user.missing_profile_fields : null
					};
				}
				return Object.assign(base, parsed);
			} catch (error) {
				return base;
			}
		},

		getMissingFields: function (profile) {
			var p = profile || this.get();
			if (Array.isArray(p.missingProfileFields)) {
				return p.missingProfileFields;
			}
			var missing = [];
			var name = String(p.fullName || '').trim();
			if (name.length < 2 || name === 'Member TAMANSATWA') missing.push('Nama Lengkap');
			var email = String(p.email || '').trim();
			if (email.indexOf('@') === -1 || email.length < 5) missing.push('Email');
			var phone = String(p.phone || '').trim();
			if (phone.length < 8 || phone === '-') missing.push('No. HP / WhatsApp');
			var avatar = String(p.avatar || '').trim();
			if (!avatar || avatar.indexOf('data:image/svg+xml') === 0) missing.push('Foto Profil');
			var city = String(p.city || '').trim();
			if (city.length < 2) missing.push('Kota');
			var address = String(p.address || '').trim();
			if (address.length < 4) missing.push('Alamat Lengkap');
			return missing;
		},

		makeInitialsAvatar: function (name) {
			var parts = String(name || 'TS').trim().split(/\s+/).filter(Boolean);
			var initials = parts.length >= 2
				? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
				: String(parts[0] || 'TS').slice(0, 2).toUpperCase();
			var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">'
				+ '<rect width="80" height="80" rx="40" fill="#2eb872"/>'
				+ '<text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" '
				+ 'fill="#ffffff" font-family="Poppins,Arial,sans-serif" font-size="30" font-weight="700">'
				+ initials + '</text></svg>';
			return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
		},

		normalizeAvatarUrl: function (raw) {
			var val = String(raw || '').trim();
			if (!val) return '';
			if (val.indexOf('data:image/svg+xml') === 0 || /(^|\/)images\/avatar\/11\.(jpg|webp)(\?|$)/i.test(val)) {
				return '';
			}
			var isLiveServer = typeof window !== 'undefined' && window.location && window.location.pathname.indexOf('/apps/storefront/') !== -1;
			if (isLiveServer) {
				if (val.indexOf('/v1/') === 0) return val;
				return val;
			}
			return val.replace(/^https?:\/\/(?:127\.0\.0\.1|localhost):3001(?=\/v1\/)/i, '');
		},

		getAvatarSrc: function (profile) {
			var p = profile || this.get();
			try {
				var sess = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
				var sessEmail = String((sess && sess.user && sess.user.email) || '').trim().toLowerCase();
				var pEmail = String(p.email || '').trim().toLowerCase();
				if (sess && sess.user && (!pEmail || !sessEmail || sessEmail === pEmail)) {
					var sessAv = this.normalizeAvatarUrl(sess.user.avatar_url);
					if (sessAv) return sessAv;
				}
			} catch (e) { }
			var av = this.normalizeAvatarUrl(p.avatar);
			if (av) {
				return av;
			}
			try {
				var emailKey = String(p.email || '').trim().toLowerCase();
				var savedByEmail = emailKey ? this.normalizeAvatarUrl(localStorage.getItem('ts-avatar:' + emailKey)) : '';
				if (savedByEmail) return savedByEmail;
			} catch (e) { }
			return this.makeInitialsAvatar(p.fullName || p.username || 'TS');
		},

		save: function (data) {
			localStorage.setItem(this.storageKey, JSON.stringify(data));
			try {
				var existingShip = JSON.parse(localStorage.getItem('tamansatwa:shippingInfo') || '{}') || {};
				var digits = String(data.phone || '').replace(/\D/g, '');
				var localPhone = digits.indexOf('62') === 0 ? ('0' + digits.slice(2)) : digits;
				var synced = {
					name: data.fullName || existingShip.name || '',
					phone: localPhone || existingShip.phone || '',
					address: data.address || existingShip.address || '',
					note: data.locationNote !== undefined ? data.locationNote : (existingShip.note || '')
				};
				if (data.lat !== undefined && data.lng !== undefined && Number.isFinite(Number(data.lat)) && Number.isFinite(Number(data.lng))) {
					synced.lat = Number(data.lat);
					synced.lng = Number(data.lng);
				}
				localStorage.setItem('tamansatwa:shippingInfo', JSON.stringify(synced));
			} catch (e) { }
		},

		formatPhoneDisplay: function (phone) {
			var digits = String(phone || '').replace(/\D/g, '');
			if (!digits) {
				return '';
			}
			if (digits.indexOf('62') === 0) {
				digits = digits.slice(2);
			}
			if (digits.charAt(0) === '0') {
				digits = digits.slice(1);
			}
			var parts = digits.match(/.{1,4}/g) || [];
			return '+62 ' + parts.join(' ');
		}
	};
})();
