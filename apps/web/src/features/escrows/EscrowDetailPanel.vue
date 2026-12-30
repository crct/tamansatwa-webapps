<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  CreateEscrowRequestSchema,
  ESCROW_PAYMENT_METHODS,
  type ChatThreadDetail,
  type Escrow,
  type EscrowPaymentMethod,
  type EscrowStatus
} from '@tamansatwa/shared';
import {
  fetchChatThreadDetailApi,
  fetchChatThreadsApi,
  sendChatMessageApi
} from '@/shared/api/cms.api';
import { apiRequest } from '@/shared/api/http-client';
import AppButton from '@/shared/components/AppButton.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';
import AppConfirmModal from '@/shared/components/AppConfirmModal.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime, formatRupiah } from '@/shared/lib/format';
import { useAuthStore } from '@/shared/stores/auth.store';

const props = defineProps<{
  mode: 'detail' | 'create' | null;
  escrow: Escrow | null;
  canWrite: boolean;
  isLoading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  close: [];
  updateStatus: [payload: {
    id: string;
    status: EscrowStatus;
    tracking_number: string | null;
    admin_note: string;
  }];
  create: [payload: {
    ad_title: string;
    ad_image_url: string;
    seller_name: string;
    seller_phone: string;
    seller_bank_info: string;
    buyer_name: string;
    buyer_phone: string;
    shipping_address: string;
    deal_amount: number;
    payment_method: EscrowPaymentMethod;
    admin_note: string;
  }];
  validationError: [message: string];
}>();

const authStore = useAuthStore();
const queryClient = useQueryClient();
const activeTab = ref<'detail' | 'chat'>('detail');
const replyText = ref('');
const replyInputRef = ref<HTMLInputElement | null>(null);
const mediaPreview = ref<{ url: string; type: 'image' | 'video' } | null>(null);

const mentionOptions = computed(() => {
  const esc = props.escrow;
  if (!esc) return [];
  return [
    { tag: `@Pembeli(${esc.buyer_name})`, insert: `@Pembeli(${esc.buyer_name})`, role: 'Pembeli', name: esc.buyer_name },
    { tag: `@Penjual(${esc.seller_name})`, insert: `@Penjual(${esc.seller_name})`, role: 'Penjual', name: esc.seller_name },
    { tag: '@Admin(TamanSatwa)', insert: '@Admin(TamanSatwa)', role: 'Admin Rekber', name: 'TamanSatwa' }
  ];
});

const showMentionMenu = computed(() => /(?:^|\s)@[a-zA-Z0-9_]*$/.test(replyText.value));

function insertMention(mentionText: string): void {
  const cur = replyText.value;
  if (/(?:^|\s)@[a-zA-Z0-9_]*$/.test(cur)) {
    replyText.value = cur.replace(/@[a-zA-Z0-9_]*$/, `${mentionText} `);
  } else {
    const sep = cur && !cur.endsWith(' ') ? ' ' : '';
    replyText.value = `${cur}${sep}${mentionText} `;
  }
  replyInputRef.value?.focus();
}

function parseMentionParts(text: string): Array<{ text: string; isMention: boolean }> {
  return String(text || '')
    .split(/(@[a-zA-Z0-9_.-]+(?:\([^)]+\))?)/g)
    .filter(Boolean)
    .map((part) => ({
      text: part,
      isMention: part.startsWith('@') && part.length > 1
    }));
}

function chatRoleLabel(role: string): string {
  if (role === 'admin') return 'Admin Rekber';
  if (role === 'seller') return 'Penjual';
  return 'Pembeli';
}
const isFinalStatus = computed(
  () => props.escrow?.status === 'pencairan_selesai' || props.escrow?.status === 'dibatalkan'
);

// Koreksi mundur hanya untuk tahap yang sudah dilewati & transaksi belum final
function canCorrectTo(stepIndex: number): boolean {
  return props.canWrite && !isFinalStatus.value && stepIndex < currentStepIndex.value;
}

const REKBER_STEPS = [
  { key: 'pengajuan', index: 1, label: 'Pengajuan Rekber' },
  { key: 'pembayaran', index: 2, label: 'Proses Pembayaran' },
  { key: 'pengiriman', index: 3, label: 'Proses Pengiriman' },
  { key: 'penerimaan', index: 4, label: 'Proses Penerimaan' },
  { key: 'pencairan', index: 5, label: 'Pencairan Dana' }
] as const;

const complaintStepIndex = computed<number | null>(() => {
  if (props.escrow?.status !== 'komplain') return null;
  const hasUnboxing = Boolean(
    props.escrow.unboxing_video_url || (props.escrow.unboxing_photo_urls?.length ?? 0) > 0
  );
  if (hasUnboxing) return 4;
  const note = String(props.escrow.admin_note || '');
  if (/Resi tidak valid|Belum dikirim|Ekspedisi|kurir|pengiriman|Tertahan di perjalanan/i.test(note)) {
    return 3;
  }
  return 3;
});

const currentStepIndex = computed(() => {
  const st = props.escrow?.status;
  if (st === 'pengajuan') return 1;
  if (st === 'menunggu_pembayaran' || st === 'verifikasi_pembayaran') return 2;
  if (st === 'pengiriman') return 3;
  if (st === 'penerimaan') return 4;
  if (st === 'komplain') return complaintStepIndex.value ?? 4;
  if (st === 'pencairan_selesai') return 5;
  return 1;
});

function resolveMediaUrl(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val) || val.startsWith('data:')) return val;
  if (val.startsWith('/v1/uploads/') || val.startsWith('/uploads/')) {
    return `http://127.0.0.1:3001${val}`;
  }
  const cleaned = val.replace(/^\/+/, '');
  return `http://127.0.0.1:5500/apps/storefront/${cleaned}`;
}

const proofImageUrl = computed(() => resolveMediaUrl(props.escrow?.proof_image_url));
const shippingVideoUrl = computed(() => resolveMediaUrl(props.escrow?.shipping_video_url));
const shippingReceiptUrl = computed(() => resolveMediaUrl(props.escrow?.shipping_receipt_image_url));
const shippingPhotoUrls = computed(() =>
  (props.escrow?.shipping_photo_urls ?? []).map((u) => resolveMediaUrl(u)).filter(Boolean)
);
const unboxingVideoUrl = computed(() => resolveMediaUrl(props.escrow?.unboxing_video_url));
const unboxingPhotoUrls = computed(() =>
  (props.escrow?.unboxing_photo_urls ?? []).map((u) => resolveMediaUrl(u)).filter(Boolean)
);

const statusForm = reactive({
  status: 'verifikasi_pembayaran' as EscrowStatus,
  tracking_number: '',
  admin_note: ''
});

