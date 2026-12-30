<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { UpdateStoreSettingsRequestSchema, type AuthUser } from '@tamansatwa/shared';
import { fetchStoreSettingsApi, updateStoreSettingsApi } from '@/shared/api/cms.api';
import { ApiClientError, apiRequest } from '@/shared/api/http-client';
import AppButton from '@/shared/components/AppButton.vue';
import AppMapPicker from '@/shared/components/AppMapPicker.vue';
import AppSimpleEditor from '@/shared/components/AppSimpleEditor.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppShell from '@/shared/components/AppShell.vue';
import { formatDateTime, formatRupiah } from '@/shared/lib/format';
import { resolveUserAvatarUrl } from '@/shared/lib/user-avatars';
import { useAuthStore } from '@/shared/stores/auth.store';

type SettingsTab = 'store' | 'payment' | 'seo' | 'admin';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const queryClient = useQueryClient();

const canWrite = computed(() => authStore.hasPermission('settings:write'));
const activeTab = ref<SettingsTab>('store');

watch(
  () => route.query.tab,
  (qTab) => {
    if (qTab === 'store' || qTab === 'payment' || qTab === 'seo' || qTab === 'admin') {
      activeTab.value = qTab;
    }
  },
  { immediate: true }
);

function selectTab(tab: SettingsTab): void {
  activeTab.value = tab;
  void router.replace({ query: { ...route.query, tab } });
}

// ==================== STORE SETTINGS ====================
const feedback = ref('');
const errorMessage = ref('');

const settingsQuery = useQuery({
  queryKey: ['settings', 'storefront'],
  queryFn: fetchStoreSettingsApi
});

const form = reactive({
  store_name: '',
  store_tagline: '',
  whatsapp_cs: '',
  email_cs: '',
  store_address: '',
  store_lat: -6.3546,
  store_lng: 106.8457,
  operating_hours: '',
  qris_merchant_name: '',
  qris_nmid: '',
  bca_account_no: '',
  bca_account_name: '',
  mandiri_account_no: '',
  mandiri_account_name: '',
  ewallet_gopay_no: '',
  ewallet_gopay_name: '',
  ewallet_shopeepay_no: '',
  ewallet_shopeepay_name: '',
  payment_qris_enabled: true,
  payment_bca_enabled: true,
  payment_mandiri_enabled: true,
  payment_gopay_enabled: true,
  payment_shopeepay_enabled: true,
  shipping_kurir_toko_fee: 10000,
  shipping_reguler_fee: 18000,
  shipping_express_fee: 32000,
  free_shipping_min_order: 250000,
  app_version: '2.4.0',
  about_description: '',
  seo_site_title: 'TamanSatwa — Bursa Tanaman & Satwa Terbesar di Indonesia',
  seo_tagline: 'Bursa Tanaman & Satwa Terbesar di Indonesia',
  seo_meta_description:
    'Pusat tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, serta berbagai kebutuhan flora dan fauna dalam satu platform.',
  seo_keywords:
    'TamanSatwa, bursa tanaman dan satwa, tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, pet shop online, flora dan fauna Indonesia',
  seo_canonical_url: 'https://tamansatwa.id',
  seo_allow_ai_crawlers: true,
  seo_llms_summary:
    'TamanSatwa adalah Bursa Tanaman & Satwa Terbesar di Indonesia. Pusat tanaman hias, kucing, anjing, ikan hias, burung, hewan peliharaan, serta berbagai kebutuhan flora dan fauna dalam satu platform.'
});

