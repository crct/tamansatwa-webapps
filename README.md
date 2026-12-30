# TAMANSATWA Monorepo (Storefront + CMS Vue 3 + Hono SQLite API)

Monorepo `pnpm` workspace yang menggabungkan **Storefront TAMANSATWA**, **CMS Admin (Vue 3 + Vite)**, **Backend API (Hono + Drizzle ORM + SQLite)**, serta **Kontrak Skema Bersama (`@tamansatwa/shared`)** sesuai standar [vue-hono-rules/rules.md](./vue-hono-rules/rules.md).

## Struktur Monorepo

```text
apps/
  api/          # Hono + TypeScript + Drizzle ORM + better-sqlite3 + OpenAPI (/v1/*)
  web/          # CMS Admin — Vue 3 + Vite + Pinia + TanStack Query + RemixIcon + Poppins lokal
  storefront/   # Storefront TAMANSATWA (HTML/CSS/JS + client ts-api.js + proxy API /v1)
packages/
  shared/       # @tamansatwa/shared — skema Zod, RBAC permissions & tipe TypeScript (snake_case)
```

## Modul CMS & Endpoint API (`/v1/*`)

| Modul CMS | Route CMS | Endpoint Backend | Sinkronisasi Storefront |
| --- | --- | --- | --- |
| **Dashboard** | `/dashboard` | `GET /v1/dashboard/summary` | Ringkasan omzet, pesanan & katalog |
| **Produk Toko** | `/products` | `/v1/products` | `toko.html`, `produk-detail.html` |
| **Pesanan Toko** | `/orders` | `/v1/orders` | `payment-*.html`, `mytransaction.html`, `transaksi-toko.html` |
| **Transaksi Rekber** | `/escrows` | `/v1/escrows` | `transaksi-rekber.html?code=TRX-RKB-...` |
| **Marketplace** | `/listings` | `/v1/listings` | `index.html`, `kategori-*.html`, `iklan-detail.html` |
| **Pet Spot & Bisnis** | `/petspots` | `/v1/petspots` | `petspot.html`, `daftar-petspot.html` |
| **Event & Expo** | `/events` | `/v1/events` | `event.html`, `event-detail.html` |
| **User & Seller** | `/users` | `/v1/users` | Akun admin, staf & Verified Seller |
| **Master Kategori** | `/categories` | `/v1/categories` | Kategori marketplace & subkategori toko |
| **Banner Promo** | `/banners` | `/v1/banners` | Slider hero & promo `index.html` |
| **Broadcast Notifikasi** | `/notifications` | `/v1/notifications` | `notification.html` |
| **Laporan & CS** | `/reports` | `/v1/reports` | Tiket bantuan & laporan iklan |
| **Pengaturan Toko** | `/settings` | `/v1/settings` | Rekening/QRIS, ongkir & `tentang-aplikasi.html` |
| **Audit Log** | `/audit-logs` | `GET /v1/audit-logs` | Jejak audit mutasi dengan redaksi sensitif |

## Prasyarat & Setup Awal

- **Node.js** `>= 20.0.0` (teruji di Node `v22.20.0`)
- **pnpm** `9.x` (`npx pnpm@9.15.4` atau `corepack enable`)

```bash
# 1. Install seluruh dependensi workspace
npx pnpm@9.15.4 install

# 2. Salin konfigurasi environment
cp .env.example .env

# 3. Jalankan migrasi SQLite versioned (0001–0004) & seed demo idempotent
npx pnpm@9.15.4 db:migrate
npx pnpm@9.15.4 db:seed
```

## Akun Demo CMS (Hasil Seed)

- **Super Admin** (akses penuh): `admin@tamansatwa.id` / `Admin123!`
- **Staff Viewer** (akses baca): `staff@tamansatwa.id` / `Staff123!`

## Menjalankan Layanan Development & Daftar Port

| Layanan | Perintah | URL / Port |
| --- | --- | --- |
| **Semua Layanan Sekaligus** | `npx pnpm@9.15.4 dev` | `3001`, `5173`, `5500` |
| **Hono API + Swagger UI** | `npx pnpm@9.15.4 dev:api` | `http://127.0.0.1:3001` (`http://127.0.0.1:3001/v1/docs`) |
| **CMS Admin (Vue 3)** | `npx pnpm@9.15.4 dev:web` | `http://127.0.0.1:5173` |
| **Storefront TAMANSATWA** | `npx pnpm@9.15.4 dev:storefront` | `http://127.0.0.1:5500` (atau Live Server `/apps/storefront/`) |

## Testing, Typecheck & Build

```bash
npx pnpm@9.15.4 typecheck
npx pnpm@9.15.4 test
npx pnpm@9.15.4 build
```
