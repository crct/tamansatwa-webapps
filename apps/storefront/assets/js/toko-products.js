(function () {
    "use strict";

    window.TOKO_SUBCATEGORIES = [
        { key: "makanan-kucing", label: "Makanan Kucing" },
        { key: "makanan-anjing", label: "Makanan Anjing" },
        { key: "shampoo", label: "Shampoo" },
        { key: "pasir-kucing", label: "Pasir Kucing" },
        { key: "obat-vitamin", label: "Obat & Vitamin" },
        { key: "aksesoris", label: "Aksesoris" },
        { key: "mainan", label: "Mainan" }
    ];

    window.TOKO_SUB_LABELS = {};
    window.TOKO_SUBCATEGORIES.forEach(function (item) {
        window.TOKO_SUB_LABELS[item.key] = item.label;
    });

    window.TOKO_PRODUCTS = [
                // Makanan Kucing (6 produk)
                { id: 'toko-mk-1', sub: 'makanan-kucing', title: 'WHISKAS Creamy Chicken & Liver 48G', desc: 'Snack kucing creamy rasa ayam dan hati yang lezat, mendukung sistem imun dan menambah nafsu makan.', image: 'images/toko/makanan-kucing-1.webp?v=2', unit: '48g (4 pcs)', location: 'Jakarta', price: 26000, likes: 68, posted: 0 },
                { id: 'toko-mk-2', sub: 'makanan-kucing', title: 'Whiskas Creamy Treats Chicken & Liver Pack', desc: 'Whiskas Creamy 48gr Chicken Liver – Paket ini berisi total 8 sachet WHISKAS Creamy Treats (2 pack x 4 sachet, masing-masing...', image: 'images/toko/makanan-kucing-2.webp?v=2', unit: '48g (4 pcs)', location: 'Yogyakarta', price: 24000, likes: 87, posted: 1 },
                { id: 'toko-mk-3', sub: 'makanan-kucing', title: 'Me-O Grain Free Chicken & Tuna Pate 170g', desc: '✨ MEO CANNED GRAIN FREE CHICKEN WITH TUNA PATE 170GR ✨ Me-O Canned Grain Free adalah pakan basah yang tidak mengandung...', image: 'images/toko/makanan-kucing-3.webp?v=2', unit: '170g / kaleng', location: 'Jakarta', price: 16000, likes: 106, posted: 2 },
                { id: 'toko-mk-4', sub: 'makanan-kucing', title: 'Winky Cat Food Kibble Hati 1kg', desc: 'WINKY VARIAN KIBBLE HATI. Winky cat food merupakan produk makanan kucing berkualitas, sehat dan lezat sehingga telah...', image: 'images/toko/makanan-kucing-4.webp?v=2', unit: '1 kg', location: 'Yogyakarta', price: 23000, likes: 125, posted: 3 },
                { id: 'toko-mk-5', sub: 'makanan-kucing', title: 'Life Cat Pouch Chunk in Gravy 85g', desc: 'Life Cat Pouch Chunk In Gravy Adult Tuna White Fish 85 Gr Life Cat Wet Cat Food Pouch Tuna & Whitefish Chunk in Gravy adalah...', image: 'images/toko/makanan-kucing-5.webp?v=2', unit: '85g / pouch', location: 'Jakarta', price: 6500, likes: 144, posted: 4 },
                { id: 'toko-mk-6', sub: 'makanan-kucing', title: 'Equilibrio Adult Cat Food 1.5kg', desc: 'Makanan Kucing Equilibrio Adult Cat adalah makanan yang dapat mengontrol ph urine kucing dan merawat gigi kucing. Untuk semua...', image: 'images/toko/makanan-kucing-6.webp?v=2', unit: '1.5 kg', location: 'Yogyakarta', price: 143000, likes: 163, posted: 5 },
                // Makanan Anjing (6 produk)
                { id: 'toko-ma-1', sub: 'makanan-anjing', title: 'Pedigree Dentastix Large 261g', desc: 'Pedigree Dentastix Large 261 gr Informasi Umum Pedigree Dentastix Large 261 gr – Camilan Anjing PEDIGREE DENTASTIX dengan...', image: 'images/toko/makanan-anjing-1.webp?v=2', unit: '261g (7 pcs)', location: 'Jakarta', price: 55000, likes: 182, posted: 6 },
                { id: 'toko-ma-2', sub: 'makanan-anjing', title: 'Nature Bridge Gastrointestinal Dog 190g', desc: 'Nature Bridge Vet Gastrointestinal Dog Wet Food 190 gr. Nature Bridge Gastrointestinal Dog Food merupakan pakan “food...', image: 'images/toko/makanan-anjing-2.webp?v=2', unit: '190g / kaleng', location: 'Yogyakarta', price: 36000, likes: 81, posted: 0 },
                { id: 'toko-ma-3', sub: 'makanan-anjing', title: 'Bolt Dog Puppy Beef & Milk 800g', desc: 'BOLT DOG BEEF & MILK PUPPY 800 GR Dog Food Berat Bersih : 800 GR Flavor Beef & Milk Kibble : Bulat Nilai gizi: Protein : 22.5%...', image: 'images/toko/makanan-anjing-3.webp?v=2', unit: '800g', location: 'Jakarta', price: 17000, likes: 100, posted: 1 },
                { id: 'toko-ma-4', sub: 'makanan-anjing', title: 'Pedigree Dentastix Small Dog 105g', desc: 'Pedigree Dentastix Small 105 gr Camilan dental untuk anjing ras kecil dengan rasa original yang disukai anjing. Bentuk X dan...', image: 'images/toko/makanan-anjing-4.webp?v=2', unit: '105g (7 pcs)', location: 'Yogyakarta', price: 32000, likes: 119, posted: 2 },
                { id: 'toko-ma-5', sub: 'makanan-anjing', title: 'Cesar Prime Beef & Vegetables 100g', desc: 'Cesar 100 gram merupakan wet food atau makanan anjing basah yang terbuat dari daging asli serta mengandung banyak vitamin....', image: 'images/toko/makanan-anjing-5.webp?v=2', unit: '100g / tray', location: 'Jakarta', price: 20000, likes: 138, posted: 3 },
                { id: 'toko-ma-6', sub: 'makanan-anjing', title: 'Canibite Lamb Freshpack 800g', desc: 'CANIBITE LAMB FRESHPACK 800GR Canibite pilihan terbaik untuk anjing anda. Canibite dengan lamb flavour menjaga anjing tetap...', image: 'images/toko/makanan-anjing-6.webp?v=2', unit: '800g', location: 'Yogyakarta', price: 18000, likes: 157, posted: 4 },
                // Shampoo (6 produk)
                { id: 'toko-sh-1', sub: 'shampoo', title: 'Sebacare Gentle Shield Pure Aromatic 250ml', desc: 'Sebacare Shampo Pure Aromatik 100 ml SEBACARE Shampoo Kucing Anjing Anti Jamur dan Kutu – Aman untuk Kulit Sensitif – Uk....', image: 'images/toko/shampoo-1.webp?v=2', unit: '250 ml', location: 'Jakarta', price: 21000, likes: 176, posted: 5 },
                { id: 'toko-sh-2', sub: 'shampoo', title: 'Sebacare Gentle Shield Joyful 250ml', desc: 'Sebacare Shampo Joyful 100 ml SEBACARE Shampoo Kucing Anjing Anti Jamur dan Kutu – Aman untuk Kulit Sensitif – Uk. 100ml...', image: 'images/toko/shampoo-2.webp?v=2', unit: '250 ml', location: 'Yogyakarta', price: 21000, likes: 75, posted: 6 },
                { id: 'toko-sh-3', sub: 'shampoo', title: 'Sebacare Gentle Shield Floral Bliss 250ml', desc: 'Sebacare Shampo Floral Bliss 100 ml SEBACARE Shampoo Kucing Anjing Anti Jamur dan Kutu – Aman untuk Kulit Sensitif – Uk. 100ml...', image: 'images/toko/shampoo-3.webp?v=2', unit: '250 ml', location: 'Jakarta', price: 21000, likes: 94, posted: 0 },
                { id: 'toko-sh-4', sub: 'shampoo', title: 'Sebacare Gentle Shield Baby Cuddle 250ml', desc: 'Sebacare Shampo Baby Cuddle 100 ml SEBACARE Shampoo Kucing Anjing Anti Jamur dan Kutu – Aman untuk Kulit Sensitif – Uk. 100ml...', image: 'images/toko/shampoo-4.webp?v=2', unit: '250 ml', location: 'Yogyakarta', price: 21000, likes: 113, posted: 1 },
                { id: 'toko-sh-5', sub: 'shampoo', title: 'OXP Gentle Pet Wash Shampoo 250ml', desc: '[UKURAN BESAR] Sugar Glider Wash 250ml – Shampo Perawatan Bulu & Kulit Pastikan stok perlengkapan mandi anabul selalu tersedia...', image: 'images/toko/shampoo-5.webp?v=2', unit: '250 ml', location: 'Jakarta', price: 21000, likes: 132, posted: 2 },
                { id: 'toko-sh-6', sub: 'shampoo', title: 'OXP Gentle Pet Wash Shampoo 100ml', desc: 'Sugar Glider Wash 100ml – Shampo Khusus Sugar Glider & Hewan Kecil Jaga kebersihan dan kesehatan bulu anabul kesayangan Anda...', image: 'images/toko/shampoo-6.webp?v=2', unit: '100 ml', location: 'Yogyakarta', price: 11000, likes: 151, posted: 3 },
                // Pasir Kucing (6 produk)
                { id: 'toko-pk-1', sub: 'pasir-kucing', title: 'Aatas Cat Essentials Cat Litter Lemon 25L', desc: 'Aatas Cat Essentials Clumpee – Lemon Scent (25L) Jaga kebersihan dan kesegaran area litter box kucing Anda dengan Aatas Cat...', image: 'images/toko/pasir-kucing-1.webp?v=2', unit: '25 L', location: 'Jakarta', price: 100000, likes: 170, posted: 4 },
                { id: 'toko-pk-2', sub: 'pasir-kucing', title: 'Aatas Cat Essentials Cat Litter Coffee 25L', desc: 'Aatas Cat Essentials Clumpee – Coffee Scent (25L) Ciptakan suasana rumah yang lebih nyaman dan bebas bau dengan Aatas Cat...', image: 'images/toko/pasir-kucing-2.webp?v=2', unit: '25 L', location: 'Yogyakarta', price: 100000, likes: 69, posted: 5 },
                { id: 'toko-pk-3', sub: 'pasir-kucing', title: 'Aatas Cat Essentials Cat Litter Apple 25L', desc: 'Aatas Cat Essentials Clumpee – Apple Scent (25L) Berikan kenyamanan terbaik untuk anabul kesayangan Anda dengan Aatas Cat...', image: 'images/toko/pasir-kucing-3.webp?v=2', unit: '25 L', location: 'Jakarta', price: 100000, likes: 88, posted: 6 },
                { id: 'toko-pk-4', sub: 'pasir-kucing', title: 'Aatas Cat Kofu Clump Tofu Peach 6L', desc: 'Aatas Kofu Klump Pasir Kucing Wangi Peach – 6 Liter Ciptakan suasana yang lebih segar dan menyenangkan di rumah dengan Aatas...', image: 'images/toko/pasir-kucing-4.webp?v=2', unit: '6 L', location: 'Yogyakarta', price: 40000, likes: 107, posted: 0 },
                { id: 'toko-pk-5', sub: 'pasir-kucing', title: 'Pasir Kucing Holy Cuan Sakura 5L', desc: 'Holycuan 5 L Sakura – Media Tanam & Pasir Kucing Premium Wangi Sakura Tingkatkan kenyamanan hewan peliharaan Anda atau...', image: 'images/toko/pasir-kucing-5.webp?v=2', unit: '5 L', location: 'Jakarta', price: 29000, likes: 126, posted: 1 },
                { id: 'toko-pk-6', sub: 'pasir-kucing', title: 'Pasir Kucing Sunfeed Gumpal 10L', desc: 'Sunfeed Bento Cat Litter 10 L – Lemon Edition Lemon: Segar & Bersih Lemon menghadirkan kesegaran citrus yang kuat untuk...', image: 'images/toko/pasir-kucing-6.webp?v=2', unit: '10 L', location: 'Yogyakarta', price: 52000, likes: 145, posted: 2 },
                // Obat & Vitamin (6 produk)
                { id: 'toko-ov-1', sub: 'obat-vitamin', title: 'Nutri Pets Banana Plus Vitamin Gel 120g', desc: 'Nutrition Banana Gel Vitamin Suplemen Kucing Anjing. Keunggulan Suplemen Kucing & Anjing : ● Diformulasi dengan kalori serta...', image: 'images/toko/obat-vitamin-1.webp?v=2', unit: '120g / tube', location: 'Jakarta', price: 97000, likes: 164, posted: 3 },
                { id: 'toko-ov-2', sub: 'obat-vitamin', title: 'OMEGA+ Salmon Oil Vitamin Bulu 20ml', desc: 'ROYAL CARE OMEGA+ Kebaikan OMEGA 3 Untuk Kucing Sehat, Gembul & Aktif – Meningkatkan kesehatan kulit & bulu – Meningkatkan...', image: 'images/toko/obat-vitamin-2.webp?v=2', unit: '20 ml', location: 'Yogyakarta', price: 36000, likes: 183, posted: 4 },
                { id: 'toko-ov-3', sub: 'obat-vitamin', title: 'Revolver Plus Obat Kutu Puppy & Kitten', desc: 'Revolver Plus Puppy Kitten (Selamectin) 100% Original. Harga Per Dosis/Tube (0.75ml). Membeli = Setuju. Kenapa memilih...', image: 'images/toko/obat-vitamin-3.webp?v=2', unit: '1 tube', location: 'Jakarta', price: 115000, likes: 82, posted: 5 },
                { id: 'toko-ov-4', sub: 'obat-vitamin', title: 'Frontline Plus Dog 20-40kg Obat Kutu', desc: 'Frontline Plus adalah obat kutu generasi baru yang sangat mudah untuk diaplikasikan oleh para dog & cat lovers untuk hewan...', image: 'images/toko/obat-vitamin-4.webp?v=2', unit: '1 pipet', location: 'Yogyakarta', price: 134000, likes: 101, posted: 6 },
                { id: 'toko-ov-5', sub: 'obat-vitamin', title: 'Varanthel Cat Obat Cacing Kucing', desc: 'Varanthel Cat (Eceran/Bijian) – Obat Cacing Efektif & Aman untuk Kucing Jaga kesehatan anabul kesayangan Anda dari serangan...', image: 'images/toko/obat-vitamin-5.webp?v=2', unit: '1 kapsul', location: 'Jakarta', price: 10000, likes: 120, posted: 0 },
                { id: 'toko-ov-6', sub: 'obat-vitamin', title: 'Olive Care Native+ Plus Gel Vitamin', desc: 'OLIVE CARE NATIVE+ GEL 110GR ” Native+ Plus Gel The “Golden Liquid” Top it! Boost It! Love It! Topping Gel Multivitamin sehat...', image: 'images/toko/obat-vitamin-6.webp?v=2', unit: '15 ml', location: 'Yogyakarta', price: 52000, likes: 139, posted: 1 },
                // Aksesoris (6 produk)
                { id: 'toko-ak-1', sub: 'aksesoris', title: 'Harness & Tali Tuntun Kucing Anjing Kecil', desc: 'Harness Tali Tuntun Motif Pelangi (Rainbow) Size S – Untuk Kucing & Anjing Kecil Jadikan sesi jalan-jalan sore dengan anabul...', image: 'images/toko/aksesoris-1.webp?v=2', unit: '1 set', location: 'Jakarta', price: 24000, likes: 158, posted: 2 },
                { id: 'toko-ak-2', sub: 'aksesoris', title: 'Kalung Kucing Lonceng Motif Tapak Kaki', desc: 'Kalung ini dilengkapi dengan lonceng dan ukuran yang dapat disesuaikan untuk kucing, anjing dan kelinci. Kalung ini memiliki...', image: 'images/toko/aksesoris-2.webp?v=2', unit: '1 pcs', location: 'Yogyakarta', price: 5000, likes: 177, posted: 3 },
                { id: 'toko-ak-3', sub: 'aksesoris', title: 'Mangkuk Makan Double Anti Semut', desc: 'Double Bowl Anti Semut Atas Kecil Tempat makan double bowl anti semut adalah tempat makan kucing atau anjing yang terbuat dari...', image: 'images/toko/aksesoris-3.webp?v=2', unit: '1 pcs', location: 'Jakarta', price: 8000, likes: 76, posted: 4 },
                { id: 'toko-ak-4', sub: 'aksesoris', title: 'Tempat Makan MP 149 Bentuk Kepala Kucing', desc: 'Tempat Makan Bentuk Kepala Kucing Minum Makanan Kucing Anjing Kelinci Tersedia berbagai varian warna, silakan cantumkan varian...', image: 'images/toko/aksesoris-4.webp?v=2', unit: '1 pcs', location: 'Yogyakarta', price: 7500, likes: 95, posted: 5 },
                { id: 'toko-ak-5', sub: 'aksesoris', title: 'Tali Tuntun Harness Leash LS 83', desc: 'Leash LS 83 Tali Tuntun Harness Harnes Kucing Anjing Hewan Peliharaan Tali tuntun yang berguna untuk mengajak kucing/anjing...', image: 'images/toko/aksesoris-5.webp?v=2', unit: '1 pcs', location: 'Jakarta', price: 26000, likes: 114, posted: 6 },
                { id: 'toko-ak-6', sub: 'aksesoris', title: 'Pet Cargo Carrier Petopia Size M', desc: 'Pet Cargo Carrier Tas Kandang Kucing Anjing Kelinci Petopia PC-002 Size M. *Tersedia varian warna, silahkan tanyakan untuk...', image: 'images/toko/aksesoris-6.webp?v=2', unit: '1 pcs (Size M)', location: 'Yogyakarta', price: 180000, likes: 133, posted: 0 },
                // Mainan (6 produk)
                { id: 'toko-mn-1', sub: 'mainan', title: 'Papan Garukan Kucing Gelombang #3', desc: 'Mainan Papan Garukan Kucing #3 Merupakan mainan untuk kucing berupa papan garukan dengan model bergelombang atas bawah Ukuran...', image: 'images/toko/mainan-1.webp?v=2', unit: '1 pcs', location: 'Jakarta', price: 53000, likes: 152, posted: 1 },
                { id: 'toko-mn-2', sub: 'mainan', title: 'Cat Tower #1 Tiang Garukan Kucing', desc: 'Cat Tower merupakan tower dua tingkat yang terbuat dari rangkaian kayu yang dililit dengan tali sebagai wadah atau alat untuk...', image: 'images/toko/mainan-2.webp?v=2', unit: '1 pcs', location: 'Yogyakarta', price: 160000, likes: 171, posted: 2 },
                { id: 'toko-mn-3', sub: 'mainan', title: 'Papan Garukan Kucing + Catnip #2', desc: 'Free satu bungkus kecil catnip (selama persediaan masih ada). Papan garuk kucing yang terbuat dari bahan kardus tebal, cocok...', image: 'images/toko/mainan-3.webp?v=2', unit: '1 pcs + catnip', location: 'Jakarta', price: 50000, likes: 70, posted: 3 },
                { id: 'toko-mn-4', sub: 'mainan', title: 'Garukan Karton Gelombang 042', desc: 'Garukan Kucing karton 042 dapat membantu kucing untuk menggaruk dan free catnip agar kucing mau main ditempat itu.', image: 'images/toko/mainan-4.webp?v=2', unit: '1 pcs', location: 'Yogyakarta', price: 75000, likes: 89, posted: 4 },
                { id: 'toko-mn-5', sub: 'mainan', title: 'Mainan Kucing Interaktif TY 17 Lonceng', desc: 'Mainan Kucing Interaktif TY 17 Cat Toy Toys Spring Lonceng Per Tikus Tersedia berbagai varian warna, silakan cantumkan varian...', image: 'images/toko/mainan-5.webp?v=2', unit: '1 pcs', location: 'Jakarta', price: 50000, likes: 108, posted: 5 },
                { id: 'toko-mn-6', sub: 'mainan', title: 'Tongkat Bulu Cat Teaser CT-Stik #5', desc: 'MAINAN KUCING CT STIK #5 PANJANG 40 CM. Mainan kucing tongkat stick dengan berbagai aneka warna (dikirim random sesuai stok...', image: 'images/toko/mainan-6.webp?v=2', unit: '1 pcs', location: 'Yogyakarta', price: 12000, likes: 127, posted: 6 }
            ];

    function fetchWithFallback(path) {
        if (window.location.port !== '5500' && window.location.pathname.indexOf('/apps/storefront/') !== -1) {
            var directHost = (window.location && window.location.hostname) ? window.location.hostname : '127.0.0.1';
            return fetch('http://' + directHost + ':3001/v1' + path).then(function (res) {
                if (!res.ok) throw new Error('direct api unavailable');
                return res.json();
            });
        }
        return fetch('/v1' + path).then(function (res) {
            if (!res.ok) throw new Error('proxy unavailable');
            return res.json();
        }).catch(function () {
            var fallbackHost = (window.location && window.location.hostname) ? window.location.hostname : '127.0.0.1';
            return fetch('http://' + fallbackHost + ':3001/v1' + path).then(function (res) {
                if (!res.ok) throw new Error('direct api unavailable');
                return res.json();
            });
        });
    }

    fetchWithFallback('/products?page_size=100')
        .then(function (data) {
            if (!data || !Array.isArray(data.items) || !data.items.length) return;
            var mapped = data.items.map(function (p) {
                return {
                    id: p.id,
                    slug: p.slug,
                    sub: p.sub_category === 'vitamin' ? 'obat-vitamin' : p.sub_category,
                    title: p.title,
                    desc: p.description,
                    image: p.image_url,
                    unit: p.unit_label,
                    location: p.location,
                    price: p.price,
                    stock: typeof p.stock === 'number' ? p.stock : 10,
                    total_sold: p.total_sold || 0,
                    likes: p.likes_count || 0,
                    posted: 0
                };
            });
            window.TOKO_PRODUCTS = mapped;
            document.dispatchEvent(new CustomEvent('tamansatwa:productsSynced', {
                detail: { items: window.TOKO_PRODUCTS }
            }));
        })
        .catch(function () {
            // Keep static fallback catalog when API server is offline
        });
})();