watch(
  () => settingsQuery.data.value,
  (val) => {
    if (!val) return;
    Object.assign(form, {
      store_name: val.store_name,
      store_tagline: val.store_tagline,
      whatsapp_cs: val.whatsapp_cs,
      email_cs: val.email_cs,
      store_address: val.store_address,
      store_lat: val.store_lat,
      store_lng: val.store_lng,
      operating_hours: val.operating_hours,
      qris_merchant_name: val.qris_merchant_name,
      qris_nmid: val.qris_nmid,
      bca_account_no: val.bca_account_no,
      bca_account_name: val.bca_account_name,
      mandiri_account_no: val.mandiri_account_no,
      mandiri_account_name: val.mandiri_account_name,
      ewallet_gopay_no: val.ewallet_gopay_no,
      ewallet_gopay_name: val.ewallet_gopay_name,
      ewallet_shopeepay_no: val.ewallet_shopeepay_no,
      ewallet_shopeepay_name: val.ewallet_shopeepay_name,
      payment_qris_enabled: val.payment_qris_enabled,
      payment_bca_enabled: val.payment_bca_enabled,
      payment_mandiri_enabled: val.payment_mandiri_enabled,
      payment_gopay_enabled: val.payment_gopay_enabled,
      payment_shopeepay_enabled: val.payment_shopeepay_enabled,
      shipping_kurir_toko_fee: val.shipping_kurir_toko_fee,
      shipping_reguler_fee: val.shipping_reguler_fee,
      shipping_express_fee: val.shipping_express_fee,
      free_shipping_min_order: val.free_shipping_min_order,
      app_version: val.app_version,
      about_description: val.about_description,
      seo_site_title: val.seo_site_title,
      seo_tagline: val.seo_tagline,
      seo_meta_description: val.seo_meta_description,
      seo_keywords: val.seo_keywords,
      seo_canonical_url: val.seo_canonical_url,
      seo_allow_ai_crawlers: val.seo_allow_ai_crawlers,
      seo_llms_summary: val.seo_llms_summary
    });
  },
  { immediate: true }
);

const saveMutation = useMutation({
  mutationFn: () => {
    feedback.value = '';
    errorMessage.value = '';
    const parsed = UpdateStoreSettingsRequestSchema.safeParse(form);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'Pengaturan tidak valid.');
    }
    return updateStoreSettingsApi(parsed.data);
  },
  onSuccess: async () => {
    feedback.value = 'Pengaturan toko berhasil disimpan.';
    await queryClient.invalidateQueries({ queryKey: ['settings'] });
  },
  onError: (err) => {
    errorMessage.value =
      err instanceof ApiClientError || err instanceof Error ? err.message : 'Gagal menyimpan.';
  }
});

// ==================== ADMIN PROFILE & PASSWORD ====================
const adminAvatarInputRef = ref<HTMLInputElement | null>(null);
const isUploadingAvatar = ref(false);
const adminFeedback = ref('');
const adminError = ref('');

const adminForm = reactive({
  full_name: '',
  phone: '',
  city: '',
  bio: '',
  avatar_url: ''
});

watch(
  () => authStore.currentUser,
  (u) => {
    if (!u) return;
    adminForm.full_name = u.full_name ?? '';
    adminForm.phone = u.phone ?? '';
    adminForm.city = u.city ?? '';
    adminForm.bio = u.bio ?? '';
    adminForm.avatar_url = u.avatar_url ?? '';
  },
  { immediate: true }
);

const adminPreviewAvatar = computed(() => {
  const resolved = resolveUserAvatarUrl(adminForm.avatar_url || null, authStore.currentUser?.role_code);
  return resolved || '/images/avatar/avatar-tamansatwa.svg?v=2';
});

const isAdminLogoAvatar = computed(() => adminPreviewAvatar.value.includes('avatar-tamansatwa.svg'));

async function handleAdminAvatarUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    adminError.value = 'Foto profil harus berupa gambar (JPG, PNG, WebP).';
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    adminError.value = 'Ukuran foto profil maksimal 10 MB.';
    return;
  }
  adminError.value = '';
  adminFeedback.value = '';
  isUploadingAvatar.value = true;
  try {
    const fd = new FormData();
    fd.append('file', file);
    const token = authStore.session?.access_token;
    const base = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/v1';
    const res = await fetch(`${base}/uploads`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd
    });
    const up = (await res.json().catch(() => null)) as { url?: string; message?: string } | null;
    if (!res.ok || !up?.url) {
      throw new Error(up?.message || 'Gagal mengunggah foto profil.');
    }
    adminForm.avatar_url = up.url;
    adminFeedback.value = 'Foto berhasil diunggah. Klik "Simpan Profil Admin" untuk menerapkan.';
  } catch (err) {
    adminError.value = err instanceof Error ? err.message : 'Gagal mengunggah foto profil.';
  } finally {
    isUploadingAvatar.value = false;
  }
}

