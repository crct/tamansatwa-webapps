<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useQuery } from '@tanstack/vue-query';
import type { DashboardSummary, Order } from '@tamansatwa/shared';
import { fetchEscrowSummaryApi, fetchEscrowsApi } from '@/shared/api/cms.api';
import StatusBadge from '@/shared/components/StatusBadge.vue';
import { formatRupiah } from '@/shared/lib/format';
import DashboardActiveUsersCard from './DashboardActiveUsersCard.vue';
import DashboardMerchantCard from './DashboardMerchantCard.vue';

const props = defineProps<{
  summary: DashboardSummary | undefined;
  latestOrder: Order | undefined;
}>();

const router = useRouter();

const escrowSummaryQuery = useQuery({
  queryKey: ['escrows', 'summary'],
  queryFn: fetchEscrowSummaryApi
});

const complaintEscrowsQuery = useQuery({
  queryKey: ['escrows', 'dashboard-complaints'],
  queryFn: () =>
    fetchEscrowsApi({
      page: 1,
      page_size: 3,
      status: 'komplain'
    })
});

const disputeCount = computed(() => escrowSummaryQuery.data.value?.dispute_count ?? 0);
const pendingVerifyCount = computed(
  () => escrowSummaryQuery.data.value?.pending_verification_count ?? 0
);
const complaintItems = computed(() => complaintEscrowsQuery.data.value?.items ?? []);
</script>

<template>
  <aside class="rail-col">
    <!-- Mode Switch + Metallic Store Payment Card -->
    <DashboardMerchantCard />

    <!-- Rekber & Komplain Card -->
    <section class="cms-card rail-bill" :class="{ 'rail-rekber--alert': disputeCount > 0 }">
      <div class="rail-bill__head">
        <strong>Rekber &amp; Komplain</strong>
        <StatusBadge
          :tone="disputeCount > 0 ? 'danger' : pendingVerifyCount > 0 ? 'warning' : 'success'"
          :label="disputeCount > 0 ? `${disputeCount} Komplain` : pendingVerifyCount > 0 ? `${pendingVerifyCount} Verifikasi` : 'Aman'"
        />
      </div>

      <div class="rail-rekber__stats">
        <div>
          <span>Dana Ditahan</span>
          <strong>{{ formatRupiah(escrowSummaryQuery.data.value?.holding_amount ?? 0) }}</strong>
        </div>
        <div>
          <span>Aktif</span>
          <strong>{{ escrowSummaryQuery.data.value?.active_count ?? 0 }} Trx</strong>
        </div>
      </div>

      <div v-if="complaintItems.length" class="rail-rekber__list">
        <button
          v-for="item in complaintItems"
          :key="item.id"
          type="button"
          class="rail-rekber__item"
          @click="router.push({ path: '/escrows', query: { code: item.escrow_code } })"
        >
          <div class="rail-rekber__item-top">
            <strong>{{ item.escrow_code }}</strong>
            <span>{{ formatRupiah(item.deal_amount) }}</span>
          </div>
          <p class="rail-rekber__item-note">{{ item.admin_note || item.ad_title }}</p>
        </button>
      </div>
      <div v-else class="rail-muted">Tidak ada komplain Rekber aktif.</div>

      <button
        type="button"
        class="rail-view-all"
        @click="router.push(disputeCount > 0 ? { path: '/escrows', query: { status: 'komplain' } } : '/escrows')"
      >
        <span>{{ disputeCount > 0 ? 'Tinjau Semua Komplain' : 'Kelola Rekber' }}</span>
        <i class="ri-arrow-right-up-line" aria-hidden="true"></i>
      </button>
    </section>

    <!-- Realtime Active User Stats Card (stretches to match dash-main height) -->
    <DashboardActiveUsersCard />
  </aside>
</template>

<style scoped>
.rail-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
}

.rail-bill {
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rail-muted {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.rail-bill__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 5px;
  font-size: 12.5px;
}

.rail-plus {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.rail-bill__box {
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 11px;
  margin-bottom: 10px;
  cursor: pointer;
}

.rail-bill__top {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-subtle);
}

.rail-bill__badge {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 700;
  font-size: 11.5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.rail-bill__info {
  flex: 1;
  min-width: 0;
}

.rail-bill__info strong {
  display: block;
  font-size: 12.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rail-bill__info span {
  font-size: 11px;
  color: var(--text-secondary);
}

.rail-bill__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 9px;
  font-size: 12.5px;
}

.rail-view-all {
  width: 100%;
  height: 25px;
  border-radius: var(--radius-sm);
  border: 0;
  background: transparent;
  color: var(--text-primary);
  font-size: 11.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
}

.rail-rekber--alert {
  border-color: rgba(248, 113, 113, 0.45);
}

.rail-rekber__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-subtle);
}

.rail-rekber__stats span {
  display: block;
  font-size: 10.5px;
  color: var(--text-tertiary);
}

.rail-rekber__stats strong {
  font-size: 12.5px;
  color: var(--text-primary);
}

.rail-rekber__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rail-rekber__item {
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid rgba(248, 113, 113, 0.28);
  background: rgba(239, 68, 68, 0.08);
  color: var(--text-primary);
  cursor: pointer;
}

.rail-rekber__item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
}

.rail-rekber__item-top span {
  color: #fca5a5;
  font-weight: 600;
}

.rail-rekber__item-note {
  margin: 3px 0 0;
  font-size: 11px;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
