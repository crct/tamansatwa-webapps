<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import {
  USER_ROLES,
  type AuditLog,
  type CreateManagedUserRequest,
  type Listing,
  type ManagedUser,
  type UpdateManagedUserRequest,
  type UserRole
} from '@tamansatwa/shared';
import {
  createUserApi,
  deleteUserApi,
  fetchAuditLogsApi,
  fetchCmsListingsApi,
  fetchUsersApi,
  updateUserApi
} from '@/shared/api/cms.api';
import { ApiClientError } from '@/shared/api/http-client';
import { resolveUserAvatarUrl } from '@/shared/lib/user-avatars';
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
import UserFormModal from './UserFormModal.vue';

const authStore = useAuthStore();
const queryClient = useQueryClient();

const page = ref(1);
const searchQuery = ref('');
const roleFilter = ref<UserRole | ''>('');
const isFormOpen = ref(false);
const editingItem = ref<ManagedUser | null>(null);
const selectedUser = ref<ManagedUser | null>(null);
const showUserActivity = ref(false);
const formError = ref('');
const deleteTarget = ref<ManagedUser | null>(null);

const canWrite = computed(() => authStore.hasPermission('users:write'));
const canDelete = computed(() => authStore.hasPermission('users:delete'));
const canReadAudit = computed(() => authStore.hasPermission('audit:read'));

watch(selectedUser, () => {
  showUserActivity.value = false;
});

const usersQuery = useQuery({
  queryKey: computed(() => [
    'users',
    'cms',
    { page: page.value, q: searchQuery.value, role_code: roleFilter.value }
  ]),
  queryFn: () =>
    fetchUsersApi({
      page: page.value,
      page_size: 15,
      q: searchQuery.value || undefined,
      role_code: roleFilter.value || undefined
    })
});

watch(
  () => usersQuery.data.value?.items,
  (items) => {
    if (!selectedUser.value || !items) return;
    const fresh = items.find((item) => item.id === selectedUser.value?.id);
    if (fresh) {
      selectedUser.value = fresh;
    }
  }
);

const createMutation = useMutation({
  mutationFn: (body: CreateManagedUserRequest) => createUserApi(body),
  onSuccess: async () => {
    isFormOpen.value = false;
    await queryClient.invalidateQueries({ queryKey: ['users'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError ? err.message : 'Gagal membuat akun.';
  }
});

const updateMutation = useMutation({
  mutationFn: (payload: { id: string; body: UpdateManagedUserRequest }) =>
    updateUserApi(payload.id, payload.body),
  onSuccess: async (updated) => {
    isFormOpen.value = false;
    if (selectedUser.value && updated && selectedUser.value.id === updated.id) {
      selectedUser.value = updated;
    }
    await queryClient.invalidateQueries({ queryKey: ['users'] });
  },
  onError: (err) => {
    formError.value = err instanceof ApiClientError ? err.message : 'Gagal memperbarui akun.';
  }
});

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteUserApi(id),
  onSuccess: async () => {
    if (selectedUser.value?.id === deleteTarget.value?.id) {
      selectedUser.value = null;
    }
    deleteTarget.value = null;
    await queryClient.invalidateQueries({ queryKey: ['users'] });
  }
});

const userListingsQuery = useQuery({
  queryKey: ['listings', 'cms', 'for-user-detail'],
  queryFn: () => fetchCmsListingsApi({ page: 1, page_size: 100 })
});

const userActivityQuery = useQuery({
  queryKey: computed(() => ['audit-logs', 'user-activity', selectedUser.value?.id ?? '']),
  queryFn: () => fetchAuditLogsApi({ page: 1, page_size: 100 }),
  enabled: computed(() => Boolean(selectedUser.value && showUserActivity.value && canReadAudit.value))
});

const userActivityLogs = computed<AuditLog[]>(() => {
  const usr = selectedUser.value;
  const items = userActivityQuery.data.value?.items ?? [];
  if (!usr) return [];
  const emailLower = usr.email.trim().toLowerCase();
  return items.filter(
    (log) =>
      log.actor_user_id === usr.id ||
      log.actor_email?.trim().toLowerCase() === emailLower ||
      (log.resource_type === 'users' && log.resource_id === usr.id)
  );
});

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  staff_viewer: 'Staff Viewer',
  seller_member: 'Seller & Member'
};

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
  bali: [-8.6705, 115.2126],
  makassar: [-5.1477, 119.4327]
};

