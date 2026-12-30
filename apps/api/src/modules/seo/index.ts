import { Hono } from 'hono';
import { and, desc, eq, isNull, ne } from 'drizzle-orm';
import {
  eventsTable,
  listingsTable,
  petspotsTable,
  productsTable
} from '@/db/schema.js';
import { getDatabaseBundle } from '@/infra/database.js';
import { getStoreSettings } from '@/modules/settings/index.js';

function baseCanonical(raw: string): string {
  return String(raw || 'https://tamansatwa.id').trim().replace(/\/+$/, '');
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const seoRouter = new Hono();

seoRouter.get('/robots.txt', (c) => {
  const settings = getStoreSettings();
  const base = baseCanonical(settings.seo_canonical_url);
  const privateDisallow = [
    'Disallow: /chat.html',
    'Disallow: /chat-detail.html',
    'Disallow: /edit-profil.html',
    'Disallow: /mytransaction.html',
    'Disallow: /keranjang.html',
    'Disallow: /payment.html',
    'Disallow: /payment-qris.html',
    'Disallow: /payment-ewallet.html',
    'Disallow: /payment-transfer.html',
    'Disallow: /login-register.html'
  ].join('\n');

  const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'Google-Extended', 'PerplexityBot', 'ClaudeBot', 'anthropic-ai'];
  const aiBlock = aiBots
    .map((bot) => `User-agent: ${bot}\n${settings.seo_allow_ai_crawlers ? 'Allow: /' : 'Disallow: /'}\n${privateDisallow}`)
    .join('\n\n');

  const body = [
    `# ${settings.seo_site_title}`,
    'User-agent: *',
    'Allow: /',
    privateDisallow,
    '',
    aiBlock,
    '',
    `Sitemap: ${base}/sitemap.xml`,
    `# AI Discovery: ${base}/llms.txt`
  ].join('\n');

  return c.text(body, 200, { 'Content-Type': 'text/plain; charset=utf-8' });
});

seoRouter.get('/llms.txt', (c) => {
  const settings = getStoreSettings();
  const base = baseCanonical(settings.seo_canonical_url);
  const { db } = getDatabaseBundle();

  const topProducts = db
    .select({ id: productsTable.id, slug: productsTable.slug, title: productsTable.title, price: productsTable.price })
    .from(productsTable)
    .where(and(eq(productsTable.is_active, 1), isNull(productsTable.deleted_at)))
    .orderBy(desc(productsTable.created_at))
    .limit(12)
    .all();

  const topListings = db
    .select({ id: listingsTable.id, slug: listingsTable.slug, title: listingsTable.title, price: listingsTable.price })
    .from(listingsTable)
    .where(and(eq(listingsTable.status, 'active'), isNull(listingsTable.deleted_at), isNull(listingsTable.user_dismissed_at)))
    .orderBy(desc(listingsTable.created_at))
    .limit(12)
    .all();

  const topPetspots = db
    .select({ id: petspotsTable.id, slug: petspotsTable.slug, name: petspotsTable.name, city: petspotsTable.city })
    .from(petspotsTable)
    .where(and(eq(petspotsTable.status, 'approved'), isNull(petspotsTable.deleted_at)))
    .limit(10)
    .all();

  const lines = [
    `# ${settings.seo_site_title}`,
    '',
    `> ${settings.seo_meta_description}`,
    '',
    settings.seo_llms_summary,
    '',
    '## Halaman Utama',
    `- [Beranda TamanSatwa](${base}/index.html): ${settings.seo_tagline}`,
    `- [Toko Kebutuhan Hewan & Tanaman](${base}/toko.html): Pakan kucing, pakan anjing, shampoo, pasir kucing, vitamin, aksesoris, dan mainan`,
    `- [Kategori Bursa](${base}/kategori.html): Kucing, Anjing, Ikan Hias, Burung, Tanaman Hias, dan kebutuhan flora & fauna`,
    `- [Direktori PetSpot](${base}/petspot.html): Pet Shop, Klinik Hewan, Grooming, Pet Park, dan Pet Cafe`,
    `- [Event & Komunitas](${base}/event.html): Pameran, kontes, dan event flora & fauna di Indonesia`,
    `- [Artikel & Berita](${base}/artikel.html): Panduan perawatan hewan, adopsi, dan tanaman hias`,
    '',
    '## Produk Toko Populer',
    ...topProducts.map((p) => `- [${p.title}](${base}/produk/${encodeURIComponent(p.slug || p.id)}): Rp ${Number(p.price || 0).toLocaleString('id-ID')}`),
    '',
    '## Iklan Bursa Terbaru',
    ...topListings.map((l) => `- [${l.title}](${base}/iklan/${encodeURIComponent(l.slug || l.id)}): Rp ${Number(l.price || 0).toLocaleString('id-ID')}`),
    '',
    '## Direktori PetSpot Terverifikasi',
    ...topPetspots.map((s) => `- [${s.name}](${base}/petspot/${encodeURIComponent(s.slug || s.id)}) (${s.city})`),
    '',
    '## Kontak Resmi',
    `- Website: ${base}`,
    `- Email: ${settings.email_cs}`,
    `- WhatsApp CS: ${settings.whatsapp_cs}`,
    `- Alamat Toko: ${settings.store_address}`
  ];

  return c.text(lines.join('\n'), 200, { 'Content-Type': 'text/plain; charset=utf-8' });
});