const createForm = reactive({
  ad_title: '',
  ad_image_url: 'images/iklan/iklan-bsh-1.jpg',
  seller_name: '',
  seller_phone: '',
  seller_bank_info: '',
  buyer_name: '',
  buyer_phone: '',
  shipping_address: '',
  deal_amount: 500000,
  payment_method: 'transfer_bca' as EscrowPaymentMethod,
  admin_note: ''
});

watch(
  () => [props.mode, props.escrow?.id] as const,
  ([newMode]) => {
    activeTab.value = 'detail';
    replyText.value = '';
    if (newMode === 'detail' && props.escrow) {
      statusForm.status = props.escrow.status;
      statusForm.tracking_number = props.escrow.tracking_number ?? '';
      statusForm.admin_note = props.escrow.admin_note;
    }
  },
  { immediate: true }
);

const canChatWrite = computed(() => authStore.hasPermission('chats:write'));

const rekberChatQuery = useQuery({
  queryKey: computed(() => ['escrows', 'rekber-chat', props.escrow?.escrow_code ?? '']),
  enabled: computed(() => props.mode === 'detail' && Boolean(props.escrow?.escrow_code)),
  refetchInterval: 8000,
  queryFn: async (): Promise<ChatThreadDetail | null> => {
    const code = props.escrow?.escrow_code;
    if (!code) return null;
    const res = await fetchChatThreadsApi({ page: 1, page_size: 20, q: code });
    const match = res.items.find((t) => t.listing_title.includes(code)) ?? res.items[0];
    if (!match) return null;
    return fetchChatThreadDetailApi(match.id);
  }
});

const sendRekberChatMutation = useMutation({
  mutationFn: async (body: string) => {
    const esc = props.escrow;
    if (!esc) return;
    const senderName = authStore.currentUser?.full_name ?? 'Admin Rekber';
    const existing = rekberChatQuery.data.value;
    if (existing) {
      await sendChatMessageApi(existing.id, {
        sender_role: 'admin',
        sender_name: senderName,
        body
      });
      return;
    }
    const created = await apiRequest<ChatThreadDetail>('/chats', {
      method: 'POST',
      body: {
        listing_id: esc.listing_id ?? null,
        listing_title: `[REKBER ${esc.escrow_code}] ${esc.ad_title}`.slice(0, 160),
        buyer_name: esc.buyer_name,
        buyer_phone: esc.buyer_phone,
        seller_name: esc.seller_name,
        seller_phone: esc.seller_phone,
        initial_message: `Ruang mediasi Rekber ${esc.escrow_code} dibuka.`
      }
    });
    if (created?.id) {
      await sendChatMessageApi(created.id, {
        sender_role: 'admin',
        sender_name: senderName,
        body
      });
    }
  },
  onSuccess: async () => {
    replyText.value = '';
    await queryClient.invalidateQueries({ queryKey: ['escrows', 'rekber-chat'] });
    await queryClient.invalidateQueries({ queryKey: ['chats'] });
  }
});

function handleSendChat(): void {
  const text = replyText.value.trim();
  if (!text) return;
  sendRekberChatMutation.mutate(text);
}

function submitStatusUpdate(): void {
  if (!props.escrow) return;
  emit('updateStatus', {
    id: props.escrow.id,
    status: statusForm.status,
    tracking_number: statusForm.tracking_number.trim() || null,
    admin_note: statusForm.admin_note.trim()
  });
}

function saveNoteOnly(): void {
  if (!props.escrow) return;
  emit('updateStatus', {
    id: props.escrow.id,
    status: props.escrow.status,
    tracking_number: props.escrow.tracking_number ?? null,
    admin_note: statusForm.admin_note.trim()
  });
}

function quickAdvance(nextStatus: EscrowStatus): void {
  statusForm.status = nextStatus;
  submitStatusUpdate();
}

type PendingConfirm = {
  target: EscrowStatus;
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant: 'primary' | 'secondary' | 'danger';
  confirmIcon: string;
  isCorrection: boolean;
};

const pendingConfirm = ref<PendingConfirm | null>(null);

const DANGER_TARGETS: EscrowStatus[] = ['dibatalkan', 'komplain'];

function confirmAdvance(nextStatus: EscrowStatus, message: string): void {
  const isDanger = DANGER_TARGETS.includes(nextStatus);
  pendingConfirm.value = {
    target: nextStatus,
    title: 'Konfirmasi Tindakan Rekber',
    description: message,
    confirmLabel: 'Ya, Lanjutkan',
    confirmVariant: isDanger ? 'danger' : 'primary',
    confirmIcon: isDanger ? 'ri-alarm-warning-line' : 'ri-check-line',
    isCorrection: false
  };
}

function correctTo(target: EscrowStatus, stepLabel: string): void {
  if (!props.escrow) return;
  pendingConfirm.value = {
    target,
    title: `Koreksi ke Tahap "${stepLabel}"`,
    description: `Transaksi ${props.escrow.escrow_code} akan dikembalikan ke tahap ini. Tombol aksi & penanda tahap akan menyesuaikan setelah koreksi.`,
    confirmLabel: 'Ya, Koreksi',
    confirmVariant: 'primary',
    confirmIcon: 'ri-arrow-go-back-line',
    isCorrection: true
  };
}

function handleConfirmPending(): void {
  const pending = pendingConfirm.value;
  pendingConfirm.value = null;
  if (pending) quickAdvance(pending.target);
}

