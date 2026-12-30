<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useQuery } from '@tanstack/vue-query';
import type { PermissionCode } from '@tamansatwa/shared';
import { fetchDashboardSummaryApi } from '@/shared/api/cms.api';
import { checkCmsSummarySound } from '@/shared/lib/notif-sound';
import { useAuthStore } from '@/shared/stores/auth.store';
import { useThemeStore } from '@/shared/stores/theme.store';
import AppSidebarPromo from './AppSidebarPromo.vue';
import AppTopbar from './AppTopbar.vue';

defineProps<{
  pageTitle?: string;
}>();

const route = useRoute();
const authStore = useAuthStore();
const themeStore = useThemeStore();

const isSidebarCollapsed = ref(false);
const isPromoVisible = ref(true);

type GeoGateState = 'checking' | 'granted' | 'prompt' | 'denied' | 'insecure';
const geoGateState = ref<GeoGateState>('checking');
const isRequestingGeo = ref(false);
const geoGateError = ref('');
const geoGateTimedOut = ref(false);

async function checkCmsGeoPermission(): Promise<void> {
  if (typeof window === 'undefined' || !navigator.geolocation) {
    geoGateState.value = 'granted';
    return;
  }
  try {
    if (sessionStorage.getItem('cms:geoGateSkipped') === '1') {
      geoGateState.value = 'granted';
      return;
    }
  } catch {
    // ignore
  }
  if (window.isSecureContext === false) {
    geoGateState.value = 'insecure';
    return;
  }
  try {
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      const status = await navigator.permissions.query({ name: 'geolocation' });
      geoGateState.value = status.state === 'granted' ? 'granted' : status.state === 'denied' ? 'denied' : 'prompt';
      status.onchange = () => {
        geoGateState.value = status.state === 'granted' ? 'granted' : status.state === 'denied' ? 'denied' : 'prompt';
        if (status.state === 'granted') {
          isRequestingGeo.value = false;
          geoGateError.value = '';
        }
      };
      return;
    }
  } catch {
    // Fallback to prompt
  }
  geoGateState.value = 'prompt';
}

function requestCmsGeoPermission(): void {
  if (!navigator.geolocation || isRequestingGeo.value) return;
  geoGateError.value = '';
  isRequestingGeo.value = true;

  let settled = false;
  const hardTimer = setTimeout(() => {
    if (settled) return;
    settled = true;
    isRequestingGeo.value = false;
    geoGateTimedOut.value = true;
    geoGateError.value =
      'Prompt lokasi tidak merespons. Cek ikon (i) di sebelah kiri URL → Location: Allow, dan pastikan Location Services aktif untuk Google Chrome di System Settings Mac.';
  }, 5500);

  navigator.geolocation.getCurrentPosition(
    () => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      isRequestingGeo.value = false;
      geoGateError.value = '';
      geoGateState.value = 'granted';
    },
    (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      isRequestingGeo.value = false;
      if (err.code === err.PERMISSION_DENIED) {
        geoGateState.value = 'denied';
        geoGateError.value = 'Izin lokasi ditolak. Aktifkan Location: Allow di ikon sebelah kiri URL lalu coba lagi.';
      } else {
        geoGateTimedOut.value = true;
        geoGateError.value =
          'Perangkat tidak dapat mengunci lokasi (cek Location Services untuk Chrome di System Settings Mac).';
      }
    },
    { enableHighAccuracy: false, timeout: 5000, maximumAge: 60_000 }
  );
}

function skipCmsGeoGate(): void {
  try {
    sessionStorage.setItem('cms:geoGateSkipped', '1');
  } catch {
    // ignore
  }
  geoGateState.value = 'granted';
}

void checkCmsGeoPermission();

const openGroups = reactive({
  main: true,
  features: true,
  tools: true
});

interface NavItem {
  to: string;
  label: string;
  icon: string;
  permission: PermissionCode;
}