function getSellerCoords(city?: string | null): [number, number] {
  const key = String(city || '').trim().toLowerCase();
  if (CITY_COORDS[key]) return CITY_COORDS[key];
  for (const [name, coords] of Object.entries(CITY_COORDS)) {
    if (key.includes(name)) return coords;
  }
  return [-6.2088, 106.8456];
}

function buildSellerMapEmbedUrl(usr: ManagedUser): string {
  const [lat, lng] = getSellerCoords(usr.city);
  const delta = 0.035;
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lng}`;
}

function resolveUserCoords(usr: ManagedUser): [number, number] {
  if (typeof usr.lat === 'number' && typeof usr.lng === 'number' && !(usr.lat === 0 && usr.lng === 0)) {
    return [usr.lat, usr.lng];
  }
  return getSellerCoords(usr.city);
}

function buildSellerGoogleMapsUrl(usr: ManagedUser): string {
  if (typeof usr.lat === 'number' && typeof usr.lng === 'number' && !(usr.lat === 0 && usr.lng === 0)) {
    return `https://www.google.com/maps/search/?api=1&query=${usr.lat},${usr.lng}`;
  }
  const q = usr.address?.trim() || (usr.city?.trim() ? usr.city.trim() : resolveUserCoords(usr).join(','));
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

function formatRoleLabel(roleCode: string): string {
  return ROLE_LABELS[roleCode] ?? roleCode;
}

function normalizePhoneDigits(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return `0${digits.slice(2)}`;
  if (digits.startsWith('8')) return `0${digits}`;
  return digits;
}

function buildWaUrl(phone?: string | null): string {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (!digits) return '#';
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

function resolveListingImage(raw?: string | null): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val) || val.startsWith('data:')) return val;
  if (val.startsWith('/v1/uploads/') || val.startsWith('/uploads/')) return `http://127.0.0.1:3001${val}`;
  return `http://127.0.0.1:5500/apps/storefront/${val.replace(/^\/+/, '')}`;
}

function getUserListings(usr: ManagedUser): Listing[] {
  const all = userListingsQuery.data.value?.items ?? [];
  const targetPhone = normalizePhoneDigits(usr.phone);
  const targetName = usr.full_name.trim().toLowerCase();
  return all.filter((ad) => {
    const adPhone = normalizePhoneDigits(ad.seller_phone);
    if (targetPhone && adPhone && adPhone === targetPhone) return true;
    return ad.seller_name.trim().toLowerCase() === targetName;
  });
}

const userListings = computed<Listing[]>(() => {
  const usr = selectedUser.value;
  if (!usr) return [];
  return getUserListings(usr);
});

const userListingStats = computed(() => {
  const list = userListings.value;
  return {
    total: list.length,
    active: list.filter((ad) => !ad.user_dismissed_at && ad.status === 'active').length,
    removed: list.filter((ad) => Boolean(ad.user_dismissed_at)).length,
    views: list.reduce((sum, ad) => sum + (ad.views_count || 0), 0),
    likes: list.reduce((sum, ad) => sum + (ad.likes_count || 0), 0)
  };
});

