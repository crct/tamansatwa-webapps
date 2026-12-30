import crypto from 'node:crypto';
import { and, desc, eq, lt } from 'drizzle-orm';
import {
  OrderStatusSchema,
  PaymentMethodCodeSchema,
  ShippingMethodCodeSchema
} from '@tamansatwa/shared';
import { ordersTable, usersTable } from '@/db/schema.js';
import { AppError } from '@/infra/errors.js';
import { getOrdersDb } from './db.js';
import {
  createOrderTransaction,
  findActiveProductsByIds,
  findOrderByIdOrCode,
  findOrderRelations,
  findOrderRows,
  replaceOrderItemsTransaction,
  updateOrderStatusTransaction,
  type OrderItemRow,
  type OrderRow,
  type OrderTimelineRow
} from './orders.repository.js';
import type {
  BuyerOrderActionRequest,
  CreateOrderRequest,
  Order,
  OrderListQuery,
  OrderListResponse,
  OrderStatus,
  UpdateOrderItemsRequest,
  UpdateOrderStatusRequest
} from './schemas.js';

export interface PricedLineInput {
  product_id: string;
  unit_price: number | null | undefined;
  qty: number | null | undefined;
}

export interface CalculatedOrderTotals {
  subtotal: number;
  total_qty: number;
  shipping_fee: number;
  unique_code: number;
  grand_total: number;
}

/**
 * Pure domain calculation function (§7.1, §7.3):
 * Rejects missing/negative numbers explicitly rather than defaulting to 0.
 */
export function calculateOrderTotals(
  lines: PricedLineInput[],
  shippingFee: number,
  uniqueCode: number
): CalculatedOrderTotals {
  if (lines.length === 0) {
    throw new AppError(422, 'EMPTY_ORDER_ITEMS', 'Pesanan minimal harus memiliki 1 item.');
  }
  const incompleteFields: string[] = [];
  let subtotal = 0;
  let totalQty = 0;

  for (const line of lines) {
    if (typeof line.unit_price !== 'number' || !Number.isFinite(line.unit_price) || line.unit_price < 0) {
      incompleteFields.push(`unit_price:${line.product_id}`);
      continue;
    }
    if (typeof line.qty !== 'number' || !Number.isInteger(line.qty) || line.qty < 1) {
      incompleteFields.push(`qty:${line.product_id}`);
      continue;
    }
    subtotal += line.unit_price * line.qty;
    totalQty += line.qty;
  }

  if (incompleteFields.length > 0) {
    throw new AppError(422, 'INCOMPLETE_LINE_DATA', 'Data harga atau jumlah produk tidak lengkap.', {
      incomplete_fields: incompleteFields
    });
  }

  if (!Number.isInteger(shippingFee) || shippingFee < 0) {
    throw new AppError(422, 'INVALID_SHIPPING_FEE', 'Ongkos kirim tidak valid.');
  }
  if (!Number.isInteger(uniqueCode) || uniqueCode < 0 || uniqueCode > 999) {
    throw new AppError(422, 'INVALID_UNIQUE_CODE', 'Kode unik harus berada di antara 0–999.');
  }

  return {
    subtotal,
    total_qty: totalQty,
    shipping_fee: shippingFee,
    unique_code: uniqueCode,
    grand_total: subtotal + shippingFee + uniqueCode
  };
}

const STATUS_TIMELINE_TITLES: Record<OrderStatus, string> = {
  pending_payment: 'Menunggu Pembayaran',
  waiting_verification: 'Menunggu Verifikasi Bukti Transfer',
  processing: 'Pesanan Sedang Diproses',
  shipped: 'Pesanan Sedang Dikirim',
  completed: 'Pesanan Selesai & Diterima',
  cancelled: 'Pesanan Dibatalkan'
};