const saveAdminMutation = useMutation({
  mutationFn: async () => {
    adminFeedback.value = '';
    adminError.value = '';
    if (adminForm.full_name.trim().length < 2) {
      throw new Error('Nama lengkap admin minimal 2 karakter.');
    }
    return apiRequest<AuthUser>('/auth/me', {
      method: 'PATCH',
      body: {
        full_name: adminForm.full_name.trim(),
        phone: adminForm.phone.trim() || null,
        city: adminForm.city.trim(),
        bio: adminForm.bio.trim() || null,
        avatar_url: adminForm.avatar_url.trim() || null
      }
    });
  },
  onSuccess: (updatedUser) => {
    if (authStore.session) {
      authStore.setSession({
        ...authStore.session,
        user: updatedUser
      });
    }
    adminFeedback.value = 'Profil admin berhasil diperbarui.';
  },
  onError: (err) => {
    adminError.value =
      err instanceof ApiClientError || err instanceof Error ? err.message : 'Gagal menyimpan profil admin.';
  }
});

const pwFeedback = ref('');
const pwError = ref('');
const isSavingPw = ref(false);
const pwForm = reactive({
  current_password: '',
  new_password: '',
  confirm_password: ''
});

async function handleSaveAdminPassword(): Promise<void> {
  pwError.value = '';
  pwFeedback.value = '';
  if (!pwForm.current_password) {
    pwError.value = 'Masukkan password lama Anda.';
    return;
  }
  if (pwForm.new_password.length < 8) {
    pwError.value = 'Password baru minimal 8 karakter.';
    return;
  }
  if (pwForm.new_password !== pwForm.confirm_password) {
    pwError.value = 'Konfirmasi password baru tidak cocok.';
    return;
  }
  isSavingPw.value = true;
  try {
    await apiRequest('/auth/me', {
      method: 'PATCH',
      body: {
        current_password: pwForm.current_password,
        password: pwForm.new_password
      }
    });
    pwFeedback.value = 'Password berhasil diperbarui. Mengalihkan ke halaman login...';
    pwForm.current_password = '';
    pwForm.new_password = '';
    pwForm.confirm_password = '';
    setTimeout(() => {
      authStore.setSession(null);
      void router.push('/login');
    }, 1200);
  } catch (err) {
    pwError.value =
      err instanceof ApiClientError ? err.message : 'Gagal memperbarui password.';
  } finally {
    isSavingPw.value = false;
  }
}

function handleStorePlaceSelected(place: { address: string; city: string }): void {
  if (place.address && place.address.trim()) {
    form.store_address = place.address.trim();
  }
}

