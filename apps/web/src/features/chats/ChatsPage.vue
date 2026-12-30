<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import type { ChatMessage, ChatThreadDetail } from '@tamansatwa/shared';
import {
  fetchChatThreadDetailApi,
  fetchChatThreadsApi,
  getChatStreamUrl,
  sendChatMessageApi,
  sendChatTypingApi
} from '@/shared/api/cms.api';
import AppButton from '@/shared/components/AppButton.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppPagination from '@/shared/components/AppPagination.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime } from '@/shared/lib/format';
import { playCmsNotifSound } from '@/shared/lib/notif-sound';
import { useUserAvatarLookup } from '@/shared/lib/user-avatars';
import { useAuthStore } from '@/shared/stores/auth.store';
import ChatThreadPanel from './ChatThreadPanel.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const queryClient = useQueryClient();
const { findUserAvatar } = useUserAvatarLookup();

const page = ref(1);
const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '');
const chatScope = ref<'all' | 'rekber'>('all');
const activeThread = ref<ChatThreadDetail | null>(null);
const autoOpenedForQuery = ref(false);
const typingLabel = ref('');

let activeEventSource: EventSource | null = null;
let typingClearTimer: ReturnType<typeof setTimeout> | null = null;
let lastTypingSentAt = 0;

function closeThreadStream(): void {
  if (activeEventSource) {
    activeEventSource.close();
    activeEventSource = null;
  }
  if (typingClearTimer) {
    clearTimeout(typingClearTimer);
    typingClearTimer = null;
  }
  typingLabel.value = '';
}

function connectThreadStream(threadId: string): void {
  closeThreadStream();
  if (typeof EventSource === 'undefined' || !threadId) return;

  const es = new EventSource(getChatStreamUrl(threadId));
  activeEventSource = es;

  es.addEventListener('message', (event) => {
    try {
      const msg = JSON.parse((event as MessageEvent).data || '{}') as ChatMessage;
      if (!msg?.id || !activeThread.value || activeThread.value.id !== msg.thread_id) return;
      if (!activeThread.value.messages.some((m) => m.id === msg.id)) {
        activeThread.value = {
          ...activeThread.value,
          messages: [...activeThread.value.messages, msg],
          last_message: msg.body,
          updated_at: msg.created_at
        };
        if (msg.sender_role !== 'admin') {
          playCmsNotifSound();
        }
      }
      typingLabel.value = '';
      void queryClient.invalidateQueries({ queryKey: ['chats'] });
    } catch {
      // ignore malformed SSE payload
    }
  });

  es.addEventListener('typing', (event) => {
    try {
      const payload = JSON.parse((event as MessageEvent).data || '{}') as {
        sender_role?: string;
        sender_name?: string;
        is_typing?: boolean;
      };
      const myName = authStore.currentUser?.full_name ?? 'Admin TAMANSATWA';
      if (payload.sender_role === 'admin' && payload.sender_name === myName) return;

      if (!payload.is_typing) {
        typingLabel.value = '';
        if (typingClearTimer) {
          clearTimeout(typingClearTimer);
          typingClearTimer = null;
        }
        return;
      }

      typingLabel.value = `${payload.sender_name || 'Pengguna'} sedang mengetik...`;
      if (typingClearTimer) clearTimeout(typingClearTimer);
      typingClearTimer = setTimeout(() => {
        typingLabel.value = '';
      }, 3200);
    } catch {
      // ignore malformed SSE payload
    }
  });
}

function handleTyping(isTyping: boolean): void {
  const threadId = activeThread.value?.id;
  if (!threadId) return;
  const senderName = authStore.currentUser?.full_name ?? 'Admin TAMANSATWA';

  if (!isTyping) {
    lastTypingSentAt = 0;
    void sendChatTypingApi(threadId, {
      sender_role: 'admin',
      sender_name: senderName,
      is_typing: false
    }).catch(() => undefined);
    return;
  }

  const now = Date.now();
  if (now - lastTypingSentAt < 1500) return;
  lastTypingSentAt = now;
  void sendChatTypingApi(threadId, {
    sender_role: 'admin',
    sender_name: senderName,
    is_typing: true
  }).catch(() => undefined);
}

watch(
  () => activeThread.value?.id ?? '',
  (nextId, prevId) => {
    if (nextId === prevId) return;
    if (nextId) {
      connectThreadStream(nextId);
    } else {
      closeThreadStream();
    }
  }
);

onBeforeUnmount(() => {
  closeThreadStream();
});

const canWrite = computed(() => authStore.hasPermission('chats:write'));

const chatsQuery = useQuery({
  queryKey: computed(() => ['chats', 'list', { page: page.value, q: searchQuery.value }]),
  queryFn: () =>
    fetchChatThreadsApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined
    }),
  refetchInterval: 8000
});

