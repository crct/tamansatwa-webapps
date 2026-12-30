<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { ORDER_STATUSES, type ChatThreadDetail, type Order, type OrderStatus } from '@tamansatwa/shared';
import { fetchChatThreadsApi, fetchCmsProductsApi, fetchOrdersApi, updateOrderItemsApi, updateOrderStatusApi } from '@/shared/api/cms.api';
import { downloadCsvFile } from '@/shared/utils/export-csv';
import { apiRequest } from '@/shared/api/http-client';
import AppButton from '@/shared/components/AppButton.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime, formatRupiah } from '@/shared/lib/format';
import { useUserAvatarLookup } from '@/shared/lib/user-avatars';
import { useAuthStore } from '@/shared/stores/auth.store';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const queryClient = useQueryClient();
const { findUserAvatar } = useUserAvatarLookup();

const page = ref(1);
const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '');
const statusFilter = ref<OrderStatus | ''>('');
const selectedOrder = ref<Order | null>(null);

const statusForm = reactive({
  status: 'processing' as OrderStatus,
  tracking_number: '',
  note: ''
});

const proofPreviewUrl = ref<string | null>(null);

function resolveOrderMediaUrl(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val) || val.startsWith('data:')) return val;
  if (val.startsWith('/v1/uploads/') || val.startsWith('/uploads/')) {
    return `http://127.0.0.1:3001${val}`;
  }
  const cleaned = val.replace(/^\/+/, '');
  return `http://127.0.0.1:5500/apps/storefront/${cleaned}`;
}

function resolveOrderItemImage(productId: string, productTitle: string): string {
  const catalog = productsLookupQuery.data.value?.items ?? [];
  const found =
    catalog.find((p) => p.id === productId) ||
    catalog.find((p) => p.title.toLowerCase() === productTitle.toLowerCase());
  return found ? resolveOrderMediaUrl(found.image_url) : '';
}

function resolveOrderThumb(ord: Order): string {
  const first = ord.items?.[0];
  if (!first) return '';
  return (
    resolveOrderItemImage(first.product_id, first.product_title) ||
    resolveOrderMediaUrl(first.product_image)
  );
}

function recipientInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return (parts[0] ?? 'U').slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase() || 'U';
}

const canWrite = computed(() => authStore.hasPermission('orders:write'));
const isExportingCsv = ref(false);

async function handleExportOrdersCsv(): Promise<void> {
  isExportingCsv.value = true;
  try {
    const allItems: Order[] = [];
    let currentPage = 1;
    let totalPages = 1;
    while (currentPage <= totalPages && currentPage <= 20) {
      const res = await fetchOrdersApi({
        page: currentPage,
        page_size: 100,
        q: searchQuery.value || undefined,
        status: statusFilter.value || undefined
      });
      allItems.push(...(res.items ?? []));
      totalPages = res.meta?.total_pages ?? 1;
      currentPage += 1;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(
      `pesanan-toko-${stamp}.csv`,
      [
        'Kode Pesanan',
        'Tanggal',
        'Status',
        'Penerima',
        'No. HP',
        'Alamat Pengiriman',
        'Kurir',
        'No. Resi',
        'Metode Bayar',
        'Total Qty',
        'Subtotal',
        'Ongkir',
        'Kode Unik',
        'Grand Total',
        'Daftar Item'
      ],
      allItems.map((o) => [
        o.order_code,
        o.created_at,
        o.status,
        o.recipient_name,
        o.recipient_phone,
        o.shipping_address,
        o.shipping_label || o.shipping_method,
        o.tracking_number || '',
        o.payment_method,
        o.total_qty,
        o.subtotal,
        o.shipping_fee,
        o.unique_code,
        o.grand_total,
        (o.items ?? []).map((it) => `${it.product_title} x${it.qty}`).join(' | ')
      ])
    );
  } finally {
    isExportingCsv.value = false;
  }
}

const ordersQuery = useQuery({
  queryKey: computed(() => [
    'orders',
    'cms',
    { page: page.value, q: searchQuery.value, status: statusFilter.value }
  ]),
  queryFn: () =>
    fetchOrdersApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined,
      status: statusFilter.value || undefined
    })
});