function getUserActionItems(usr: ManagedUser): ActionMenuItem[] {
  const items: ActionMenuItem[] = [];
  if (canWrite.value) {
    items.push({
      key: 'toggle-verify',
      label: usr.is_verified ? 'Cabut Verified' : 'Verifikasi Seller',
      icon: 'ri-shield-check-line',
      tone: usr.is_verified ? 'default' : 'success'
    });
    items.push({
      key: 'edit',
      label: 'Edit',
      icon: 'ri-edit-line'
    });
  }
  if (canDelete.value && usr.id !== authStore.currentUser?.id) {
    items.push({
      key: 'delete',
      label: 'Hapus',
      icon: 'ri-delete-bin-line',
      tone: 'danger'
    });
  }
  return items;
}

function handleUserAction(usr: ManagedUser, key: string): void {
  if (key === 'toggle-verify') {
    updateMutation.mutate({
      id: usr.id,
      body: { is_verified: !usr.is_verified }
    });
  } else if (key === 'edit') {
    openEdit(usr);
  } else if (key === 'delete') {
    deleteTarget.value = usr;
  }
}

function openCreate(): void {
  editingItem.value = null;
  formError.value = '';
  isFormOpen.value = true;
}

function openEdit(item: ManagedUser): void {
  editingItem.value = item;
  formError.value = '';
  isFormOpen.value = true;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}

const userAvatarMap = computed<Record<string, string>>(() => {
  const map: Record<string, string> = {};
  const items = usersQuery.data.value?.items ?? [];
  for (const u of items) {
    const raw = (u as ManagedUser & { avatar_url?: string | null }).avatar_url?.trim();
    if (raw) {
      map[u.id] = raw;
    } else if (u.role_code === 'super_admin') {
      map[u.id] = 'images/avatar/avatar-tamansatwa.svg?v=2';
    }
  }
  return map;
});

function getAvatarSrc(usr: ManagedUser): string | null {
  const url = resolveUserAvatarUrl(usr.avatar_url, usr.role_code);
  return url || null;
}

const kpiItems = computed<KpiCardItem[]>(() => {
  const items = usersQuery.data.value?.items ?? [];
  const total = usersQuery.data.value?.meta.total ?? 0;
  const verifiedCount = items.filter((u) => u.is_verified).length;
  const activeCount = items.filter((u) => u.is_active).length;
  return [
    { label: 'Total Pengguna Terdaftar', value: `${total} Akun`, badge: 'Member' },
    { label: 'Verified Member', value: `${verifiedCount} Akun`, badge: 'Verified' },
    { label: 'Status Akun Aktif', value: `${activeCount} Aktif`, badge: 'Aman' }
  ];
});
</script>

