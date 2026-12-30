<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  BANNER_PLACEMENTS,
  POPUP_FREQUENCIES,
  type BannerPlacement,
  type CreateBannerRequest,
  type PopupFrequency,
  type PromoBanner
} from '@tamansatwa/shared';
import {
  createBannerApi,
  deleteBannerApi,
  fetchCmsBannersApi,
  updateBannerApi
} from '@/shared/api/cms.api';
import { ApiClientError } from '@/shared/api/http-client';
import AppActionMenu, { type ActionMenuItem } from '@/shared/components/AppActionMenu.vue';
import AppButton from '@/shared/components/AppButton.vue';
import AppConfirmModal from '@/shared/components/AppConfirmModal.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppPagination from '@/shared/components/AppPagination.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime } from '@/shared/lib/format';
import { useAuthStore } from '@/shared/stores/auth.store';
import BannerFormModal from './BannerFormModal.vue';
import BannerTrafficMapCard from './BannerTrafficMapCard.vue';
import PopupBannerPreviewModal from './PopupBannerPreviewModal.vue';

const authStore = useAuthStore();
const queryClient = useQueryClient();

const page = ref(1);
const searchQuery = ref('');
const placementFilter = ref<BannerPlacement | ''>('');
const isFormOpen = ref(false);
const editingItem = ref<PromoBanner | null>(null);
const selectedBanner = ref<PromoBanner | null>(null);
const formError = ref('');
const deleteTarget = ref<PromoBanner | null>(null);
const previewBanner = ref<PromoBanner | null>(null);

const canWrite = computed(() => authStore.hasPermission('banners:write'));
const canDelete = computed(() => authStore.hasPermission('banners:delete'));

const bannersQuery = useQuery({
  queryKey: computed(() => [
    'banners',
    'cms',
    { page: page.value, q: searchQuery.value, placement: placementFilter.value }
  ]),
  queryFn: () =>
    fetchCmsBannersApi({
      page: page.value,
      page_size: 20,
      q: searchQuery.value || undefined,
      placement: placementFilter.value || undefined
    })
});

