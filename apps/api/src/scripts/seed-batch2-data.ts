export const SEED_CATEGORIES = [
  { id: 'cat-mk-kucing', scope: 'marketplace', slug: 'kucing', name: 'Kucing', parent_slug: null, icon_class: 'ri-hearts-line', sort_order: 1 },
  { id: 'cat-mk-anjing', scope: 'marketplace', slug: 'anjing', name: 'Anjing', parent_slug: null, icon_class: 'ri-bear-smile-line', sort_order: 2 },
  { id: 'cat-mk-ikan', scope: 'marketplace', slug: 'ikan', name: 'Ikan', parent_slug: null, icon_class: 'ri-water-flash-line', sort_order: 3 },
  { id: 'cat-mk-burung', scope: 'marketplace', slug: 'burung', name: 'Burung', parent_slug: null, icon_class: 'ri-flutter-line', sort_order: 4 },
  { id: 'cat-mk-tanaman', scope: 'marketplace', slug: 'tanaman', name: 'Tanaman', parent_slug: null, icon_class: 'ri-plant-line', sort_order: 5 },
  { id: 'cat-mk-reptil', scope: 'marketplace', slug: 'reptil', name: 'Reptil', parent_slug: null, icon_class: 'ri-bug-line', sort_order: 6 },
  { id: 'cat-mk-supply', scope: 'marketplace', slug: 'supply', name: 'Supply', parent_slug: null, icon_class: 'ri-shopping-bag-3-line', sort_order: 7 },
  { id: 'cat-mk-ayam', scope: 'marketplace', slug: 'ayam', name: 'Ayam', parent_slug: null, icon_class: 'ri-baidu-line', sort_order: 8 },
  { id: 'cat-mk-mamalia', scope: 'marketplace', slug: 'mamalia', name: 'Mamalia', parent_slug: null, icon_class: 'ri-bear-smile-line', sort_order: 9 },
  { id: 'cat-mk-lainnya', scope: 'marketplace', slug: 'lainnya', name: 'Lainnya', parent_slug: null, icon_class: 'ri-apps-line', sort_order: 10 },
  { id: 'cat-tk-pakan-kucing', scope: 'toko', slug: 'makanan-kucing', name: 'Makanan Kucing', parent_slug: null, icon_class: 'ri-restaurant-2-line', sort_order: 1 },
  { id: 'cat-tk-pakan-anjing', scope: 'toko', slug: 'makanan-anjing', name: 'Makanan Anjing', parent_slug: null, icon_class: 'ri-bowl-line', sort_order: 2 },
  { id: 'cat-tk-shampoo', scope: 'toko', slug: 'shampoo', name: 'Shampoo', parent_slug: null, icon_class: 'ri-sparkling-line', sort_order: 3 },
  { id: 'cat-tk-pasir', scope: 'toko', slug: 'pasir-kucing', name: 'Pasir Kucing', parent_slug: null, icon_class: 'ri-inbox-2-line', sort_order: 4 },
  { id: 'cat-tk-vitamin', scope: 'toko', slug: 'obat-vitamin', name: 'Obat & Vitamin', parent_slug: null, icon_class: 'ri-capsule-line', sort_order: 5 },
  { id: 'cat-tk-aksesoris', scope: 'toko', slug: 'aksesoris', name: 'Aksesoris', parent_slug: null, icon_class: 'ri-shopping-bag-3-line', sort_order: 6 },
  { id: 'cat-tk-mainan', scope: 'toko', slug: 'mainan', name: 'Mainan', parent_slug: null, icon_class: 'ri-gamepad-line', sort_order: 7 }
] as const;

export const SEED_BANNERS = [
  {
    id: 'bnr-hero-01',
    placement: 'hero_home',
    title: 'Adopsi Bertanggung Jawab Bulan Ini',
    subtitle: 'Temukan sahabat satwa sehat terverifikasi dengan proteksi transaksi Rekber TAMANSATWA.',
    image_url: 'images/big-banner-1.jpg',
    cta_label: 'Jelajahi Kucing',
    cta_url: 'kategori.html?cat=kucing',
    sort_order: 1
  },
  {
    id: 'bnr-hero-02',
    placement: 'hero_home',
    title: 'Expo Hewan Eksotis dan Capybara',
    subtitle: 'Pameran satwa eksotis & talkshow perawatan bersama komunitas pecinta satwa Indonesia.',
    image_url: 'images/big-banner-2.jpg',
    cta_label: 'Lihat Event',
    cta_url: 'event.html',
    sort_order: 2
  },
  {
    id: 'bnr-hero-03',
    placement: 'hero_home',
    title: 'Diskon Pakan & Pasir Toko Depok',
    subtitle: 'Promo kebutuhan harian kucing dan anjing di TAMANSATWA OFC Depok — kirim instan kurir toko.',
    image_url: 'images/big-banner-3.jpg',
    cta_label: 'Belanja Toko',
    cta_url: 'toko.html',
    sort_order: 3
  },
  {
    id: 'bnr-mid-01',
    placement: 'mid_home',
    title: 'Daftar Pet Spot & Klinik Hewan Gratis',
    subtitle: 'Tampilkan bisnis pet shop, grooming, atau klinik hewan Anda di peta Pet Spot TAMANSATWA.',
    image_url: 'images/banner-kategori-2.jpg',
    cta_label: 'Daftar Bisnis',
    cta_url: 'daftar-petspot.html',
    sort_order: 1
  }
] as const;
