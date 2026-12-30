<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuery } from '@tanstack/vue-query';
import type { OrderStatus } from '@tamansatwa/shared';
import { fetchDashboardSummaryApi, fetchOrdersApi } from '@/shared/api/cms.api';
import AppButton from '@/shared/components/AppButton.vue';
import AppShell from '@/shared/components/AppShell.vue';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatDateTime, formatRupiah } from '@/shared/lib/format';
import { useUserAvatarLookup } from '@/shared/lib/user-avatars';
import DashboardCashFlowCard from './DashboardCashFlowCard.vue';
import DashboardRightRail from './DashboardRightRail.vue';

const router = useRouter();
const tableSearch = ref('');
const { findUserAvatar } = useUserAvatarLookup();

function getCurrentMonthIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const selectedMonth = ref(getCurrentMonthIso());

const summaryQuery = useQuery({
  queryKey: computed(() => ['dashboard', 'summary', selectedMonth.value]),
  queryFn: () => fetchDashboardSummaryApi(selectedMonth.value)
});

const recentOrdersQuery = useQuery({
  queryKey: computed(() => ['orders', 'dashboard-table', { q: tableSearch.value }]),
  queryFn: () =>
    fetchOrdersApi({
      page: 1,
      page_size: 6,
      q: tableSearch.value || undefined
    })
});

function statusTone(st: OrderStatus): 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral' {
  if (st === 'completed') return 'success';
  if (st === 'cancelled') return 'danger';
  if (st === 'waiting_verification') return 'warning';
  if (st === 'pending_payment') return 'neutral';
  if (st === 'shipped') return 'purple';
  return 'info';
}

function statusLabel(st: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    pending_payment: 'Pending',
    waiting_verification: 'Verifikasi',
    processing: 'Processed',
    shipped: 'Shipped',
    completed: 'Received',
    cancelled: 'Failed'
  };
  return map[st];
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((s) => s.charAt(0).toUpperCase())
    .join('');
}

