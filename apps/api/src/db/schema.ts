import { integer, real, sqliteTable, text, primaryKey } from 'drizzle-orm/sqlite-core';

export const rolesTable = sqliteTable('roles', {
  code: text('code').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  created_at: text('created_at').notNull()
});

export const permissionsTable = sqliteTable('permissions', {
  code: text('code').primaryKey(),
  description: text('description').notNull()
});

export const rolePermissionsTable = sqliteTable(
  'role_permissions',
  {
    role_code: text('role_code')
      .notNull()
      .references(() => rolesTable.code, { onDelete: 'cascade' }),
    permission_code: text('permission_code')
      .notNull()
      .references(() => permissionsTable.code, { onDelete: 'cascade' })
  },
  (t) => [primaryKey({ columns: [t.role_code, t.permission_code] })]
);

export const usersTable = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  phone: text('phone').unique(),
  full_name: text('full_name').notNull(),
  avatar_url: text('avatar_url'),
  password_hash: text('password_hash').notNull(),
  role_code: text('role_code')
    .notNull()
    .references(() => rolesTable.code),
  city: text('city').notNull().default('Depok'),
  address: text('address'),
  location_note: text('location_note'),
  bio: text('bio'),
  lat: text('lat'),
  lng: text('lng'),
  favorites_json: text('favorites_json'),
  cart_json: text('cart_json'),
  preferences_json: text('preferences_json'),
  is_verified: integer('is_verified').notNull().default(0),
  is_active: integer('is_active').notNull().default(1),
  deleted_at: text('deleted_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const refreshTokensTable = sqliteTable('refresh_tokens', {
  id: text('id').primaryKey(),
  user_id: text('user_id')
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  token_hash: text('token_hash').notNull().unique(),
  expires_at: text('expires_at').notNull(),
  revoked_at: text('revoked_at'),
  created_at: text('created_at').notNull()
});

