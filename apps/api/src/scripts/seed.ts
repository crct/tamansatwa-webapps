import { PERMISSION_CODES, type PermissionCode } from '@tamansatwa/shared';
import {
  bannersTable,
  categoriesTable,
  chatMessagesTable,
  chatThreadsTable,
  escrowsTable,
  eventsTable,
  listingsTable,
  notificationsTable,
  orderItemsTable,
  ordersTable,
  orderTimelineTable,
  permissionsTable,
  petspotsTable,
  productsTable,
  reportsTable,
  rolePermissionsTable,
  rolesTable,
  storeSettingsTable,
  usersTable
} from '../db/schema.js';
import { hashPassword } from '../infra/auth-tokens.js';
import {
  closeDatabaseBundle,
  getDatabaseBundle,
  runMigrations,
  type DrizzleDb
} from '../infra/database.js';
import { getLogger } from '../infra/logger.js';
import { SEED_LISTINGS, SEED_PRODUCTS } from './seed-data.js';
import { SEED_ESCROWS, SEED_EVENTS, SEED_PETSPOTS } from './seed-batch1-data.js';
import { SEED_BANNERS, SEED_CATEGORIES } from './seed-batch2-data.js';
import { SEED_NOTIFICATIONS, SEED_REPORTS } from './seed-batch3-data.js';
import { DEFAULT_STORE_SETTINGS } from '../modules/settings/index.js';

const VIEWER_PERMISSIONS: PermissionCode[] = [
  'dashboard:read',
  'products:read',
  'orders:read',
  'listings:read',
  'escrows:read',
  'petspots:read',
  'events:read',
  'users:read',
  'categories:read',
  'banners:read',
  'notifications:read',
  'reports:read',
  'chats:read',
  'settings:read'
];

const SELLER_MEMBER_PERMISSIONS: PermissionCode[] = [
  'listings:read',
  'listings:write',
  'escrows:read',
  'chats:read',
  'chats:write'
];

