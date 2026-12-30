<script setup lang="ts">
import { computed, ref } from 'vue';
import { sanitizeRichHtml } from '@/shared/utils/sanitize-html';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  NOTIFICATION_TYPES,
  type BroadcastNotification,
  type CreateNotificationRequest,
  type NotificationType
} from '@tamansatwa/shared';
import {
  createNotificationApi,
  deleteNotificationApi,
  fetchCmsNotificationsApi,
  updateNotificationApi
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
import BannerTrafficMapCard from '@/features/banners/BannerTrafficMapCard.vue';
import NotificationFormModal from './NotificationFormModal.vue';

const authStore = useAuthStore();
const queryClient = useQueryClient();

const page = ref(1);
const searchQuery = ref('');
const typeFilter = ref<NotificationType | ''>('');
const isFormOpen = ref(false);
const editingItem = ref<BroadcastNotification | null>(null);
const selectedNotification = ref<BroadcastNotification | null>(null);
const formError = ref('');
const deleteTarget = ref<BroadcastNotification | null>(null);

const canWrite = computed(() => authStore.hasPermission('notifications:write'));
const canDelete = computed(() => authStore.hasPermission('notifications:delete'));

const notificationsQuery = useQuery({
  queryKey: computed(() => [
    'notifications',
    'cms',
    { page: page.value, q: searchQuery.value, notif_type: typeFilter.value }
  ]),
  queryFn: () =>
    fetchCmsNotificationsApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined,
      notif_type: typeFilter.value || undefined
    })
});