function buildWaUrl(phone: string, text?: string): string {
  const digits = String(phone || '').replace(/\D+/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

function submitCreate(): void {
  const parsed = CreateEscrowRequestSchema.safeParse(createForm);
  if (!parsed.success) {
    emit('validationError', parsed.error.issues[0]?.message ?? 'Data rekber belum lengkap.');
    return;
  }
  emit('create', parsed.data);
}
</script>

<template>
  <div v-if="mode" class="inline-panel">
    <!-- TOP BAR -->
    <div class="inline-topbar">
      <AppButton variant="secondary" icon="ri-arrow-left-line" @click="emit('close')">
        Kembali ke Daftar Rekber
      </AppButton>

      <div v-if="mode === 'detail' && escrow" class="inline-tabs" role="tablist">
        <button
          type="button"
          class="inline-tab"
          :class="{ 'is-active': activeTab === 'detail' }"
          @click="activeTab = 'detail'"
        >
          <i class="ri-shield-check-line" aria-hidden="true"></i>
          <span>Detail &amp; Status</span>
        </button>
        <button
          type="button"
          class="inline-tab"
          :class="{ 'is-active': activeTab === 'chat' }"
          @click="activeTab = 'chat'"
        >
          <i class="ri-chat-3-line" aria-hidden="true"></i>
          <span>Chat Rekber</span>
          <span v-if="rekberChatQuery.data.value?.messages.length" class="tab-count">
            {{ rekberChatQuery.data.value.messages.length }}
          </span>
        </button>
      </div>
    </div>

    <!-- DETAIL & CHAT VIEW -->
    <template v-if="mode === 'detail' && escrow">
      <div class="escrow-hero-card">
        <AppThumb :src="escrow.ad_image_url" :alt="escrow.ad_title" size="md" />
        <div class="escrow-hero-info">
          <div class="escrow-hero-top">
            <h2 class="modal-title">{{ escrow.escrow_code }}</h2>
            <StatusBadge
              :tone="
                escrow.status === 'pencairan_selesai'
                  ? 'success'
                  : escrow.status === 'komplain' || escrow.status === 'dibatalkan'
                    ? 'danger'
                    : 'warning'
              "
              :label="escrow.status"
            />
          </div>
          <p class="modal-sub">{{ escrow.ad_title }}</p>
        </div>
      </div>

      <!-- TAB 1: DETAIL & STATUS -->
      <div v-if="activeTab === 'detail'">
        <!-- 5-STEP REKBER STEPPER (INDIKATOR VISUAL) -->
        <ol class="rk-cms-stepper" aria-label="Tahapan Transaksi Rekber">
          <li
            v-for="step in REKBER_STEPS"
            :key="step.key"
            class="rk-cms-step"
            :class="{
              'is-done': escrow.status === 'pencairan_selesai' || step.index < currentStepIndex,
              'is-active': escrow.status !== 'pencairan_selesai' && escrow.status !== 'komplain' && step.index === currentStepIndex,
              'is-warning': escrow.status === 'komplain' && step.index === currentStepIndex,
              'is-danger': escrow.status === 'dibatalkan' && step.index === currentStepIndex
            }"
          >
            <span class="rk-cms-step__dot">
              <i
                v-if="escrow.status === 'pencairan_selesai' || step.index < currentStepIndex"
                class="ri-check-line"
                aria-hidden="true"
              ></i>
              <span v-else>{{ step.index }}</span>
            </span>
            <span class="rk-cms-step__label">{{ step.index }}. {{ step.label }}</span>
          </li>
        </ol>

        <div v-if="escrow.status === 'komplain'" class="complaint-alert-card">
          <div class="complaint-alert-body">
            <div class="complaint-alert-title">
              <i class="ri-alarm-warning-line" aria-hidden="true"></i>
              <span>Alasan Komplain &amp; Status Mediasi</span>
            </div>
            <p class="complaint-alert-text">
              {{ escrow.admin_note || 'Pembeli mengajukan komplain. Periksa video unboxing & percakapan mediasi di tab Chat Rekber.' }}
            </p>
          </div>
          <AppButton variant="secondary" icon="ri-chat-3-line" @click="activeTab = 'chat'">
            Buka Chat Mediasi
          </AppButton>
        </div>

        <div class="party-grid">
          <div class="info-box" :class="{ 'is-step-done': escrow.status === 'pencairan_selesai' || currentStepIndex > 1, 'is-step-active': escrow.status !== 'pencairan_selesai' && currentStepIndex === 1 }">
            <div class="box-head">
              <span class="box-label">Penjual (Penerima Dana)</span>
              <span class="step-pill">Tahap 1 · Pengajuan</span>
            </div>
            <strong>{{ escrow.seller_name }}</strong>
            <a
              :href="buildWaUrl(escrow.seller_phone, `Halo ${escrow.seller_name}, terkait Rekber ${escrow.escrow_code} di TAMANSATWA...`)"
              target="_blank"
              rel="noreferrer"
              class="wa-link"
            >
              <i class="ri-whatsapp-line" aria-hidden="true"></i>
              <span>{{ escrow.seller_phone }}</span>
            </a>
            <span class="bank-line">{{ escrow.seller_bank_info }}</span>
          </div>
          <div class="info-box" :class="{ 'is-step-done': escrow.status === 'pencairan_selesai' || currentStepIndex > 1, 'is-step-active': escrow.status !== 'pencairan_selesai' && currentStepIndex === 1 }">
            <div class="box-head">
              <span class="box-label">Pembeli (Pengirim Dana)</span>
              <span class="step-pill">Tahap 1 · Pengajuan</span>
            </div>
            <strong>{{ escrow.buyer_name }}</strong>
            <a
              :href="buildWaUrl(escrow.buyer_phone, `Halo ${escrow.buyer_name}, terkait Rekber ${escrow.escrow_code} di TAMANSATWA...`)"
              target="_blank"
              rel="noreferrer"
              class="wa-link"
            >
              <i class="ri-whatsapp-line" aria-hidden="true"></i>
              <span>{{ escrow.buyer_phone }}</span>
            </a>
            <span>{{ escrow.shipping_address }}</span>
            <div v-if="canWrite && escrow.status === 'pengajuan'" class="step-actions">
              <AppButton size="sm" variant="primary" icon="ri-bank-card-line" :is-loading="isLoading" @click="quickAdvance('menunggu_pembayaran')">
                Setujui &amp; Minta Pembayaran
              </AppButton>
              <AppButton size="sm" variant="danger" icon="ri-close-circle-line" :is-loading="isLoading" @click="confirmAdvance('dibatalkan', 'Tolak pengajuan Rekber ini?')">
                Tolak Pengajuan
              </AppButton>
            </div>
            <div v-else-if="canCorrectTo(1)" class="step-actions step-actions--correct">
              <button type="button" class="correct-link" @click="correctTo('pengajuan', 'Pengajuan Rekber')">
                <i class="ri-arrow-go-back-line" aria-hidden="true"></i> Koreksi ke tahap ini
              </button>
            </div>
          </div>
        </div>

        <div class="amount-strip">
          <div>
            <span>Harga Deal</span>
            <strong>{{ formatRupiah(escrow.deal_amount) }}</strong>
          </div>
          <div>
            <span>Biaya Rekber + Unik</span>
            <strong>{{ formatRupiah(escrow.rekber_fee) }} (+{{ escrow.unique_code }})</strong>
          </div>
          <div>
            <span>Total Transfer</span>
            <strong class="accent-text">{{ formatRupiah(escrow.total_transfer) }}</strong>
          </div>
          <div>
            <span>Hak Cair Penjual</span>
            <strong>{{ formatRupiah(escrow.seller_payout) }}</strong>
          </div>
        </div>

        <div class="party-grid">
          <div
            class="info-box"
            :class="{
              'is-step-done': escrow.status === 'pencairan_selesai' || currentStepIndex > 2,
              'is-step-active': escrow.status !== 'pencairan_selesai' && currentStepIndex === 2,
              'is-step-muted': escrow.status !== 'pencairan_selesai' && currentStepIndex < 2
            }"
          >
            <div class="box-head">
              <span class="box-label">Detail Pembayaran &amp; Pengiriman</span>
              <span class="step-pill">Tahap 2 · Pembayaran</span>
            </div>
            <span>Metode: <strong>{{ escrow.payment_method.replace(/_/g, ' ').toUpperCase() }}</strong></span>
            <span>No. Resi: <strong>{{ escrow.tracking_number || 'Belum diinput' }}</strong></span>
            <span>Dibuat: {{ formatDateTime(escrow.created_at) }}</span>
            <span v-if="escrow.disbursed_at" class="sub-info">Dicairkan: {{ formatDateTime(escrow.disbursed_at) }}</span>
          </div>
          <div
            class="info-box"
            :class="{
              'is-step-done': escrow.status === 'pencairan_selesai' || currentStepIndex > 2,
              'is-step-active': escrow.status !== 'pencairan_selesai' && currentStepIndex === 2,
              'is-step-muted': escrow.status !== 'pencairan_selesai' && currentStepIndex < 2
            }"
          >
            <div class="box-head">
              <span class="box-label">Bukti Pembayaran</span>
              <span class="step-pill">Tahap 2 · Pembayaran</span>
            </div>
            <button
              v-if="proofImageUrl"
              type="button"
              class="proof-thumb-btn"
              title="Klik untuk lihat bukti transfer penuh"
              @click="mediaPreview = { url: proofImageUrl, type: 'image' }"
            >
              <img :src="proofImageUrl" alt="Bukti transfer Rekber" />
              <span><i class="ri-zoom-in-line" aria-hidden="true"></i> Lihat Bukti</span>
            </button>
            <span v-else class="proof-empty">Belum ada bukti transfer yang diunggah pembeli.</span>
            <p v-if="escrow.status === 'menunggu_pembayaran'" class="step-hint">
              <i class="ri-time-line" aria-hidden="true"></i> Menunggu pembeli transfer &amp; unggah bukti.
            </p>
            <div v-if="canWrite && escrow.status === 'verifikasi_pembayaran'" class="step-actions">
              <AppButton size="sm" variant="primary" icon="ri-checkbox-circle-line" :is-loading="isLoading" @click="quickAdvance('pengiriman')">
                Verifikasi Bayar &amp; Lanjut Kirim
              </AppButton>
              <AppButton size="sm" variant="secondary" icon="ri-refresh-line" :is-loading="isLoading" @click="confirmAdvance('menunggu_pembayaran', 'Tolak bukti transfer & minta pembeli unggah ulang?')">
                Tolak Bukti (Minta Ulang)
              </AppButton>
            </div>
            <div v-else-if="canCorrectTo(2)" class="step-actions step-actions--correct">
              <button type="button" class="correct-link" @click="correctTo('verifikasi_pembayaran', 'Proses Pembayaran')">
                <i class="ri-arrow-go-back-line" aria-hidden="true"></i> Koreksi ke tahap ini
              </button>
            </div>
          </div>
        </div>

        <div class="party-grid">
          <div
            class="info-box"
            :class="{
              'is-step-done': escrow.status === 'pencairan_selesai' || currentStepIndex > 3,
              'is-step-active': escrow.status !== 'pencairan_selesai' && escrow.status !== 'komplain' && currentStepIndex === 3,
              'is-step-warning': escrow.status === 'komplain' && complaintStepIndex === 3,
              'is-step-muted': escrow.status !== 'pencairan_selesai' && currentStepIndex < 3
            }"
          >
            <div class="box-head">
              <span class="box-label">Bukti Pengiriman (Penjual)</span>
              <span class="step-pill">Tahap 3 · Pengiriman</span>
            </div>
            <div v-if="shippingVideoUrl || shippingReceiptUrl || shippingPhotoUrls.length" class="evidence-thumbs">
              <button
                v-if="shippingVideoUrl"
                type="button"
                class="evidence-thumb evidence-thumb--video"
                title="Putar video packing / pengiriman"
                @click="mediaPreview = { url: shippingVideoUrl, type: 'video' }"
              >
                <video :src="shippingVideoUrl" preload="metadata" muted playsinline></video>
                <i class="ri-play-fill evidence-play-icon" aria-hidden="true"></i>
                <span class="evidence-thumb-label">Video</span>
              </button>
              <button
                v-if="shippingReceiptUrl"
                type="button"
                class="evidence-thumb"
                title="Lihat foto resi"
                @click="mediaPreview = { url: shippingReceiptUrl, type: 'image' }"
              >
                <img :src="shippingReceiptUrl" alt="Foto resi pengiriman" />
                <span class="evidence-thumb-label">Resi</span>
              </button>
              <button
                v-for="(url, idx) in shippingPhotoUrls"
                :key="url + idx"
                type="button"
                class="evidence-thumb"
                :title="`Lihat foto pengiriman ${idx + 1}`"
                @click="mediaPreview = { url, type: 'image' }"
              >
                <img :src="url" :alt="`Foto pengiriman ${idx + 1}`" />
                <span class="evidence-thumb-label">Foto {{ idx + 1 }}</span>
              </button>
            </div>
            <span v-else class="proof-empty">Belum ada video packing, foto resi, atau foto pengiriman yang diunggah penjual.</span>

            <div v-if="escrow.shipping_history?.length" class="shipping-history-wrap">
              <span class="shipping-history-title">
                <i class="ri-history-line" aria-hidden="true"></i>
                Riwayat Pengiriman Sebelumnya ({{ escrow.shipping_history.length }})
              </span>
              <div
                v-for="rev in [...escrow.shipping_history].reverse()"
                :key="rev.revision"
                class="shipping-history-item"
              >
                <div class="shipping-history-head">
                  <strong>Pengiriman #{{ rev.revision }}</strong>
                  <span>{{ formatDateTime(rev.recorded_at) }}</span>
                </div>
                <div class="shipping-history-track">Resi: <strong>{{ rev.tracking_number || '-' }}</strong></div>
                <p v-if="rev.note" class="shipping-history-note">{{ rev.note }}</p>
                <div v-if="rev.shipping_video_url || rev.shipping_receipt_image_url || rev.shipping_photo_urls?.length" class="evidence-thumbs">
                  <button
                    v-if="rev.shipping_video_url"
                    type="button"
                    class="evidence-thumb evidence-thumb--sm evidence-thumb--video"
                    title="Putar video arsip"
                    @click="mediaPreview = { url: resolveMediaUrl(rev.shipping_video_url), type: 'video' }"
                  >
                    <video :src="resolveMediaUrl(rev.shipping_video_url)" preload="metadata" muted playsinline></video>
                    <i class="ri-play-fill evidence-play-icon" aria-hidden="true"></i>
                    <span class="evidence-thumb-label">Video</span>
                  </button>
                  <button
                    v-if="rev.shipping_receipt_image_url"
                    type="button"
                    class="evidence-thumb evidence-thumb--sm"
                    title="Lihat foto resi arsip"
                    @click="mediaPreview = { url: resolveMediaUrl(rev.shipping_receipt_image_url), type: 'image' }"
                  >
                    <img :src="resolveMediaUrl(rev.shipping_receipt_image_url)" alt="Foto resi arsip" />
                    <span class="evidence-thumb-label">Resi</span>
                  </button>
                  <button
                    v-for="(u, idx) in rev.shipping_photo_urls ?? []"
                    :key="u + idx"
                    type="button"
                    class="evidence-thumb evidence-thumb--sm"
                    :title="`Foto arsip ${idx + 1}`"
                    @click="mediaPreview = { url: resolveMediaUrl(u), type: 'image' }"
                  >
                    <img :src="resolveMediaUrl(u)" :alt="`Foto arsip ${idx + 1}`" />
                    <span class="evidence-thumb-label">Foto {{ idx + 1 }}</span>
                  </button>
                </div>
              </div>
            </div>
            <div v-if="canWrite && escrow.status === 'pengiriman'" class="step-actions">
              <AppButton size="sm" variant="primary" icon="ri-check-double-line" :is-loading="isLoading" @click="quickAdvance('penerimaan')">
                Tandai Sudah Diterima
              </AppButton>
              <AppButton size="sm" variant="danger" icon="ri-alarm-warning-line" :is-loading="isLoading" @click="confirmAdvance('komplain', 'Tahan dana transaksi ini (Komplain)?')">
                Tahan Dana
              </AppButton>
            </div>
            <div v-else-if="canWrite && escrow.status === 'komplain'" class="step-actions">
              <AppButton size="sm" variant="secondary" icon="ri-truck-line" :is-loading="isLoading" @click="confirmAdvance('pengiriman', 'Hasil mediasi: penjual kirim ulang / tukar unit? Status kembali ke Pengiriman.')">
                Minta Kirim Ulang
              </AppButton>
              <AppButton
                v-if="complaintStepIndex === 3"
                size="sm"
                variant="danger"
                icon="ri-refund-2-line"
                :is-loading="isLoading"
                @click="confirmAdvance('dibatalkan', 'Hasil mediasi: batalkan transaksi & refund dana ke pembeli?')"
              >
                Batalkan &amp; Refund Pembeli
              </AppButton>
            </div>
            <div v-else-if="canCorrectTo(3)" class="step-actions step-actions--correct">
              <button type="button" class="correct-link" @click="correctTo('pengiriman', 'Proses Pengiriman')">
                <i class="ri-arrow-go-back-line" aria-hidden="true"></i> Koreksi ke tahap ini
              </button>
            </div>
          </div>

          <div
            class="info-box"
            :class="{
              'is-step-done': escrow.status === 'pencairan_selesai' || currentStepIndex > 4,
              'is-step-active': escrow.status !== 'pencairan_selesai' && escrow.status !== 'komplain' && currentStepIndex === 4,
              'is-step-warning': escrow.status === 'komplain' && complaintStepIndex === 4,
              'is-step-muted': escrow.status !== 'pencairan_selesai' && currentStepIndex < 4
            }"
          >
            <div class="box-head">
              <span class="box-label">Bukti Penerimaan &amp; Unboxing (Pembeli)</span>
              <span class="step-pill">Tahap 4 · Penerimaan</span>
            </div>
            <div v-if="unboxingVideoUrl || unboxingPhotoUrls.length" class="evidence-thumbs">
              <button
                v-if="unboxingVideoUrl"
                type="button"
                class="evidence-thumb evidence-thumb--video"
                title="Putar video unboxing pembeli"
                @click="mediaPreview = { url: unboxingVideoUrl, type: 'video' }"
              >
                <video :src="unboxingVideoUrl" preload="metadata" muted playsinline></video>
                <i class="ri-play-fill evidence-play-icon" aria-hidden="true"></i>
                <span class="evidence-thumb-label">Video</span>
              </button>
              <button
                v-for="(url, idx) in unboxingPhotoUrls"
                :key="url + idx"
                type="button"
                class="evidence-thumb"
                :title="`Lihat foto penerimaan ${idx + 1}`"
                @click="mediaPreview = { url, type: 'image' }"
              >
                <img :src="url" :alt="`Foto unboxing ${idx + 1}`" />
                <span class="evidence-thumb-label">Unboxing {{ idx + 1 }}</span>
              </button>
            </div>
            <span v-else class="proof-empty">Belum ada video/foto unboxing yang diunggah pembeli.</span>
            <div v-if="canWrite && escrow.status === 'penerimaan'" class="step-actions">
              <AppButton size="sm" variant="danger" icon="ri-alarm-warning-line" :is-loading="isLoading" @click="confirmAdvance('komplain', 'Tahan dana transaksi ini (Komplain)?')">
                Tahan Dana (Komplain)
              </AppButton>
            </div>
            <div v-else-if="canWrite && escrow.status === 'komplain' && complaintStepIndex === 4" class="step-actions">
              <AppButton size="sm" variant="danger" icon="ri-refund-2-line" :is-loading="isLoading" @click="confirmAdvance('dibatalkan', 'Hasil mediasi: batalkan transaksi & refund dana ke pembeli?')">
                Batalkan &amp; Refund Pembeli
              </AppButton>
            </div>
          </div>
        </div>

        <div v-if="errorMessage" class="err-banner">{{ errorMessage }}</div>

        <div
          class="admin-action-card"
          :class="{
            'is-step-done': escrow.status === 'pencairan_selesai',
            'is-step-active': escrow.status === 'penerimaan',
            'is-step-muted': escrow.status !== 'pencairan_selesai' && (currentStepIndex < 4 || (escrow.status === 'komplain' && complaintStepIndex === 3))
          }"
        >
          <div class="box-head">
            <span class="box-label">Pencairan Dana ke Penjual</span>
            <span class="step-pill">Tahap 5 · Pencairan</span>
          </div>

          <div class="payout-grid">
            <div>
              <span class="payout-label">Rekening Tujuan</span>
              <strong>{{ escrow.seller_bank_info }}</strong>
            </div>
            <div>
              <span class="payout-label">Nominal Dicairkan</span>
              <strong class="accent-text">{{ formatRupiah(escrow.seller_payout) }}</strong>
            </div>
            <div>
              <span class="payout-label">Status Pencairan</span>
              <strong v-if="escrow.disbursed_at">Dicairkan {{ formatDateTime(escrow.disbursed_at) }}</strong>
              <strong v-else-if="escrow.status === 'dibatalkan'">Dibatalkan / Refund</strong>
              <strong v-else>Dana ditahan Rekber</strong>
            </div>
          </div>

          <div v-if="canWrite && escrow.status === 'penerimaan'" class="step-actions">
            <AppButton variant="primary" icon="ri-bank-card-line" :is-loading="isLoading" @click="confirmAdvance('pencairan_selesai', 'Cairkan dana ke rekening penjual sekarang?')">
              Cairkan Dana ke Penjual
            </AppButton>
          </div>
          <div v-else-if="canWrite && escrow.status === 'komplain'" class="step-actions">
            <AppButton variant="primary" icon="ri-bank-card-line" :is-loading="isLoading" @click="confirmAdvance('pencairan_selesai', 'Hasil mediasi: komplain selesai & dana dicairkan ke penjual? Pastikan catatan mediasi sudah diisi.')">
              Selesaikan Komplain &amp; Cairkan
            </AppButton>
          </div>
          <p v-else-if="currentStepIndex < 4" class="step-hint">
            <i class="ri-lock-line" aria-hidden="true"></i> Pencairan terbuka setelah barang diterima pembeli (Tahap 4).
          </p>

          <form v-if="canWrite" class="cms-form-grid note-form" @submit.prevent="saveNoteOnly">
            <div class="cms-field">
              <label for="escrowNote">Catatan Verifikasi / Mediasi Admin</label>
              <AppSimpleEditor
                v-model="statusForm.admin_note"
                :rows="3"
                placeholder="Tulis catatan verifikasi mutasi, resi, atau hasil mediasi..."
              />
            </div>
            <div class="modal-actions">
              <AppButton type="submit" variant="secondary" icon="ri-save-line" :is-loading="isLoading">
                Simpan Catatan
              </AppButton>
            </div>
          </form>
        </div>
      </div>

      <!-- TAB 2: INLINE CHAT REKBER -->
      <div v-else class="inline-chat-panel">
        <div class="chat-parties-bar">
          <div class="chat-party-chip is-buyer">
            <span class="chat-party-role">Pembeli</span>
            <strong>{{ escrow.buyer_name }}</strong>
            <span class="chat-party-phone">{{ escrow.buyer_phone }}</span>
          </div>
          <div class="chat-party-chip is-seller">
            <span class="chat-party-role">Penjual</span>
            <strong>{{ escrow.seller_name }}</strong>
            <span class="chat-party-phone">{{ escrow.seller_phone }}</span>
          </div>
        </div>

        <div v-if="rekberChatQuery.isLoading.value" class="cms-state-box">
          Memuat percakapan Rekber...
        </div>
        <div v-else class="chat-feed">
          <div v-if="!rekberChatQuery.data.value?.messages.length" class="cms-state-box">
            Belum ada pesan pada transaksi Rekber ini. Gunakan tombol mention di bawah untuk menyapa Pembeli atau Penjual.
          </div>
          <div
            v-for="msg in rekberChatQuery.data.value?.messages ?? []"
            :key="msg.id"
            class="chat-bubble"
            :class="[`is-${msg.sender_role}`]"
          >
            <div class="chat-bubble__meta">
              <div class="chat-bubble__sender">
                <span class="chat-role-badge" :class="[`is-${msg.sender_role}`]">
                  {{ chatRoleLabel(msg.sender_role) }}
                </span>
                <strong>{{ msg.sender_name }}</strong>
              </div>
              <span>{{ formatDateTime(msg.created_at) }}</span>
            </div>
            <p class="chat-bubble__body">
              <template v-for="(part, idx) in parseMentionParts(msg.body)" :key="idx">
                <span v-if="part.isMention" class="chat-mention">{{ part.text }}</span>
                <template v-else>{{ part.text }}</template>
              </template>
            </p>
          </div>
        </div>

        <div v-if="canChatWrite" class="chat-composer-wrap">
          <div v-if="showMentionMenu" class="chat-mention-popover" role="listbox" aria-label="Pilih pihak untuk dimention">
            <button
              v-for="opt in mentionOptions"
              :key="opt.insert"
              type="button"
              class="chat-mention-opt"
              @click="insertMention(opt.insert)"
            >
              <strong>{{ opt.insert }}</strong>
              <span>{{ opt.name }} · {{ opt.role }}</span>
            </button>
          </div>

          <div class="chat-mention-bar">
            <span class="chat-mention-hint">Mention cepat:</span>
            <button
              v-for="opt in mentionOptions"
              :key="opt.insert"
              type="button"
              class="chat-mention-chip"
              @click="insertMention(opt.insert)"
            >
              {{ opt.tag }}
            </button>
          </div>

          <form class="chat-reply" @submit.prevent="handleSendChat">
            <input
              ref="replyInputRef"
              v-model="replyText"
              type="text"
              class="cms-input chat-reply__input"
              placeholder="Kirim pesan mediasi (ketik @ untuk mention Pembeli/Penjual)..."
            />
            <AppButton
              type="submit"
              icon="ri-send-plane-line"
              :is-loading="sendRekberChatMutation.isPending.value"
            >
              Kirim
            </AppButton>
          </form>
        </div>
      </div>
    </template>

    <!-- CREATE ESCROW INLINE VIEW -->
    <div v-else-if="mode === 'create'">
      <h2 class="modal-title" style="margin-bottom: 4px;">Buat Transaksi Rekber Baru</h2>
      <p class="modal-sub" style="margin-bottom: 14px;">Biaya layanan &amp; kode unik dihitung otomatis oleh sistem.</p>

      <div v-if="errorMessage" class="err-banner">{{ errorMessage }}</div>

      <form class="cms-form-grid" @submit.prevent="submitCreate">
        <div class="cms-field">
          <label>Judul Iklan / Satwa</label>
          <input v-model="createForm.ad_title" type="text" class="cms-input" required />
        </div>
        <div class="two-col">
          <div class="cms-field">
            <label>Nama Penjual</label>
            <input v-model="createForm.seller_name" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>WhatsApp Penjual</label>
            <input v-model="createForm.seller_phone" type="text" class="cms-input" required />
          </div>
        </div>
        <div class="cms-field">
          <label>Rekening Pencairan Penjual</label>
          <input
            v-model="createForm.seller_bank_info"
            type="text"
            class="cms-input"
            placeholder="BCA 7140998811 a/n Nama Penjual"
            required
          />
        </div>
        <div class="two-col">
          <div class="cms-field">
            <label>Nama Pembeli</label>
            <input v-model="createForm.buyer_name" type="text" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>WhatsApp Pembeli</label>
            <input v-model="createForm.buyer_phone" type="text" class="cms-input" required />
          </div>
        </div>
        <div class="cms-field">
          <label>Alamat Pengiriman Pembeli</label>
          <input v-model="createForm.shipping_address" type="text" class="cms-input" required />
        </div>
        <div class="two-col">
          <div class="cms-field">
            <label>Harga Deal (Rp)</label>
            <input v-model.number="createForm.deal_amount" type="number" min="10000" class="cms-input" required />
          </div>
          <div class="cms-field">
            <label>Metode Pembayaran</label>
            <AppSelect v-model="createForm.payment_method" :options="ESCROW_PAYMENT_METHODS" />
          </div>
        </div>
        <div class="cms-field">
          <label>Catatan Awal</label>
          <input v-model="createForm.admin_note" type="text" class="cms-input" />
        </div>
        <div class="modal-actions">
          <AppButton variant="secondary" @click="emit('close')">Batal</AppButton>
          <AppButton type="submit" icon="ri-shield-check-line" :is-loading="isLoading">
            Buat Rekber
          </AppButton>
        </div>
      </form>
    </div>

    <AppConfirmModal
      :is-open="Boolean(pendingConfirm)"
      :title="pendingConfirm?.title ?? ''"
      :description="pendingConfirm?.description ?? ''"
      :confirm-label="pendingConfirm?.confirmLabel"
      :confirm-variant="pendingConfirm?.confirmVariant"
      :confirm-icon="pendingConfirm?.confirmIcon"
      :is-loading="isLoading"
      @cancel="pendingConfirm = null"
      @confirm="handleConfirmPending"
    >
      <div v-if="pendingConfirm && escrow" class="confirm-transition">
        <div class="confirm-transition__item">
          <span>Status saat ini</span>
          <StatusBadge :tone="'neutral'" :label="escrow.status" />
        </div>
        <i class="ri-arrow-right-line confirm-transition__arrow" aria-hidden="true"></i>
        <div class="confirm-transition__item">
          <span>Status baru</span>
          <StatusBadge :tone="pendingConfirm.confirmVariant === 'danger' ? 'danger' : 'success'" :label="pendingConfirm.target" />
        </div>
      </div>
    </AppConfirmModal>

    <div
      v-if="mediaPreview"
      class="proof-lightbox"
      role="dialog"
      aria-modal="true"
      @click.self="mediaPreview = null"
    >
      <button
        type="button"
        class="proof-lightbox-close"
        aria-label="Tutup preview"
        @click="mediaPreview = null"
      >
        <i class="ri-close-line" aria-hidden="true"></i>
      </button>
      <video
        v-if="mediaPreview.type === 'video'"
        :src="mediaPreview.url"
        controls
        autoplay
        playsinline
        class="proof-lightbox-video"
      ></video>
      <img v-else :src="mediaPreview.url" alt="Bukti media Rekber" class="proof-lightbox-img" />
    </div>
  </div>
