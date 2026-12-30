<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { LISTING_STATUSES, type Listing, type ListingStatus } from '@tamansatwa/shared';
import { deleteListingApi, fetchCmsListingsApi, updateListingApi } from '@/shared/api/cms.api';
import AppActionMenu, { type ActionMenuItem } from '@/shared/components/AppActionMenu.vue';
import AppButton from '@/shared/components/AppButton.vue';
import AppConfirmModal from '@/shared/components/AppConfirmModal.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppPagination from '@/shared/components/AppPagination.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime, formatRupiah } from '@/shared/lib/format';
import { useUserAvatarLookup } from '@/shared/lib/user-avatars';
import { useAuthStore } from '@/shared/stores/auth.store';

const authStore = useAuthStore();
const queryClient = useQueryClient();
const { findUserAvatar } = useUserAvatarLookup();

const page = ref(1);
const searchQuery = ref('');
const statusFilter = ref('');
const selectedListing = ref<Listing | null>(null);
const deleteTarget = ref<Listing | null>(null);
const rejectTarget = ref<Listing | null>(null);
const rejectPreset = ref('Iklan tidak sesuai dengan kategori');
const rejectCustom = ref('');
const isEditingRejectReason = ref(false);
const inlineRejectDraft = ref('');
const mediaPreview = ref<{ type: 'image' | 'video'; src: string } | null>(null);

function startEditRejectReason(): void {
  if (!selectedListing.value) return;
  inlineRejectDraft.value = selectedListing.value.rejection_reason || '';
  isEditingRejectReason.value = true;
}

function saveInlineRejectReason(): void {
  if (!selectedListing.value) return;
  const text = inlineRejectDraft.value.trim();
  if (!text) return;
  statusMutation.mutate(
    {
      id: selectedListing.value.id,
      status: 'rejected',
      rejection_reason: text
    },
    {
      onSuccess: () => {
        isEditingRejectReason.value = false;
      }
    }
  );
}

const REJECT_REASONS = [
  'Iklan tidak sesuai dengan kategori',
  'Foto buram atau tidak sesuai dengan iklan',
  'Harga tidak wajar atau manipulatif',
  'Judul atau deskripsi mengandung spam',
  'Satwa termasuk jenis dilindungi / dilarang',
  'Alasan lainnya (tulis manual)'
];

function openRejectModal(ad: Listing): void {
  rejectTarget.value = ad;
  rejectPreset.value = REJECT_REASONS[0] ?? 'Iklan tidak sesuai dengan kategori';
  rejectCustom.value = '';
}

const resolvedRejectReason = computed(() => {
  if (rejectPreset.value === 'Alasan lainnya (tulis manual)') {
    return rejectCustom.value.trim();
  }
  const extra = rejectCustom.value.trim();
  return extra ? `${rejectPreset.value} — ${extra}` : rejectPreset.value;
});

function confirmRejectListing(): void {
  if (!rejectTarget.value || !resolvedRejectReason.value) return;
  statusMutation.mutate({
    id: rejectTarget.value.id,
    status: 'rejected',
    rejection_reason: resolvedRejectReason.value
  });
}

function buildWaUrl(phone: string): string {
  const digits = String(phone || '').replace(/\D+/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

function getListingActionItems(ad: Listing): ActionMenuItem[] {
  const items: ActionMenuItem[] = [];
  if (canWrite.value && ad.status !== 'active') {
    items.push({
      key: 'approve',
      label: 'Setujui',
      icon: 'ri-check-line',
      tone: 'success',
    });
  }
  if (canWrite.value && ad.status !== 'rejected') {
    items.push({
      key: 'reject',
      label: 'Tolak',
      icon: 'ri-close-circle-line',
      tone: 'danger',
    });
  }
  if (canDelete.value) {
    items.push({
      key: 'delete',
      label: 'Hapus',
      icon: 'ri-delete-bin-line',
      tone: 'danger',
    });
  }
  return items;
}

function handleListingAction(ad: Listing, key: string) {
  if (key === 'approve') {
    statusMutation.mutate({ id: ad.id, status: 'active' });
  } else if (key === 'reject') {
    openRejectModal(ad);
  } else if (key === 'delete') {
    deleteTarget.value = ad;
  }
}

function resolveMediaUrl(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val) || val.startsWith('data:')) return val;
  if (val.startsWith('/v1/uploads/') || val.startsWith('/uploads/')) return `http://127.0.0.1:3001${val}`;
  const cleaned = val.replace(/^\/+/, '');
  return `http://127.0.0.1:5500/apps/storefront/${cleaned}`;
}

