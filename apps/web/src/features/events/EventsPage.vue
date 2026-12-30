<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  type CreateEventRequest,
  type EventCategory,
  type EventItem,
  type EventStatus
} from '@tamansatwa/shared';
import {
  createEventApi,
  deleteEventApi,
  fetchCmsEventsApi,
  updateEventApi
} from '@/shared/api/cms.api';
import { ApiClientError } from '@/shared/api/http-client';
import AppActionMenu, { type ActionMenuItem } from '@/shared/components/AppActionMenu.vue';
import AppButton from '@/shared/components/AppButton.vue';
import AppConfirmModal from '@/shared/components/AppConfirmModal.vue';
import AppKpiRow, { type KpiCardItem } from '@/shared/components/AppKpiRow.vue';
import AppMiniMap from '@/shared/components/AppMiniMap.vue';
import AppPagination from '@/shared/components/AppPagination.vue';
import AppSelect from '@/shared/components/AppSelect.vue';
import AppShell from '@/shared/components/AppShell.vue';
import AppThumb from '@/shared/components/AppThumb.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime, formatRupiah } from '@/shared/lib/format';
import { useAuthStore } from '@/shared/stores/auth.store';
import EventFormModal from './EventFormModal.vue';

const authStore = useAuthStore();
const queryClient = useQueryClient();

const page = ref(1);
const searchQuery = ref('');
const categoryFilter = ref<EventCategory | ''>('');
const statusFilter = ref<EventStatus | ''>('');
const isFormOpen = ref(false);
const editingItem = ref<EventItem | null>(null);
const selectedEvent = ref<EventItem | null>(null);
const formError = ref('');
const deleteTarget = ref<EventItem | null>(null);

const canWrite = computed(() => authStore.hasPermission('events:write'));
const canDelete = computed(() => authStore.hasPermission('events:delete'));

const eventsQuery = useQuery({
  queryKey: computed(() => [
    'events',
    'cms',
    {
      page: page.value,
      q: searchQuery.value,
      category: categoryFilter.value,
      status: statusFilter.value
    }
  ]),
  queryFn: () =>
    fetchCmsEventsApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined,
      category: categoryFilter.value || undefined,
      status: statusFilter.value || undefined
    })
});