</template>

<style scoped>
.inline-panel {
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

.inline-tabs {
  display: inline-flex;
  gap: 6px;
}

.topbar-right-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.inline-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}

.inline-tab.is-active {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent-bright);
  font-weight: 600;
}

.tab-count {
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--accent-primary);
  color: #fff;
  font-size: 10.5px;
  font-weight: 700;
}

.escrow-hero-card {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
}

.escrow-hero-info {
  min-width: 0;
}

.escrow-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.modal-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.modal-sub {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.two-col,
.party-grid {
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
  margin-bottom: 12px;
}

.box-label {
  font-size: 12px;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 500;
}

.bank-line {
  color: var(--accent-bright);
  font-weight: 500;
}

.wa-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent-bright);
  font-size: 12px;
  font-weight: 500;
  text-decoration: none;
}

.amount-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  margin-bottom: 12px;
  font-size: 15px;
}

.amount-strip span {
  display: block;
  color: var(--text-secondary);
  font-size: 12px;
}

.accent-text {
  color: var(--accent-bright);
}

.quick-steps {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  margin-bottom: 14px;
}

.quick-steps :deep(.app-btn) {
  flex: 1 1 0;
  justify-content: center;
  white-space: nowrap;
}

.inline-chat-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chat-feed {
  max-height: 380px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
}