const selectedGallery = computed<string[]>(() => {
  const ad = selectedListing.value;
  if (!ad) return [];
  const rawList = ad.gallery_urls && ad.gallery_urls.length ? ad.gallery_urls : [ad.image_url];
  return rawList.map((u) => resolveMediaUrl(u)).filter(Boolean);
});

const otherSellerListings = computed<Listing[]>(() => {
  const current = selectedListing.value;
  if (!current) return [];
  const allItems = listingsQuery.data.value?.items ?? [];
  return allItems.filter(
    (ad) => ad.id !== current.id && ad.seller_name.toLowerCase() === current.seller_name.toLowerCase()
  );
});

function showAllSellerListings(sellerName: string): void {
  selectedListing.value = null;
  searchQuery.value = sellerName;
  page.value = 1;
}

const selectedVideoUrl = computed<string>(() => resolveMediaUrl(selectedListing.value?.video_url));

const canWrite = computed(() => authStore.hasPermission('listings:write'));
const canDelete = computed(() => authStore.hasPermission('listings:delete'));

const listingsQuery = useQuery({
  queryKey: computed(() => [
    'listings',
    'cms',
    { page: page.value, q: searchQuery.value, status: statusFilter.value }
  ]),
  queryFn: () =>
    fetchCmsListingsApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined,
      status: statusFilter.value || undefined
    })
});