function serializeOrder(
  row: OrderRow,
  items: OrderItemRow[],
  timeline: OrderTimelineRow[]
): Order {
  const statusParsed = OrderStatusSchema.safeParse(row.status);
  const shipParsed = ShippingMethodCodeSchema.safeParse(row.shipping_method);
  const payParsed = PaymentMethodCodeSchema.safeParse(row.payment_method);

  return {
    id: row.id,
    order_code: row.order_code,
    status: statusParsed.success ? statusParsed.data : 'pending_payment',
    recipient_name: row.recipient_name,
    recipient_phone: row.recipient_phone,
    shipping_address: row.shipping_address,
    shipping_lat: row.shipping_lat,
    shipping_lng: row.shipping_lng,
    customer_note: row.customer_note,
    shipping_method: shipParsed.success ? shipParsed.data : 'pickup',
    shipping_label: row.shipping_label,
    tracking_number: row.tracking_number,
    payment_method: payParsed.success ? payParsed.data : 'qris',
    subtotal: row.subtotal,
    shipping_fee: row.shipping_fee,
    unique_code: row.unique_code,
    grand_total: row.grand_total,
    total_qty: row.total_qty,
    proof_image_url: row.proof_image_url,
    paid_at: row.paid_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    items: items.map((it) => ({
      id: it.id,
      product_id: it.product_id,
      product_title: it.product_title,
      product_image: it.product_image,
      unit_price: it.unit_price,
      qty: it.qty,
      subtotal: it.subtotal
    })),
    timeline: timeline.map((step) => {
      const st = OrderStatusSchema.safeParse(step.status);
      return {
        id: step.id,
        status: st.success ? st.data : 'pending_payment',
        title: step.title,
        description: step.description,
        created_at: step.created_at
      };
    })
  };
}

export function createOrder(input: CreateOrderRequest, allowDirectPaid = false): Order {
  const db = getOrdersDb();
  if (input.shipping_method !== 'pickup' && input.shipping_address.trim().length < 8) {
    throw new AppError(422, 'SHIPPING_ADDRESS_REQUIRED', 'Alamat pengiriman wajib diisi lengkap.');
  }
  if (input.shipping_method !== 'pickup' && (!Number.isInteger(input.shipping_fee) || input.shipping_fee < 5000)) {
    throw new AppError(422, 'INVALID_SHIPPING_FEE', 'Ongkos kirim untuk metode pengiriman non-pickup minimal Rp 5.000.');
  }

  const productIds = Array.from(new Set(input.items.map((i) => i.product_id)));
  const productRows = findActiveProductsByIds(db, productIds);
  const productMap = new Map(productRows.map((p) => [p.id, p]));

  const requestedQtyByProduct = new Map<string, number>();
  for (const item of input.items) {
    if (!productMap.has(item.product_id)) {
      throw new AppError(422, 'PRODUCT_UNAVAILABLE', `Produk '${item.product_id}' tidak ditemukan atau nonaktif.`);
    }
    requestedQtyByProduct.set(item.product_id, (requestedQtyByProduct.get(item.product_id) ?? 0) + item.qty);
  }

  for (const [productId, totalQty] of requestedQtyByProduct.entries()) {
    const prod = productMap.get(productId)!;
    if (prod.stock < totalQty) {
      throw new AppError(
        400,
        'INSUFFICIENT_STOCK',
        `Stok '${prod.title}' tidak mencukupi (tersisa ${prod.stock}).`
      );
    }
  }

  const pricedLines = input.items.map((i) => ({
    product_id: i.product_id,
    unit_price: productMap.get(i.product_id)?.price,
    qty: i.qty
  }));

  const effectiveShippingFee = input.shipping_method === 'pickup' ? 0 : Math.max(0, input.shipping_fee);
  const uniqueCode = input.payment_method === 'transfer_bank' ? input.unique_code : 0;
  const totals = calculateOrderTotals(pricedLines, effectiveShippingFee, uniqueCode);

  const now = new Date().toISOString();
  const orderId = crypto.randomUUID();
  let orderCode = `TRX-TOKO-${Date.now().toString().slice(-6)}`;
  if (findOrderByIdOrCode(db, orderCode)) {
    orderCode = `TRX-TOKO-${Date.now().toString().slice(-4)}${crypto.randomInt(10, 99)}`;
  }
  const resolvedAddress =
    input.shipping_method === 'pickup'
      ? 'Ambil di Toko · TAMANSATWA OFC (Jl. Nusantara No. 12A, Pasir Gunung Selatan, Depok)'
      : input.shipping_address.trim();

  // Security: storefront buyers can NEVER self-mark orders as 'processing' (paid).
  // Only proof upload moves to 'waiting_verification'; CMS admin confirms payment to 'processing'.
  const initialStatus: OrderStatus = Boolean(input.proof_image_url)
    ? 'waiting_verification'
    : allowDirectPaid && input.mark_as_paid
      ? 'processing'
      : 'pending_payment';

  const itemRows = input.items.map((item) => {
    const prod = productMap.get(item.product_id)!;
    return {
      id: crypto.randomUUID(),
      order_id: orderId,
      product_id: prod.id,
      product_title: prod.title,
      product_image: prod.image_url,
      unit_price: prod.price,
      qty: item.qty,
      subtotal: prod.price * item.qty
    };
  });

  const timelineRows = [
    {
      id: crypto.randomUUID(),
      order_id: orderId,
      status: 'pending_payment',
      title: 'Pesanan Dibuat',
      description: 'Pesanan dibuat dari storefront TAMANSATWA OFC.',
      created_at: now
    }
  ];

  if (initialStatus !== 'pending_payment') {
    timelineRows.push({
      id: crypto.randomUUID(),
      order_id: orderId,
      status: initialStatus,
      title: STATUS_TIMELINE_TITLES[initialStatus],
      description:
        initialStatus === 'waiting_verification'
          ? 'Bukti transfer diterima dan menunggu verifikasi admin.'
          : `Pembayaran via ${input.payment_method.toUpperCase()} terkonfirmasi.`,
      created_at: new Date(Date.now() + 1).toISOString()
    });
  }

  createOrderTransaction(
    db,
    {
      id: orderId,
      order_code: orderCode,
      status: initialStatus,
      recipient_name: input.recipient_name,
      recipient_phone: input.recipient_phone,
      shipping_address: resolvedAddress,
      shipping_lat: input.shipping_lat ?? null,
      shipping_lng: input.shipping_lng ?? null,
      customer_note: input.customer_note,
      shipping_method: input.shipping_method,
      shipping_label: input.shipping_label,
      tracking_number: input.shipping_method === 'pickup' ? 'AMBIL-DI-TOKO' : null,
      payment_method: input.payment_method,
      subtotal: totals.subtotal,
      shipping_fee: totals.shipping_fee,
      unique_code: totals.unique_code,
      grand_total: totals.grand_total,
      total_qty: totals.total_qty,
      proof_image_url: input.proof_image_url ?? null,
      paid_at: initialStatus === 'processing' ? now : null,
      created_at: now,
      updated_at: now
    },
    itemRows,
    timelineRows
  );

  return getOrderDetail(orderId);
}