const saveMutation = useMutation({
  mutationFn: (payload: CreateEventRequest) => {
    if (editingItem.value) {
      return updateEventApi(editingItem.value.id, payload);
    }
    return createEventApi(payload);
  },
  onSuccess: async (saved) => {
    isFormOpen.value = false;
    if (selectedEvent.value && saved && selectedEvent.value.id === saved.id) {
      selectedEvent.value = saved;
    }
    await queryClient.invalidateQueries({ queryKey: ['events'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError ? err.message : 'Gagal menyimpan event.';
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteEventApi(id),
  onSuccess: async () => {
    if (selectedEvent.value?.id === deleteTarget.value?.id) {
      selectedEvent.value = null;
    }
    deleteTarget.value = null;
    await queryClient.invalidateQueries({ queryKey: ['events'] });
  }
});

function getEventActionItems(): ActionMenuItem[] {
  const items: ActionMenuItem[] = [];
  if (canWrite.value) {
    items.push({ key: 'edit', label: 'Edit', icon: 'ri-edit-line' });
  }
  if (canDelete.value) {
    items.push({ key: 'delete', label: 'Hapus', icon: 'ri-delete-bin-line', tone: 'danger' });
  }
  return items;
}

function handleEventAction(ev: EventItem, key: string): void {
  if (key === 'edit') {
    openEdit(ev);
  } else if (key === 'delete') {
    deleteTarget.value = ev;
  }
}

function openCreate(): void {
  editingItem.value = null;
  formError.value = '';
  isFormOpen.value = true;
}

function openEdit(item: EventItem): void {
  editingItem.value = item;
  formError.value = '';
  isFormOpen.value = true;
}

const CITY_COORDS: Record<string, [number, number]> = {
  'jakarta selatan': [-6.2615, 106.8106],
  'jakarta pusat': [-6.1862, 106.8341],
  'jakarta barat': [-6.1674, 106.7637],
  'jakarta timur': [-6.225, 106.9004],
  'jakarta utara': [-6.1384, 106.864],
  jakarta: [-6.2088, 106.8456],
  depok: [-6.4025, 106.7942],
  bekasi: [-6.2383, 106.9756],
  tangerang: [-6.1783, 106.6319],
  'tangerang selatan': [-6.2886, 106.7179],
  bogor: [-6.5971, 106.806],
  bandung: [-6.9175, 107.6191],
  surabaya: [-7.2575, 112.7521],
  yogyakarta: [-7.7956, 110.3695],
  semarang: [-6.9667, 110.4167],
  malang: [-7.9666, 112.6326],
  medan: [3.5952, 98.6722],
  denpasar: [-8.6705, 115.2126],
  bali: [-8.6705, 115.2126]
};

function getEventCoords(ev: EventItem): [number, number] {
  const haystack = `${ev.venue_address || ''} ${ev.city || ''}`.toLowerCase();
  for (const [name, coords] of Object.entries(CITY_COORDS)) {
    if (haystack.includes(name)) return coords;
  }
  return [-6.2088, 106.8456];
}

function buildEventGoogleMapsUrl(ev: EventItem): string {
  const q = [ev.venue_address, ev.city].filter(Boolean).join(', ') || getEventCoords(ev).join(',');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

function ctrPercent(item: EventItem): number {
  if (!item.impressions_count || item.impressions_count <= 0) return 0;
  return Number(((item.clicks_count / item.impressions_count) * 100).toFixed(1));
}

const eventsStatsQuery = useQuery({
  queryKey: ['events', 'cms', 'stats'],
  queryFn: () => fetchCmsEventsApi({ page: 1, page_size: 100 })
});

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = eventsStatsQuery.data.value?.items ?? eventsQuery.data.value?.items ?? [];
  const total = eventsStatsQuery.data.value?.meta.total ?? eventsQuery.data.value?.meta.total ?? 0;
  const publishedCount = items.filter((e) => e.status === 'published').length;
  const draftCount = items.filter((e) => e.status === 'draft').length;
  const totalImpressions = items.reduce((sum, e) => sum + (e.impressions_count || 0), 0);
  const totalClicks = items.reduce((sum, e) => sum + (e.clicks_count || 0), 0);
  const overallCtr =
    totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : '0.0';
  const paidEventsCount = items.filter((e) => e.ticket_price > 0).length;
  const freeEventsCount = items.filter((e) => e.ticket_price === 0).length;

  return [
    {
      label: 'Total Event Terdaftar',
      value: `${total} Event`,
      badge: `${publishedCount} Tayang`,
      tone: 'success'
    },
    {
      label: 'Total Impresi (Tayang)',
      value: `${totalImpressions.toLocaleString('id-ID')} Views`,
      badge: 'Impresi',
      tone: 'info'
    },
    {
      label: 'Total Klik Event',
      value: `${totalClicks.toLocaleString('id-ID')} Klik`,
      badge: `CTR ${overallCtr}%`,
      tone: 'purple'
    },
    {
      label: 'Status & Tiket Event',
      value: `${draftCount} Draft`,
      badge: `${paidEventsCount} Berbayar · ${freeEventsCount} Gratis`,
      tone: 'warning'
    }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div v-if="selectedEvent" class="inline-event-panel">
        <div class="inline-topbar">
          <AppButton variant="secondary" icon="ri-arrow-left-line" @click="selectedEvent = null">
            Kembali ke Daftar Event
          </AppButton>
          <div class="row-actions">
            <AppButton
              v-if="canWrite"
              variant="secondary"
              icon="ri-edit-line"
              @click="openEdit(selectedEvent)"
            >
              Edit
            </AppButton>
            <AppButton
              v-if="canDelete"
              variant="danger"
              icon="ri-delete-bin-line"
              @click="deleteTarget = selectedEvent"
            >
              Hapus
            </AppButton>
          </div>
        </div>

        <div class="event-detail-split">
          <div class="event-detail-main">
            <div class="event-hero-card">
              <AppThumb
                :src="selectedEvent.banner_url"
                :alt="selectedEvent.title"
                size="wide"
                fallback-icon="ri-calendar-event-line"
              />
              <div class="event-hero-info">
                <div class="event-hero-top">
                  <div class="title-row">
                    <h2 class="event-hero-title">{{ selectedEvent.title }}</h2>
                  </div>
                  <StatusBadge
                    :tone="
                      selectedEvent.status === 'published'
                        ? 'success'
                        : selectedEvent.status === 'cancelled'
                          ? 'danger'
                          : 'warning'
                    "
                    :label="selectedEvent.status"
                  />
                </div>
                <div class="event-hero-meta">
                  <span class="cat-label">{{ selectedEvent.category }}</span>
                  <span class="sub-text">{{ selectedEvent.organizer }} · {{ selectedEvent.city }}</span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Informasi Detail Event</span>
              <div class="event-specs-grid">
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-briefcase-4-line" aria-hidden="true"></i> Client / Sponsor</span>
                  <strong>{{ selectedEvent.client_name || 'Internal / Tidak diisi' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-contacts-line" aria-hidden="true"></i> Contact Person</span>
                  <strong>{{ selectedEvent.contact_person || '-' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-price-tag-3-line" aria-hidden="true"></i> Kategori</span>
                  <strong class="cat-label">{{ selectedEvent.category }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-building-line" aria-hidden="true"></i> Penyelenggara</span>
                  <strong>{{ selectedEvent.organizer }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-calendar-line" aria-hidden="true"></i> Jadwal Event</span>
                  <strong>{{ selectedEvent.start_date }} &ndash; {{ selectedEvent.end_date }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-ticket-2-line" aria-hidden="true"></i> Harga Tiket</span>
                  <strong>{{ selectedEvent.ticket_price === 0 ? 'Gratis' : formatRupiah(selectedEvent.ticket_price) }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-map-pin-line" aria-hidden="true"></i> Kota</span>
                  <strong>{{ selectedEvent.city }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-community-line" aria-hidden="true"></i> Lokasi Venue</span>
                  <strong>{{ selectedEvent.venue_address }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-bar-chart-2-line" aria-hidden="true"></i> Impresi &amp; Klik</span>
                  <strong>{{ selectedEvent.impressions_count.toLocaleString('id-ID') }} Views · {{ selectedEvent.clicks_count.toLocaleString('id-ID') }} Klik (CTR {{ ctrPercent(selectedEvent) }}%)</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-link" aria-hidden="true"></i> Link Pendaftaran</span>
                  <a
                    v-if="selectedEvent.cta_url"
                    :href="selectedEvent.cta_url"
                    target="_blank"
                    rel="noreferrer"
                    class="cta-link"
                  >
                    Buka Tautan <i class="ri-external-link-line" aria-hidden="true"></i>
                  </a>
                  <strong v-else>-</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-time-line" aria-hidden="true"></i> Dibuat</span>
                  <strong>{{ formatDateTime(selectedEvent.created_at) }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-history-line" aria-hidden="true"></i> Diperbarui</span>
                  <strong>{{ formatDateTime(selectedEvent.updated_at) }}</strong>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Deskripsi Event</span>
              <p class="event-desc">{{ selectedEvent.description || '-' }}</p>
            </div>
          </div>

          <aside class="event-detail-aside">
            <div class="info-box">
              <span class="box-label">Banner Event</span>
              <div class="event-banner-wrap">
                <img
                  v-if="selectedEvent.banner_url"
                  :src="selectedEvent.banner_url"
                  :alt="selectedEvent.title"
                  class="event-banner-img"
                />
                <div v-else class="event-banner-empty">
                  <i class="ri-image-line" aria-hidden="true"></i>
                  <span>Tidak ada banner</span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Performa Impresi &amp; Klik</span>
              <div class="quota-cell">
                <span>{{ selectedEvent.impressions_count.toLocaleString('id-ID') }} Views · {{ selectedEvent.clicks_count.toLocaleString('id-ID') }} Klik (CTR {{ ctrPercent(selectedEvent) }}%)</span>
                <div class="quota-bar">
                  <span class="quota-fill" :style="{ width: `${Math.min(100, ctrPercent(selectedEvent))}%` }"></span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <div class="box-head-row">
                <span class="box-label">Lokasi Event</span>
                <a
                  :href="buildEventGoogleMapsUrl(selectedEvent)"
                  target="_blank"
                  rel="noreferrer"
                  class="maps-link"
                >
                  Buka Maps &rarr;
                </a>
              </div>
              <div class="event-address-row">
                <i class="ri-map-pin-line" aria-hidden="true"></i>
                <span>{{ selectedEvent.venue_address }}, {{ selectedEvent.city }}</span>
              </div>
              <div class="event-map-wrap">
                <AppMiniMap
                  :lat="getEventCoords(selectedEvent)[0]"
                  :lng="getEventCoords(selectedEvent)[1]"
                  :zoom="13"
                  height="170px"
                  :label="selectedEvent.city || selectedEvent.title"
                />
              </div>
            </div>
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
            placeholder="Cari judul event, penyelenggara, atau kota..."
            @input="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="categoryFilter"
            placeholder="Semua Kategori"
            :options="EVENT_CATEGORIES"
            @change="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="statusFilter"
            placeholder="Semua Status"
            :options="EVENT_STATUSES"
            @change="page = 1"
          />
        </div>

        <AppButton v-if="canWrite" icon="ri-add-line" @click="openCreate">
          New Event
        </AppButton>
      </div>

      <div v-if="eventsQuery.isLoading.value" class="cms-state-box">Memuat daftar event...</div>
      <div v-else-if="eventsQuery.isError.value" class="cms-state-box">
        Gagal memuat daftar event.
      </div>
      <div
        v-else-if="eventsQuery.data.value && eventsQuery.data.value.items.length === 0"
        class="cms-state-box"
      >
        Belum ada event yang cocok.
      </div>
      <div v-else-if="eventsQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Event &amp; Penyelenggara</th>
              <th>Kategori</th>
              <th>Jadwal &amp; Lokasi</th>
              <th>Tiket</th>
              <th>Impresi &amp; Klik</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ev in eventsQuery.data.value.items" :key="ev.id">
              <td>
                <div class="row-media">
                  <AppThumb :src="ev.banner_url" :alt="ev.title" size="wide" fallback-icon="ri-calendar-event-line" />
                  <div>
                    <div class="title-row">
                      <strong>{{ ev.title }}</strong>
                    </div>
                    <div class="sub-text">{{ ev.organizer }}</div>
                  </div>
                </div>
              </td>
              <td>
                <span class="cat-label">{{ ev.category }}</span>
              </td>
              <td>
                <strong>{{ ev.start_date }} &ndash; {{ ev.end_date }}</strong>
                <div class="sub-text">{{ ev.city }} &bull; {{ ev.venue_address }}</div>
              </td>
              <td>
                <strong>{{ ev.ticket_price === 0 ? 'Gratis' : formatRupiah(ev.ticket_price) }}</strong>
              </td>
              <td>
                <div class="quota-cell">
                  <span>{{ ev.impressions_count.toLocaleString('id-ID') }} Views &bull; {{ ev.clicks_count.toLocaleString('id-ID') }} Klik</span>
                  <div class="sub-text">CTR {{ ctrPercent(ev) }}%</div>
                  <div class="quota-bar">
                    <span class="quota-fill" :style="{ width: `${Math.min(100, ctrPercent(ev))}%` }"></span>
                  </div>
                </div>
              </td>
              <td>
                <StatusBadge
                  :tone="
                    ev.status === 'published'
                      ? 'success'
                      : ev.status === 'cancelled'
                        ? 'danger'
                        : 'warning'
                  "
                  :label="ev.status"
                />
              </td>
              <td>
                <div class="row-actions">
                  <AppButton
                    variant="secondary"
                    icon="ri-eye-line"
                    @click="selectedEvent = ev"
                  >
                    Detail
                  </AppButton>
                  <AppActionMenu
                    :items="getEventActionItems()"
                    :label="`Aksi untuk ${ev.title}`"
                    @select="handleEventAction(ev, $event)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="eventsQuery.data.value.meta.total_pages"
          :total="eventsQuery.data.value.meta.total"
          unit-label="event"
        />
      </div>
      </template>
    </section>

    <EventFormModal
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
      title="Hapus Event Satwa?"
      :description="`Event '${deleteTarget?.title ?? ''}' akan dihapus dari kalender.`"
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
  width: 175px;
  text-transform: capitalize;
}

.row-media {
  display: flex;
  align-items: center;
  gap: 15px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.feat-badge {
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 10px;
  font-weight: 600;
}

.cat-label {
  text-transform: capitalize;
  font-weight: 600;
  color: var(--accent-bright);
  font-size: 11.5px;
}

.quota-cell {
  min-width: 130px;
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

.sub-text {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  gap: 6px;
}

.inline-event-panel {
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

.event-detail-split {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(260px, 0.9fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 960px) {
  .event-detail-split {
    grid-template-columns: 1fr;
  }
}

.event-detail-main,
.event-detail-aside {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.event-hero-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
}

.event-hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.event-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.event-hero-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.event-hero-meta {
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

.event-specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 600px) {
  .event-specs-grid {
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
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--accent-bright);
  text-decoration: none;
}

.cta-link:hover {
  text-decoration: underline;
}

.event-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--text-primary);
  white-space: pre-line;
}

.event-banner-wrap {
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: var(--surface-elevated);
}

.event-banner-img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  display: block;
}

.event-banner-empty {
  height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--text-muted);
  font-size: 12px;
}

.box-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.maps-link {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--accent-bright);
  text-decoration: none;
}

.maps-link:hover {
  text-decoration: underline;
}

.event-address-row {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
  color: var(--text-primary);
  line-height: 1.45;
}

.event-address-row i {
  color: var(--accent-bright);
  font-size: 14px;
  margin-top: 1px;
  flex-shrink: 0;
}

.event-map-wrap {
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}
</style>