const statusMutation = useMutation({
  mutationFn: (payload: { id: string; status: ListingStatus; rejection_reason?: string | null }) =>
    updateListingApi(payload.id, {
      status: payload.status,
      ...(payload.rejection_reason !== undefined ? { rejection_reason: payload.rejection_reason } : {})
    }),
  onSuccess: async (updated) => {
    rejectTarget.value = null;
    if (selectedListing.value?.id === updated.id) {
      selectedListing.value = updated;
    }
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteListingApi(id),
  onSuccess: async () => {
    deleteTarget.value = null;
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  }
});

function formatListingStatus(status: Listing['status']): string {
  if (status === 'pending_review') return 'Pending';
  if (status === 'active') return 'Active';
  if (status === 'sold') return 'Sold';
  if (status === 'rejected') return 'Rejected';
  return status;
}

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = listingsQuery.data.value?.items ?? [];
  const total = listingsQuery.data.value?.meta.total ?? 0;
  const activeCount = items.filter((ad) => ad.status === 'active').length;
  const pendingCount = items.filter((ad) => ad.status === 'pending_review').length;
  const soldCount = items.filter((ad) => ad.status === 'sold').length;
  const rejectedCount = items.filter((ad) => ad.status === 'rejected').length;
  const totalViews = items.reduce((sum, ad) => sum + (ad.views_count || 0), 0);
  const totalLikes = items.reduce((sum, ad) => sum + (ad.likes_count || 0), 0);
  return [
    { label: 'Total Iklan Marketplace', value: `${total} Iklan`, tone: 'neutral' },
    { label: 'Iklan Aktif Tayang', value: `${activeCount} Iklan`, badge: 'Live', tone: 'success' },
    {
      label: 'Menunggu Review',
      value: `${pendingCount} Iklan`,
      badge: 'Moderasi',
      tone: pendingCount > 0 ? 'warning' : 'neutral'
    },
    { label: 'Iklan Terjual', value: `${soldCount} Iklan`, badge: 'Sold', tone: 'info' },
    {
      label: 'Iklan Ditolak',
      value: `${rejectedCount} Iklan`,
      badge: 'Rejected',
      tone: rejectedCount > 0 ? 'danger' : 'neutral'
    },
    {
      label: 'Interaksi Iklan',
      value: totalViews.toLocaleString('id-ID'),
      icon: 'ri-eye-line',
      badge: totalLikes.toLocaleString('id-ID'),
      badgeIcon: 'ri-heart-3-line',
      tone: 'teal'
    }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div v-if="selectedListing" class="inline-listing-panel">
        <div class="inline-topbar">
          <AppButton variant="secondary" icon="ri-arrow-left-line" @click="selectedListing = null">
            Kembali ke Daftar Iklan
          </AppButton>
          <div class="row-actions">
            <a
              :href="`http://127.0.0.1:5500/apps/storefront/iklan-detail.html?id=${encodeURIComponent(selectedListing.id)}&preview=1`"
              target="_blank"
              rel="noreferrer"
              class="storefront-link-btn"
            >
              <i class="ri-external-link-line" aria-hidden="true"></i>
              <span>Lihat di Storefront</span>
            </a>
            <AppButton
              v-if="canWrite && selectedListing.status !== 'active'"
              variant="primary"
              icon="ri-check-line"
              :is-loading="statusMutation.isPending.value"
              @click="statusMutation.mutate({ id: selectedListing.id, status: 'active' })"
            >
              Setujui (Tayang)
            </AppButton>
            <AppButton
              v-if="canWrite && selectedListing.status !== 'rejected'"
              variant="danger"
              icon="ri-close-circle-line"
              :is-loading="statusMutation.isPending.value"
              @click="openRejectModal(selectedListing)"
            >
              Tolak Iklan
            </AppButton>
          </div>
        </div>

        <div class="listing-detail-split">
          <div class="listing-detail-main">
            <div class="listing-hero-card">
              <AppThumb
                :src="selectedListing.image_url"
                :alt="selectedListing.title"
                size="md"
                fallback-icon="ri-price-tag-3-line"
              />
              <div class="listing-hero-info">
                <div class="listing-hero-top">
                  <h2 class="listing-hero-title">{{ selectedListing.title }}</h2>
                  <div class="row-actions">
                    <StatusBadge
                      v-if="selectedListing.user_dismissed_at"
                      tone="neutral"
                      label="Removed"
                    />
                    <StatusBadge
                      :tone="selectedListing.status === 'active' ? 'success' : selectedListing.status === 'rejected' ? 'danger' : selectedListing.status === 'sold' ? 'info' : 'warning'"
                      :label="formatListingStatus(selectedListing.status)"
                    />
                  </div>
                </div>
                <div class="listing-hero-meta">
                  <strong class="listing-price">{{ formatRupiah(selectedListing.price) }}</strong>
                  <span v-if="selectedListing.is_negotiable" class="nego-pill">Bisa Nego</span>
                </div>
              </div>
            </div>

            <div v-if="selectedListing.status === 'rejected'" class="info-box info-box--rejected">
              <div class="reject-card-head">
                <span class="box-label reject-card-label">
                  <i class="ri-error-warning-line" aria-hidden="true"></i>
                  Alasan Penolakan
                </span>
                <AppButton
                  v-if="canWrite && !isEditingRejectReason"
                  variant="secondary"
                  icon="ri-pencil-line"
                  @click="startEditRejectReason"
                >
                  {{ selectedListing.rejection_reason ? 'Ubah Alasan' : 'Tambah Alasan' }}
                </AppButton>
              </div>

              <div v-if="isEditingRejectReason" class="reject-inline-editor">
                <div class="reject-preset-chips">
                  <button
                    v-for="preset in REJECT_REASONS.slice(0, 5)"
                    :key="preset"
                    type="button"
                    class="reject-chip"
                    :class="{ 'is-active': inlineRejectDraft === preset }"
                    @click="inlineRejectDraft = preset"
                  >
                    {{ preset }}
                  </button>
                </div>
                <textarea
                  v-model="inlineRejectDraft"
                  rows="3"
                  class="reject-inline-textarea"
                  placeholder="Tulis alasan penolakan iklan untuk ditampilkan ke penjual..."
                ></textarea>
                <div class="reject-inline-actions">
                  <AppButton variant="secondary" @click="isEditingRejectReason = false">Batal</AppButton>
                  <AppButton
                    variant="danger"
                    icon="ri-save-line"
                    :disabled="!inlineRejectDraft.trim()"
                    :is-loading="statusMutation.isPending.value"
                    @click="saveInlineRejectReason"
                  >
                    Simpan Alasan
                  </AppButton>
                </div>
              </div>
              <p v-else class="reject-card-text">
                {{ selectedListing.rejection_reason || 'Belum ada alasan penolakan tertulis. Klik "Tambah Alasan" untuk menambahkan keterangan.' }}
              </p>
            </div>

            <div class="info-box">
              <span class="box-label">Detail Informasi Iklan</span>
              <div class="specs-grid">
                <div class="spec-item">
                  <span>Kategori</span>
                  <strong>{{ selectedListing.category }}</strong>
                </div>
                <div
                  v-if="!selectedListing.specs.some((s) => s.label === 'Jenis' || s.label === 'Ras')"
                  class="spec-item"
                >
                  <span>Subkategori</span>
                  <strong>{{ selectedListing.sub_category.replace(/^-+/, '').replace(/-/g, ' ') }}</strong>
                </div>
                <div v-for="sp in selectedListing.specs" :key="sp.label" class="spec-item">
                  <span>{{ sp.label }}</span>
                  <strong>{{ sp.value }}</strong>
                </div>
                <div class="spec-item">
                  <span>{{ selectedListing.category === 'tanaman' ? 'Harga' : 'Negosiasi' }}</span>
                  <strong>{{ selectedListing.is_negotiable ? (selectedListing.category === 'tanaman' ? 'Nego' : 'Bisa Nego') : 'Harga Pas' }}</strong>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Deskripsi Iklan</span>
              <p class="listing-desc">{{ selectedListing.description }}</p>
            </div>

            <div class="listing-info-grid">
              <div class="info-box">
                <span class="box-label">Galeri Foto ({{ selectedGallery.length }})</span>
                <div class="media-gallery-grid">
                  <button
                    v-for="(imgUrl, idx) in selectedGallery"
                    :key="idx"
                    type="button"
                    class="media-thumb-card"
                    title="Lihat foto penuh"
                    @click="mediaPreview = { type: 'image', src: imgUrl }"
                  >
                    <img :src="imgUrl" :alt="`${selectedListing.title} ${idx + 1}`" />
                  </button>
                </div>
              </div>

              <div class="info-box">
                <span class="box-label">Galeri Video</span>
                <div v-if="selectedVideoUrl" class="media-gallery-grid">
                  <button
                    type="button"
                    class="media-thumb-card media-video-thumb"
                    title="Putar video penuh"
                    @click="mediaPreview = { type: 'video', src: selectedVideoUrl }"
                  >
                    <video :src="selectedVideoUrl" muted preload="metadata" playsinline></video>
                    <span class="media-play-badge" aria-hidden="true">
                      <i class="ri-play-circle-fill"></i>
                    </span>
                  </button>
                </div>
                <p v-else class="media-empty">Tidak ada video untuk iklan ini.</p>
              </div>
            </div>
          </div>

          <aside class="listing-detail-side">
            <div class="info-box">
              <span class="box-label">Informasi Penjual</span>
              <div class="seller-head">
                <AppThumb
                  :src="findUserAvatar({ name: selectedListing.seller_name, phone: selectedListing.seller_phone })"
                  :alt="selectedListing.seller_name"
                  size="sm"
                  shape="circle"
                  :fallback-text="selectedListing.seller_name.slice(0, 2).toUpperCase()"
                />
                <div class="seller-meta">
                  <strong class="seller-name">{{ selectedListing.seller_name }}</strong>
                  <div class="seller-loc">
                    <i class="ri-map-pin-line" aria-hidden="true"></i>
                    <span>{{ selectedListing.location }}</span>
                  </div>
                </div>
                <a :href="buildWaUrl(selectedListing.seller_phone)" target="_blank" rel="noreferrer" class="wa-pill-btn">
                  <i class="ri-whatsapp-line" aria-hidden="true"></i>
                  <span>{{ selectedListing.seller_phone }}</span>
                </a>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Statistik &amp; Metadata</span>
              <div class="mini-stats-row">
                <div class="mini-stat">
                  <i class="ri-eye-line" aria-hidden="true"></i>
                  <div>
                    <strong>{{ selectedListing.views_count.toLocaleString('id-ID') }}</strong>
                    <span>Dilihat</span>
                  </div>
                </div>
                <div class="mini-stat">
                  <i class="ri-heart-3-line" aria-hidden="true"></i>
                  <div>
                    <strong>{{ selectedListing.likes_count.toLocaleString('id-ID') }}</strong>
                    <span>Disukai</span>
                  </div>
                </div>
              </div>
              <div class="meta-kv-row">
                <div class="meta-kv">
                  <span>Dibuat</span>
                  <strong>{{ formatDateTime(selectedListing.created_at) }}</strong>
                </div>
                <div class="meta-kv">
                  <span>Diperbarui</span>
                  <strong>{{ formatDateTime(selectedListing.updated_at) }}</strong>
                </div>
              </div>
            </div>

            <div v-if="canWrite" class="info-box">
              <span class="box-label">Aksi Moderasi</span>
              <div class="mod-actions">
                <AppButton
                  v-if="selectedListing.status !== 'active'"
                  variant="primary"
                  icon="ri-check-line"
                  :is-loading="statusMutation.isPending.value"
                  @click="statusMutation.mutate({ id: selectedListing.id, status: 'active' })"
                >
                  Tayangkan
                </AppButton>
                <AppButton
                  v-if="selectedListing.status !== 'sold'"
                  variant="secondary"
                  icon="ri-checkbox-circle-line"
                  :is-loading="statusMutation.isPending.value"
                  @click="statusMutation.mutate({ id: selectedListing.id, status: 'sold' })"
                >
                  Tandai Sold
                </AppButton>
                <AppButton
                  v-if="selectedListing.status !== 'rejected'"
                  variant="danger"
                  icon="ri-close-circle-line"
                  :is-loading="statusMutation.isPending.value"
                  @click="openRejectModal(selectedListing)"
                >
                  Tolak Iklan
                </AppButton>
              </div>
            </div>

            <div class="info-box">
              <div class="seller-ads-head">
                <span class="box-label">Iklan Lainnya ({{ otherSellerListings.length }})</span>
                <AppButton
                  variant="secondary"
                  icon="ri-list-check"
                  class="seller-all-btn"
                  @click="showAllSellerListings(selectedListing.seller_name)"
                >
                  Lihat Semua Iklan Seller
                </AppButton>
              </div>
              <div v-if="otherSellerListings.length" class="seller-ads-slider">
                <button
                  v-for="ad in otherSellerListings"
                  :key="ad.id"
                  type="button"
                  class="seller-ad-slide"
                  :class="{ 'is-inactive': Boolean(ad.user_dismissed_at) || ad.status === 'rejected' || ad.status === 'sold' }"
                  @click="selectedListing = ad"
                >
                  <div class="seller-ad-slide__media">
                    <img :src="resolveMediaUrl(ad.image_url)" :alt="ad.title" class="seller-ad-slide__img" />
                    <span v-if="ad.user_dismissed_at" class="seller-ad-slide__badge is-removed">Removed</span>
                    <span v-else-if="ad.status === 'rejected'" class="seller-ad-slide__badge is-rejected">Ditolak</span>
                    <span v-else-if="ad.status === 'pending_review'" class="seller-ad-slide__badge is-pending">Pending</span>
                    <span v-else-if="ad.status === 'sold'" class="seller-ad-slide__badge is-sold">Sold</span>
                  </div>
                  <strong class="seller-ad-slide__title">{{ ad.title }}</strong>
                  <span class="seller-ad-slide__price">{{ formatRupiah(ad.price) }}</span>
                </button>
              </div>
              <p v-else class="media-empty">Belum ada iklan lainnya.</p>
            </div>
          </aside>
        </div>
      </div>

      <template v-else>
      <div class="cms-toolbar">
        <div class="cms-search-box search-grow">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari judul iklan atau penjual..."
            @input="page = 1"
          />
        </div>
        <div class="filter-sel">
          <AppSelect
            v-model="statusFilter"
            placeholder="Semua Status"
            :options="LISTING_STATUSES"
            @change="page = 1"
          />
        </div>
      </div>

      <div v-if="listingsQuery.isLoading.value" class="cms-state-box">Memuat iklan...</div>
      <div v-else-if="listingsQuery.isError.value" class="cms-state-box">
        Gagal memuat daftar iklan.
      </div>
      <div
        v-else-if="listingsQuery.data.value && listingsQuery.data.value.items.length === 0"
        class="cms-state-box"
      >
        Belum ada iklan yang cocok.
      </div>
      <div v-else-if="listingsQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Iklan</th>
              <th>Kategori</th>
              <th>Penjual</th>
              <th>Harga</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ad in listingsQuery.data.value.items" :key="ad.id">
              <td>
                <div class="row-media">
                  <AppThumb :src="ad.image_url" :alt="ad.title" fallback-icon="ri-price-tag-3-line" />
                  <div>
                    <strong>{{ ad.title }}</strong>
                    <div class="sub-text">{{ ad.location }}</div>
                  </div>
                </div>
              </td>
              <td>
                <strong class="cat-title">{{ ad.category }}</strong>
                <div class="sub-text cat-sub">{{ ad.sub_category.replace(/^-+/, '').replace(/-/g, ' ') }}</div>
              </td>
              <td>
                <strong>{{ ad.seller_name }}</strong>
                <div class="sub-text">{{ ad.seller_phone }}</div>
              </td>
              <td>{{ formatRupiah(ad.price) }}</td>
              <td>
                <div class="row-actions">
                  <StatusBadge
                    :tone="ad.status === 'active' ? 'success' : ad.status === 'rejected' ? 'danger' : 'warning'"
                    :label="formatListingStatus(ad.status)"
                  />
                  <StatusBadge
                    v-if="ad.user_dismissed_at"
                    tone="neutral"
                    label="Removed"
                  />
                </div>
              </td>
              <td>
                <div class="row-actions">
                  <AppButton
                    v-if="canWrite && ad.status === 'pending_review'"
                    variant="primary"
                    icon="ri-check-line"
                    :is-loading="statusMutation.isPending.value"
                    @click="statusMutation.mutate({ id: ad.id, status: 'active' })"
                  >
                    Setujui
                  </AppButton>
                  <AppButton
                    variant="secondary"
                    icon="ri-eye-line"
                    @click="selectedListing = ad"
                  >
                    Detail
                  </AppButton>
                  <AppActionMenu
                    :items="getListingActionItems(ad)"
                    :label="`Aksi untuk ${ad.title}`"
                    @select="handleListingAction(ad, $event)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="listingsQuery.data.value.meta.total_pages"
          :total="listingsQuery.data.value.meta.total"
          unit-label="iklan"
        />
      </div>
      </template>
    </section>

    <AppConfirmModal
      :is-open="Boolean(deleteTarget)"
      title="Hapus Iklan Marketplace?"
      :description="`Iklan '${deleteTarget?.title ?? ''}' akan dihapus dari marketplace.`"
      :is-loading="deleteMutation.isPending.value"
      @cancel="deleteTarget = null"
      @confirm="deleteTarget && deleteMutation.mutate(deleteTarget.id)"
    />

    <Teleport to="body">
      <div
        v-if="rejectTarget"
        class="cms-reject-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rejectListingModalTitle"
        @click.self="rejectTarget = null"
      >
        <div class="cms-reject-modal">
          <div class="cms-reject-head">
            <h3 id="rejectListingModalTitle">Tolak Iklan Marketplace</h3>
            <button type="button" class="cms-reject-close" aria-label="Tutup" @click="rejectTarget = null">
              <i class="ri-close-line" aria-hidden="true"></i>
            </button>
          </div>
          <p class="cms-reject-sub">
            Pilih atau tulis alasan penolakan untuk iklan <strong>{{ rejectTarget.title }}</strong>:
          </p>
          <div class="cms-reject-options">
            <label
              v-for="reason in REJECT_REASONS"
              :key="reason"
              class="cms-reject-option"
              :class="{ 'is-selected': rejectPreset === reason }"
            >
              <input v-model="rejectPreset" type="radio" :value="reason" name="rejectPreset" />
              <span>{{ reason }}</span>
            </label>
          </div>
          <div class="cms-reject-custom">
            <label for="rejectCustomInput">
              {{ rejectPreset === 'Alasan lainnya (tulis manual)' ? 'Tulis Alasan Penolakan (Wajib)' : 'Catatan Tambahan (Opsional)' }}
            </label>
            <textarea
              id="rejectCustomInput"
              v-model="rejectCustom"
              rows="3"
              placeholder="Contoh: Silakan pindahkan ke kategori Perlengkapan atau perjelas deskripsi..."
            ></textarea>
          </div>
          <div class="cms-reject-actions">
            <AppButton variant="secondary" @click="rejectTarget = null">Batal</AppButton>
            <AppButton
              variant="danger"
              icon="ri-close-circle-line"
              :disabled="!resolvedRejectReason"
              :is-loading="statusMutation.isPending.value"
              @click="confirmRejectListing"
            >
              Konfirmasi Tolak
            </AppButton>
          </div>
        </div>
      </div>
    </Teleport>

    <div
      v-if="mediaPreview"
      class="media-lightbox"
      role="dialog"
      aria-modal="true"
      @click.self="mediaPreview = null"
    >
      <button
        type="button"
        class="media-lightbox-close"
        aria-label="Tutup preview"
        @click="mediaPreview = null"
      >
        <i class="ri-close-line" aria-hidden="true"></i>
      </button>
      <img
        v-if="mediaPreview.type === 'image'"
        :src="mediaPreview.src"
        alt="Preview foto iklan"
        class="media-lightbox-content"
      />
      <video
        v-else
        :src="mediaPreview.src"
        controls
        autoplay
        playsinline
        class="media-lightbox-content"
      ></video>
    </div>
  </AppShell>
</template>

<style scoped>
.search-grow {
  flex: 1;
  min-width: 220px;
}

.filter-sel {
  width: 185px;
}

.row-media {
  display: flex;
  align-items: center;
  gap: 15px;
}

.cat-title,
.cat-sub {
  text-transform: capitalize;
}

.sub-text {
  font-size: 12px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  gap: var(--space-2);
}

.inline-listing-panel {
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

.storefront-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 500;
  text-decoration: none;
}

.listing-hero-card {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
}

.listing-hero-info {
  min-width: 0;
}

.listing-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.listing-hero-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.listing-hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.listing-price {
  font-size: 14.5px;
  color: var(--accent-bright);
}

.nego-pill {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 10.5px;
  font-weight: 600;
}

.listing-info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.listing-detail-split {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(290px, 1fr);
  gap: 14px;
  align-items: start;
}

.listing-detail-main,
.listing-detail-side {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.seller-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
}

.seller-meta {
  flex: 1;
  min-width: 0;
}

.wa-pill-btn {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: var(--radius-md);
  background: rgba(46, 184, 114, 0.12);
  border: 1px solid rgba(46, 184, 114, 0.32);
  color: var(--accent-bright);
  font-size: 11.5px;
  font-weight: 600;
  text-decoration: none;
  flex-shrink: 0;
}

.seller-initials {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.seller-name {
  display: block;
  font-size: 13.5px;
  color: var(--text-primary);
}

.seller-loc {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  color: var(--text-secondary);
}


.mini-stats-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 4px 0 6px;
}

.mini-stat {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
}

.mini-stat i {
  font-size: 16px;
  color: var(--accent-bright);
}

.mini-stat strong {
  display: block;
  font-size: 13.5px;
  color: var(--text-primary);
}

.mini-stat span {
  display: block;
  font-size: 10.5px;
  color: var(--text-secondary);
}

.meta-kv-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding-top: 4px;
}

.meta-kv {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 11.5px;
  color: var(--text-secondary);
}

.meta-kv strong {
  color: var(--text-primary);
  font-weight: 500;
}

.mod-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
}