export function listOrders(query: OrderListQuery): OrderListResponse {
  const db = getOrdersDb();
  const { rows, total } = findOrderRows(db, query);
  const { items, timeline } = findOrderRelations(
    db,
    rows.map((r) => r.id)
  );

  const itemsByOrder = new Map<string, OrderItemRow[]>();
  for (const it of items) {
    const arr = itemsByOrder.get(it.order_id) ?? [];
    arr.push(it);
    itemsByOrder.set(it.order_id, arr);
  }

  const timelineByOrder = new Map<string, OrderTimelineRow[]>();
  for (const step of timeline) {
    const arr = timelineByOrder.get(step.order_id) ?? [];
    arr.push(step);
    timelineByOrder.set(step.order_id, arr);
  }

  return {
    items: rows.map((r) => serializeOrder(r, itemsByOrder.get(r.id) ?? [], timelineByOrder.get(r.id) ?? [])),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

function normalizePhoneMatch(raw: string | null | undefined): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('62') && digits.length >= 10) return `0${digits.slice(2)}`;
  if (digits.startsWith('8') && digits.length >= 8) return `0${digits}`;
  return digits;
}

export function listMyOrders(userId: string): OrderListResponse {
  const db = getOrdersDb();
  const user = db.select().from(usersTable).where(eq(usersTable.id, userId)).get();
  if (!user) {
    return {
      items: [],
      meta: { page: 1, page_size: 50, total: 0, total_pages: 0 }
    };
  }

  const userPhone = normalizePhoneMatch(user.phone);
  const hasRealPhone = Boolean(userPhone && userPhone !== '081200000000');
  const userName = String(user.full_name || '').trim().toLowerCase();
  const hasRealName = Boolean(userName && userName !== 'member tamansatwa');

  const allRows = db.select().from(ordersTable).orderBy(desc(ordersTable.created_at)).limit(200).all();
  const matched = allRows.filter((r) => {
    const rPhone = normalizePhoneMatch(r.recipient_phone);
    if (hasRealPhone && rPhone && rPhone !== '081200000000' && rPhone === userPhone) {
      return true;
    }
    if (hasRealName && String(r.recipient_name || '').trim().toLowerCase() === userName) {
      return true;
    }
    return false;
  });

  const { items, timeline } = findOrderRelations(
    db,
    matched.map((r) => r.id)
  );
  const itemsByOrder = new Map<string, OrderItemRow[]>();
  for (const it of items) {
    const arr = itemsByOrder.get(it.order_id) ?? [];
    arr.push(it);
    itemsByOrder.set(it.order_id, arr);
  }
  const timelineByOrder = new Map<string, OrderTimelineRow[]>();
  for (const step of timeline) {
    const arr = timelineByOrder.get(step.order_id) ?? [];
    arr.push(step);
    timelineByOrder.set(step.order_id, arr);
  }

  return {
    items: matched.map((r) => serializeOrder(r, itemsByOrder.get(r.id) ?? [], timelineByOrder.get(r.id) ?? [])),
    meta: {
      page: 1,
      page_size: 50,
      total: matched.length,
      total_pages: matched.length > 0 ? 1 : 0
    }
  };
}