const MAIN_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'ri-home-5-fill', permission: 'dashboard:read' },
  { to: '/chats', label: 'Chat Pembeli', icon: 'ri-chat-3-line', permission: 'chats:read' },
  { to: '/products', label: 'Produk Toko', icon: 'ri-store-line', permission: 'products:read' },
  { to: '/orders', label: 'Pesanan Toko', icon: 'ri-shopping-basket-line', permission: 'orders:read' },
  { to: '/escrows', label: 'Transaksi Rekber', icon: 'ri-shield-check-line', permission: 'escrows:read' },
  { to: '/listings', label: 'Marketplace', icon: 'ri-baidu-line', permission: 'listings:read' }
];

const FEATURE_ITEMS: NavItem[] = [
  { to: '/reports', label: 'Laporan & CS', icon: 'ri-customer-service-2-line', permission: 'reports:read' },
  { to: '/users', label: 'User & Seller', icon: 'ri-user-star-line', permission: 'users:read' },
  { to: '/petspots', label: 'Pet Spot & Bisnis', icon: 'ri-map-pin-2-line', permission: 'petspots:read' },
  { to: '/events', label: 'Event & Expo', icon: 'ri-calendar-event-line', permission: 'events:read' },
  { to: '/articles', label: 'Artikel & Berita', icon: 'ri-article-line', permission: 'events:read' },
  { to: '/banners', label: 'Banner Promo', icon: 'ri-image-2-line', permission: 'banners:read' },
  { to: '/notifications', label: 'Notifikasi', icon: 'ri-notification-3-line', permission: 'notifications:read' },
  { to: '/media', label: 'Media Library', icon: 'ri-image-2-line', permission: 'events:read' },
  { to: '/categories', label: 'Master Kategori', icon: 'ri-price-tag-3-line', permission: 'categories:read' }
];

const TOOL_ITEMS: NavItem[] = [
  { to: '/settings', label: 'Pengaturan Toko', icon: 'ri-store-3-line', permission: 'settings:read' },
  { to: '/audit-logs', label: 'Audit Log', icon: 'ri-history-line', permission: 'audit:read' }
];

const visibleMain = computed(() =>
  MAIN_ITEMS.filter((i) => authStore.hasPermission(i.permission)).map((item) =>
    item.to === '/orders' ? { ...item, icon: 'ri-shopping-basket-line' } : item
  )
);
const visibleFeatures = computed(() =>
  FEATURE_ITEMS.filter((i) => authStore.hasPermission(i.permission))
);
const visibleTools = computed(() =>
  TOOL_ITEMS.filter((i) => authStore.hasPermission(i.permission))
);

const summaryQuery = useQuery({
  queryKey: ['dashboard', 'summary'],
  queryFn: () => fetchDashboardSummaryApi(),
  enabled: computed(() => authStore.hasPermission('dashboard:read')),
  refetchInterval: 5_000,
  refetchIntervalInBackground: true
});