const saveMutation = useMutation({
  mutationFn: (payload: CreateNotificationRequest) => {
    if (editingItem.value) {
      return updateNotificationApi(editingItem.value.id, payload);
    }
    return createNotificationApi(payload);
  },
  onSuccess: async (saved) => {
    isFormOpen.value = false;
    if (selectedNotification.value && selectedNotification.value.id === saved.id) {
      selectedNotification.value = saved;
    }
    await queryClient.invalidateQueries({ queryKey: ['notifications'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError ? err.message : 'Gagal menyimpan notifikasi.';
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteNotificationApi(id),
  onSuccess: async (_, id) => {
    deleteTarget.value = null;
    if (selectedNotification.value?.id === id) {
      selectedNotification.value = null;
    }
    await queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }
});

function openCreate(): void {
  editingItem.value = null;
  formError.value = '';
  isFormOpen.value = true;
}

function openEdit(item: BroadcastNotification): void {
  editingItem.value = item;
  formError.value = '';
  isFormOpen.value = true;
}

function getRowActions(_ntf: BroadcastNotification): ActionMenuItem[] {
  const items: ActionMenuItem[] = [];
  if (canWrite.value) {
    items.push({ key: 'edit', label: 'Edit', icon: 'ri-edit-line' });
  }
  if (canDelete.value) {
    items.push({ key: 'delete', label: 'Hapus', icon: 'ri-delete-bin-line', tone: 'danger' });
  }
  return items;
}

function handleRowAction(ntf: BroadcastNotification, key: string): void {
  if (key === 'edit') {
    openEdit(ntf);
  } else if (key === 'delete') {
    deleteTarget.value = ntf;
  }
}

function resolveTargetUrl(raw: string): string {
  const val = raw.trim();
  if (!val) return '#';
  if (val.startsWith('http://') || val.startsWith('https://')) return val;
  return `http://127.0.0.1:5500/apps/storefront/${val.replace(/^\/+/, '')}`;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url.trim());
}

function ctrPercent(item: BroadcastNotification): number {
  if (!item.impressions_count) return 0;
  return Number(((item.clicks_count / item.impressions_count) * 100).toFixed(1));
}

const notificationsStatsQuery = useQuery({
  queryKey: ['notifications', 'cms', 'stats'],
  queryFn: () => fetchCmsNotificationsApi({ page: 1, page_size: 100 })
});

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = notificationsStatsQuery.data.value?.items ?? notificationsQuery.data.value?.items ?? [];
  const total = notificationsStatsQuery.data.value?.meta.total ?? notificationsQuery.data.value?.meta.total ?? 0;
  const publishedCount = items.filter((n) => n.is_published).length;
  const totalImpressions = items.reduce((sum, n) => sum + (n.impressions_count || 0), 0);
  const totalClicks = items.reduce((sum, n) => sum + (n.clicks_count || 0), 0);
  const overallCtr =
    totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : '0.0';
  const topNotif =
    items
      .filter((n) => n.impressions_count > 0)
      .sort((a, b) => ctrPercent(b) - ctrPercent(a))[0] ?? null;

  return [
    {
      label: 'Total Broadcast Notifikasi',
      value: `${total} Pesan`,
      badge: `${publishedCount} Terbit`,
      tone: 'success'
    },
    {
      label: 'Total Impresi (Tayang)',
      value: `${totalImpressions.toLocaleString('id-ID')} Views`,
      badge: 'Impresi',
      tone: 'info'
    },
    {
      label: 'Total Klik Notifikasi',
      value: `${totalClicks.toLocaleString('id-ID')} Klik`,
      badge: `CTR ${overallCtr}%`,
      tone: 'purple'
    },
    {
      label: 'Top Performa Notifikasi',
      value: topNotif ? `${ctrPercent(topNotif)}% CTR` : '0.0% CTR',
      badge: topNotif ? topNotif.notif_type : 'Belum Ada Data',
      tone: 'warning'
    }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div v-if="selectedNotification" class="inline-banner-panel">
        <div class="inline-topbar">
          <AppButton variant="secondary" icon="ri-arrow-left-line" @click="selectedNotification = null">
            Kembali ke Daftar Notifikasi
          </AppButton>
          <div class="row-actions">
            <AppButton
              v-if="canWrite"
              variant="secondary"
              icon="ri-edit-line"
              @click="openEdit(selectedNotification)"
            >
              Edit
            </AppButton>
            <AppButton
              v-if="canDelete"
              variant="danger"
              icon="ri-delete-bin-line"
              @click="deleteTarget = selectedNotification"
            >
              Hapus
            </AppButton>
          </div>
        </div>

        <div class="banner-detail-split">
          <div class="banner-detail-main">
            <div class="banner-hero-card">
              <AppThumb
                :src="selectedNotification.image_url"
                :alt="selectedNotification.title"
                size="wide"
                fallback-icon="ri-notification-3-line"
              />
              <div class="banner-hero-info">
                <div class="banner-hero-top">
                  <h2 class="banner-hero-title">{{ selectedNotification.title }}</h2>
                  <StatusBadge
                    :tone="selectedNotification.is_published ? 'success' : 'neutral'"
                    :label="selectedNotification.is_published ? 'Terbit' : 'Draft'"
                  />
                </div>
                <div class="banner-hero-meta">
                  <span class="sub-text type-cap">
                    {{ selectedNotification.notif_type }} &middot; Target: {{ selectedNotification.target_audience }}
                  </span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Informasi Detail Notifikasi</span>
              <div class="banner-specs-grid">
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-briefcase-4-line" aria-hidden="true"></i> Client / Brand</span>
                  <strong>{{ selectedNotification.client_name || 'Internal / Tidak diisi' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-contacts-line" aria-hidden="true"></i> Contact Person</span>
                  <strong>{{ selectedNotification.contact_person || '-' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-price-tag-3-line" aria-hidden="true"></i> Jenis Notifikasi</span>
                  <strong class="type-cap">{{ selectedNotification.notif_type }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-group-line" aria-hidden="true"></i> Target Audiens</span>
                  <strong class="type-cap">{{ selectedNotification.target_audience }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-cursor-line" aria-hidden="true"></i> Label Tombol Link</span>
                  <strong>{{ selectedNotification.cta_label || 'Lihat Selengkapnya' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-link" aria-hidden="true"></i> Halaman Tujuan</span>
                  <a
                    class="cta-link"
                    :href="resolveTargetUrl(selectedNotification.action_url)"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {{ selectedNotification.action_url }}
                  </a>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-bar-chart-2-line" aria-hidden="true"></i> Impresi &amp; Klik</span>
                  <strong>
                    {{ (selectedNotification.impressions_count || 0).toLocaleString('id-ID') }} Views &middot;
                    {{ (selectedNotification.clicks_count || 0).toLocaleString('id-ID') }} Klik
                    (CTR {{ ctrPercent(selectedNotification) }}%)
                  </strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-calendar-event-line" aria-hidden="true"></i> Jadwal Tayang</span>
                  <strong>
                    {{
                      selectedNotification.start_date || selectedNotification.end_date
                        ? `${selectedNotification.start_date || '...'} – ${selectedNotification.end_date || '...'}`
                        : '-'
                    }}
                  </strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-history-line" aria-hidden="true"></i> Diperbarui</span>
                  <strong>{{ formatDateTime(selectedNotification.updated_at) }}</strong>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Isi Pesan Notifikasi</span>
              <div class="ntf-rich-body" v-html="sanitizeRichHtml(selectedNotification.message)"></div>
            </div>
          </div>

          <aside class="banner-detail-aside">
            <div class="info-box">
              <span class="box-label">Preview Tampilan Notifikasi</span>
              <div class="ntf-preview-card">
                <div class="banner-preview-wrap">
                  <video
                    v-if="selectedNotification.image_url && isVideoUrl(selectedNotification.image_url)"
                    :src="selectedNotification.image_url"
                    controls
                    playsinline
                    class="banner-preview-img"
                  />
                  <img
                    v-else-if="selectedNotification.image_url"
                    :src="selectedNotification.image_url"
                    :alt="selectedNotification.title"
                    class="banner-preview-img"
                  />
                  <div v-else class="banner-preview-empty">
                    <i class="ri-image-line" aria-hidden="true"></i>
                    <span>Tidak ada gambar</span>
                  </div>
                </div>

                <div class="ntf-preview-body">
                  <h4 class="ntf-preview-title">{{ selectedNotification.title }}</h4>
                  <div class="ntf-preview-msg" v-html="sanitizeRichHtml(selectedNotification.message)"></div>
                  <a
                    :href="resolveTargetUrl(selectedNotification.action_url)"
                    target="_blank"
                    rel="noreferrer"
                    class="ntf-preview-cta"
                  >
                    <span>{{ selectedNotification.cta_label || 'Lihat Selengkapnya' }}</span>
                    <i class="ri-arrow-right-line" aria-hidden="true"></i>
                  </a>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Performa Impresi &amp; Klik</span>
              <div class="quota-cell">
                <span>
                  {{ (selectedNotification.impressions_count || 0).toLocaleString('id-ID') }} Views &middot;
                  {{ (selectedNotification.clicks_count || 0).toLocaleString('id-ID') }} Klik
                  (CTR {{ ctrPercent(selectedNotification) }}%)
                </span>
                <div class="quota-bar">
                  <span class="quota-fill" :style="{ width: `${Math.min(100, ctrPercent(selectedNotification))}%` }"></span>
                </div>
              </div>
            </div>

            <BannerTrafficMapCard
              :banner-id="selectedNotification.id"
              :impressions="selectedNotification.impressions_count"
              :clicks="selectedNotification.clicks_count"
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
            placeholder="Cari judul atau isi broadcast..."
            @input="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="typeFilter"
            placeholder="Semua Tipe"
            :options="NOTIFICATION_TYPES"
            @change="page = 1"
          />
        </div>

        <AppButton v-if="canWrite" icon="ri-send-plane-line" @click="openCreate">
          Kirim Broadcast
        </AppButton>
      </div>

      <div v-if="notificationsQuery.isLoading.value" class="cms-state-box">Memuat notifikasi...</div>
      <div v-else-if="notificationsQuery.isError.value" class="cms-state-box">
        Gagal memuat daftar notifikasi.
      </div>
      <div v-else-if="notificationsQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Judul &amp; Isi Pesan</th>
              <th>Tipe &amp; Audiens</th>
              <th>Tujuan</th>
              <th>Impresi &amp; Klik</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ntf in notificationsQuery.data.value.items" :key="ntf.id">
              <td>
                <div class="title-cell">
                  <AppThumb
                    :src="ntf.image_url"
                    :alt="ntf.title"
                    size="sm"
                    fallback-icon="ri-notification-3-line"
                  />
                  <div class="title-copy">
                    <strong>{{ ntf.title }}</strong>
                    <div class="sub-text line-clamp">{{ stripHtml(ntf.message) }}</div>
                  </div>
                </div>
              </td>
              <td>
                <span class="type-tag">{{ ntf.notif_type }}</span>
                <div class="sub-text">Target: {{ ntf.target_audience }}</div>
              </td>
              <td>
                <div>
                  <a
                    class="target-link"
                    :href="resolveTargetUrl(ntf.action_url)"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ ntf.action_url }}
                  </a>
                </div>
                <div v-if="ntf.cta_label" class="sub-text">Tombol: {{ ntf.cta_label }}</div>
                <div class="sub-text">{{ formatDateTime(ntf.created_at) }}</div>
              </td>
              <td>
                <span>
                  {{ (ntf.impressions_count || 0).toLocaleString('id-ID') }} Views &bull;
                  {{ (ntf.clicks_count || 0).toLocaleString('id-ID') }} Klik
                </span>
                <div class="sub-text">CTR {{ ctrPercent(ntf) }}%</div>
              </td>
              <td>
                <StatusBadge
                  :tone="ntf.is_published ? 'success' : 'neutral'"
                  :label="ntf.is_published ? 'Terbit' : 'Draft'"
                />
              </td>
              <td>
                <div class="row-actions">
                  <AppButton
                    size="sm"
                    variant="secondary"
                    icon="ri-eye-line"
                    @click="selectedNotification = ntf"
                  >
                    Detail
                  </AppButton>
                  <AppActionMenu
                    v-if="getRowActions(ntf).length"
                    :items="getRowActions(ntf)"
                    @select="(key) => handleRowAction(ntf, key)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="notificationsQuery.data.value.meta.total_pages"
          :total="notificationsQuery.data.value.meta.total"
          unit-label="notifikasi"
        />
      </div>
      </template>
    </section>

    <NotificationFormModal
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
      title="Hapus Broadcast Notifikasi?"
      :description="`Notifikasi '${deleteTarget?.title ?? ''}' akan dihapus dari Storefront.`"
      :is-loading="deleteMutation.isPending.value"
      @cancel="deleteTarget = null"
      @confirm="deleteTarget && deleteMutation.mutate(deleteTarget.id)"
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
  width: 170px;
}

.type-tag {
  text-transform: capitalize;
  font-weight: 600;
  color: var(--accent-bright);
  font-size: 11.5px;
}

.sub-text {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.title-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.title-copy {
  min-width: 0;
}

.line-clamp {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  max-width: 360px;
}

.target-link {
  color: var(--accent-bright);
  text-decoration: none;
  font-weight: 500;
  font-size: 12.5px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.target-link:hover {
  text-decoration: underline;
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

.cta-link:hover {
  text-decoration: underline;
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

.type-cap {
  text-transform: capitalize;
}

.ntf-rich-body {
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-primary);
}

.ntf-rich-body :deep(p) {
  margin: 0 0 8px;
}

.ntf-rich-body :deep(p:last-child) {
  margin-bottom: 0;
}

.ntf-preview-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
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

.ntf-preview-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ntf-preview-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.ntf-preview-msg {
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-secondary);
}

.ntf-preview-msg :deep(p) {
  margin: 0 0 6px;
}

.ntf-preview-msg :deep(p:last-child) {
  margin-bottom: 0;
}

.ntf-preview-cta {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--accent);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: opacity 0.15s ease;
}

.ntf-preview-cta:hover {
  opacity: 0.92;
}
</style>