export function getOrderDetail(idOrCode: string): Order {
  const db = getOrdersDb();
  const row = findOrderByIdOrCode(db, idOrCode);
  if (!row) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
  }
  const { items, timeline } = findOrderRelations(db, [row.id]);
  return serializeOrder(row, items, timeline);
}

export function updateOrderStatus(
  id: string,
  input: UpdateOrderStatusRequest
): { before: Order; after: Order } {
  const db = getOrdersDb();
  const existing = findOrderByIdOrCode(db, id);
  if (!existing) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
  }
  const before = getOrderDetail(existing.id);
  const now = new Date().toISOString();
  const paidAt =
    !existing.paid_at && ['processing', 'shipped', 'completed'].includes(input.status)
      ? now
      : existing.paid_at;

  const shouldRestoreStock = input.status === 'cancelled' && before.status !== 'cancelled';

  updateOrderStatusTransaction(
    db,
    existing.id,
    {
      status: input.status,
      ...(input.tracking_number !== undefined ? { tracking_number: input.tracking_number } : {}),
      paid_at: paidAt,
      updated_at: now
    },
    {
      id: crypto.randomUUID(),
      order_id: existing.id,
      status: input.status,
      title: STATUS_TIMELINE_TITLES[input.status],
      description: input.note?.trim() || `Status diperbarui menjadi ${STATUS_TIMELINE_TITLES[input.status]}.`,
      created_at: now
    },
    shouldRestoreStock ? before.items.map((it) => ({ product_id: it.product_id, qty: it.qty })) : undefined
  );

  const after = getOrderDetail(existing.id);
  return { before, after };
}

export function applyBuyerOrderAction(
  code: string,
  input: BuyerOrderActionRequest
): { before: Order; after: Order } {
  const db = getOrdersDb();
  const existing = findOrderByIdOrCode(db, code);
  if (!existing) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
  }

  const before = getOrderDetail(existing.id);
  const now = new Date().toISOString();

  if (input.action === 'submit_payment_proof') {
    if (before.status !== 'pending_payment' && before.status !== 'waiting_verification') {
      throw new AppError(
        400,
        'ORDER_INVALID_STAGE',
        'Bukti transfer hanya dapat diunggah saat pesanan menunggu pembayaran.'
      );
    }
    const proofUrl = input.proof_image_url ?? before.proof_image_url;
    if (!proofUrl) {
      throw new AppError(400, 'ORDER_PROOF_REQUIRED', 'Foto bukti pembayaran wajib diunggah.');
    }
    updateOrderStatusTransaction(
      db,
      existing.id,
      {
        status: 'waiting_verification',
        proof_image_url: proofUrl,
        updated_at: now
      },
      {
        id: crypto.randomUUID(),
        order_id: existing.id,
        status: 'waiting_verification',
        title: STATUS_TIMELINE_TITLES.waiting_verification,
        description: input.note?.trim() || 'Pembeli mengunggah bukti pembayaran. Menunggu verifikasi admin.',
        created_at: now
      }
    );
    return { before, after: getOrderDetail(existing.id) };
  }

  if (input.action === 'confirm_received') {
    if (before.status !== 'shipped') {
      throw new AppError(
        400,
        'ORDER_INVALID_STAGE',
        'Konfirmasi pesanan diterima hanya dapat dilakukan setelah pesanan dikirim.'
      );
    }
    updateOrderStatusTransaction(
      db,
      existing.id,
      {
        status: 'completed',
        paid_at: existing.paid_at ?? now,
        updated_at: now
      },
      {
        id: crypto.randomUUID(),
        order_id: existing.id,
        status: 'completed',
        title: STATUS_TIMELINE_TITLES.completed,
        description: input.note?.trim() || 'Pembeli mengonfirmasi pesanan telah diterima dengan baik.',
        created_at: now
      }
    );
    return { before, after: getOrderDetail(existing.id) };
  }

  // cancel_order
  if (before.status !== 'pending_payment' && before.status !== 'waiting_verification') {
    throw new AppError(
      400,
      'ORDER_INVALID_STAGE',
      'Pesanan yang sudah diproses atau dikirim tidak dapat dibatalkan langsung.'
    );
  }
  updateOrderStatusTransaction(
    db,
    existing.id,
    {
      status: 'cancelled',
      updated_at: now
    },
    {
      id: crypto.randomUUID(),
      order_id: existing.id,
      status: 'cancelled',
      title: STATUS_TIMELINE_TITLES.cancelled,
      description: input.note?.trim() || 'Pesanan dibatalkan oleh pembeli.',
      created_at: now
    },
    before.items.map((it) => ({ product_id: it.product_id, qty: it.qty }))
  );
  return { before, after: getOrderDetail(existing.id) };
}