const USERS_SEEN_KEY = 'cms:usersSeenTotal';
const seenTotalUsers = ref<number | null>(
  (() => {
    try {
      const raw = localStorage.getItem(USERS_SEEN_KEY);
      if (raw === null) return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  })()
);

function markUsersSeen(total: number | undefined): void {
  if (typeof total !== 'number' || !Number.isFinite(total)) return;
  seenTotalUsers.value = total;
  try {
    localStorage.setItem(USERS_SEEN_KEY, String(total));
  } catch {
    // ignore storage errors
  }
}

watch(
  [() => route.path, () => summaryQuery.data.value],
  ([currentPath, summary]) => {
    if (summary) {
      checkCmsSummarySound(summary);
      if (currentPath === '/users') {
        markUsersSeen(summary.total_users);
      }
    }
  },
  { immediate: true }
);

function itemBadge(path: string): number {
  const s = summaryQuery.data.value;
  if (!s) return 0;
  const unseenUsers =
    route.path === '/users'
      ? 0
      : seenTotalUsers.value !== null
        ? Math.max(0, (s.total_users ?? 0) - seenTotalUsers.value)
        : (s.new_users ?? 0);
  const map: Record<string, number> = {
    '/chats': s.unread_chats ?? 0,
    '/products': s.low_stock_products ?? 0,
    '/orders': s.pending_orders ?? 0,
    '/escrows': s.pending_escrows ?? 0,
    '/listings': s.pending_listings ?? 0,
    '/users': unseenUsers,
    '/petspots': s.pending_petspots ?? 0,
    '/banners': s.expiring_banners ?? 0,
    '/reports': s.open_reports ?? 0
  };
  return map[path] ?? 0;
}

function itemBadgeClass(path: string): string {
  const s = summaryQuery.data.value;
  if (path === '/listings' || path === '/petspots' || path === '/banners') return 'nx-nav-badge--warning';
  if (path === '/reports') return 'nx-nav-badge--danger';
  if (path === '/products' && s) {
    if ((s.out_of_stock_products ?? 0) > 0) return 'nx-nav-badge--danger';
    if ((s.low_stock_products ?? 0) > 0) return 'nx-nav-badge--warning';
  }
  return '';
}

function itemBadgeTitle(path: string): string | undefined {
  const s = summaryQuery.data.value;
  if (!s) return undefined;
  if (path === '/products') {
    const empty = s.out_of_stock_products ?? 0;
    const lowOnly = Math.max(0, (s.low_stock_products ?? 0) - empty);
    if (empty > 0 && lowOnly > 0) return `${empty} produk habis · ${lowOnly} perlu restock`;
    if (empty > 0) return `${empty} produk habis (stok 0)`;
    if (lowOnly > 0) return `${lowOnly} produk perlu restock (stok ≤ 5)`;
  }
  if (path === '/petspots' && (s.pending_petspots ?? 0) > 0) {
    return `${s.pending_petspots} pengajuan Pet Spot menunggu review`;
  }
  if (path === '/banners' && (s.expiring_banners ?? 0) > 0) {
    return `${s.expiring_banners} banner aktif hampir / sudah berakhir (≤ 2 hari)`;
  }
  if (path === '/reports' && (s.open_reports ?? 0) > 0) {
    return `${s.open_reports} laporan / keluhan CS perlu ditangani`;
  }
  return undefined;
}

const resolvedTitle = computed(() => {
  const map: Record<string, string> = {
    '/dashboard': 'Dashboard Eksekutif',
    '/products': 'Daftar Semua Produk Toko',
    '/orders': 'Transaksi Pesanan Toko',
    '/escrows': 'Transaksi Rekber (Escrow)',
    '/listings': 'Moderasi Marketplace',
    '/petspots': 'Pet Spot & Pengajuan Bisnis',
    '/events': 'Event & Expo Satwa',
    '/articles': 'Artikel & Berita',
    '/media': 'Media Library',
    '/users': 'Manajemen Pengguna',
    '/categories': 'Master Kategori & Subkategori',
    '/banners': 'Banner & Promo Beranda',
    '/notifications': 'Broadcast Notifikasi',
    '/reports': 'Laporan Iklan & Tiket CS',
    '/chats': 'Percakapan Pembeli & Penjual',
    '/settings': 'Pengaturan Toko, Pembayaran & Ongkir',
    '/audit-logs': 'Audit Log',
    '/forbidden': 'Akses Dibatasi'
  };
  return map[route.path] ?? 'Dashboard';
});

const sidebarLogoSrc = computed(() => {
  if (isSidebarCollapsed.value) {
    return '/logo-mark.svg';
  }
  return themeStore.mode === 'light'
    ? '/logo-tamansatwa-light.svg'
    : '/logo-tamansatwa.svg';
});
</script>

<template>
  <div class="nx-frame" :class="{ 'is-collapsed': isSidebarCollapsed }">
    <aside class="nx-sidebar">
      <div class="nx-sidebar__top">
        <RouterLink to="/dashboard" class="nx-logo" aria-label="TAMANSATWA CMS">
          <img :src="sidebarLogoSrc" alt="TAMANSATWA" class="nx-logo__img" />
        </RouterLink>
        <button
          type="button"
          class="nx-collapse-btn"
          aria-label="Toggle sidebar"
          @click="isSidebarCollapsed = !isSidebarCollapsed"
        >
          <i class="ri-arrow-left-s-line" aria-hidden="true"></i>
        </button>
      </div>

      <div class="nx-sidebar__scroll">
        <!-- MAIN GROUP -->
        <div class="nx-group">
          <button v-if="!isSidebarCollapsed" type="button" class="nx-group__head" @click="openGroups.main = !openGroups.main">
            <span>MAIN</span>
            <i class="ri-arrow-down-s-line" :class="{ 'is-closed': !openGroups.main }" aria-hidden="true"></i>
          </button>
          <ul v-show="openGroups.main || isSidebarCollapsed" class="nx-tree">
            <li v-for="item in visibleMain" :key="item.label" class="nx-tree__item">
              <RouterLink
                :to="item.to"
                :title="isSidebarCollapsed ? item.label : undefined"
                class="nx-nav-link"
                :class="{ 'is-active': route.path === item.to }"
              >
                <i :class="item.icon" aria-hidden="true"></i>
                <span>{{ item.label }}</span>
                <span
                  v-if="itemBadge(item.to) > 0"
                  class="nx-nav-badge"
                  :class="itemBadgeClass(item.to)"
                  :title="itemBadgeTitle(item.to)"
                >{{ itemBadge(item.to) }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>

        <!-- FEATURES GROUP -->
        <div v-if="visibleFeatures.length" class="nx-group">
          <button v-if="!isSidebarCollapsed" type="button" class="nx-group__head" @click="openGroups.features = !openGroups.features">
            <span>FEATURES</span>
            <i class="ri-arrow-down-s-line" :class="{ 'is-closed': !openGroups.features }" aria-hidden="true"></i>
          </button>
          <ul v-show="openGroups.features || isSidebarCollapsed" class="nx-tree">
            <li v-for="item in visibleFeatures" :key="item.label" class="nx-tree__item">
              <RouterLink
                :to="item.to"
                :title="isSidebarCollapsed ? item.label : undefined"
                class="nx-nav-link"
                :class="{ 'is-active': route.path === item.to }"
              >
                <i :class="item.icon" aria-hidden="true"></i>
                <span>{{ item.label }}</span>
                <span
                  v-if="itemBadge(item.to) > 0"
                  class="nx-nav-badge"
                  :class="itemBadgeClass(item.to)"
                  :title="itemBadgeTitle(item.to)"
                >{{ itemBadge(item.to) }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>

        <!-- TOOLS GROUP -->
        <div class="nx-group">
          <button v-if="!isSidebarCollapsed" type="button" class="nx-group__head" @click="openGroups.tools = !openGroups.tools">
            <span>TOOLS</span>
            <i class="ri-arrow-down-s-line" :class="{ 'is-closed': !openGroups.tools }" aria-hidden="true"></i>
          </button>
          <ul v-show="openGroups.tools || isSidebarCollapsed" class="nx-tree">
            <li v-for="item in visibleTools" :key="item.label" class="nx-tree__item">
              <RouterLink
                :to="item.to"
                :title="isSidebarCollapsed ? item.label : undefined"
                class="nx-nav-link"
                :class="{ 'is-active': route.path === item.to }"
              >
                <i :class="item.icon" aria-hidden="true"></i>
                <span>{{ item.label }}</span>
              </RouterLink>
            </li>
            <li class="nx-tree__item">
              <a
                href="/v1/docs"
                target="_blank"
                rel="noreferrer"
                :title="isSidebarCollapsed ? 'API Swagger' : undefined"
                class="nx-nav-link"
              >
                <i class="ri-question-line" aria-hidden="true"></i>
                <span>API Swagger</span>
              </a>
            </li>
          </ul>
        </div>
      </div>

      <!-- BOTTOM STORE CARD (matching reference Upgrade Pro card) -->
      <AppSidebarPromo
        v-if="isPromoVisible && !isSidebarCollapsed"
        @close="isPromoVisible = false"
      />
    </aside>

    <div class="nx-workspace">
      <AppTopbar :title="pageTitle ?? resolvedTitle">
        <template v-if="$slots['topbar-actions']" #topbar-actions>
          <slot name="topbar-actions" />
        </template>
      </AppTopbar>

      <main class="nx-content">
        <slot />
      </main>
    </div>

    <Teleport to="body">
      <div
        v-if="geoGateState === 'prompt' || geoGateState === 'denied' || geoGateState === 'insecure'"
        class="nx-geo-gate"
        role="dialog"
        aria-modal="true"
        aria-label="Wajib Izin Lokasi"
      >
        <div class="nx-geo-gate__card">
          <div class="nx-geo-gate__icon">
            <i class="ri-map-pin-user-line" aria-hidden="true"></i>
          </div>
          <h3 class="nx-geo-gate__title">Izin Lokasi Diperlukan</h3>
          <p v-if="geoGateState === 'insecure'" class="nx-geo-gate__desc">
            Akses lokasi browser hanya aktif pada koneksi <strong>HTTPS</strong> atau <strong>http://localhost:5173</strong>. Silakan buka CMS melalui localhost/HTTPS agar fitur lokasi berjalan akurat.
          </p>
          <p v-else-if="geoGateState === 'denied'" class="nx-geo-gate__desc">
            Akses lokasi saat ini <strong>diblokir</strong> di browser. Klik ikon pengaturan di sebelah kiri alamat URL → pilih <strong>Location: Allow</strong> (dan pastikan Location Services aktif di perangkat), lalu klik tombol di bawah.
          </p>
          <p v-else class="nx-geo-gate__desc">
            CMS TAMANSATWA mewajibkan izin lokasi browser untuk memastikan titik koordinat toko, Pet Spot, dan pengiriman selalu akurat.
          </p>
          <p v-if="geoGateError" class="nx-geo-gate__err">{{ geoGateError }}</p>
          <div class="nx-geo-gate__actions">
            <button
              v-if="geoGateState === 'prompt'"
              type="button"
              class="nx-geo-gate__btn"
              :disabled="isRequestingGeo"
              @click="requestCmsGeoPermission"
            >
              <i class="ri-crosshair-2-line" aria-hidden="true"></i>
              <span>{{ isRequestingGeo ? 'Meminta Izin...' : 'Izinkan Lokasi Sekarang' }}</span>
            </button>
            <button
              v-else-if="geoGateState === 'denied'"
              type="button"
              class="nx-geo-gate__btn"
              :disabled="isRequestingGeo"
              @click="requestCmsGeoPermission"
            >
              <i class="ri-refresh-line" aria-hidden="true"></i>
              <span>Saya Sudah Izinkan, Cek Ulang</span>
            </button>
            <button
              v-if="geoGateTimedOut || geoGateState === 'insecure'"
              type="button"
              class="nx-geo-gate__skip"
              @click="skipCmsGeoGate"
            >
              Lanjutkan Sementara (Tanpa GPS)
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.nx-frame {
  display: grid;
  grid-template-columns: 234px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  height: 100dvh;
  max-height: 100dvh;
  overflow: hidden;
  background: var(--bg-canvas);
  padding: 10px;
  gap: 14px;
}

.nx-frame.is-collapsed {
  grid-template-columns: 75px minmax(0, 1fr);
}

.nx-sidebar {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--surface-sidebar);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xl);
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.nx-sidebar__top {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 4px 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.is-collapsed .nx-sidebar__top {
  flex-direction: column;
  padding: 2px 0 10px;
}

.nx-logo {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}

.nx-logo__img {
  display: block;
  height: 20px;
  width: auto;
  max-width: 146px;
}

.is-collapsed .nx-logo__img {
  height: 22px;
  max-width: 24px;
}

.nx-collapse-btn {
  background: transparent;
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  width: 28px;
  height: 28px;
  border-radius: var(--radius-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.is-collapsed .nx-collapse-btn i { transform: rotate(180deg); }

.nx-sidebar__scroll {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  scrollbar-width: none;
}

.nx-sidebar__scroll::-webkit-scrollbar {
  display: none;
}

.nx-group__head {
  width: 100%;
  background: transparent;
  border: 0;
  padding: 0 4px;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--text-tertiary);
  cursor: pointer;
}

.nx-group__head i {
  font-size: 14px;
  transition: transform var(--transition-fast);
}

.nx-group__head i.is-closed {
  transform: rotate(-90deg);
}

.nx-tree {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nx-nav-link {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 36px;
  padding: 0 12px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 12.5px;
  font-weight: 500;
  border: 1px solid transparent;
  transition: color var(--transition-fast), background var(--transition-fast);
}

.nx-nav-link i {
  font-size: 15px;
}

.nx-nav-badge {
  margin-left: auto;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 10.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.nx-nav-badge--warning {
  background: rgba(245, 158, 11, 0.16);
  border-color: rgba(245, 158, 11, 0.42);
  color: #f59e0b;
}

.nx-nav-badge--danger {
  background: rgba(239, 68, 68, 0.16);
  border-color: rgba(239, 68, 68, 0.45);
  color: #ef4444;
}

.nx-nav-link:hover {
  color: var(--text-primary);
  background: var(--surface-elevated);
}

.nx-nav-link.is-active {
  background: var(--grad-nav-active);
  border-color: var(--accent-border);
  color: var(--text-primary);
  font-weight: 600;
}

.nx-nav-link.is-active i {
  color: var(--accent-bright);
}

.is-collapsed .nx-tree {
  align-items: center;
  gap: 15px;
}

.is-collapsed .nx-tree__item {
  width: 45px;
  height: 45px;
}

.is-collapsed .nx-nav-link {
  width: 45px;
  height: 45px;
  justify-content: center;
  padding: 0;
}

.is-collapsed .nx-nav-link i {
  font-size: 18px;
}

.is-collapsed .nx-nav-link span {
  display: none;
}

.nx-workspace {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}

.nx-content {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 4px;
  padding-bottom: 12px;
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
}

@media (max-width: 960px) {
  .nx-frame {
    grid-template-columns: 1fr;
    grid-template-rows: auto minmax(0, 1fr);
  }

  .nx-sidebar {
    height: auto;
  }
}

.nx-geo-gate {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: rgba(6, 9, 13, 0.86);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.nx-geo-gate__card {
  width: min(420px, 100%);
  background: #13171b;
  border: 1px solid rgba(46, 184, 114, 0.35);
  border-radius: 18px;
  padding: 26px 22px;
  text-align: center;
  color: #f8fafc;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
}

.nx-geo-gate__icon {
  width: 56px;
  height: 56px;
  margin: 0 auto 14px;
  border-radius: 50%;
  background: rgba(46, 184, 114, 0.16);
  border: 1px solid rgba(46, 184, 114, 0.4);
  color: #2eb872;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 25px;
}

.nx-geo-gate__title {
  margin: 0 0 8px;
  font-size: 17px;
  font-weight: 700;
  color: #ffffff;
}

.nx-geo-gate__desc {
  margin: 0 0 18px;
  font-size: 13px;
  line-height: 1.55;
  color: #cbd5e1;
}

.nx-geo-gate__actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  justify-content: center;
}

.nx-geo-gate__err {
  margin: -6px 0 14px;
  padding: 9px 11px;
  border-radius: 10px;
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 12px;
  line-height: 1.45;
  text-align: left;
}

.nx-geo-gate__skip {
  width: 100%;
  padding: 9px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: #94a3b8;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}

.nx-geo-gate__skip:hover {
  color: #f8fafc;
  border-color: rgba(255, 255, 255, 0.3);
}

.nx-geo-gate__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 12px 18px;
  border-radius: 999px;
  border: 0;
  background: #2eb872;
  color: #052e16;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
}

.nx-geo-gate__btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
</style>
