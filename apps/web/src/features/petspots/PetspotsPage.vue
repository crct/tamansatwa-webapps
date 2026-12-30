<script setup lang="ts">
import { computed, ref } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  PETSPOT_DAYS,
  PETSPOT_STATUSES,
  PETSPOT_TYPES,
  type CreatePetspotRequest,
  type Petspot,
  type PetspotStatus,
  type PetspotType
} from '@tamansatwa/shared';
import {
  createPetspotApi,
  deletePetspotApi,
  fetchCmsPetspotsApi,
  updatePetspotApi
} from '@/shared/api/cms.api';
import { ApiClientError } from '@/shared/api/http-client';
import { useUserAvatarLookup } from '@/shared/lib/user-avatars';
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
import PetspotBrandThumb from './PetspotBrandThumb.vue';
import { needsBrandCover } from './petspotBrandCover';
import { formatDateTime } from '@/shared/lib/format';
import { useAuthStore } from '@/shared/stores/auth.store';
import PetspotFormModal from './PetspotFormModal.vue';
import PetspotMapBoard from './PetspotMapBoard.vue';

const authStore = useAuthStore();
const queryClient = useQueryClient();
const { findUserAvatar } = useUserAvatarLookup();

const page = ref(1);
const showMapView = ref(false);
const searchQuery = ref('');
const typeFilter = ref<PetspotType | ''>('');
const statusFilter = ref<PetspotStatus | ''>('');
const isFormOpen = ref(false);
const editingItem = ref<Petspot | null>(null);
const selectedSpot = ref<Petspot | null>(null);
const mediaPreview = ref<string | null>(null);
const formError = ref('');

const SPOT_GALLERY_POOLS: Record<string, string[]> = {
  pet_shop: ['images/petkingdom-1.jpg', 'images/petspot-park-3.png'],
  grooming: ['images/petspot-salon.png', 'images/petspot-salon-2.png', 'images/petspot-salon-3.png'],
  komunitas: ['images/petspot-park-2.png', 'images/petspot-park-3.png', 'images/petspot-cafe-2.png', 'images/petspot-cafe-3.png'],
  klinik_hewan: ['images/petspot-rsh.jpg'],
  pet_hotel: ['images/petspot-salon-2.png', 'images/petspot-park-2.png'],
  shelter_adopsi: ['images/petspot-park-2.png', 'images/petspot-cafe-3.png']
};

const selectedSpotGallery = computed<string[]>(() => {
  const spot = selectedSpot.value;
  if (!spot) return [];
  if (needsBrandCover(spot.image_url, spot)) {
    return ['__brand_cover__'];
  }
  const primary = resolveSpotImage(spot.image_url);
  return primary ? [primary] : [];
});

function buildSpotMapEmbedUrl(spot: Petspot): string {
  if (spot.lat !== null && spot.lng !== null) {
    const d = 0.008;
    const bbox = `${spot.lng - d},${spot.lat - d},${spot.lng + d},${spot.lat + d}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${spot.lat},${spot.lng}`;
  }
  return '';
}

const SHORT_DAY_LABELS: Record<string, string> = {
  senin: 'Sen',
  selasa: 'Sel',
  rabu: 'Rab',
  kamis: 'Kam',
  jumat: 'Jum',
  sabtu: 'Sab',
  minggu: 'Min'
};

function formatSpotHours(spot: Petspot): string {
  return spot.is_24_hours ? 'Buka 24 Jam' : `${spot.open_time} – ${spot.close_time}`;
}

function formatSpotDays(spot: Petspot): string {
  const open = spot.open_days?.length ? spot.open_days : [...PETSPOT_DAYS];
  const closed = PETSPOT_DAYS.filter((d) => !open.includes(d));
  if (closed.length === 0) return 'Setiap Hari';
  return `Libur: ${closed.map((d) => SHORT_DAY_LABELS[d] ?? d).join(', ')}`;
}

function buildWaUrl(phone: string): string {
  const digits = String(phone || '').replace(/\D+/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

function resolveSpotImage(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val) || val.startsWith('data:')) return val;
  if (val.startsWith('/v1/uploads/') || val.startsWith('/uploads/')) return `http://127.0.0.1:3001${val}`;
  return `http://127.0.0.1:5500/apps/storefront/${val.replace(/^\/+/, '')}`;
}
const deleteTarget = ref<Petspot | null>(null);

