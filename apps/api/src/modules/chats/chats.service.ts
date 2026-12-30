import crypto from 'node:crypto';
import { inArray } from 'drizzle-orm';
import { ChatSenderRoleSchema, type ChatSenderRole } from '@tamansatwa/shared';
import { escrowsTable, listingsTable } from '@/db/schema.js';
import { AppError } from '@/infra/errors.js';
import { publishChatEvent } from './chats.realtime.js';
import {
  findChatThreadByIdOrCode,
  findChatThreadRows,
  findMessagesByThreadId,
  getChatsDb,
  insertChatMessage,
  insertChatThread,
  updateChatThreadSummary,
  type ChatMessageRow,
  type ChatThreadRow
} from './chats.repository.js';
import type {
  ChatMessage,
  ChatThread,
  ChatThreadDetail,
  ChatThreadListQuery,
  ChatThreadListResponse,
  CreateChatThreadRequest,
  SendChatMessageRequest
} from './schemas.js';

function serializeThread(row: ChatThreadRow, listingImageUrl?: string | null): ChatThread {
  return {
    id: row.id,
    thread_code: row.thread_code,
    listing_id: row.listing_id,
    listing_title: row.listing_title,
    listing_image_url: listingImageUrl ?? null,
    buyer_name: row.buyer_name,
    buyer_phone: row.buyer_phone,
    seller_name: row.seller_name,
    seller_phone: row.seller_phone,
    last_message: row.last_message,
    unread_count: row.unread_count,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function resolveThreadImages(rows: ChatThreadRow[]): Map<string, string> {
  const db = getChatsDb();
  const result = new Map<string, string>();
  const listingIds: string[] = [];
  const escrowCodes: string[] = [];

  for (const row of rows) {
    if (
      row.seller_name === 'TAMANSATWA OFC' ||
      row.listing_title === 'Chat Admin Toko' ||
      row.listing_title.startsWith('[TOKO]')
    ) {
      result.set(row.id, 'images/avatar/avatar-tamansatwa.svg?v=2');
      continue;
    }
    const rkbMatch = row.listing_title.match(/TRX-RKB-[A-Z0-9-]+/i);
    if (rkbMatch?.[0]) {
      escrowCodes.push(rkbMatch[0].toUpperCase());
    } else if (row.listing_id) {
      listingIds.push(row.listing_id);
    }
  }

  const escrowImgByCode = new Map<string, string>();
  if (escrowCodes.length > 0) {
    const escRows = db
      .select({ code: escrowsTable.escrow_code, img: escrowsTable.ad_image_url })
      .from(escrowsTable)
      .where(inArray(escrowsTable.escrow_code, escrowCodes))
      .all();
    for (const e of escRows) {
      if (e.img) escrowImgByCode.set(e.code.toUpperCase(), e.img);
    }
  }

  const listingImgById = new Map<string, string>();
  if (listingIds.length > 0) {
    const lstRows = db
      .select({ id: listingsTable.id, img: listingsTable.image_url })
      .from(listingsTable)
      .where(inArray(listingsTable.id, listingIds))
      .all();
    for (const l of lstRows) {
      if (l.img) listingImgById.set(l.id, l.img);
    }
  }

  for (const row of rows) {
    if (result.has(row.id)) continue;
    const rkbMatch = row.listing_title.match(/TRX-RKB-[A-Z0-9-]+/i);
    const byEscrow = rkbMatch?.[0] ? escrowImgByCode.get(rkbMatch[0].toUpperCase()) : undefined;
    const byListing = row.listing_id ? listingImgById.get(row.listing_id) : undefined;
    result.set(row.id, byEscrow || byListing || 'images/iklan/iklan-bsh-1.jpg');
  }

  return result;
}

function serializeMessage(row: ChatMessageRow): ChatMessage {
  const roleParsed = ChatSenderRoleSchema.safeParse(row.sender_role);
  return {
    id: row.id,
    thread_id: row.thread_id,
    sender_role: roleParsed.success ? roleParsed.data : 'buyer',
    sender_name: row.sender_name,
    body: row.body,
    created_at: row.created_at
  };
}

export function listChatThreads(query: ChatThreadListQuery): ChatThreadListResponse {
  const { rows, total } = findChatThreadRows(getChatsDb(), query);
  const imageMap = resolveThreadImages(rows);
  return {
    items: rows.map((row) => serializeThread(row, imageMap.get(row.id))),
    meta: {
      page: query.page,
      page_size: query.page_size,
      total,
      total_pages: Math.ceil(total / query.page_size)
    }
  };
}

export function getChatThreadDetail(idOrCode: string, markReadByAdmin = false): ChatThreadDetail {
  const db = getChatsDb();
  let thread = findChatThreadByIdOrCode(db, idOrCode);
  if (!thread) {
    throw new AppError(404, 'CHAT_THREAD_NOT_FOUND', 'Percakapan tidak ditemukan.');
  }
  if (markReadByAdmin && thread.unread_count > 0) {
    updateChatThreadSummary(db, thread.id, thread.last_message, 0, thread.updated_at);
    thread = { ...thread, unread_count: 0 };
  }
  const imageMap = resolveThreadImages([thread]);
  const messages = findMessagesByThreadId(db, thread.id).map(serializeMessage);
  return {
    ...serializeThread(thread, imageMap.get(thread.id)),
    messages
  };
}

export function createChatThread(input: CreateChatThreadRequest): ChatThreadDetail {
  const db = getChatsDb();
  const now = new Date().toISOString();
  const threadId = `cht-${crypto.randomBytes(4).toString('hex')}`;
  const threadCode = `CHT-${crypto.randomInt(100000, 999999)}`;

  insertChatThread(db, {
    id: threadId,
    thread_code: threadCode,
    listing_id: input.listing_id ?? null,
    listing_title: input.listing_title,
    buyer_name: input.buyer_name,
    buyer_phone: input.buyer_phone,
    seller_name: input.seller_name,
    seller_phone: input.seller_phone,
    last_message: input.initial_message,
    unread_count: 1,
    created_at: now,
    updated_at: now
  });

  insertChatMessage(db, {
    id: `msg-${crypto.randomBytes(4).toString('hex')}`,
    thread_id: threadId,
    sender_role: 'buyer',
    sender_name: input.buyer_name,
    body: input.initial_message,
    created_at: now
  });

  return getChatThreadDetail(threadId);
}

export function appendChatMessage(
  idOrCode: string,
  input: SendChatMessageRequest
): { message: ChatMessage; thread: ChatThreadDetail } {
  const db = getChatsDb();
  const thread = findChatThreadByIdOrCode(db, idOrCode);
  if (!thread) {
    throw new AppError(404, 'CHAT_THREAD_NOT_FOUND', 'Percakapan tidak ditemukan.');
  }

  const now = new Date().toISOString();
  const msgId = `msg-${crypto.randomBytes(4).toString('hex')}`;
  const row: ChatMessageRow = {
    id: msgId,
    thread_id: thread.id,
    sender_role: input.sender_role,
    sender_name: input.sender_name,
    body: input.body,
    created_at: now
  };
  insertChatMessage(db, row);

  const nextUnread = input.sender_role === 'admin' ? 0 : thread.unread_count + 1;
  updateChatThreadSummary(db, thread.id, input.body, nextUnread, now);

  const message = serializeMessage(row);
  publishChatEvent(thread.id, { type: 'message', data: message });
  publishChatEvent(thread.id, {
    type: 'typing',
    data: {
      thread_id: thread.id,
      sender_role: message.sender_role,
      sender_name: message.sender_name,
      is_typing: false,
      at: now
    }
  });

  return {
    message,
    thread: getChatThreadDetail(thread.id)
  };
}

export function resolveChatThreadId(idOrCode: string): string {
  const thread = findChatThreadByIdOrCode(getChatsDb(), idOrCode);
  if (!thread) {
    throw new AppError(404, 'CHAT_THREAD_NOT_FOUND', 'Percakapan tidak ditemukan.');
  }
  return thread.id;
}

export function notifyChatTyping(
  idOrCode: string,
  input: { sender_role: ChatSenderRole; sender_name: string; is_typing: boolean }
): { ok: boolean } {
  const threadId = resolveChatThreadId(idOrCode);
  publishChatEvent(threadId, {
    type: 'typing',
    data: {
      thread_id: threadId,
      sender_role: input.sender_role,
      sender_name: input.sender_name,
      is_typing: input.is_typing,
      at: new Date().toISOString()
    }
  });
  return { ok: true };
}