seoRouter.get('/sitemap.xml', (c) => {
  const settings = getStoreSettings();
  const base = baseCanonical(settings.seo_canonical_url);
  const { db } = getDatabaseBundle();
  const today = new Date().toISOString().slice(0, 10);

  const staticPages = [
    { path: '/index.html', priority: '1.0', changefreq: 'daily' },
    { path: '/toko.html', priority: '0.9', changefreq: 'daily' },
    { path: '/kategori.html', priority: '0.8', changefreq: 'weekly' },
    { path: '/petspot.html', priority: '0.8', changefreq: 'weekly' },
    { path: '/event.html', priority: '0.7', changefreq: 'weekly' },
    { path: '/artikel.html', priority: '0.8', changefreq: 'daily' },
    { path: '/tentang-aplikasi.html', priority: '0.5', changefreq: 'monthly' }
  ];

  const products = db
    .select({ id: productsTable.id, slug: productsTable.slug, updated_at: productsTable.updated_at })
    .from(productsTable)
    .where(and(eq(productsTable.is_active, 1), isNull(productsTable.deleted_at)))
    .all();

  const listings = db
    .select({ id: listingsTable.id, slug: listingsTable.slug, updated_at: listingsTable.updated_at })
    .from(listingsTable)
    .where(and(eq(listingsTable.status, 'active'), isNull(listingsTable.deleted_at), isNull(listingsTable.user_dismissed_at)))
    .all();

  const petspots = db
    .select({ id: petspotsTable.id, slug: petspotsTable.slug, updated_at: petspotsTable.updated_at })
    .from(petspotsTable)
    .where(and(eq(petspotsTable.status, 'approved'), isNull(petspotsTable.deleted_at)))
    .all();

  const events = db
    .select({ id: eventsTable.id, slug: eventsTable.slug, updated_at: eventsTable.updated_at })
    .from(eventsTable)
    .where(and(eq(eventsTable.status, 'published'), isNull(eventsTable.deleted_at)))
    .all();

  let articles: Array<{ id: string; slug: string; updated_at: string }> = [];
  try {
    articles = getDatabaseBundle().sqlite
      .prepare("SELECT id, slug, updated_at FROM articles WHERE status = 'published'")
      .all() as Array<{ id: string; slug: string; updated_at: string }>;
  } catch {
    articles = [];
  }

  const urls: string[] = [];
  for (const p of staticPages) {
    urls.push(
      `  <url><loc>${escapeXml(base + p.path)}</loc><lastmod>${today}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`
    );
  }
  for (const p of products) {
    urls.push(
      `  <url><loc>${escapeXml(`${base}/produk/${encodeURIComponent(p.slug || p.id)}`)}</loc><lastmod>${(p.updated_at || today).slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
    );
  }
  for (const l of listings) {
    urls.push(
      `  <url><loc>${escapeXml(`${base}/iklan/${encodeURIComponent(l.slug || l.id)}`)}</loc><lastmod>${(l.updated_at || today).slice(0, 10)}</lastmod><changefreq>daily</changefreq><priority>0.7</priority></url>`
    );
  }
  for (const s of petspots) {
    urls.push(
      `  <url><loc>${escapeXml(`${base}/petspot/${encodeURIComponent(s.slug || s.id)}`)}</loc><lastmod>${(s.updated_at || today).slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`
    );
  }
  for (const e of events) {
    urls.push(
      `  <url><loc>${escapeXml(`${base}/event/${encodeURIComponent(e.slug || e.id)}`)}</loc><lastmod>${(e.updated_at || today).slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>0.6</priority></url>`
    );
  }
  for (const a of articles) {
    urls.push(
      `  <url><loc>${escapeXml(`${base}/artikel/${encodeURIComponent(a.slug || a.id)}`)}</loc><lastmod>${(a.updated_at || today).slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`
    );
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>'
  ].join('\n');

  return c.text(xml, 200, { 'Content-Type': 'application/xml; charset=utf-8' });
});