const canWrite = computed(() => authStore.hasPermission('petspots:write'));
const canDelete = computed(() => authStore.hasPermission('petspots:delete'));

const petspotsQuery = useQuery({
  queryKey: computed(() => [
    'petspots',
    'cms',
    {
      page: showMapView.value ? 1 : page.value,
      page_size: showMapView.value ? 1500 : 15,
      q: searchQuery.value,
      spot_type: typeFilter.value,
      status: statusFilter.value
    }
  ]),
  queryFn: () =>
    fetchCmsPetspotsApi({
      page: showMapView.value ? 1 : page.value,
      page_size: showMapView.value ? 1500 : 15,
      q: searchQuery.value || undefined,
      spot_type: typeFilter.value || undefined,
      status: statusFilter.value || undefined
    })
});

const saveMutation = useMutation({
  mutationFn: (payload: CreatePetspotRequest) => {
    if (editingItem.value) {
      return updatePetspotApi(editingItem.value.id, payload);
    }
    return createPetspotApi(payload);
  },
  onSuccess: async () => {
    isFormOpen.value = false;
    await queryClient.invalidateQueries({ queryKey: ['petspots'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError ? err.message : 'Gagal menyimpan Pet Spot.';
  }
});

const quickPatchMutation = useMutation({
  mutationFn: (payload: { id: string; status?: PetspotStatus; is_verified?: boolean }) =>
    updatePetspotApi(payload.id, {
      ...(payload.status !== undefined ? { status: payload.status } : {}),
      ...(payload.is_verified !== undefined ? { is_verified: payload.is_verified } : {})
    }),
  onSuccess: async (updated) => {
    if (selectedSpot.value && updated && selectedSpot.value.id === updated.id) {
      selectedSpot.value = updated;
    }
    await queryClient.invalidateQueries({ queryKey: ['petspots'] });
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deletePetspotApi(id),
  onSuccess: async () => {
    deleteTarget.value = null;
    await queryClient.invalidateQueries({ queryKey: ['petspots'] });
  }
});

function openCreate(): void {
  editingItem.value = null;
  formError.value = '';
  isFormOpen.value = true;
}

function openEdit(item: Petspot): void {
  editingItem.value = item;
  formError.value = '';
  isFormOpen.value = true;
}

function formatSpotType(type: PetspotType): string {
  return type.replace(/_/g, ' ');
}

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = petspotsQuery.data.value?.items ?? [];
  const total = petspotsQuery.data.value?.meta.total ?? 0;
  const approvedCount = items.filter((s) => s.status === 'approved').length;
  const verifiedCount = items.filter((s) => s.is_verified).length;
  const pendingCount = items.filter((s) => s.status === 'pending_review').length;
  const rejectedCount = items.filter((s) => s.status === 'rejected').length;
  const suspendedCount = items.filter((s) => s.status === 'suspended').length;
  const shopCount = items.filter((s) => s.spot_type === 'pet_shop').length;
  const clinicCount = items.filter((s) => s.spot_type === 'klinik_hewan').length;
  return [
    { label: 'Total Pet Spot', value: `${total} Mitra`, tone: 'neutral' },
    { label: 'Disetujui & Tayang', value: `${approvedCount} Mitra`, badge: 'Approved', tone: 'success' },
    { label: 'Mitra Terverifikasi', value: `${verifiedCount} Mitra`, badge: 'Verified', tone: 'teal' },
    {
      label: 'Menunggu Review',
      value: `${pendingCount} Mitra`,
      badge: 'Review',
      tone: pendingCount > 0 ? 'warning' : 'neutral'
    },
    {
      label: 'Ditolak / Suspend',
      value: `${rejectedCount + suspendedCount} Mitra`,
      badge: `${rejectedCount} tolak · ${suspendedCount} suspend`,
      tone: rejectedCount + suspendedCount > 0 ? 'danger' : 'neutral'
    },
    {
      label: 'Pet Shop & Klinik',
      value: `${shopCount + clinicCount} Mitra`,
      badge: `${shopCount} shop · ${clinicCount} klinik`,
      tone: 'info'
    }
  ];
});
function getSpotActionItems(spot: Petspot): ActionMenuItem[] {
  const items: ActionMenuItem[] = [];
  if (canWrite.value && spot.status !== 'approved') {
    items.push({
      key: 'approve',
      label: 'Setujui',
      icon: 'ri-check-line',
      tone: 'success',
    });
  }
  if (canWrite.value && spot.status === 'pending_review') {
    items.push({
      key: 'reject',
      label: 'Tolak',
      icon: 'ri-close-circle-line',
      tone: 'danger',
    });
  }
  if (canWrite.value) {
    items.push({
      key: 'edit',
      label: 'Edit',
      icon: 'ri-edit-line',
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

function handleSpotAction(spot: Petspot, key: string) {
  if (key === 'approve') {
    quickPatchMutation.mutate({
      id: spot.id,
      status: 'approved',
      is_verified: true,
    });
  } else if (key === 'reject') {
    quickPatchMutation.mutate({ id: spot.id, status: 'rejected' });
  } else if (key === 'edit') {
    openEdit(spot);
  } else if (key === 'delete') {
    deleteTarget.value = spot;
  }
}
</script>

<template>
  <AppShell>
    <template #topbar-actions>
      <AppButton
        :variant="showMapView ? 'primary' : 'secondary'"
        :icon="showMapView ? 'ri-table-line' : 'ri-map-pin-2-line'"
        @click="selectedSpot = null; showMapView = !showMapView"
      >
        {{ showMapView ? 'Tampilkan Tabel' : 'Tampilkan pada peta' }}
      </AppButton>
    </template>

    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div v-if="selectedSpot" class="inline-spot-panel">
        <div class="inline-topbar">
          <AppButton variant="secondary" icon="ri-arrow-left-line" @click="selectedSpot = null">
            Kembali ke Daftar Pet Spot
          </AppButton>
          <div class="row-actions">
            <AppButton
              v-if="canWrite"
              variant="secondary"
              icon="ri-edit-line"
              @click="openEdit(selectedSpot)"
            >
              Edit
            </AppButton>
          </div>
        </div>

        <div class="spot-detail-split">
          <div class="spot-detail-main">
            <div class="spot-hero-card">
              <PetspotBrandThumb :spot="selectedSpot" :src="resolveSpotImage(selectedSpot.image_url)" size="md" />
              <div class="spot-hero-info">
                <div class="spot-hero-top">
                  <div class="name-row">
                    <h2 class="spot-hero-title">{{ selectedSpot.name }}</h2>
                    <i
                      v-if="selectedSpot.is_verified"
                      class="ri-verified-badge-fill verified-icon"
                      title="Verified Partner"
                      aria-label="Verified Partner"
                    ></i>
                  </div>
                  <StatusBadge
                    :tone="
                      selectedSpot.status === 'approved'
                        ? 'success'
                        : selectedSpot.status === 'rejected' || selectedSpot.status === 'suspended'
                          ? 'danger'
                          : 'warning'
                    "
                    :label="selectedSpot.status"
                  />
                </div>
                <div class="spot-hero-meta">
                  <span class="type-tag">{{ formatSpotType(selectedSpot.spot_type) }}</span>
                  <span class="sub-text">{{ selectedSpot.city }} · {{ formatSpotHours(selectedSpot) }} · {{ formatSpotDays(selectedSpot) }}</span>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Informasi &amp; Layanan</span>
              <div class="spot-specs-grid">
                <div class="spec-item">
                  <span>Jenis Layanan</span>
                  <strong>{{ formatSpotType(selectedSpot.spot_type) }}</strong>
                </div>
                <div class="spec-item">
                  <span>Kota</span>
                  <strong>{{ selectedSpot.city }}</strong>
                </div>
                <div class="spec-item">
                  <span>Jam Operasional</span>
                  <strong>{{ formatSpotHours(selectedSpot) }}</strong>
                </div>
                <div class="spec-item">
                  <span>Hari Buka &amp; Libur</span>
                  <strong>{{ formatSpotDays(selectedSpot) }}</strong>
                </div>
                <div class="spec-item">
                  <span>Verifikasi</span>
                  <strong>{{ selectedSpot.is_verified ? 'Terverifikasi' : 'Belum Verifikasi' }}</strong>
                </div>
                <div class="spec-item spec-item--wide">
                  <span>Hewan yang Dilayani</span>
                  <strong>{{ selectedSpot.animal_types.join(', ') || '-' }}</strong>
                </div>
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Deskripsi</span>
              <p class="spot-desc">{{ selectedSpot.description || '-' }}</p>
            </div>

            <div v-if="selectedSpot.rejection_reason" class="info-box info-box--danger">
              <span class="box-label">Alasan Penolakan</span>
              <p class="spot-desc">{{ selectedSpot.rejection_reason }}</p>
            </div>

            <div class="info-box" v-if="selectedSpotGallery.length">
              <span class="box-label">
                {{ needsBrandCover(selectedSpot.image_url, selectedSpot) ? 'Cover Default (Belum Ada Foto Upload)' : `Galeri Foto (${selectedSpotGallery.length})` }}
              </span>
              <div class="media-gallery-grid">
                <button
                  v-for="(imgUrl, idx) in selectedSpotGallery"
                  :key="idx"
                  type="button"
                  class="media-thumb-card"
                  :title="imgUrl === '__brand_cover__' ? 'Cover default otomatis' : 'Lihat foto penuh'"
                  @click="imgUrl !== '__brand_cover__' && (mediaPreview = imgUrl)"
                >
                  <PetspotBrandThumb
                    v-if="imgUrl === '__brand_cover__'"
                    :spot="selectedSpot"
                    src=""
                    size="card"
                  />
                  <img v-else :src="imgUrl" :alt="`${selectedSpot.name} ${idx + 1}`" />
                </button>
              </div>
            </div>
          </div>

          <aside class="spot-detail-side">
            <div class="info-box">
              <span class="box-label">Pemilik &amp; Kontak</span>
              <div class="owner-head">
                <AppThumb
                  :src="findUserAvatar({ name: selectedSpot.owner_name, phone: selectedSpot.whatsapp, email: selectedSpot.email })"
                  :alt="selectedSpot.owner_name"
                  size="sm"
                  shape="circle"
                  :fallback-text="selectedSpot.owner_name.slice(0, 2).toUpperCase()"
                />
                <div class="owner-meta">
                  <strong class="owner-name">{{ selectedSpot.owner_name }}</strong>
                  <span v-if="selectedSpot.email" class="sub-text">{{ selectedSpot.email }}</span>
                </div>
                <a :href="buildWaUrl(selectedSpot.whatsapp)" target="_blank" rel="noreferrer" class="wa-pill-btn">
                  <i class="ri-whatsapp-line" aria-hidden="true"></i>
                  <span>{{ selectedSpot.whatsapp }}</span>
                </a>
              </div>
            </div>

            <div class="info-box">
              <div class="box-head-row">
                <span class="box-label">Alamat &amp; Peta</span>
                <a
                  v-if="selectedSpot.lat !== null && selectedSpot.lng !== null"
                  :href="`https://www.google.com/maps?q=${selectedSpot.lat},${selectedSpot.lng}`"
                  target="_blank"
                  rel="noreferrer"
                  class="maps-link"
                >
                  Buka Maps →
                </a>
              </div>
              <div class="spot-address-row">
                <i class="ri-map-pin-line" aria-hidden="true"></i>
                <span>{{ selectedSpot.address }}</span>
              </div>
              <div v-if="selectedSpot.lat !== null && selectedSpot.lng !== null" class="spot-map-wrap">
                <AppMiniMap
                  :lat="selectedSpot.lat"
                  :lng="selectedSpot.lng"
                  :zoom="15"
                  height="170px"
                  :label="selectedSpot.name"
                />
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Metadata</span>
              <div class="meta-kv">
                <span>Slug</span>
                <strong>{{ selectedSpot.slug }}</strong>
              </div>
              <div class="meta-kv-row">
                <div class="meta-kv">
                  <span>Dibuat</span>
                  <strong>{{ formatDateTime(selectedSpot.created_at) }}</strong>
                </div>
                <div class="meta-kv">
                  <span>Diperbarui</span>
                  <strong>{{ formatDateTime(selectedSpot.updated_at) }}</strong>
                </div>
              </div>
            </div>

            <div v-if="canWrite" class="info-box">
              <span class="box-label">Aksi Moderasi</span>
              <div class="mod-actions">
                <AppButton
                  v-if="selectedSpot.status !== 'approved'"
                  variant="primary"
                  icon="ri-check-line"
                  :is-loading="quickPatchMutation.isPending.value"
                  @click="quickPatchMutation.mutate({ id: selectedSpot.id, status: 'approved', is_verified: true })"
                >
                  Setujui &amp; Verifikasi
                </AppButton>
                <AppButton
                  v-if="selectedSpot.status !== 'suspended'"
                  variant="secondary"
                  icon="ri-pause-circle-line"
                  :is-loading="quickPatchMutation.isPending.value"
                  @click="quickPatchMutation.mutate({ id: selectedSpot.id, status: 'suspended' })"
                >
                  Tangguhkan (Suspend)
                </AppButton>
                <AppButton
                  v-if="selectedSpot.status !== 'rejected'"
                  variant="danger"
                  icon="ri-close-circle-line"
                  :is-loading="quickPatchMutation.isPending.value"
                  @click="quickPatchMutation.mutate({ id: selectedSpot.id, status: 'rejected' })"
                >
                  Tolak Pengajuan
                </AppButton>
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
            placeholder="Cari nama klinik/pet shop, pemilik, atau kota..."
            @input="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="typeFilter"
            placeholder="Semua Jenis"
            :options="PETSPOT_TYPES.map((t) => ({ value: t, label: formatSpotType(t) }))"
            @change="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="statusFilter"
            placeholder="Semua Status"
            :options="PETSPOT_STATUSES"
            @change="page = 1"
          />
        </div>

        <AppButton v-if="canWrite" icon="ri-add-line" @click="openCreate">
          New Pet Spot
        </AppButton>
      </div>

      <div v-if="petspotsQuery.isLoading.value" class="cms-state-box">Memuat Pet Spot...</div>
      <div v-else-if="petspotsQuery.isError.value" class="cms-state-box">
        Gagal memuat daftar Pet Spot.
      </div>
      <div
        v-else-if="petspotsQuery.data.value && petspotsQuery.data.value.items.length === 0"
        class="cms-state-box"
      >
        Belum ada Pet Spot yang cocok.
      </div>
      <PetspotMapBoard
        v-else-if="showMapView && petspotsQuery.data.value"
        :spots="petspotsQuery.data.value.items"
        :can-write="canWrite"
        :resolve-image="resolveSpotImage"
        @detail="selectedSpot = $event"
        @edit="openEdit($event)"
      />
      <div v-else-if="petspotsQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Nama Pet Spot</th>
              <th>Jenis &amp; Satwa</th>
              <th>Pemilik / Kontak</th>
              <th>Lokasi &amp; Jam</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="spot in petspotsQuery.data.value.items" :key="spot.id">
              <td>
                <div class="row-media">
                  <PetspotBrandThumb :spot="spot" :src="resolveSpotImage(spot.image_url)" size="sm" />
                  <div>
                    <div class="name-row">
                      <strong>{{ spot.name }}</strong>
                      <i
                        v-if="spot.is_verified"
                        class="ri-verified-badge-fill verified-icon"
                        title="Verified Partner"
                        aria-label="Verified Partner"
                      ></i>
                    </div>
                    <div class="sub-text">{{ spot.address }}</div>
                  </div>
                </div>
              </td>
              <td>
                <span class="type-tag">{{ formatSpotType(spot.spot_type) }}</span>
                <div class="sub-text">{{ spot.animal_types.join(', ') }}</div>
              </td>
              <td>
                <strong>{{ spot.owner_name }}</strong>
                <div class="sub-text">{{ spot.whatsapp }}</div>
              </td>
              <td>
                <strong>{{ spot.city }}</strong>
                <div class="sub-text">{{ formatSpotHours(spot) }}</div>
                <div class="sub-text">{{ formatSpotDays(spot) }}</div>
              </td>
              <td>
                <StatusBadge
                  :tone="
                    spot.status === 'approved'
                      ? 'success'
                      : spot.status === 'rejected' || spot.status === 'suspended'
                        ? 'danger'
                        : 'warning'
                  "
                  :label="spot.status"
                />
              </td>
              <td>
                <div class="row-actions">
                  <AppButton
                    variant="secondary"
                    icon="ri-eye-line"
                    @click="selectedSpot = spot"
                  >
                    Detail
                  </AppButton>
                  <AppActionMenu
                    :items="getSpotActionItems(spot)"
                    :label="`Aksi untuk ${spot.name}`"
                    @select="handleSpotAction(spot, $event)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="petspotsQuery.data.value.meta.total_pages"
          :total="petspotsQuery.data.value.meta.total"
          unit-label="mitra pet spot"
        />
      </div>
      </template>
    </section>

    <PetspotFormModal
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
      title="Hapus Pet Spot?"
      :description="`Mitra '${deleteTarget?.name ?? ''}' akan dihapus dari direktori Pet Spot.`"
      :is-loading="deleteMutation.isPending.value"
      @cancel="deleteTarget = null"
      @confirm="deleteTarget && deleteMutation.mutate(deleteTarget.id)"
    />
    <div v-if="mediaPreview" class="media-lightbox" @click.self="mediaPreview = null">
      <div class="media-lightbox__box">
        <button type="button" class="media-lightbox__close" aria-label="Tutup" @click="mediaPreview = null">
          <i class="ri-close-line" aria-hidden="true"></i>
        </button>
        <img :src="mediaPreview" alt="Pratinjau foto Pet Spot" class="media-lightbox__img" />
      </div>
    </div>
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
  text-transform: capitalize;
}

.row-media {
  display: flex;
  align-items: center;
  gap: 15px;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.verified-icon {
  color: var(--accent-bright);
  font-size: 15px;
}

.type-tag {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  text-transform: capitalize;
  color: var(--accent-bright);
}

.sub-text {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.row-actions {
  display: flex;
  gap: 6px;
}

.inline-spot-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.inline-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.spot-detail-split {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(290px, 1fr);
  gap: 14px;
  align-items: start;
}

.spot-detail-main,
.spot-detail-side {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.spot-hero-card {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  border: 1px solid var(--border-default);
}

.spot-hero-info {
  min-width: 0;
}

.spot-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.spot-hero-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.spot-hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.info-box {
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
}

.info-box--danger {
  border-color: var(--danger-border);
  background: var(--danger-soft);
}

.box-label {
  font-size: 12px;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 500;
}

.box-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.spot-specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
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

.spec-item--wide {
  grid-column: 1 / -1;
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

.spot-desc {
  margin: 0;
  line-height: 1.55;
  color: var(--text-primary);
  white-space: pre-line;
}

.spot-address-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
}

.spot-address-row i {
  color: var(--accent-bright);
}

.maps-link {
  margin-left: auto;
  color: var(--accent-bright);
  font-weight: 600;
  text-decoration: none;
}

.spot-map-wrap {
  margin-top: 8px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-default);
  background: #141a1f;
}

.spot-map-frame {
  width: 100%;
  height: 170px;
  border: 0;
  display: block;
}

.owner-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.owner-initials {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 12.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.owner-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.owner-name {
  font-size: 13px;
  color: var(--text-primary);
}

.wa-pill-btn {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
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

.meta-kv-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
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
}

.media-gallery-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 4px;
}

.media-thumb-card {
  position: relative;
  aspect-ratio: 1 / 1;
  padding: 0;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border-default);
  background: #141a1f;
  cursor: pointer;
}

.media-thumb-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.media-lightbox {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.media-lightbox__box {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
}

.media-lightbox__close {
  position: absolute;
  top: -14px;
  right: -14px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid var(--border-default);
  background: var(--surface-card);
  color: var(--text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.media-lightbox__img {
  max-width: 86vw;
  max-height: 84vh;
  border-radius: 12px;
  display: block;
}

@media (max-width: 1024px) {
  .spot-detail-split {
    grid-template-columns: 1fr;
  }
}
</style>