export async function seedDatabase(db: DrizzleDb): Promise<void> {
  const now = new Date().toISOString();

  db.insert(rolesTable)
    .values([
      { code: 'super_admin', name: 'Super Admin', description: 'Akses penuh seluruh modul CMS', created_at: now },
      { code: 'staff_viewer', name: 'Staff Viewer', description: 'Akses baca operasional toko', created_at: now },
      { code: 'seller_member', name: 'Seller & Member', description: 'Pengguna & penjual terdaftar Storefront', created_at: now }
    ])
    .onConflictDoNothing()
    .run();

  for (const code of PERMISSION_CODES) {
    db.insert(permissionsTable)
      .values({ code, description: `Izin untuk ${code}` })
      .onConflictDoNothing()
      .run();
    db.insert(rolePermissionsTable)
      .values({ role_code: 'super_admin', permission_code: code })
      .onConflictDoNothing()
      .run();
  }

  for (const code of VIEWER_PERMISSIONS) {
    db.insert(rolePermissionsTable)
      .values({ role_code: 'staff_viewer', permission_code: code })
      .onConflictDoNothing()
      .run();
  }

  for (const code of SELLER_MEMBER_PERMISSIONS) {
    db.insert(rolePermissionsTable)
      .values({ role_code: 'seller_member', permission_code: code })
      .onConflictDoNothing()
      .run();
  }

  const adminHash = await hashPassword('Admin123!');
  const staffHash = await hashPassword('Staff123!');
  const demoHash = await hashPassword('123456');

  db.insert(usersTable)
    .values([
      {
        id: 'usr-admin-01',
        email: 'admin@tamansatwa.id',
        phone: '081200001111',
        full_name: 'Admin TAMANSATWA',
        password_hash: adminHash,
        role_code: 'super_admin',
        city: 'Depok',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-staff-01',
        email: 'staff@tamansatwa.id',
        phone: '081200002222',
        full_name: 'Staff Gudang Toko',
        password_hash: staffHash,
        role_code: 'staff_viewer',
        city: 'Depok',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-seller-01',
        email: 'royal.kemang@tamansatwa.id',
        phone: '081290001122',
        full_name: 'Cattery Royal Kemang',
        password_hash: staffHash,
        role_code: 'seller_member',
        city: 'Jakarta Selatan',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-seller-02',
        email: 'budi.aquatic@gmail.com',
        phone: '085699112233',
        full_name: 'Budi Santoso Aquatic',
        password_hash: staffHash,
        role_code: 'seller_member',
        city: 'Depok',
        is_verified: 0,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-demo-buyer',
        email: 'pembeli@tamansatwa.id',
        phone: '08123456789',
        full_name: 'Demo Pembeli',
        password_hash: demoHash,
        role_code: 'seller_member',
        city: 'Jakarta Selatan',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-demo-seller',
        email: 'penjual@tamansatwa.id',
        phone: '08223456789',
        full_name: 'Demo Penjual',
        password_hash: demoHash,
        role_code: 'seller_member',
        city: 'Depok',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-seller-robert',
        email: 'robert.mainecoon@tamansatwa.id',
        phone: '081234567890',
        full_name: 'Robert Mainecoon',
        password_hash: demoHash,
        role_code: 'seller_member',
        city: 'Jakarta Selatan',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-seller-siti',
        email: 'siti.cattery@tamansatwa.id',
        phone: '082234567891',
        full_name: 'Siti Cattery',
        password_hash: demoHash,
        role_code: 'seller_member',
        city: 'Bandung',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-seller-andi',
        email: 'andi.retriever@tamansatwa.id',
        phone: '084234567893',
        full_name: 'Andi Retriever',
        password_hash: demoHash,
        role_code: 'seller_member',
        city: 'Tangerang',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-seller-fajar',
        email: 'fajar.birdnest@tamansatwa.id',
        phone: '089234567898',
        full_name: 'Fajar Birdnest',
        password_hash: demoHash,
        role_code: 'seller_member',
        city: 'Surabaya',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'usr-seller-dimas',
        email: 'dimas.husky@tamansatwa.id',
        phone: '081277889901',
        full_name: 'Dimas Husky',
        password_hash: demoHash,
        role_code: 'seller_member',
        city: 'Jakarta Barat',
        is_verified: 1,
        is_active: 1,
        created_at: now,
        updated_at: now
      }
    ])
    .onConflictDoNothing()
    .run();

  for (const item of SEED_PRODUCTS) {
    db.insert(productsTable)
      .values({
        ...item,
        is_active: 1,
        deleted_at: null,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  for (const ad of SEED_LISTINGS) {
    db.insert(listingsTable)
      .values({
        ...ad,
        is_negotiable: 1,
        status: 'active',
        views_count: 120,
        likes_count: 35,
        deleted_at: null,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  db.insert(ordersTable)
    .values({
      id: 'ord-demo-260705',
      order_code: 'TRX-TOKO-260705',
      status: 'completed',
      recipient_name: 'Andi Pratama',
      recipient_phone: '081288901122',
      shipping_address: 'Jl. Nusantara Raya No. 45, Pasir Gunung Selatan, Cimanggis, Depok',
      shipping_lat: -6.3551,
      shipping_lng: 106.8462,
      customer_note: 'Tolong bungkus rapi dan cek tanggal kedaluwarsa.',
      shipping_method: 'kurir_toko',
      shipping_label: 'Kurir Toko (-3km)',
      tracking_number: 'TS-KRR-260705',
      payment_method: 'qris',
      subtotal: 311000,
      shipping_fee: 10000,
      unique_code: 0,
      grand_total: 321000,
      total_qty: 6,
      proof_image_url: null,
      paid_at: now,
      created_at: now,
      updated_at: now
    })
    .onConflictDoNothing()
    .run();

  const demoOrderItems = [
    { id: 'oi-1', product_id: 'toko-mk-6', title: 'Equilibrio Adult Cat Food 1.5kg', img: 'images/toko/makanan-kucing-6.webp?v=2', price: 143000, qty: 1 },
    { id: 'oi-2', product_id: 'toko-mk-1', title: 'WHISKAS Creamy Chicken & Liver 48G', img: 'images/toko/makanan-kucing-1.webp?v=2', price: 26000, qty: 2 },
    { id: 'oi-3', product_id: 'toko-pk-4', title: 'Aatas Cat Kofu Clump Tofu Peach 6L', img: 'images/toko/pasir-kucing-4.webp?v=2', price: 40000, qty: 1 },
    { id: 'oi-4', product_id: 'toko-sh-1', title: 'Sebacare Gentle Shield Pure Aromatic 250ml', img: 'images/toko/shampoo-1.webp?v=2', price: 21000, qty: 1 },
    { id: 'oi-5', product_id: 'toko-ma-1', title: 'Pedigree Dentastix Large 261g', img: 'images/toko/makanan-anjing-1.webp?v=2', price: 55000, qty: 1 }
  ];

  for (const row of demoOrderItems) {
    db.insert(orderItemsTable)
      .values({
        id: row.id,
        order_id: 'ord-demo-260705',
        product_id: row.product_id,
        product_title: row.title,
        product_image: row.img,
        unit_price: row.price,
        qty: row.qty,
        subtotal: row.price * row.qty
      })
      .onConflictDoNothing()
      .run();
  }

  db.insert(orderTimelineTable)
    .values([
      {
        id: 'ot-demo-1',
        order_id: 'ord-demo-260705',
        status: 'pending_payment',
        title: 'Pesanan Dibuat',
        description: 'Pesanan dibuat dari keranjang toko TAMANSATWA OFC.',
        created_at: now
      },
      {
        id: 'ot-demo-2',
        order_id: 'ord-demo-260705',
        status: 'completed',
        title: 'Pesanan Selesai & Diterima',
        description: 'Paket diterima langsung oleh penerima dalam kondisi baik.',
        created_at: now
      }
    ])
    .onConflictDoNothing()
    .run();

  for (const rkb of SEED_ESCROWS) {
    db.insert(escrowsTable)
      .values({
        ...rkb,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  for (const spot of SEED_PETSPOTS) {
    db.insert(petspotsTable)
      .values({
        ...spot,
        deleted_at: null,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  for (const ev of SEED_EVENTS) {
    db.insert(eventsTable)
      .values({
        ...ev,
        deleted_at: null,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  for (const cat of SEED_CATEGORIES) {
    db.insert(categoriesTable)
      .values({
        ...cat,
        is_active: 1,
        deleted_at: null,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  for (const bnr of SEED_BANNERS) {
    db.insert(bannersTable)
      .values({
        ...bnr,
        is_active: 1,
        deleted_at: null,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  for (const ntf of SEED_NOTIFICATIONS) {
    db.insert(notificationsTable)
      .values({
        ...ntf,
        deleted_at: null,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  for (const rpt of SEED_REPORTS) {
    db.insert(reportsTable)
      .values({
        ...rpt,
        created_at: now,
        updated_at: now
      })
      .onConflictDoNothing()
      .run();
  }

  db.insert(storeSettingsTable)
    .values({
      key: 'storefront_config',
      value_json: JSON.stringify({ ...DEFAULT_STORE_SETTINGS, updated_at: now }),
      updated_at: now
    })
    .onConflictDoNothing()
    .run();

  db.insert(chatThreadsTable)
    .values([
      {
        id: 'cht-demo-01',
        thread_code: 'CHT-501122',
        listing_id: 'iklan-bsh-1',
        listing_title: 'British Shorthair Golden NY12 Jantan Pedigree WCF',
        buyer_name: 'Rizky Mahendra',
        buyer_phone: '081388776655',
        seller_name: 'Cattery Royal Kemang',
        seller_phone: '081290001122',
        last_message: 'Siap kak, untuk pengiriman ke Depok bisa pakai Rekber TAMANSATWA.',
        unread_count: 1,
        created_at: now,
        updated_at: now
      },
      {
        id: 'cht-demo-02',
        thread_code: 'CHT-501123',
        listing_id: null,
        listing_title: 'Iguana Red Colombus Juvenile Jinak Total',
        buyer_name: 'Dimas Anggara',
        buyer_phone: '082144556677',
        seller_name: 'Depok Exotic Reptile',
        seller_phone: '085711223344',
        last_message: 'Apakah bisa video call dulu untuk cek makannya?',
        unread_count: 1,
        created_at: now,
        updated_at: now
      }
    ])
    .onConflictDoNothing()
    .run();

  db.insert(chatMessagesTable)
    .values([
      {
        id: 'msg-demo-01',
        thread_id: 'cht-demo-01',
        sender_role: 'buyer',
        sender_name: 'Rizky Mahendra',
        body: 'Halo kak, BSH Golden NY12 masih ready? Bisa kirim ke Depok?',
        created_at: now
      },
      {
        id: 'msg-demo-02',
        thread_id: 'cht-demo-01',
        sender_role: 'seller',
        sender_name: 'Cattery Royal Kemang',
        body: 'Siap kak, untuk pengiriman ke Depok bisa pakai Rekber TAMANSATWA.',
        created_at: now
      },
      {
        id: 'msg-demo-03',
        thread_id: 'cht-demo-02',
        sender_role: 'buyer',
        sender_name: 'Dimas Anggara',
        body: 'Apakah bisa video call dulu untuk cek makannya?',
        created_at: now
      }
    ])
    .onConflictDoNothing()
    .run();
}

const isMainModule = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');
if (isMainModule) {
  const logger = getLogger();
  const { sqlite, db } = getDatabaseBundle();
  runMigrations(sqlite);
  seedDatabase(db)
    .then(() => {
      logger.info('Idempotent demo seed completed');
      closeDatabaseBundle();
    })
    .catch((err: unknown) => {
      logger.error({ err }, 'Seed failed');
      closeDatabaseBundle();
      process.exit(1);
    });
}
