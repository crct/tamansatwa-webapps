import { createRoute, z } from '@hono/zod-openapi';
import { streamSSE } from 'hono/streaming';
import { ChatSenderRoleSchema } from '@tamansatwa/shared';
import { verifyAccessToken } from '@/infra/auth-tokens.js';
import { getDatabaseBundle } from '@/infra/database.js';
import { AppError } from '@/infra/errors.js';
import { isCmsStaff, matchesActorContact, requireAuth, resolveActorIdentity } from '@/infra/middleware.js';
import { createModuleRouter } from '@/infra/openapi.js';
import { rateLimit } from '@/infra/rate-limit.js';
import { recordAuditLog } from '@/modules/audit/index.js';
import { subscribeChatThread } from './chats.realtime.js';
import {
  appendChatMessage,
  createChatThread,
  getChatThreadDetail,
  listChatThreads,
  notifyChatTyping,
  resolveChatThreadId
} from './chats.service.js';
import {
  ChatMessageSchema,
  ChatThreadDetailSchema,
  ChatThreadIdParamSchema,
  ChatThreadListQuerySchema,
  ChatThreadListResponseSchema,
  CreateChatThreadRequestSchema,
  ErrorEnvelopeSchema,
  SendChatMessageRequestSchema
} from './schemas.js';

export const chatsRouter = createModuleRouter();

const chatCreateThreadRateLimit = rateLimit({
  keyPrefix: 'chats:create_thread',
  max: 10,
  windowMs: 5 * 60_000,
  message: 'Terlalu banyak percakapan baru dalam waktu singkat. Silakan tunggu beberapa menit.'
});

const chatSendMessageRateLimit = rateLimit({
  keyPrefix: 'chats:send_message',
  max: 30,
  windowMs: 60_000,
  message: 'Pengiriman pesan terlalu cepat. Silakan tunggu sebentar.'
});

const SHORTENER_OR_EXT_PATTERN =
  /\b(?:bit\.ly|tinyurl\.com|s\.id|cutt\.ly|t\.ly|rb\.gy|shorturl\.at|wa\.me|t\.me|linktr\.ee)\/\S*/i;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>()]+/gi;

function isAllowedOfficialUrl(rawUrl: string): boolean {
  try {
    const normalized = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
    const host = new URL(normalized).hostname.toLowerCase();
    return host === 'tamansatwa.id' || host.endsWith('.tamansatwa.id');
  } catch {
    return false;
  }
}

function assertNoExternalLinks(rawBody: string | undefined): void {
  if (!rawBody) return;
  // Strip internal structured markers (product cards, reply metadata, official upload media)
  const visibleText = rawBody
    .replace(/\[\[PRODUCT_CARD:[\s\S]*?\]\]/g, '')
    .replace(/\[\[REPLY:[\s\S]*?\]\]/g, '')
    .replace(/\[\[MEDIA:\{"url":"\/v1\/uploads\/\d{4}-\d{2}\/[a-zA-Z0-9._-]+","kind":"(?:image|video)"\}\]/g, '')
    .replace(/\[\[MEDIA:\{"url":"\/v1\/uploads\/\d{4}-\d{2}\/[a-zA-Z0-9._-]+","kind":"(?:image|video)"\}\]\]/g, '')
    .replace(/\[\[IMAGE:\/v1\/uploads\/[^\]]+\]\]/g, '');

  if (SHORTENER_OR_EXT_PATTERN.test(visibleText)) {
    throw new AppError(
      400,
      'EXTERNAL_LINK_BLOCKED',
      'Demi keamanan bersama, pengiriman tautan/link eksternal tidak diizinkan di dalam chat.'
    );
  }

  const urls = visibleText.match(URL_PATTERN) ?? [];
  for (const url of urls) {
    if (!isAllowedOfficialUrl(url)) {
      throw new AppError(
        400,
        'EXTERNAL_LINK_BLOCKED',
        'Demi keamanan bersama, pengiriman tautan/link eksternal tidak diizinkan di dalam chat.'
      );
    }
  }
}