.seller-ads-slider {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 6px 0 4px;
  scroll-snap-type: x mandatory;
}

.seller-ad-slide {
  flex: 0 0 calc((100% - 24px) / 3.25);
  scroll-snap-align: start;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--surface-card);
  text-align: left;
  cursor: pointer;
}

.seller-ad-slide:hover {
  border-color: var(--accent-border);
}

.seller-ad-slide__media {
  position: relative;
  width: 100%;
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.seller-ad-slide.is-inactive .seller-ad-slide__img {
  filter: grayscale(100%);
  opacity: 0.72;
}

.seller-ad-slide__badge {
  position: absolute;
  top: 6px;
  left: 6px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.3;
  z-index: 2;
}

.seller-ad-slide__badge.is-removed {
  background: rgba(17, 24, 39, 0.85);
  border: 1px solid rgba(156, 163, 175, 0.5);
  color: #e5e7eb;
}

.seller-ad-slide__badge.is-rejected {
  background: rgba(220, 38, 38, 0.9);
  border: 1px solid rgba(252, 165, 165, 0.55);
  color: #ffffff;
}

.seller-ad-slide__badge.is-pending {
  background: rgba(245, 158, 11, 0.9);
  color: #111827;
}

.seller-ad-slide__badge.is-sold {
  background: rgba(59, 130, 246, 0.88);
  color: #ffffff;
}

.seller-ad-slide__img {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 6px;
  object-fit: cover;
  background: #1a2127;
}

.seller-ad-slide__title {
  font-size: 11px;
  line-height: 1.3;
  color: var(--text-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.seller-ad-slide__price {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-bright);
}

.seller-ads-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.seller-all-btn {
  flex-shrink: 0;
}

@media (max-width: 1024px) {
  .listing-detail-split {
    grid-template-columns: 1fr;
  }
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

.wa-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent-bright);
  font-size: 12px;
  font-weight: 500;
  text-decoration: none;
}

.listing-desc {
  margin: 0;
  line-height: 1.55;
  color: var(--text-primary);
  white-space: pre-line;
}

.specs-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 6px;
}