const updateStatusMutation = useMutation({
  mutationFn: () => {
    if (!selectedOrder.value) throw new Error('Pesanan belum dipilih');
    return updateOrderStatusApi(selectedOrder.value.id, {
      status: statusForm.status,
      tracking_number: statusForm.tracking_number.trim() || null,
      note: statusForm.note.trim() || undefined
    });
  },
  onSuccess: async (updated) => {
    selectedOrder.value = updated;
    statusForm.status = updated.status;
    statusForm.tracking_number = updated.tracking_number ?? '';
    statusForm.note = '';
    await queryClient.invalidateQueries({ queryKey: ['orders'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  }
});

const ORDER_STEPS = [
  { index: 1, label: 'Pembayaran' },
  { index: 2, label: 'Diproses' },
  { index: 3, label: 'Dikirim' },
  { index: 4, label: 'Selesai' }
] as const;

function orderStepIndex(st: OrderStatus): number {
  if (st === 'pending_payment' || st === 'waiting_verification') return 1;
  if (st === 'processing') return 2;
  if (st === 'shipped') return 3;
  if (st === 'completed') return 4;
  return 1;
}

function generateAutoTracking(order: Order): string {
  const suffix = order.order_code.replace(/\D+/g, '').slice(-6) || String(Date.now()).slice(-6);
  if (order.shipping_method === 'pickup') return `AMBIL-${suffix}`;
  if (order.shipping_method === 'gojek_instant') return `GJK-${suffix}`;
  if (order.shipping_method === 'jne_reguler') return `JNE-${suffix}`;
  return `TS-KRR-${suffix}`;
}

function fillAutoTracking(): void {
  if (!selectedOrder.value) return;
  statusForm.tracking_number = generateAutoTracking(selectedOrder.value);
}

function quickProcessOrder(nextStatus: OrderStatus, autoNote: string, requireTracking = false): void {
  if (!selectedOrder.value) return;
  statusForm.status = nextStatus;
  if (requireTracking && !statusForm.tracking_number.trim()) {
    statusForm.tracking_number = generateAutoTracking(selectedOrder.value);
  }
  if (!statusForm.note.trim()) {
    statusForm.note = autoNote;
  }
  updateStatusMutation.mutate();
}

const editItemsOpen = ref(false);
const editItemsDraft = ref<Array<{ product_id: string; qty: number }>>([]);
const editItemsNote = ref('');
const editItemsError = ref('');

const productsLookupQuery = useQuery({
  queryKey: ['products', 'order-edit-lookup'],
  enabled: computed(() => Boolean(selectedOrder.value) || editItemsOpen.value),
  queryFn: () => fetchCmsProductsApi({ page: 1, page_size: 100 })
});

const editProductOptions = computed(() =>
  (productsLookupQuery.data.value?.items ?? []).map((p) => ({
    label: `${p.title} (${formatRupiah(p.price)} · Stok ${p.stock})`,
    value: p.id
  }))
);

const editItemsPreviewSubtotal = computed(() => {
  const map = new Map((productsLookupQuery.data.value?.items ?? []).map((p) => [p.id, p]));
  return editItemsDraft.value.reduce((acc, row) => {
    const prod = map.get(row.product_id);
    return acc + (prod ? prod.price * Math.max(1, Number(row.qty) || 1) : 0);
  }, 0);
});

const updateItemsMutation = useMutation({
  mutationFn: () => {
    if (!selectedOrder.value) throw new Error('Pesanan belum dipilih');
    return updateOrderItemsApi(selectedOrder.value.id, {
      items: editItemsDraft.value.map((r) => ({
        product_id: r.product_id,
        qty: Math.max(1, Number(r.qty) || 1)
      })),
      note: editItemsNote.value.trim() || undefined
    });
  },
  onSuccess: async (updated) => {
    selectedOrder.value = updated;
    editItemsOpen.value = false;
    editItemsError.value = '';
    await queryClient.invalidateQueries({ queryKey: ['orders'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  },
  onError: (err) => {
    editItemsError.value = err instanceof Error ? err.message : 'Gagal mengubah item pesanan.';
  }
});

function openEditItemsModal(): void {
  if (!selectedOrder.value) return;
  editItemsDraft.value = selectedOrder.value.items.map((it) => ({
    product_id: it.product_id,
    qty: it.qty
  }));
  editItemsNote.value = '';
  editItemsError.value = '';
  editItemsOpen.value = true;
}

function addEditItemRow(): void {
  const firstId = productsLookupQuery.data.value?.items[0]?.id ?? '';
  editItemsDraft.value.push({ product_id: firstId, qty: 1 });
}

function removeEditItemRow(idx: number): void {
  if (editItemsDraft.value.length <= 1) return;
  editItemsDraft.value.splice(idx, 1);
}

function statusTone(st: OrderStatus): 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral' {
  if (st === 'completed') return 'success';
  if (st === 'cancelled') return 'danger';
  if (st === 'waiting_verification') return 'warning';
  if (st === 'pending_payment') return 'neutral';
  if (st === 'shipped') return 'purple';
  return 'info';
}

const openingChat = ref(false);

async function openBuyerChat(order: Order): Promise<void> {
  if (openingChat.value) return;
  openingChat.value = true;
  try {
    const res = await fetchChatThreadsApi({ page: 1, page_size: 20, q: order.recipient_name });
    const existing = res.items.find(
      (t) =>
        (t.seller_name === 'TAMANSATWA OFC' || t.listing_title === 'Chat Admin Toko') &&
        (t.buyer_phone === order.recipient_phone ||
          t.buyer_name.toLowerCase() === order.recipient_name.toLowerCase())
    );
    if (existing) {
      await router.push({
        path: '/chats',
        query: { q: existing.thread_code, from: 'orders', orderCode: order.order_code }
      });
      return;
    }
    const created = await apiRequest<ChatThreadDetail>('/chats', {
      method: 'POST',
      body: {
        listing_id: null,
        listing_title: 'Chat Admin Toko',
        buyer_name: order.recipient_name,
        buyer_phone: order.recipient_phone,
        seller_name: 'TAMANSATWA OFC',
        seller_phone: '081211223344',
        initial_message: `Halo ${order.recipient_name}, terkait pesanan ${order.order_code} di TAMANSATWA.`
      }
    });
    await router.push({
      path: '/chats',
      query: { q: created.thread_code, from: 'orders', orderCode: order.order_code }
    });
  } finally {
    openingChat.value = false;
  }
}

function openOrderDetail(order: Order): void {
  selectedOrder.value = order;
  statusForm.status = order.status;
  statusForm.tracking_number = order.tracking_number ?? '';
  statusForm.note = '';
}

const autoOpenedOrderCode = ref('');
watch(
  () => [ordersQuery.data.value?.items, route.query.orderCode] as const,
  ([items, orderCodeParam]) => {
    const code = typeof orderCodeParam === 'string' ? orderCodeParam.trim() : '';
    if (!code || autoOpenedOrderCode.value === code || !items?.length) return;
    const found = items.find((o) => o.order_code === code || o.id === code);
    if (found) {
      autoOpenedOrderCode.value = code;
      openOrderDetail(found);
    }
  },
  { immediate: true }
);

function buildWaUrl(phone: string, text?: string): string {
  const digits = String(phone || '').replace(/\D+/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

function printShippingLabel(order: Order): void {
  const win = window.open('', '_blank', 'width=520,height=640');
  if (!win) return;
  const esc = (s: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const itemsHtml = order.items
    .map((it) => `<li>${esc(it.product_title)} &times; ${it.qty}</li>`)
    .join('');
  win.document.write(`<!doctype html><html><head><title>Label ${esc(order.order_code)}</title>
  <style>body{font-family:sans-serif;padding:20px;color:#111}
  .box{border:2px solid #111;border-radius:8px;padding:16px}
  h2{margin:0 0 6px;font-size:16px} .meta{font-size:12px;color:#444;margin-bottom:12px}
  .sec{margin:10px 0;padding-top:10px;border-top:1px dashed #999;font-size:13px}
  ul{margin:6px 0 0;padding-left:18px;font-size:12.5px}</style></head>
  <body><div class="box">
  <h2>TAMANSATWA OFC · ${esc(order.order_code)}</h2>
  <div class="meta">${esc(order.shipping_label)} ${order.tracking_number ? '· Resi: ' + esc(order.tracking_number) : ''}</div>
  <div class="sec"><strong>Penerima:</strong><br/>${esc(order.recipient_name)} (${esc(order.recipient_phone)})<br/>${esc(order.shipping_address)}</div>
  <div class="sec"><strong>Daftar Item:</strong><ul>${itemsHtml}</ul></div>
  <div class="sec"><strong>Total:</strong> ${esc(formatRupiah(order.grand_total))} (${esc(order.payment_method.toUpperCase())})</div>
  </div><script>window.onload=function(){window.print();}<\/script></body></html>`);
  win.document.close();
}

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = ordersQuery.data.value?.items ?? [];
  const total = ordersQuery.data.value?.meta.total ?? 0;
  const pendingCount = items.filter((o) => o.status === 'pending_payment').length;
  const verifyCount = items.filter((o) => o.status === 'waiting_verification').length;
  const processingCount = items.filter((o) => o.status === 'processing').length;
  const shippedCount = items.filter((o) => o.status === 'shipped').length;
  const completedCount = items.filter((o) => o.status === 'completed').length;
  const cancelledCount = items.filter((o) => o.status === 'cancelled').length;
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayValue = items
    .filter((o) => {
      if (o.status === 'cancelled') return false;
      const dt = new Date(o.created_at);
      if (Number.isNaN(dt.getTime())) return false;
      const localDay = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      return localDay === localToday || o.created_at.slice(0, 10) === todayKey;
    })
    .reduce((sum, o) => sum + o.grand_total, 0);
  return [
    { label: 'Total Pesanan Toko', value: `${total} Order` },
    { label: 'Nilai Pesanan Hari ini', value: formatRupiah(todayValue) },
    { label: 'Perlu Verifikasi / Bayar', value: `${pendingCount + verifyCount} Order`, badge: `${verifyCount} cek · ${pendingCount} bayar`, tone: 'warning' },
    { label: 'Sedang Diproses', value: `${processingCount} Order`, badge: 'Processing', tone: 'info' },
    { label: 'Dalam Pengiriman', value: `${shippedCount} Order`, badge: 'Shipped', tone: 'purple' },
    { label: 'Pesanan Selesai', value: `${completedCount} Order`, badge: `${cancelledCount} batal`, tone: 'success' }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <div v-if="selectedOrder" class="orders-split-layout">
      <section class="cms-card inline-order-panel">
        <div class="inline-topbar">
          <AppButton variant="secondary" icon="ri-arrow-left-line" @click="selectedOrder = null">
            Kembali ke Daftar Pesanan
          </AppButton>
          <div class="row-actions">
            <a
              :href="buildWaUrl(selectedOrder.recipient_phone, `Halo ${selectedOrder.recipient_name}, terkait pesanan ${selectedOrder.order_code} di TAMANSATWA...`)"
              target="_blank"
              rel="noreferrer"
              class="wa-mini-btn is-labeled"
            >
              <i class="ri-whatsapp-line" aria-hidden="true"></i>
              <span>Chat WA</span>
            </a>
            <AppButton
              variant="secondary"
              icon="ri-chat-3-line"
              :is-loading="openingChat"
              @click="openBuyerChat(selectedOrder)"
            >
              Chat Pembeli
            </AppButton>
            <AppButton variant="primary" icon="ri-printer-line" @click="printShippingLabel(selectedOrder)">
              Cetak Label
            </AppButton>
          </div>
        </div>

        <ol class="order-stepper" aria-label="Tahapan Pesanan">
          <li
            v-for="st in ORDER_STEPS"
            :key="st.index"
            class="order-step"
            :class="{
              'is-done': selectedOrder.status === 'completed' || st.index < orderStepIndex(selectedOrder.status),
              'is-active': selectedOrder.status !== 'completed' && selectedOrder.status !== 'cancelled' && st.index === orderStepIndex(selectedOrder.status),
              'is-danger': selectedOrder.status === 'cancelled' && st.index === 1
            }"
          >
            <span class="order-step__dot">
              <i v-if="selectedOrder.status === 'completed' || st.index < orderStepIndex(selectedOrder.status)" class="ri-check-line" aria-hidden="true"></i>
              <span v-else>{{ st.index }}</span>
            </span>
            <span class="order-step__label">{{ st.index }}. {{ st.label }}</span>
          </li>
        </ol>

        <div class="order-hero-card">
          <div>
            <div class="order-hero-top">
              <h2 class="order-hero-title">Pesanan {{ selectedOrder.order_code }}</h2>
              <StatusBadge :tone="statusTone(selectedOrder.status)" :label="selectedOrder.status" />
            </div>
            <p class="sub-text order-hero-date">{{ formatDateTime(selectedOrder.created_at) }}</p>
          </div>
          <div class="order-hero-total">
            <span>Total Pembayaran</span>
            <strong>{{ formatRupiah(selectedOrder.grand_total) }}</strong>
          </div>
        </div>

        <div class="info-box order-recipient-box">
          <div class="order-recipient-info">
            <span class="box-label">Penerima &amp; Alamat</span>
            <strong>{{ selectedOrder.recipient_name }}</strong>
            <span>{{ selectedOrder.recipient_phone }}</span>
            <span>{{ selectedOrder.shipping_address }}</span>
          </div>
          <a
            :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedOrder.shipping_address)}`"
            target="_blank"
            rel="noreferrer"
            class="order-map-thumb"
            title="Buka alamat di Google Maps"
            aria-label="Buka alamat di Google Maps"
          >
            <iframe
              :src="`https://maps.google.com/maps?q=${encodeURIComponent(selectedOrder.shipping_address)}&z=15&output=embed`"
              title="Thumbnail peta alamat pembeli"
              loading="lazy"
              tabindex="-1"
            ></iframe>
            <span class="order-map-thumb__badge"><i class="ri-map-pin-2-fill" aria-hidden="true"></i></span>
          </a>
        </div>

        <div class="order-info-grid">
          <div class="info-box">
            <span class="box-label">Pembayaran &amp; Pengiriman</span>
            <strong>{{ selectedOrder.payment_method.toUpperCase() }}</strong>
            <span>{{ selectedOrder.shipping_label }}</span>
            <span v-if="selectedOrder.tracking_number">Resi: {{ selectedOrder.tracking_number }}</span>
          </div>
          <div class="info-box">
            <span class="box-label">Bukti Pembayaran</span>
            <button
              v-if="selectedOrder.proof_image_url"
              type="button"
              class="proof-thumb-btn"
              @click="proofPreviewUrl = resolveOrderMediaUrl(selectedOrder.proof_image_url)"
            >
              <img :src="resolveOrderMediaUrl(selectedOrder.proof_image_url)" alt="Bukti pembayaran pesanan" />
              <span><i class="ri-zoom-in-line" aria-hidden="true"></i> Lihat Bukti</span>
            </button>
            <span v-else class="sub-text">Belum ada bukti transfer yang diunggah pembeli.</span>
          </div>
        </div>

        <div class="info-box">
          <div class="box-head-row">
            <span class="box-label">Daftar Item Pesanan ({{ selectedOrder.items.length }} Produk)</span>
            <span class="order-total-qty-pill">Total {{ selectedOrder.total_qty }} pcs</span>
          </div>
          <ul class="order-items-list">
            <li v-for="it in selectedOrder.items" :key="it.id">
              <div class="order-item-main">
                <button
                  v-if="resolveOrderItemImage(it.product_id, it.product_title)"
                  type="button"
                  class="order-item-thumb-btn"
                  title="Lihat gambar produk"
                  @click="proofPreviewUrl = resolveOrderItemImage(it.product_id, it.product_title)"
                >
                  <img :src="resolveOrderItemImage(it.product_id, it.product_title)" :alt="it.product_title" />
                </button>
                <div class="order-item-info">
                  <strong class="order-item-title">{{ it.product_title }}</strong>
                  <span class="order-item-unit">{{ formatRupiah(Math.round(it.subtotal / Math.max(1, it.qty))) }} / item</span>
                </div>
              </div>
              <div class="order-item-right">
                <span class="order-qty-badge" :class="{ 'is-multi': it.qty > 1 }">
                  {{ it.qty }}
                </span>
                <strong class="order-item-sub">{{ formatRupiah(it.subtotal) }}</strong>
              </div>
            </li>
          </ul>
        </div>

        <div v-if="selectedOrder.timeline?.length" class="order-timeline-box">
          <span class="box-label">Riwayat Timeline</span>
          <div class="tl-list">
            <div
              v-for="(step, idx) in [...selectedOrder.timeline].reverse()"
              :key="step.id"
              class="tl-row"
              :class="{ 'is-latest': idx === 0 }"
            >
              <div class="tl-left">
                <strong class="tl-date">{{ formatDateTime(step.created_at).split(',')[0] }}</strong>
                <span class="tl-time">{{ formatDateTime(step.created_at).split(',')[1]?.trim() }}</span>
              </div>
              <div class="tl-axis" aria-hidden="true">
                <span class="tl-line"></span>
                <span class="tl-dot"></span>
              </div>
              <div class="tl-right">
                <div class="tl-right__head">
                  <strong class="tl-title">{{ step.title }}</strong>
                  <span v-if="idx === 0" class="tl-latest-pill">Terbaru</span>
                </div>
                <p class="tl-desc">{{ step.description }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <aside class="cms-card order-action-rail">
        <div class="rail-head">
          <span class="box-label">Proses &amp; Aksi Admin</span>
          <StatusBadge :tone="statusTone(selectedOrder.status)" :label="selectedOrder.status" />
        </div>

        <div v-if="canWrite" class="quick-flow-box">
          <p class="quick-flow-hint">
            <template v-if="selectedOrder.status === 'pending_payment' || selectedOrder.status === 'waiting_verification'">
              Periksa bukti transfer di samping, lalu verifikasi untuk mulai menyiapkan pesanan.
            </template>
            <template v-else-if="selectedOrder.status === 'processing'">
              Siapkan paket, lalu klik <strong>Generate Resi &amp; Kirim</strong> (no. resi otomatis dibuat jika masih kosong).
            </template>
            <template v-else-if="selectedOrder.status === 'shipped'">
              Pesanan sedang dikirim ({{ selectedOrder.tracking_number || selectedOrder.shipping_label }}). Tandai selesai jika sudah diterima pembeli.
            </template>
            <template v-else>
              Pesanan sudah berada pada tahap akhir ({{ selectedOrder.status }}).
            </template>
          </p>

          <div class="quick-flow-btns">
            <AppButton
              v-if="selectedOrder.status === 'pending_payment' || selectedOrder.status === 'waiting_verification'"
              variant="primary"
              icon="ri-checkbox-circle-line"
              :is-loading="updateStatusMutation.isPending.value"
              @click="quickProcessOrder('processing', 'Pembayaran terverifikasi, pesanan sedang disiapkan.')"
            >
              Verifikasi Bayar &amp; Proses
            </AppButton>

            <AppButton
              v-if="selectedOrder.status === 'processing'"
              variant="primary"
              icon="ri-truck-line"
              :is-loading="updateStatusMutation.isPending.value"
              @click="quickProcessOrder('shipped', `Pesanan dikirim via ${selectedOrder.shipping_label}.`, true)"
            >
              Generate Resi &amp; Kirim
            </AppButton>

            <AppButton
              v-if="selectedOrder.status === 'shipped'"
              variant="primary"
              icon="ri-check-double-line"
              :is-loading="updateStatusMutation.isPending.value"
              @click="quickProcessOrder('completed', 'Pesanan selesai dan diterima pembeli.')"
            >
              Tandai Selesai
            </AppButton>

            <AppButton
              v-if="selectedOrder.status === 'pending_payment' || selectedOrder.status === 'waiting_verification' || selectedOrder.status === 'processing'"
              variant="secondary"
              icon="ri-edit-2-line"
              :is-loading="updateStatusMutation.isPending.value"
              @click="openEditItemsModal"
            >
              Ubah Pesanan
            </AppButton>
          </div>
        </div>

        <form v-if="canWrite" class="cms-form-grid rail-manual-form" @submit.prevent="updateStatusMutation.mutate()">
          <span class="box-label">Pengisian &amp; Koreksi Manual</span>
          <div class="cms-field">
            <label>Status Pesanan</label>
            <AppSelect v-model="statusForm.status" :options="ORDER_STATUSES" />
          </div>
          <div class="cms-field">
            <div class="field-label-row">
              <label>No. Resi / Kode Kurir</label>
              <button type="button" class="auto-fill-link" @click="fillAutoTracking">
                <i class="ri-magic-line" aria-hidden="true"></i> Isi Otomatis
              </button>
            </div>
            <input v-model="statusForm.tracking_number" class="cms-input" placeholder="Contoh: TS-KRR-260705" />
          </div>
          <div class="cms-field">
            <label>Catatan Riwayat</label>
            <AppSimpleEditor
              v-model="statusForm.note"
              :rows="4"
              placeholder="Catatan update status..."
            />
          </div>
          <AppButton type="submit" variant="secondary" icon="ri-save-line" :is-loading="updateStatusMutation.isPending.value">
            Simpan Perubahan
          </AppButton>
        </form>
      </aside>
    </div>

    <section v-else class="cms-card">
      <div class="cms-toolbar">
        <div class="cms-search-box search-grow">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari kode pesanan atau penerima..."
            @input="page = 1"
          />
        </div>
        <div class="filter-sel">
          <AppSelect
            v-model="statusFilter"
            placeholder="Semua Status"
            :options="ORDER_STATUSES"
            @change="page = 1"
          />
        </div>
        <AppButton
          variant="secondary"
          icon="ri-file-excel-2-line"
          :is-loading="isExportingCsv"
          @click="handleExportOrdersCsv"
        >
          Export CSV
        </AppButton>
      </div>

      <div v-if="ordersQuery.isLoading.value" class="cms-state-box">Memuat pesanan...</div>
      <div v-else-if="ordersQuery.isError.value" class="cms-state-box">
        Gagal memuat pesanan.
        <AppButton variant="secondary" @click="ordersQuery.refetch()">Coba Lagi</AppButton>
      </div>
      <div
        v-else-if="ordersQuery.data.value && ordersQuery.data.value.items.length === 0"
        class="cms-state-box"
      >
        Belum ada pesanan yang cocok.
      </div>
      <div v-else-if="ordersQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Penerima</th>
              <th>Metode & Kurir</th>
              <th>Total</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ord in ordersQuery.data.value.items" :key="ord.id">
              <td>
                <div class="order-cell-with-media">
                  <AppThumb
                    :src="resolveOrderThumb(ord)"
                    :alt="ord.items?.[0]?.product_title || ord.order_code"
                    size="sm"
                    fallback-icon="ri-shopping-bag-3-line"
                  />
                  <div class="order-cell-meta">
                    <strong>{{ ord.order_code }}</strong>
                    <div class="sub-text">{{ formatDateTime(ord.created_at) }}</div>
                  </div>
                </div>
              </td>
              <td>
                <div class="order-cell-with-media">
                  <AppThumb
                    :src="findUserAvatar({ name: ord.recipient_name, phone: ord.recipient_phone })"
                    :alt="ord.recipient_name"
                    size="sm"
                    shape="circle"
                    :fallback-text="recipientInitials(ord.recipient_name)"
                  />
                  <div class="order-cell-meta">
                    <strong>{{ ord.recipient_name }}</strong>
                    <div class="sub-text">{{ ord.recipient_phone }}</div>
                  </div>
                </div>
              </td>
              <td>
                <strong>{{ ord.payment_method.toUpperCase() }}</strong>
                <div class="sub-text">{{ ord.shipping_label }}</div>
              </td>
              <td>
                <strong>{{ formatRupiah(ord.grand_total) }}</strong>
                <div v-if="ord.unique_code > 0" class="sub-text">Kode unik +{{ ord.unique_code }}</div>
              </td>
              <td>
                <StatusBadge :tone="statusTone(ord.status)" :label="ord.status" />
              </td>
              <td>
                <div class="row-actions">
                  <a
                    :href="buildWaUrl(ord.recipient_phone, `Halo ${ord.recipient_name}, terkait pesanan ${ord.order_code} di TAMANSATWA...`)"
                    target="_blank"
                    rel="noreferrer"
                    class="wa-mini-btn"
                    title="Hubungi via WhatsApp"
                    aria-label="Hubungi via WhatsApp"
                  >
                    <i class="ri-whatsapp-line" aria-hidden="true"></i>
                  </a>
                  <AppButton variant="secondary" icon="ri-eye-line" @click="openOrderDetail(ord)">
                    Detail
                  </AppButton>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <div
      v-if="editItemsOpen && selectedOrder"
      class="cms-modal-backdrop"
      role="dialog"
      aria-modal="true"
      @click.self="editItemsOpen = false"
    >
      <div class="cms-modal-panel" style="max-width: 620px;">
        <div class="rail-head" style="margin-bottom: 12px;">
          <div>
            <h3 style="margin: 0; font-size: 16px;">Ubah Item Pesanan {{ selectedOrder.order_code }}</h3>
            <p class="sub-text" style="margin: 2px 0 0;">Ganti barang atau jumlah qty (misal stok kosong) setelah konfirmasi pembeli.</p>
          </div>
          <button type="button" class="proof-lightbox-close" style="position: static;" aria-label="Tutup" @click="editItemsOpen = false">
            <i class="ri-close-line" aria-hidden="true"></i>
          </button>
        </div>

        <div v-if="editItemsError" class="err-banner">{{ editItemsError }}</div>

        <div class="edit-items-rows">
          <div v-for="(row, idx) in editItemsDraft" :key="idx" class="edit-item-row">
            <div class="edit-item-prod">
              <AppSelect v-model="row.product_id" :options="editProductOptions" placeholder="Pilih produk..." />
            </div>
            <input v-model.number="row.qty" type="number" min="1" max="999" class="cms-input edit-item-qty" />
            <button
              type="button"
              class="edit-item-del"
              :disabled="editItemsDraft.length <= 1"
              title="Hapus baris"
              @click="removeEditItemRow(idx)"
            >
              <i class="ri-delete-bin-line" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <button type="button" class="auto-fill-link" style="margin: 10px 0 12px;" @click="addEditItemRow">
          <i class="ri-add-circle-line" aria-hidden="true"></i> Tambah Produk Lain
        </button>

        <div class="cms-field" style="margin-bottom: 12px;">
          <label>Catatan Perubahan (untuk Riwayat Timeline)</label>
          <input
            v-model="editItemsNote"
            type="text"
            class="cms-input"
            placeholder="Contoh: Stok produk awal kosong, diganti sesuai konfirmasi WA pembeli."
          />
        </div>

        <div class="edit-items-summary">
          <span>Subtotal Baru: <strong>{{ formatRupiah(editItemsPreviewSubtotal) }}</strong></span>
          <span>Ongkir + Unik: <strong>{{ formatRupiah(selectedOrder.shipping_fee + selectedOrder.unique_code) }}</strong></span>
          <span>Total Baru: <strong style="color: var(--accent-bright);">{{ formatRupiah(editItemsPreviewSubtotal + selectedOrder.shipping_fee + selectedOrder.unique_code) }}</strong></span>
        </div>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="editItemsOpen = false">Batal</AppButton>
          <AppButton
            variant="primary"
            icon="ri-save-line"
            :is-loading="updateItemsMutation.isPending.value"
            @click="updateItemsMutation.mutate()"
          >
            Simpan Perubahan Item
          </AppButton>
        </div>
      </div>
    </div>

    <div
      v-if="proofPreviewUrl"
      class="proof-lightbox"
      role="dialog"
      aria-modal="true"
      @click.self="proofPreviewUrl = null"
    >
      <button type="button" class="proof-lightbox-close" aria-label="Tutup preview" @click="proofPreviewUrl = null">
        <i class="ri-close-line" aria-hidden="true"></i>
      </button>
      <img :src="proofPreviewUrl" alt="Bukti pembayaran pesanan" class="proof-lightbox-img" />
    </div>
  </AppShell>
</template>

<style scoped>
.search-grow {
  flex: 1;
  min-width: 220px;
}

.row-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.order-cell-with-media {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.order-cell-meta {
  min-width: 0;
}

.order-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.order-modal-head h3 {
  margin: 0;
}

.inline-order-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.inline-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.order-hero-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
}

.order-hero-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.order-hero-date {
  margin: 0 0 5px;
}

.order-recipient-box {
  flex-direction: row !important;
  align-items: center;
  justify-content: space-between;
  gap: 14px !important;
}

.order-recipient-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.order-map-thumb {
  position: relative;
  width: 70px;
  height: 70px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--border-default);
  background: #141a1f;
  flex-shrink: 0;
  display: block;
}

.order-map-thumb iframe {
  width: 140px;
  height: 140px;
  border: 0;
  transform: scale(0.5);
  transform-origin: top left;
  pointer-events: none;
  display: block;
}

.order-map-thumb__badge {
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(15, 20, 25, 0.85);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.order-hero-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.order-hero-total {
  text-align: right;
}

.order-hero-total span {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
}

.order-hero-total strong {
  font-size: 15px;
  color: var(--accent-bright);
}

.order-info-grid,
.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.info-box {
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}

.box-label {
  font-size: 12px;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 500;
}

.wa-mini-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 32px;
  padding: 0 10px;
  border-radius: var(--radius-md);
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent-bright);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
}

.wa-mini-btn.is-labeled {
  font-size: 12px;
}

.filter-sel {
  width: 190px;
}

.sub-text {
  font-size: 12px;
  color: var(--text-secondary);
}

.box-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.order-total-qty-pill {
  padding: 2px 9px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 11px;
  font-weight: 600;
}

.order-items-list {
  list-style: none;
  padding: 0;
  margin: 6px 0 0;
  display: flex;
  flex-direction: column;
}

.order-items-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 13px;
}

.order-items-list li:last-child {
  border-bottom: 0;
  padding-bottom: 2px;
}

.order-item-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.order-item-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.order-item-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}

.order-item-unit {
  font-size: 11px;
  color: var(--text-secondary);
}

.order-item-right {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}

.order-qty-badge {
  min-width: 38px;
  text-align: center;
  padding: 4px 10px;
  border-radius: 8px;
  background: var(--surface-card);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 700;
}

.order-qty-badge.is-multi {
  background: var(--warning-soft);
  border-color: var(--warning-border);
  color: var(--warning);
}

.order-item-sub {
  min-width: 88px;
  text-align: right;
  font-size: 13px;
  color: var(--text-primary);
}

.order-item-thumb-btn {
  width: 40px;
  height: 40px;
  padding: 0;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border-default);
  background: var(--surface-card);
  flex-shrink: 0;
  cursor: pointer;
}

.order-item-thumb-btn img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

.proof-thumb-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px 6px 6px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--accent-bright);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  width: fit-content;
}

