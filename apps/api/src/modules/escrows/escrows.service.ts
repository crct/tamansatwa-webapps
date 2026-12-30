import crypto from 'node:crypto';
import {
  EscrowPaymentMethodSchema,
  EscrowStatusSchema,
  ShippingHistoryItemSchema,
  type ShippingHistoryItem
} from '@tamansatwa/shared';
import { AppError } from '@/infra/errors.js';
import { getEscrowsDb } from './db.js';
import { calculateEscrowAmounts } from './escrows.calc.js';
import {
  findAllEscrowRows,
  findEscrowByIdOrCode,
  findEscrowRows,
  insertEscrowRow,
  updateEscrowRowById,
  type EscrowRow
} from './escrows.repository.js';
import type {
  BuyerEscrowActionRequest,
  CreateEscrowRequest,
  Escrow,
  EscrowListQuery,
  EscrowListResponse,
  EscrowSummary,
  UpdateEscrowStatusRequest
} from './schemas.js';

const HOLDING_STATUSES = new Set([
  'verifikasi_pembayaran',
  'pengiriman',
  'penerimaan',
  'komplain'
]);

function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => String(item || '').trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function parseShippingHistory(raw: string | null | undefined): ShippingHistoryItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: ShippingHistoryItem[] = [];
    for (const entry of parsed) {
      const checked = ShippingHistoryItemSchema.safeParse(entry);
      if (checked.success) items.push(checked.data);
    }
    return items;
  } catch {
    return [];
  }
}