.chat-parties-bar {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.chat-party-chip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  padding: 9px 12px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  font-size: 12px;
}

.chat-party-role {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.chat-party-chip.is-buyer .chat-party-role {
  background: rgba(56, 189, 248, 0.14);
  color: #7dd3fc;
  border: 1px solid rgba(56, 189, 248, 0.32);
}

.chat-party-chip.is-seller .chat-party-role {
  background: rgba(251, 191, 36, 0.14);
  color: #fcd34d;
  border: 1px solid rgba(251, 191, 36, 0.32);
}

.chat-party-phone {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-tertiary);
}

.chat-bubble {
  max-width: 78%;
  padding: 10px 13px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  font-size: 12.5px;
  align-self: flex-start;
}

.chat-bubble.is-seller {
  align-self: flex-start;
  border-color: rgba(251, 191, 36, 0.25);
}

.chat-bubble.is-buyer {
  align-self: flex-start;
  border-color: rgba(56, 189, 248, 0.25);
}

.chat-bubble.is-admin {
  align-self: flex-end;
  background: var(--accent-soft);
  border-color: var(--accent-border);
}

.chat-bubble__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 10.5px;
  color: var(--text-secondary);
  margin-bottom: 5px;
}

.chat-bubble__sender {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.chat-role-badge {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 9.5px;
  font-weight: 700;
  text-transform: uppercase;
}

.chat-role-badge.is-buyer {
  background: rgba(56, 189, 248, 0.16);
  color: #7dd3fc;
}

.chat-role-badge.is-seller {
  background: rgba(251, 191, 36, 0.16);
  color: #fcd34d;
}

.chat-role-badge.is-admin {
  background: rgba(46, 184, 114, 0.2);
  color: #34d382;
}

.chat-bubble__body {
  margin: 0;
  line-height: 1.45;
  color: var(--text-primary);
}

.chat-mention {
  display: inline-block;
  padding: 0 5px;
  border-radius: 5px;
  background: rgba(46, 184, 114, 0.18);
  color: #6ee7b7;
  font-weight: 600;
}

.chat-composer-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chat-mention-popover {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-card);
}

