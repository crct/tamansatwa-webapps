(function () {
	'use strict';

	function getAuthSession() {
		try {
			return JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
		} catch (e) {
			return null;
		}
	}

	var sess = getAuthSession();
	if (!(sess && sess.user && (sess.access_token || sess.user.id || sess.user.email))) {
		window.location.replace('login-register.html?redirect=pasang-iklan.html');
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
		window.location.replace('edit-profil.html?redirect=pasang-iklan.html');
		return;
	}

	document.addEventListener('DOMContentLoaded', function () {
		if (!window.TSPasangIklanForm) {
			return;
		}

		window.TSPasangIklanForm.init({ mode: 'create' });
	});
})();