export function serializeEscrow(row: EscrowRow): Escrow {
  const pmParsed = EscrowPaymentMethodSchema.safeParse(row.payment_method);
  const stParsed = EscrowStatusSchema.safeParse(row.status);
  return {
    id: row.id,
    escrow_code: row.escrow_code,
    listing_id: row.listing_id,
    ad_title: row.ad_title,
    ad_image_url: row.ad_image_url,
    seller_name: row.seller_name,
    seller_phone: row.seller_phone,
    seller_bank_info: row.seller_bank_info,
    buyer_name: row.buyer_name,
    buyer_phone: row.buyer_phone,
    shipping_address: row.shipping_address,
    deal_amount: row.deal_amount,
    rekber_fee: row.rekber_fee,
    unique_code: row.unique_code,
    total_transfer: row.total_transfer,
    seller_payout: row.seller_payout,
    payment_method: pmParsed.success ? pmParsed.data : 'transfer_bca',
    proof_image_url: row.proof_image_url,
    tracking_number: row.tracking_number,
    shipping_video_url: row.shipping_video_url ?? null,
    shipping_receipt_image_url: row.shipping_receipt_image_url ?? null,
    shipping_photo_urls: parseStringArray(row.shipping_photo_urls),
    shipping_history: parseShippingHistory(row.shipping_history),
    unboxing_video_url: row.unboxing_video_url ?? null,
    unboxing_photo_urls: parseStringArray(row.unboxing_photo_urls),
    status: stParsed.success ? stParsed.data : 'pengajuan',
    admin_note: row.admin_note,
    disbursed_at: row.disbursed_at,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function getEscrowSummary(): EscrowSummary {
  const rows = findAllEscrowRows(getEscrowsDb());
  let holdingAmount = 0;
  let disbursedAmount = 0;
  let feeEarned = 0;
  let pendingVerificationCount = 0;
  let disputeCount = 0;
  let activeCount = 0;

  for (const r of rows) {
    if (HOLDING_STATUSES.has(r.status)) {
      holdingAmount += r.deal_amount;
    }
    if (r.status === 'pencairan_selesai') {
      disbursedAmount += r.seller_payout;
      feeEarned += r.rekber_fee;
    }
    if (r.status === 'verifikasi_pembayaran') {
      pendingVerificationCount += 1;
    }
    if (r.status === 'komplain') {
      disputeCount += 1;
    }
    if (r.status !== 'pencairan_selesai' && r.status !== 'dibatalkan') {
      activeCount += 1;
    }
  }

  return {
    holding_amount: holdingAmount,
    disbursed_amount: disbursedAmount,
    fee_earned: feeEarned,
    pending_verification_count: pendingVerificationCount,
    dispute_count: disputeCount,
    active_count: activeCount
  };
}

export function listEscrows(query: EscrowListQuery): EscrowListResponse {
  const { rows, total } = findEscrowRows(getEscrowsDb(), query);
  return {
    items: rows.map(serializeEscrow),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function getEscrowDetail(idOrCode: string): Escrow {
  const row = findEscrowByIdOrCode(getEscrowsDb(), idOrCode);
  if (!row) {
    throw new AppError(404, 'ESCROW_NOT_FOUND', 'Transaksi rekber tidak ditemukan.');
  }
  return serializeEscrow(row);
}

export function createEscrow(input: CreateEscrowRequest): Escrow {
  const db = getEscrowsDb();
  const now = new Date().toISOString();
  const id = `rkb-${crypto.randomBytes(4).toString('hex')}`;
  const codeNum = crypto.randomInt(100000, 999999);
  const escrowCode = `TRX-RKB-${codeNum}`;
  const uniqueCode = input.payment_method === 'qris' ? 0 : crypto.randomInt(101, 899);
  const calc = calculateEscrowAmounts(input.deal_amount, uniqueCode);

  insertEscrowRow(db, {
    id,
    escrow_code: escrowCode,
    listing_id: input.listing_id ?? null,
    ad_title: input.ad_title,
    ad_image_url: input.ad_image_url,
    seller_name: input.seller_name,
    seller_phone: input.seller_phone,
    seller_bank_info: input.seller_bank_info,
    buyer_name: input.buyer_name,
    buyer_phone: input.buyer_phone,
    shipping_address: input.shipping_address,
    deal_amount: calc.deal_amount,
    rekber_fee: calc.rekber_fee,
    unique_code: calc.unique_code,
    total_transfer: calc.total_transfer,
    seller_payout: calc.seller_payout,
    payment_method: input.payment_method,
    proof_image_url: null,
    tracking_number: null,
    shipping_video_url: null,
    shipping_receipt_image_url: null,
    shipping_photo_urls: '[]',
    shipping_history: '[]',
    unboxing_video_url: null,
    unboxing_photo_urls: '[]',
    status: 'menunggu_pembayaran',
    admin_note: input.admin_note,
    disbursed_at: null,
    created_at: now,
    updated_at: now
  });

  return getEscrowDetail(id);
}

function hasShippingEvidence(escrow: {
  tracking_number: string | null;
  shipping_video_url: string | null;
  shipping_receipt_image_url: string | null;
  shipping_photo_urls: string[];
}): boolean {
  return Boolean(
    (escrow.tracking_number && escrow.tracking_number.trim()) ||
      escrow.shipping_receipt_image_url ||
      escrow.shipping_video_url ||
      escrow.shipping_photo_urls.length > 0
  );
}

function hasUnboxingEvidence(escrow: {
  unboxing_video_url: string | null;
  unboxing_photo_urls: string[];
}): boolean {
  return Boolean(escrow.unboxing_video_url && escrow.unboxing_photo_urls.length > 0);
}

export function updateEscrowStatus(
  id: string,
  input: UpdateEscrowStatusRequest
): { before: Escrow; after: Escrow } {
  const db = getEscrowsDb();
  const existing = findEscrowByIdOrCode(db, id);
  if (!existing) {
    throw new AppError(404, 'ESCROW_NOT_FOUND', 'Transaksi rekber tidak ditemukan.');
  }
  const before = serializeEscrow(existing);
  const now = new Date().toISOString();

  const nextProofImage =
    input.proof_image_url !== undefined ? input.proof_image_url : before.proof_image_url;
  const nextTracking =
    input.tracking_number !== undefined ? input.tracking_number : before.tracking_number;
  const nextShippingVideo =
    input.shipping_video_url !== undefined ? input.shipping_video_url : before.shipping_video_url;
  const nextShippingReceipt =
    input.shipping_receipt_image_url !== undefined
      ? input.shipping_receipt_image_url
      : before.shipping_receipt_image_url;
  const nextShippingPhotos =
    input.shipping_photo_urls !== undefined
      ? input.shipping_photo_urls.filter(Boolean)
      : before.shipping_photo_urls;
  const nextUnboxingVideo =
    input.unboxing_video_url !== undefined ? input.unboxing_video_url : before.unboxing_video_url;
  const nextUnboxingPhotos =
    input.unboxing_photo_urls !== undefined
      ? input.unboxing_photo_urls.filter(Boolean)
      : before.unboxing_photo_urls;

  // Strict evidence guards per workflow stage
  if (input.status === 'verifikasi_pembayaran' && !nextProofImage) {
    throw new AppError(
      400,
      'ESCROW_PAYMENT_PROOF_REQUIRED',
      'Bukti transfer pembayaran wajib ada sebelum tahap Verifikasi Pembayaran.'
    );
  }
  if (input.status === 'pengiriman' && !nextProofImage) {
    throw new AppError(
      400,
      'ESCROW_PAYMENT_PROOF_REQUIRED',
      'Bukti transfer pembayaran wajib terverifikasi sebelum lanjut ke Pengiriman.'
    );
  }
  if (input.status === 'penerimaan') {
    if (
      !hasShippingEvidence({
        tracking_number: nextTracking,
        shipping_video_url: nextShippingVideo,
        shipping_receipt_image_url: nextShippingReceipt,
        shipping_photo_urls: nextShippingPhotos
      })
    ) {
      throw new AppError(
        400,
        'ESCROW_SHIPPING_EVIDENCE_REQUIRED',
        'Bukti pengiriman (no. resi / foto resi / foto atau video packing) wajib direkam sebelum tahap Penerimaan.'
      );
    }
  }
  if (input.status === 'pencairan_selesai') {
    if (!nextProofImage) {
      throw new AppError(
        400,
        'ESCROW_PAYMENT_PROOF_REQUIRED',
        'Tidak bisa mencairkan dana: bukti transfer pembayaran belum ada.'
      );
    }
    if (
      !hasShippingEvidence({
        tracking_number: nextTracking,
        shipping_video_url: nextShippingVideo,
        shipping_receipt_image_url: nextShippingReceipt,
        shipping_photo_urls: nextShippingPhotos
      })
    ) {
      throw new AppError(
        400,
        'ESCROW_SHIPPING_EVIDENCE_REQUIRED',
        'Tidak bisa mencairkan dana: bukti pengiriman (resi / foto / video packing) belum direkam.'
      );
    }
    const resolvedFromComplaint =
      before.status === 'komplain' && Boolean((input.admin_note ?? before.admin_note).trim());
    if (
      !resolvedFromComplaint &&
      !hasUnboxingEvidence({
        unboxing_video_url: nextUnboxingVideo,
        unboxing_photo_urls: nextUnboxingPhotos
      })
    ) {
      throw new AppError(
        400,
        'ESCROW_UNBOXING_EVIDENCE_REQUIRED',
        'Tidak bisa mencairkan dana: video unboxing dan foto penerimaan pembeli wajib diunggah terlebih dahulu.'
      );
    }
  }

  updateEscrowRowById(db, existing.id, {
    status: input.status,
    ...(input.tracking_number !== undefined ? { tracking_number: input.tracking_number } : {}),
    ...(input.proof_image_url !== undefined ? { proof_image_url: input.proof_image_url } : {}),
    ...(input.shipping_video_url !== undefined
      ? { shipping_video_url: input.shipping_video_url }
      : {}),
    ...(input.shipping_receipt_image_url !== undefined
      ? { shipping_receipt_image_url: input.shipping_receipt_image_url }
      : {}),
    ...(input.shipping_photo_urls !== undefined
      ? { shipping_photo_urls: JSON.stringify(nextShippingPhotos) }
      : {}),
    ...(input.unboxing_video_url !== undefined
      ? { unboxing_video_url: input.unboxing_video_url }
      : {}),
    ...(input.unboxing_photo_urls !== undefined
      ? { unboxing_photo_urls: JSON.stringify(nextUnboxingPhotos) }
      : {}),
    ...(input.admin_note !== undefined ? { admin_note: input.admin_note } : {}),
    ...(input.status === 'pencairan_selesai' && !existing.disbursed_at
      ? { disbursed_at: now }
      : {}),
    updated_at: now
  });

  const after = getEscrowDetail(existing.id);
  return { before, after };
}

export function applyBuyerEscrowAction(
  id: string,
  input: BuyerEscrowActionRequest
): { before: Escrow; after: Escrow } {
  const db = getEscrowsDb();
  const existing = findEscrowByIdOrCode(db, id);
  if (!existing) {
    throw new AppError(404, 'ESCROW_NOT_FOUND', 'Transaksi rekber tidak ditemukan.');
  }

  const before = serializeEscrow(existing);
  const now = new Date().toISOString();

  if (input.action === 'submit_payment_proof') {
    if (before.status !== 'pengajuan' && before.status !== 'verifikasi_pembayaran') {
      throw new AppError(
        400,
        'ESCROW_INVALID_STAGE',
        'Bukti pembayaran hanya dapat dikirim pada tahap pengajuan atau verifikasi pembayaran.'
      );
    }
    const proofUrl = input.proof_image_url ?? before.proof_image_url;
    if (!proofUrl) {
      throw new AppError(
        400,
        'ESCROW_PAYMENT_PROOF_REQUIRED',
        'Bukti transfer pembayaran wajib diunggah.'
      );
    }
    updateEscrowRowById(db, existing.id, {
      status: 'verifikasi_pembayaran',
      proof_image_url: proofUrl,
      ...(input.payment_method ? { payment_method: input.payment_method } : {}),
      ...(input.note !== undefined ? { admin_note: input.note } : {}),
      updated_at: now
    });
    return { before, after: getEscrowDetail(existing.id) };
  }

  if (input.action === 'submit_shipping_proof') {
    if (
      before.status !== 'pengiriman' &&
      before.status !== 'verifikasi_pembayaran' &&
      before.status !== 'komplain'
    ) {
      throw new AppError(
        400,
        'ESCROW_INVALID_STAGE',
        'Bukti pengiriman hanya dapat dikirim pada tahap verifikasi, pengiriman, atau penggantian dari komplain.'
      );
    }
    const nextTracking =
      input.tracking_number !== undefined ? input.tracking_number : before.tracking_number;
    const nextShippingVideo =
      input.shipping_video_url !== undefined ? input.shipping_video_url : before.shipping_video_url;
    const nextShippingReceipt =
      input.shipping_receipt_image_url !== undefined
        ? input.shipping_receipt_image_url
        : before.shipping_receipt_image_url;
    const nextShippingPhotos =
      input.shipping_photo_urls !== undefined
        ? input.shipping_photo_urls.filter(Boolean)
        : before.shipping_photo_urls;

    if (!nextTracking || !nextTracking.trim()) {
      throw new AppError(
        400,
        'ESCROW_TRACKING_REQUIRED',
        'Nomor resi / nama kurir hewan wajib diisi.'
      );
    }
    if (!nextShippingReceipt && !nextShippingVideo && nextShippingPhotos.length === 0) {
      throw new AppError(
        400,
        'ESCROW_SHIPPING_EVIDENCE_REQUIRED',
        'Minimal unggah foto resi, foto kondisi paket, atau video packing pengiriman.'
      );
    }

    const nextHistory = [...before.shipping_history];
    const hasPrevShipping = hasShippingEvidence(before);
    const isChanged =
      nextTracking.trim() !== (before.tracking_number || '').trim() ||
      nextShippingVideo !== before.shipping_video_url ||
      nextShippingReceipt !== before.shipping_receipt_image_url ||
      JSON.stringify(nextShippingPhotos) !== JSON.stringify(before.shipping_photo_urls);

    if (hasPrevShipping && isChanged) {
      nextHistory.push({
        revision: nextHistory.length + 1,
        tracking_number: before.tracking_number,
        shipping_video_url: before.shipping_video_url,
        shipping_receipt_image_url: before.shipping_receipt_image_url,
        shipping_photo_urls: before.shipping_photo_urls,
        note: before.admin_note,
        recorded_at: before.updated_at
      });
    }

    updateEscrowRowById(db, existing.id, {
      ...(before.status === 'komplain' ? { status: 'pengiriman' } : {}),
      tracking_number: nextTracking.trim(),
      shipping_video_url: nextShippingVideo,
      shipping_receipt_image_url: nextShippingReceipt,
      shipping_photo_urls: JSON.stringify(nextShippingPhotos),
      shipping_history: JSON.stringify(nextHistory),
      ...(input.note !== undefined ? { admin_note: input.note } : {}),
      updated_at: now
    });
    return { before, after: getEscrowDetail(existing.id) };
  }

  if (input.action === 'confirm_received') {
    if (before.status !== 'pengiriman' && before.status !== 'penerimaan') {
      throw new AppError(
        400,
        'ESCROW_INVALID_STAGE',
        'Konfirmasi penerimaan hanya dapat dilakukan setelah tahap pengiriman.'
      );
    }
    if (!hasShippingEvidence(before)) {
      throw new AppError(
        400,
        'ESCROW_SHIPPING_EVIDENCE_REQUIRED',
        'Bukti pengiriman (resi / foto / video packing) belum direkam pada transaksi ini.'
      );
    }
    const nextUnboxingVideo =
      input.unboxing_video_url !== undefined ? input.unboxing_video_url : before.unboxing_video_url;
    const nextUnboxingPhotos =
      input.unboxing_photo_urls !== undefined
        ? input.unboxing_photo_urls.filter(Boolean)
        : before.unboxing_photo_urls;

    if (!nextUnboxingVideo) {
      throw new AppError(
        400,
        'ESCROW_UNBOXING_VIDEO_REQUIRED',
        'Video unboxing kondisi barang/hewan wajib diunggah sebelum konfirmasi penerimaan.'
      );
    }
    if (nextUnboxingPhotos.length === 0) {
      throw new AppError(
        400,
        'ESCROW_UNBOXING_PHOTO_REQUIRED',
        'Minimal 1 foto kondisi penerimaan wajib diunggah sebelum konfirmasi penerimaan.'
      );
    }

    updateEscrowRowById(db, existing.id, {
      status: 'penerimaan',
      unboxing_video_url: nextUnboxingVideo,
      unboxing_photo_urls: JSON.stringify(nextUnboxingPhotos),
      ...(input.note !== undefined ? { admin_note: input.note } : {}),
      updated_at: now
    });
    return { before, after: getEscrowDetail(existing.id) };
  }

  // open_complaint
  if (before.status !== 'pengiriman' && before.status !== 'penerimaan') {
    throw new AppError(
      400,
      'ESCROW_INVALID_STAGE',
      'Komplain hanya dapat diajukan pada tahap pengiriman atau penerimaan.'
    );
  }
  const nextUnboxingVideo =
    input.unboxing_video_url !== undefined ? input.unboxing_video_url : before.unboxing_video_url;
  const nextUnboxingPhotos =
    input.unboxing_photo_urls !== undefined
      ? input.unboxing_photo_urls.filter(Boolean)
      : before.unboxing_photo_urls;
  const nextShippingPhotos =
    input.shipping_photo_urls !== undefined
      ? input.shipping_photo_urls.filter(Boolean)
      : before.shipping_photo_urls;

  updateEscrowRowById(db, existing.id, {
    status: 'komplain',
    ...(!before.tracking_number && input.tracking_number ? { tracking_number: input.tracking_number } : {}),
    ...(!before.shipping_video_url && input.shipping_video_url
      ? { shipping_video_url: input.shipping_video_url }
      : {}),
    ...(!before.shipping_receipt_image_url && input.shipping_receipt_image_url
      ? { shipping_receipt_image_url: input.shipping_receipt_image_url }
      : {}),
    ...(before.shipping_photo_urls.length === 0 && nextShippingPhotos.length > 0
      ? { shipping_photo_urls: JSON.stringify(nextShippingPhotos) }
      : {}),
    ...(input.unboxing_video_url !== undefined ? { unboxing_video_url: nextUnboxingVideo } : {}),
    ...(input.unboxing_photo_urls !== undefined
      ? { unboxing_photo_urls: JSON.stringify(nextUnboxingPhotos) }
      : {}),
    ...(input.note !== undefined ? { admin_note: input.note } : {}),
    updated_at: now
  });

  const after = getEscrowDetail(existing.id);
  return { before, after };
}