export function updateOrderItems(
  id: string,
  input: UpdateOrderItemsRequest
): { before: Order; after: Order } {
  const db = getOrdersDb();
  const existing = findOrderByIdOrCode(db, id);
  if (!existing) {
    throw new AppError(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.');
  }
  const before = getOrderDetail(existing.id);
  if (before.status === 'completed' || before.status === 'cancelled') {
    throw new AppError(
      400,
      'ORDER_NOT_EDITABLE',
      'Pesanan yang sudah selesai atau dibatalkan tidak dapat diubah itemnya.'
    );
  }

  const productIds = [...new Set(input.items.map((it) => it.product_id))];
  const products = findActiveProductsByIds(db, productIds);
  const productMap = new Map(products.map((p) => [p.id, p]));

  const pricedLines: PricedLineInput[] = [];
  const itemRows: Array<{
    id: string;
    order_id: string;
    product_id: string;
    product_title: string;
    product_image: string;
    unit_price: number;
    qty: number;
    subtotal: number;
  }> = [];

  for (const line of input.items) {
    const product = productMap.get(line.product_id);
    if (!product) {
      throw new AppError(400, 'PRODUCT_NOT_AVAILABLE', `Produk ${line.product_id} tidak tersedia atau nonaktif.`);
    }
    if (product.stock < line.qty) {
      throw new AppError(400, 'INSUFFICIENT_STOCK', `Stok ${product.title} tersisa ${product.stock}.`);
    }
    const subtotal = product.price * line.qty;
    pricedLines.push({ product_id: product.id, unit_price: product.price, qty: line.qty });
    itemRows.push({
      id: crypto.randomUUID(),
      order_id: existing.id,
      product_id: product.id,
      product_title: product.title,
      product_image: product.image_url,
      unit_price: product.price,
      qty: line.qty,
      subtotal
    });
  }

  const { subtotal, total_qty, grand_total } = calculateOrderTotals(
    pricedLines,
    existing.shipping_fee,
    existing.unique_code
  );
  const now = new Date().toISOString();

  replaceOrderItemsTransaction(
    db,
    existing.id,
    {
      subtotal,
      total_qty,
      grand_total,
      updated_at: now
    },
    itemRows,
    {
      id: crypto.randomUUID(),
      order_id: existing.id,
      status: before.status,
      title: 'Perubahan Item Pesanan',
      description:
        input.note?.trim() ||
        `Admin mengubah item pesanan (${itemRows.map((i) => `${i.product_title} x${i.qty}`).join(', ')}).`,
      created_at: now
    }
  );

  return { before, after: getOrderDetail(existing.id) };
}

export function expireStalePendingOrders(maxAgeHours = 24): {
  expiredCount: number;
  restoredUnits: number;
  expiredCodes: string[];
} {
  const db = getOrdersDb();
  const cutoffIso = new Date(Date.now() - maxAgeHours * 3_600_000).toISOString();
  const staleRows = db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.status, 'pending_payment'), lt(ordersTable.created_at, cutoffIso)))
    .all();

  if (staleRows.length === 0) {
    return { expiredCount: 0, restoredUnits: 0, expiredCodes: [] };
  }

  const now = new Date().toISOString();
  let restoredUnits = 0;
  const expiredCodes: string[] = [];

  for (const row of staleRows) {
    const detail = getOrderDetail(row.id);
    const restoreItems = detail.items.map((it) => ({ product_id: it.product_id, qty: it.qty }));
    for (const it of restoreItems) restoredUnits += it.qty;

    updateOrderStatusTransaction(
      db,
      row.id,
      {
        status: 'cancelled',
        updated_at: now
      },
      {
        id: crypto.randomUUID(),
        order_id: row.id,
        status: 'cancelled',
        title: 'Pesanan Kedaluwarsa Otomatis',
        description: `Pesanan dibatalkan otomatis karena melewati batas waktu pembayaran (${maxAgeHours} jam). Stok produk telah dikembalikan.`,
        created_at: now
      },
      restoreItems
    );
    expiredCodes.push(row.order_code);
  }

  return {
    expiredCount: staleRows.length,
    restoredUnits,
    expiredCodes
  };
}
