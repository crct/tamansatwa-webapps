import { createRoute, z } from '@hono/zod-openapi';
import { getDatabaseBundle } from '@/infra/database.js';
import { createModuleRouter } from '@/infra/openapi.js';

const SearchTypeEnum = z.enum(['all', 'listings', 'products', 'petspots', 'events', 'articles']);
const SearchSortEnum = z.enum(['relevance', 'newest', 'price_asc', 'price_desc']);

const SearchQuerySchema = z.object({
  q: z.string().optional().default(''),
  type: SearchTypeEnum.optional().default('all'),
  category: z.string().optional(),
  city: z.string().optional(),
  min_price: z.coerce.number().nonnegative().optional(),
  max_price: z.coerce.number().nonnegative().optional(),
  sort: SearchSortEnum.optional().default('relevance'),
  page: z.coerce.number().int().min(1).optional().default(1),
  page_size: z.coerce.number().int().min(1).max(50).optional().default(20)
});

const SearchResultItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  kind: z.enum(['listing', 'product', 'petspot', 'event', 'article']),
  title: z.string(),
  subtitle: z.string(),
  category: z.string(),
  sub_category: z.string(),
  location: z.string(),
  price: z.number().nullable(),
  image_url: z.string(),
  badge: z.string(),
  meta: z.string(),
  url: z.string(),
  created_at: z.string(),
  extra: z.record(z.unknown()).optional()
});

const SearchResponseSchema = z.object({
  q: z.string(),
  type: SearchTypeEnum,
  sort: SearchSortEnum,
  page: z.number(),
  page_size: z.number(),
  total: z.number(),
  counts: z.object({
    all: z.number(),
    listings: z.number(),
    products: z.number(),
    petspots: z.number(),
    events: z.number(),
    articles: z.number()
  }),
  items: z.array(SearchResultItemSchema)
});

type SearchResultItem = z.infer<typeof SearchResultItemSchema>;

function scoreRelevance(text: string, title: string, query: string): number {
  if (!query) return 0;
  const q = query.toLowerCase();
  const t = title.toLowerCase();
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.includes(q)) return 60;
  if (text.toLowerCase().includes(q)) return 30;
  const tokens = q.split(/\s+/).filter(Boolean);
  let hits = 0;
  for (const tok of tokens) {
    if (t.includes(tok)) hits += 20;
    else if (text.toLowerCase().includes(tok)) hits += 10;
  }
  return hits;
}

function buildLikeClauses(columns: string[], tokens: string[]) {
  if (!tokens.length) return { sql: '1 = 1', params: [] as string[] };
  const parts: string[] = [];
  const params: string[] = [];
  for (const tok of tokens) {
    const pattern = `%${tok}%`;
    const orGroup = columns.map((col) => `LOWER(COALESCE(${col}, '')) LIKE ?`).join(' OR ');
    parts.push(`(${orGroup})`);
    for (let i = 0; i < columns.length; i += 1) {
      params.push(pattern);
    }
  }
  return { sql: parts.join(' AND '), params };
}

function parseCategoryList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export const searchRouter = createModuleRouter();

const searchRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Search'],
  summary: 'Pencarian terpadu lintas Iklan, Produk, Pet Spot, Event, dan Artikel',
  request: {
    query: SearchQuerySchema
  },
  responses: {
    200: {
      description: 'Hasil pencarian terpadu',
      content: {
        'application/json': {
          schema: SearchResponseSchema
        }
      }
    }
  }
});