function isThreadParticipant(
  actor: { sub: string; role_code: string } | null | undefined,
  thread: { buyer_phone: string | null; buyer_name: string; seller_phone: string | null; seller_name: string }
): boolean {
  if (isCmsStaff(actor as Parameters<typeof isCmsStaff>[0])) return true;
  const identity = actor?.sub ? resolveActorIdentity(actor.sub) : null;
  if (!identity) return false;
  return (
    matchesActorContact(identity, thread.buyer_phone, thread.buyer_name) ||
    matchesActorContact(identity, thread.seller_phone, thread.seller_name)
  );
}

chatsRouter.openapi(
  createRoute({
    method: 'get',
    path: '/',
    tags: ['Chats'],
    summary: 'Daftar thread chat pembeli & penjual',
    middleware: [requireAuth()] as const,
    request: { query: ChatThreadListQuerySchema },
    responses: {
      200: { description: 'Daftar percakapan', content: { 'application/json': { schema: ChatThreadListResponseSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const query = c.req.valid('query');
    const result = listChatThreads(query);
    if (isCmsStaff(actor)) {
      return c.json(result, 200);
    }
    const filtered = result.items.filter((t) => isThreadParticipant(actor, t));
    return c.json(
      {
        items: filtered,
        meta: {
          ...result.meta,
          total: filtered.length,
          total_pages: filtered.length > 0 ? 1 : 0
        }
      },
      200
    );
  }
);

chatsRouter.openapi(
  createRoute({
    method: 'get',
    path: '/{id}',
    tags: ['Chats'],
    summary: 'Detail percakapan & riwayat pesan',
    middleware: [requireAuth()] as const,
    request: { params: ChatThreadIdParamSchema },
    responses: {
      200: { description: 'Detail percakapan', content: { 'application/json': { schema: ChatThreadDetailSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const markRead = isCmsStaff(actor) && c.req.query('mark_read') === 'admin';
    const detail = getChatThreadDetail(c.req.valid('param').id, markRead);
    if (!isThreadParticipant(actor, detail)) {
      throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengakses percakapan ini.');
    }
    return c.json(detail, 200);
  }
);

chatsRouter.openapi(
  createRoute({
    method: 'post',
    path: '/',
    tags: ['Chats'],
    summary: 'Buka percakapan baru dari Storefront (`iklan-detail.html` / `chat.html`)',
    middleware: [chatCreateThreadRateLimit, requireAuth()] as const,
    request: { body: { required: true, content: { 'application/json': { schema: CreateChatThreadRequestSchema } } } },
    responses: {
      201: { description: 'Percakapan dibuat', content: { 'application/json': { schema: ChatThreadDetailSchema } } },
      400: { description: 'Validasi gagal', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      429: { description: 'Rate limited', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const body = c.req.valid('json');
    if (!isCmsStaff(actor)) {
      assertNoExternalLinks(body.initial_message);
    }
    const created = createChatThread(body);
    recordAuditLog({
      actor_user_id: actor?.sub,
      actor_email: actor?.email ?? 'storefront-chat',
      action: 'chats.create_thread',
      resource_type: 'chat_thread',
      resource_id: created.id,
      after_state: { thread_code: created.thread_code },
      request_id: c.get('requestId')
    });
    return c.json(created, 201);
  }
);

chatsRouter.openapi(
  createRoute({
    method: 'post',
    path: '/{id}/messages',
    tags: ['Chats'],
    summary: 'Kirim balasan pesan ke thread chat',
    middleware: [chatSendMessageRateLimit, requireAuth()] as const,
    request: {
      params: ChatThreadIdParamSchema,
      body: { required: true, content: { 'application/json': { schema: SendChatMessageRequestSchema } } }
    },
    responses: {
      201: { description: 'Pesan terkirim', content: { 'application/json': { schema: ChatMessageSchema } } },
      400: { description: 'Tautan eksternal atau input tidak valid', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      404: { description: 'Percakapan tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      429: { description: 'Rate limited', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    if (!isCmsStaff(actor)) {
      if (body.sender_role === 'admin') {
        throw new AppError(403, 'FORBIDDEN', 'Hanya admin yang dapat mengirim pesan sebagai admin.');
      }
      assertNoExternalLinks(body.body);
      const existing = getChatThreadDetail(id, false);
      if (!isThreadParticipant(actor, existing)) {
        throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengirim pesan pada percakapan ini.');
      }
    }
    const { message } = appendChatMessage(id, body);
    recordAuditLog({
      actor_user_id: actor?.sub,
      actor_email: actor?.email ?? message.sender_name,
      action: 'chats.send_message',
      resource_type: 'chat_message',
      resource_id: message.id,
      after_state: { thread_id: message.thread_id, sender_role: message.sender_role },
      request_id: c.get('requestId')
    });
    return c.json(message, 201);
  }
);

chatsRouter.openapi(
  createRoute({
    method: 'post',
    path: '/{id}/typing',
    tags: ['Chats'],
    summary: 'Broadcast indikator sedang mengetik pada thread chat',
    middleware: [requireAuth()] as const,
    request: {
      params: ChatThreadIdParamSchema,
      body: {
        required: true,
        content: {
          'application/json': {
            schema: z.object({
              sender_role: ChatSenderRoleSchema,
              sender_name: z.string().min(1).max(120),
              is_typing: z.boolean().optional().default(true)
            })
          }
        }
      }
    },
    responses: {
      200: {
        description: 'Status mengetik dikirim',
        content: { 'application/json': { schema: z.object({ ok: z.boolean() }) } }
      },
      401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorEnvelopeSchema } } },
      404: { description: 'Percakapan tidak ditemukan', content: { 'application/json': { schema: ErrorEnvelopeSchema } } }
    }
  }),
  (c) => {
    const actor = c.get('actor');
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    if (!isCmsStaff(actor)) {
      if (body.sender_role === 'admin') {
        throw new AppError(403, 'FORBIDDEN', 'Hanya admin yang dapat mengirim status mengetik sebagai admin.');
      }
      const existing = getChatThreadDetail(id, false);
      if (!isThreadParticipant(actor, existing)) {
        throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengakses percakapan ini.');
      }
    }
    return c.json(notifyChatTyping(id, body), 200);
  }
);

chatsRouter.get('/:id/stream', async (c) => {
  const header = c.req.header('authorization') ?? '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const queryToken = (c.req.query('token') ?? '').trim();
  const rawToken = bearer || queryToken;
  if (!rawToken) {
    throw new AppError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan untuk stream percakapan.');
  }
  const actor = await verifyAccessToken(rawToken);
  const userRow = getDatabaseBundle()
    .sqlite.prepare('SELECT is_active, deleted_at FROM users WHERE id = ?')
    .get(actor.sub) as { is_active: number; deleted_at: string | null } | undefined;
  if (!userRow || userRow.is_active !== 1 || userRow.deleted_at !== null) {
    throw new AppError(401, 'USER_INACTIVE', 'Akun pengguna tidak aktif.');
  }
  const rawId = c.req.param('id');
  const detail = getChatThreadDetail(rawId, false);
  if (!isThreadParticipant(actor, detail)) {
    throw new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki izin memantau percakapan ini.');
  }

  const threadId = resolveChatThreadId(rawId);
  return streamSSE(c, async (stream) => {
    let closed = false;
    await stream.writeSSE({
      event: 'connected',
      data: JSON.stringify({ thread_id: threadId })
    });

    const unsubscribe = subscribeChatThread(threadId, (ev) => {
      if (closed) return;
      void stream.writeSSE({
        event: ev.type,
        data: JSON.stringify(ev.data)
      });
    });

    const heartbeat = setInterval(() => {
      if (closed) return;
      void stream.writeSSE({ event: 'ping', data: '{}' });
    }, 20000);

    stream.onAbort(() => {
      closed = true;
      clearInterval(heartbeat);
      unsubscribe();
    });

    await new Promise<void>((resolve) => {
      stream.onAbort(resolve);
    });
  });
});