.chat-mention-opt {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
  text-align: left;
}

.chat-mention-opt:hover {
  background: var(--accent-soft);
}

.chat-mention-opt span {
  font-size: 11px;
  color: var(--text-secondary);
}

.chat-mention-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.chat-mention-hint {
  font-size: 11px;
  color: var(--text-tertiary);
}

.chat-mention-chip {
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
}

.chat-mention-chip:hover {
  color: #6ee7b7;
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

@media (max-width: 720px) {
  .chat-parties-bar {
    grid-template-columns: 1fr;
  }
}

.shipping-history-wrap {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.shipping-history-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
}

.shipping-history-item {
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11.5px;
}

.shipping-history-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: #fca5a5;
  font-size: 11px;
}

.shipping-history-head span {
  color: var(--text-tertiary);
}

.shipping-history-track {
  color: var(--text-primary);
}

.shipping-history-note {
  margin: 0;
  color: var(--text-secondary);
  font-size: 11px;
}

.evidence-thumb--sm {
  width: 52px;
  height: 52px;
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

.err-banner {
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 12px;
  margin-bottom: 10px;
}

.sub-info {
  font-size: 11.5px;
  color: var(--accent-bright);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}

.rk-cms-stepper {
  list-style: none;
  margin: 0 0 14px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.rk-cms-step {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 6px;
}

.admin-action-card {
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.admin-action-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.admin-action-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.admin-quick-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.rk-cms-step:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 13px;
  left: calc(50% + 16px);
  width: calc(100% - 32px);
  height: 2px;
  background: var(--border-default);
}

.rk-cms-step.is-done:not(:last-child)::after {
  background: var(--accent-primary);
}

.rk-cms-step__dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid var(--border-default);
  background: var(--bg-canvas);
  color: var(--text-tertiary);
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
}

.rk-cms-step.is-done .rk-cms-step__dot {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent-bright);
}