.proof-thumb-btn img {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  object-fit: cover;
}

.proof-lightbox {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(5, 10, 14, 0.85);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.proof-lightbox-close {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.proof-lightbox-img {
  max-width: min(92vw, 900px);
  max-height: 86vh;
  border-radius: var(--radius-md);
  object-fit: contain;
}

.orders-split-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(300px, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.order-stepper {
  list-style: none;
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.order-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 11px;
}

.order-step__dot {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
}

.order-step.is-done {
  color: #34d382;
}

.order-step.is-done .order-step__dot {
  background: rgba(46, 184, 114, 0.18);
  border-color: rgba(46, 184, 114, 0.45);
  color: #34d382;
}

.order-step.is-active {
  color: #fbbf24;
  font-weight: 600;
}

.order-step.is-active .order-step__dot {
  background: rgba(251, 191, 36, 0.18);
  border-color: rgba(251, 191, 36, 0.5);
  color: #fbbf24;
}

.order-step.is-danger {
  color: #fca5a5;
}

.order-step.is-danger .order-step__dot {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(248, 113, 113, 0.45);
  color: #fca5a5;
}

.order-timeline-box {
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tl-list {
  display: flex;
  flex-direction: column;
}

.tl-row {
  display: grid;
  grid-template-columns: 112px 28px minmax(0, 1fr);
  align-items: stretch;
}

.tl-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 2px;
  padding-right: 10px;
}

.tl-date {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border-subtle);
}

.tl-time {
  font-size: 11.5px;
  color: var(--text-secondary);
  padding-top: 0px;
}

.tl-axis {
  position: relative;
  display: flex;
  justify-content: center;
}

.tl-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  border-left: 2px dashed rgba(255, 255, 255, 0.22);
}

.tl-row:first-child .tl-line {
  top: 24px;
}

.tl-row:last-child .tl-line {
  bottom: calc(100% - 24px);
}

.tl-row:only-child .tl-line {
  display: none;
}

.tl-dot {
  position: relative;
  z-index: 1;
  margin-top: 18px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--surface-elevated);
  border: 2.5px solid var(--text-secondary);
}

