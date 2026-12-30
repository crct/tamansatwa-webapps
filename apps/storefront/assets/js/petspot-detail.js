(function () {
    'use strict';

    function initPageViewport() {
        var root = document.documentElement;
        var wrapper = document.getElementById('wrapper');
        var content = document.getElementById('content');
        var rafId = 0;

        function sync() {
            var vv = window.visualViewport;
            var height = vv ? vv.height : (window.innerHeight || document.documentElement.clientHeight);

            if (!vv) {
                root.style.removeProperty('--id-footer-bottom');
                root.style.removeProperty('--id-vvh');
                return;
            }

            var visualBottom = vv.offsetTop + vv.height;
            var layoutBottom = window.innerHeight;
            root.style.setProperty('--id-footer-bottom', (layoutBottom - visualBottom) + 'px');
            root.style.setProperty('--id-vvh', height + 'px');
            root.style.minHeight = height + 'px';
            document.body.style.minHeight = height + 'px';
            if (wrapper) wrapper.style.minHeight = height + 'px';
            if (content) content.style.minHeight = height + 'px';
        }

        function scheduleSync() {
            if (rafId) return;
            rafId = window.requestAnimationFrame(function () {
                rafId = 0;
                sync();
            });
        }

        sync();
        window.addEventListener('resize', scheduleSync, { passive: true });
        window.addEventListener('orientationchange', scheduleSync, { passive: true });
        window.addEventListener('pageshow', scheduleSync, { passive: true });
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', scheduleSync, { passive: true });
            window.visualViewport.addEventListener('scroll', scheduleSync, { passive: true });
        }
    }

    initPageViewport();

    var scrollLock = { count: 0, scrollY: 0 };

    function onScrollLockTouchMove(event) {
        if (!scrollLock.count) return;
        if (event.target.closest('.id-share-sheet-panel, .id-lightbox')) return;
        event.preventDefault();
    }

    function lockPageScroll() {
        if (scrollLock.count === 0) {
            scrollLock.scrollY = window.scrollY || document.documentElement.scrollTop || 0;
            document.documentElement.classList.add('id-scroll-lock');
            document.body.classList.add('id-scroll-lock');
            document.body.style.position = 'fixed';
            document.body.style.top = '-' + scrollLock.scrollY + 'px';
            document.body.style.left = '0';
            document.body.style.right = '0';
            document.body.style.width = '100%';
            document.addEventListener('touchmove', onScrollLockTouchMove, { passive: false });
        }
        scrollLock.count += 1;
    }

    function unlockPageScroll() {
        if (!scrollLock.count) return;
        scrollLock.count -= 1;
        if (scrollLock.count > 0) return;
        document.documentElement.classList.remove('id-scroll-lock');
        document.body.classList.remove('id-scroll-lock');
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        window.scrollTo(0, scrollLock.scrollY);
        document.removeEventListener('touchmove', onScrollLockTouchMove);
    }

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    var galleryPools = {
        'Pet Shop': ['images/petkingdom-1.jpg', 'images/petkingdom-2.jpg', 'images/petkingdom-3.jpg'],
        'Pet Care': ['images/petspot-salon.jpg', 'images/bukti-kirim.jpg', 'images/bukti-kirim-2.jpg'],
        'Play Park': ['images/petspot-playpark.jpg', 'images/bukti-kirim.jpg', 'images/bukti-kirim-2.jpg'],
        'Pet Cafe': ['images/petspot-cafe.jpg', 'images/bukti-kirim.jpg', 'images/bukti-kirim-2.jpg'],
        'Klinik & VetCare': ['images/petspot-rsh.jpg', 'images/bukti-kirim.jpg', 'images/bukti-kirim-2.jpg'],
        'Rumah Sakit Hewan': ['images/petspot-rsh.jpg', 'images/bukti-kirim.jpg', 'images/bukti-kirim-2.jpg']
    };

    function buildGallery(primary, type) {
        var pool = galleryPools[type] || [primary];
        var gallery = [primary];
        pool.forEach(function (src) {
            if (gallery.length >= 3) return;
            if (gallery.indexOf(src) === -1) gallery.push(src);
        });
        while (gallery.length < 3) gallery.push(primary);
        return gallery.slice(0, 3);
    }

    var petSpots = {
        'pet-kingdom': {
            ownerId: 'pet-kingdom',
            name: 'Pet Kingdom Kemang Village',
            type: 'Pet Shop',
            location: 'Jakarta Selatan',
            address: 'Kemang Village, Jl. Pangeran Antasari No.36, Jakarta Selatan 12150',
            rating: '4.8',
            reviews: 126,
            views: 1840,
            likes: 312,
            memberSince: '2021',
            hours: '09.00 – 21.00 WIB',
            isOpen: true,
            whatsapp: '6281234567890',
            mapsUrl: 'https://maps.google.com/?q=Pet+Kingdom+Kemang+Village',
            logo: 'images/petspot-petshop.jpg',
            images: [
                'images/petkingdom-1.jpg',
                'images/petkingdom-2.jpg',
                'images/petkingdom-3.jpg'
            ],
            owner: 'Tim Pet Kingdom',
            ownerAvatar: 'images/petspot-petshop.jpg',
            ownerRating: '4.8',
            ownerSpots: 3,
            verified: true,
            description: 'Pet Kingdom Kemang Village adalah pet shop premium dengan koleksi makanan, snack, mainan, dan perlengkapan hewan lengkap. Tim kami siap membantu memilih produk terbaik untuk kucing, anjing, dan hewan kecil Anda.\n\nTersedia area konsultasi nutrisi gratis, grooming express, dan program member dengan diskon rutin. Lokasi strategis di Kemang Village dengan parkir luas.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Pet Shop' },
                { label: 'Jam Operasional', value: '09.00 – 21.00 WIB' },
                { label: 'Hari Libur', value: 'Tetap buka' },
                { label: 'Parkir', value: 'Tersedia (basement)' },
                { label: 'Pembayaran', value: 'Cash, QRIS, Kartu' },
                { label: 'Kontak', value: '0812-3456-7890' }
            ],
            services: ['Makanan Premium', 'Snack & Treats', 'Mainan Hewan', 'Grooming Express', 'Konsultasi Nutrisi', 'Program Member']
        },
        'grevin-grooming': {
            ownerId: 'grevin-grooming',
            name: 'Grevin Pet Grooming',
            type: 'Pet Care',
            location: 'Tangerang',
            address: 'Jl. Raya Serpong KM 7, Tangerang Selatan 15310',
            rating: '4.9',
            reviews: 89,
            views: 920,
            likes: 178,
            memberSince: '2022',
            hours: '08.00 – 20.00 WIB',
            isOpen: true,
            whatsapp: '6282234567891',
            mapsUrl: 'https://maps.google.com/?q=Grevin+Pet+Grooming+Tangerang',
            logo: 'images/petspot-salon.jpg',
            images: ['images/petspot-salon.jpg'],
            owner: 'Grevin Salon Team',
            ownerAvatar: 'images/petspot-salon.jpg',
            ownerRating: '4.9',
            ownerSpots: 2,
            verified: true,
            description: 'Grevin Pet Grooming menghadirkan layanan grooming profesional untuk kucing dan anjing dengan standar kebersihan tinggi. Setiap sesi dimulai dengan assessment kondisi bulu dan kulit hewan peliharaan Anda.\n\nKami menggunakan produk hypoallergenic, ruang tunggu ber-AC, dan groomer bersertifikat. Tersedia paket mandi, potong bulu, ear cleaning, dan nail trimming.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Pet Care / Grooming' },
                { label: 'Jam Operasional', value: '08.00 – 20.00 WIB' },
                { label: 'Hari Libur', value: 'Minggu (booking only)' },
                { label: 'Hewan Dilayani', value: 'Kucing & Anjing' },
                { label: 'Booking', value: 'Walk-in & reservasi' },
                { label: 'Kontak', value: '0822-3456-7891' }
            ],
            services: ['Grooming Full', 'Mandi & Blow Dry', 'Potong Bulu', 'Ear Cleaning', 'Nail Trimming', 'Spa Treatment']
        },
        'como-park': {
            ownerId: 'como-park',
            name: 'Como Park Pet Playground',
            type: 'Play Park',
            location: 'Jakarta Selatan',
            address: 'Jl. Bangka Raya No.18, Pela Mampang, Jakarta Selatan 12720',
            rating: '4.7',
            reviews: 64,
            views: 740,
            likes: 145,
            memberSince: '2023',
            hours: '07.00 – 18.00 WIB',
            isOpen: true,
            whatsapp: '6283345678902',
            mapsUrl: 'https://maps.google.com/?q=Como+Park+Pet+Playground+Jakarta',
            logo: 'images/petspot-playpark.jpg',
            images: ['images/petspot-playpark.jpg'],
            owner: 'Como Park Management',
            ownerAvatar: 'images/petspot-playpark.jpg',
            ownerRating: '4.7',
            ownerSpots: 1,
            verified: false,
            description: 'Como Park Pet Playground adalah ruang bermain outdoor yang aman untuk anjing aktif. Area dipisahkan berdasarkan ukuran hewan dengan pagar tinggi, jalur lari, dan kolam air dangkal.\n\nCocok untuk socialisasi anjing, latihan dasar, dan quality time bersama peliharaan. Tersedia shower area dan pet waste station di seluruh taman.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Play Park' },
                { label: 'Jam Operasional', value: '07.00 – 18.00 WIB' },
                { label: 'Hari Libur', value: 'Selasa' },
                { label: 'Hewan Dilayani', value: 'Anjing' },
                { label: 'Fasilitas', value: 'Jalur lari, kolam air, shower' },
                { label: 'Kontak', value: '0833-4567-8902' }
            ],
            services: ['Area Bermain Kecil', 'Area Bermain Besar', 'Kolam Air', 'Shower Hewan', 'Social Hour', 'Event Weekend']
        },
        'paws-up': {
            ownerId: 'paws-up',
            name: 'Paws Up Cat Lounge',
            type: 'Pet Cafe',
            location: 'Tangerang Selatan',
            address: 'Jl. Bintaro Utama Sektor 9, Tangerang Selatan 15224',
            rating: '4.6',
            reviews: 52,
            views: 610,
            likes: 121,
            memberSince: '2023',
            hours: '10.00 – 22.00 WIB',
            isOpen: false,
            whatsapp: '6284456789013',
            mapsUrl: 'https://maps.google.com/?q=Paws+Up+Cat+Lounge+Bintaro',
            logo: 'images/petspot-cafe.jpg',
            images: ['images/petspot-cafe.jpg'],
            owner: 'Paws Up Collective',
            ownerAvatar: 'images/petspot-cafe.jpg',
            ownerRating: '4.6',
            ownerSpots: 1,
            verified: true,
            description: 'Paws Up Cat Lounge menghadirkan pengalaman ngopi sambil bermain bersama kucing rescue yang terawat. Interior cozy dengan spot foto, menu minuman specialty, dan snack ringan untuk pengunjung.\n\nSetiap kucing sudah divaksin dan disterilkan. Kami mengedukasi pengunjung tentang perawatan kucing adoptif melalui sesi singkat bersama volunteer.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Pet Cafe' },
                { label: 'Jam Operasional', value: '10.00 – 22.00 WIB' },
                { label: 'Hari Libur', value: 'Senin' },
                { label: 'Hewan Dilayani', value: 'Kucing' },
                { label: 'Menu', value: 'Kopi, non-kopi, pastry' },
                { label: 'Kontak', value: '0844-5678-9013' }
            ],
            services: ['Cat Lounge', 'Minuman Specialty', 'Adopsi Kucing', 'Edukasi Perawatan', 'Private Event', 'Merchandise']
        },
        'rsh-jakarta': {
            ownerId: 'rsh-jakarta',
            name: 'Rumah Sakit Hewan Jakarta',
            type: 'Rumah Sakit Hewan',
            location: 'Jakarta Selatan',
            address: 'Jl. TB Simatupang No.18, Cilandak, Jakarta Selatan 12560',
            rating: '4.9',
            reviews: 203,
            views: 2450,
            likes: 489,
            memberSince: '2019',
            hours: '24 Jam (IGD Hewan)',
            isOpen: true,
            whatsapp: '6285567890124',
            mapsUrl: 'https://maps.google.com/?q=Rumah+Sakit+Hewan+Jakarta',
            logo: 'images/petspot-rsh.jpg',
            images: ['images/petspot-rsh.jpg'],
            owner: 'RS Hewan Jakarta Group',
            ownerAvatar: 'images/petspot-rsh.jpg',
            ownerRating: '4.9',
            ownerSpots: 4,
            verified: true,
            description: 'Rumah Sakit Hewan Jakarta melayani pemeriksaan, rawat inap, operasi, dan instalasi gawat darurat hewan 24 jam. Didukung dokter hewan spesialis dan peralatan diagnostik lengkap.\n\nLayanan meliputi vaksinasi, laboratorium, radiologi, USG, dan farmasi hewan. Tim siap menangani kasus darurat kucing, anjing, dan hewan eksotis.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Rumah Sakit Hewan' },
                { label: 'Jam Operasional', value: '24 Jam (IGD)' },
                { label: 'Poli Reguler', value: '08.00 – 20.00 WIB' },
                { label: 'Layanan Darurat', value: 'Tersedia 24 jam' },
                { label: 'Hewan Dilayani', value: 'Kucing, anjing, eksotis' },
                { label: 'Kontak', value: '0855-6789-0124' }
            ],
            services: ['IGD 24 Jam', 'Rawat Inap', 'Operasi', 'Vaksinasi', 'Laboratorium', 'Radiologi & USG']
        },
        'pet-kingdom-play-zone': {
            ownerId: 'pet-kingdom',
            name: 'Pet Kingdom Play Zone',
            type: 'Play Park',
            location: 'Jakarta Selatan',
            address: 'Kemang Village Outdoor Deck, Jl. Pangeran Antasari No.36, Jakarta Selatan 12150',
            lat: -6.2608,
            lng: 106.8135,
            rating: '4.9',
            reviews: 112,
            views: 1520,
            likes: 268,
            memberSince: '2021',
            hours: '09.00 – 21.00 WIB',
            isOpen: true,
            whatsapp: '6281234567890',
            mapsUrl: 'https://maps.google.com/?q=-6.2608,106.8135',
            logo: 'images/petspot-park-3.png',
            images: ['images/petspot-park-3.png', 'images/petkingdom-1.jpg', 'images/petkingdom-2.jpg'],
            owner: 'Tim Pet Kingdom',
            ownerAvatar: 'images/petspot-petshop.jpg',
            ownerRating: '4.9',
            ownerSpots: 3,
            verified: true,
            description: 'Pet Kingdom Play Zone adalah area bermain indoor dan outdoor berkonsep taman bola dan ketangkasan untuk anjing dan hewan peliharaan aktif di Kemang Village.\n\nDilengkapi pengawas area bermain, zona khusus ras kecil dan besar, serta akses langsung ke layanan grooming dan pet shop.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Play Park' },
                { label: 'Kota', value: 'Jakarta Selatan' },
                { label: 'Jam Operasional', value: '09.00 – 21.00 WIB' },
                { label: 'Hari Buka', value: 'Setiap Hari' },
                { label: 'Hewan Dilayani', value: 'Anjing & Kucing' },
                { label: 'Kontak', value: '0812-3456-7890' }
            ],
            services: ['Ball Pit Arena', 'Agility Track', 'Zona Ras Kecil', 'Pet Supervisor', 'Akses Grooming', 'Weekend Playdate']
        },
        'pawfect-lovely-grooming': {
            ownerId: 'grevin-grooming',
            name: 'Pawfect & Lovely Grooming',
            type: 'Pet Care',
            location: 'Tangerang',
            address: 'Ruko The Icon Business Park Blok B12, BSD City, Tangerang 15345',
            lat: -6.2886,
            lng: 106.6660,
            rating: '4.9',
            reviews: 94,
            views: 1180,
            likes: 178,
            memberSince: '2022',
            hours: '08.00 – 20.00 WIB',
            isOpen: true,
            whatsapp: '6282234567891',
            mapsUrl: 'https://maps.google.com/?q=-6.2886,106.6660',
            logo: 'images/petspot-salon.png',
            images: ['images/petspot-salon.png'],
            owner: 'Pawfect & Lovely Studio',
            ownerAvatar: 'images/petspot-salon.png',
            ownerRating: '4.9',
            ownerSpots: 1,
            verified: true,
            description: 'Pawfect & Lovely Grooming menghadirkan perawatan grooming lembut dan bebas stres untuk kucing serta anjing di kawasan Tangerang.\n\nMenggunakan sampo organik hypoallergenic, pengeringan low-noise, serta layanan styling bulu, potong kuku, dan pembersihan telinga.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Pet Care / Grooming' },
                { label: 'Kota', value: 'Tangerang' },
                { label: 'Jam Operasional', value: '08.00 – 20.00 WIB' },
                { label: 'Hari Buka', value: 'Setiap Hari' },
                { label: 'Hewan Dilayani', value: 'Kucing & Anjing' },
                { label: 'Kontak', value: '0822-3456-7891' }
            ],
            services: ['Full Grooming', 'Organic Bath', 'Styling & Trim', 'Ear Cleaning', 'Nail Care', 'Antikutu Treatment']
        },
        'happyloot-grooming': {
            ownerId: 'grevin-grooming',
            name: "HAPPYLOOT's Pet Grooming Salon",
            type: 'Pet Care',
            location: 'Jakarta Barat',
            address: 'Jl. Tanjung Duren Raya No.45, Grogol Petamburan, Jakarta Barat 11470',
            lat: -6.1674,
            lng: 106.7637,
            rating: '4.8',
            reviews: 76,
            views: 890,
            likes: 142,
            memberSince: '2022',
            hours: '08.00 – 20.00 WIB',
            isOpen: true,
            whatsapp: '6282234567892',
            mapsUrl: 'https://maps.google.com/?q=-6.1674,106.7637',
            logo: 'images/petspot-salon-2.png',
            images: ['images/petspot-salon-2.png'],
            owner: 'HAPPYLOOT Pet Team',
            ownerAvatar: 'images/petspot-salon-2.png',
            ownerRating: '4.8',
            ownerSpots: 1,
            verified: true,
            description: "HAPPYLOOT's Pet Grooming Salon menyediakan layanan mandi sehat, cukur rapi, dan spa relaksasi untuk hewan peliharaan di Jakarta Barat.\n\nRuang grooming higienis dan ber-AC memastikan anabul tetap nyaman selama proses perawatan berlangsung.",
            specs: [
                { label: 'Jenis Pet Spot', value: 'Pet Care / Grooming' },
                { label: 'Kota', value: 'Jakarta Barat' },
                { label: 'Jam Operasional', value: '08.00 – 20.00 WIB' },
                { label: 'Hari Buka', value: 'Setiap Hari' },
                { label: 'Hewan Dilayani', value: 'Kucing & Anjing' },
                { label: 'Kontak', value: '0822-3456-7892' }
            ],
            services: ['Mandi Sehat', 'Cukur Model', 'Spa Aromaterapi', 'Potong Kuku', 'Pembersihan Telinga']
        },
        'pet-wash-grooming': {
            ownerId: 'grevin-grooming',
            name: 'Pet Wash Cleaning & Grooming',
            type: 'Pet Care',
            location: 'Bekasi',
            address: 'Jl. Boulevard Barat Summarecon Bekasi No.18, Bekasi 17142',
            lat: -6.2383,
            lng: 106.9756,
            rating: '4.7',
            reviews: 58,
            views: 680,
            likes: 96,
            memberSince: '2023',
            hours: '08.00 – 20.00 WIB',
            isOpen: true,
            whatsapp: '6282234567893',
            mapsUrl: 'https://maps.google.com/?q=-6.2383,106.9756',
            logo: 'images/petspot-salon-3.png',
            images: ['images/petspot-salon-3.png'],
            owner: 'Pet Wash Bekasi',
            ownerAvatar: 'images/petspot-salon-3.png',
            ownerRating: '4.7',
            ownerSpots: 1,
            verified: true,
            description: 'Pet Wash Cleaning & Grooming melayani perawatan kebersihan menyeluruh untuk kucing dan anjing di area Bekasi dengan harga transparan.\n\nTersedia layanan express wash, anti-jamur, dan paket grooming bulanan yang praktis untuk pemilik hewan sibuk.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Pet Care / Grooming' },
                { label: 'Kota', value: 'Bekasi' },
                { label: 'Jam Operasional', value: '08.00 – 20.00 WIB' },
                { label: 'Hari Buka', value: 'Setiap Hari' },
                { label: 'Hewan Dilayani', value: 'Kucing & Anjing' },
                { label: 'Kontak', value: '0822-3456-7893' }
            ],
            services: ['Express Wash', 'Grooming Lengkap', 'Perawatan Anti Jamur', 'Blow Dry', 'Nail Trim']
        },
        'paws-play-outdoor-park': {
            ownerId: 'como-park',
            name: 'Paws & Play Outdoor Park',
            type: 'Play Park',
            location: 'Jakarta Selatan',
            address: 'Jl. Kemang Timur No.22, Bangka, Jakarta Selatan 12730',
            lat: -6.2690,
            lng: 106.8165,
            rating: '4.7',
            reviews: 71,
            views: 810,
            likes: 145,
            memberSince: '2023',
            hours: '07.00 – 18.00 WIB',
            isOpen: true,
            whatsapp: '6283345678902',
            mapsUrl: 'https://maps.google.com/?q=-6.2690,106.8165',
            logo: 'images/petspot-park-2.png',
            images: ['images/petspot-park-2.png'],
            owner: 'Paws & Play Management',
            ownerAvatar: 'images/petspot-park-2.png',
            ownerRating: '4.7',
            ownerSpots: 1,
            verified: true,
            description: 'Paws & Play Outdoor Park adalah taman bermain anjing berumput hijau dengan pagar pengaman penuh dan area teduh di Jakarta Selatan.\n\nIdeal untuk latihan off-leash, sosialisasi akhir pekan, serta aktivitas fisik anjing bersama pemilik.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Play Park' },
                { label: 'Kota', value: 'Jakarta Selatan' },
                { label: 'Jam Operasional', value: '07.00 – 18.00 WIB' },
                { label: 'Hari Buka', value: 'Setiap Hari' },
                { label: 'Hewan Dilayani', value: 'Anjing' },
                { label: 'Kontak', value: '0833-4567-8902' }
            ],
            services: ['Off-Leash Lawn', 'Kolam Bermain', 'Shower Bilas', 'Area Duduk Pemilik', 'Komunitas Weekend']
        },
        'pet-cafe-jakarta': {
            ownerId: 'paws-up',
            name: 'Pet Cafe',
            type: 'Pet Cafe',
            location: 'Jakarta Pusat',
            address: 'Jl. Sabang No.34, Menteng, Jakarta Pusat 10340',
            lat: -6.1865,
            lng: 106.8341,
            rating: '4.6',
            reviews: 63,
            views: 740,
            likes: 134,
            memberSince: '2023',
            hours: '10.00 – 22.00 WIB',
            isOpen: true,
            whatsapp: '6284456789014',
            mapsUrl: 'https://maps.google.com/?q=-6.1865,106.8341',
            logo: 'images/petspot-cafe-2.png',
            images: ['images/petspot-cafe-2.png'],
            owner: 'Pet Cafe Menteng',
            ownerAvatar: 'images/petspot-cafe-2.png',
            ownerRating: '4.6',
            ownerSpots: 1,
            verified: true,
            description: 'Pet Cafe di kawasan Menteng, Jakarta Pusat menghadirkan kafe ramah hewan peliharaan dengan area indoor dan semi-outdoor yang nyaman.\n\nPengunjung dapat menikmati kopi dan hidangan ringan sambil mengajak anabul bersantai dengan menu pet-friendly khusus.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Pet Cafe' },
                { label: 'Kota', value: 'Jakarta Pusat' },
                { label: 'Jam Operasional', value: '10.00 – 22.00 WIB' },
                { label: 'Hari Buka', value: 'Setiap Hari' },
                { label: 'Hewan Dilayani', value: 'Kucing & Anjing' },
                { label: 'Kontak', value: '0844-5678-9014' }
            ],
            services: ['Pet-Friendly Dining', 'Menu Puppuccino', 'Indoor & Patio', 'Spot Foto Anabul']
        },
        'kittea-cat-cafe': {
            ownerId: 'paws-up',
            name: 'Kittea Cat Cafe',
            type: 'Pet Cafe',
            location: 'Bandung',
            address: 'Jl. Riau (LLRE Martadinata) No.88, Bandung 40115',
            lat: -6.9175,
            lng: 107.6191,
            rating: '4.8',
            reviews: 82,
            views: 950,
            likes: 121,
            memberSince: '2023',
            hours: '10.00 – 22.00 WIB',
            isOpen: false,
            whatsapp: '6284456789015',
            mapsUrl: 'https://maps.google.com/?q=-6.9175,107.6191',
            logo: 'images/petspot-cafe-3.png',
            images: ['images/petspot-cafe-3.png'],
            owner: 'Kittea Bandung',
            ownerAvatar: 'images/petspot-cafe-3.png',
            ownerRating: '4.8',
            ownerSpots: 1,
            verified: true,
            description: 'Kittea Cat Cafe adalah kafe bertema kucing di Bandung dengan suasana hangat, minuman teh artisan, dan belasan kucing ras yang jinak serta terawat.\n\nSeluruh kucing di area lounge sudah divaksin lengkap dan didampingi staf untuk memastikan interaksi aman dan menyenangkan.',
            specs: [
                { label: 'Jenis Pet Spot', value: 'Pet Cafe' },
                { label: 'Kota', value: 'Bandung' },
                { label: 'Jam Operasional', value: '10.00 – 22.00 WIB' },
                { label: 'Hari Buka', value: 'Selasa – Minggu' },
                { label: 'Hewan Dilayani', value: 'Kucing' },
                { label: 'Kontak', value: '0844-5678-9015' }
            ],
            services: ['Cat Lounge', 'Artisan Tea & Coffee', 'Dessert', 'Interaksi Kucing', 'Private Booking']
        }
    };

    var params = new URLSearchParams(window.location.search);
    var pathSlug = (window.location.pathname.match(/^\/petspot\/([^/?#]+)/i) || [])[1];
    var rawSpotId = params.get('id') || (pathSlug ? decodeURIComponent(pathSlug) : '') || 'pet-kingdom';
    var spotId = rawSpotId.toLowerCase();
    var contentEl = document.getElementById('psContent');
    var actionsEl = document.getElementById('psActions');

    if (window.TamansatwaNav && window.TamansatwaNav.initDetailBackLink) {
        window.TamansatwaNav.initDetailBackLink('psBackLink', { fallbackHref: 'index.html' });
    }

    function getMapEmbedUrl(item) {
        if (item && typeof item.lat === 'number' && typeof item.lng === 'number' && Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
            return 'https://maps.google.com/maps?q=' + item.lat + ',' + item.lng + '&hl=id&z=16&output=embed';
        }
        return 'https://maps.google.com/maps?q=' + encodeURIComponent((item && item.address) || 'Depok') + '&hl=id&z=16&output=embed';
    }

    function mapApiPetspotToDetail(item) {
        var typeLabels = {
            pet_shop: 'Pet Shop',
            klinik_hewan: 'Klinik Hewan',
            grooming: 'Grooming',
            pet_hotel: 'Pet Hotel',
            shelter_adopsi: 'Shelter & Adopsi',
            komunitas: 'Komunitas'
        };
        var lat = typeof item.lat === 'number' ? item.lat : null;
        var lng = typeof item.lng === 'number' ? item.lng : null;
        var img = String(item.image_url || '').trim();
        if (!img) img = 'images/petkingdom-1.jpg';
        if ((img.indexOf('/v1/uploads/') === 0 || img.indexOf('/uploads/') === 0) && window.location.port !== '3001') {
            img = img;
        }
        var digits = String(item.whatsapp || '').replace(/\D+/g, '') || '6281234567890';
        if (digits.indexOf('0') === 0) digits = '62' + digits.slice(1);
        var animals = Array.isArray(item.animal_types) && item.animal_types.length
            ? item.animal_types.join(', ')
            : 'Kucing, Anjing';
        var coordsLabel = lat !== null && lng !== null
            ? lat.toFixed(6) + ', ' + lng.toFixed(6)
            : '';

        var hoursText = item.is_24_hours
            ? 'Buka 24 Jam'
            : (item.open_time || '08:00') + ' - ' + (item.close_time || '21:00') + ' WIB';
        var allDays = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu'];
        var dayLabels = { senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu', minggu: 'Minggu' };
        var openDays = Array.isArray(item.open_days) && item.open_days.length ? item.open_days : allDays;
        var closedDays = allDays.filter(function (d) { return openDays.indexOf(d) === -1; });
        var daysText = closedDays.length === 0
            ? 'Setiap Hari'
            : 'Libur: ' + closedDays.map(function (d) { return dayLabels[d] || d; }).join(', ');

        var specs = [
            { label: 'Kategori', value: typeLabels[item.spot_type] || 'Pet Spot' },
            { label: 'Kota', value: item.city || 'Depok' },
            { label: 'Jam Operasional', value: hoursText },
            { label: 'Hari Buka', value: daysText },
            { label: 'Hewan Dilayani', value: animals }
        ];
        if (coordsLabel) {
            specs.push({ label: 'Pin Point Peta', value: coordsLabel });
        }

        return {
            name: item.name,
            type: typeLabels[item.spot_type] || 'Pet Spot',
            rating: item.is_verified ? '4.9' : '4.7',
            reviews: item.is_verified ? 128 : 42,
            reviewsCount: item.is_verified ? 128 : 42,
            likes: item.is_verified ? 240 : 85,
            location: item.city || 'Depok',
            address: item.address || item.city || 'Depok',
            lat: lat,
            lng: lng,
            hours: hoursText,
            isOpen: true,
            memberSince: String(new Date(item.created_at || Date.now()).getFullYear()),
            whatsapp: digits,
            mapsUrl: lat !== null && lng !== null
                ? 'https://maps.google.com/?q=' + lat + ',' + lng
                : 'https://maps.google.com/?q=' + encodeURIComponent(item.address || item.name),
            images: [img],
            description: item.description || item.name,
            specs: specs,
            services: (Array.isArray(item.animal_types) ? item.animal_types : ['kucing', 'anjing']).map(function (a) {
                return 'Layanan untuk ' + a.charAt(0).toUpperCase() + a.slice(1);
            })
        };
    }

    var currentSpotData = null;
    var claimPhotoFile = null;

    function getAuthSession() {
        try {
            var s = JSON.parse(localStorage.getItem('tamansatwa:authSession') || 'null');
            return s && typeof s === 'object' ? s : null;
        } catch (e) {
            return null;
        }
    }

    function getClaimedMap() {
        try {
            var raw = JSON.parse(localStorage.getItem('tamansatwa:claimedPetspots') || '{}');
            return (raw && typeof raw === 'object') ? raw : {};
        } catch (e) {
            return {};
        }
    }

    function saveClaimedSpot(key, payload) {
        var map = getClaimedMap();
        map[key] = payload;
        localStorage.setItem('tamansatwa:claimedPetspots', JSON.stringify(map));
    }

    function applyClaimOverrides(data) {
        if (!data) return data;
        var map = getClaimedMap();
        var claim = map[spotId] || map[String(data.name || '').toLowerCase()];
        if (!claim) return data;
        var merged = Object.assign({}, data);
        merged.isClaimed = true;
        return merged;
    }

    function openClaimSheet(data) {
        var sheet = document.getElementById('psClaimSheet');
        if (!sheet || !data) return;
        var titleEl = document.getElementById('psClaimSheetTitle');
        if (titleEl) titleEl.textContent = 'Claim Petspot';
        var thumbEl = document.getElementById('psClaimThumb');
        var spotNameEl = document.getElementById('psClaimSpotName');
        var spotMetaEl = document.getElementById('psClaimSpotMeta');
        if (thumbEl) {
            thumbEl.src = data.logo || (data.images && data.images[0]) || 'images/petkingdom-1.jpg';
            thumbEl.alt = data.name || '';
        }
        if (spotNameEl) spotNameEl.textContent = data.name || 'Pet Spot';
        if (spotMetaEl) spotMetaEl.textContent = (data.type || 'Pet Spot') + ' · ' + (data.location || 'Indonesia');

        var session = getAuthSession();
        var isLoggedIn = Boolean(session && (session.access_token || (session.user && session.user.email)));
        var authGateEl = document.getElementById('psClaimAuthGate');
        var formEl = document.getElementById('psClaimForm');
        if (authGateEl) authGateEl.hidden = isLoggedIn;
        if (formEl) formEl.hidden = !isLoggedIn;

        if (isLoggedIn) {
            var profile = null;
            try { profile = JSON.parse(localStorage.getItem('ts-profile-data') || 'null'); } catch (e) { }
            var userName = (session.user && session.user.full_name) || (profile && profile.fullName) || 'Member TAMANSATWA';
            var userEmail = (session.user && session.user.email) || (profile && profile.email) || '';
            var userPhone = (session.user && session.user.phone) || (profile && profile.phone) || '';
            var userNameEl = document.getElementById('psClaimUserName');
            if (userNameEl) userNameEl.textContent = userName;
            document.getElementById('psClaimEmail').value = userEmail;
            document.getElementById('psClaimWa').value = userPhone;
            claimPhotoFile = null;
            var prevEl = document.getElementById('psClaimPhotoPreview');
            var phEl = document.getElementById('psClaimPhotoPlaceholder');
            if (prevEl) { prevEl.hidden = true; prevEl.src = ''; }
            if (phEl) phEl.hidden = false;
        }

        sheet.hidden = false;
        requestAnimationFrame(function () {
            sheet.classList.add('is-open');
            sheet.setAttribute('aria-hidden', 'false');
        });
    }

    function closeClaimSheet() {
        var sheet = document.getElementById('psClaimSheet');
        if (!sheet) return;
        sheet.classList.remove('is-open');
        sheet.setAttribute('aria-hidden', 'true');
        setTimeout(function () {
            if (!sheet.classList.contains('is-open')) sheet.hidden = true;
        }, 220);
    }

    function renderPetspotPage(rawData) {
    var data = applyClaimOverrides(rawData);
    currentSpotData = data;
    if (!data || !contentEl) {
        if (contentEl) {
            contentEl.innerHTML = '<div class="id-empty">Pet Spot tidak ditemukan. <a href="index.html">Kembali ke beranda</a></div>';
        }
        return;
    }

    document.title = data.name + ' | TAMANSATWA';
    if (window.TS_SEO) {
        var psDesc = (data.description || (data.name + ' — Direktori PetSpot TamanSatwa')).slice(0, 160);
        var psImg = new URL((data.images && data.images[0]) || 'images/favicon.png', window.location.href).href;
        window.TS_SEO.updatePageMeta({ title: document.title, description: psDesc, image: psImg });
        window.TS_SEO.setEntitySchema({
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: data.name,
            description: psDesc,
            image: psImg,
            telephone: data.phone || undefined,
            address: {
                '@type': 'PostalAddress',
                streetAddress: data.address || data.city || 'Indonesia',
                addressLocality: data.city || 'Indonesia',
                addressCountry: 'ID'
            },
            url: window.location.href
        });
    }

    function getFallbackCoords(item) {
        var text = ((item && (item.address || '')) + ' ' + (item && (item.location || '')) + ' ' + (item && (item.name || ''))).toLowerCase();
        if (text.indexOf('kemang') !== -1) return { lat: -6.2606, lng: 106.8132 };
        if (text.indexOf('jakarta selatan') !== -1) return { lat: -6.2615, lng: 106.8106 };
        if (text.indexOf('jakarta pusat') !== -1) return { lat: -6.1865, lng: 106.8341 };
        if (text.indexOf('jakarta barat') !== -1) return { lat: -6.1674, lng: 106.7637 };
        if (text.indexOf('jakarta timur') !== -1) return { lat: -6.2250, lng: 106.9004 };
        if (text.indexOf('jakarta utara') !== -1 || text.indexOf('tanjung priok') !== -1) return { lat: -6.1384, lng: 106.8639 };
        if (text.indexOf('tangerang selatan') !== -1 || text.indexOf('serpong') !== -1) return { lat: -6.2886, lng: 106.6660 };
        if (text.indexOf('tangerang') !== -1) return { lat: -6.1783, lng: 106.6319 };
        if (text.indexOf('bandung') !== -1) return { lat: -6.9175, lng: 107.6191 };
        if (text.indexOf('bekasi') !== -1) return { lat: -6.2383, lng: 106.9756 };
        if (text.indexOf('depok') !== -1) return { lat: -6.4025, lng: 106.7942 };
        if (text.indexOf('bogor') !== -1) return { lat: -6.5971, lng: 106.8060 };
        if (text.indexOf('surabaya') !== -1) return { lat: -7.2575, lng: 112.7521 };
        return { lat: -6.2088, lng: 106.8456 };
    }

    var mapEmbedUrl = getMapEmbedUrl(data);
    var resolvedCoords = (typeof data.lat === 'number' && typeof data.lng === 'number' && Number.isFinite(data.lat) && Number.isFinite(data.lng))
        ? { lat: data.lat, lng: data.lng }
        : getFallbackCoords(data);
    var mapLat = resolvedCoords.lat;
    var mapLng = resolvedCoords.lng;
    var useBrandCover = Boolean(window.TSPetspotBrand && window.TSPetspotBrand.needsBrandCover(data.images && data.images[0], data));
    var galleryImages = useBrandCover
        ? []
        : (data.images.length > 1
            ? data.images.slice(0, 3)
            : buildGallery(data.images[0], data.type));
    var slidesHtml = useBrandCover
        ? '<div class="swiper-slide">' + window.TSPetspotBrand.renderCoverHtml(data, { variant: 'hero' }) + '</div>'
        : galleryImages.map(function (src, index) {
            if (index === 0) {
                return '<div class="swiper-slide"><img class="id-gallery-image" src="' + escapeHtml(src) + '" alt="' + escapeHtml(data.name) + '"></div>';
            }
            return '<div class="swiper-slide"><img class="lazy id-gallery-image" data-src="' + escapeHtml(src) + '" alt="' + escapeHtml(data.name) + ' ' + (index + 1) + '"></div>';
        }).join('');
    var logoHtml = (useBrandCover || (window.TSPetspotBrand && window.TSPetspotBrand.needsBrandCover(data.logo, data)))
        ? window.TSPetspotBrand.renderAvatarHtml(data)
        : '<img class="ps-title-logo" src="' + escapeHtml(data.logo) + '" alt="' + escapeHtml(data.name) + '">';

    var specsHtml = data.specs.map(function (spec) {
        return '<div class="id-spec-item"><span class="id-spec-label">' + escapeHtml(spec.label) + '</span><span class="id-spec-value">' + escapeHtml(spec.value) + '</span></div>';
    }).join('');

    var servicesHtml = '<ul class="ps-services-list">' + data.services.map(function (service) {
        return '<li>' + escapeHtml(service) + '</li>';
    }).join('') + '</ul>';

    var openBadgeClass = data.isOpen ? 'is-open' : 'is-closed';
    var openBadgeText = data.isOpen ? 'Buka Sekarang' : 'Tutup';

    var spotVerifiedBadgeHtml = data.verified
        ? '<span class="id-seller-verified-lottie ps-title-verified" data-lottie="images/icon-verified.json" aria-label="Pet Spot terverifikasi" role="img"></span>'
        : '';

    contentEl.innerHTML =
        '<section class="id-gallery">' +
            '<span class="id-gallery-badge">' + escapeHtml(data.type) + '</span>' +
            '<button type="button" class="id-gallery-favorite" id="psFavoriteBtn" aria-label="Simpan ke favorit" aria-pressed="false">' +
                '<i class="ri-heart-3-line" id="psFavoriteIcon"></i>' +
            '</button>' +
            '<div class="swiper id-gallery-swiper"><div class="swiper-wrapper">' + slidesHtml + '</div>' +
            '<div class="swiper-pagination"></div></div>' +
        '</section>' +
        '<div class="id-main">' +
            '<div class="ps-title-head">' +
                '<div class="ps-title-logo-wrap">' +
                    logoHtml +
                    spotVerifiedBadgeHtml +
                '</div>' +
                '<h2 class="id-title">' + escapeHtml(data.name) + '</h2>' +
            '</div>' +
            '<div class="ps-rating-row">' +
                '<p class="ps-rating"><i class="ri-star-fill" aria-hidden="true"></i>' + escapeHtml(data.rating) + '</p>' +
                '<span class="ps-review-count">' + data.reviews + ' ulasan</span>' +
                '<span class="ps-open-badge ' + openBadgeClass + '">' + openBadgeText + '</span>' +
            '</div>' +
            '<div class="id-meta">' +
                '<span><i class="ri-map-pin-line"></i>' + escapeHtml(data.location) + '</span>' +
                '<span><i class="ri-time-line"></i>' + escapeHtml(data.hours) + '</span>' +
                '<span><i class="ri-heart-3-line"></i>' + data.likes + ' suka</span>' +
            '</div>' +
            '<div class="ps-claim-banner' + (data.isClaimed ? ' is-claimed' : '') + '">' +
                '<div class="ps-claim-banner__left">' +
                    '<span class="ps-claim-banner__icon"><i class="ri-' + (data.isClaimed ? 'checkbox-circle-line' : 'shield-user-line') + '" aria-hidden="true"></i></span>' +
                    '<div class="ps-claim-banner__text">' +
                        '<strong class="ps-claim-banner__title">' + (data.isClaimed ? 'Klaim Terkirim · Menunggu Verifikasi' : 'Pemilik Bisnis Ini?') + '</strong>' +
                        '<span class="ps-claim-banner__sub">' + (data.isClaimed ? 'Detail bisnis sudah diperbarui dan dikirim ke admin.' : 'Klaim profil untuk kelola jam buka, layanan &amp; badge verified.') + '</span>' +
                    '</div>' +
                '</div>' +
                '<button type="button" class="ps-claim-trigger-btn" id="psClaimBtn">' +
                    '<i class="ri-' + (data.isClaimed ? 'edit-line' : 'shield-check-line') + '" aria-hidden="true"></i>' +
                    '<span>' + (data.isClaimed ? 'Perbarui' : 'Claim Petspot') + '</span>' +
                '</button>' +
            '</div>' +
            '<section class="id-card">' +
                '<h3 class="id-card-title">Tentang Tempat</h3>' +
                String(data.description || '').split(/\n{2,}/).filter(Boolean).map(function (para) {
                    return '<p class="id-description">' + escapeHtml(para.trim()) + '</p>';
                }).join('') +
            '</section>' +
            '<section class="id-card">' +
                '<h3 class="id-card-title">Layanan Tersedia</h3>' +
                servicesHtml +
            '</section>' +
            '<section class="id-card">' +
                '<h3 class="id-card-title">Informasi Pet Spot</h3>' +
                '<div class="id-specs">' + specsHtml + '</div>' +
            '</section>' +
            '<section class="id-card">' +
                '<div class="id-card-title-row">' +
                    '<h3 class="id-card-title">Detail Lokasi</h3>' +
                    '<button type="button" class="ps-map-view-btn" id="psMapViewBtn">' +
                        '<span>Lihat Peta</span>' +
                        '<i class="ri-arrow-right-line" aria-hidden="true"></i>' +
                    '</button>' +
                '</div>' +
                '<p class="id-description ps-address">' +
                    '<i class="ri-map-pin-line" aria-hidden="true"></i>' +
                    '<span>' + escapeHtml(data.address) + '</span>' +
                '</p>' +
                '<div class="ps-map-inline">' +
                    (typeof window.L !== 'undefined'
                        ? '<div class="ps-map-canvas" id="psMapCanvas" aria-label="Peta ' + escapeHtml(data.name) + '"></div>'
                        : '<iframe class="ps-map-frame" width="100%" height="200" style="width:100%;height:100%;border:0;display:block;" title="Peta ' + escapeHtml(data.name) + '" src="' + escapeHtml(mapEmbedUrl) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>') +
                '</div>' +
            '</section>' +
        '</div>';

    document.getElementById('psChatBtn').href = 'chat-detail.html?id=' + encodeURIComponent(data.ownerId);
    var chatLabel = document.getElementById('psChatLabel');
    if (chatLabel) {
        chatLabel.textContent = 'Chat ' + data.name;
    }
    document.getElementById('psChatBtn').setAttribute('aria-label', 'Chat ' + data.name);
    actionsEl.hidden = false;

    var claimTriggerBtn = document.getElementById('psClaimBtn');
    if (claimTriggerBtn) {
        claimTriggerBtn.addEventListener('click', function () {
            openClaimSheet(currentSpotData);
        });
    }

    var mapViewBtn = document.getElementById('psMapViewBtn');
    var mapInline = document.querySelector('.ps-map-inline');
    var mapCanvas = document.getElementById('psMapCanvas');
    if (mapCanvas && typeof window.L !== 'undefined') {
        try {
            var detailMap = window.L.map(mapCanvas, {
                center: [mapLat, mapLng],
                zoom: 16,
                zoomControl: true,
                attributionControl: false,
                scrollWheelZoom: false
            });
            window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19
            }).addTo(detailMap);
            var detailPin = window.L.divIcon({
                className: 'ps-detail-pin-wrap',
                html: '<div class="ps-detail-pin"><i class="ri-map-pin-2-fill"></i></div>',
                iconSize: [34, 34],
                iconAnchor: [17, 32]
            });
            window.L.marker([mapLat, mapLng], { icon: detailPin }).addTo(detailMap);
            var refreshMapSize = function () {
                try { detailMap.invalidateSize(false); } catch (e) {}
            };
            setTimeout(refreshMapSize, 80);
            setTimeout(refreshMapSize, 300);
            if (typeof ResizeObserver !== 'undefined' && mapInline) {
                var mapRo = new ResizeObserver(refreshMapSize);
                mapRo.observe(mapInline);
            }
        } catch (err) {
            mapCanvas.outerHTML = '<iframe class="ps-map-frame" width="100%" height="200" style="width:100%;height:100%;border:0;display:block;" title="Peta ' + escapeHtml(data.name) + '" src="' + escapeHtml(mapEmbedUrl) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>';
        }
    }
    if (mapViewBtn) {
        mapViewBtn.addEventListener('click', function () {
            var gmapsUrl = (typeof data.lat === 'number' && typeof data.lng === 'number' && Number.isFinite(data.lat) && Number.isFinite(data.lng))
                ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(data.lat + ',' + data.lng)
                : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(data.address || data.name || 'Jakarta');
            window.open(gmapsUrl, '_blank', 'noopener,noreferrer');
        });
    }

    if (window.TSLazyLoad) {
        window.TSLazyLoad.update();
    }

    var gallerySwiper = new Swiper('.id-gallery-swiper', {
        slidesPerView: 1,
        spaceBetween: 0,
        loop: galleryImages.length > 1,
        pagination: {
            el: '.id-gallery-swiper .swiper-pagination',
            clickable: true
        }
    });

    (function initVerifiedLottie() {
        if (typeof lottie === 'undefined') return;
        document.querySelectorAll('.id-seller-verified-lottie[data-lottie]').forEach(function (el) {
            if (el.dataset.lottieLoaded === 'true') return;
            el.dataset.lottieLoaded = 'true';
            lottie.loadAnimation({
                container: el,
                renderer: 'svg',
                loop: true,
                autoplay: true,
                path: el.dataset.lottie
            });
        });
    })();

    var lightboxEl = document.getElementById('psLightbox');
    var lightboxWrapper = document.getElementById('psLightboxWrapper');
    var lightboxCounter = document.getElementById('psLightboxCounter');
    var lightboxSwiper = null;

    function openLightbox(index) {
        lightboxWrapper.innerHTML = galleryImages.map(function (src, i) {
            return '<div class="swiper-slide"><img class="id-lightbox-image" src="' + escapeHtml(src) + '" alt="' + escapeHtml(data.name) + ' ' + (i + 1) + '"></div>';
        }).join('');

        lightboxEl.hidden = false;
        lightboxEl.setAttribute('aria-hidden', 'false');
        lockPageScroll();

        if (lightboxSwiper) {
            lightboxSwiper.destroy(true, true);
        }

        lightboxSwiper = new Swiper('#psLightboxSwiper', {
            initialSlide: index,
            slidesPerView: 1,
            spaceBetween: 0,
            navigation: {
                nextEl: '#psLightboxNext',
                prevEl: '#psLightboxPrev'
            },
            on: {
                slideChange: function (swiper) {
                    lightboxCounter.textContent = (swiper.realIndex + 1) + ' / ' + galleryImages.length;
                }
            }
        });

        lightboxCounter.textContent = (index + 1) + ' / ' + galleryImages.length;
    }

    function closeLightbox() {
        lightboxEl.hidden = true;
        lightboxEl.setAttribute('aria-hidden', 'true');
        unlockPageScroll();
    }

    contentEl.querySelectorAll('.id-gallery-image').forEach(function (imageEl) {
        imageEl.addEventListener('click', function () {
            openLightbox(gallerySwiper.realIndex);
        });
    });

    document.getElementById('psLightboxClose').addEventListener('click', closeLightbox);
    lightboxEl.addEventListener('click', function (event) {
        if (event.target === lightboxEl) closeLightbox();
    });

    document.addEventListener('keydown', function (event) {
        if (!lightboxEl.hidden && event.key === 'Escape') closeLightbox();
    });

    var favoriteBtn = document.getElementById('psFavoriteBtn');
    var favoriteIcon = document.getElementById('psFavoriteIcon');
    var favoriteMenuItem = document.getElementById('psMenuFavorite');
    var favoriteMenuIcon = document.getElementById('psMenuFavoriteIcon');
    var favoriteMenuLabel = document.getElementById('psMenuFavoriteLabel');
    var favKey = 'ps-fav-' + spotId;
    var isFav = (window.TS_API && typeof window.TS_API.getFavorites === 'function')
        ? window.TS_API.getFavorites().some(function (x) { return x && x.id === spotId && x.kind === 'petspot'; })
        : (localStorage.getItem(favKey) === '1');

    function updateFavoriteUi() {
        if (favoriteIcon) favoriteIcon.className = isFav ? 'ri-heart-3-fill' : 'ri-heart-3-line';
        if (favoriteBtn) favoriteBtn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
        if (favoriteMenuIcon) favoriteMenuIcon.className = isFav ? 'ri-heart-3-fill' : 'ri-heart-3-line';
        if (favoriteMenuLabel) favoriteMenuLabel.textContent = isFav ? 'Batalkan Favorit' : 'Favoritkan';
        if (favoriteMenuItem) favoriteMenuItem.classList.toggle('is-fav-active', isFav);
    }

    function toggleFavorite() {
        isFav = !isFav;
        if (isFav) localStorage.setItem(favKey, '1');
        else localStorage.removeItem(favKey);
        if (window.TS_API && typeof window.TS_API.toggleFavoriteItem === 'function') {
            var titleEl = document.querySelector('.ps-title, h1');
            var imgEl = document.querySelector('.ps-hero img, .swiper-slide img');
            window.TS_API.toggleFavoriteItem({
                id: spotId,
                kind: 'petspot',
                title: titleEl ? titleEl.textContent.trim() : 'Pet Spot TAMANSATWA',
                image: imgEl ? (imgEl.getAttribute('src') || imgEl.getAttribute('data-src') || 'images/petkingdom-1.jpg') : 'images/petkingdom-1.jpg',
                price: null,
                views: 0
            }, isFav);
        }
        updateFavoriteUi();
    }

    updateFavoriteUi();
    if (favoriteBtn) favoriteBtn.addEventListener('click', toggleFavorite);

    var moreBtn = document.getElementById('psMoreBtn');
    var headerMenu = document.getElementById('psHeaderMenu');

    function closeHeaderMenu() {
        if (!headerMenu) return;
        headerMenu.classList.remove('is-open');
        headerMenu.setAttribute('aria-hidden', 'true');
        if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
    }

    function openHeaderMenu() {
        if (!headerMenu) return;
        headerMenu.classList.add('is-open');
        headerMenu.setAttribute('aria-hidden', 'false');
        if (moreBtn) moreBtn.setAttribute('aria-expanded', 'true');
    }

    if (moreBtn) {
        moreBtn.addEventListener('click', function (event) {
            event.stopPropagation();
            if (headerMenu.classList.contains('is-open')) closeHeaderMenu();
            else openHeaderMenu();
        });
    }

    document.addEventListener('click', function (event) {
        if (!event.target.closest('.id-header-menu-wrap')) closeHeaderMenu();
    });

    var shareSheet = document.getElementById('psShareSheet');
    var shareToast = document.getElementById('psShareToast');
    var shareToastTimer = null;

    function showShareToast(message) {
        if (!shareToast) return;
        shareToast.textContent = message;
        shareToast.classList.add('is-visible');
        if (shareToastTimer) clearTimeout(shareToastTimer);
        shareToastTimer = setTimeout(function () {
            shareToast.classList.remove('is-visible');
        }, 2200);
    }

    function populateShareSheet() {
        document.getElementById('psShareThumb').src = galleryImages[0];
        document.getElementById('psShareThumb').alt = data.name;
        document.getElementById('psShareName').textContent = data.name;
        document.getElementById('psShareRating').textContent = data.rating + ' / 5';
        document.getElementById('psShareLocation').textContent = data.location;
        document.getElementById('psShareHours').textContent = data.hours;
        document.getElementById('psShareLikes').textContent = data.likes + ' suka';
    }

    function openShareSheet() {
        if (!shareSheet) return;
        populateShareSheet();
        shareSheet.classList.add('is-open');
        shareSheet.setAttribute('aria-hidden', 'false');
        lockPageScroll();
        closeHeaderMenu();
    }

    function closeShareSheet() {
        if (!shareSheet) return;
        shareSheet.classList.remove('is-open');
        shareSheet.setAttribute('aria-hidden', 'true');
        unlockPageScroll();
    }

    function getShareUrl() {
        return window.location.href;
    }

    function getShareText() {
        return data.name + ' — ' + data.type + ' · ' + data.location + ' · Rating ' + data.rating;
    }

    function handleShare(target) {
        var url = getShareUrl();
        var text = getShareText();

        if (target === 'copy') {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(function () {
                    showShareToast('Link berhasil disalin');
                }).catch(function () {
                    showShareToast('Gagal menyalin link');
                });
            } else {
                showShareToast('Salin link: ' + url);
            }
            return;
        }

        var shareUrl = '';
        if (target === 'whatsapp') {
            shareUrl = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + url);
        } else if (target === 'telegram') {
            shareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
        } else if (target === 'more' && navigator.share) {
            navigator.share({ title: data.name, text: text, url: url }).catch(function () {});
            return;
        }

        if (shareUrl) window.open(shareUrl, '_blank', 'noopener,noreferrer');
        closeShareSheet();
    }

    if (headerMenu) {
        headerMenu.querySelectorAll('[data-menu-action]').forEach(function (item) {
            item.addEventListener('click', function () {
                var action = item.getAttribute('data-menu-action');
                if (action === 'share') openShareSheet();
                else if (action === 'favorite') toggleFavorite();
                else if (action === 'report') {
                    if (window.TS_API && typeof window.TS_API.openReportModal === 'function') {
                        window.TS_API.openReportModal({
                            targetType: 'Pet Spot',
                            targetRef: spotId || 'petspot',
                            targetTitle: (currentSpotData && currentSpotData.name) || ''
                        });
                    } else if (window.TSToast) TSToast.warning('Laporan diterima. Tim kami akan meninjau Pet Spot ini.');
                    else showShareToast('Laporan diterima');
                }
                closeHeaderMenu();
            });
        });
    }

    document.querySelectorAll('[data-share-sheet-close]').forEach(function (el) {
        el.addEventListener('click', closeShareSheet);
    });

    document.querySelectorAll('[data-share-target]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            handleShare(btn.getAttribute('data-share-target'));
        });
    });

    document.querySelectorAll('[data-claim-sheet-close]').forEach(function (el) {
        el.addEventListener('click', closeClaimSheet);
    });

    var claimPhotoInput = document.getElementById('psClaimPhotoInput');
    if (claimPhotoInput) {
        claimPhotoInput.addEventListener('change', function () {
            var file = claimPhotoInput.files && claimPhotoInput.files[0];
            if (!file) return;
            claimPhotoFile = file;
            var reader = new FileReader();
            reader.onload = function (ev) {
                var prevEl = document.getElementById('psClaimPhotoPreview');
                var phEl = document.getElementById('psClaimPhotoPlaceholder');
                if (prevEl) {
                    prevEl.src = ev.target.result;
                    prevEl.hidden = false;
                }
                if (phEl) phEl.hidden = true;
            };
            reader.readAsDataURL(file);
        });
    }

    var claimForm = document.getElementById('psClaimForm');
    if (claimForm) {
        claimForm.addEventListener('submit', function (event) {
            event.preventDefault();
            if (!currentSpotData) return;
            var session = getAuthSession();
            if (!session || (!session.access_token && !(session.user && session.user.email))) {
                openClaimSheet(currentSpotData);
                return;
            }
            var email = document.getElementById('psClaimEmail').value.trim();
            var whatsapp = document.getElementById('psClaimWa').value.trim();
            if (!claimPhotoFile) {
                if (window.TSToast) TSToast.warning('Silakan unggah foto Petspot terlebih dahulu.');
                else showShareToast('Foto Petspot wajib diunggah');
                return;
            }
            var ownerName = (session.user && session.user.full_name) || 'Member TAMANSATWA';
            var submitBtn = document.getElementById('psClaimSubmitBtn');
            if (submitBtn) submitBtn.disabled = true;

            var fd = new FormData();
            fd.append('file', claimPhotoFile);
            var claimToken = (session && session.access_token) || (window.TS_API && typeof window.TS_API.getAccessToken === 'function' ? window.TS_API.getAccessToken() : '');
            var claimUploadHeaders = claimToken ? { Authorization: 'Bearer ' + claimToken } : {};

            fetch('/v1/uploads', { method: 'POST', headers: claimUploadHeaders, body: fd })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (up) {
                    var uploadedUrl = (up && up.url) ? up.url : ((currentSpotData.images && currentSpotData.images[0]) || 'images/petkingdom-1.jpg');
                    var spotTypeMap = {
                        'Pet Shop': 'pet_shop',
                        'Klinik Hewan': 'klinik_hewan',
                        'Rumah Sakit Hewan': 'klinik_hewan',
                        'Grooming': 'grooming',
                        'Pet Care': 'grooming',
                        'Pet Hotel': 'pet_hotel',
                        'Pet Hotel & Grooming': 'pet_hotel',
                        'Shelter Adopsi': 'shelter_adopsi'
                    };
                    var regHeaders = { 'Content-Type': 'application/json' };
                    if (claimToken) regHeaders.Authorization = 'Bearer ' + claimToken;
                    return fetch('/v1/petspots/register', {
                        method: 'POST',
                        headers: regHeaders,
                        body: JSON.stringify({
                            spot_type: spotTypeMap[currentSpotData.type] || 'pet_shop',
                            name: currentSpotData.name + ' (Klaim Pemilik)',
                            owner_name: ownerName,
                            whatsapp: whatsapp.length >= 8 ? whatsapp : '081200000000',
                            email: email || null,
                            city: currentSpotData.location || 'Jakarta',
                            address: currentSpotData.address || currentSpotData.location || 'Indonesia',
                            open_time: '08:00',
                            close_time: '21:00',
                            animal_types: ['kucing', 'anjing'],
                            description: 'Pengajuan klaim kepemilikan Pet Spot oleh ' + ownerName + ' (' + email + ').',
                            image_url: uploadedUrl
                        })
                    });
                })
                .catch(function () { return null; })
                .finally(function () {
                    if (submitBtn) submitBtn.disabled = false;
                    saveClaimedSpot(spotId, { email: email, whatsapp: whatsapp, ownerName: ownerName });
                    closeClaimSheet();
                    renderPetspotPage(currentSpotData);
                    if (window.TSToast) {
                        TSToast.success('Klaim Pet Spot berhasil dikirim ke admin CMS.');
                    } else {
                        showShareToast('Klaim Pet Spot berhasil dikirim');
                    }
                });
        });
    }
    }

    var staticSpot = petSpots[spotId];
    if (staticSpot) {
        renderPetspotPage(staticSpot);
    } else if (window.TS_API && typeof window.TS_API.getPetspots === 'function') {
        window.TS_API.getPetspots()
            .then(function (res) {
                var items = Array.isArray(res && res.items) ? res.items : [];
                var found = items.find(function (s) {
                    return s && (String(s.id).toLowerCase() === spotId || String(s.slug || '').toLowerCase() === spotId);
                });
                if (found) {
                    renderPetspotPage(mapApiPetspotToDetail(found));
                } else {
                    renderPetspotPage(null);
                }
            })
            .catch(function () {
                renderPetspotPage(null);
            });
    } else {
        renderPetspotPage(null);
    }
})();