.spec-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
}

.spec-item span {
  font-size: 10.5px;
  color: var(--text-secondary);
}

.spec-item strong {
  font-size: 12px;
  color: var(--text-primary);
  text-transform: capitalize;
}

.media-gallery-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 6px;
}

.media-thumb-card {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  aspect-ratio: 1 / 1;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-default);
  background: var(--bg-canvas);
  cursor: pointer;
}

.media-thumb-card img,
.media-thumb-card video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.media-video-thumb {
  background: #000;
}

.media-play-badge {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.32);
  color: #fff;
  font-size: 32px;
}

.media-lightbox {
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

.media-lightbox-close {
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

.media-lightbox-content {
  max-width: min(92vw, 960px);
  max-height: 86vh;
  border-radius: var(--radius-md);
  object-fit: contain;
  background: #000;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
}

.media-empty {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--text-tertiary);
}

.info-box--rejected {
  border-color: rgba(239, 68, 68, 0.4) !important;
  background: rgba(239, 68, 68, 0.08) !important;
}

.reject-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.reject-card-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #f87171 !important;
  margin: 0 !important;
}

.reject-card-text {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: #fecaca;
}

.reject-inline-editor {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.reject-preset-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.reject-chip {
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-secondary);
  font-size: 11.5px;
  cursor: pointer;
}