.rk-cms-step.is-active .rk-cms-step__dot {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: #fff;
  box-shadow: 0 0 0 4px rgba(46, 184, 114, 0.18);
}

.rk-cms-step.is-warning .rk-cms-step__dot {
  background: #f59e0b;
  border-color: #f59e0b;
  color: #111;
}

.rk-cms-step.is-danger .rk-cms-step__dot {
  background: var(--danger);
  border-color: var(--danger);
  color: #fff;
}

.rk-cms-step__label {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.3;
}

.rk-cms-step.is-active .rk-cms-step__label {
  color: var(--accent-bright);
  font-weight: 600;
}

.proof-thumb-btn {
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px 6px 6px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-default);
  background: var(--bg-canvas);
  color: var(--accent-bright);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  width: fit-content;
}

.proof-thumb-btn img {
  width: 44px;
  height: 44px;
  border-radius: 6px;
  object-fit: cover;
  display: block;
}

.proof-empty {
  margin-top: 4px;
  color: var(--text-tertiary);
}

.proof-lightbox {
  position: fixed;
  inset: 0;
  z-index: 1500;
  background: rgba(0, 0, 0, 0.82);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.proof-lightbox-close {
  position: fixed;
  top: 18px;
  right: 18px;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(20, 22, 26, 0.85);
  color: #fff;
  font-size: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.proof-lightbox-img,
.proof-lightbox-video {
  max-width: min(92vw, 900px);
  max-height: 86vh;
  border-radius: var(--radius-md);
  object-fit: contain;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
  background: #000;
}

.evidence-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
}

.evidence-media-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.evidence-video-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid rgba(46, 184, 114, 0.35);
  background: rgba(46, 184, 114, 0.12);
  color: #34d382;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.evidence-thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.evidence-thumb {
  position: relative;
  width: 68px;
  height: 68px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid var(--border-subtle);
  overflow: hidden;
  background: var(--bg-surface);
  cursor: pointer;
}