const sendMutation = useMutation({
  mutationFn: (payload: { threadId: string; body: string }) =>
    sendChatMessageApi(payload.threadId, {
      sender_role: 'admin',
      sender_name: authStore.currentUser?.full_name ?? 'Admin TAMANSATWA',
      body: payload.body
    }),
  onSuccess: async (_msg, vars) => {
    activeThread.value = await fetchChatThreadDetailApi(vars.threadId, { markRead: true });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['chats'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] })
    ]);
  }
});

async function openThread(id: string): Promise<void> {
  activeThread.value = await fetchChatThreadDetailApi(id, { markRead: true });
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['chats'] }),
    queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] })
  ]);
}

const backLabel = computed(() => {
  if (route.query.from === 'orders') return 'Kembali ke Pesanan Toko';
  if (route.query.from === 'escrows') return 'Kembali ke Transaksi Rekber';
  return 'Kembali ke Daftar Chat';
});

function handleCloseThread(): void {
  activeThread.value = null;
  if (route.query.from === 'escrows') {
    void router.push('/escrows');
  } else if (route.query.from === 'orders') {
    const orderCode = typeof route.query.orderCode === 'string' ? route.query.orderCode : '';
    void router.push(orderCode ? { path: '/orders', query: { orderCode } } : '/orders');
  }
}

const filteredThreads = computed(() => {
  const items = chatsQuery.data.value?.items ?? [];
  if (chatScope.value === 'rekber') {
    return items.filter((t) => t.listing_title.includes('[REKBER'));
  }
  return items;
});

function resolveStorefrontUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/v1/')) return path;
  return `http://127.0.0.1:5500/apps/storefront/${path.replace(/^\/+/, '')}`;
}

const storeProductThumbMap = reactive<Record<string, string>>({});

function extractProductImage(raw?: string | null): string {
  const str = String(raw || '').replace(/^\[\[REPLY:(\{[\s\S]*?\})\]\]\s*/i, '');
  const match = str.match(/^\[\[PRODUCT_CARD:(\{[\s\S]*?\})\]\]/);
  if (match?.[1]) {
    try {
      const prod = JSON.parse(match[1]) as { image?: string };
      return prod.image ? resolveStorefrontUrl(prod.image) : '';
    } catch {
      return '';
    }
  }
  return '';
}

function isStoreThread(th: { seller_name: string; listing_title: string }): boolean {
  return (
    th.seller_name === 'TAMANSATWA OFC' ||
    th.listing_title === 'Chat Admin Toko' ||
    th.listing_title.startsWith('[TOKO]')
  );
}

function resolveThreadThumb(th: {
  id?: string;
  seller_name: string;
  listing_title: string;
  listing_image_url?: string | null;
  last_message?: string | null;
}): string {
  const fromLastMsg = extractProductImage(th.last_message);
  if (fromLastMsg) return fromLastMsg;
  if (th.id && storeProductThumbMap[th.id]) {
    return storeProductThumbMap[th.id]!;
  }
  if (th.listing_image_url) {
    return resolveStorefrontUrl(th.listing_image_url);
  }
  if (isStoreThread(th)) {
    return resolveStorefrontUrl('images/avatar/avatar-tamansatwa.svg?v=2');
  }
  return resolveStorefrontUrl('images/iklan/iklan-bsh-1.jpg');
}

function hasCustomProductThumb(th: {
  id?: string;
  seller_name: string;
  listing_title: string;
  listing_image_url?: string | null;
  last_message?: string | null;
}): boolean {
  return Boolean(
    extractProductImage(th.last_message) ||
      (th.id && storeProductThumbMap[th.id]) ||
      th.listing_image_url
  );
}

function resolveBuyerAvatar(buyerName: string, buyerPhone?: string): string {
  return findUserAvatar({ name: buyerName, phone: buyerPhone });
}

watch(
  () => chatsQuery.data.value?.items,
  (items) => {
    if (!items?.length) return;
    for (const th of items) {
      if (!isStoreThread(th) || storeProductThumbMap[th.id] || extractProductImage(th.last_message)) {
        continue;
      }
      void fetchChatThreadDetailApi(th.id)
        .then((detail) => {
          const msgs = detail.messages ?? [];
          for (let i = msgs.length - 1; i >= 0; i -= 1) {
            const img = extractProductImage(msgs[i]?.body);
            if (img) {
              storeProductThumbMap[th.id] = img;
              break;
            }
          }
        })
        .catch(() => {});
    }
  },
  { immediate: true }
);

function buyerInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function formatLastMessage(raw: string): string {
  let str = String(raw || '').replace(/^\[\[REPLY:(\{[\s\S]*?\})\]\]\s*/i, '');
  const match = str.match(/^\[\[PRODUCT_CARD:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/);
  if (match?.[1]) {
    try {
      const prod = JSON.parse(match[1]) as { title?: string };
      const txt = (match[2] || '').trim();
      return `[${prod.title || 'Produk'}]${txt ? ` ${txt}` : ''}`;
    } catch {
      return str;
    }
  }
  return str;
}

watch(
  () => chatsQuery.data.value?.items,
  (items) => {
    if (autoOpenedForQuery.value || !searchQuery.value.trim() || !items?.length) {
      return;
    }
    autoOpenedForQuery.value = true;
    void openThread(items[0]!.id);
  },
  { immediate: true }
);

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = chatsQuery.data.value?.items ?? [];
  const total = chatsQuery.data.value?.meta.total ?? 0;
  const unreadTotal = items.reduce((sum, t) => sum + t.unread_count, 0);
  return [
    { label: 'Total Percakapan Chat', value: `${total} Thread`, badge: 'Live' },
    { label: 'Pesan Belum Terbaca', value: `${unreadTotal} Pesan`, badge: 'Aktif' },
    { label: 'Auto-Refresh Polling', value: '8 Detik', badge: 'Real-Time' }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <ChatThreadPanel
        v-if="activeThread"
        :thread="activeThread"
        :can-write="canWrite"
        :is-sending="sendMutation.isPending.value"
        :back-label="backLabel"
        :typing-label="typingLabel"
        @close="handleCloseThread"
        @send="(p) => sendMutation.mutate(p)"
        @typing="handleTyping"
      />

      <template v-else>
      <div class="toolbar-row">
        <div class="cms-search-box search-grow">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari judul iklan, nama pembeli, penjual, atau kode CHT..."
            @input="page = 1"
          />
        </div>
        <div class="chat-scope-tabs" role="tablist" aria-label="Filter jenis chat">
          <button
            type="button"
            class="chat-scope-btn"
            :class="{ 'is-active': chatScope === 'all' }"
            @click="chatScope = 'all'"
          >
            Semua
          </button>
          <button
            type="button"
            class="chat-scope-btn"
            :class="{ 'is-active': chatScope === 'rekber' }"
            @click="chatScope = 'rekber'"
          >
            Chat Rekber
          </button>
        </div>
      </div>

      <div v-if="chatsQuery.isLoading.value" class="cms-state-box">Memuat percakapan...</div>
      <div v-else-if="chatsQuery.isError.value" class="cms-state-box">
        Gagal memuat percakapan chat.
      </div>
      <div v-else-if="chatsQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Kode &amp; Iklan</th>
              <th>Pembeli &harr; Penjual</th>
              <th>Pesan Terakhir</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="th in filteredThreads" :key="th.id">
              <td>
                <div class="thread-cell">
                  <AppThumb
                    :src="resolveThreadThumb(th)"
                    :alt="th.listing_title"
                    size="sm"
                    :class="{ 'store-thumb': isStoreThread(th) && !hasCustomProductThumb(th) }"
                  />
                  <div class="thread-cell__meta">
                    <div class="thread-head">
                      <strong>{{ th.thread_code }}</strong>
                      <span v-if="th.listing_title.includes('[REKBER')" class="rekber-tag">REKBER</span>
                      <span v-else-if="isStoreThread(th)" class="toko-tag">TOKO</span>
                    </div>
                    <div class="sub-text thread-title">{{ th.listing_title }}</div>
                  </div>
                </div>
              </td>
              <td>
                <div class="party-cell">
                  <AppThumb
                    :src="resolveBuyerAvatar(th.buyer_name, th.buyer_phone)"
                    :alt="th.buyer_name"
                    size="sm"
                    shape="circle"
                    :fallback-text="buyerInitials(th.buyer_name)"
                  />
                  <div class="party-cell__meta">
                    <strong>{{ th.buyer_name }} &harr; {{ th.seller_name }}</strong>
                    <div class="sub-text">{{ formatDateTime(th.updated_at) }}</div>
                  </div>
                </div>
              </td>
              <td class="last-msg">{{ formatLastMessage(th.last_message) }}</td>
              <td>
                <StatusBadge
                  :tone="th.unread_count > 0 ? 'warning' : 'success'"
                  :label="th.unread_count > 0 ? `${th.unread_count} baru` : 'Terbaca'"
                />
              </td>
              <td>
                <AppButton variant="secondary" icon="ri-chat-3-line" @click="openThread(th.id)">
                  Buka Chat
                </AppButton>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="chatsQuery.data.value.meta.total_pages"
          :total="chatsQuery.data.value.meta.total"
          unit-label="percakapan"
        />
      </div>
      </template>
    </section>
  </AppShell>
</template>

<style scoped>
.toolbar-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.search-grow {
  flex: 1;
}

.sub-text {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.last-msg {
  max-width: 280px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-scope-tabs {
  display: inline-flex;
  gap: 6px;
}

.chat-scope-btn {
  height: 36px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.chat-scope-btn.is-active {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent-bright);
  font-weight: 600;
}

.thread-cell,
.party-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.thread-cell__meta,
.party-cell__meta {
  min-width: 0;
}

.thread-title {
  max-width: 240px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.store-thumb {
  background: #323232 !important;
  padding: 6px;
}

.thread-head {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.toko-tag {
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(46, 184, 114, 0.16);
  border: 1px solid rgba(46, 184, 114, 0.35);
  color: #4ade80;
  font-size: 10px;
  font-weight: 600;
}

.rekber-tag {
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #fbbf24;
  font-size: 10px;
  font-weight: 600;
}
</style>