export const productsTable = sqliteTable('products', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  sub_category: text('sub_category').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  image_url: text('image_url').notNull(),
  unit_label: text('unit_label').notNull(),
  location: text('location').notNull(),
  price: integer('price').notNull(),
  stock: integer('stock').notNull().default(0),
  likes_count: integer('likes_count').notNull().default(0),
  is_active: integer('is_active').notNull().default(1),
  deleted_at: text('deleted_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const ordersTable = sqliteTable('orders', {
  id: text('id').primaryKey(),
  order_code: text('order_code').notNull().unique(),
  status: text('status').notNull(),
  recipient_name: text('recipient_name').notNull(),
  recipient_phone: text('recipient_phone').notNull(),
  shipping_address: text('shipping_address').notNull(),
  shipping_lat: real('shipping_lat'),
  shipping_lng: real('shipping_lng'),
  customer_note: text('customer_note').notNull().default(''),
  shipping_method: text('shipping_method').notNull(),
  shipping_label: text('shipping_label').notNull(),
  tracking_number: text('tracking_number'),
  payment_method: text('payment_method').notNull(),
  subtotal: integer('subtotal').notNull(),
  shipping_fee: integer('shipping_fee').notNull(),
  unique_code: integer('unique_code').notNull().default(0),
  grand_total: integer('grand_total').notNull(),
  total_qty: integer('total_qty').notNull(),
  proof_image_url: text('proof_image_url'),
  paid_at: text('paid_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const orderItemsTable = sqliteTable('order_items', {
  id: text('id').primaryKey(),
  order_id: text('order_id')
    .notNull()
    .references(() => ordersTable.id, { onDelete: 'cascade' }),
  product_id: text('product_id')
    .notNull()
    .references(() => productsTable.id),
  product_title: text('product_title').notNull(),
  product_image: text('product_image').notNull(),
  unit_price: integer('unit_price').notNull(),
  qty: integer('qty').notNull(),
  subtotal: integer('subtotal').notNull()
});

export const orderTimelineTable = sqliteTable('order_timeline', {
  id: text('id').primaryKey(),
  order_id: text('order_id')
    .notNull()
    .references(() => ordersTable.id, { onDelete: 'cascade' }),
  status: text('status').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  created_at: text('created_at').notNull()
});

export const listingsTable = sqliteTable('listings', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  sub_category: text('sub_category').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  image_url: text('image_url').notNull(),
  gallery_urls: text('gallery_urls'),
  video_url: text('video_url'),
  location: text('location').notNull(),
  price: integer('price').notNull(),
  is_negotiable: integer('is_negotiable').notNull().default(1),
  seller_name: text('seller_name').notNull(),
  seller_phone: text('seller_phone').notNull(),
  status: text('status').notNull(),
  rejection_reason: text('rejection_reason'),
  views_count: integer('views_count').notNull().default(0),
  likes_count: integer('likes_count').notNull().default(0),
  specs_json: text('specs_json'),
  user_dismissed_at: text('user_dismissed_at'),
  deleted_at: text('deleted_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const auditLogsTable = sqliteTable('audit_logs', {
  id: text('id').primaryKey(),
  actor_user_id: text('actor_user_id'),
  actor_email: text('actor_email'),
  action: text('action').notNull(),
  resource_type: text('resource_type').notNull(),
  resource_id: text('resource_id'),
  before_json: text('before_json'),
  after_json: text('after_json'),
  request_id: text('request_id'),
  created_at: text('created_at').notNull()
});

export const escrowsTable = sqliteTable('escrows', {
  id: text('id').primaryKey(),
  escrow_code: text('escrow_code').notNull().unique(),
  listing_id: text('listing_id'),
  ad_title: text('ad_title').notNull(),
  ad_image_url: text('ad_image_url').notNull(),
  seller_name: text('seller_name').notNull(),
  seller_phone: text('seller_phone').notNull(),
  seller_bank_info: text('seller_bank_info').notNull(),
  buyer_name: text('buyer_name').notNull(),
  buyer_phone: text('buyer_phone').notNull(),
  shipping_address: text('shipping_address').notNull(),
  deal_amount: integer('deal_amount').notNull(),
  rekber_fee: integer('rekber_fee').notNull(),
  unique_code: integer('unique_code').notNull().default(0),
  total_transfer: integer('total_transfer').notNull(),
  seller_payout: integer('seller_payout').notNull(),
  payment_method: text('payment_method').notNull(),
  proof_image_url: text('proof_image_url'),
  tracking_number: text('tracking_number'),
  shipping_video_url: text('shipping_video_url'),
  shipping_receipt_image_url: text('shipping_receipt_image_url'),
  shipping_photo_urls: text('shipping_photo_urls').notNull().default('[]'),
  shipping_history: text('shipping_history').notNull().default('[]'),
  unboxing_video_url: text('unboxing_video_url'),
  unboxing_photo_urls: text('unboxing_photo_urls').notNull().default('[]'),
  status: text('status').notNull(),
  admin_note: text('admin_note').notNull().default(''),
  disbursed_at: text('disbursed_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const petspotsTable = sqliteTable('petspots', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  spot_type: text('spot_type').notNull(),
  name: text('name').notNull(),
  owner_name: text('owner_name').notNull(),
  whatsapp: text('whatsapp').notNull(),
  email: text('email'),
  city: text('city').notNull(),
  address: text('address').notNull(),
  lat: real('lat'),
  lng: real('lng'),
  open_time: text('open_time').notNull(),
  close_time: text('close_time').notNull(),
  is_24_hours: integer('is_24_hours').notNull().default(0),
  open_days_json: text('open_days_json')
    .notNull()
    .default('["senin","selasa","rabu","kamis","jumat","sabtu","minggu"]'),
  animal_types_json: text('animal_types_json').notNull(),
  description: text('description').notNull(),
  image_url: text('image_url').notNull(),
  is_verified: integer('is_verified').notNull().default(0),
  status: text('status').notNull(),
  rejection_reason: text('rejection_reason'),
  deleted_at: text('deleted_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const eventsTable = sqliteTable('events', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  organizer: text('organizer').notNull(),
  city: text('city').notNull(),
  venue_address: text('venue_address').notNull(),
  start_date: text('start_date').notNull(),
  end_date: text('end_date').notNull(),
  ticket_price: integer('ticket_price').notNull().default(0),
  quota: integer('quota').notNull().default(0),
  registered_count: integer('registered_count').notNull().default(0),
  impressions_count: integer('impressions_count').notNull().default(0),
  clicks_count: integer('clicks_count').notNull().default(0),
  banner_url: text('banner_url').notNull(),
  cta_url: text('cta_url'),
  description: text('description').notNull(),
  is_featured: integer('is_featured').notNull().default(0),
  status: text('status').notNull(),
  client_name: text('client_name'),
  contact_person: text('contact_person'),
  deleted_at: text('deleted_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const categoriesTable = sqliteTable('categories', {
  id: text('id').primaryKey(),
  scope: text('scope').notNull(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  parent_slug: text('parent_slug'),
  icon_class: text('icon_class').notNull(),
  sort_order: integer('sort_order').notNull().default(10),
  is_active: integer('is_active').notNull().default(1),
  deleted_at: text('deleted_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const bannersTable = sqliteTable('banners', {
  id: text('id').primaryKey(),
  placement: text('placement').notNull(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull(),
  image_url: text('image_url').notNull(),
  cta_label: text('cta_label').notNull(),
  cta_url: text('cta_url').notNull(),
  sort_order: integer('sort_order').notNull().default(1),
  duration_days: integer('duration_days').notNull().default(7),
  start_date: text('start_date'),
  end_date: text('end_date'),
  is_active: integer('is_active').notNull().default(1),
  popup_frequency: text('popup_frequency').notNull().default('["every_visit"]'),
  client_name: text('client_name'),
  contact_person: text('contact_person'),
  impressions_count: integer('impressions_count').notNull().default(0),
  clicks_count: integer('clicks_count').notNull().default(0),
  deleted_at: text('deleted_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const notificationsTable = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  notif_type: text('notif_type').notNull(),
  target_audience: text('target_audience').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  image_url: text('image_url'),
  cta_label: text('cta_label'),
  action_url: text('action_url').notNull(),
  start_date: text('start_date'),
  end_date: text('end_date'),
  is_published: integer('is_published').notNull().default(1),
  client_name: text('client_name'),
  contact_person: text('contact_person'),
  impressions_count: integer('impressions_count').notNull().default(0),
  clicks_count: integer('clicks_count').notNull().default(0),
  deleted_at: text('deleted_at'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const reportsTable = sqliteTable('reports', {
  id: text('id').primaryKey(),
  ticket_code: text('ticket_code').notNull().unique(),
  kind: text('kind').notNull(),
  target_ref: text('target_ref'),
  reporter_name: text('reporter_name').notNull(),
  reporter_phone: text('reporter_phone').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  admin_reply: text('admin_reply').notNull().default(''),
  status: text('status').notNull(),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const storeSettingsTable = sqliteTable('store_settings', {
  key: text('key').primaryKey(),
  value_json: text('value_json').notNull(),
  updated_at: text('updated_at').notNull()
});

export const chatThreadsTable = sqliteTable('chat_threads', {
  id: text('id').primaryKey(),
  thread_code: text('thread_code').notNull().unique(),
  listing_id: text('listing_id'),
  listing_title: text('listing_title').notNull(),
  buyer_name: text('buyer_name').notNull(),
  buyer_phone: text('buyer_phone').notNull(),
  seller_name: text('seller_name').notNull(),
  seller_phone: text('seller_phone').notNull(),
  last_message: text('last_message').notNull(),
  unread_count: integer('unread_count').notNull().default(0),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull()
});

export const chatMessagesTable = sqliteTable('chat_messages', {
  id: text('id').primaryKey(),
  thread_id: text('thread_id')
    .notNull()
    .references(() => chatThreadsTable.id, { onDelete: 'cascade' }),
  sender_role: text('sender_role').notNull(),
  sender_name: text('sender_name').notNull(),
  body: text('body').notNull(),
  created_at: text('created_at').notNull()
});