.reject-chip.is-active {
  border-color: rgba(239, 68, 68, 0.6);
  background: rgba(239, 68, 68, 0.18);
  color: #fecaca;
}

.reject-inline-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(239, 68, 68, 0.35);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  resize: vertical;
  outline: none;
}

.reject-inline-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.listing-reject-note {
  margin-top: 10px;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 12.5px;
  line-height: 1.45;
}

.listing-reject-note i {
  font-size: 16px;
  color: #f87171;
  flex-shrink: 0;
  margin-top: 1px;
}
</style>

<style>
.cms-reject-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(0, 0, 0, 0.68);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.cms-reject-modal {
  width: 100%;
  max-width: 480px;
  background: var(--surface-card, #1a1d23);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.12));
  border-radius: var(--radius-lg, 16px);
  padding: 18px 20px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}

.cms-reject-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.cms-reject-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary, #ffffff);
}

.cms-reject-close {
  border: 0;
  background: transparent;
  color: var(--text-secondary, #9ca3af);
  font-size: 20px;
  cursor: pointer;
}

.cms-reject-sub {
  margin: 0 0 12px;
  font-size: 12.5px;
  color: var(--text-secondary, #9ca3af);
  line-height: 1.45;
}

.cms-reject-options {
  display: grid;
  gap: 8px;
  margin-bottom: 12px;
}

.cms-reject-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: var(--radius-sm, 10px);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
  background: var(--surface-elevated, #22262e);
  font-size: 12.5px;
  color: var(--text-primary, #ffffff);
  cursor: pointer;
}

.cms-reject-option.is-selected {
  border-color: rgba(239, 68, 68, 0.55);
  background: rgba(239, 68, 68, 0.12);
}

.cms-reject-custom label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary, #9ca3af);
}

.cms-reject-custom textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border-radius: var(--radius-sm, 10px);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
  background: var(--surface-elevated, #22262e);
  color: var(--text-primary, #ffffff);
  font-family: inherit;
  font-size: 12.5px;
  resize: vertical;
  outline: none;
}

.cms-reject-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}
</style>