const kpiItems = computed<KpiCardItem[]>(() => [
  {
    label: 'Tarif Kurir Toko Depok',
    value: formatRupiah(form.shipping_kurir_toko_fee),
    badge: 'Instan'
  },
  {
    label: 'Gratis Ongkir Minimal',
    value: formatRupiah(form.free_shipping_min_order),
    badge: 'Promo'
  },
  {
    label: 'Versi Aplikasi Storefront',
    value: `v${form.app_version}`,
    badge: formatDateTime(settingsQuery.data.value?.updated_at)
  }
]);
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <!-- CLEAN TAB NAVIGATION -->
    <div class="settings-tabs" role="tablist" aria-label="Kategori Pengaturan">
      <button
        type="button"
        role="tab"
        class="settings-tab"
        :class="{ 'is-active': activeTab === 'store' }"
        :aria-selected="activeTab === 'store'"
        @click="selectTab('store')"
      >
        <i class="ri-store-2-line" aria-hidden="true"></i>
        <span>Profil &amp; Lokasi Toko</span>
      </button>
      <button
        type="button"
        role="tab"
        class="settings-tab"
        :class="{ 'is-active': activeTab === 'payment' }"
        :aria-selected="activeTab === 'payment'"
        @click="selectTab('payment')"
      >
        <i class="ri-bank-card-line" aria-hidden="true"></i>
        <span>Pembayaran &amp; Ongkir</span>
      </button>
      <button
        type="button"
        role="tab"
        class="settings-tab"
        :class="{ 'is-active': activeTab === 'seo' }"
        :aria-selected="activeTab === 'seo'"
        @click="selectTab('seo')"
      >
        <i class="ri-global-line" aria-hidden="true"></i>
        <span>SEO &amp; AI Discovery</span>
      </button>
      <button
        type="button"
        role="tab"
        class="settings-tab"
        :class="{ 'is-active': activeTab === 'admin' }"
        :aria-selected="activeTab === 'admin'"
        @click="selectTab('admin')"
      >
        <i class="ri-shield-user-line" aria-hidden="true"></i>
        <span>Profil &amp; Akun Admin</span>
      </button>
    </div>

    <div v-if="settingsQuery.isLoading.value && activeTab !== 'admin'" class="cms-card cms-state-box">
      Memuat pengaturan toko...
    </div>

    <!-- TAB 1: PROFIL & LOKASI TOKO -->
    <form v-else-if="activeTab === 'store'" class="settings-grid" @submit.prevent="saveMutation.mutate()">
      <section class="cms-card">
        <div class="sec-head">
          <h2 class="sec-title">Identitas Toko &amp; Kontak CS</h2>
          <p class="sec-desc">Informasi utama yang tampil di storefront dan halaman kontak.</p>
        </div>
        <div class="cms-form-grid">
          <div class="two-col">
            <div class="cms-field">
              <label>Nama Toko Resmi</label>
              <input v-model="form.store_name" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Jam Operasional</label>
              <input v-model="form.operating_hours" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="cms-field">
            <label>Tagline Storefront</label>
            <input v-model="form.store_tagline" type="text" class="cms-input" :disabled="!canWrite" required />
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>WhatsApp CS</label>
              <input v-model="form.whatsapp_cs" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Email CS</label>
              <input v-model="form.email_cs" type="email" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="cms-field">
            <label>Alamat Cabang Utama</label>
            <input v-model="form.store_address" type="text" class="cms-input" :disabled="!canWrite" required />
          </div>
          <div class="cms-field">
            <label>Titik Lokasi Toko di Peta (Geser / Klik Marker)</label>
            <AppMapPicker
              :lat="form.store_lat"
              :lng="form.store_lng"
              :search-hint="form.store_address || 'Depok'"
              @update:lat="(v) => { if (v !== null) form.store_lat = v; }"
              @update:lng="(v) => { if (v !== null) form.store_lng = v; }"
              @select-place="handleStorePlaceSelected"
            />
          </div>
        </div>
      </section>

      <section class="cms-card">
        <div class="sec-head">
          <h2 class="sec-title">Informasi Aplikasi</h2>
          <p class="sec-desc">Ditampilkan pada halaman Tentang Aplikasi di storefront.</p>
        </div>
        <div class="cms-form-grid">
          <div class="cms-field">
            <label>Versi Aplikasi (tentang-aplikasi.html)</label>
            <input v-model="form.app_version" type="text" class="cms-input" :disabled="!canWrite" required />
          </div>
          <div class="cms-field">
            <label>Tentang Aplikasi TAMANSATWA</label>
            <AppSimpleEditor
              v-model="form.about_description"
              :rows="7"
              :disabled="!canWrite"
              required
            />
          </div>
        </div>
      </section>

      <div class="save-bar">
        <span v-if="feedback" class="ok-msg">{{ feedback }}</span>
        <span v-if="errorMessage" class="err-msg">{{ errorMessage }}</span>
        <AppButton v-if="canWrite" type="submit" icon="ri-save-line" :is-loading="saveMutation.isPending.value">
          Simpan Pengaturan Toko
        </AppButton>
      </div>
    </form>

    <!-- TAB 2: PEMBAYARAN & ONGKIR -->
    <form v-else-if="activeTab === 'payment'" class="settings-grid" @submit.prevent="saveMutation.mutate()">
      <section class="cms-card">
        <div class="sec-head">
          <h2 class="sec-title">Rekening Bank, QRIS &amp; E-Wallet</h2>
          <p class="sec-desc">Rekening tujuan pembayaran yang tampil di halaman checkout.</p>
        </div>
        <div class="cms-form-grid">
          <div class="two-col">
            <div class="cms-field">
              <label>Merchant QRIS</label>
              <input v-model="form.qris_merchant_name" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>NMID QRIS</label>
              <input v-model="form.qris_nmid" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>No. Rekening BCA</label>
              <input v-model="form.bca_account_no" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Atas Nama BCA</label>
              <input v-model="form.bca_account_name" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>No. Rekening Mandiri</label>
              <input v-model="form.mandiri_account_no" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Atas Nama Mandiri</label>
              <input v-model="form.mandiri_account_name" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>Nomor GoPay</label>
              <input v-model="form.ewallet_gopay_no" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Atas Nama GoPay</label>
              <input v-model="form.ewallet_gopay_name" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>Nomor ShopeePay</label>
              <input v-model="form.ewallet_shopeepay_no" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Atas Nama ShopeePay</label>
              <input v-model="form.ewallet_shopeepay_name" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
        </div>
      </section>

      <section class="cms-card">
        <div class="sec-head">
          <h2 class="sec-title">Channel Aktif &amp; Tarif Ongkir</h2>
          <p class="sec-desc">Atur metode pembayaran aktif dan tarif kurir pengiriman.</p>
        </div>
        <div class="cms-form-grid">
          <div class="cms-field">
            <label>Channel Pembayaran Aktif di Storefront</label>
            <div class="channel-toggle-row">
              <label class="channel-toggle">
                <input v-model="form.payment_qris_enabled" type="checkbox" :disabled="!canWrite" />
                <span>QRIS</span>
              </label>
              <label class="channel-toggle">
                <input v-model="form.payment_bca_enabled" type="checkbox" :disabled="!canWrite" />
                <span>Transfer BCA</span>
              </label>
              <label class="channel-toggle">
                <input v-model="form.payment_mandiri_enabled" type="checkbox" :disabled="!canWrite" />
                <span>Transfer Mandiri</span>
              </label>
              <label class="channel-toggle">
                <input v-model="form.payment_gopay_enabled" type="checkbox" :disabled="!canWrite" />
                <span>GoPay</span>
              </label>
              <label class="channel-toggle">
                <input v-model="form.payment_shopeepay_enabled" type="checkbox" :disabled="!canWrite" />
                <span>ShopeePay</span>
              </label>
            </div>
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>Kurir Toko Depok (Rp)</label>
              <input v-model.number="form.shipping_kurir_toko_fee" type="number" min="0" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Ongkir Reguler (Rp)</label>
              <input v-model.number="form.shipping_reguler_fee" type="number" min="0" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>Ongkir Express / Sameday (Rp)</label>
              <input v-model.number="form.shipping_express_fee" type="number" min="0" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Min. Order Gratis Ongkir (Rp)</label>
              <input v-model.number="form.free_shipping_min_order" type="number" min="0" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
        </div>
      </section>

      <div class="save-bar">
        <span v-if="feedback" class="ok-msg">{{ feedback }}</span>
        <span v-if="errorMessage" class="err-msg">{{ errorMessage }}</span>
        <AppButton v-if="canWrite" type="submit" icon="ri-save-line" :is-loading="saveMutation.isPending.value">
          Simpan Pembayaran &amp; Ongkir
        </AppButton>
      </div>
    </form>

    <!-- TAB 3: SEO & AI DISCOVERY -->
    <form v-else-if="activeTab === 'seo'" class="settings-grid" @submit.prevent="saveMutation.mutate()">
      <section class="cms-card seo-card">
        <div class="seo-head">
          <div>
            <h2 class="sec-title">SEO &amp; AI Discovery (GEO)</h2>
            <p class="sec-desc">Konfigurasi meta tag Google dan ringkasan untuk AI crawlers.</p>
          </div>
          <div class="seo-links">
            <a href="/v1/seo/robots.txt" target="_blank" rel="noreferrer">robots.txt</a>
            <a href="/v1/seo/sitemap.xml" target="_blank" rel="noreferrer">sitemap.xml</a>
            <a href="/v1/seo/llms.txt" target="_blank" rel="noreferrer">llms.txt</a>
          </div>
        </div>
        <div class="cms-form-grid">
          <div class="two-col">
            <div class="cms-field">
              <label>Judul Utama Website (Title Tag)</label>
              <input v-model="form.seo_site_title" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Tagline Bursa</label>
              <input v-model="form.seo_tagline" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="cms-field">
            <label>Meta Description (Google &amp; AI Summary)</label>
            <textarea v-model="form.seo_meta_description" rows="2" class="cms-input" :disabled="!canWrite" required></textarea>
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>Keywords SEO</label>
              <input v-model="form.seo_keywords" type="text" class="cms-input" :disabled="!canWrite" required />
            </div>
            <div class="cms-field">
              <label>Domain Canonical URL</label>
              <input v-model="form.seo_canonical_url" type="url" class="cms-input" :disabled="!canWrite" required />
            </div>
          </div>
          <div class="cms-field">
            <label>Ringkasan Resmi untuk AI (/llms.txt)</label>
            <textarea v-model="form.seo_llms_summary" rows="3" class="cms-input" :disabled="!canWrite" required></textarea>
          </div>
          <label class="channel-toggle">
            <input v-model="form.seo_allow_ai_crawlers" type="checkbox" :disabled="!canWrite" />
            <span>Izinkan AI Crawlers (GPTBot, OAI-SearchBot, Google-Extended, PerplexityBot, ClaudeBot)</span>
          </label>
        </div>
      </section>

      <div class="save-bar">
        <span v-if="feedback" class="ok-msg">{{ feedback }}</span>
        <span v-if="errorMessage" class="err-msg">{{ errorMessage }}</span>
        <AppButton v-if="canWrite" type="submit" icon="ri-save-line" :is-loading="saveMutation.isPending.value">
          Simpan Pengaturan SEO
        </AppButton>
      </div>
    </form>

    <!-- TAB 4: PROFIL & AKUN ADMIN -->
    <div v-else class="settings-grid">
      <form class="cms-card" @submit.prevent="saveAdminMutation.mutate()">
        <div class="sec-head">
          <h2 class="sec-title">Profil Admin CMS</h2>
          <p class="sec-desc">Foto profil, nama tampilan, dan kontak akun admin yang sedang login.</p>
        </div>

        <div class="admin-avatar-row">
          <div class="admin-avatar-preview" :class="{ 'is-logo': isAdminLogoAvatar }">
            <img :src="adminPreviewAvatar" :alt="adminForm.full_name || 'Admin'" />
          </div>
          <div class="admin-avatar-actions">
            <div class="admin-role-pill">
              <i class="ri-shield-star-line" aria-hidden="true"></i>
              <span>{{ authStore.currentUser?.role_code || 'super_admin' }}</span>
            </div>
            <div class="admin-avatar-btns">
              <input
                ref="adminAvatarInputRef"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                @change="handleAdminAvatarUpload"
              />
              <AppButton
                type="button"
                variant="secondary"
                icon="ri-upload-2-line"
                :is-loading="isUploadingAvatar"
                @click="adminAvatarInputRef?.click()"
              >
                Ganti Foto
              </AppButton>
              <AppButton
                v-if="adminForm.avatar_url"
                type="button"
                variant="secondary"
                icon="ri-delete-bin-line"
                @click="adminForm.avatar_url = ''"
              >
                Reset
              </AppButton>
            </div>
            <span class="admin-avatar-hint">Format JPG/PNG/WebP, maks. 10 MB.</span>
          </div>
        </div>

        <div class="cms-form-grid">
          <div class="two-col">
            <div class="cms-field">
              <label>Nama Lengkap Admin</label>
              <input v-model="adminForm.full_name" type="text" class="cms-input" required />
            </div>
            <div class="cms-field">
              <label>Email Login (Tidak dapat diubah)</label>
              <input :value="authStore.currentUser?.email ?? ''" type="email" class="cms-input is-readonly" disabled />
            </div>
          </div>
          <div class="two-col">
            <div class="cms-field">
              <label>No. HP / WhatsApp</label>
              <input v-model="adminForm.phone" type="text" class="cms-input" placeholder="0812xxxxxxxx" />
            </div>
            <div class="cms-field">
              <label>Kota / Lokasi</label>
              <input v-model="adminForm.city" type="text" class="cms-input" placeholder="Depok" />
            </div>
          </div>
          <div class="cms-field">
            <label>Jabatan / Bio Singkat</label>
            <textarea v-model="adminForm.bio" rows="2" class="cms-input" placeholder="Super Admin Operasional TAMANSATWA"></textarea>
          </div>
        </div>

        <div class="card-save-foot">
          <span v-if="adminFeedback" class="ok-msg">{{ adminFeedback }}</span>
          <span v-if="adminError" class="err-msg">{{ adminError }}</span>
          <AppButton type="submit" icon="ri-save-line" :is-loading="saveAdminMutation.isPending.value">
            Simpan Profil Admin
          </AppButton>
        </div>
      </form>

      <form class="cms-card" @submit.prevent="handleSaveAdminPassword">
        <div class="sec-head">
          <h2 class="sec-title">Keamanan &amp; Ganti Password</h2>
          <p class="sec-desc">Ubah password akun admin secara berkala. Semua sesi lama akan otomatis dicabut.</p>
        </div>

        <div class="cms-form-grid">
          <div class="cms-field">
            <label>Password Lama</label>
            <input
              v-model="pwForm.current_password"
              type="password"
              class="cms-input"
              autocomplete="current-password"
              placeholder="Masukkan password saat ini"
              required
            />
          </div>
          <div class="cms-field">
            <label>Password Baru (min. 8 karakter)</label>
            <input
              v-model="pwForm.new_password"
              type="password"
              class="cms-input"
              minlength="8"
              autocomplete="new-password"
              placeholder="Minimal 8 karakter"
              required
            />
          </div>
          <div class="cms-field">
            <label>Konfirmasi Password Baru</label>
            <input
              v-model="pwForm.confirm_password"
              type="password"
              class="cms-input"
              minlength="8"
              autocomplete="new-password"
              placeholder="Ulangi password baru"
              required
            />
          </div>
        </div>

        <div class="card-save-foot">
          <span v-if="pwFeedback" class="ok-msg">{{ pwFeedback }}</span>
          <span v-if="pwError" class="err-msg">{{ pwError }}</span>
          <AppButton type="submit" icon="ri-lock-password-line" :is-loading="isSavingPw">
            Perbarui Password
          </AppButton>
        </div>
      </form>
    </div>
  </AppShell>