const saveMutation = useMutation({
  mutationFn: async (payload: CreateBannerRequest) => {
    if (payload.placement === 'popup' && payload.is_active) {
      const allRes = await fetchCmsBannersApi({ page: 1, page_size: 100, placement: 'popup' });
      const others = (allRes.items || []).filter(
        (item) => item.id !== editingItem.value?.id && item.is_active
      );
      await Promise.all(others.map((item) => updateBannerApi(item.id, { is_active: false })));
    }
    if (editingItem.value) {
      return updateBannerApi(editingItem.value.id, payload);
    }
    return createBannerApi(payload);
  },
  onSuccess: async (saved) => {
    isFormOpen.value = false;
    if (selectedBanner.value && saved && selectedBanner.value.id === saved.id) {
      selectedBanner.value = saved;
    }
    await queryClient.invalidateQueries({ queryKey: ['banners'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError ? err.message : 'Gagal menyimpan banner.';
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteBannerApi(id),
  onSuccess: async () => {
    if (selectedBanner.value?.id === deleteTarget.value?.id) {
      selectedBanner.value = null;
    }
    deleteTarget.value = null;
    await queryClient.invalidateQueries({ queryKey: ['banners'] });
  }
});

const placementFilterOptions = [
  { value: 'hero_home', label: 'Hero Home' },
  { value: 'mid_home', label: 'Mid Home' },
  { value: 'footer_home', label: 'Banner Footer (Home)' },
  { value: 'toko_promo', label: 'Toko Promo' },
  { value: 'event_slider', label: 'Event Slider' },
  { value: 'popup', label: 'Popup (Transparan Home)' }
];

const setPopupActiveMutation = useMutation({
  mutationFn: async ({ target, active }: { target: PromoBanner; active: boolean }) => {
    if (active) {
      const allRes = await fetchCmsBannersApi({ page: 1, page_size: 100, placement: 'popup' });
      const others = (allRes.items || []).filter((item) => item.id !== target.id && item.is_active);
      await Promise.all(others.map((item) => updateBannerApi(item.id, { is_active: false })));
    }
    return updateBannerApi(target.id, { is_active: active });
  },
  onSuccess: async (saved) => {
    if (selectedBanner.value && saved && selectedBanner.value.id === saved.id) {
      selectedBanner.value = saved;
    }
    await queryClient.invalidateQueries({ queryKey: ['banners'] });
  }
});

function getBannerActionItems(bnr?: PromoBanner): ActionMenuItem[] {
  const items: ActionMenuItem[] = [];
  if (bnr?.placement === 'popup') {
    items.push({ key: 'preview_popup', label: 'Preview Popup', icon: 'ri-eye-line' });
  }
  if (canWrite.value && bnr?.placement === 'popup') {
    if (bnr.is_active) {
      items.push({ key: 'draft_popup', label: 'Jadikan Draft', icon: 'ri-draft-line' });
    } else {
      items.push({ key: 'activate_popup', label: 'Aktifkan di Index', icon: 'ri-checkbox-circle-line' });
    }
  }
  if (canWrite.value) {
    items.push({ key: 'edit', label: 'Edit', icon: 'ri-edit-line' });
  }
  if (canDelete.value) {
    items.push({ key: 'delete', label: 'Hapus', icon: 'ri-delete-bin-line', tone: 'danger' });
  }
  return items;
}

function handleBannerAction(bnr: PromoBanner, key: string): void {
  if (key === 'preview_popup') {
    previewBanner.value = bnr;
  } else if (key === 'activate_popup') {
    setPopupActiveMutation.mutate({ target: bnr, active: true });
  } else if (key === 'draft_popup') {
    setPopupActiveMutation.mutate({ target: bnr, active: false });
  } else if (key === 'edit') {
    openEdit(bnr);
  } else if (key === 'delete') {
    deleteTarget.value = bnr;
  }
}

function formatPopupFreqs(freqs?: PopupFrequency[]): string {
  if (!freqs || !freqs.length) return 'Selalu Tampil';
  return freqs
    .map((f) => POPUP_FREQUENCIES.find((opt) => opt.value === f)?.label ?? f)
    .join(', ');
}

function ctrPercent(item: PromoBanner): number {
  if (!item.impressions_count || item.impressions_count <= 0) return 0;
  return Number(((item.clicks_count / item.impressions_count) * 100).toFixed(1));
}

function resolveBannerTargetUrl(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '#';
  if (/^https?:\/\//i.test(val)) return val;
  return `http://127.0.0.1:5500/apps/storefront/${val.replace(/^\/+/, '')}`;
}

function openCreate(): void {
  editingItem.value = null;
  formError.value = '';
  isFormOpen.value = true;
}

function openEdit(item: PromoBanner): void {
  editingItem.value = item;
  formError.value = '';
  isFormOpen.value = true;
}

const bannersStatsQuery = useQuery({
  queryKey: ['banners', 'cms', 'stats'],
  queryFn: () => fetchCmsBannersApi({ page: 1, page_size: 100 })
});

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = bannersStatsQuery.data.value?.items ?? bannersQuery.data.value?.items ?? [];
  const total = bannersStatsQuery.data.value?.meta.total ?? bannersQuery.data.value?.meta.total ?? 0;
  const activeCount = items.filter((b) => b.is_active).length;
  const totalImpressions = items.reduce((sum, b) => sum + (b.impressions_count || 0), 0);
  const totalClicks = items.reduce((sum, b) => sum + (b.clicks_count || 0), 0);
  const overallCtr =
    totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : '0.0';
  const topBanner = items
    .filter((b) => b.impressions_count > 0)
    .sort((a, b) => ctrPercent(b) - ctrPercent(a))[0] ?? null;

  return [
    {
      label: 'Total Banner Promo',
      value: `${total} Banner`,
      badge: `${activeCount} Tayang`,
      tone: 'success'
    },
    {
      label: 'Total Impresi (Tayang)',
      value: `${totalImpressions.toLocaleString('id-ID')} Views`,
      badge: 'Impresi',
      tone: 'info'
    },
    {
      label: 'Total Klik Banner',
      value: `${totalClicks.toLocaleString('id-ID')} Klik`,
      badge: `CTR ${overallCtr}%`,
      tone: 'purple'
    },
    {
      label: 'Top Performa Banner',
      value: topBanner ? `${ctrPercent(topBanner)}% CTR` : '0.0% CTR',
      badge: topBanner ? topBanner.placement : 'Belum Ada Data',
      tone: 'warning'
    }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div v-if="selectedBanner" class="inline-banner-panel">
        <div class="inline-topbar">
          <AppButton variant="secondary" icon="ri-arrow-left-line" @click="selectedBanner = null">
            Kembali ke Daftar Banner
          </AppButton>
          <div class="row-actions">
            <AppButton
              v-if="selectedBanner.placement === 'popup'"
              variant="secondary"
              icon="ri-eye-line"
              @click="previewBanner = selectedBanner"
            >
              Preview Popup
            </AppButton>
            <AppButton
              v-if="canWrite"
              variant="secondary"
              icon="ri-edit-line"
              @click="openEdit(selectedBanner)"
            >
              Edit
            </AppButton>
            <AppButton
              v-if="canDelete"
              variant="danger"
              icon="ri-delete-bin-line"
              @click="deleteTarget = selectedBanner"
            >
              Hapus
            </AppButton>
          </div>
        </div>

        <div class="banner-detail-split">
          <div class="banner-detail-main">
            <div class="banner-hero-card">
              <AppThumb
                :src="selectedBanner.image_url"
                :alt="selectedBanner.title"
                size="wide"
                fallback-icon="ri-image-2-line"
              />
              <div class="banner-hero-info">
                <div class="banner-hero-top">
                  <h2 class="banner-hero-title">{{ selectedBanner.title }}</h2>
                  <StatusBadge
                    :tone="selectedBanner.is_active ? 'success' : 'neutral'"
                    :label="selectedBanner.is_active ? 'Aktif' : 'Draft'"
                  />
                </div>
                <div class="banner-hero-meta">
                  <span class="sub-text">{{ selectedBanner.placement }} · Urutan #{{ selectedBanner.sort_order }}</span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Informasi Detail Banner</span>
              <div class="banner-specs-grid">
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-briefcase-4-line" aria-hidden="true"></i> Client / Brand</span>
                  <strong>{{ selectedBanner.client_name || 'Internal / Tidak diisi' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-contacts-line" aria-hidden="true"></i> Contact Person</span>
                  <strong>{{ selectedBanner.contact_person || '-' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-layout-masonry-line" aria-hidden="true"></i> Penempatan</span>
                  <strong>{{ selectedBanner.placement }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-sort-asc" aria-hidden="true"></i> Urutan Tampil</span>
                  <strong>#{{ selectedBanner.sort_order }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-cursor-line" aria-hidden="true"></i> Label CTA</span>
                  <strong>{{ selectedBanner.cta_label }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-link" aria-hidden="true"></i> Tujuan CTA</span>
                  <a
                    v-if="selectedBanner.cta_url"
                    :href="resolveBannerTargetUrl(selectedBanner.cta_url)"
                    target="_blank"
                    rel="noreferrer"
                    class="cta-link"
                  >
                    {{ selectedBanner.cta_url }}
                  </a>
                  <strong v-else>-</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-bar-chart-2-line" aria-hidden="true"></i> Impresi &amp; Klik</span>
                  <strong>{{ selectedBanner.impressions_count.toLocaleString('id-ID') }} Views · {{ selectedBanner.clicks_count.toLocaleString('id-ID') }} Klik (CTR {{ ctrPercent(selectedBanner) }}%)</strong>
                </div>
                <div v-if="selectedBanner.placement === 'popup'" class="spec-item">
                  <span class="spec-label"><i class="ri-repeat-line" aria-hidden="true"></i> Flow Tayang</span>
                  <strong>{{ formatPopupFreqs(selectedBanner.popup_frequencies) }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-timer-line" aria-hidden="true"></i> Durasi Tayang</span>
                  <strong>{{ selectedBanner.duration_days }} Hari</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-calendar-event-line" aria-hidden="true"></i> Jadwal Tayang</span>
                  <strong>
                    {{
                      selectedBanner.start_date || selectedBanner.end_date
                        ? `${selectedBanner.start_date || '...'} – ${selectedBanner.end_date || '...'}`
                        : '-'
                    }}
                  </strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-history-line" aria-hidden="true"></i> Diperbarui</span>
                  <strong>{{ formatDateTime(selectedBanner.updated_at) }}</strong>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Deskripsi / Subjudul Promo</span>
              <p class="banner-desc">{{ selectedBanner.subtitle || '-' }}</p>
            </div>
          </div>

          <aside class="banner-detail-aside">
            <div class="info-box">
              <span class="box-label">Preview Banner</span>
              <div class="banner-preview-wrap">
                <img
                  v-if="selectedBanner.image_url"
                  :src="selectedBanner.image_url"
                  :alt="selectedBanner.title"
                  class="banner-preview-img"
                />
                <div v-else class="banner-preview-empty">
                  <i class="ri-image-line" aria-hidden="true"></i>
                  <span>Tidak ada gambar</span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Performa Impresi &amp; Klik</span>
              <div class="quota-cell">
                <span>{{ selectedBanner.impressions_count.toLocaleString('id-ID') }} Views · {{ selectedBanner.clicks_count.toLocaleString('id-ID') }} Klik (CTR {{ ctrPercent(selectedBanner) }}%)</span>
                <div class="quota-bar">
                  <span class="quota-fill" :style="{ width: `${Math.min(100, ctrPercent(selectedBanner))}%` }"></span>
                </div>
              </div>
            </div>

            <BannerTrafficMapCard
              :banner-id="selectedBanner.id"
              :impressions="selectedBanner.impressions_count"
              :clicks="selectedBanner.clicks_count"
            />
          </aside>
        </div>
      </div>

      <template v-else>
      <div class="toolbar-row">
        <div class="cms-search-box search-grow">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari judul atau subjudul banner..."
            @input="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="placementFilter"
            placeholder="Semua Penempatan"
            :options="placementFilterOptions"
            @change="page = 1"
          />
        </div>

        <AppButton v-if="canWrite" icon="ri-add-line" @click="openCreate">
          New Banner
        </AppButton>
      </div>

      <div v-if="bannersQuery.isLoading.value" class="cms-state-box">Memuat banner promo...</div>
      <div v-else-if="bannersQuery.isError.value" class="cms-state-box">
        Gagal memuat daftar banner.
      </div>
      <div v-else-if="bannersQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Banner &amp; Penempatan</th>
              <th>Judul &amp; Deskripsi Promo</th>
              <th>CTA &amp; Tujuan</th>
              <th>Durasi</th>
              <th>Impresi &amp; Klik</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="bnr in bannersQuery.data.value.items" :key="bnr.id">
              <td>
                <div class="row-media">
                  <AppThumb :src="bnr.image_url" :alt="bnr.title" size="wide" fallback-icon="ri-image-2-line" />
                  <div class="placement-cell">
                    <strong>#{{ bnr.sort_order }} &bull; {{ bnr.placement }}</strong>
                    <div v-if="bnr.placement === 'popup'" class="sub-text">{{ formatPopupFreqs(bnr.popup_frequencies) }}</div>
                  </div>
                </div>
              </td>
              <td>
                <div class="title-cell">
                  <strong>{{ bnr.title }}</strong>
                  <div class="sub-text banner-sub-clamp">{{ bnr.subtitle }}</div>
                </div>
              </td>
              <td>
                <div class="cta-cell">
                  <strong>{{ bnr.cta_label }}</strong>
                  <a
                    v-if="bnr.cta_url"
                    :href="resolveBannerTargetUrl(bnr.cta_url)"
                    target="_blank"
                    rel="noreferrer"
                    class="cta-link"
                    :title="bnr.cta_url"
                  >
                    {{ bnr.cta_url }}
                  </a>
                </div>
              </td>
              <td class="nowrap-cell">
                <strong>{{ bnr.duration_days }} Hari</strong>
              </td>
              <td>
                <div class="quota-cell">
                  <span>{{ bnr.impressions_count.toLocaleString('id-ID') }} Views &bull; {{ bnr.clicks_count.toLocaleString('id-ID') }} Klik</span>
                  <div class="sub-text">CTR {{ ctrPercent(bnr) }}%</div>
                  <div class="quota-bar">
                    <span class="quota-fill" :style="{ width: `${Math.min(100, ctrPercent(bnr))}%` }"></span>
                  </div>
                </div>
              </td>
              <td>
                <StatusBadge
                  :tone="bnr.is_active ? 'success' : 'neutral'"
                  :label="bnr.is_active ? 'Aktif' : 'Draft'"
                />
              </td>
              <td>
                <div class="row-actions">
                  <AppButton
                    variant="secondary"
                    icon="ri-eye-line"
                    @click="selectedBanner = bnr"
                  >
                    Detail
                  </AppButton>
                  <AppActionMenu
                    :items="getBannerActionItems(bnr)"
                    :label="`Aksi untuk ${bnr.title}`"
                    @select="handleBannerAction(bnr, $event)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="bannersQuery.data.value.meta.total_pages"
          :total="bannersQuery.data.value.meta.total"
          unit-label="banner"
        />
      </div>
      </template>
    </section>

    <BannerFormModal
      :is-open="isFormOpen"
      :editing-item="editingItem"
      :is-loading="saveMutation.isPending.value"
      :error-message="formError"
      @close="isFormOpen = false"
      @submit="(p) => saveMutation.mutate(p)"
      @validation-error="(msg) => (formError = msg)"
    />

    <AppConfirmModal
      :is-open="Boolean(deleteTarget)"
      title="Hapus Banner Promo?"
      :description="`Banner '${deleteTarget?.title ?? ''}' akan dihapus dari Storefront.`"
      :is-loading="deleteMutation.isPending.value"
      @cancel="deleteTarget = null"
      @confirm="deleteTarget && deleteMutation.mutate(deleteTarget.id)"
    />

    <PopupBannerPreviewModal
      :is-open="Boolean(previewBanner)"
      :title="previewBanner?.title"
      :subtitle="previewBanner?.subtitle"
      :image-url="previewBanner?.image_url"
      :cta-label="previewBanner?.cta_label"
      :cta-url="previewBanner?.cta_url"
      @close="previewBanner = null"
    />
  </AppShell>
</template>

<style scoped>
.toolbar-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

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

.cta-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 10.5px;
  font-weight: 600;
}

.sub-text {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  gap: 6px;
}

.quota-cell {
  min-width: 140px;
  font-size: 11.5px;
}

.quota-bar {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  overflow: hidden;
  margin-top: 4px;
}

.quota-fill {
  display: block;
  height: 100%;
  background: var(--accent);
  border-radius: var(--radius-pill);
}

.inline-banner-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.inline-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.banner-detail-split {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(260px, 0.9fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 960px) {
  .banner-detail-split {
    grid-template-columns: 1fr;
  }
}

.banner-detail-main,
.banner-detail-aside {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.banner-hero-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
}

.banner-hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.banner-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.banner-hero-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.banner-hero-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.info-box {
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.box-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.banner-specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 600px) {
  .banner-specs-grid {
    grid-template-columns: 1fr;
  }
}

.spec-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
}

.spec-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary);
}

.spec-label i {
  font-size: 12.5px;
  color: var(--accent-bright);
}

.spec-item strong {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
  word-break: break-word;
}

.cta-link {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-bright);
  text-decoration: none;
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.placement-cell {
  white-space: nowrap;
}

.title-cell {
  max-width: 240px;
}

.banner-sub-clamp {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cta-cell {
  max-width: 170px;
}

.nowrap-cell {
  white-space: nowrap;
}

.cta-link:hover {
  text-decoration: underline;
}

.banner-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-primary);
  white-space: pre-line;
}

.banner-preview-wrap {
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: var(--surface-elevated);
}

.banner-preview-img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  display: block;
}

.banner-preview-empty {
  height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--text-muted);
  font-size: 12px;
}
</style>