searchRouter.openapi(searchRoute, (c) => {
  const query = c.req.valid('query');
  const q = (query.q || '').trim();
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  const categories = parseCategoryList(query.category);
  const cityFilter = (query.city || '').trim().toLowerCase();
  const minPrice = typeof query.min_price === 'number' ? query.min_price : null;
  const maxPrice = typeof query.max_price === 'number' ? query.max_price : null;
  const sqlite = getDatabaseBundle().sqlite;

  // 1. Listings
  const listingFilter = buildLikeClauses(
    ['title', 'description', 'location', 'category', 'sub_category', 'seller_name'],
    tokens
  );
  const listingRows = sqlite
    .prepare(
      `SELECT id, slug, category, sub_category, title, description, image_url, location, price, seller_name, likes_count, created_at
       FROM listings
       WHERE status = 'active' AND deleted_at IS NULL AND ${listingFilter.sql}
       ORDER BY created_at DESC
       LIMIT 200`
    )
    .all(...listingFilter.params) as Array<Record<string, unknown>>;

  const listingItems: Array<SearchResultItem & { _score: number }> = listingRows
    .filter((r) => {
      if (categories.length) {
        const cat = String(r.category || '').toLowerCase();
        const sub = String(r.sub_category || '').toLowerCase();
        if (!categories.some((cItem) => cat.includes(cItem) || sub.includes(cItem))) return false;
      }
      if (cityFilter && cityFilter !== 'nearby') {
        if (!String(r.location || '').toLowerCase().includes(cityFilter)) return false;
      }
      const price = Number(r.price || 0);
      if (minPrice !== null && price < minPrice) return false;
      if (maxPrice !== null && price > maxPrice) return false;
      return true;
    })
    .map((r) => {
      const title = String(r.title || '');
      const desc = String(r.description || '');
      return {
        id: String(r.id),
        slug: String(r.slug || r.id),
        kind: 'listing',
        title,
        subtitle: desc.slice(0, 120),
        category: String(r.category || ''),
        sub_category: String(r.sub_category || ''),
        location: String(r.location || 'Indonesia'),
        price: Number(r.price || 0),
        image_url: String(r.image_url || 'images/cat-persia.jpg'),
        badge: String(r.sub_category || r.category || 'Iklan'),
        meta: String(r.seller_name || 'Penjual'),
        url: `/iklan/${encodeURIComponent(String(r.slug || r.id))}`,
        created_at: String(r.created_at || ''),
        extra: { likes_count: Number(r.likes_count || 0) },
        _score: scoreRelevance(`${title} ${desc} ${r.location} ${r.sub_category}`, title, q)
      };
    });

  // 2. Products
  const productFilter = buildLikeClauses(
    ['title', 'description', 'location', 'sub_category', 'unit_label'],
    tokens
  );
  const productRows = sqlite
    .prepare(
      `SELECT id, slug, sub_category, title, description, image_url, unit_label, location, price, stock, likes_count, created_at
       FROM products
       WHERE is_active = 1 AND deleted_at IS NULL AND ${productFilter.sql}
       ORDER BY created_at DESC
       LIMIT 200`
    )
    .all(...productFilter.params) as Array<Record<string, unknown>>;

  const productItems: Array<SearchResultItem & { _score: number }> = productRows
    .filter((r) => {
      if (categories.length) {
        const sub = String(r.sub_category || '').toLowerCase();
        const title = String(r.title || '').toLowerCase();
        if (!categories.some((cItem) => sub.includes(cItem) || title.includes(cItem) || cItem === 'supply')) {
          return false;
        }
      }
      if (cityFilter && cityFilter !== 'nearby') {
        if (!String(r.location || '').toLowerCase().includes(cityFilter)) return false;
      }
      const price = Number(r.price || 0);
      if (minPrice !== null && price < minPrice) return false;
      if (maxPrice !== null && price > maxPrice) return false;
      return true;
    })
    .map((r) => {
      const title = String(r.title || '');
      const desc = String(r.description || '');
      return {
        id: String(r.id),
        slug: String(r.slug || r.id),
        kind: 'product',
        title,
        subtitle: desc.slice(0, 120),
        category: 'produk',
        sub_category: String(r.sub_category || 'Produk Toko'),
        location: String(r.location || 'Indonesia'),
        price: Number(r.price || 0),
        image_url: String(r.image_url || 'images/cat-supply.jpg'),
        badge: 'Produk',
        meta: String(r.unit_label || 'Stok tersedia'),
        url: `/produk/${encodeURIComponent(String(r.slug || r.id))}`,
        created_at: String(r.created_at || ''),
        extra: { stock: Number(r.stock || 0), likes_count: Number(r.likes_count || 0) },
        _score: scoreRelevance(`${title} ${desc} ${r.sub_category}`, title, q)
      };
    });

  // 3. Petspots
  const petspotFilter = buildLikeClauses(
    ['name', 'description', 'city', 'address', 'spot_type', 'animal_types_json'],
    tokens
  );
  const petspotRows = sqlite
    .prepare(
      `SELECT id, slug, spot_type, name, city, address, open_time, close_time, is_24_hours, animal_types_json, description, image_url, is_verified, created_at
       FROM petspots
       WHERE status = 'approved' AND deleted_at IS NULL AND ${petspotFilter.sql}
       ORDER BY is_verified DESC, created_at DESC
       LIMIT 200`
    )
    .all(...petspotFilter.params) as Array<Record<string, unknown>>;

  const petspotItems: Array<SearchResultItem & { _score: number }> = petspotRows
    .filter((r) => {
      if (categories.length) {
        const spot = String(r.spot_type || '').toLowerCase();
        const animals = String(r.animal_types_json || '').toLowerCase();
        const name = String(r.name || '').toLowerCase();
        if (!categories.some((cItem) => spot.includes(cItem) || animals.includes(cItem) || name.includes(cItem))) {
          return false;
        }
      }
      if (cityFilter && cityFilter !== 'nearby') {
        const city = String(r.city || '').toLowerCase();
        const addr = String(r.address || '').toLowerCase();
        if (!city.includes(cityFilter) && !addr.includes(cityFilter)) return false;
      }
      return true;
    })
    .map((r) => {
      const title = String(r.name || '');
      const desc = String(r.description || '');
      const hours = Number(r.is_24_hours) === 1 ? 'Buka 24 Jam' : `${r.open_time || '08:00'} - ${r.close_time || '20:00'}`;
      return {
        id: String(r.id),
        slug: String(r.slug || r.id),
        kind: 'petspot',
        title,
        subtitle: desc.slice(0, 120),
        category: String(r.spot_type || 'petspot'),
        sub_category: String(r.spot_type || 'Pet Spot'),
        location: String(r.city || r.address || 'Indonesia'),
        price: null,
        image_url: String(r.image_url || ''),
        badge: 'Pet Spot',
        meta: hours,
        url: `/petspot/${encodeURIComponent(String(r.slug || r.id))}`,
        created_at: String(r.created_at || ''),
        extra: {
          spot_type: String(r.spot_type || ''),
          is_verified: Number(r.is_verified || 0) === 1
        },
        _score: scoreRelevance(`${title} ${desc} ${r.city} ${r.spot_type}`, title, q)
      };
    });

  // 4. Events
  const eventFilter = buildLikeClauses(
    ['title', 'description', 'city', 'venue_address', 'organizer', 'category'],
    tokens
  );
  const eventRows = sqlite
    .prepare(
      `SELECT id, slug, category, title, organizer, city, venue_address, start_date, end_date, ticket_price, banner_url, description, created_at
       FROM events
       WHERE status = 'published' AND deleted_at IS NULL AND ${eventFilter.sql}
       ORDER BY start_date ASC
       LIMIT 100`
    )
    .all(...eventFilter.params) as Array<Record<string, unknown>>;

  const eventItems: Array<SearchResultItem & { _score: number }> = eventRows
    .filter((r) => {
      if (cityFilter && cityFilter !== 'nearby') {
        if (!String(r.city || '').toLowerCase().includes(cityFilter)) return false;
      }
      const price = Number(r.ticket_price || 0);
      if (minPrice !== null && price < minPrice) return false;
      if (maxPrice !== null && price > maxPrice) return false;
      return true;
    })
    .map((r) => {
      const title = String(r.title || '');
      const desc = String(r.description || '');
      const ticketPrice = Number(r.ticket_price || 0);
      return {
        id: String(r.id),
        slug: String(r.slug || r.id),
        kind: 'event',
        title,
        subtitle: desc.slice(0, 120),
        category: String(r.category || 'event'),
        sub_category: 'Event',
        location: String(r.city || r.venue_address || 'Indonesia'),
        price: ticketPrice,
        image_url: String(r.banner_url || 'images/banner-kategori-1.jpg'),
        badge: 'Event',
        meta: String(r.start_date || '').slice(0, 10),
        url: `/event/${encodeURIComponent(String(r.slug || r.id))}`,
        created_at: String(r.created_at || ''),
        extra: { organizer: String(r.organizer || '') },
        _score: scoreRelevance(`${title} ${desc} ${r.city} ${r.organizer}`, title, q)
      };
    });

  // 5. Articles
  const articleFilter = buildLikeClauses(
    ['title', 'excerpt', 'content', 'author', 'category'],
    tokens
  );
  let articleRows: Array<Record<string, unknown>> = [];
  try {
    articleRows = sqlite
      .prepare(
        `SELECT id, slug, category, title, excerpt, author, cover_url, published_at, created_at
         FROM articles
         WHERE status = 'published' AND ${articleFilter.sql}
         ORDER BY published_at DESC
         LIMIT 100`
      )
      .all(...articleFilter.params) as Array<Record<string, unknown>>;
  } catch {
    articleRows = [];
  }

  const articleItems: Array<SearchResultItem & { _score: number }> = articleRows.map((r) => {
    const title = String(r.title || '');
    const excerpt = String(r.excerpt || '');
    const slug = String(r.slug || r.id);
    return {
      id: String(r.id),
      slug,
      kind: 'article',
      title,
      subtitle: excerpt.slice(0, 120),
      category: String(r.category || 'artikel'),
      sub_category: 'Artikel',
      location: 'Artikel & Berita',
      price: null,
      image_url: String(r.cover_url || 'images/articles/article-1.jpg'),
      badge: 'Artikel',
      meta: String(r.published_at || '').slice(0, 10),
      url: `/artikel/${encodeURIComponent(slug)}`,
      created_at: String(r.published_at || r.created_at || ''),
      extra: { author: String(r.author || '') },
      _score: scoreRelevance(`${title} ${excerpt} ${r.category}`, title, q)
    };
  });

  const counts = {
    all:
      listingItems.length +
      productItems.length +
      petspotItems.length +
      eventItems.length +
      articleItems.length,
    listings: listingItems.length,
    products: productItems.length,
    petspots: petspotItems.length,
    events: eventItems.length,
    articles: articleItems.length
  };

  let combined: Array<SearchResultItem & { _score: number }> = [];
  if (query.type === 'listings') combined = listingItems;
  else if (query.type === 'products') combined = productItems;
  else if (query.type === 'petspots') combined = petspotItems;
  else if (query.type === 'events') combined = eventItems;
  else if (query.type === 'articles') combined = articleItems;
  else {
    combined = [...listingItems, ...productItems, ...petspotItems, ...eventItems, ...articleItems];
  }

  combined.sort((a, b) => {
    if (query.sort === 'price_asc') {
      const pa = a.price === null ? Number.MAX_SAFE_INTEGER : a.price;
      const pb = b.price === null ? Number.MAX_SAFE_INTEGER : b.price;
      return pa - pb;
    }
    if (query.sort === 'price_desc') {
      const pa = a.price === null ? -1 : a.price;
      const pb = b.price === null ? -1 : b.price;
      return pb - pa;
    }
    if (query.sort === 'newest') {
      return String(b.created_at).localeCompare(String(a.created_at));
    }
    if (b._score !== a._score) return b._score - a._score;
    return String(b.created_at).localeCompare(String(a.created_at));
  });

  const total = combined.length;
  const start = (query.page - 1) * query.page_size;
  const paged = combined.slice(start, start + query.page_size).map(({ _score, ...rest }) => rest);

  return c.json(
    {
      q,
      type: query.type,
      sort: query.sort,
      page: query.page,
      page_size: query.page_size,
      total,
      counts,
      items: paged
    },
    200
  );
});
