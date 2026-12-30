import crypto from 'node:crypto';
import { createRoute, z } from '@hono/zod-openapi';
import {
  ArticleItemSchema,
  ArticleListQuerySchema,
  ArticleListResponseSchema,
  CreateArticleRequestSchema,
  ErrorEnvelopeSchema,
  UpdateArticleRequestSchema,
  type ArticleItem,
  type ArticleListQuery,
  type CreateArticleRequest,
  type UpdateArticleRequest
} from '@tamansatwa/shared';
import { getDatabaseBundle } from '@/infra/database.js';
import { AppError } from '@/infra/errors.js';
import { requireAuth, requirePermission } from '@/infra/middleware.js';
import { createModuleRouter } from '@/infra/openapi.js';
import { recordAuditLog } from '@/modules/audit/index.js';

interface ArticleRow {
  id: string;
  slug: string;
  category: ArticleItem['category'];
  title: string;
  excerpt: string;
  content: string;
  author: string;
  cover_url: string;
  published_at: string;
  status: ArticleItem['status'];
  views_count: number;
  created_at: string;
  updated_at: string;
}

const SEED_ARTICLES: Array<Omit<ArticleRow, 'created_at' | 'updated_at'>> = [
  {
    id: 'art-01',
    slug: '7-tanaman-hias-populer-beracun-bagi-kucing-anjing',
    category: 'tanaman',
    title: '7 Tanaman Hias Populer Ini Ternyata Beracun Bagi Kucing & Anjing, Nomor 4 Sering Ada di Ruang Tamu!',
    excerpt: 'Banyak pemilik hewan tidak sadar tanaman hias favorit di rumah dapat memicu keracunan serius pada kucing dan anjing. Kenali daftarnya sebelum terlambat.',
    content:
      'Memadukan tanaman hias indoor dengan kehadiran kucing atau anjing di rumah memang membuat suasana hunian terasa hangat dan hidup. Namun, tidak semua tanaman hias aman bila tergigit atau terkunyah oleh anabul yang sedang penasaran.\n\n' +
      'Berikut 7 tanaman hias populer yang perlu diwaspadai: (1) Bunga Lily (Lilium spp.) yang sangat berbahaya bagi ginjal kucing bahkan hanya dari serbuk sarinya; (2) Lidah Mertua (Sansevieria) yang mengandung saponin pemicu mual dan diare; (3) Sri Rejeki (Aglaonema) dengan kristal kalsium oksalat; (4) Sirih Gading (Epipremnum aureum / Pothos) yang paling sering diletakkan di meja ruang tamu dan dapat menyebabkan iritasi mulut serta muntah; (5) Monstera deliciosa; (6) Dieffenbachia; dan (7) Sago Palm.\n\n' +
      'Jika Anda tetap ingin mengoleksi tanaman tersebut, letakkan di rak tinggi, pot gantung, atau ruangan tertutup yang tidak bisa dijangkau hewan peliharaan. Sebagai alternatif aman, pilih tanaman pet-friendly seperti Calathea, Palem Kuning, atau Spider Plant.\n\n' +
      'Apabila kucing atau anjing menunjukkan gejala air liur berlebihan, muntah, lemas, atau mulut bengkak setelah menggigit daun tanaman, segera bersihkan mulutnya dengan air bersih dan bawa ke klinik hewan terdekat di TamanSatwa Pet Spot.',
    author: 'drh. Nadia Larasati',
    cover_url: 'images/articles/article-1.jpg',
    published_at: '2026-12-20T09:00:00.000Z',
    status: 'published',
    views_count: 1480
  },
  {
    id: 'art-02',
    slug: '5-ras-kucing-paling-ramah-minim-rontok-untuk-apartemen',
    category: 'adopsi',
    title: 'Jangan Salah Pilih! 5 Ras Kucing Paling Ramah & Minim Rontok yang Cocok untuk Pemula di Apartemen',
    excerpt: 'Tinggal di apartemen bukan halangan memelihara kucing. Ini 5 ras kucing tenang, mudah beradaptasi, dan bulunya minim rontok.',
    content:
      'Memelihara kucing di apartemen membutuhkan pertimbangan khusus, mulai dari tingkat energi, suara mengeong, hingga intensitas kerontokan bulu. Memilih ras yang tepat akan membuat Anda dan anabul sama-sama nyaman.\n\n' +
      'Lima ras kucing yang paling direkomendasikan untuk pemula di apartemen antara lain: (1) British Shorthair yang tenang, mandiri, dan memiliki bulu pendek padat; (2) Russian Blue yang cerdas, jarang mengeong keras, serta ramah terhadap penderita alergi ringan; (3) Scottish Fold yang lembut dan suka menemani pemilik bersantai; (4) Devon Rex dengan bulu keriting tipis yang sangat minim rontok; dan (5) Ragdoll yang penyayang dan tidak terlalu hiperaktif.\n\n' +
      'Meski tinggal di ruang terbatas, pastikan tetap menyediakan cat tree vertikal, jendela berjaring pengaman, kotak pasir yang rutin dibersihkan, serta sesi bermain interaktif minimal 15 menit setiap hari agar kucing tidak stres.\n\n' +
      'Tertarik mengadopsi? Cek daftar kucing siap adopsi terverifikasi di kanal Adopsi TamanSatwa dan pastikan sudah berkonsultasi dengan pemilik atau shelter terlebih dahulu.',
    author: 'Raka Pratama',
    cover_url: 'images/articles/article-2.jpg',
    published_at: '2026-12-19T10:30:00.000Z',
    status: 'published',
    views_count: 1215
  },
  {
    id: 'art-03',
    slug: 'rahasia-monstera-philodendron-subur-berdaun-raksasa',
    category: 'tanaman',
    title: 'Rahasia Monstera & Philodendron Cepat Subur Berdaun Raksasa Tanpa Pupuk Mahal — Wajib Dicoba!',
    excerpt: 'Ingin daun Monstera cepat membelah lebar dan mengkilap? Kuncinya ada pada media tanam poros, cahaya tidak langsung, dan turus lembap.',
    content:
      'Banyak penghobi tanaman hias mengeluhkan Monstera atau Philodendron di rumah tumbuh lambat dengan ukuran daun yang terus mengecil. Padahal, solusinya tidak selalu pupuk impor yang mahal.\n\n' +
      'Pertama, gunakan media tanam super poros (chunky aroid mix) dari campuran sekam bakar, cocochip, perlite, dan sedikit kompos daun agar akar bernapas lega dan terhindar dari busuk akar. Kedua, pasang turus lumut (moss pole) yang dijaga kelembapannya—saat akar angin menempel kuat ke turus, tanaman akan menerima sinyal alami untuk memproduksi daun jauh lebih besar dan berfenestrasi sempurna.\n\n' +
      'Ketiga, letakkan di dekat jendela dengan cahaya terang tidak langsung selama 4–6 jam per hari. Terakhir, siram hanya ketika 2–3 cm media bagian atas terasa kering, lalu lap permukaan daun dengan kain lembap setiap pekan agar fotosintesis maksimal.\n\n' +
      'Dalam 4 hingga 8 minggu perawatan konsisten, tunas daun baru biasanya mulai tumbuh lebih kokoh, lebar, dan hijau pekat.',
    author: 'Sinta Wijaya',
    cover_url: 'images/articles/article-3.jpg',
    published_at: '2026-12-18T08:15:00.000Z',
    status: 'published',
    views_count: 1094
  },
  {
    id: 'art-04',
    slug: 'arti-anjing-menggonggong-tengah-malam-menurut-dokter-hewan',
    category: 'satwa',
    title: 'Kenapa Anjing Tiba-Tiba Menggonggong Tengah Malam? Ini 6 Arti Rahasia Bahasa Tubuhnya Menurut Dokter Hewan',
    excerpt: 'Jangan langsung panik saat anjing menggonggong di malam hari. Pahami 6 penyebab ilmiah mulai dari pendengaran ultrasonik hingga kecemasan.',
    content:
      'Suara gonggongan anjing di tengah malam sering kali dikaitkan dengan mitos, padahal dunia kedokteran hewan dan perilaku satwa memiliki penjelasan yang sangat logis.\n\n' +
      'Pendengaran anjing mampu menangkap frekuensi hingga 45.000 Hz—jauh melampaui manusia. Enam penyebab utamanya meliputi: (1) Mendengar suara halus dari luar rumah seperti kucing liar, tikus, atau kendaraan jauh; (2) Naluri protektif teritorial untuk memberi peringatan kepada pemilik; (3) Rasa cemas atau separation anxiety saat lampu dimatikan; (4) Energi berlebih yang belum tersalurkan di siang hari; (5) Kebutuhan buang air atau rasa lapar; dan (6) Ketidaknyamanan fisik seperti nyeri sendi pada anjing senior.\n\n' +
      'Perhatikan bahasa tubuhnya: telinga tegak dan ekor kaku menandakan kewaspadaan, sedangkan merengek sambil mondar-mandir mengarah pada stres atau kebutuhan biologis.\n\n' +
      'Biasakan jalan santai di sore hari, sediakan tempat tidur yang nyaman, serta periksakan ke dokter hewan jika gonggongan malam disertai perilaku gelisah yang tidak biasa.',
    author: 'drh. Bagus Santoso',
    cover_url: 'images/articles/article-4.jpg',
    published_at: '2026-12-17T14:00:00.000Z',
    status: 'published',
    views_count: 1640
  },
  {
    id: 'art-05',
    slug: 'cara-bikin-aquascape-mini-modal-100-ribuan-anti-lumut',
    category: 'aquascape',
    title: 'Cuma Modal Rp100 Ribuan! Begini Cara Bikin Aquascape Mini Anti Lumut yang Bikin Ikan Hias Betah',
    excerpt: 'Hobi aquascape tidak harus mahal. Panduan langkah demi langkah merakit nano tank rapi, low-tech, dan bebas alga untuk pemula.',
    content:
      'Aquascape mini (nano tank ukuran 20–30 cm) kini jadi favorit pekerja dan pelajar karena hemat ruang sekaligus menenangkan pikiran. Dengan perencanaan cerdas, Anda sudah bisa merakitnya mulai kisaran Rp100 ribuan.\n\n' +
      'Gunakan akuarium kaca kecil atau toples kaca bening tebal, pasir malang halus yang dicuci bersih, batu lava atau kayu rasamala mini, serta tanaman air low-tech yang tidak wajib CO2 seperti Anubias nana, Java Moss, dan Bucephalandra. Tambahkan lampu LED jepit 5–7 watt dengan durasi nyala cukup 6 jam per hari.\n\n' +
      'Rahasia utama agar aquascape tetap bening dan anti lumut adalah: jangan menaruh akuarium terkena sinar matahari langsung, rutin ganti air 30% seminggu sekali, beri pakan ikan secukupnya, serta tambahkan tim pembersih alami seperti udang Red Cherry atau keong tanduk.\n\n' +
      'Setelah siklus air stabil selama 7–10 hari, masukkan ikan kecil yang damai seperti Neon Tetra atau Rasbora agar ekosistem mini Anda tampil memukau.',
    author: 'Dimas Aditya',
    cover_url: 'images/articles/article-5.jpg',
    published_at: '2026-12-16T11:20:00.000Z',
    status: 'published',
    views_count: 1320
  },
  {
    id: 'art-06',
    slug: '5-kesalahan-sepele-memandikan-kucing-bikin-bulu-rontok-jamuran',
    category: 'perawatan',
    title: '5 Kesalahan Sepele Saat Memandikan Kucing yang Bikin Bulu Rontok Parah & Jamuran — Sering Tidak Disadari!',
    excerpt: 'Niat membuat kucing wangi malah berujung jamuran? Hindari 5 kesalahan umum saat grooming kucing di rumah ini.',
    content:
      'Memandikan kucing di rumah memang hemat, tetapi teknik yang keliru justru bisa merusak lapisan pelindung kulit (skin barrier) dan memicu jamur ringworm.\n\n' +
      'Lima kesalahan paling sering terjadi: (1) Menggunakan sampo manusia atau sampo bayi yang pH-nya tidak cocok untuk kulit kucing; (2) Menggunakan air terlalu dingin atau terlalu panas; (3) Membilas kurang bersih sehingga residu sabun memicu ketombe dan gatal; (4) Membiarkan bulu setengah lembap tanpa dikeringkan menyeluruh hingga ke akar—inilah pemicu utama jamur; dan (5) Terlalu sering memandikan kucing (lebih dari 2 kali sebulan tanpa indikasi medis).\n\n' +
      'Gunakan selalu sampo khusus kucing dengan air hangat suam-suam kuku, keringkan memakai handuk microfiber lalu blower bersuhu hangat rendah sampai benar-benar kering.\n\n' +
      'Bila kucing sulit ditangani atau sedang mengalami masalah kulit, manfaatkan layanan grooming profesional terdekat melalui direktori Pet Spot TamanSatwa.',
    author: 'drh. Nadia Larasati',
    cover_url: 'images/articles/article-6.jpg',
    published_at: '2026-12-15T09:45:00.000Z',
    status: 'published',
    views_count: 1510
  },
  {
    id: 'art-07',
    slug: '4-trik-ampuh-burung-kicau-macet-bunyi-kembali-gacor',
    category: 'satwa',
    title: 'Burung Kicau Mendadak Macet Bunyi? Lakukan 4 Trik Ampuh Ini Agar Kembali Gacor dalam Seminggu!',
    excerpt: 'Murai Batu, Lovebird, atau Kenari tiba-tiba membisu? Terapkan 4 pola rawatan harian ini untuk mengembalikan mental dan birahi kicaunya.',
    content:
      'Burung kicau yang mendadak macet bunyi biasanya dipicu oleh stres lingkungan, perubahan cuaca ekstrem, masa mabung yang kurang tuntas, atau ketidakseimbangan ekstra fooding (EF).\n\n' +
      'Empat langkah pemulihan yang terbukti efektif: (1) Embunkan burung pada pukul 05.30–06.30 WIB di udara segar pagi untuk merangsang naluri berkicau alami; (2) Atur jadwal mandi dan jemur ringan 30–45 menit saja agar burung tidak kelelahan; (3) Berikan pakan bernutrisi seimbang—tambah porsi jangkrik atau kroto segar secara terukur bagi burung pemakan serangga, atau sayur segar dan biji-bijian bersih bagi burung pemakan biji; dan (4) Isolasi sementara dengan kerodong di ruangan tenang sambil diperdengarkan suara masteran gemericik air bervolume pelan.\n\n' +
      'Hindari memindah-mindah sangkar secara mendadak atau menggantang terlalu dekat dengan burung lain yang lebih dominan sampai mentalnya kembali pulih.',
    author: 'Hendra Kurniawan',
    cover_url: 'images/articles/article-7.jpg',
    published_at: '2026-12-14T07:30:00.000Z',
    status: 'published',
    views_count: 980
  },
  {
    id: 'art-08',
    slug: '10-tanaman-hias-indoor-penghilang-bau-hewan-aman-untuk-anabul',
    category: 'tanaman',
    title: '10 Tanaman Hias Indoor Penghilang Bau Hewan Peliharaan yang Aman untuk Kucing & Anjing',
    excerpt: 'Rumah tetap segar bebas bau anabul sekaligus aman 100% jika daunnya tidak sengaja tergigit. Ini 10 pilihan tanaman indoor terbaik.',
    content:
      'Menjaga udara rumah tetap segar saat memelihara beberapa hewan peliharaan bisa dibantu secara alami lewat tanaman hias penyerap polutan yang berstatus non-toksik.\n\n' +
      'Sepuluh tanaman hias indoor aman bagi kucing dan anjing sekaligus penyegar ruangan adalah: (1) Spider Plant (Lili Paris), (2) Palem Kuning (Areca Palm), (3) Calathea Orbifolia, (4) Pakis Boston (Boston Fern), (5) Palem Parlor (Parlor Palm), (6) Peperomia Watermelon, (7) Maranta Prayer Plant, (8) Rosemary pot mini beraroma segar alami, (9) Kemangi atau Basil indoor, dan (10) Bambu Hoki palsu jenis Chamaedorea.\n\n' +
      'Letakkan tanaman-tanaman ini di dekat area ventilasi, ruang keluarga, atau sudut dekat litter box dengan pencahayaan cukup agar sirkulasi oksigen lebih optimal.\n\n' +
      'Selain mempercantik estetika rumah, kombinasi tanaman pet-safe dan pembersihan rutin membuat rumah terasa jauh lebih nyaman bagi seluruh anggota keluarga.',
    author: 'Sinta Wijaya',
    cover_url: 'images/articles/article-8.jpg',
    published_at: '2026-12-13T13:10:00.000Z',
    status: 'published',
    views_count: 1175
  },
  {
    id: 'art-09',
    slug: 'rincian-biaya-asli-memelihara-anjing-ras-kecil-per-bulan',
    category: 'adopsi',
    title: 'Wajib Tahu Sebelum Adopsi! Ini Rincian Biaya Asli Memelihara Anjing Ras Kecil per Bulan di Indonesia',
    excerpt: 'Sebelum membawa pulang Pomeranian atau Toy Poodle, hitung dulu estimasi biaya pakan, grooming, vaksin, dan dana darurat bulanannya.',
    content:
      'Mengadopsi anjing ras kecil seperti Pomeranian, Toy Poodle, Shih Tzu, atau Maltipoo adalah komitmen jangka panjang hingga 12–15 tahun. Memahami estimasi biaya sejak awal akan mencegah penyesalan di kemudian hari.\n\n' +
      'Secara rata-rata di kota besar Indonesia, pengeluaran rutin bulanan meliputi: (1) Pakan dry food & wet food berkualitas Rp250.000 – Rp550.000; (2) Snack, dental chew, dan vitamin Rp100.000 – Rp200.000; (3) Grooming 1–2 kali sebulan Rp150.000 – Rp350.000; (4) Pee pad, kantong kotoran, dan perawatan kebersihan Rp80.000 – Rp150.000; serta (5) Sisihan dana vaksin tahunan, obat cacing/kutu, dan dana medis darurat Rp200.000 – Rp300.000 per bulan.\n\n' +
      'Total estimasi realistisnya berada di kisaran Rp780.000 hingga Rp1.550.000 per bulan, belum termasuk biaya awal kandang, tali tuntun, dan perlengkapan mandi.\n\n' +
      'Dengan perencanaan finansial yang matang, anabul Anda akan tumbuh sehat, bahagia, dan terawat dengan maksimal.',
    author: 'Raka Pratama',
    cover_url: 'images/articles/article-9.jpg',
    published_at: '2026-12-12T15:00:00.000Z',
    status: 'published',
    views_count: 1430
  },
  {
    id: 'art-10',
    slug: 'penyebab-ikan-cupang-koi-cepat-mati-setelah-dibeli',
    category: 'aquascape',
    title: 'Ikan Cupang & Koi Cepat Mati Setelah Dibeli? Ternyata Ini Penyebab Utamanya yang Jarang Diketahui Pemula!',
    excerpt: 'Air terlihat bening belum tentu aman bagi ikan. Pelajari kesalahan aklimatisasi, klorin, dan sindrom akuarium baru agar ikan panjang umur.',
    content:
      'Banyak pemula kecewa ketika ikan Cupang atau Koi yang baru dibeli tampak lesu lalu mati hanya dalam hitungan hari. Padahal, penyebab terseringnya bukan karena ikannya lemah, melainkan kualitas air yang belum siap.\n\n' +
      'Penyebab nomor satu adalah New Tank Syndrome (lonjakan amonia beracun karena bakteri baik belum terbentuk di filter) serta kandungan klorin/kloramin pada air keran PDAM yang langsung dimasukkan tanpa pengendapan atau anti-klorin. Penyebab kedua adalah suhu dan pH shock karena ikan langsung dituang ke akuarium tanpa proses aklimatisasi.\n\n' +
      'Cara mengatasinya sangat mudah: endapkan air minimal 24 jam atau gunakan water conditioner, jalankan filter beberapa hari sebelum memasukkan ikan, lalu apungkan kantong plastik ikan di permukaan air selama 15–20 menit agar suhu menyamakan diri sebelum ikan dilepas perlahan.\n\n' +
      'Jangan lupa beri pakan secukupnya (habis dalam 2 menit) agar sisa pakan tidak membusuk dan meracuni air.',
    author: 'Dimas Aditya',
    cover_url: 'images/articles/article-10.jpg',
    published_at: '2026-12-11T10:00:00.000Z',
    status: 'published',
    views_count: 1290
  }
];