.evidence-thumb img,
.evidence-thumb video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.evidence-play-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -58%);
  width: 28px;
  height: 28px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.9);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
  pointer-events: none;
}

.evidence-thumb-label {
  position: absolute;
  inset: auto 0 0 0;
  background: rgba(0, 0, 0, 0.68);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  padding: 2px 4px;
  text-align: center;
}

.thumb-remove-btn {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: #dc2626;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
}

.shipping-upload-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.upload-inline-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.upload-chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 8px;
  border: 1px dashed var(--border-default);
  background: rgba(255, 255, 255, 0.03);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.upload-clear-btn {
  border: 0;
  background: transparent;
  color: #f87171;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.err-inline {
  color: #f87171;
  font-size: 12px;
}

.complaint-alert-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(248, 113, 113, 0.38);
  background: rgba(239, 68, 68, 0.1);
  margin-bottom: 12px;
}

.complaint-alert-body {
  flex: 1 1 260px;
  min-width: 0;
}

.complaint-alert-title {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #fca5a5;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.complaint-alert-text {
  margin: 4px 0 0;
  color: #fee2e2;
  font-size: 13px;
  line-height: 1.45;
}

.box-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
}

.step-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border-subtle);
  white-space: nowrap;
}

.info-box.is-step-done,
.admin-action-card.is-step-done {
  border-color: rgba(46, 184, 114, 0.35);
}

.info-box.is-step-done .step-pill,
.admin-action-card.is-step-done .step-pill {
  color: #ffffff;
    background: rgb(255 255 255 / 12%);
    border-color: rgb(255 255 255 / 32%);
}

.info-box.is-step-active,
.admin-action-card.is-step-active {
  border-color: rgba(251, 191, 36, 0.55);
  box-shadow: 0 0 0 1px rgba(251, 191, 36, 0.18);
}

.info-box.is-step-active .step-pill,
.admin-action-card.is-step-active .step-pill {
  color: #fbbf24;
  background: rgba(251, 191, 36, 0.14);
  border-color: rgba(251, 191, 36, 0.38);
}

.info-box.is-step-warning {
  border-color: rgba(248, 113, 113, 0.5);
}

.info-box.is-step-warning .step-pill {
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.14);
  border-color: rgba(248, 113, 113, 0.38);
}

.info-box.is-step-muted,
.admin-action-card.is-step-muted {
  opacity: 0.48;
  filter: grayscale(0.45);
}

.info-box.is-step-muted .step-actions,
.admin-action-card.is-step-muted .step-actions {
  opacity: 0.6;
  pointer-events: none;
}

.action-footer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.step-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--border-subtle);
}

.step-actions--correct {
  justify-content: flex-end;
}

.correct-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: transparent;
  padding: 0;
  color: var(--text-tertiary);
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
}

.correct-link:hover {
  color: #fbbf24;
}

.step-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.payout-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 8px;
}

.payout-grid > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 13px;
}

.payout-label {
  font-size: 11.5px;
  color: var(--text-tertiary);
}

.note-form {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
}

.admin-action-card.is-step-warning {
  border-color: rgba(248, 113, 113, 0.5);
}

.admin-action-card.is-step-warning .step-pill {
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.14);
  border-color: rgba(248, 113, 113, 0.38);
}

@media (max-width: 720px) {
  .payout-grid {
    grid-template-columns: 1fr;
  }
}

.override-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px dashed var(--border-default);
  background: rgba(255, 255, 255, 0.02);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.override-toggle-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.override-panel {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.override-preview-hint {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid rgba(251, 191, 36, 0.35);
  background: rgba(251, 191, 36, 0.08);
  font-size: 12px;
  color: #fde68a;
}

.override-preview-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}

.override-preview-hint p {
  margin: 0;
  color: var(--text-secondary);
  line-height: 1.4;
}

@media (max-width: 720px) {
  .shipping-upload-grid {
    grid-template-columns: 1fr;
  }
}

:deep(.cms-modal-panel) {
  max-width: 580px;
}

.confirm-transition {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  margin-bottom: var(--space-5);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: rgba(255, 255, 255, 0.03);
}

.confirm-transition__item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
}

.confirm-transition__item > span:first-child {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-tertiary);
}

.confirm-transition__arrow {
  font-size: 18px;
  color: var(--text-secondary);
}

@media (max-width: 480px) {
  .confirm-transition {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .confirm-transition__arrow {
    transform: rotate(90deg);
    justify-self: start;
  }
}
</style>