</template>

<style scoped>
.settings-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
  padding: 6px;
  border-radius: var(--radius-lg);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
}

.settings-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.settings-tab:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.04);
}

.settings-tab.is-active {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent-bright);
  font-weight: 600;
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.sec-head {
  margin-bottom: 14px;
}

.sec-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 600;
}

.sec-desc {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.seo-card {
  grid-column: 1 / -1;
}

.seo-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.seo-links {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.seo-links a {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent-bright);
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.channel-toggle-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--surface-elevated);
}

.channel-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--text-primary);
  cursor: pointer;
}

.admin-avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px;
  margin-bottom: 14px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
}

.admin-avatar-preview {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid var(--accent-border);
  background: #1a2127;
  flex-shrink: 0;
}

.admin-avatar-preview.is-logo {
  background: #323232;
  padding: 14px;
}

.admin-avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.admin-avatar-preview.is-logo img {
  object-fit: contain;
}

.admin-avatar-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.admin-role-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  align-self: flex-start;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
}

.admin-avatar-btns {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.admin-avatar-hint {
  font-size: 11px;
  color: var(--text-secondary);
}

.is-readonly {
  opacity: 0.65;
  cursor: not-allowed;
}

.save-bar {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}

.card-save-foot {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.ok-msg {
  font-size: 12px;
  color: var(--accent-bright);
}

.err-msg {
  font-size: 12px;
  color: var(--danger);
}

@media (max-width: 960px) {
  .settings-grid,
  .two-col {
    grid-template-columns: 1fr;
  }
}
</style>
