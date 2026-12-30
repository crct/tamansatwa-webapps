import type { ProductSubcategory, ListingCategory } from '@tamansatwa/shared';

export interface SeedProductItem {
  id: string;
  slug: string;
  sub_category: ProductSubcategory;
  title: string;
  description: string;
  image_url: string;
  unit_label: string;
  location: string;
  price: number;
  stock: number;
  likes_count: number;
}

export const SEED_PRODUCTS: SeedProductItem[] = [
  {
    id: 'toko-mk-1',
    slug: 'whiskas-creamy-chicken-liver-48g',
    sub_category: 'makanan-kucing',
    title: 'WHISKAS Creamy Chicken & Liver 48G',
    description: 'Snack kucing creamy rasa ayam dan hati yang lezat, mendukung sistem imun dan menambah nafsu makan.',
    image_url: 'images/toko/makanan-kucing-1.webp?v=2',
    unit_label: '48g (4 pcs)',
    location: 'Depok',
    price: 26000,
    stock: 40,
    likes_count: 68
  },
  {
    id: 'toko-mk-3',
    slug: 'meo-grain-free-chicken-tuna-pate-170g',
    sub_category: 'makanan-kucing',
    title: 'Me-O Grain Free Chicken & Tuna Pate 170g',
    description: 'Pakan basah grain free dengan daging ayam dan tuna asli berkualitas tinggi untuk kucing dewasa.',
    image_url: 'images/toko/makanan-kucing-3.webp?v=2',
    unit_label: '170g / kaleng',
    location: 'Depok',
    price: 16000,
    stock: 55,
    likes_count: 106
  },
  {
    id: 'toko-mk-6',
    slug: 'equilibrio-adult-cat-food-1-5kg',
    sub_category: 'makanan-kucing',
    title: 'Equilibrio Adult Cat Food 1.5kg',
    description: 'Makanan kucing dewasa premium untuk mengontrol pH urine serta menjaga kesehatan bulu dan gigi.',
    image_url: 'images/toko/makanan-kucing-6.webp?v=2',
    unit_label: '1.5 kg',
    location: 'Depok',
    price: 143000,
    stock: 25,
    likes_count: 163
  },
  {
    id: 'toko-ma-1',
    slug: 'pedigree-dentastix-large-261g',
    sub_category: 'makanan-anjing',
    title: 'Pedigree Dentastix Large 261g',
    description: 'Camilan dental anjing ras besar dengan tekstur X khusus untuk membantu mengurangi karang gigi.',
    image_url: 'images/toko/makanan-anjing-1.webp?v=2',
    unit_label: '261g (7 pcs)',
    location: 'Depok',
    price: 55000,
    stock: 30,
    likes_count: 182
  },
  {
    id: 'toko-ma-2',
    slug: 'nature-bridge-gastrointestinal-dog-190g',
    sub_category: 'makanan-anjing',
    title: 'Nature Bridge Gastrointestinal Dog 190g',
    description: 'Pakan basah veteriner untuk mendukung pemulihan pencernaan anjing dengan bahan mudah diserap.',
    image_url: 'images/toko/makanan-anjing-2.webp?v=2',
    unit_label: '190g / kaleng',
    location: 'Depok',
    price: 36000,
    stock: 18,
    likes_count: 81
  },
  {
    id: 'toko-sh-1',
    slug: 'sebacare-gentle-shield-pure-aromatic-250ml',
    sub_category: 'shampoo',
    title: 'Sebacare Gentle Shield Pure Aromatic 250ml',
    description: 'Shampoo kucing & anjing anti jamur dan kutu dengan formula lembut aman untuk kulit sensitif.',
    image_url: 'images/toko/shampoo-1.webp?v=2',
    unit_label: '250 ml',
    location: 'Depok',
    price: 21000,
    stock: 35,
    likes_count: 176
  },
  {
    id: 'toko-pk-1',
    slug: 'aatas-cat-essentials-litter-lemon-25l',
    sub_category: 'pasir-kucing',
    title: 'Aatas Cat Essentials Cat Litter Lemon 25L',
    description: 'Pasir kucing bentonite gumpal cepat aroma lemon segar dengan daya serap bau optimal.',
    image_url: 'images/toko/pasir-kucing-1.webp?v=2',
    unit_label: '25 L',
    location: 'Depok',
    price: 100000,
    stock: 15,
    likes_count: 170
  },
  {
    id: 'toko-pk-4',
    slug: 'aatas-cat-kofu-clump-tofu-peach-6l',
    sub_category: 'pasir-kucing',
    title: 'Aatas Cat Kofu Clump Tofu Peach 6L',
    description: 'Pasir tofu organik ramah lingkungan wangi peach, bebas debu dan mudah menggumpal.',
    image_url: 'images/toko/pasir-kucing-4.webp?v=2',
    unit_label: '6 L',
    location: 'Depok',
    price: 40000,
    stock: 4,
    likes_count: 107
  }
];

export interface SeedListingItem {
  id: string;
  slug: string;
  category: ListingCategory;
  sub_category: string;
  title: string;
  description: string;
  image_url: string;
  location: string;
  price: number;
  seller_name: string;
  seller_phone: string;
}

export const SEED_LISTINGS: SeedListingItem[] = [
  {
    id: 'iklan-bsh-1',
    slug: 'bsh-silver-tabby-calon-queen-impian',
    category: 'kucing',
    sub_category: 'bsh',
    title: 'BSH Silver Tabby Calon Queen Impian',
    description: 'British Shorthair Silver Tabby sehat, vaksin lengkap, karakter manja dan aktif.',
    image_url: 'images/iklan/iklan-bsh-1.jpg',
    location: 'Jakarta Selatan',
    price: 2800000,
    seller_name: 'Cattery Royal Kemang',
    seller_phone: '081290001122'
  },
  {
    id: 'iklan-dog-1',
    slug: 'golden-retriever-sehat-aktif-3bln',
    category: 'anjing',
    sub_category: 'golden',
    title: 'Golden Retriever Sehat & Aktif 3bln',
    description: 'Puppy Golden Retriever stambum, tulang besar, nafsu makan sangat baik.',
    image_url: 'images/iklan/iklan-anjing-golden.jpg',
    location: 'Bandung',
    price: 4500000,
    seller_name: 'Demo Penjual',
    seller_phone: '08223456789'
  },
  {
    id: 'iklan-koi-1',
    slug: 'koi-kohaku-warna-merah-putih-cerah',
    category: 'ikan',
    sub_category: 'koi',
    title: 'Koi Kohaku Warna Merah Putih Cerah',
    description: 'Koi Kohaku ukuran 30cm pola simetris, lolos karantina dan siap masuk kolam.',
    image_url: 'images/iklan/iklan-ikan-koi.jpg',
    location: 'Depok',
    price: 450000,
    seller_name: 'Budi Santoso Aquatic',
    seller_phone: '085699112233'
  }
];