let tableReady = false;

function ensureArticlesTable() {
  const { sqlite } = getDatabaseBundle();
  if (tableReady) return sqlite;

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'satwa',
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'Redaksi TamanSatwa',
      cover_url TEXT NOT NULL DEFAULT 'images/articles/article-1.jpg',
      published_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      views_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_articles_status_pub ON articles(status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
  `);

  const countRow = sqlite.prepare('SELECT COUNT(*) as total FROM articles').get() as { total: number };
  if (countRow.total === 0) {
    const insert = sqlite.prepare(`
      INSERT INTO articles (
        id, slug, category, title, excerpt, content, author,
        cover_url, published_at, status, views_count, created_at, updated_at
      ) VALUES (
        @id, @slug, @category, @title, @excerpt, @content, @author,
        @cover_url, @published_at, @status, @views_count, @created_at, @updated_at
      )
    `);
    const now = new Date().toISOString();
    const tx = sqlite.transaction(() => {
      for (const item of SEED_ARTICLES) {
        insert.run({
          ...item,
          created_at: item.published_at || now,
          updated_at: item.published_at || now
        });
      }
    });
    tx();
  }

  tableReady = true;
  return sqlite;
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90) || `artikel-${Date.now()}`
  );
}

function mapRow(row: ArticleRow): ArticleItem {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    author: row.author,
    cover_url: row.cover_url,
    published_at: row.published_at,
    status: row.status,
    views_count: Number(row.views_count || 0),
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function listArticles(query: ArticleListQuery, publicOnly: boolean) {
  const sqlite = ensureArticlesTable();
  const page = query.page ?? 1;
  const pageSize = query.page_size ?? 20;
  const offset = (page - 1) * pageSize;

  const clauses: string[] = [];
  const params: Record<string, unknown> = {};

  if (publicOnly) {
    clauses.push("status = 'published'");
  } else if (query.status) {
    clauses.push('status = @status');
    params.status = query.status;
  }

  if (query.category) {
    clauses.push('category = @category');
    params.category = query.category;
  }

  let orderSql = 'ORDER BY published_at DESC, created_at DESC';
  if (query.q && query.q.trim()) {
    const qLower = query.q.trim().toLowerCase();
    clauses.push('(LOWER(title) LIKE @q OR LOWER(excerpt) LIKE @q OR LOWER(author) LIKE @q)');
    params.q = `%${qLower}%`;
    params.qExact = qLower;
    params.qPrefix = `${qLower}%`;
    params.qWord = `% ${qLower}%`;
    orderSql = `ORDER BY CASE
      WHEN LOWER(title) = @qExact THEN 0
      WHEN LOWER(title) LIKE @qPrefix THEN 1
      WHEN LOWER(title) LIKE @qWord THEN 2
      WHEN LOWER(title) LIKE @q THEN 3
      WHEN LOWER(author) LIKE @q THEN 4
      ELSE 5
    END, published_at DESC, created_at DESC`;
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const totalRow = sqlite.prepare(`SELECT COUNT(*) as total FROM articles ${whereSql}`).get(params) as {
    total: number;
  };
  const rows = sqlite
    .prepare(
      `SELECT * FROM articles ${whereSql} ${orderSql} LIMIT @limit OFFSET @offset`
    )
    .all({ ...params, limit: pageSize, offset }) as ArticleRow[];

  const total = totalRow.total;
  return {
    items: rows.map(mapRow),
    meta: {
      page,
      page_size: pageSize,
      total,
      total_pages: Math.max(1, Math.ceil(total / pageSize))
    }
  };
}

function getArticleDetail(idOrSlug: string, publicOnly: boolean): ArticleItem {
  const sqlite = ensureArticlesTable();
  const row = sqlite
    .prepare(
      `SELECT * FROM articles WHERE (id = @key OR slug = @key)${publicOnly ? " AND status = 'published'" : ''} LIMIT 1`
    )
    .get({ key: idOrSlug }) as ArticleRow | undefined;

  if (!row) {
    throw new AppError(404, 'ARTICLE_NOT_FOUND', 'Artikel tidak ditemukan.');
  }

  if (publicOnly) {
    sqlite.prepare('UPDATE articles SET views_count = views_count + 1 WHERE id = ?').run(row.id);
    row.views_count = Number(row.views_count || 0) + 1;
  }
  return mapRow(row);
}

function createArticle(input: CreateArticleRequest): ArticleItem {
  const sqlite = ensureArticlesTable();
  const now = new Date().toISOString();
  const id = `art-${crypto.randomUUID().slice(0, 8)}`;
  const baseSlug = slugify(input.title);
  const existing = sqlite.prepare('SELECT id FROM articles WHERE slug = ?').get(baseSlug);
  const slug = existing ? `${baseSlug}-${id.slice(-4)}` : baseSlug;

  const row: ArticleRow = {
    id,
    slug,
    category: input.category,
    title: input.title,
    excerpt: input.excerpt,
    content: input.content,
    author: input.author,
    cover_url: input.cover_url,
    published_at: input.published_at || now,
    status: input.status,
    views_count: 0,
    created_at: now,
    updated_at: now
  };

  sqlite
    .prepare(
      `INSERT INTO articles (
        id, slug, category, title, excerpt, content, author,
        cover_url, published_at, status, views_count, created_at, updated_at
      ) VALUES (
        @id, @slug, @category, @title, @excerpt, @content, @author,
        @cover_url, @published_at, @status, @views_count, @created_at, @updated_at
      )`
    )
    .run(row);

  return mapRow(row);
}

function updateArticle(id: string, input: UpdateArticleRequest): ArticleItem {
  const sqlite = ensureArticlesTable();
  const current = sqlite.prepare('SELECT * FROM articles WHERE id = ?').get(id) as ArticleRow | undefined;
  if (!current) {
    throw new AppError(404, 'ARTICLE_NOT_FOUND', 'Artikel tidak ditemukan.');
  }

  const now = new Date().toISOString();
  const next: ArticleRow = {
    ...current,
    category: input.category ?? current.category,
    title: input.title ?? current.title,
    excerpt: input.excerpt ?? current.excerpt,
    content: input.content ?? current.content,
    author: input.author ?? current.author,
    cover_url: input.cover_url ?? current.cover_url,
    published_at: input.published_at ?? current.published_at,
    status: input.status ?? current.status,
    updated_at: now
  };

  sqlite
    .prepare(
      `UPDATE articles SET
        category = @category,
        title = @title,
        excerpt = @excerpt,
        content = @content,
        author = @author,
        cover_url = @cover_url,
        published_at = @published_at,
        status = @status,
        updated_at = @updated_at
       WHERE id = @id`
    )
    .run(next);

  return mapRow(next);
}

function deleteArticle(id: string) {
  const sqlite = ensureArticlesTable();
  const current = sqlite.prepare('SELECT id FROM articles WHERE id = ?').get(id);
  if (!current) {
    throw new AppError(404, 'ARTICLE_NOT_FOUND', 'Artikel tidak ditemukan.');
  }
  sqlite.prepare('DELETE FROM articles WHERE id = ?').run(id);
  return { deleted: true, id };
}

export const articlesRouter = createModuleRouter();

const ArticleIdParamSchema = z.object({ id: z.string().min(1) });
const DeleteArticleResponseSchema = z.object({ deleted: z.boolean(), id: z.string() });

const publicListRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Articles'],
  summary: 'Daftar artikel terpublikasi untuk Storefront',
  request: { query: ArticleListQuerySchema },
  responses: {
    200: { description: 'Daftar artikel publik', content: { 'application/json': { schema: ArticleListResponseSchema } } }
  }
});

articlesRouter.openapi(publicListRoute, (c) => {
  return c.json(listArticles(c.req.valid('query'), true), 200);
});

const cmsListRoute = createRoute({
  method: 'get',
  path: '/cms',
  tags: ['Articles'],
  summary: 'Daftar seluruh artikel (published & draft) untuk CMS',
  middleware: [requireAuth(), requirePermission('events:read')] as const,
  request: { query: ArticleListQuerySchema },
  responses: {
    200: { description: 'Daftar artikel CMS', content: { 'application/json': { schema: ArticleListResponseSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

articlesRouter.openapi(cmsListRoute, (c) => {
  return c.json(listArticles(c.req.valid('query'), false), 200);
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Articles'],
  summary: 'Detail artikel berdasarkan ID atau slug',
  request: { params: ArticleIdParamSchema },
  responses: {
    200: { description: 'Detail artikel', content: { 'application/json': { schema: ArticleItemSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

articlesRouter.openapi(detailRoute, (c) => {
  const { id } = c.req.valid('param');
  return c.json(getArticleDetail(id, true), 200);
});

const createArticleRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Articles'],
  summary: 'Buat artikel baru (CMS)',
  middleware: [requireAuth(), requirePermission('events:write')] as const,
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: CreateArticleRequestSchema } }
    }
  },
  responses: {
    201: { description: 'Artikel dibuat', content: { 'application/json': { schema: ArticleItemSchema } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

articlesRouter.openapi(createArticleRoute, (c) => {
  const actor = c.get('actor');
  const created = createArticle(c.req.valid('json'));
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'articles.create',
    resource_type: 'article',
    resource_id: created.id,
    after_state: created,
    request_id: c.get('requestId')
  });
  return c.json(created, 201);
});

const updateArticleRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Articles'],
  summary: 'Perbarui artikel (CMS)',
  middleware: [requireAuth(), requirePermission('events:write')] as const,
  request: {
    params: ArticleIdParamSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: UpdateArticleRequestSchema } }
    }
  },
  responses: {
    200: { description: 'Artikel diperbarui', content: { 'application/json': { schema: ArticleItemSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

articlesRouter.openapi(updateArticleRoute, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const updated = updateArticle(id, c.req.valid('json'));
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'articles.update',
    resource_type: 'article',
    resource_id: updated.id,
    after_state: updated,
    request_id: c.get('requestId')
  });
  return c.json(updated, 200);
});

const deleteArticleRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Articles'],
  summary: 'Hapus artikel (CMS)',
  middleware: [requireAuth(), requirePermission('events:write')] as const,
  request: { params: ArticleIdParamSchema },
  responses: {
    200: { description: 'Artikel dihapus', content: { 'application/json': { schema: DeleteArticleResponseSchema } } },
    404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
  }
});

articlesRouter.openapi(deleteArticleRoute, (c) => {
  const actor = c.get('actor');
  const { id } = c.req.valid('param');
  const result = deleteArticle(id);
  recordAuditLog({
    actor_user_id: actor?.sub,
    actor_email: actor?.email,
    action: 'articles.delete',
    resource_type: 'article',
    resource_id: id,
    request_id: c.get('requestId')
  });
  return c.json(result, 200);
});
