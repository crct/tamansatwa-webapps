<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { ChatThreadDetail, Product, ProductListResponse } from '@tamansatwa/shared';
import { apiRequest } from '@/shared/api/http-client';
import { useAuthStore } from '@/shared/stores/auth.store';
import AppButton from '@/shared/components/AppButton.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime, formatRupiah } from '@/shared/lib/format';

const props = defineProps<{
  thread: ChatThreadDetail | null;
  canWrite: boolean;
  isSending: boolean;
  backLabel?: string;
  typingLabel?: string;
}>();

const emit = defineEmits<{
  close: [];
  send: [payload: { threadId: string; body: string }];
  typing: [isTyping: boolean];
}>();

const replyText = ref('');
const replyInputEl = ref<HTMLInputElement | null>(null);
const attachInputEl = ref<HTMLInputElement | null>(null);
const isUploadingMedia = ref(false);
const chatFeedEl = ref<HTMLDivElement | null>(null);
const replyingTo = ref<{ sender: string; product?: string; image?: string; text: string } | null>(null);
const showProductPicker = ref(false);
const productSearch = ref('');
const catalogProducts = ref<Product[]>([]);
const isLoadingProducts = ref(false);
const mentionedProduct = ref<ParsedProductCard | null>(null);
const isAtMentionTrigger = ref(false);
const adImageUrl = ref('images/iklan/iklan-bsh-1.jpg');
const escrowAmount = ref<number | null>(null);
const escrowStatus = ref('');

const STOREFRONT_BASE = 'http://127.0.0.1:5500/apps/storefront/';

