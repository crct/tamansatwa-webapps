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

    function buildGallery(primary, extras) {
        var gallery = [primary];
        (extras || []).forEach(function (src) {
            if (gallery.length >= 3) return;
            if (gallery.indexOf(src) === -1) gallery.push(src);
        });
        while (gallery.length < 3) gallery.push(primary);
        return gallery.slice(0, 3);
    }

    var events = {
        'cat-expo-jakarta': {
            organizerId: 'cat-expo-jakarta',
            name: 'Jakarta Cat Expo 2026',
            type: 'Pameran',
            location: 'Jakarta',
            address: 'JIExpo Kemayoran, Jl. Benyamin Sueb, Jakarta Pusat 10620',
            date: '12–14 Jul 2026',
            ticket: 'Rp 50.000',
            likes: 428,
            views: 3120,
            status: 'open',
            statusLabel: 'Pendaftaran Buka',
            whatsapp: '6281234567890',
            mapsUrl: 'https://maps.google.com/?q=JIExpo+Kemayoran+Jakarta',
            logo: 'images/event-banner-1.jpg',
            images: ['images/event-banner-1.jpg', 'images/event-banner-2.jpg', 'images/event-banner-3.jpg'],
            organizer: 'Indonesia Cat Lovers Association',
            organizerAvatar: 'images/event-banner-1.jpg',
            verified: true,
            description: 'Jakarta Cat Expo 2026 menghadirkan pameran kucing terbesar di Indonesia dengan ratusan peserta dari berbagai breed. Nikmati kompetisi grooming, best in show, bazaar perlengkapan kucing, dan sesi edukasi perawatan kucing.\n\nTersedia area adopsi kucing rescue, meet & greet dengan breeder terverifikasi, serta diskon produk dari mitra pet shop. Cocok untuk pecinta kucing pemula maupun berpengalaman.',
            schedule: [
                { time: 'Sabtu, 12 Jul · 09.00–18.00', label: 'Pembukaan & kompetisi breed' },
                { time: 'Minggu, 13 Jul · 09.00–18.00', label: 'Best in show & bazaar' },
                { time: 'Senin, 14 Jul · 09.00–16.00', label: 'Adopsi kucing & penutupan' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Pameran' },
                { label: 'Tanggal', value: '12–14 Jul 2026' },
                { label: 'Jam', value: '09.00 – 18.00 WIB' },
                { label: 'Tiket Masuk', value: 'Rp 50.000' },
                { label: 'Parkir', value: 'Tersedia (berbayar)' },
                { label: 'Kontak', value: '0812-3456-7890' }
            ],
            highlights: ['Kompetisi Breed', 'Best in Show', 'Bazaar Perlengkapan', 'Adopsi Kucing', 'Edukasi Perawatan', 'Meet Breeder']
        },
        'dog-show-bandung': {
            organizerId: 'dog-show-bandung',
            name: 'Bandung Dog Show Championship',
            type: 'Kompetisi',
            location: 'Bandung',
            address: 'Gedung Sabuga ITB, Jl. Tamansari No.73, Bandung 40132',
            date: '20 Jul 2026',
            ticket: 'Rp 75.000',
            likes: 312,
            views: 2180,
            status: 'open',
            statusLabel: 'Pendaftaran Buka',
            whatsapp: '6282234567891',
            mapsUrl: 'https://maps.google.com/?q=Gedung+Sabuga+ITB+Bandung',
            logo: 'images/event-banner-2.jpg',
            images: ['images/event-banner-2.jpg', 'images/event-banner-1.jpg'],
            organizer: 'Bandung Canine Club',
            organizerAvatar: 'images/event-banner-2.jpg',
            verified: true,
            description: 'Bandung Dog Show Championship adalah kompetisi anjing nasional dengan kategori breed, agility, dan obedience. Peserta dari seluruh Indonesia akan bersaing memperebutkan gelar Best in Show.\n\nPengunjung dapat menyaksikan pertunjukan langsung, mengikuti workshop latihan dasar anjing, dan berbelanja di area bazaar pet supplies.',
            schedule: [
                { time: 'Minggu, 20 Jul · 08.00–12.00', label: 'Registrasi peserta' },
                { time: 'Minggu, 20 Jul · 13.00–17.00', label: 'Kompetisi breed & agility' },
                { time: 'Minggu, 20 Jul · 17.30', label: 'Pengumuman Best in Show' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Kompetisi' },
                { label: 'Tanggal', value: '20 Jul 2026' },
                { label: 'Jam', value: '08.00 – 18.00 WIB' },
                { label: 'Tiket Masuk', value: 'Rp 75.000' },
                { label: 'Biaya Kompetisi', value: 'Rp 150.000 / peserta' },
                { label: 'Kontak', value: '0822-3456-7891' }
            ],
            highlights: ['Kompetisi Breed', 'Agility Course', 'Obedience Trial', 'Workshop Latihan', 'Bazaar Pet Supplies', 'Best in Show']
        },
        'aquascape-workshop': {
            organizerId: 'aquascape-workshop',
            name: 'Workshop Aquascape untuk Pemula',
            type: 'Workshop',
            location: 'Surabaya',
            address: 'Aquatic Studio Surabaya, Jl. Raya Darmo No.88, Surabaya 60264',
            date: '26 Jul 2026',
            ticket: 'Rp 150.000',
            likes: 189,
            views: 980,
            status: 'open',
            statusLabel: 'Kuota Terbatas',
            whatsapp: '6283345678902',
            mapsUrl: 'https://maps.google.com/?q=Aquatic+Studio+Surabaya',
            logo: 'images/event-banner-3.jpg',
            images: ['images/event-banner-3.jpg'],
            organizer: 'Aquatic Studio Surabaya',
            organizerAvatar: 'images/event-banner-3.jpg',
            verified: true,
            description: 'Workshop intensif aquascape untuk pemula yang ingin mempelajari dasar-dasar merancang aquarium landscape. Peserta akan diajarkan pemilihan tanaman air, hardscape, lighting, dan perawatan rutin.\n\nTermasuk materi praktik langsung, starter kit mini, dan sertifikat keikutsertaan. Kuota terbatas 20 peserta per sesi.',
            schedule: [
                { time: 'Sabtu, 26 Jul · 09.00–10.30', label: 'Teori dasar aquascape' },
                { time: 'Sabtu, 26 Jul · 10.45–12.30', label: 'Praktik hardscape & planting' },
                { time: 'Sabtu, 26 Jul · 13.30–15.00', label: 'Perawatan & Q&A' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Workshop' },
                { label: 'Tanggal', value: '26 Jul 2026' },
                { label: 'Jam', value: '09.00 – 15.00 WIB' },
                { label: 'Biaya', value: 'Rp 150.000 (termasuk kit)' },
                { label: 'Kuota', value: '20 peserta' },
                { label: 'Kontak', value: '0833-4567-8902' }
            ],
            highlights: ['Teori Aquascape', 'Praktik Langsung', 'Starter Kit Mini', 'Sertifikat', 'Konsultasi 1-on-1', 'Diskon Produk']
        },
        'adopsi-massal-bekasi': {
            organizerId: 'adopsi-massal-bekasi',
            name: 'Adopsi Massal Kucing & Anjing Bekasi',
            type: 'Adopsi Massal',
            location: 'Bekasi',
            address: 'Summarecon Mall Bekasi, Jl. Bulevar Ahmad Yani, Bekasi 17142',
            date: '2 Agu 2026',
            ticket: 'Gratis',
            likes: 567,
            views: 4200,
            status: 'open',
            statusLabel: 'Gratis Masuk',
            whatsapp: '6284456789013',
            mapsUrl: 'https://maps.google.com/?q=Summarecon+Mall+Bekasi',
            logo: 'images/event-banner-4.jpg',
            images: ['images/event-banner-4.jpg', 'images/event-banner-5.jpg'],
            organizer: 'Bekasi Animal Rescue Network',
            organizerAvatar: 'images/event-banner-4.jpg',
            verified: true,
            description: 'Event adopsi massal gratis yang menghubungkan puluhan kucing dan anjing rescue dengan calon adopter bertanggung jawab. Setiap hewan sudah disterilkan, divaksin, dan dalam kondisi sehat.\n\nProses adopsi meliputi wawancara singkat, edukasi perawatan, dan verifikasi dokumen. Gratis masuk untuk seluruh pengunjung.',
            schedule: [
                { time: 'Sabtu, 2 Agu · 10.00–12.00', label: 'Sesi adopsi kucing' },
                { time: 'Sabtu, 2 Agu · 13.00–15.00', label: 'Sesi adopsi anjing' },
                { time: 'Sabtu, 2 Agu · 15.00–17.00', label: 'Edukasi perawatan hewan' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Adopsi Massal' },
                { label: 'Tanggal', value: '2 Agu 2026' },
                { label: 'Jam', value: '10.00 – 17.00 WIB' },
                { label: 'Tiket Masuk', value: 'Gratis' },
                { label: 'Hewan Tersedia', value: 'Kucing & Anjing' },
                { label: 'Kontak', value: '0844-5678-9013' }
            ],
            highlights: ['Adopsi Gratis', 'Hewan Sehat & Vaksin', 'Edukasi Adopter', 'Konsultasi Vet', 'Donasi Perlengkapan', 'Volunteer Corner']
        },
        'reptile-meetup': {
            organizerId: 'reptile-meetup',
            name: 'Reptile Lovers Meetup Indonesia',
            type: 'Meetup',
            location: 'Depok',
            address: 'Taman Kota Depok, Jl. Margonda Raya, Depok 16424',
            date: '9 Agu 2026',
            ticket: 'Rp 35.000',
            likes: 143,
            views: 760,
            status: 'soon',
            statusLabel: 'Segera Dibuka',
            whatsapp: '6285567890124',
            mapsUrl: 'https://maps.google.com/?q=Taman+Kota+Depok',
            logo: 'images/event-banner-5.jpg',
            images: ['images/event-banner-5.jpg'],
            organizer: 'Reptile Lovers ID',
            organizerAvatar: 'images/event-banner-5.jpg',
            verified: false,
            description: 'Meetup komunitas pecinta reptil untuk berbagi pengalaman perawatan, breeding tips, dan showcase koleksi. Cocok untuk pemula yang ingin belajar merawat reptil dengan benar.\n\nTersedia sesi edukasi keamanan handling, bazaar feeder & terrarium, dan area foto bersama hewan.',
            schedule: [
                { time: 'Sabtu, 9 Agu · 09.00–11.00', label: 'Registrasi & ice breaking' },
                { time: 'Sabtu, 9 Agu · 11.00–14.00', label: 'Showcase & edukasi' },
                { time: 'Sabtu, 9 Agu · 14.00–16.00', label: 'Bazaar & networking' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Meetup' },
                { label: 'Tanggal', value: '9 Agu 2026' },
                { label: 'Jam', value: '09.00 – 16.00 WIB' },
                { label: 'Tiket Masuk', value: 'Rp 35.000' },
                { label: 'Hewan', value: 'Reptil (showcase)' },
                { label: 'Kontak', value: '0855-6789-0124' }
            ],
            highlights: ['Showcase Reptil', 'Edukasi Handling', 'Bazaar Feeder', 'Networking Komunitas', 'Foto Bersama', 'Tips Breeding']
        },
        'pet-festival-jogja': {
            organizerId: 'pet-festival-jogja',
            name: 'Jogja Pet Festival & Bazaar',
            type: 'Festival',
            location: 'Yogyakarta',
            address: 'Jogja Expo Center, Jl. Janti, Yogyakarta 55281',
            date: '16–17 Agu 2026',
            ticket: 'Rp 40.000',
            likes: 276,
            views: 1890,
            status: 'soon',
            statusLabel: 'Segera Dibuka',
            whatsapp: '6286678901235',
            mapsUrl: 'https://maps.google.com/?q=Jogja+Expo+Center',
            logo: 'images/event-banner-2.jpg',
            images: ['images/event-banner-2.jpg', 'images/event-banner-4.jpg'],
            organizer: 'Jogja Pet Community',
            organizerAvatar: 'images/event-banner-2.jpg',
            verified: true,
            description: 'Festival hewan peliharaan terbesar di Yogyakarta dengan bazaar, kontes, live demo grooming, dan area bermain hewan. Menghadirkan puluhan tenant pet shop, UMKM perlengkapan hewan, dan food truck.\n\nCocok untuk keluarga yang ingin quality time bersama hewan peliharaan di akhir pekan.',
            schedule: [
                { time: 'Sabtu, 16 Agu · 09.00–20.00', label: 'Bazaar & kontes grooming' },
                { time: 'Minggu, 17 Agu · 09.00–20.00', label: 'Festival & live demo' },
                { time: 'Minggu, 17 Agu · 18.00', label: 'Penutupan & door prize' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Festival' },
                { label: 'Tanggal', value: '16–17 Agu 2026' },
                { label: 'Jam', value: '09.00 – 20.00 WIB' },
                { label: 'Tiket Masuk', value: 'Rp 40.000' },
                { label: 'Parkir', value: 'Gratis (terbatas)' },
                { label: 'Kontak', value: '0866-7890-1235' }
            ],
            highlights: ['Bazaar Pet', 'Kontes Grooming', 'Live Demo', 'Area Bermain Hewan', 'Food Truck', 'Door Prize']
        },
        'bird-singing-contest': {
            organizerId: 'bird-singing-contest',
            name: 'Kontes Kicau Burung Nasional',
            type: 'Kompetisi',
            location: 'Semarang',
            address: 'PRJ Semarang, Jl. S. Parman, Semarang 50241',
            date: '23 Agu 2026',
            ticket: 'Rp 60.000',
            likes: 198,
            views: 1120,
            status: 'soon',
            statusLabel: 'Segera Dibuka',
            whatsapp: '6287789012346',
            mapsUrl: 'https://maps.google.com/?q=PRJ+Semarang',
            logo: 'images/event-banner-3.jpg',
            images: ['images/event-banner-3.jpg'],
            organizer: 'Persatuan Kicau Indonesia',
            organizerAvatar: 'images/event-banner-3.jpg',
            verified: true,
            description: 'Kontes kicau burung tingkat nasional dengan kategori lovebird, kenari, dan murai batu. Juri bersertifikat dan hadiah total puluhan juta rupiah.\n\nArea khusus penonton, bazaar sangkar & pakan, serta sesi sharing tips perawatan burung kicau.',
            schedule: [
                { time: 'Sabtu, 23 Agu · 07.00–12.00', label: 'Babak penyisihan' },
                { time: 'Sabtu, 23 Agu · 13.00–17.00', label: 'Semi final' },
                { time: 'Sabtu, 23 Agu · 17.30', label: 'Final & pengumuman pemenang' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Kompetisi' },
                { label: 'Tanggal', value: '23 Agu 2026' },
                { label: 'Jam', value: '07.00 – 18.00 WIB' },
                { label: 'Tiket Masuk', value: 'Rp 60.000' },
                { label: 'Biaya Kompetisi', value: 'Rp 100.000 / burung' },
                { label: 'Kontak', value: '0877-8901-2346' }
            ],
            highlights: ['Kontes Lovebird', 'Kontes Kenari', 'Kontes Murai', 'Bazaar Sangkar', 'Tips Perawatan', 'Hadiah Jutaan']
        },
        'koi-festival': {
            organizerId: 'koi-festival',
            name: 'Indonesia Koi Festival 2026',
            type: 'Pameran',
            location: 'Bogor',
            address: 'Botani Square, Jl. Raya Pajajaran, Bogor 16127',
            date: '30 Agu–1 Sep 2026',
            ticket: 'Rp 45.000',
            likes: 221,
            views: 1540,
            status: 'soon',
            statusLabel: 'Segera Dibuka',
            whatsapp: '6288890123457',
            mapsUrl: 'https://maps.google.com/?q=Botani+Square+Bogor',
            logo: 'images/event-banner-1.jpg',
            images: ['images/event-banner-1.jpg', 'images/event-banner-3.jpg'],
            organizer: 'Indonesia Koi Association',
            organizerAvatar: 'images/event-banner-1.jpg',
            verified: true,
            description: 'Festival koi terbesar se-Indonesia menampilkan koleksi koi premium dari breeder lokal dan internasional. Kompetisi koi dengan standar juri Jepang, seminar aquaculture, dan lelang koi.\n\nCocok untuk hobbyist ikan hias dan kolektor koi berpengalaman.',
            schedule: [
                { time: 'Sabtu, 30 Agu · 09.00–18.00', label: 'Pameran & kompetisi hari 1' },
                { time: 'Minggu, 31 Agu · 09.00–18.00', label: 'Kompetisi & seminar' },
                { time: 'Senin, 1 Sep · 09.00–15.00', label: 'Lelang koi & penutupan' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Pameran' },
                { label: 'Tanggal', value: '30 Agu – 1 Sep 2026' },
                { label: 'Jam', value: '09.00 – 18.00 WIB' },
                { label: 'Tiket Masuk', value: 'Rp 45.000' },
                { label: 'Kompetisi', value: 'Rp 200.000 / ekor' },
                { label: 'Kontak', value: '0888-9012-3457' }
            ],
            highlights: ['Pameran Koi Premium', 'Kompetisi Koi', 'Seminar Aquaculture', 'Lelang Koi', 'Meet Breeder', 'Bazaar Akuarium']
        },
        'hamster-gathering': {
            organizerId: 'hamster-gathering',
            name: 'Hamster & Small Pet Gathering',
            type: 'Meetup',
            location: 'Tangerang',
            address: 'Living World Alam Sutera, Jl. Alam Sutera Boulevard, Tangerang 15325',
            date: '6 Sep 2026',
            ticket: 'Rp 25.000',
            likes: 97,
            views: 540,
            status: 'ended',
            statusLabel: 'Telah Berakhir',
            whatsapp: '6289901234568',
            mapsUrl: 'https://maps.google.com/?q=Living+World+Alam+Sutera',
            logo: 'images/event-banner-4.jpg',
            images: ['images/event-banner-4.jpg'],
            organizer: 'Small Pet Community ID',
            organizerAvatar: 'images/event-banner-4.jpg',
            verified: false,
            description: 'Gathering komunitas hamster, kelinci mini, dan hewan kecil lainnya. Berbagi tips kandang, nutrisi, dan breeding yang bertanggung jawab.\n\nEvent ini telah berakhir. Ikuti event serupa di halaman Event TAMANSATWA.',
            schedule: [
                { time: 'Sabtu, 6 Sep · 10.00–12.00', label: 'Meet & greet komunitas' },
                { time: 'Sabtu, 6 Sep · 13.00–15.00', label: 'Showcase & kontes gemas' },
                { time: 'Sabtu, 6 Sep · 15.00–17.00', label: 'Bazaar & penutupan' }
            ],
            specs: [
                { label: 'Jenis Event', value: 'Meetup' },
                { label: 'Tanggal', value: '6 Sep 2026' },
                { label: 'Jam', value: '10.00 – 17.00 WIB' },
                { label: 'Tiket Masuk', value: 'Rp 25.000' },
                { label: 'Hewan', value: 'Hamster, kelinci mini' },
                { label: 'Kontak', value: '0899-0123-4568' }
            ],
            highlights: ['Showcase Hamster', 'Kontes Gemas', 'Tips Kandang', 'Bazaar Aksesoris', 'Komunitas Sharing', 'Foto Booth']
        }
    };

    var params = new URLSearchParams(window.location.search);
    var pathSlug = (window.location.pathname.match(/^\/event\/([^/?#]+)/i) || [])[1];
    var eventId = (params.get('id') || (pathSlug ? decodeURIComponent(pathSlug) : '') || 'cat-expo-jakarta').toLowerCase();
    var data = events[eventId];
    var contentEl = document.getElementById('evContent');
    var actionsEl = document.getElementById('evActions');

    if (!data || !contentEl) {
        if (contentEl) {
            contentEl.innerHTML = '<div class="id-empty">Event tidak ditemukan. <a href="event.html">Kembali ke daftar event</a></div>';
        }
        return;
    }

    document.title = data.name + ' | TAMANSATWA';

    function getMapEmbedUrl(query) {
        return 'https://maps.google.com/maps?q=' + encodeURIComponent(query) + '&hl=id&z=16&output=embed';
    }

    function getStatusBadgeClass(status) {
        if (status === 'open') return 'is-open';
        if (status === 'soon') return 'ev-status-upcoming';
        return 'ev-status-ended';
    }

    function getEventCoords(item) {
        if (item && typeof item.lat === 'number' && typeof item.lng === 'number' && Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
            return { lat: item.lat, lng: item.lng };
        }
        var text = ((item && (item.address || '')) + ' ' + (item && (item.location || '')) + ' ' + (item && (item.name || ''))).toLowerCase();
        if (text.indexOf('sabuga') !== -1 || text.indexOf('tamansari') !== -1) return { lat: -6.8858, lng: 107.6085 };
        if (text.indexOf('ice bsd') !== -1 || text.indexOf('bsd') !== -1) return { lat: -6.3006, lng: 106.6365 };
        if (text.indexOf('senayan') !== -1 || text.indexOf('gbk') !== -1) return { lat: -6.2186, lng: 106.8026 };
        if (text.indexOf('kemang') !== -1) return { lat: -6.2606, lng: 106.8132 };
        if (text.indexOf('bandung') !== -1) return { lat: -6.9175, lng: 107.6191 };
        if (text.indexOf('tangerang') !== -1) return { lat: -6.2886, lng: 106.6660 };
        if (text.indexOf('bekasi') !== -1) return { lat: -6.2383, lng: 106.9756 };
        if (text.indexOf('depok') !== -1) return { lat: -6.4025, lng: 106.7942 };
        if (text.indexOf('bogor') !== -1) return { lat: -6.5971, lng: 106.8060 };
        if (text.indexOf('surabaya') !== -1) return { lat: -7.2575, lng: 112.7521 };
        return { lat: -6.2088, lng: 106.8456 };
    }

    var mapEmbedUrl = getMapEmbedUrl(data.address);
    var evCoords = getEventCoords(data);
    var galleryImages = data.images.length > 1
        ? data.images.slice(0, 3)
        : buildGallery(data.images[0], ['images/event-banner-1.jpg', 'images/event-banner-2.jpg']);

    var slidesHtml = galleryImages.map(function (src, index) {
        if (index === 0) {
            return '<div class="swiper-slide"><img class="id-gallery-image" src="' + escapeHtml(src) + '" alt="' + escapeHtml(data.name) + '"></div>';
        }
        return '<div class="swiper-slide"><img class="lazy id-gallery-image" data-src="' + escapeHtml(src) + '" alt="' + escapeHtml(data.name) + ' ' + (index + 1) + '"></div>';
    }).join('');

    var specsHtml = data.specs.map(function (spec) {
        return '<div class="id-spec-item"><span class="id-spec-label">' + escapeHtml(spec.label) + '</span><span class="id-spec-value">' + escapeHtml(spec.value) + '</span></div>';
    }).join('');

    var highlightsHtml = '<ul class="ps-services-list">' + data.highlights.map(function (item) {
        return '<li>' + escapeHtml(item) + '</li>';
    }).join('') + '</ul>';

    var scheduleHtml = '<ul class="ev-schedule-list">' + data.schedule.map(function (item) {
        return '<li><i class="ri-time-line" aria-hidden="true"></i><span><strong>' + escapeHtml(item.time) + '</strong><br>' + escapeHtml(item.label) + '</span></li>';
    }).join('') + '</ul>';

    var statusBadgeClass = getStatusBadgeClass(data.status);
    var statusBadgeText = data.statusLabel;

    var verifiedBadgeHtml = data.verified
        ? '<span class="id-seller-verified-lottie ps-title-verified" data-lottie="images/icon-verified.json" aria-label="Penyelenggara terverifikasi" role="img"></span>'
        : '';

    contentEl.innerHTML =
        '<section class="id-gallery">' +
            '<span class="id-gallery-badge">' + escapeHtml(data.type) + '</span>' +
            '<button type="button" class="id-gallery-favorite" id="evFavoriteBtn" aria-label="Simpan ke favorit" aria-pressed="false">' +
                '<i class="ri-heart-3-line" id="evFavoriteIcon"></i>' +
            '</button>' +
            '<div class="swiper id-gallery-swiper"><div class="swiper-wrapper">' + slidesHtml + '</div>' +
            '<div class="swiper-pagination"></div></div>' +
        '</section>' +
        '<div class="id-main">' +
            '<div class="ps-title-head">' +
                '<div class="ps-title-logo-wrap">' +
                    '<img class="ps-title-logo" src="' + escapeHtml(data.logo) + '" alt="' + escapeHtml(data.name) + '">' +
                    verifiedBadgeHtml +
                '</div>' +
                '<h2 class="id-title">' + escapeHtml(data.name) + '</h2>' +
            '</div>' +
            '<div class="ps-rating-row">' +
                '<p class="ev-ticket-price"><i class="ri-ticket-2-line" aria-hidden="true"></i>' + escapeHtml(data.ticket) + '</p>' +
                '<span class="ps-review-count">' + data.views + ' dilihat</span>' +
                '<span class="ps-open-badge ' + statusBadgeClass + '">' + escapeHtml(statusBadgeText) + '</span>' +
            '</div>' +
            '<div class="id-meta">' +
                '<span><i class="ri-map-pin-line"></i>' + escapeHtml(data.location) + '</span>' +
                '<span><i class="ri-calendar-event-line"></i>' + escapeHtml(data.date) + '</span>' +
                '<span><i class="ri-heart-3-line"></i>' + data.likes + ' suka</span>' +
            '</div>' +
            '<section class="id-card">' +
                '<h3 class="id-card-title">Tentang Event</h3>' +
                '<p class="id-description">' + escapeHtml(data.description) + '</p>' +
            '</section>' +
            '<section class="id-card">' +
                '<h3 class="id-card-title">Jadwal Event</h3>' +
                scheduleHtml +
            '</section>' +
            '<section class="id-card">' +
                '<h3 class="id-card-title">Highlight</h3>' +
                highlightsHtml +
            '</section>' +
            '<section class="id-card">' +
                '<h3 class="id-card-title">Informasi Event</h3>' +
                '<div class="id-specs">' + specsHtml + '</div>' +
            '</section>' +
            '<section class="id-card">' +
                '<div class="id-card-title-row">' +
                    '<h3 class="id-card-title">Detail Lokasi</h3>' +
                    '<button type="button" class="ps-map-view-btn" id="evMapViewBtn">' +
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
                        ? '<div class="ps-map-canvas" id="evMapCanvas" aria-label="Peta ' + escapeHtml(data.name) + '"></div>'
                        : '<iframe class="ps-map-frame" title="Peta ' + escapeHtml(data.name) + '" src="' + escapeHtml(mapEmbedUrl) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>') +
                '</div>' +
            '</section>' +
        '</div>';

    document.getElementById('evChatBtn').href = 'chat-detail.html?id=' + encodeURIComponent(data.organizerId);
    var chatLabel = document.getElementById('evChatLabel');
    if (chatLabel) {
        chatLabel.textContent = 'Chat Penyelenggara';
    }
    document.getElementById('evChatBtn').setAttribute('aria-label', 'Chat penyelenggara ' + data.organizer);
    actionsEl.hidden = false;

    var mapViewBtn = document.getElementById('evMapViewBtn');
    var mapInline = document.querySelector('.ps-map-inline');
    var evMapCanvas = document.getElementById('evMapCanvas');
    if (evMapCanvas && typeof window.L !== 'undefined') {
        try {
            var evMap = window.L.map(evMapCanvas, {
                center: [evCoords.lat, evCoords.lng],
                zoom: 16,
                zoomControl: true,
                attributionControl: false,
                scrollWheelZoom: false
            });
            window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19
            }).addTo(evMap);
            var evPin = window.L.divIcon({
                className: 'ps-detail-pin-wrap',
                html: '<div class="ps-detail-pin"><i class="ri-map-pin-2-fill"></i></div>',
                iconSize: [34, 34],
                iconAnchor: [17, 32]
            });
            window.L.marker([evCoords.lat, evCoords.lng], { icon: evPin }).addTo(evMap);
            var refreshEvMapSize = function () {
                try { evMap.invalidateSize(false); } catch (e) {}
            };
            setTimeout(refreshEvMapSize, 80);
            setTimeout(refreshEvMapSize, 300);
            if (typeof ResizeObserver !== 'undefined' && mapInline) {
                var evMapRo = new ResizeObserver(refreshEvMapSize);
                evMapRo.observe(mapInline);
            }
        } catch (err) {}
    }
    if (mapViewBtn && mapInline) {
        mapViewBtn.addEventListener('click', function () {
            var gmapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(data.address || (evCoords.lat + ',' + evCoords.lng));
            window.open(gmapsUrl, '_blank', 'noopener');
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

    var lightboxEl = document.getElementById('evLightbox');
    var lightboxWrapper = document.getElementById('evLightboxWrapper');
    var lightboxCounter = document.getElementById('evLightboxCounter');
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

        lightboxSwiper = new Swiper('#evLightboxSwiper', {
            initialSlide: index,
            slidesPerView: 1,
            spaceBetween: 0,
            navigation: {
                nextEl: '#evLightboxNext',
                prevEl: '#evLightboxPrev'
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

    document.getElementById('evLightboxClose').addEventListener('click', closeLightbox);
    lightboxEl.addEventListener('click', function (event) {
        if (event.target === lightboxEl) closeLightbox();
    });

    document.addEventListener('keydown', function (event) {
        if (!lightboxEl.hidden && event.key === 'Escape') closeLightbox();
    });

    var favoriteBtn = document.getElementById('evFavoriteBtn');
    var favoriteIcon = document.getElementById('evFavoriteIcon');
    var favoriteMenuItem = document.getElementById('evMenuFavorite');
    var favoriteMenuIcon = document.getElementById('evMenuFavoriteIcon');
    var favoriteMenuLabel = document.getElementById('evMenuFavoriteLabel');
    var favKey = 'ev-fav-' + eventId;
    var isFav = (window.TS_API && typeof window.TS_API.getFavorites === 'function')
        ? window.TS_API.getFavorites().some(function (x) { return x && x.id === eventId && x.kind === 'event'; })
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
            var titleEl = document.querySelector('.ev-title, h1');
            var imgEl = document.querySelector('.ev-hero img, .swiper-slide img');
            window.TS_API.toggleFavoriteItem({
                id: eventId,
                kind: 'event',
                title: titleEl ? titleEl.textContent.trim() : 'Event TAMANSATWA',
                image: imgEl ? (imgEl.getAttribute('src') || imgEl.getAttribute('data-src') || 'images/big-banner-1.jpg') : 'images/big-banner-1.jpg',
                price: null,
                views: 0
            }, isFav);
        }
        updateFavoriteUi();
    }

    updateFavoriteUi();
    if (favoriteBtn) favoriteBtn.addEventListener('click', toggleFavorite);

    var moreBtn = document.getElementById('evMoreBtn');
    var headerMenu = document.getElementById('evHeaderMenu');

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

    var shareSheet = document.getElementById('evShareSheet');
    var shareToast = document.getElementById('evShareToast');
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
        document.getElementById('evShareThumb').src = galleryImages[0];
        document.getElementById('evShareThumb').alt = data.name;
        document.getElementById('evShareName').textContent = data.name;
        document.getElementById('evShareTicket').textContent = data.ticket;
        document.getElementById('evShareLocation').textContent = data.location;
        document.getElementById('evShareDate').textContent = data.date;
        document.getElementById('evShareLikes').textContent = data.likes + ' suka';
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
        return data.name + ' — ' + data.type + ' · ' + data.location + ' · ' + data.date + ' · ' + data.ticket;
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
                    var evTitleEl = document.getElementById('evTitle');
                    if (window.TS_API && typeof window.TS_API.openReportModal === 'function') {
                        window.TS_API.openReportModal({
                            targetType: 'Event',
                            targetRef: eventId || 'event',
                            targetTitle: evTitleEl ? evTitleEl.textContent.trim() : ''
                        });
                    } else if (window.TSToast) TSToast.warning('Laporan diterima. Tim kami akan meninjau event ini.');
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

    if (window.TamansatwaNav && window.TamansatwaNav.initDetailBackLink) {
        window.TamansatwaNav.initDetailBackLink('evBackLink', { fallbackHref: 'event.html' });
    }
})();