<template>
  <AppShell>
    <AppKpiRow :items="kpiItems" />

    <section class="cms-card">
      <div v-if="selectedUser" class="inline-user-panel">
        <div class="inline-topbar">
          <AppButton variant="secondary" icon="ri-arrow-left-line" @click="selectedUser = null">
            Kembali ke Daftar Pengguna
          </AppButton>
          <div class="row-actions">
            <AppButton
              v-if="canWrite"
              variant="secondary"
              icon="ri-edit-line"
              @click="openEdit(selectedUser)"
            >
              Edit
            </AppButton>
            <AppButton
              v-if="canDelete && selectedUser.id !== authStore.currentUser?.id"
              variant="danger"
              icon="ri-delete-bin-line"
              @click="deleteTarget = selectedUser"
            >
              Hapus
            </AppButton>
          </div>
        </div>

        <div class="user-detail-split">
          <div class="user-detail-main">
            <div class="user-hero-card">
              <AppThumb
                :src="getAvatarSrc(selectedUser)"
                :alt="selectedUser.full_name"
                size="md"
                shape="circle"
                :fit="selectedUser.role_code === 'super_admin' ? 'contain' : 'cover'"
                :fallback-text="getInitials(selectedUser.full_name)"
              />
              <div class="user-hero-info">
                <div class="user-hero-top">
                  <div class="name-row">
                    <h2 class="user-hero-title">{{ selectedUser.full_name }}</h2>
                    <i
                      v-if="selectedUser.is_verified"
                      class="ri-verified-badge-fill verified-icon"
                      title="Verified Member"
                    ></i>
                  </div>
                  <StatusBadge
                    :tone="selectedUser.is_active ? 'success' : 'danger'"
                    :label="selectedUser.is_active ? 'Aktif' : 'Suspended'"
                    plain
                  />
                </div>
                <div class="user-hero-meta">
                  <span
                    class="role-tag"
                    :class="{ 'role-tag--privileged': selectedUser.role_code === 'super_admin' || selectedUser.role_code === 'staff_viewer' }"
                  >
                    {{ selectedUser.role_code }}
                  </span>
                  <span class="sub-text">{{ selectedUser.email }} · {{ selectedUser.city || '-' }}</span>
                </div>
              </div>
              <button
                v-if="canReadAudit"
                type="button"
                class="activity-pill-btn"
                :class="{ 'is-active': showUserActivity }"
                @click="showUserActivity = !showUserActivity"
              >
                <i :class="showUserActivity ? 'ri-user-line' : 'ri-history-line'" aria-hidden="true"></i>
                <span>{{ showUserActivity ? 'Detail Pengguna' : 'View Activity' }}</span>
              </button>
            </div>

            <div v-if="showUserActivity" class="info-box">
              <div class="box-head-row">
                <span class="box-label">Informasi Detail Aktivitas ({{ userActivityLogs.length }})</span>
              </div>
              <div v-if="userActivityQuery.isLoading.value" class="empty-listings">
                Memuat log aktivitas pengguna...
              </div>
              <div v-else-if="userActivityQuery.isError.value" class="empty-listings">
                Gagal memuat log aktivitas.
              </div>
              <div v-else-if="userActivityLogs.length === 0" class="empty-listings">
                Belum ada catatan aktivitas untuk pengguna ini.
              </div>
              <div v-else class="activity-timeline">
                <div v-for="log in userActivityLogs" :key="log.id" class="activity-item">
                  <span class="activity-dot" aria-hidden="true"></span>
                  <div class="activity-body">
                    <div class="activity-top">
                      <strong class="activity-action">{{ log.action }}</strong>
                      <span class="activity-time">{{ formatDateTime(log.created_at) }}</span>
                    </div>
                    <div class="activity-meta">
                      <span>Modul: {{ log.resource_type }}</span>
                      <span v-if="log.resource_id">&bull; ID: {{ log.resource_id }}</span>
                      <span v-if="log.actor_email">&bull; Oleh: {{ log.actor_email }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="info-box">
              <span class="box-label">Informasi Detail Pengguna</span>
              <div class="user-specs-grid">
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-user-line" aria-hidden="true"></i> Nama Lengkap</span>
                  <strong>{{ selectedUser.full_name }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-mail-line" aria-hidden="true"></i> Email</span>
                  <strong>{{ selectedUser.email }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-whatsapp-line" aria-hidden="true"></i> WhatsApp / Telepon</span>
                  <a
                    v-if="selectedUser.phone"
                    :href="buildWaUrl(selectedUser.phone)"
                    target="_blank"
                    rel="noreferrer"
                    class="wa-link"
                  >
                    {{ selectedUser.phone }}
                    <i class="ri-external-link-line" aria-hidden="true"></i>
                  </a>
                  <strong v-else>-</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-map-pin-line" aria-hidden="true"></i> Kota Domisili</span>
                  <strong>{{ selectedUser.city || '-' }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-shield-user-line" aria-hidden="true"></i> Role Akun</span>
                  <strong>{{ formatRoleLabel(selectedUser.role_code) }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-verified-badge-line" aria-hidden="true"></i> Status Verifikasi</span>
                  <strong>{{
                    selectedUser.is_verified
                      ? 'Verified Member'
                      : selectedUser.verification_revoked
                        ? 'Dicabut Admin'
                        : selectedUser.is_profile_complete === false
                          ? 'Belum Lengkap'
                          : 'Standard'
                  }}</strong>
                </div>
                <div v-if="selectedUser.is_profile_complete === false && selectedUser.missing_profile_fields?.length" class="spec-item spec-item--full">
                  <span class="spec-label"><i class="ri-error-warning-line" aria-hidden="true"></i> Data Belum Lengkap</span>
                  <strong>{{ selectedUser.missing_profile_fields.join(', ') }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-calendar-line" aria-hidden="true"></i> Terdaftar Sejak</span>
                  <strong>{{ formatDateTime(selectedUser.created_at) }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-history-line" aria-hidden="true"></i> Terakhir Diperbarui</span>
                  <strong>{{ formatDateTime(selectedUser.updated_at) }}</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-heart-3-line" aria-hidden="true"></i> Favorit Disimpan</span>
                  <strong>{{ selectedUser.favorites?.length ?? 0 }} Item</strong>
                </div>
                <div class="spec-item">
                  <span class="spec-label"><i class="ri-shopping-cart-2-line" aria-hidden="true"></i> Keranjang Aktif</span>
                  <strong>{{ selectedUser.cart?.length ?? 0 }} Item</strong>
                </div>
              </div>
            </div>

            <div class="info-box">
              <div class="box-head-row">
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                  <span class="box-label">Iklan yang Dimiliki ({{ userListings.length }})</span>
                  <span class="user-ad-stat-pill is-active">{{ userListingStats.active }} Aktif</span>
                  <span v-if="userListingStats.removed > 0" class="user-ad-stat-pill is-removed">{{ userListingStats.removed }} Removed</span>
                </div>
                <RouterLink to="/listings" class="listings-link">
                  Kelola di Marketplace <i class="ri-arrow-right-line" aria-hidden="true"></i>
                </RouterLink>
              </div>

              <div v-if="userListingsQuery.isLoading.value" class="empty-listings">
                Memuat daftar iklan...
              </div>
              <div v-else-if="userListings.length === 0" class="empty-listings">
                Pengguna ini belum memiliki iklan di Marketplace.
              </div>
              <div v-else class="user-listings-grid">
                <article
                  v-for="ad in userListings"
                  :key="ad.id"
                  class="user-ad-card"
                  :class="{ 'is-inactive': Boolean(ad.user_dismissed_at) || ad.status === 'rejected' || ad.status === 'sold' }"
                >
                  <div class="user-ad-thumb-wrap">
                    <img
                      v-if="resolveListingImage(ad.image_url)"
                      :src="resolveListingImage(ad.image_url)"
                      :alt="ad.title"
                      class="user-ad-thumb"
                      loading="lazy"
                    />
                    <div v-else class="user-ad-thumb user-ad-thumb--empty">
                      <i class="ri-image-line" aria-hidden="true"></i>
                    </div>
                    <span v-if="ad.user_dismissed_at" class="user-ad-badge is-removed">Removed</span>
                    <span v-else-if="ad.status === 'rejected'" class="user-ad-badge is-rejected">Ditolak</span>
                    <span v-else-if="ad.status === 'pending_review'" class="user-ad-badge is-pending">Pending</span>
                    <span v-else-if="ad.status === 'sold'" class="user-ad-badge is-sold">Sold</span>
                  </div>
                  <strong class="user-ad-title">{{ ad.title }}</strong>
                  <span class="user-ad-price">{{ formatRupiah(ad.price) }}</span>
                </article>
              </div>
            </div>
          </div>

          <aside class="user-detail-aside">
            <div class="info-box">
              <div class="box-head-row">
                <span class="box-label">Lokasi Seller</span>
                <a
                  :href="buildSellerGoogleMapsUrl(selectedUser)"
                  target="_blank"
                  rel="noreferrer"
                  class="maps-link"
                >
                  Buka Maps &rarr;
                </a>
              </div>
              <div class="seller-city-row">
                <i class="ri-map-pin-line" aria-hidden="true"></i>
                <span>{{ selectedUser.city || 'Belum ada lokasi' }}</span>
              </div>
              <p v-if="selectedUser.address" class="sub-text" style="margin: 4px 0 6px;">
                {{ selectedUser.address }}
              </p>
              <p v-if="selectedUser.location_note" class="sub-text" style="margin: 0 0 8px; color: #2eb872;">
                Catatan: {{ selectedUser.location_note }}
              </p>
              <div class="seller-map-wrap">
                <AppMiniMap
                  :lat="resolveUserCoords(selectedUser)[0]"
                  :lng="resolveUserCoords(selectedUser)[1]"
                  :zoom="typeof selectedUser.lat === 'number' ? 16 : 13"
                  height="170px"
                  :label="selectedUser.address || selectedUser.city || 'Lokasi Seller'"
                />
              </div>
            </div>

            <div class="info-box">
              <span class="box-label">Ringkasan Iklan Seller</span>
              <div class="meta-kv">
                <span>Total Iklan</span>
                <strong>{{ userListingStats.total }} Iklan</strong>
              </div>
              <div class="meta-kv">
                <span>Iklan Aktif</span>
                <strong>{{ userListingStats.active }} Aktif</strong>
              </div>
              <div class="meta-kv">
                <span>Iklan Removed</span>
                <strong>{{ userListingStats.removed }} Removed</strong>
              </div>
              <div class="meta-kv">
                <span>Total Views</span>
                <strong>{{ userListingStats.views.toLocaleString('id-ID') }}</strong>
              </div>
              <div class="meta-kv">
                <span>Total Likes</span>
                <strong>{{ userListingStats.likes.toLocaleString('id-ID') }}</strong>
              </div>
            </div>

            <div v-if="canWrite" class="info-box">
              <span class="box-label">Aksi Moderasi Akun</span>
              <div class="mod-actions">
                <AppButton
                  :variant="selectedUser.is_verified ? 'secondary' : 'primary'"
                  icon="ri-shield-check-line"
                  :disabled="!selectedUser.is_verified && selectedUser.is_profile_complete === false"
                  :is-loading="updateMutation.isPending.value"
                  @click="
                    updateMutation.mutate({
                      id: selectedUser.id,
                      body: { is_verified: !selectedUser.is_verified }
                    })
                  "
                >
                  {{ selectedUser.is_verified ? 'Cabut Verified Member' : 'Jadikan Verified Member' }}
                </AppButton>
                <p
                  v-if="!selectedUser.is_verified && selectedUser.is_profile_complete === false && selectedUser.missing_profile_fields?.length"
                  class="mod-hint"
                  style="margin: 4px 0 0; font-size: 12px; color: var(--color-text-muted);"
                >
                  Lengkapi data user dahulu: {{ selectedUser.missing_profile_fields.join(', ') }}.
                </p>
                <AppButton
                  :variant="selectedUser.is_active ? 'danger' : 'primary'"
                  :icon="selectedUser.is_active ? 'ri-forbid-line' : 'ri-check-line'"
                  :is-loading="updateMutation.isPending.value"
                  @click="
                    updateMutation.mutate({
                      id: selectedUser.id,
                      body: { is_active: !selectedUser.is_active }
                    })
                  "
                >
                  {{ selectedUser.is_active ? 'Suspend Akun' : 'Aktifkan Akun' }}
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
            placeholder="Cari nama, email, WhatsApp, atau kota..."
            @input="page = 1"
          />
        </div>

        <div class="filter-sel">
          <AppSelect
            v-model="roleFilter"
            placeholder="Semua Role"
            :options="USER_ROLES"
            @change="page = 1"
          />
        </div>

        <AppButton v-if="canWrite" icon="ri-user-add-line" @click="openCreate">
          New User
        </AppButton>
      </div>

      <div v-if="usersQuery.isLoading.value" class="cms-state-box">Memuat pengguna...</div>
      <div v-else-if="usersQuery.isError.value" class="cms-state-box">
        Gagal memuat daftar pengguna.
      </div>
      <div v-else-if="usersQuery.data.value" class="cms-table-wrap">
        <table class="cms-table">
          <thead>
            <tr>
              <th>Pengguna / Seller</th>
              <th>Kontak &amp; Kota</th>
              <th>Role</th>
              <th>Iklan</th>
              <th>Verifikasi</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="usr in usersQuery.data.value.items" :key="usr.id">
              <td>
                <div class="row-media">
                  <AppThumb
                    :src="getAvatarSrc(usr)"
                    :alt="usr.full_name"
                    size="sm"
                    shape="circle"
                    :fit="usr.role_code === 'super_admin' ? 'contain' : 'cover'"
                    :fallback-text="getInitials(usr.full_name)"
                  />
                  <div>
                    <div class="name-row">
                      <strong>{{ usr.full_name }}</strong>
                      <i
                        v-if="usr.is_verified"
                        class="ri-verified-badge-fill verified-icon"
                        title="Verified Member"
                        aria-label="Verified Member"
                      ></i>
                    </div>
                    <div class="sub-text">{{ usr.email }}</div>
                  </div>
                </div>
              </td>
              <td>
                <strong>{{ usr.phone || '-' }}</strong>
                <div class="sub-text">{{ usr.city || 'Belum ada lokasi' }} &bull; {{ formatDateTime(usr.created_at) }}</div>
              </td>
              <td>
                <span
                  class="role-tag"
                  :class="{ 'role-tag--privileged': usr.role_code === 'super_admin' || usr.role_code === 'staff_viewer' }"
                >
                  {{ usr.role_code }}
                </span>
              </td>
              <td>
                <span class="iklan-count-pill" :class="{ 'has-ads': getUserListings(usr).length > 0 }">
                  {{ getUserListings(usr).length }}
                </span>
              </td>
              <td>
                <StatusBadge
                  :tone="usr.is_verified ? 'success' : usr.verification_revoked ? 'danger' : 'neutral'"
                  :label="
                    usr.is_verified
                      ? 'Verified'
                      : usr.verification_revoked
                        ? 'Dicabut'
                        : usr.is_profile_complete === false
                          ? 'Belum Lengkap'
                          : 'Standard'
                  "
                />
              </td>
              <td>
                <StatusBadge
                  :tone="usr.is_active ? 'success' : 'danger'"
                  :label="usr.is_active ? 'Aktif' : 'Suspended'"
                  plain
                />
              </td>
              <td>
                <div class="row-actions">
                  <AppButton
                    variant="secondary"
                    icon="ri-eye-line"
                    @click="selectedUser = usr"
                  >
                    Detail
                  </AppButton>
                  <AppActionMenu
                    :items="getUserActionItems(usr)"
                    :label="`Aksi untuk ${usr.full_name}`"
                    @select="handleUserAction(usr, $event)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <AppPagination
          v-model:page="page"
          :total-pages="usersQuery.data.value.meta.total_pages"
          :total="usersQuery.data.value.meta.total"
          unit-label="pengguna"
        />
      </div>
      </template>
    </section>

    <UserFormModal
      :is-open="isFormOpen"
      :editing-item="editingItem"
      :is-loading="createMutation.isPending.value || updateMutation.isPending.value"
      :error-message="formError"
      @close="isFormOpen = false"
      @create="(b) => createMutation.mutate(b)"
      @update="(p) => updateMutation.mutate(p)"
      @validation-error="(msg) => (formError = msg)"
    />

    <AppConfirmModal
      :is-open="Boolean(deleteTarget)"
      title="Hapus Akun Pengguna?"
      :description="`Akun '${deleteTarget?.full_name ?? ''}' akan dinonaktifkan secara permanen.`"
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
  width: 180px;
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

.role-tag {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.role-tag--privileged {
  color: var(--accent-bright);
}

.iklan-count-pill {
  display: inline-flex;
  align-items: center;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  white-space: nowrap;
}

.iklan-count-pill.has-ads {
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

.inline-user-panel {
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

.user-detail-split {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(260px, 0.9fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 960px) {
  .user-detail-split {
    grid-template-columns: 1fr;
  }
}

.user-detail-main,
.user-detail-aside {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.user-hero-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 14px 18px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
}

.user-hero-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding-right: 120px;
}

.activity-pill-btn {
  position: absolute;
  right: 12px;
  bottom: 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-default);
  background: transparent;
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}

.activity-pill-btn:hover,
.activity-pill-btn.is-active {
  border-color: var(--accent-border);
  color: var(--accent-bright);
  background: var(--accent-soft);
}

.activity-timeline {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 360px;
  overflow-y: auto;
  padding-right: 4px;
}

.activity-item {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
}

.activity-dot {
  width: 8px;
  height: 8px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--accent-bright);
  flex-shrink: 0;
}

.activity-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.activity-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.activity-action {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.activity-time {
  font-size: 11px;
  color: var(--text-muted);
}

.activity-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 11.5px;
  color: var(--text-secondary);
}

.user-hero-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.user-hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.user-hero-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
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

.box-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.box-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.listings-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-bright);
  text-decoration: none;
}

.listings-link:hover {
  text-decoration: underline;
}

.user-specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (max-width: 600px) {
  .user-specs-grid {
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

.wa-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--accent-bright);
  text-decoration: none;
}

.wa-link:hover {
  text-decoration: underline;
}

.empty-listings {
  padding: 16px;
  text-align: center;
  font-size: 12.5px;
  color: var(--text-secondary);
  background: var(--surface-elevated);
  border-radius: var(--radius-sm);
}

.user-listings-grid {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: calc((100% - 40px) / 6);
  gap: 8px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding-bottom: 4px;
}

@media (max-width: 720px) {
  .user-listings-grid {
    grid-auto-columns: calc((100% - 24px) / 4.25);
  }
}

.user-ad-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 7px;
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  scroll-snap-align: start;
  min-width: 0;
}

.user-ad-thumb-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 6px;
  overflow: hidden;
  background: var(--bg-canvas);
}

.user-ad-card.is-inactive .user-ad-thumb {
  filter: grayscale(100%);
  opacity: 0.72;
}

.user-ad-badge {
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

.user-ad-badge.is-removed {
  background: rgba(17, 24, 39, 0.85);
  border: 1px solid rgba(156, 163, 175, 0.5);
  color: #e5e7eb;
}

.user-ad-badge.is-rejected {
  background: rgba(220, 38, 38, 0.9);
  border: 1px solid rgba(252, 165, 165, 0.55);
  color: #ffffff;
}

.user-ad-badge.is-pending {
  background: rgba(245, 158, 11, 0.9);
  color: #111827;
}

.user-ad-badge.is-sold {
  background: rgba(59, 130, 246, 0.88);
  color: #ffffff;
}

.user-ad-stat-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  line-height: 1.4;
}

.user-ad-stat-pill.is-active {
  background: rgba(46, 184, 114, 0.14);
  color: #2eb872;
}

.user-ad-stat-pill.is-removed {
  background: rgba(156, 163, 175, 0.14);
  color: #9ca3af;
}

.user-ad-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.user-ad-thumb--empty {
  display: grid;
  place-items: center;
  color: var(--text-muted);
  font-size: 16px;
}

.user-ad-title {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--text-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.6em;
}

.user-ad-price {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--accent-bright);
}

.meta-kv {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border-subtle);
}

.meta-kv:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.meta-kv span {
  color: var(--text-secondary);
}

.meta-kv strong {
  color: var(--text-primary);
}

.mod-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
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

.seller-city-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-primary);
}

.seller-city-row i {
  color: var(--accent-bright);
  font-size: 14px;
}

.seller-map-wrap {
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.seller-map-frame {
  width: 100%;
  height: 170px;
  border: 0;
  display: block;
}
</style>