function resolveStorefrontAsset(path: string): string {
  if (!path) return `${STOREFRONT_BASE}images/avatar/avatar-tamansatwa.svg?v=2`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${STOREFRONT_BASE}${path.replace(/^\/+/, '')}`;
}

interface ParsedProductCard {
  id?: string;
  title?: string;
  price?: string;
  image?: string;
}

interface ParsedReplyQuote {
  sender?: string;
  product?: string;
  image?: string;
  text?: string;
}

interface ParsedMediaAttachment {
  url: string;
  kind: 'image' | 'video';
}

function parseChatBody(rawBody: string): {
  reply: ParsedReplyQuote | null;
  media: ParsedMediaAttachment | null;
  product: ParsedProductCard | null;
  text: string;
} {
  let str = String(rawBody || '');
  let reply: ParsedReplyQuote | null = null;
  let media: ParsedMediaAttachment | null = null;
  const replyMatch = str.match(/^\[\[REPLY:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/);
  if (replyMatch?.[1]) {
    try {
      reply = JSON.parse(replyMatch[1]) as ParsedReplyQuote;
      str = (replyMatch[2] || '').trim();
    } catch {
      // ignore malformed JSON
    }
  }
  const mediaMatch = str.match(/^\[\[MEDIA:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/);
  if (mediaMatch?.[1]) {
    try {
      const mObj = JSON.parse(mediaMatch[1]) as { url?: string; kind?: string };
      if (mObj?.url && /^\/v1\/uploads\/\d{4}-\d{2}\/[a-zA-Z0-9._-]+$/.test(mObj.url)) {
        media = { url: mObj.url, kind: mObj.kind === 'video' ? 'video' : 'image' };
      }
      str = (mediaMatch[2] || '').trim();
    } catch {
      // ignore malformed JSON
    }
  }
  const match = str.match(/^\[\[PRODUCT_CARD:(\{[\s\S]*?\})\]\]\s*([\s\S]*)$/);
  if (match?.[1]) {
    try {
      const prod = JSON.parse(match[1]) as ParsedProductCard;
      return { reply, media, product: prod, text: (match[2] || '').trim() };
    } catch {
      // ignore malformed JSON
    }
  }
  return { reply, media, product: null, text: str };
}

async function handleAttachFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !props.thread) return;
  const isVideo = file.type.startsWith('video/');
  const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    window.alert(isVideo ? 'Ukuran video maksimal 50 MB.' : 'Ukuran gambar maksimal 10 MB.');
    return;
  }
  isUploadingMedia.value = true;
  try {
    const fd = new FormData();
    fd.append('file', file);
    const token = useAuthStore().session?.access_token;
    const base = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/v1';
    const res = await fetch(`${base}/uploads`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd
    });
    const uploaded = (await res.json().catch(() => null)) as { url?: string; mime_type?: string; message?: string } | null;
    if (!res.ok || !uploaded?.url) {
      throw new Error(uploaded?.message || 'Gagal mengunggah lampiran.');
    }
    const kind: 'image' | 'video' = String(uploaded.mime_type || file.type).startsWith('video/') ? 'video' : 'image';
    const caption = replyText.value.trim();
    const mediaPrefix = `[[MEDIA:${JSON.stringify({ url: uploaded.url, kind })}]]`;
    const combined = caption ? `${mediaPrefix}\n${caption}` : mediaPrefix;
    const body = replyingTo.value
      ? `[[REPLY:${JSON.stringify(replyingTo.value)}]]\n${combined}`
      : combined;
    emit('typing', false);
    emit('send', { threadId: props.thread.id, body });
    replyText.value = '';
    replyingTo.value = null;
  } catch (err) {
    window.alert(err instanceof Error ? err.message : 'Gagal mengunggah lampiran.');
  } finally {
    isUploadingMedia.value = false;
  }
}

function startReply(msg: { sender_name: string; body: string }): void {
  const parsed = parseChatBody(msg.body);
  replyingTo.value = {
    sender: msg.sender_name,
    product: parsed.product?.title || undefined,
    image: parsed.product?.image || undefined,
    text: parsed.text || parsed.product?.title || ''
  };
  replyInputEl.value?.focus();
}

const isStoreThread = computed(
  () =>
    props.thread?.seller_name === 'TAMANSATWA OFC' ||
    props.thread?.listing_title === 'Chat Admin Toko' ||
    String(props.thread?.listing_title || '').startsWith('[TOKO]')
);

const escrowCode = computed(() => {
  const title = props.thread?.listing_title ?? '';
  const match = title.match(/TRX-RKB-[A-Z0-9-]+/i);
  return match ? match[0].toUpperCase() : '';
});

const cleanListingTitle = computed(() => {
  const title = props.thread?.listing_title ?? '';
  return title.replace(/^\[REKBER[^\]]*\]\s*/i, '').trim() || title;
});

function buildWaUrl(phone: string): string {
  const digits = String(phone || '').replace(/\D+/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

watch(
  [() => props.thread?.id, () => props.thread?.messages?.length ?? 0],
  async () => {
    const msgs = props.thread?.messages ?? [];
    let productCardImg = '';
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      const m = String(msgs[i]?.body || '').match(/^\[\[PRODUCT_CARD:(\{[\s\S]*?\})\]\]/);
      if (m?.[1]) {
        try {
          const parsed = JSON.parse(m[1]) as { image?: string };
          if (parsed.image) {
            productCardImg = parsed.image;
            break;
          }
        } catch {
          // ignore malformed product card
        }
      }
    }
    adImageUrl.value =
      productCardImg ||
      (isStoreThread.value
        ? `${STOREFRONT_BASE}images/avatar/avatar-tamansatwa.svg?v=2`
        : 'images/iklan/iklan-bsh-1.jpg');
    escrowAmount.value = null;
    escrowStatus.value = '';
    if (!props.thread) return;

    if (escrowCode.value) {
      try {
        const esc = await apiRequest<{
          ad_image_url?: string;
          total_transfer?: number;
          status?: string;
        }>(`/escrows/${encodeURIComponent(escrowCode.value)}`);
        if (esc.ad_image_url) adImageUrl.value = esc.ad_image_url;
        if (typeof esc.total_transfer === 'number') escrowAmount.value = esc.total_transfer;
        if (esc.status) escrowStatus.value = esc.status;
        return;
      } catch {
        // Fallback to listing lookup below
      }
    }

    if (props.thread.listing_id) {
      try {
        const listing = await apiRequest<{ image_url?: string; price?: number }>(
          `/listings/${encodeURIComponent(props.thread.listing_id)}`
        );
        if (listing.image_url) adImageUrl.value = listing.image_url;
        if (typeof listing.price === 'number') escrowAmount.value = listing.price;
      } catch {
        // Keep default thumbnail
      }
    }
  },
  { immediate: true }
);

async function ensureCatalogProducts(): Promise<void> {
  if (catalogProducts.value.length > 0 || isLoadingProducts.value) return;
  isLoadingProducts.value = true;
  try {
    const res = await apiRequest<ProductListResponse>('/products', {
      query: { page: 1, page_size: 100 }
    });
    catalogProducts.value = res.items ?? [];
  } catch {
    catalogProducts.value = [];
  } finally {
    isLoadingProducts.value = false;
  }
}

async function toggleProductPicker(): Promise<void> {
  showProductPicker.value = !showProductPicker.value;
  isAtMentionTrigger.value = false;
  if (showProductPicker.value) {
    productSearch.value = '';
    await ensureCatalogProducts();
  }
}

const filteredCatalogProducts = computed(() => {
  const q = productSearch.value.trim().toLowerCase();
  const list = catalogProducts.value;
  if (!q) return list.slice(0, 20);
  return list
    .filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        String(p.sub_category || '').toLowerCase().includes(q)
    )
    .slice(0, 20);
});

function selectMentionProduct(prod: Product): void {
  mentionedProduct.value = {
    id: prod.id,
    title: prod.title,
    price: formatRupiah(prod.price),
    image: prod.image_url || 'images/avatar/avatar-tamansatwa.svg?v=2'
  };
  if (isAtMentionTrigger.value) {
    replyText.value = replyText.value.replace(/(?:^|\s)@[^\s]*$/, '').trimStart();
  }
  showProductPicker.value = false;
  isAtMentionTrigger.value = false;
  productSearch.value = '';
  void nextTick(() => replyInputEl.value?.focus());
}

function handleReplyInput(): void {
  emit('typing', Boolean(replyText.value.trim()));
  const atMatch = replyText.value.match(/(?:^|\s)@([^\s]*)$/);
  if (atMatch) {
    isAtMentionTrigger.value = true;
    productSearch.value = atMatch[1] ?? '';
    showProductPicker.value = true;
    void ensureCatalogProducts();
  } else if (isAtMentionTrigger.value) {
    showProductPicker.value = false;
    isAtMentionTrigger.value = false;
  }
}

function handleSend(): void {
  const text = replyText.value.trim();
  if ((!text && !mentionedProduct.value) || !props.thread) return;
  let content = text;
  if (mentionedProduct.value) {
    const prodPrefix = `[[PRODUCT_CARD:${JSON.stringify(mentionedProduct.value)}]]`;
    content = content ? `${prodPrefix}\n${content}` : prodPrefix;
  }
  const body = replyingTo.value
    ? `[[REPLY:${JSON.stringify(replyingTo.value)}]]\n${content}`
    : content;
  emit('typing', false);
  emit('send', { threadId: props.thread.id, body });
  replyText.value = '';
  replyingTo.value = null;
  mentionedProduct.value = null;
  showProductPicker.value = false;
  isAtMentionTrigger.value = false;
}

watch(
  [() => props.thread?.messages?.length ?? 0, () => props.typingLabel ?? ''],
  async () => {
    await nextTick();
    if (chatFeedEl.value) {
      chatFeedEl.value.scrollTop = chatFeedEl.value.scrollHeight;
    }
  }
);
</script>

<template>
  <div v-if="thread" class="inline-chat-panel">
    <div class="inline-chat-topbar">
      <AppButton variant="secondary" icon="ri-arrow-left-line" @click="emit('close')">
        {{ props.backLabel || 'Kembali ke Daftar Chat' }}
      </AppButton>
      <StatusBadge
        :tone="thread.unread_count > 0 ? 'warning' : 'success'"
        :label="`${thread.messages.length} pesan`"
      />
    </div>

    <div class="chat-summary-card">
      <AppThumb :src="adImageUrl" :alt="cleanListingTitle" size="md" />
      <div class="chat-summary-info">
        <div class="chat-summary-badges">
          <span class="code-pill">{{ thread.thread_code }}</span>
          <span v-if="isStoreThread" class="store-pill">TOKO</span>
          <span v-if="escrowCode" class="rekber-pill">{{ escrowCode }}</span>
        </div>
        <h2 class="modal-title">{{ cleanListingTitle }}</h2>
        <div v-if="escrowAmount !== null" class="chat-summary-price">
          {{ formatRupiah(escrowAmount) }}
          <span v-if="escrowStatus" class="chat-summary-status">&middot; {{ escrowStatus.replace(/_/g, ' ') }}</span>
        </div>
      </div>
    </div>

    <div class="party-grid">
      <div class="party-card">
        <span class="party-role">Pembeli</span>
        <strong class="party-name">{{ thread.buyer_name }}</strong>
        <a :href="buildWaUrl(thread.buyer_phone)" target="_blank" rel="noreferrer" class="party-wa">
          <i class="ri-whatsapp-line" aria-hidden="true"></i>
          <span>{{ thread.buyer_phone }}</span>
        </a>
      </div>
      <div class="party-card">
        <span class="party-role">{{ isStoreThread ? 'Admin Toko' : 'Penjual' }}</span>
        <strong class="party-name">{{ thread.seller_name }}</strong>
        <a :href="buildWaUrl(thread.seller_phone)" target="_blank" rel="noreferrer" class="party-wa">
          <i class="ri-whatsapp-line" aria-hidden="true"></i>
          <span>{{ thread.seller_phone }}</span>
        </a>
      </div>
    </div>

    <div ref="chatFeedEl" class="chat-feed">
      <div
        v-for="msg in thread.messages"
        :key="msg.id"
        class="chat-bubble"
        :class="[`is-${msg.sender_role}`, { 'is-store-admin': isStoreThread && msg.sender_role === 'admin' }]"
      >
        <div class="chat-bubble__meta">
          <strong>{{ msg.sender_name }} ({{ msg.sender_role }})</strong>
          <div class="chat-bubble__meta-right">
            <span>{{ formatDateTime(msg.created_at) }}</span>
            <button
              v-if="canWrite"
              type="button"
              class="chat-reply-btn"
              title="Balas pesan ini"
              @click="startReply(msg)"
            >
              <i class="ri-reply-line" aria-hidden="true"></i>
              <span>Reply</span>
            </button>
          </div>
        </div>
        <div v-if="parseChatBody(msg.body).reply" class="cms-reply-quote">
          <img
            v-if="parseChatBody(msg.body).reply?.image"
            :src="resolveStorefrontAsset(parseChatBody(msg.body).reply?.image || '')"
            alt=""
            class="cms-reply-quote__thumb"
          />
          <div class="cms-reply-quote__body">
            <strong class="cms-reply-quote__sender">{{ parseChatBody(msg.body).reply?.sender }}</strong>
            <span v-if="parseChatBody(msg.body).reply?.product" class="cms-reply-quote__prod">
              {{ parseChatBody(msg.body).reply?.product }}
            </span>
            <span class="cms-reply-quote__text">{{ parseChatBody(msg.body).reply?.text }}</span>
          </div>
        </div>
        <div v-if="parseChatBody(msg.body).product" class="cms-product-card">
          <img
            :src="resolveStorefrontAsset(parseChatBody(msg.body).product?.image || '')"
            :alt="parseChatBody(msg.body).product?.title || 'Produk'"
            class="cms-product-card__img"
          />
          <div class="cms-product-card__info">
            <strong class="cms-product-card__title">
              {{ parseChatBody(msg.body).product?.title }}
            </strong>
            <span v-if="parseChatBody(msg.body).product?.price" class="cms-product-card__price">
              {{ parseChatBody(msg.body).product?.price }}
            </span>
          </div>
        </div>
        <div v-if="parseChatBody(msg.body).media" class="cms-chat-media">
          <video
            v-if="parseChatBody(msg.body).media?.kind === 'video'"
            :src="parseChatBody(msg.body).media?.url"
            controls
            playsinline
            preload="metadata"
            class="cms-chat-media__video"
          ></video>
          <a
            v-else
            :href="parseChatBody(msg.body).media?.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              :src="parseChatBody(msg.body).media?.url"
              alt="Lampiran chat"
              class="cms-chat-media__img"
              loading="lazy"
            />
          </a>
        </div>
        <p v-if="parseChatBody(msg.body).text">{{ parseChatBody(msg.body).text }}</p>
      </div>
    </div>

    <div v-if="typingLabel" class="cms-typing-indicator" aria-live="polite">
      <span class="cms-typing-dot"></span>
      <span>{{ typingLabel }}</span>
    </div>

    <div v-if="canWrite && replyingTo" class="cms-reply-preview">
      <div class="cms-reply-preview__body">
        <span class="cms-reply-preview__label">
          Membalas <strong>{{ replyingTo.sender }}</strong>
          <template v-if="replyingTo.product"> &middot; {{ replyingTo.product }}</template>
        </span>
        <span class="cms-reply-preview__text">{{ replyingTo.text }}</span>
      </div>
      <button type="button" class="cms-reply-preview__close" aria-label="Batal balas" @click="replyingTo = null">
        <i class="ri-close-line" aria-hidden="true"></i>
      </button>
    </div>

    <div v-if="canWrite && mentionedProduct" class="cms-mention-chip">
      <img
        :src="resolveStorefrontAsset(mentionedProduct.image || '')"
        :alt="mentionedProduct.title || 'Produk'"
        class="cms-mention-chip__img"
      />
      <div class="cms-mention-chip__info">
        <span class="cms-mention-chip__tag">Mention Produk</span>
        <strong class="cms-mention-chip__title">{{ mentionedProduct.title }}</strong>
        <span v-if="mentionedProduct.price" class="cms-mention-chip__price">{{ mentionedProduct.price }}</span>
      </div>
      <button
        type="button"
        class="cms-reply-preview__close"
        aria-label="Hapus mention produk"
        @click="mentionedProduct = null"
      >
        <i class="ri-close-line" aria-hidden="true"></i>
      </button>
    </div>

    <div v-if="canWrite" class="chat-composer-wrap">
      <div v-if="showProductPicker" class="cms-product-picker" role="dialog" aria-label="Pilih produk untuk di-mention">
        <div class="cms-product-picker__head">
          <div class="cms-product-picker__title">
            <i class="ri-shopping-bag-3-line" aria-hidden="true"></i>
            <span>Mention Produk Toko</span>
          </div>
          <button
            type="button"
            class="cms-reply-preview__close"
            aria-label="Tutup daftar produk"
            @click="showProductPicker = false; isAtMentionTrigger = false"
          >
            <i class="ri-close-line" aria-hidden="true"></i>
          </button>
        </div>
        <div class="cms-product-picker__search-wrap">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input
            v-model="productSearch"
            type="search"
            class="cms-product-picker__search"
            placeholder="Cari nama atau varian produk..."
          />
        </div>
        <div v-if="isLoadingProducts" class="cms-product-picker__state">Memuat daftar produk...</div>
        <div v-else-if="!filteredCatalogProducts.length" class="cms-product-picker__state">
          Produk tidak ditemukan.
        </div>
        <div v-else class="cms-product-picker__list">
          <button
            v-for="prod in filteredCatalogProducts"
            :key="prod.id"
            type="button"
            class="cms-product-picker__item"
            @click="selectMentionProduct(prod)"
          >
            <img
              :src="resolveStorefrontAsset(prod.image_url)"
              :alt="prod.title"
              class="cms-product-picker__thumb"
              loading="lazy"
            />
            <div class="cms-product-picker__meta">
              <strong class="cms-product-picker__name">{{ prod.title }}</strong>
              <div class="cms-product-picker__sub">
                <span class="cms-product-picker__price">{{ formatRupiah(prod.price) }}</span>
                <span class="cms-product-picker__stock" :class="{ 'is-empty': prod.stock <= 0 }">
                  {{ prod.stock > 0 ? `Stok ${prod.stock}` : 'Habis' }}
                </span>
              </div>
            </div>
            <i class="ri-add-circle-line cms-product-picker__pick-icon" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <form class="chat-reply" @submit.prevent="handleSend">
        <input
          ref="attachInputEl"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
          hidden
          @change="handleAttachFile"
        />
        <AppButton
          type="button"
          variant="secondary"
          icon="ri-attachment-2"
          :is-loading="isUploadingMedia"
          title="Lampirkan gambar atau video"
          @click="attachInputEl?.click()"
        />
        <AppButton
          type="button"
          :variant="showProductPicker || mentionedProduct ? 'primary' : 'secondary'"
          icon="ri-shopping-bag-3-line"
          title="Mention produk toko (atau ketik @ di pesan)"
          @click="toggleProductPicker"
        />
        <input
          ref="replyInputEl"
          v-model="replyText"
          type="text"
          class="cms-input chat-reply__input"
          :placeholder="isStoreThread ? 'Balas pelanggan... (ketik @ untuk mention produk)' : 'Kirim pesan mediasi... (ketik @ untuk mention produk)'"
          @input="handleReplyInput"
          @keydown.esc="showProductPicker = false; isAtMentionTrigger = false"
        />
        <AppButton type="submit" icon="ri-send-plane-line" :is-loading="isSending">
          Kirim
        </AppButton>
      </form>
    </div>
  </div>
</template>

<style scoped>
.inline-chat-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cms-chat-media {
  margin: 6px 0;
  max-width: 260px;
  border-radius: 10px;
  overflow: hidden;
}

.cms-chat-media__img,
.cms-chat-media__video {
  display: block;
  width: 100%;
  max-height: 260px;
  object-fit: cover;
  border-radius: 10px;
  background: #000;
}

.chat-composer-wrap {
  position: relative;
}

.cms-mention-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(46, 184, 114, 0.08);
  border: 1px solid rgba(46, 184, 114, 0.32);
}

.cms-mention-chip__img {
  width: 42px;
  height: 42px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
  background: #14191e;
}

.cms-mention-chip__info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.cms-mention-chip__tag {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--accent-bright);
}

.cms-mention-chip__title {
  font-size: 12.5px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cms-mention-chip__price {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--accent-bright);
}

.cms-product-picker {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(100% + 8px);
  z-index: 30;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: #14191e;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
  overflow: hidden;
}

.cms-product-picker__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.cms-product-picker__title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.cms-product-picker__title i {
  color: var(--accent-bright);
}

.cms-product-picker__search-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  color: var(--text-secondary);
}

.cms-product-picker__search {
  flex: 1;
  background: transparent;
  border: 0;
  outline: none;
  color: var(--text-primary);
  font-size: 12.5px;
}

.cms-product-picker__state {
  padding: 18px 12px;
  text-align: center;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.cms-product-picker__list {
  max-height: 260px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: 6px;
  gap: 4px;
}

.cms-product-picker__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 7px 9px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.cms-product-picker__item:hover {
  background: rgba(46, 184, 114, 0.1);
  border-color: rgba(46, 184, 114, 0.3);
}

.cms-product-picker__thumb {
  width: 40px;
  height: 40px;
  border-radius: 7px;
  object-fit: cover;
  flex-shrink: 0;
  background: #0d1115;
}

.cms-product-picker__meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cms-product-picker__name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cms-product-picker__sub {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
}

.cms-product-picker__price {
  font-weight: 600;
  color: var(--accent-bright);
}

.cms-product-picker__stock {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  background: rgba(46, 184, 114, 0.15);
  color: #4ade80;
}

.cms-product-picker__stock.is-empty {
  background: rgba(239, 68, 68, 0.16);
  color: #fca5a5;
}

.cms-product-picker__pick-icon {
  font-size: 18px;
  color: var(--accent-bright);
  flex-shrink: 0;
}

.cms-typing-indicator {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-style: italic;
  color: var(--accent, #2eb872);
  padding: 2px 4px;
}

.cms-typing-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--accent, #2eb872);
  animation: cms-typing-pulse 1.1s ease-in-out infinite;
}

@keyframes cms-typing-pulse {
  0%, 100% { opacity: 0.35; transform: scale(0.85); }
  50% { opacity: 1; transform: scale(1.1); }
}

.inline-chat-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-subtle);
}

.chat-summary-card {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
}

.chat-summary-info {
  min-width: 0;
}

.chat-summary-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.code-pill {
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.rekber-pill {
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.35);
  font-size: 10.5px;
  font-weight: 600;
  color: #fbbf24;
}

.store-pill {
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(46, 184, 114, 0.16);
  border: 1px solid rgba(46, 184, 114, 0.35);
  font-size: 10.5px;
  font-weight: 600;
  color: #4ade80;
}

.modal-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.35;
}

.chat-summary-price {
  margin-top: 3px;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-bright);
}

.chat-summary-status {
  color: var(--text-secondary);
  font-weight: 500;
  text-transform: capitalize;
}

.chat-close-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid var(--border-default);
  background: var(--surface-card);
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  align-self: flex-start;
}

.party-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
}

.party-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
}

.party-role {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-tertiary);
}

.party-name {
  font-size: 13px;
  color: var(--text-primary);
}

.party-wa {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--accent-bright);
  text-decoration: none;
  margin-top: 2px;
}

.chat-feed {
  max-height: 420px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  margin-bottom: 12px;
}

.chat-bubble {
  max-width: 78%;
  padding: 10px 13px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  font-size: 12.5px;
}

.chat-bubble.is-seller,
.chat-bubble.is-store-admin {
  align-self: flex-end;
}

.chat-bubble.is-admin {
  align-self: center;
  background: var(--accent-soft);
  border-color: var(--accent-border);
}

.chat-bubble.is-store-admin {
  align-self: flex-end;
}

.cms-product-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  margin: 6px 0 8px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(46, 184, 114, 0.35);
}

.cms-product-card__img {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
  background: #1a2127;
}

.cms-product-card__info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cms-product-card__title {
  font-size: 12px;
  color: var(--text-primary);
  line-height: 1.3;
}

.cms-product-card__price {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--accent-bright);
}

.chat-bubble__meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 10.5px;
  color: var(--text-secondary);
  margin-bottom: 3px;
}

.chat-bubble__meta-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.chat-reply-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: 6px;
  border: 1px solid var(--border-subtle);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-secondary);
  font-size: 10.5px;
  font-weight: 500;
  cursor: pointer;
}

.chat-reply-btn:hover {
  border-color: var(--accent-border);
  color: var(--accent-bright);
  background: var(--accent-soft);
}

.cms-reply-quote {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 9px;
  margin: 4px 0 6px;
  border-left: 3px solid var(--accent-bright);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.22);
  font-size: 11px;
}

.cms-reply-quote__thumb {
  width: 34px;
  height: 34px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
  background: #1a2127;
}

.cms-reply-quote__body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cms-reply-quote__sender {
  color: var(--accent-bright);
  font-size: 10.5px;
}

.cms-reply-quote__prod {
  color: var(--text-primary);
  font-weight: 600;
}

.cms-reply-quote__text {
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cms-reply-preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--accent-border);
  border-left: 3px solid var(--accent-bright);
}

.cms-reply-preview__body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cms-reply-preview__label {
  font-size: 11px;
  color: var(--accent-bright);
}

.cms-reply-preview__text {
  font-size: 12px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cms-reply-preview__close {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 0;
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.chat-bubble p {
  margin: 0;
}

.chat-reply {
  display: flex;
  gap: 8px;
}

.chat-reply__input {
  flex: 1;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