.tl-row.is-latest .tl-dot {
  border-color: var(--accent-bright);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.tl-right {
  padding-top: 2px;
  padding-left: 10px;
  padding-bottom: 16px;
  min-width: 0;
}

.tl-row:last-child .tl-right {
  padding-bottom: 4px;
}

.tl-right__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border-subtle);
}

.tl-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

.tl-latest-pill {
  padding: 1px 7px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 10px;
  font-weight: 600;
}

.tl-desc {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-secondary);
}

.order-action-rail {
  display: flex;
  flex-direction: column;
  gap: 14px;
  position: sticky;
  top: 16px;
}

.rail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-subtle);
}

.quick-flow-box {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}

.quick-flow-hint {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.45;
}

.quick-flow-btns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.quick-flow-btns > :only-child {
  grid-column: 1 / -1;
}

.edit-items-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.edit-item-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 82px 36px;
  gap: 8px;
  align-items: center;
}

.edit-item-prod {
  min-width: 0;
}

.edit-item-qty {
  text-align: center;
}

.edit-item-del {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid rgba(248, 113, 113, 0.3);
  background: rgba(239, 68, 68, 0.1);
  color: #fca5a5;
  cursor: pointer;
}

.edit-item-del:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.edit-items-summary {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  font-size: 12.5px;
}

.err-banner {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(248, 113, 113, 0.35);
  background: rgba(239, 68, 68, 0.12);
  color: #fca5a5;
  font-size: 12.5px;
  margin-bottom: 10px;
}

.rail-manual-form {
  padding-top: 12px;
  border-top: 1px dashed var(--border-subtle);
}

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.auto-fill-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: transparent;
  padding: 0;
  color: var(--accent-bright);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

@media (max-width: 980px) {
  .orders-split-layout {
    grid-template-columns: 1fr;
  }

  .order-action-rail {
    position: static;
  }
}
</style>