function exportOrdersCsv(): void {
  const rows = recentOrdersQuery.data.value?.items ?? [];
  const header = ['Order Code,Recipient,Phone,Total,Payment,Status'];
  const lines = rows.map(
    (r) =>
      `${r.order_code},"${r.recipient_name}",${r.recipient_phone},${r.grand_total},${r.payment_method},${r.status}`
  );
  const blob = new Blob([header.concat(lines).join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tamansatwa-orders.csv';
  link.click();
  URL.revokeObjectURL(url);
}

const promoCtr = computed(() => {
  const imp = summaryQuery.data.value?.promo_impressions ?? 0;
  const clk = summaryQuery.data.value?.promo_clicks ?? 0;
  if (!imp) return '0%';
  return `${Math.round((clk / imp) * 1000) / 10}%`;
});

const moderationQueueCount = computed(() => {
  const s = summaryQuery.data.value;
  if (!s) return 0;
  return (s.pending_listings ?? 0) + (s.pending_petspots ?? 0) + (s.open_reports ?? 0) + (s.unread_chats ?? 0);
});
</script>

<template>
  <AppShell page-title="Dashboard Eksekutif">
    <div class="dash-grid">
      <div class="dash-main">
        <!-- Top Action Pills Row -->
        <div class="dash-actions">
          <AppButton variant="secondary" icon="ri-settings-4-line" @click="router.push('/products')">
            Kelola Katalog
          </AppButton>
          <AppButton variant="secondary" icon="ri-download-2-line" @click="exportOrdersCsv">
            Export
          </AppButton>
          <AppButton icon="ri-add-line" @click="router.push('/products')">
            New Produk
          </AppButton>
        </div>

        <!-- 3 KPI Cards with real DB badges -->
        <div class="kpi-row">
          <article class="kpi-card">
            <span class="kpi-card__label">Revenue Bulan Ini</span>
            <div class="kpi-card__bottom">
              <strong class="kpi-card__val">
                {{ formatRupiah(summaryQuery.data.value?.current_month_revenue ?? 0) }}
              </strong>
              <span class="kpi-badge">{{ summaryQuery.data.value?.current_month_orders ?? 0 }} transaksi</span>
            </div>
          </article>

          <article class="kpi-card">
            <span class="kpi-card__label">Pesanan Toko</span>
            <div class="kpi-card__bottom">
              <strong class="kpi-card__val">
                {{ summaryQuery.data.value?.total_orders ?? 0 }} Order
              </strong>
              <span class="kpi-badge kpi-badge--info">{{ summaryQuery.data.value?.pending_orders ?? 0 }} diproses</span>
            </div>
          </article>

          <article class="kpi-card">
            <span class="kpi-card__label">Produk &amp; Iklan Aktif</span>
            <div class="kpi-card__bottom">
              <strong class="kpi-card__val">
                {{
                  (summaryQuery.data.value?.active_products ?? 0) +
                  (summaryQuery.data.value?.active_listings ?? 0)
                }}
                Item
              </strong>
              <span
                class="kpi-badge"
                :class="(summaryQuery.data.value?.low_stock_products ?? 0) > 0 ? 'kpi-badge--warning' : ''"
              >
                {{ summaryQuery.data.value?.low_stock_products ?? 0 }} restock
              </span>
            </div>
          </article>
        </div>

        <!-- Secondary Rich KPI Row (Users, Rekber, Paid Promo, Moderation) -->
        <div class="kpi-row kpi-row--four">
          <article class="kpi-card kpi-card--clickable" @click="router.push('/users')">
            <span class="kpi-card__label">Pengguna Terdaftar</span>
            <div class="kpi-card__bottom">
              <strong class="kpi-card__val kpi-card__val--sm">
                {{ summaryQuery.data.value?.total_users ?? 0 }} User
              </strong>
              <span class="kpi-badge kpi-badge--teal">{{ summaryQuery.data.value?.verified_users ?? 0 }} verified</span>
            </div>
          </article>

          <article class="kpi-card kpi-card--clickable" @click="router.push('/escrows')">
            <span class="kpi-card__label">Dana Rekber &amp; Fee</span>
            <div class="kpi-card__bottom">
              <strong class="kpi-card__val kpi-card__val--sm">
                {{ formatRupiah(summaryQuery.data.value?.escrow_holding_amount ?? 0) }}
              </strong>
              <span class="kpi-badge">Fee {{ formatRupiah(summaryQuery.data.value?.escrow_fee_earned ?? 0) }}</span>
            </div>
          </article>

          <article class="kpi-card kpi-card--clickable" @click="router.push('/banners')">
            <span class="kpi-card__label">Performa Paid Promo</span>
            <div class="kpi-card__bottom">
              <strong class="kpi-card__val kpi-card__val--sm">
                {{ (summaryQuery.data.value?.promo_impressions ?? 0).toLocaleString('id-ID') }} Views
              </strong>
              <span class="kpi-badge kpi-badge--purple">CTR {{ promoCtr }}</span>
            </div>
          </article>

          <article class="kpi-card kpi-card--clickable" @click="router.push('/reports')">
            <span class="kpi-card__label">Antrean Moderasi &amp; CS</span>
            <div class="kpi-card__bottom">
              <strong class="kpi-card__val kpi-card__val--sm">
                {{ moderationQueueCount }} Antrean
              </strong>
              <span
                class="kpi-badge"
                :class="moderationQueueCount > 0 ? 'kpi-badge--warning' : ''"
              >
                {{ summaryQuery.data.value?.open_reports ?? 0 }} tiket · {{ summaryQuery.data.value?.unread_chats ?? 0 }} chat
              </span>
            </div>
          </article>
        </div>

        <!-- Transactions Table Card -->
        <section class="cms-card dash-orders-card">
          <div class="cms-toolbar">
            <div class="toolbar-left">
              <strong class="table-card-title">Transaksi Toko Terbaru</strong>
            </div>

            <div class="toolbar-right">
              <div class="cms-search-box">
                <i class="ri-search-line" aria-hidden="true"></i>
                <input
                  v-model="tableSearch"
                  type="search"
                  placeholder="Search Anything..."
                />
              </div>
              <AppButton variant="secondary" icon="ri-download-2-line" @click="exportOrdersCsv">
                Export
              </AppButton>
              <AppButton variant="secondary" icon="ri-arrow-right-up-line" @click="router.push('/orders')">
                Semua
              </AppButton>
            </div>
          </div>

          <div v-if="recentOrdersQuery.isLoading.value" class="cms-state-box">
            Memuat transaksi terbaru...
          </div>
          <div
            v-else-if="recentOrdersQuery.data.value && recentOrdersQuery.data.value.items.length"
            class="cms-table-wrap"
          >
            <table class="cms-table">
              <thead>
                <tr>
                  <th style="width: 34px"><input type="checkbox" aria-label="Pilih semua" /></th>
                  <th>Payment ID</th>
                  <th>User</th>
                  <th>Total Amount</th>
                  <th>Payment Period</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="ord in recentOrdersQuery.data.value.items" :key="ord.id">
                  <td><input type="checkbox" :aria-label="`Pilih ${ord.order_code}`" /></td>
                  <td class="id-cell">{{ ord.order_code }}</td>
                  <td>
                    <div class="user-cell">
                      <img
                        v-if="findUserAvatar({ name: ord.recipient_name, phone: ord.recipient_phone })"
                        :src="findUserAvatar({ name: ord.recipient_name, phone: ord.recipient_phone })"
                        :alt="ord.recipient_name"
                        class="user-avatar user-avatar--img"
                      />
                      <span v-else class="user-avatar">{{ initialsOf(ord.recipient_name) }}</span>
                      <span>{{ ord.recipient_name }}</span>
                    </div>
                  </td>
                  <td><strong>{{ formatRupiah(ord.grand_total) }}</strong></td>
                  <td class="muted-cell">{{ formatDateTime(ord.created_at) }}</td>
                  <td>
                    <StatusBadge :tone="statusTone(ord.status)" :label="statusLabel(ord.status)" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="cms-state-box">Belum ada data transaksi.</div>
        </section>

        <!-- Cash Flow / glowing green bar chart -->
        <DashboardCashFlowCard
          v-model:month="selectedMonth"
          :total-revenue="summaryQuery.data.value?.total_revenue_completed ?? 0"
          :total-orders="summaryQuery.data.value?.total_orders ?? 0"
          :active-listings="summaryQuery.data.value?.active_listings ?? 0"
          :daily-series="summaryQuery.data.value?.daily_series ?? []"
        />
      </div>

      <!-- Right Rail -->
      <DashboardRightRail
        :summary="summaryQuery.data.value"
        :latest-order="recentOrdersQuery.data.value?.items[0]"
      />
    </div>
  </AppShell>
</template>

<style scoped>
.dash-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 296px;
  gap: 16px;
  align-items: stretch;
}

.dash-main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.dash-orders-card {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
}

.dash-orders-card .cms-table-wrap,
.dash-orders-card .cms-state-box {
  flex: 1 1 auto;
}

.dash-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.kpi-card {
  position: relative;
  background: var(--grad-kpi-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: 16px 18px 44px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.kpi-card:has(.kpi-badge--warning) {
  background: var(--grad-kpi-card-warning);
}

.kpi-card:has(.kpi-badge--danger) {
  background: var(--grad-kpi-card-danger);
}

.kpi-card:has(.kpi-badge--info) {
  background: var(--grad-kpi-card-info);
}

.kpi-card:has(.kpi-badge--purple) {
  background: var(--grad-kpi-card-purple);
}

.kpi-card:has(.kpi-badge--teal) {
  background: var(--grad-kpi-card-teal);
}

.kpi-card__label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-secondary);
}

.kpi-card__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.kpi-card__val {
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.kpi-card__val--sm {
  font-size: 16px;
  white-space: nowrap;
}

.kpi-row--four {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.kpi-row--four .kpi-card {
  padding: 14px 15px 42px;
}

.kpi-row--four .kpi-badge {
  right: 12px;
  bottom: 11px;
  font-size: 10.5px;
  padding: 3px 8px;
}

@media (max-width: 1120px) {
  .kpi-row--four {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.kpi-card--clickable {
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.kpi-card--clickable:hover {
  border-color: var(--accent-border);
  background: var(--surface-card-hover);
}

.kpi-badge {
  position: absolute;
  right: 14px;
  bottom: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}

.kpi-badge--warning {
  background: var(--warning-soft);
  border-color: var(--warning-border);
  color: var(--warning);
}

.kpi-badge--danger {
  background: var(--danger-soft);
  border-color: var(--danger-border);
  color: var(--danger);
}

.kpi-badge--info {
  background: var(--info-soft);
  border-color: var(--info-border);
  color: var(--info);
}

.kpi-badge--purple {
  background: rgba(168, 85, 247, 0.14);
  border-color: rgba(168, 85, 247, 0.35);
  color: #c084fc;
}

.kpi-badge--teal {
  background: rgba(20, 184, 166, 0.14);
  border-color: rgba(20, 184, 166, 0.35);
  color: #2dd4bf;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.table-card-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  margin-right: 4px;
}

.id-cell {
  font-weight: 500;
  color: var(--text-primary);
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 9px;
}

.user-avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: var(--accent-bright);
  font-size: 10.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.user-avatar--img {
  object-fit: cover;
  padding: 0;
}

.muted-cell {
  color: var(--text-secondary);
}

@media (max-width: 1180px) {
  .dash-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .kpi-row {
    grid-template-columns: 1fr;
  }
}
</style>
